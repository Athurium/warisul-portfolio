import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  goToPos,
  trackErrors,
  waitForReady,
} from "./helpers";

const TITLE = "SM Warisul A. Rafin - building software, AI & apps";
const DESCRIPTION =
  "SM Warisul Alam Rafin builds software, AI systems, websites and apps. Chief Vision Officer at Orpheus Pvt. Ltd. and founder of Athurium.";
const OG_ALT =
  "SM Warisul Alam Rafin — AI Architect. Your idea. Your language. Your rules. Sysadmin + DevOps + Full-Stack + AI.";

const FONT_FACES = [
  {
    family: "Instrument Serif",
    style: "normal",
    weight: "400",
    file: "InstrumentSerif-Regular.woff2",
  },
  {
    family: "Instrument Serif",
    style: "italic",
    weight: "400",
    file: "InstrumentSerif-Italic.woff2",
  },
  {
    family: "Inter",
    style: "normal",
    weight: "400 600",
    file: "Inter-var.woff2",
  },
  {
    family: "JetBrains Mono",
    style: "normal",
    weight: "400 500",
    file: "JetBrainsMono-var.woff2",
  },
];

interface RequestLog {
  googleFonts: string[];
  external: string[];
  fontResponses: { url: string; status: number; contentType: string }[];
}

function watchRequests(page: Page, baseURL: string): RequestLog {
  const origin = new URL(baseURL).origin;
  const log: RequestLog = { googleFonts: [], external: [], fontResponses: [] };
  page.on("request", (req) => {
    const url = req.url();
    if (url.startsWith("data:") || url.startsWith("blob:")) return;
    const parsed = new URL(url);
    if (
      parsed.hostname === "fonts.googleapis.com" ||
      parsed.hostname === "fonts.gstatic.com"
    ) {
      log.googleFonts.push(url);
    } else if (parsed.origin !== origin) {
      log.external.push(url);
    }
  });
  page.on("response", (res) => {
    const parsed = new URL(res.url());
    if (!parsed.pathname.startsWith("/fonts/")) return;
    log.fontResponses.push({
      url: res.url(),
      status: res.status(),
      contentType: res.headers()["content-type"] ?? "",
    });
  });
  return log;
}

interface LoadedFace {
  family: string;
  style: string;
  weight: string;
  status: string;
}

async function loadAllFonts(page: Page): Promise<LoadedFace[]> {
  return page.evaluate(async () => {
    const specs = [
      '400 16px "Instrument Serif"',
      'italic 400 16px "Instrument Serif"',
      '400 16px "Inter"',
      '500 16px "Inter"',
      '600 16px "Inter"',
      '400 16px "JetBrains Mono"',
      '500 16px "JetBrains Mono"',
    ];
    await Promise.all(specs.map((spec) => document.fonts.load(spec)));
    await document.fonts.ready;
    return Array.from(document.fonts).map((face) => ({
      family: face.family.replace(/["']/g, ""),
      style: face.style,
      weight: face.weight,
      status: face.status,
    }));
  });
}

interface FontRule {
  family: string;
  style: string;
  weight: string;
  display: string;
  src: string;
}

async function fontFaceRules(page: Page): Promise<FontRule[]> {
  return page.evaluate(() =>
    Array.from(document.styleSheets).flatMap((sheet) => {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        return [];
      }
      return Array.from(rules).flatMap((rule) =>
        rule instanceof CSSFontFaceRule
          ? [
              {
                family: rule.style
                  .getPropertyValue("font-family")
                  .replace(/["']/g, ""),
                style: rule.style.getPropertyValue("font-style"),
                weight: rule.style.getPropertyValue("font-weight"),
                display: rule.style.getPropertyValue("font-display"),
                src: rule.style.getPropertyValue("src"),
              },
            ]
          : [],
      );
    }),
  );
}

async function assertSelfHostedFonts(
  page: Page,
  log: RequestLog,
  baseURL: string,
): Promise<void> {
  await expect(
    page.locator(
      'link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]',
    ),
  ).toHaveCount(0);
  await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0);

  const rules = await fontFaceRules(page);
  expect(rules).toHaveLength(FONT_FACES.length);
  for (const expected of FONT_FACES) {
    const rule = rules.find(
      (r) =>
        r.family === expected.family &&
        r.style === expected.style &&
        r.weight === expected.weight,
    );
    expect(
      rule,
      `@font-face ${expected.family} ${expected.style} ${expected.weight}`,
    ).toBeDefined();
    expect(rule?.display).toBe("swap");
    expect(rule?.src).toContain(`/fonts/${expected.file}`);
    expect(rule?.src).not.toMatch(/https?:/);
  }

  const faces = await loadAllFonts(page);
  for (const expected of FONT_FACES) {
    const face = faces.find(
      (f) =>
        f.family === expected.family &&
        f.style === expected.style &&
        f.status === "loaded",
    );
    expect(
      face,
      `${expected.family} ${expected.style} did not load`,
    ).toBeDefined();
  }

  expect(log.googleFonts).toEqual([]);
  expect(log.external).toEqual([]);
  const requested = log.fontResponses.map((res) =>
    new URL(res.url).pathname.replace("/fonts/", ""),
  );
  expect([...new Set(requested)].sort()).toEqual(
    FONT_FACES.map((f) => f.file).sort(),
  );
  const origin = new URL(baseURL).origin;
  for (const res of log.fontResponses) {
    expect(new URL(res.url).origin).toBe(origin);
    expect(res.status, res.url).toBe(200);
    expect(res.contentType).toContain("woff2");
  }
}

test.describe("search, sharing, readable HTML and fonts", () => {
  test("the main text is readable without JavaScript", async ({
    browser,
    viewport,
    hasTouch,
    baseURL,
  }) => {
    if (!baseURL) throw new Error("Playwright baseURL is not configured");
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: viewport ?? undefined,
      hasTouch: hasTouch ?? false,
      baseURL,
    });
    const page = await context.newPage();
    const tracker = trackErrors(page);
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    const readable = page.locator("article.readable");
    await expect(readable).toBeVisible();
    await expect(page.locator("h1")).toHaveText("SM Warisul Alam Rafin");
    await expect(page.locator("body > header")).toBeHidden();
    await expect(page.locator("canvas#sky")).toBeHidden();
    await expect(page.locator("#pace")).toBeHidden();
    await expect(page.locator("#stop")).toBeHidden();
    await expect(page.locator("#cut")).toBeHidden();
    await expect(page.locator("dialog")).toHaveCount(2);
    await expect(page.locator("dialog#brief")).toBeHidden();
    await expect(page.locator("dialog#map")).toBeHidden();

    await expect(page.locator("html")).toHaveCSS(
      "background-color",
      "rgb(253, 244, 226)",
    );
    await expect(page.locator("body")).toHaveCSS("color", "rgb(38, 36, 51)");
    const layout = await page.evaluate(() => {
      const h1 = document.querySelector("h1");
      const paragraph = document.querySelector("#soft p");
      const main = document.querySelector("main");
      return {
        h1Size: h1 ? Number.parseFloat(getComputedStyle(h1).fontSize) : 0,
        bodySize: paragraph
          ? Number.parseFloat(getComputedStyle(paragraph).fontSize)
          : 0,
        mainPointerEvents: main ? getComputedStyle(main).pointerEvents : "none",
        scrollHeight: document.documentElement.scrollHeight,
        innerHeight: window.innerHeight,
      };
    });
    expect(layout.h1Size).toBeGreaterThanOrEqual(32);
    expect(layout.bodySize).toBeGreaterThanOrEqual(16);
    expect(layout.mainPointerEvents).toBe("auto");
    expect(layout.scrollHeight).toBeGreaterThan(layout.innerHeight * 2);

    await expect(page.locator(".readable-note")).toContainText(
      "Turn on JavaScript to load the interactive horizon.",
    );
    await expect(page.locator(".readable-lead")).toHaveText(
      "Chief Vision Officer at Orpheus Pvt. Ltd., a software & AI studio.",
    );
    await expect(page.locator(".readable-lead a")).toHaveAttribute(
      "href",
      "https://orpheuslimited.com",
    );
    await expect(page.locator(".readable-pitch")).toHaveText(
      "Your idea. Your language. Your rules.",
    );
    await expect(page.locator(".readable-typed")).toHaveText(
      "Translated into systems that scale.",
    );
    await expect(page.locator("#soft")).toContainText(
      "Software that fits your work.",
    );
    await expect(page.locator("#soft")).toContainText("order new — confirm");
    await expect(page.locator("#soft")).toContainText("Email, POS, Bank, Shop");
    await expect(page.locator("#ai")).toContainText(
      "What can AI do for my business?",
    );
    await expect(page.locator("#ai li")).toHaveCount(5);
    await expect(page.locator("#ai")).toContainText("Custom models.");
    await expect(page.locator("#web")).toContainText("Your home on the web.");
    await expect(page.locator("#apps")).toContainText(
      "It fits in your pocket, too.",
    );
    await expect(page.locator("#game")).toContainText(
      "Can the AI guess your drawing?",
    );
    await expect(page.locator("#how li")).toHaveCount(3);
    await expect(page.locator("#how")).toContainText(
      "It starts with a conversation.",
    );
    await expect(page.locator("#about h2").first()).toHaveText(
      "From sysadmin to AI architect.",
    );
    await expect(page.locator("#about")).toContainText(
      "I started on servers, then DevOps, then full-stack, and now I design AI systems.",
    );
    await expect(page.locator('#about #nda a[href="#talk"]')).toHaveText(
      "Ask what I can share",
    );

    const jobs = page.locator(".readable-jobs > li");
    await expect(jobs).toHaveCount(4);
    await expect(jobs.nth(0)).toContainText("Orpheus Pvt. Ltd.");
    expect(await readable.textContent()).not.toContain("Ltd..");
    await expect(jobs.nth(0)).toContainText(
      "Chief Vision Officer (Nov 2026 to present)",
    );
    await expect(jobs.nth(0)).toContainText(
      "Director of the SaaS Department (Sep 2026 to Nov 2026)",
    );
    await expect(jobs.nth(0)).toContainText(
      "Senior Backend Developer (Jun 2026 to Sep 2026)",
    );
    await expect(jobs.nth(1)).toContainText("Athurium");
    await expect(jobs.nth(1)).toContainText("Founder (Jul 2025 to present)");
    await expect(jobs.nth(2)).toContainText("Job Notified");
    await expect(jobs.nth(2)).toContainText(
      "Chief Operating Officer (Apr 2025 to Jun 2025)",
    );
    await expect(jobs.nth(2)).toContainText(
      "Senior Backend Developer (Jan 2025 to Apr 2025)",
    );
    await expect(jobs.nth(3)).toContainText("Freelance");
    await expect(jobs.nth(3)).toContainText(
      "Full-Stack Developer & Systems Engineer (Nov 2023 to present)",
    );

    await expect(page.locator("#shelf")).toContainText("The Workshop");
    await expect(
      page.locator('#shelf a[href="https://projects.warisul.com/"]'),
    ).toHaveText("projects.warisul.com");
    await expect(page.locator("#shelf")).toContainText("The homelab");
    await expect(
      page.locator('#shelf a[href="https://homelab.athurium.com"]'),
    ).toHaveText("homelab.athurium.com");
    await expect(
      page.locator('#shelf a[href="https://live.warisul.com"]'),
    ).toHaveText("See what's running");

    await expect(
      page.locator('#talk a[href="mailto:contact@warisul.com"]'),
    ).toHaveText("contact@warisul.com");
    await expect(
      page.locator('#talk a[href="https://github.com/wari-sul"]'),
    ).toHaveText("GitHub");
    await expect(
      page.locator('#talk a[href="https://www.linkedin.com/in/warisul-rafin"]'),
    ).toHaveText("LinkedIn");
    await expect(
      page.locator('#talk a[href="https://blog.warisul.com"]'),
    ).toHaveText("Blog");
    await expect(
      page.locator('#talk a[href="https://status.athurium.com"]'),
    ).toHaveText("Service status");
    await expect(page.locator(".readable-foot")).toHaveText(
      `© ${new Date().getFullYear()} SM Warisul A. Rafin`,
    );

    await assertNoHorizontalOverflow(page);
    for (const section of await readable.locator("section").all()) {
      const box = await section.boundingBox();
      expect(box).not.toBeNull();
      if (!box || !viewport) continue;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 0.5);
    }

    const startBox = await page.locator("#hello").boundingBox();
    const footerStart = await page.locator(".readable-foot").boundingBox();
    expect(startBox?.y ?? -1).toBeGreaterThanOrEqual(0);
    expect(footerStart?.y ?? 0).toBeGreaterThan(
      viewport?.height ?? layout.innerHeight,
    );

    await page.locator("#talk").scrollIntoViewIfNeeded();
    await expect(
      page.locator('#talk a[href="mailto:contact@warisul.com"]'),
    ).toBeVisible();
    const talkBox = await page.locator("#talk").boundingBox();
    expect(talkBox).not.toBeNull();
    if (talkBox) {
      expect(talkBox.y).toBeLessThan(viewport?.height ?? layout.innerHeight);
      expect(talkBox.y + talkBox.height).toBeGreaterThan(0);
    }
    const scrolledStart = await page.locator("#hello").boundingBox();
    expect(scrolledStart?.y ?? 0).toBeLessThan(0);

    await page.locator(".readable-foot").scrollIntoViewIfNeeded();
    await expect(page.locator(".readable-foot")).toBeVisible();
    const footerBox = await page.locator(".readable-foot").boundingBox();
    expect(footerBox).not.toBeNull();
    if (footerBox) {
      expect(footerBox.y + footerBox.height).toBeLessThanOrEqual(
        (viewport?.height ?? layout.innerHeight) + 0.5,
      );
    }

    tracker.assertClean();
    await context.close();
  });

  test("the page carries search, sharing and structured data", async ({
    page,
    request,
  }) => {
    const tracker = trackErrors(page);
    const htmlResponse = await request.get("/");
    expect(htmlResponse.status()).toBe(200);
    const html = await htmlResponse.text();
    expect(html).not.toContain("Client work stays under NDA.");
    expect(html).not.toContain("stays under NDA");
    expect(html).not.toContain("covered by NDAs");
    expect(html).not.toContain("confidentiality agreements");
    expect(html).toContain("Ask what I can share");

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    await expect(page).toHaveTitle(TITLE);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      DESCRIPTION,
    );
    await expect(page.locator('meta[name="application-name"]')).toHaveAttribute(
      "content",
      "Warisul",
    );
    for (const name of ["author", "creator", "publisher"]) {
      await expect(page.locator(`meta[name="${name}"]`)).toHaveAttribute(
        "content",
        "SM Warisul Alam Rafin",
      );
    }
    await expect(page.locator('meta[name="category"]')).toHaveAttribute(
      "content",
      "technology",
    );
    await expect(page.locator('meta[name="keywords"]')).toHaveAttribute(
      "content",
      /Chief Vision Officer.*Orpheus.*Athurium.*AI architect/,
    );
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "index, follow",
    );
    await expect(page.locator('meta[name="googlebot"]')).toHaveAttribute(
      "content",
      "index, follow, max-image-preview:large, max-snippet:-1",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://warisul.com/",
    );
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
      "content",
      "website",
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      "https://warisul.com/",
    );
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
      "content",
      "SM Warisul A. Rafin",
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      TITLE,
    );
    await expect(
      page.locator('meta[property="og:description"]'),
    ).toHaveAttribute("content", DESCRIPTION);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
      "content",
      "en_US",
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "https://warisul.com/og.png",
    );
    await expect(
      page.locator('meta[property="og:image:width"]'),
    ).toHaveAttribute("content", "1200");
    await expect(
      page.locator('meta[property="og:image:height"]'),
    ).toHaveAttribute("content", "630");
    await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute(
      "content",
      OG_ALT,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute(
      "content",
      TITLE,
    );
    await expect(
      page.locator('meta[name="twitter:description"]'),
    ).toHaveAttribute("content", DESCRIPTION);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      "https://warisul.com/og.png",
    );
    await expect(
      page.locator('meta[name="twitter:image:alt"]'),
    ).toHaveAttribute("content", OG_ALT);
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
      "content",
      "width=device-width,initial-scale=1",
    );
    expect(html).toMatch(
      /<meta name="theme-color" media="\(prefers-color-scheme: light\)" content="#ebeae8">/,
    );
    expect(html).toMatch(
      /<meta name="theme-color" media="\(prefers-color-scheme: dark\)" content="#161513">/,
    );
    const themeColors = await page.evaluate(() => {
      const w = window as unknown as {
        HZ: { WD: { P: { c: { top: number[] } } } };
      };
      const hex =
        "#" +
        w.HZ.WD.P.c.top.map((v) => v.toString(16).padStart(2, "0")).join("");
      return {
        hex,
        metas: [...document.querySelectorAll('meta[name="theme-color"]')].map(
          (el) => [el.getAttribute("media"), el.getAttribute("content")],
        ),
      };
    });
    expect(themeColors.metas).toEqual([
      ["(prefers-color-scheme: light)", themeColors.hex],
      ["(prefers-color-scheme: dark)", themeColors.hex],
    ]);

    await expect(
      page.locator('link[rel="icon"][sizes="32x32"]'),
    ).toHaveAttribute("href", "/favicon.ico");
    await expect(
      page.locator('link[rel="icon"][type="image/svg+xml"]'),
    ).toHaveAttribute("href", "/favicon.svg");
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
      "href",
      "/apple-touch-icon.png",
    );
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      "href",
      "/site.webmanifest",
    );
    await expect(page.locator('link[href*="favicon-32.png"]')).toHaveCount(0);
    await expect(page.locator('link[rel="shortcut icon"]')).toHaveCount(0);

    const raw = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(raw).not.toBeNull();
    const data = JSON.parse(raw ?? "") as {
      "@context": string;
      "@graph": Array<Record<string, unknown>>;
    };
    expect(data["@context"]).toBe("https://schema.org");
    expect(data["@graph"].map((node) => node["@type"])).toEqual([
      "Person",
      "Organization",
      "Organization",
      "Organization",
      "WebSite",
    ]);
    const findNode = (type: string, id: string) => {
      const node = data["@graph"].find(
        (n) => n["@type"] === type && n["@id"] === id,
      );
      if (!node) throw new Error(`JSON-LD is missing ${type} ${id}`);
      return node;
    };
    const person = findNode("Person", "https://warisul.com/#person");
    expect(person.name).toBe("SM Warisul Alam Rafin");
    expect(person.alternateName).toEqual([
      "SM Warisul A. Rafin",
      "Warisul Rafin",
      "Warisul",
    ]);
    expect(person.url).toBe("https://warisul.com/");
    expect(person.image).toEqual({
      "@type": "ImageObject",
      url: "https://warisul.com/ppic.png",
    });
    expect(person.jobTitle).toBe("Chief Vision Officer");
    expect(person.description).toContain("Orpheus Pvt. Ltd.");
    expect(person.worksFor).toEqual({
      "@id": "https://orpheuslimited.com/#organization",
    });
    expect(person.affiliation).toEqual({
      "@id": "https://athurium.com/#organization",
    });
    expect(person.sameAs).toEqual([
      "https://github.com/wari-sul",
      "https://www.linkedin.com/in/warisul-rafin",
      "https://blog.warisul.com",
    ]);
    expect(person.hasOccupation).toEqual({
      "@type": "Role",
      roleName: "Full-Stack Developer & Systems Engineer",
      startDate: "2023-11",
      hasOccupation: { "@type": "Occupation", name: "Software Engineer" },
    });

    const orpheus = findNode(
      "Organization",
      "https://orpheuslimited.com/#organization",
    );
    expect(orpheus.name).toBe("Orpheus");
    expect(orpheus.legalName).toBe("Orpheus Pvt. Ltd.");
    expect(orpheus.url).toBe("https://orpheuslimited.com/");
    expect(orpheus.employee).toEqual([
      {
        "@type": "EmployeeRole",
        roleName: "Senior Backend Developer",
        startDate: "2026-06",
        endDate: "2026-09",
        employee: { "@id": "https://warisul.com/#person" },
      },
      {
        "@type": "EmployeeRole",
        roleName: "Director of the SaaS Department",
        startDate: "2026-09",
        endDate: "2026-11",
        employee: { "@id": "https://warisul.com/#person" },
      },
      {
        "@type": "EmployeeRole",
        roleName: "Chief Vision Officer",
        startDate: "2026-11",
        employee: { "@id": "https://warisul.com/#person" },
      },
    ]);

    const athurium = findNode(
      "Organization",
      "https://athurium.com/#organization",
    );
    expect(athurium.name).toBe("Athurium");
    expect(athurium.url).toBe("https://athurium.com/");
    expect(athurium.foundingDate).toBe("2025-07");
    expect(athurium.founder).toEqual({
      "@id": "https://warisul.com/#person",
    });

    const notified = findNode(
      "Organization",
      "https://warisul.com/#org-jobnotified",
    );
    expect(notified.name).toBe("Job Notified");
    expect(notified.employee).toEqual([
      {
        "@type": "EmployeeRole",
        roleName: "Senior Backend Developer",
        startDate: "2025-01",
        endDate: "2025-04",
        employee: { "@id": "https://warisul.com/#person" },
      },
      {
        "@type": "EmployeeRole",
        roleName: "Chief Operating Officer",
        startDate: "2025-04",
        endDate: "2025-06",
        employee: { "@id": "https://warisul.com/#person" },
      },
    ]);

    const website = findNode("WebSite", "https://warisul.com/#website");
    expect(website.url).toBe("https://warisul.com/");
    expect(website.name).toBe("SM Warisul Alam Rafin");
    expect(website.description).toBe(DESCRIPTION);
    expect(website.inLanguage).toBe("en");
    expect(website.publisher).toEqual({
      "@id": "https://warisul.com/#person",
    });
    expect(website.author).toEqual({
      "@id": "https://warisul.com/#person",
    });

    const assets = [
      ["/favicon.svg", "image/svg+xml"],
      ["/favicon.ico", "icon"],
      ["/apple-touch-icon.png", "image/png"],
      ["/og.png", "image/png"],
      ["/ppic.png", "image/png"],
    ] as const;
    for (const [path, type] of assets) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      expect(res.headers()["content-type"] ?? "", path).toContain(type);
      expect((await res.body()).byteLength, path).toBeGreaterThan(0);
    }

    const manifestRes = await request.get("/site.webmanifest");
    expect(manifestRes.status(), "/site.webmanifest").toBe(200);
    expect(
      manifestRes.headers()["content-type"] ?? "",
      "/site.webmanifest",
    ).toContain("manifest+json");
    const manifest = JSON.parse(await manifestRes.text()) as {
      icons?: Array<{ src?: string; type?: string }>;
    };
    expect(manifest.icons?.length ?? 0).toBeGreaterThan(0);
    for (const icon of manifest.icons ?? []) {
      expect(icon.src, "manifest icon src").toBeTruthy();
      const iconRes = await request.get(icon.src ?? "");
      expect(iconRes.status(), icon.src).toBe(200);
      if (icon.type) {
        expect(iconRes.headers()["content-type"] ?? "", icon.src).toContain(
          icon.type,
        );
      }
      expect((await iconRes.body()).byteLength, icon.src).toBeGreaterThan(0);
    }

    tracker.assertClean();
  });

  test("robots, sitemap, llms.txt and cache headers are published", async ({
    request,
  }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(robots.headers()["content-type"]).toContain("text/plain");
    const robotsText = await robots.text();
    expect(robotsText).toContain("User-agent: *");
    expect(robotsText).toContain("Allow: /");
    expect(robotsText).toContain("Sitemap: https://warisul.com/sitemap.xml");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(sitemap.headers()["content-type"]).toContain("xml");
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(sitemapText).toContain(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    );
    expect(sitemapText).toContain("<loc>https://warisul.com/</loc>");

    const llms = await request.get("/llms.txt");
    expect(llms.status()).toBe(200);
    expect(llms.headers()["content-type"]).toContain("text/plain");
    const llmsText = await llms.text();
    expect(llmsText).toContain("# SM Warisul Alam Rafin");
    expect(llmsText).toContain("Orpheus Pvt. Ltd.");
    expect(llmsText).not.toContain("Ltd..");
    expect(llmsText).toContain("https://warisul.com/#about");
    expect(llmsText).toContain("https://warisul.com/#soft");
    expect(llmsText).toContain("contact@warisul.com");
    expect(llmsText).toContain("https://projects.warisul.com/");
    expect(llmsText).not.toContain("covered by NDAs");
    expect(llmsText).not.toContain("stays under NDA");

    const sectionIds = new Set([
      "hello",
      "soft",
      "many",
      "ai",
      "web",
      "apps",
      "game",
      "how",
      "about",
      "nda",
      "shelf",
      "talk",
    ]);
    const anchors = [
      ...llmsText.matchAll(/https:\/\/warisul\.com\/#([a-z0-9-]+)/g),
    ].map((match) => match[1]);
    expect(anchors.length).toBeGreaterThan(0);
    for (const anchor of anchors) {
      expect(sectionIds.has(anchor), `llms.txt anchor #${anchor}`).toBe(true);
    }

    const headers = await request.get("/_headers");
    expect(headers.status()).toBe(200);
    const headersText = await headers.text();
    const maxAge = (path: string): number | undefined => {
      const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const block = headersText.match(
        new RegExp(
          `^${escaped}\\n[ \\t]+Cache-Control: public, max-age=(\\d+)$`,
          "m",
        ),
      );
      return block ? Number(block[1]) : undefined;
    };
    expect(maxAge("/fonts/*")).toBe(2592000);
    expect(maxAge("/qd_infer.js")).toBe(604800);
    expect(maxAge("/qd_model.js")).toBe(604800);
    expect(headersText).not.toContain("/favicon-32.png");
    expect(maxAge("/favicon-32.png"), "/favicon-32.png").toBeUndefined();
    for (const asset of [
      "/favicon.svg",
      "/favicon.ico",
      "/apple-touch-icon.png",
      "/icon-*",
      "/site.webmanifest",
      "/og.png",
      "/ppic.png",
    ]) {
      expect(maxAge(asset), asset).toBe(86400);
    }
  });

  test("fonts are self-hosted and the page makes no Google Fonts requests", async ({
    page,
    baseURL,
  }) => {
    if (!baseURL) throw new Error("Playwright baseURL is not configured");
    const tracker = trackErrors(page);
    const log = watchRequests(page, baseURL);
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(TITLE);
    await assertSelfHostedFonts(page, log, baseURL);
    tracker.assertClean();
  });

  test("shows Orpheus Pvt. Ltd. in copy, keeps Orpheus on the star trail, and keeps the tab title while scrolling", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const tracker = trackErrors(page);
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await waitForReady(page, tracker);

    await expect(page).toHaveTitle(TITLE);
    await expect(page.locator("#hello .pos")).toContainText(
      "Orpheus Pvt. Ltd., a software",
    );
    expect(await page.locator("#hello .pos").textContent()).not.toContain(
      "Ltd..",
    );

    const shortBtn = page.locator("#short");
    if (await shortBtn.isVisible()) {
      await shortBtn.click();
    } else {
      await page.locator("#all").click();
      await page.locator("#map [data-short]").click();
    }
    await expect(page.locator("#brief")).toHaveAttribute("open", "");
    const briefText = (await page.locator("#brief").textContent()) ?? "";
    expect(briefText).toContain(
      "Chief Vision Officer at Orpheus Pvt. Ltd., a software & AI studio.",
    );
    expect(briefText).not.toContain("Ltd..");
    await page.locator("#brief [data-x]").click();

    await goToPos(page, 4.5);
    await expect(page).toHaveTitle(TITLE);

    await goToPos(page, 7.9);
    await expect(page).toHaveTitle(TITLE);
    await expect(page.locator("#about .job h3").last()).toHaveText(
      "Orpheus Pvt. Ltd.",
    );
    await expect(page.locator('#about .tg[data-t="j3"]')).toHaveText("Orpheus");

    await goToPos(page, 10.6);
    await expect(page).toHaveTitle(TITLE);
    tracker.assertClean();
  });

  test("the 404 page uses self-hosted fonts and no Google Fonts", async ({
    page,
    baseURL,
  }) => {
    if (!baseURL) throw new Error("Playwright baseURL is not configured");
    const tracker = trackErrors(page);
    const log = watchRequests(page, baseURL);
    const response = await page.goto("/404.html");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle("Page not found, SM Warisul A. Rafin");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
    await expect(
      page.locator('link[rel="icon"][sizes="32x32"]'),
    ).toHaveAttribute("href", "/favicon.ico");
    await expect(
      page.locator('link[rel="icon"][type="image/svg+xml"]'),
    ).toHaveAttribute("href", "/favicon.svg");
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
      "href",
      "/apple-touch-icon.png",
    );
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      "href",
      "/site.webmanifest",
    );
    await expect(page.locator('link[href*="favicon-32.png"]')).toHaveCount(0);
    await assertSelfHostedFonts(page, log, baseURL);
    tracker.assertClean();
  });

  test("images, icons and manifest contain no C2PA or AI metadata", () => {
    const publicDir = join(process.cwd(), "public");
    const publicFiles = readdirSync(publicDir)
      .filter((name) =>
        /^(favicon\..*|apple-touch-icon\.png|icon-.*\.png|site\.webmanifest|og\.png|ppic\.png)$/.test(
          name,
        ),
      )
      .sort()
      .map((name) => join("public", name));
    const files = ["src/assets/me.webp", ...publicFiles];
    expect(publicFiles).toContain("public/icon-512.png");
    expect(publicFiles).toContain("public/site.webmanifest");

    for (const relPath of files) {
      const content = readFileSync(join(process.cwd(), relPath), "latin1");
      expect(content, relPath).not.toMatch(/c2pa|anthropic|claude/i);
      if (relPath === "src/assets/me.webp") {
        expect(content, relPath).not.toMatch(/jumb/i);
      }
    }
  });
});
