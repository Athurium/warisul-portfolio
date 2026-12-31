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

async function expectReadableStop(page: Page, selector: string, label: string) {
  await expect
    .poll(
      async () =>
        page.evaluate((sel) => {
          const el = document.querySelector<HTMLElement>(sel);
          if (!el) return 0;
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden") return 0;
          let op = 1;
          for (let n: HTMLElement | null = el; n; n = n.parentElement) {
            op *= Number(getComputedStyle(n).opacity);
          }
          const r = el.getBoundingClientRect();
          return r.width > 1 && r.height > 1 ? op : 0;
        }, selector),
      { timeout: 10_000, message: `${label}: ${selector} opacity > 0.5` },
    )
    .toBeGreaterThan(0.5);
}

const CREDIT_TEXT =
  "Trained on the “Quick, Draw!” dataset by Google (CC BY 4.0).";

const ANCHOR_ALIASES = [
  ["hero", "hello", 0, 0, "#hint"],
  ["software", "soft", 1, 0.42, '#soft .note[data-b="1"]'],
  ["websites", "web", 3, 0.6, "#fc button"],
  ["how-it-works", "how", 6, 0.14, "#how .how"],
  ["about-nda", "nda", 8, 0.45, "#ndx .rd"],
  ["contact", "talk", 10, 0.9, "#tk h2"],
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
  test("Quick, Draw! credit sits behind a ? toggle without overlap across desktop, phone, small phone, short phone, landscape, and no-JS", async ({
    browser,
    baseURL,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const views = [
      { width: 1280, height: 800, touch: false },
      { width: 390, height: 844, touch: true },
      { width: 375, height: 667, touch: true },
      { width: 375, height: 553, touch: true },
      { width: 320, height: 568, touch: true },
      { width: 844, height: 390, touch: true },
    ];
    for (const v of views) {
      const label = `${v.width}x${v.height}`;
      const { context, page, tracker } = await openAt(browser, v, {
        touch: v.touch,
      });
      await goToPos(page, 5.4);

      const toggle = page.getByRole("button", {
        name: "Drawing dataset credit",
      });
      const popover = page.locator("#gmt");
      await expect(toggle, `${label}: ? button visible`).toBeVisible();
      await expect(toggle).toHaveAttribute(
        "aria-label",
        "Drawing dataset credit",
      );
      await expect(toggle.locator("svg")).toHaveCount(1);
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(popover, `${label}: credit hidden initially`).toBeHidden();

      // Verify #gmi stays inline with "there." (never wraps onto its own orphan line)
      if (v.width === 390) {
        for (let k = 0; k < 5; k++) {
          const sameLine = await page.evaluate(() => {
            const nw = document.querySelector("#gm .nw");
            const btn = document.getElementById("gmi");
            if (!nw || !btn || !nw.firstChild) return null;
            const r = document.createRange();
            r.selectNodeContents(nw.firstChild);
            const tRect = r.getBoundingClientRect();
            const bRect = btn.getBoundingClientRect();
            return {
              dy: Math.abs(
                tRect.top + tRect.height / 2 - (bRect.top + bRect.height / 2),
              ),
              rightOfText: bRect.left >= tRect.right - 12,
            };
          });
          expect(sameLine, `${label}: #gm .nw range`).not.toBeNull();
          expect(sameLine?.dy, `${label}: ? inline with there.`).toBeLessThan(
            12,
          );
          expect(sameLine?.rightOfText, `${label}: ? follows there.`).toBe(
            true,
          );
          await page.locator("#nw").click();
        }
      }

      const gmiHit = await page.evaluate(() => {
        const b = document.getElementById("gmi");
        if (!b) return false;
        const r = b.getBoundingClientRect();
        const hit = document.elementFromPoint(
          r.left + r.width / 2,
          r.top + r.height / 2,
        );
        return Boolean(hit && (hit === b || b.contains(hit)));
      });
      expect(gmiHit, `${label}: #gmi is hittable`).toBe(true);

      const gmRows = await visibleBoxes(
        page,
        "#gm h2, #gm .gmp, #gm output, #gm button.bt",
      );
      const gmiBox = await visibleBoxes(page, "#gm #gmi");
      const pad = await visibleBoxes(page, "#padw");
      const header = await headerBoxes(page);
      expect(gmRows.length, `${label}: #gm rows`).toBeGreaterThanOrEqual(5);
      expect(gmiBox.length, `${label}: #gmi`).toBe(1);
      expect(pad.length, `${label}: #padw`).toBe(1);
      expectClear([...gmRows, ...gmiBox], pad, `${label}: #gm vs #padw`);
      expectClear([...gmRows, ...gmiBox], header, `${label}: #gm vs header`);
      expectSelfClear(gmRows, `${label}: #gm rows`);
      expectInViewport(
        [...gmRows, ...gmiBox, ...pad],
        v.width,
        v.height,
        label,
      );

      // Open via click/tap
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(popover, `${label}: popover opens`).toBeVisible();
      await expect(popover).toContainText("Quick, Draw!");
      await expect(popover).toContainText("CC BY 4.0");
      const popBox = await visibleBoxes(page, "#gmt");
      expect(popBox.length, `${label}: popover box`).toBe(1);
      expectInViewport(popBox, v.width, v.height, `${label}: popover`);

      // Close via Escape
      await page.keyboard.press("Escape");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(popover, `${label}: Escape closes popover`).toBeHidden();

      // Re-open and close via starting a pointer stroke on #pad (no click needed)
      await toggle.click();
      await expect(popover).toBeVisible();
      const padBox = await page.locator("#pad").boundingBox();
      expect(padBox).not.toBeNull();
      if (padBox) {
        await page.mouse.move(padBox.x + 20, padBox.y + 20);
        await page.mouse.down();
        await page.mouse.move(padBox.x + 60, padBox.y + 40);
        await expect(toggle).toHaveAttribute("aria-expanded", "false");
        await expect(
          popover,
          `${label}: pointerdown stroke on #pad closes popover`,
        ).toBeHidden();
        await page.mouse.up();
      }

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

  test("legacy v2 section anchors land on readable stops on initial load and hashchange, preserving query", async ({
    browser,
    baseURL,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "runs once on desktop");

    for (const [alias, target, index, offset, probe] of ANCHOR_ALIASES) {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await page.goto(`/?ref=v2#${alias}`);
      await waitForReady(page, tracker);

      await expect
        .poll(() => new URL(page.url()).hash, { timeout: 5000 })
        .toBe(`#${target}`);
      expect(new URL(page.url()).search).toBe("?ref=v2");
      await expect(page.locator(`section#${target}`)).toHaveClass(/live/);
      const pos = await page.evaluate(
        () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
      );
      expect(pos, `/?ref=v2#${alias} -> #${target} pos`).toBeCloseTo(
        index + offset,
        1,
      );
      await expectReadableStop(page, probe, `initial #${alias}`);

      // Back navigation does not get trapped in a redirect loop.
      await page.goBack();
      await expect
        .poll(() => new URL(page.url()).hash, { timeout: 5000 })
        .toBe("");

      tracker.assertClean();
      await context.close();
    }

    // Double-slash alias URLs must not throw SecurityError in replaceState
    {
      if (!baseURL) throw new Error("Playwright baseURL is not configured");
      const origin = new URL(baseURL).origin;
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto(`${origin}//?a=1#software`);
      await waitForReady(page, tracker);
      await expect
        .poll(() => new URL(page.url()).hash, { timeout: 5000 })
        .toBe("#soft");
      expect(new URL(page.url()).search).toBe("?a=1");
      await expect(page.locator("section#soft")).toHaveClass(/live/);
      tracker.assertClean();
      await context.close();
    }

    // hashchange in the same tab
    const { context, page, tracker } = await openAt(browser, {
      width: 1280,
      height: 800,
    });
    for (const [alias, target, index, offset, probe] of [
      ANCHOR_ALIASES[1],
      ANCHOR_ALIASES[4],
      ANCHOR_ALIASES[5],
      ANCHOR_ALIASES[0],
    ]) {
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
        .toBeCloseTo(index + offset, 1);
      await expect(page.locator(`section#${target}`)).toHaveClass(/live/);
      await expectReadableStop(page, probe, `hashchange #${alias}`);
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

  test("job star trails and Present dates stay at 2026 in Dec 2026 and extend cleanly into Jan & Jun 2027+", async ({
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
          W: {
            end: number;
            jobs: { roles: [string, string, string, number, number][] }[];
          };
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
        return { end: w.W.end, ends, month: w.HZ.s.month, tags };
      });
      expect(info.end).toBe(48);
      expect(info.ends).toEqual([48, 48, 48]);
      expect(info.month).toBeCloseTo(48.3, 1);
      expect(info.tags).not.toContain("2027");
      expect(info.tags).toContain("2025");
      expect(info.tags).toContain("2026");
      await expect(page.locator("#tk footer")).toContainText(
        "© 2026 SM Warisul A. Rafin",
      );
      tracker.assertClean();
      await context.close();
    }

    // 2) Jan 2027 (2027-01-15 -> END_M = 49): 2027 must be visible on desktop without overlap
    {
      const { context, page, tracker } = await openAt(
        browser,
        { width: 1280, height: 800 },
        { mockDate: new Date("2027-01-15T12:00:00Z") },
      );
      await assertWebglActive(page);
      await goToPos(page, 7.9);
      await page.waitForTimeout(500);

      const header = await headerBoxes(page);
      const jobs = await visibleBoxes(page, "#about .job");
      const jobTags = await visibleBoxes(page, "#about .tg");
      expect(jobs.length, "Jan 2027: job card").toBe(1);
      expect(
        jobTags.some((b) => b.t === "2027"),
        "Jan 2027: 2027 tag is visible on desktop",
      ).toBe(true);
      expect(
        jobTags.some((b) => b.t.includes("Freelance")),
        "Jan 2027: Freelance tag is visible",
      ).toBe(true);
      expectSelfClear(jobTags, "Jan 2027: job tags");
      expectClear(jobTags, jobs, "Jan 2027: job tags vs card");
      expectClear(jobTags, header, "Jan 2027: job tags vs header");
      expectInViewport([...jobTags, ...jobs], 1280, 800, "Jan 2027");

      tracker.assertClean();
      await context.close();
    }

    // 3) Mid-2027 (2027-06-15 -> END_M = 54): 2027 tag + exact JB/W.jobs arc endpoint parity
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

      let trailData: {
        end: number;
        ends: number[];
        month: number;
        actualEnds: number[];
        expectedEnds: number[];
        sweeps: number[];
      } = {
        end: 0,
        ends: [],
        month: 0,
        actualEnds: [],
        expectedEnds: [],
        sweeps: [],
      };

      await expect
        .poll(
          async () => {
            trailData = await page.evaluate(() => {
              const w = window as unknown as {
                W: {
                  end: number;
                  jobs: {
                    roles: [string, string, string, number, number][];
                  }[];
                };
                HZ: {
                  s: { month: number };
                  G: {
                    trail?: {
                      m: number;
                      j: [number, number, number, number][];
                    } | null;
                  };
                };
              };
              const end = w.W.end;
              const ends = w.W.jobs
                .flatMap((j) => j.roles)
                .filter((r) => r[2] === "present")
                .map((r) => r[4]);
              const tr = w.HZ.G.trail;
              if (!tr) {
                return {
                  end,
                  ends,
                  month: w.HZ.s.month,
                  actualEnds: [],
                  expectedEnds: [],
                  sweeps: [],
                };
              }
              const A = (Math.PI * 2 * 0.86) / (end - 10 + 0.3);
              const th = (m: number) => Math.PI * 0.62 + (m - 10) * A;
              // Order in JB: [Freelance (3), Job Notified (2), Athurium (1), Orpheus (0)]
              const expectedJobs = [3, 2, 1, 0].map((idx) => {
                const roles = w.W.jobs[idx].roles;
                return {
                  start: Math.min(...roles.map((r) => r[3])),
                  end: Math.max(...roles.map((r) => r[4])),
                };
              });
              const expectedEnds = expectedJobs.map((jb) =>
                th(Math.min(jb.end + 0.3, Math.max(jb.start, w.HZ.s.month))),
              );
              return {
                end,
                ends,
                month: w.HZ.s.month,
                actualEnds: tr.j.map((arc) => arc[3]),
                expectedEnds,
                sweeps: tr.j.map((arc) => arc[3] - arc[2]),
              };
            });
            return trailData.actualEnds.length;
          },
          { timeout: 10_000 },
        )
        .toBe(4);

      expect(trailData.end, `${label}: W.end`).toBe(54);
      expect(trailData.ends, `${label}: present ends`).toEqual([54, 54, 54]);
      expect(trailData.month, `${label}: s.month`).toBeCloseTo(54.3, 1);
      await expect(page.locator("#tk footer")).toContainText(
        "© 2027 SM Warisul A. Rafin",
      );
      for (let i = 0; i < 4; i++) {
        expect(
          trailData.actualEnds[i],
          `${label}: arc ${i} end angle matches W.jobs`,
        ).toBeCloseTo(trailData.expectedEnds[i], 5);
        expect(
          trailData.sweeps[i],
          `${label}: arc ${i} sweep < 2*PI`,
        ).toBeLessThan(Math.PI * 2 * 0.9);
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
