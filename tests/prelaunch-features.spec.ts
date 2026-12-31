import { type Browser, expect, type Page, test } from "@playwright/test";
import {
  assertWebglActive,
  goToPos,
  trackErrors,
  waitForReady,
} from "./helpers";

interface Box {
  t: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

function overlaps(a: Box, b: Box, slack = 0.5): boolean {
  return (
    Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > slack &&
    Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > slack
  );
}

function expectClear(a: Box[], b: Box[], label: string): void {
  for (const p of a) {
    for (const q of b) {
      expect(overlaps(p, q), `${label}: "${p.t}" overlaps "${q.t}"`).toBe(
        false,
      );
    }
  }
}

function expectSelfClear(boxes: Box[], label: string): void {
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      expect(overlaps(a, b), `${label}: "${a.t}" overlaps "${b.t}"`).toBe(
        false,
      );
    }
  }
}

function expectInViewport(
  boxes: Box[],
  width: number,
  height: number,
  label: string,
  slack = 2,
): void {
  for (const b of boxes) {
    expect(
      b.x,
      `${label}: "${b.t}" starts left of viewport`,
    ).toBeGreaterThanOrEqual(-slack);
    expect(
      b.y,
      `${label}: "${b.t}" starts above viewport`,
    ).toBeGreaterThanOrEqual(-slack);
    expect(
      b.x + b.w,
      `${label}: "${b.t}" runs past right edge`,
    ).toBeLessThanOrEqual(width + slack);
    expect(
      b.y + b.h,
      `${label}: "${b.t}" runs past bottom edge`,
    ).toBeLessThanOrEqual(height + slack);
  }
}

async function visibleBoxes(page: Page, selector: string): Promise<Box[]> {
  return page.evaluate((sel) => {
    const out: Box[] = [];
    for (const el of document.querySelectorAll<HTMLElement>(sel)) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      let op = 1;
      for (let n: HTMLElement | null = el; n; n = n.parentElement) {
        op *= Number(getComputedStyle(n).opacity);
      }
      if (op < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      out.push({
        t: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 32),
        x: r.x,
        y: r.y,
        w: r.width,
        h: r.height,
      });
    }
    return out;
  }, selector);
}

function headerBoxes(page: Page): Promise<Box[]> {
  return visibleBoxes(page, "header .brand, header #dial, header .go");
}

const CREDIT_TEXT =
  "Trained on the “Quick, Draw!” dataset by Google (CC BY 4.0).";

const ANCHOR_ALIASES = [
  ["hero", "hello", 0],
  ["software", "soft", 1],
  ["websites", "web", 3],
  ["how-it-works", "how", 6],
  ["about-nda", "nda", 8],
  ["contact", "talk", 10],
] as const;

async function openAt(
  browser: Browser,
  viewport: { width: number; height: number },
  opts: {
    url?: string;
    touch?: boolean;
    mockDate?: Date;
  } = {},
) {
  const context = await browser.newContext({
    viewport,
    hasTouch: opts.touch ?? false,
  });
  const page = await context.newPage();
  if (opts.mockDate) {
    await page.clock.install({ time: opts.mockDate });
    await page.clock.resume();
  }
  const tracker = trackErrors(page);
  await page.goto(opts.url ?? "/");
  await waitForReady(page, tracker);
  return { context, page, tracker };
}

test.describe("pre-launch features (#39)", () => {
  test("Quick, Draw! CC BY 4.0 credit is visible without overlap across desktop, phone, landscape, and no-JS", async ({
    browser,
    baseURL,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const views = [
      { width: 1280, height: 800, touch: false },
      { width: 390, height: 844, touch: true },
      { width: 844, height: 390, touch: true },
    ];
    for (const v of views) {
      const label = `${v.width}x${v.height}`;
      const { context, page, tracker } = await openAt(browser, v, {
        touch: v.touch,
      });
      await goToPos(page, 5.4);
      const credit = page.locator("#gm .cr");
      await expect(credit, `${label}: credit visible`).toBeVisible();
      await expect(credit, `${label}: credit text`).toHaveText(CREDIT_TEXT);

      const gmChildren = await visibleBoxes(
        page,
        "#gm h2, #gm p, #gm output, #gm button, #gm .cr",
      );
      const pad = await visibleBoxes(page, "#padw");
      const header = await headerBoxes(page);
      expect(
        gmChildren.length,
        `${label}: #gm children`,
      ).toBeGreaterThanOrEqual(6);
      expect(pad.length, `${label}: #padw`).toBe(1);
      expectClear(gmChildren, pad, `${label}: #gm vs #padw`);
      expectClear(gmChildren, header, `${label}: #gm vs header`);
      expectSelfClear(gmChildren, `${label}: #gm children`);
      expectInViewport([...gmChildren, ...pad], v.width, v.height, label);

      tracker.assertClean();
      await context.close();
    }

    // No-JS readable fallback
    const noJsContext = await browser.newContext({
      javaScriptEnabled: false,
      baseURL: baseURL ?? undefined,
    });
    const noJsPage = await noJsContext.newPage();
    const tracker = trackErrors(noJsPage);
    await noJsPage.goto("/");
    const readableCredit = noJsPage.locator("#game .readable-credit");
    await expect(readableCredit).toBeVisible();
    await expect(readableCredit).toHaveText(CREDIT_TEXT);
    tracker.assertClean();
    await noJsContext.close();
  });

  test("legacy v2 section anchors redirect cleanly on initial load and hashchange without breaking v3 anchors or #plain/#pace", async ({
    browser,
    baseURL,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "runs once on desktop");

    for (const [alias, target, index] of ANCHOR_ALIASES) {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await page.goto(`/#${alias}`);
      await waitForReady(page, tracker);

      await expect
        .poll(() => new URL(page.url()).hash, { timeout: 5000 })
        .toBe(`#${target}`);
      await expect(page.locator(`section#${target}`)).toHaveClass(/live/);
      const pos = await page.evaluate(
        () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
      );
      expect(Math.floor(pos), `/#${alias} -> #${target} pos`).toBe(index);

      // Back navigation does not get trapped in a redirect loop.
      await page.goBack();
      await expect
        .poll(() => new URL(page.url()).hash, { timeout: 5000 })
        .toBe("");

      tracker.assertClean();
      await context.close();
    }

    // hashchange in the same tab
    const { context, page, tracker } = await openAt(browser, {
      width: 1280,
      height: 800,
    });
    for (const [alias, target, index] of [
      ["software", "soft", 1],
      ["contact", "talk", 10],
      ["hero", "hello", 0],
    ] as const) {
      await page.evaluate((h) => {
        window.location.hash = `#${h}`;
      }, alias);
      await expect
        .poll(() => new URL(page.url()).hash, { timeout: 5000 })
        .toBe(`#${target}`);
      await expect
        .poll(
          () =>
            page.evaluate(
              () =>
                (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
            ),
          { timeout: 10_000 },
        )
        .toBeGreaterThanOrEqual(index);
      await expect
        .poll(
          () =>
            page.evaluate(
              () =>
                (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
            ),
          { timeout: 10_000 },
        )
        .toBeLessThan(index + 1);
      await expect(page.locator(`section#${target}`)).toHaveClass(/live/);
    }

    // Valid v3 anchor stays untouched (fresh navigation so initial hash load runs)
    await page.goto("about:blank");
    await page.goto("/#soft");
    await waitForReady(page, tracker);
    expect(new URL(page.url()).hash).toBe("#soft");
    await expect(page.locator("section#soft")).toHaveClass(/live/);

    // #plain and #pace still work unchanged
    await page.goto("about:blank");
    await page.goto("/#plain");
    await waitForReady(page, tracker);
    expect(new URL(page.url()).hash).toBe("#plain");
    const cpu = await page.evaluate(
      () => (window as unknown as { HZ: { cpu: boolean } }).HZ.cpu,
    );
    expect(cpu).toBe(true);

    await page.goto("about:blank");
    await page.goto("/#pace");
    await waitForReady(page, tracker);
    expect(new URL(page.url()).hash).toBe("#pace");
    await expect(page.locator("#pace")).toBeVisible();

    tracker.assertClean();
    await context.close();

    // No-JS alias anchors exist inside their corresponding sections
    const noJsContext = await browser.newContext({
      javaScriptEnabled: false,
      baseURL: baseURL ?? undefined,
    });
    const noJsPage = await noJsContext.newPage();
    const noJsTracker = trackErrors(noJsPage);
    await noJsPage.goto("/");
    for (const [alias, target] of [
      ["hero", "hello"],
      ["software", "soft"],
      ["websites", "web"],
      ["how-it-works", "how"],
      ["about-nda", "about"],
      ["contact", "talk"],
    ] as const) {
      await expect(noJsPage.locator(`section#${target} #${alias}`)).toHaveCount(
        1,
      );
    }
    noJsTracker.assertClean();
    await noJsContext.close();
  });

  test("job star trails and Present dates stay at 2026 in Dec 2026 and extend cleanly into 2027+", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");

    // 1) Dec 2026 baseline: END_M = 48 -> 2024, 2025, 2026 only
    {
      const { context, page, tracker } = await openAt(
        browser,
        { width: 1280, height: 800 },
        { mockDate: new Date("2026-12-15T12:00:00Z") },
      );
      await assertWebglActive(page);
      await goToPos(page, 7.9);
      await page.waitForTimeout(400);
      const info = await page.evaluate(() => {
        const w = window as unknown as {
          W: { jobs: { roles: [string, string, string, number, number][] }[] };
          HZ: { s: { month: number } };
        };
        const ends = w.W.jobs
          .flatMap((j) => j.roles)
          .filter((r) => r[2] === "present")
          .map((r) => r[4]);
        const tags = [...document.querySelectorAll("#about .tg")]
          .filter(
            (e) =>
              getComputedStyle(e).visibility === "visible" &&
              Number(getComputedStyle(e).opacity) > 0.05,
          )
          .map((e) => e.textContent?.trim());
        return { ends, month: w.HZ.s.month, tags };
      });
      expect(info.ends).toEqual([48, 48, 48]);
      expect(info.month).toBeCloseTo(48.3, 1);
      expect(info.tags).not.toContain("2027");
      expect(info.tags).toContain("2025");
      expect(info.tags).toContain("2026");
      tracker.assertClean();
      await context.close();
    }

    // 2) Mid-2027 (2027-06-15 -> END_M = 54): 2027 tag appears with zero overlap in WebGL & #plain
    const mock2027 = new Date("2027-06-15T12:00:00Z");
    const views = [
      { width: 1280, height: 800, touch: false, plain: false },
      { width: 390, height: 844, touch: true, plain: false },
      { width: 844, height: 390, touch: true, plain: false },
      { width: 1280, height: 800, touch: false, plain: true },
    ];

    for (const v of views) {
      const label = `${v.width}x${v.height}${v.plain ? " #plain" : ""}`;
      const { context, page, tracker } = await openAt(browser, v, {
        url: v.plain ? "/#plain" : "/",
        touch: v.touch,
        mockDate: mock2027,
      });
      if (!v.plain) await assertWebglActive(page);
      else {
        const cpu = await page.evaluate(
          () => (window as unknown as { HZ: { cpu: boolean } }).HZ.cpu,
        );
        expect(cpu, `${label}: CPU path`).toBe(true);
      }

      await goToPos(page, 7.9);
      await page.waitForTimeout(500);

      const state = await page.evaluate(() => {
        const w = window as unknown as {
          W: { jobs: { roles: [string, string, string, number, number][] }[] };
          HZ: { s: { month: number } };
        };
        const ends = w.W.jobs
          .flatMap((j) => j.roles)
          .filter((r) => r[2] === "present")
          .map((r) => r[4]);
        return {
          ends,
          month: w.HZ.s.month,
        };
      });
      expect(state.ends, `${label}: present ends`).toEqual([54, 54, 54]);
      expect(state.month, `${label}: s.month`).toBeCloseTo(54.3, 1);

      let trailSw: number[] = [];
      await expect
        .poll(
          async () => {
            trailSw = await page.evaluate(() => {
              const tr = (
                window as unknown as {
                  HZ: {
                    G: {
                      trail?: { j: [number, number, number, number][] } | null;
                    };
                  };
                }
              ).HZ.G.trail;
              return tr ? tr.j.map((arc) => arc[3] - arc[2]) : [];
            });
            return trailSw.length;
          },
          { timeout: 10_000 },
        )
        .toBe(4);
      for (const sw of trailSw) {
        expect(sw, `${label}: arc sweep stays < 2*PI`).toBeLessThan(
          Math.PI * 2 * 0.9,
        );
      }

      const header = await headerBoxes(page);
      const jobs = await visibleBoxes(page, "#about .job");
      const jobTags = await visibleBoxes(page, "#about .tg");
      expect(jobs.length, `${label}: job card`).toBe(1);
      expect(
        jobTags.some((b) => b.t === "2027"),
        `${label}: 2027 tag is visible`,
      ).toBe(true);
      expect(
        jobTags.some((b) => b.t.includes("Orpheus")),
        `${label}: Orpheus tag is visible`,
      ).toBe(true);
      expectSelfClear(jobTags, `${label}: job tags`);
      expectClear(jobTags, jobs, `${label}: job tags vs card`);
      expectClear(jobTags, header, `${label}: job tags vs header`);
      expectClear(jobs, header, `${label}: job card vs header`);
      expectInViewport([...jobTags, ...jobs], v.width, v.height, label);

      tracker.assertClean();
      await context.close();
    }
  });
});
