import { type ChildProcess, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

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
  raw: string[];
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

function headerNames(rule: HeaderRule): string[] {
  return rule.headers.map((header) =>
    header.split(":")[0].trim().toLowerCase(),
  );
}

function headerValue(rule: HeaderRule, name: string): string {
  const found = rule.headers.find((header) =>
    header.toLowerCase().startsWith(`${name}:`),
  );
  return found ? found.slice(name.length + 1).trim() : "";
}

function cspDirectives(policy: string): Map<string, string> {
  const directives = new Map<string, string>();
  for (const part of policy.split(";")) {
    const [name, ...sources] = part.trim().split(/\s+/);
    if (name) directives.set(name.toLowerCase(), sources.join(" "));
  }
  return directives;
}

const HSTS = "max-age=31536000";
const PERMISSIONS_POLICY =
  "camera=(), microphone=(), geolocation=(), payment=()";

/** Every response carries the same security headers, each one only once. */
function expectSecurityHeaders(reply: Reply, label: string): void {
  const get = (name: string) => reply.headers[name] ?? "";
  const csp = get("content-security-policy");
  expect(csp, `${label}: Content-Security-Policy`).not.toBe("");
  const directives = cspDirectives(String(csp));
  expect(directives.get("default-src"), `${label}: default-src`).toBe("'self'");
  expect(directives.get("script-src"), `${label}: script-src`).toContain(
    "'self' 'unsafe-inline'",
  );
  expect(directives.get("style-src"), `${label}: style-src`).toContain(
    "'self' 'unsafe-inline'",
  );
  expect(directives.get("img-src"), `${label}: img-src`).toContain("data:");
  expect(directives.get("img-src"), `${label}: img-src`).toContain("blob:");
  expect(directives.get("object-src"), `${label}: object-src`).toBe("'none'");
  expect(directives.get("base-uri"), `${label}: base-uri`).toBe("'self'");
  expect(directives.get("form-action"), `${label}: form-action`).toBe("'self'");
  expect(directives.get("frame-ancestors"), `${label}: frame-ancestors`).toBe(
    "'none'",
  );
  expect(csp, `${label}: no eval`).not.toContain("unsafe-eval");
  expect(csp, `${label}: no wildcard host`).not.toContain("*");
  expect(get("x-content-type-options"), `${label}: nosniff`).toBe("nosniff");
  expect(get("referrer-policy"), `${label}: referrer-policy`).toBe(
    "strict-origin-when-cross-origin",
  );
  expect(get("x-frame-options"), `${label}: x-frame-options`).toBe("DENY");
  expect(get("permissions-policy"), `${label}: permissions-policy`).toBe(
    PERMISSIONS_POLICY,
  );
  expect(get("strict-transport-security"), `${label}: HSTS`).toBe(HSTS);
  expect(
    get("strict-transport-security"),
    `${label}: HSTS hosts only`,
  ).not.toMatch(/includeSubDomains|preload/i);

  const seen = new Map<string, number>();
  for (let i = 0; i < reply.raw.length; i += 2) {
    const name = reply.raw[i].toLowerCase();
    seen.set(name, (seen.get(name) ?? 0) + 1);
  }
  for (const [name, count] of seen) {
    expect(count, `${label}: ${name} is sent ${count} times`).toBe(1);
  }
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
            raw: res.rawHeaders,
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
    const site = rules.find((rule) => rule.pattern === "/*");
    expect(site, "the /* rule exists").toBeTruthy();
    expect(headerNames(site as HeaderRule)).not.toContain("x-robots-tag");
    expect(headerNames(site as HeaderRule)).not.toContain("cache-control");
    const fonts = rules.find((rule) => rule.pattern === "/fonts/*");
    expect(fonts?.headers).toContain("Cache-Control: public, max-age=2592000");
  });

  test("public/_headers sends one set of security headers to everything", () => {
    const source = readFileSync(join(ROOT, "public", "_headers"), "utf8");
    const rules = headerRules(source);
    const site = rules.find((rule) => rule.pattern === "/*");
    expect(site, "the /* rule exists").toBeTruthy();
    if (!site) return;

    expect(headerValue(site, "x-content-type-options")).toBe("nosniff");
    expect(headerValue(site, "referrer-policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(headerValue(site, "x-frame-options")).toBe("DENY");
    expect(headerValue(site, "permissions-policy")).toBe(PERMISSIONS_POLICY);
    // One year, on this host only: other warisul.com names belong to other services.
    expect(headerValue(site, "strict-transport-security")).toBe(HSTS);

    const csp = headerValue(site, "content-security-policy");
    const directives = cspDirectives(csp);
    expect(directives.get("default-src")).toBe("'self'");
    expect(directives.get("script-src")).toBe("'self' 'unsafe-inline'");
    expect(directives.get("style-src")).toBe("'self' 'unsafe-inline'");
    expect(directives.get("img-src")).toBe("'self' data: blob:");
    expect(directives.get("font-src")).toBe("'self'");
    expect(directives.get("object-src")).toBe("'none'");
    expect(directives.get("base-uri")).toBe("'self'");
    expect(directives.get("form-action")).toBe("'self'");
    expect(directives.get("frame-ancestors")).toBe("'none'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("*");
    expect(csp).not.toContain("http:");

    // Cloudflare joins the headers of every matching rule, so a name that
    // appears in both "/*" and another rule would be sent twice.
    const siteNames = headerNames(site);
    for (const rule of rules) {
      if (rule === site) continue;
      for (const name of headerNames(rule)) {
        expect(siteNames, `${rule.pattern} repeats ${name}`).not.toContain(
          name,
        );
      }
      // A rule may only carry one splat.
      expect(
        rule.pattern.split("*").length - 1,
        `${rule.pattern} has one * at most`,
      ).toBeLessThanOrEqual(1);
    }
  });

  /** Starts `wrangler dev` on a free port, cleaned up by the afterEach hook. */
  async function startDev(): Promise<number> {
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
    return port;
  }

  test("wrangler dev serves dist and keeps workers.dev out of search results", async ({
    hasTouch,
  }) => {
    test.skip(
      Boolean(hasTouch),
      "Run the local server check once, in the desktop project.",
    );
    const port = await startDev();

    const rootWorker = await fetchLocal(port, "/", WORKER_HOST);
    expect(rootWorker.status).toBe(200);
    expect(rootWorker.headers["content-type"]).toContain("text/html");
    expect(rootWorker.headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect(rootWorker.body).toContain(
      "SM Warisul A. Rafin - building software, AI &amp; apps",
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

    // The security headers ride on every response, next to the cache rules.
    expectSecurityHeaders(rootSite, "site /");
    expectSecurityHeaders(missingSite, "site 404");
    expectSecurityHeaders(rootWorker, "workers.dev /");
    expectSecurityHeaders(missingWorker, "workers.dev 404");
    expectSecurityHeaders(font, "font");
    const infer = await fetchLocal(port, "/qd_infer.js", SITE_HOST);
    expect(infer.status).toBe(200);
    expect(infer.headers["cache-control"]).toBe("public, max-age=604800");
    expectSecurityHeaders(infer, "qd_infer.js");
  });

  test("the served pages run under the policy without violations", async ({
    page,
    context,
    hasTouch,
  }) => {
    test.skip(
      Boolean(hasTouch),
      "Run the browser check once, in the desktop project.",
    );
    test.setTimeout(240_000);
    const port = await startDev();
    const origin = `http://127.0.0.1:${port}`;
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin,
    });
    await page.addInitScript(() => {
      const w = window as unknown as { __csp: string[] };
      w.__csp = [];
      document.addEventListener("securitypolicyviolation", (e) => {
        w.__csp.push(
          `${e.violatedDirective} blocked ${e.blockedURI} at ${e.sourceFile}:${e.lineNumber}`,
        );
      });
    });
    const tracker = trackErrors(page, { allowDocument404: true });
    const violations = () =>
      page.evaluate(() =>
        (window as unknown as { __csp: string[] }).__csp.slice(),
      );

    // The home page: fonts, the data: portrait and the whole script run.
    await page.goto(`${origin}/`);
    await waitForReady(page, tracker);
    expect(await violations()).toEqual([]);
    await page.evaluate(() => document.fonts.ready);
    const fonts = await page.evaluate(() =>
      [...document.fonts].map((face) => face.family),
    );
    expect(fonts.length).toBe(4);
    expect(fonts).toContain("Instrument Serif");
    expect(fonts).toContain("Inter");
    expect(fonts).toContain("JetBrains Mono");
    expect(
      await page.evaluate(() =>
        (window as unknown as { ME: string }).ME.slice(0, 16),
      ),
      "the portrait is held as a data: image",
    ).toBe("data:image/webp;");

    // The drawing game pulls /qd_infer.js and /qd_model.js itself.
    await goToPos(page, 5.4);
    await expect(page.locator("#pad")).toBeVisible();
    const box = await page.locator("#pad").boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      const r = Math.min(box.width, box.height) * 0.25;
      await page.mouse.move(cx - r, cy);
      await page.mouse.down();
      for (const [dx, dy] of [
        [0, -r],
        [r, 0],
        [0, r],
        [-r, 0],
        [0, -r],
      ]) {
        await page.mouse.move(cx + dx, cy + dy, { steps: 6 });
      }
      await page.mouse.up();
    }
    await expect(page.locator("#says")).toHaveText(
      /^(I see (a|maybe a) |Got it: )/,
      { timeout: 20_000 },
    );

    // The last section: copy the message and save the sunrise.
    await goToPos(page, 10.9);
    await page.locator("#msg").fill("build me a website");
    await page.locator("#send").click();
    await expect(page.locator("#note")).toContainText(
      "Your message is copied",
      { timeout: 10_000 },
    );
    await expect(page.locator("#note a")).toHaveAttribute("href", /^mailto:/);
    await expect(page.locator("#pic")).toBeVisible({ timeout: 10_000 });
    const download = page.waitForEvent("download");
    await page.locator("#pic").click();
    expect((await download).suggestedFilename()).toBe("my-horizon.png");
    await expect(page.locator("#pic")).toHaveText("Saved", {
      timeout: 10_000,
    });
    expect(await violations()).toEqual([]);

    // The 404 page uses the same policy.
    await page.goto(`${origin}/a/b/c`);
    await expect(page.locator("h1")).toHaveText("Nowhere to be found.");
    await expect
      .poll(() =>
        page.evaluate(() =>
          Boolean((window as unknown as { HL?: unknown }).HL),
        ),
      )
      .toBe(true);
    expect(await violations()).toEqual([]);

    tracker.assertClean();
  });

  test("the policy keeps the page out of a frame", async ({
    page,
    hasTouch,
  }) => {
    test.skip(
      Boolean(hasTouch),
      "Run the frame check once, in the desktop project.",
    );
    const port = await startDev();
    const navigations: string[] = [];
    page.on("request", (request) => {
      if (request.isNavigationRequest()) navigations.push(request.url());
    });
    await page.goto("about:blank");
    await page.setContent(
      `<iframe id="f" src="http://127.0.0.1:${port}/" width="300" height="200"></iframe>`,
    );
    // The frame asks for the page, and ends on Chrome's error page instead of
    // the site, which is what frame-ancestors 'none' and X-Frame-Options do.
    await expect
      .poll(() => navigations, { timeout: 10_000 })
      .toContain(`http://127.0.0.1:${port}/`);
    await expect
      .poll(
        () =>
          page
            .frames()
            .filter((frame) => frame !== page.mainFrame())
            .map((frame) => frame.url()),
        { timeout: 10_000, message: "the browser refuses to frame the page" },
      )
      .toEqual(["chrome-error://chromewebdata/"]);
    const framed = await page.evaluate(() => {
      const f = document.getElementById("f") as HTMLIFrameElement | null;
      try {
        return Boolean(f?.contentDocument?.body?.childElementCount);
      } catch {
        return true;
      }
    });
    expect(framed, "no page shows inside the frame").toBe(false);
  });
});
