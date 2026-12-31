import { type ChildProcess, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const ROOT = process.cwd();
const WORKER_HOST = "warisul-portfolio.example.workers.dev";
const SITE_HOST = "warisul.com";

interface WranglerConfig {
  name?: string;
  compatibility_date?: string;
  workers_dev?: boolean;
  preview_urls?: boolean;
  previews?: Record<string, unknown>;
  main?: string;
  routes?: unknown;
  route?: unknown;
  assets?: {
    directory?: string;
    not_found_handling?: string;
    binding?: string;
  };
}

interface HeaderRule {
  pattern: string;
  headers: string[];
}

interface Reply {
  status: number;
  headers: IncomingHttpHeaders;
  body: string;
}

function parseJsonc(source: string): unknown {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
    } else if (ch === "/" && source[i + 1] === "/") {
      while (i < source.length && source[i] !== "\n") i++;
      out += "\n";
    } else if (ch === "/" && source[i + 1] === "*") {
      i += 2;
      while (
        i < source.length &&
        !(source[i] === "*" && source[i + 1] === "/")
      ) {
        i++;
      }
      i++;
      out += " ";
    } else {
      out += ch;
    }
  }
  return JSON.parse(out);
}

function headerRules(source: string): HeaderRule[] {
  const rules: HeaderRule[] = [];
  let current: HeaderRule | null = null;
  for (const raw of source.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("/") || line.startsWith("https://")) {
      current = { pattern: line, headers: [] };
      rules.push(current);
    } else if (current) {
      current.headers.push(line);
    }
  }
  return rules;
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

function fetchLocal(port: number, path: string, host: string): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(
      {
        hostname: "127.0.0.1",
        port,
        path,
        headers: { Host: host },
        signal: AbortSignal.timeout(10_000),
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("error", reject);
        res.on("end", () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    req.on("error", reject);
    req.end();
  });
}

async function stopProcess(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null) return;
  const exited = new Promise<void>((resolve) => {
    child.once("exit", () => resolve());
  });
  const signal = (name: NodeJS.Signals) => {
    try {
      if (process.platform === "win32" || !child.pid) {
        child.kill(name);
      } else {
        process.kill(-child.pid, name);
      }
    } catch {
      // Already gone.
    }
  };
  signal("SIGTERM");
  await Promise.race([
    exited,
    new Promise<void>((resolve) => {
      setTimeout(resolve, 5000).unref();
    }),
  ]);
  if (child.exitCode === null) {
    signal("SIGKILL");
    await Promise.race([
      exited,
      new Promise<void>((resolve) => {
        setTimeout(resolve, 2000).unref();
      }),
    ]);
  }
}

test.describe("Cloudflare Workers configuration", () => {
  let child: ChildProcess | null = null;
  let persist: string | null = null;

  test.afterEach(async () => {
    const proc = child;
    const dir = persist;
    child = null;
    persist = null;
    try {
      if (proc) await stopProcess(proc);
    } finally {
      if (dir) rmSync(dir, { recursive: true, force: true });
    }
  });

  test("wrangler.jsonc serves dist with a 404 page and no warisul.com route", () => {
    const raw = readFileSync(join(ROOT, "wrangler.jsonc"), "utf8");
    const config = parseJsonc(raw) as WranglerConfig;
    expect(config.name).toBe("warisul-portfolio");
    expect(config.compatibility_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(config.compatibility_date ?? ""))).toBe(
      false,
    );
    expect(config.workers_dev).toBe(true);
    expect(config.preview_urls).toBe(true);
    expect(config.previews).toEqual({});
    expect(config.assets?.directory).toBe("./dist");
    expect(config.assets?.not_found_handling).toBe("404-page");
    expect(config.assets?.binding).toBeUndefined();
    expect(config.main).toBeUndefined();
    expect(config.routes).toBeUndefined();
    expect(config.route).toBeUndefined();
    expect(JSON.stringify(config)).not.toContain("warisul.com");
  });

  test("public/_headers limits noindex to workers.dev", () => {
    const source = readFileSync(join(ROOT, "public", "_headers"), "utf8");
    const rules = headerRules(source);
    const noindex = rules.filter((rule) =>
      rule.headers.some((header) => /^x-robots-tag:/i.test(header)),
    );
    expect(noindex).toHaveLength(1);
    expect(noindex[0].pattern).toBe("https://:worker.:account.workers.dev/*");
    expect(noindex[0].headers).toEqual(["X-Robots-Tag: noindex, nofollow"]);
    for (const rule of rules) {
      expect(rule.pattern).not.toContain("warisul.com");
    }
    expect(rules.some((rule) => rule.pattern === "/*")).toBe(false);
    const fonts = rules.find((rule) => rule.pattern === "/fonts/*");
    expect(fonts?.headers).toContain("Cache-Control: public, max-age=2592000");
  });

  test("wrangler dev serves dist and keeps workers.dev out of search results", async ({
    hasTouch,
  }) => {
    test.skip(
      Boolean(hasTouch),
      "Run the local server check once, in the desktop project.",
    );
    const port = await freePort();
    const inspectorPort = await freePort();
    persist = mkdtempSync(join(tmpdir(), "warisul-wrangler-"));
    const logs: string[] = [];
    let spawnError: Error | null = null;
    const bin = join(
      ROOT,
      "node_modules",
      ".bin",
      process.platform === "win32" ? "wrangler.cmd" : "wrangler",
    );
    const proc = spawn(
      bin,
      [
        "dev",
        "--local",
        "--ip",
        "127.0.0.1",
        "--port",
        String(port),
        "--inspector-port",
        String(inspectorPort),
        "--persist-to",
        persist,
        "--show-interactive-dev-session=false",
        "--log-level",
        "log",
      ],
      {
        cwd: ROOT,
        env: {
          ...process.env,
          CI: "1",
          WRANGLER_SEND_METRICS: "false",
          NO_COLOR: "1",
        },
        stdio: ["ignore", "pipe", "pipe"],
        detached: process.platform !== "win32",
      },
    );
    child = proc;
    proc.on("error", (err) => {
      spawnError = err;
      logs.push(err.message);
    });
    proc.stdout?.on("data", (chunk: Buffer) => logs.push(chunk.toString()));
    proc.stderr?.on("data", (chunk: Buffer) => logs.push(chunk.toString()));

    let ready = false;
    const deadline = Date.now() + 30_000;
    while (!ready && Date.now() < deadline) {
      if (spawnError) throw spawnError;
      if (proc.exitCode !== null) {
        throw new Error(`wrangler dev exited early:\n${logs.join("")}`);
      }
      try {
        ready =
          (await fetchLocal(port, "/robots.txt", "127.0.0.1")).status === 200;
      } catch {
        ready = false;
      }
      if (!ready) {
        await new Promise((resolve) => {
          setTimeout(resolve, 250);
        });
      }
    }
    expect(ready, `wrangler dev did not become ready:\n${logs.join("")}`).toBe(
      true,
    );

    const rootWorker = await fetchLocal(port, "/", WORKER_HOST);
    expect(rootWorker.status).toBe(200);
    expect(rootWorker.headers["content-type"]).toContain("text/html");
    expect(rootWorker.headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect(rootWorker.body).toContain(
      "SM Warisul Alam Rafin — CVO at Orpheus · AI Architect",
    );

    const missingWorker = await fetchLocal(port, "/a/b/c", WORKER_HOST);
    expect(missingWorker.status).toBe(404);
    expect(missingWorker.headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect(missingWorker.body).toContain(
      "<title>Page not found, SM Warisul A. Rafin</title>",
    );

    const rootSite = await fetchLocal(port, "/", SITE_HOST);
    expect(rootSite.status).toBe(200);
    expect(rootSite.headers["x-robots-tag"]).toBeUndefined();
    expect(rootSite.body).toContain("SM Warisul Alam Rafin");

    const missingSite = await fetchLocal(port, "/a/b/c", SITE_HOST);
    expect(missingSite.status).toBe(404);
    expect(missingSite.headers["x-robots-tag"]).toBeUndefined();
    expect(missingSite.body).toContain(
      "<title>Page not found, SM Warisul A. Rafin</title>",
    );

    const font = await fetchLocal(
      port,
      "/fonts/InstrumentSerif-Regular.woff2",
      SITE_HOST,
    );
    expect(font.status).toBe(200);
    expect(font.headers["content-type"]).toContain("woff2");
    expect(font.headers["cache-control"]).toBe("public, max-age=2592000");

    const model = await fetchLocal(port, "/qd_model.js", SITE_HOST);
    expect(model.status).toBe(200);
    expect(model.headers["cache-control"]).toBe("public, max-age=604800");

    const icon = await fetchLocal(port, "/favicon.ico", SITE_HOST);
    expect(icon.status).toBe(200);
    expect(icon.headers["cache-control"]).toBe("public, max-age=86400");

    const icon512 = await fetchLocal(port, "/icon-512.png", SITE_HOST);
    expect(icon512.status).toBe(200);
    expect(icon512.headers["cache-control"]).toBe("public, max-age=86400");

    const manifest = await fetchLocal(port, "/site.webmanifest", SITE_HOST);
    expect(manifest.status).toBe(200);
    expect(manifest.headers["cache-control"]).toBe("public, max-age=86400");

    for (const path of ["/robots.txt", "/sitemap.xml", "/llms.txt"]) {
      const res = await fetchLocal(port, path, SITE_HOST);
      expect(res.status, path).toBe(200);
    }
  });
});
