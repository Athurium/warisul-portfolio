import { chromium, expect, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

interface SizeState {
  s: { small: boolean; short: boolean; pos: number };
  G: { cy: number; f: number; H: number };
  Z: number;
}

const getBounds = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const words = [...document.querySelectorAll("#hello .nm .w")];
    const rects = words.map((w) => w.getBoundingClientRect());
    const hz = (window as unknown as { HZ: SizeState }).HZ;
    return {
      innerW: window.innerWidth,
      clientW: document.documentElement.clientWidth,
      mqSmall: matchMedia("(max-width:760px)").matches,
      mqShort: matchMedia("(max-height:500px) and (min-width:761px)").matches,
      small: hz.s.small,
      short: hz.s.short,
      nm: {
        left: Math.min(...rects.map((r) => r.left)),
        right: Math.max(...rects.map((r) => r.right)),
        top: Math.min(...rects.map((r) => r.top)),
        bottom: Math.max(...rects.map((r) => r.bottom)),
      },
    };
  });

test.describe("phone size basics", () => {
  test("breakpoint matches CSS media queries without a scrollbar (#94)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const views = [
      { width: 759, height: 800, expectSmall: true, expectShort: false },
      { width: 760, height: 800, expectSmall: true, expectShort: false },
      { width: 761, height: 800, expectSmall: false, expectShort: false },
      { width: 760, height: 450, expectSmall: true, expectShort: false },
      { width: 761, height: 450, expectSmall: false, expectShort: true },
    ];
    for (const v of views) {
      const label = `${v.width}x${v.height}`;
      const context = await browser.newContext({
        viewport: { width: v.width, height: v.height },
        hasTouch: true,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      await page.waitForTimeout(100);
      const b = await getBounds(page);
      expect(b.small, `${label}: small matches media query`).toBe(b.mqSmall);
      expect(b.small, `${label}: small`).toBe(v.expectSmall);
      expect(b.short, `${label}: short matches media query`).toBe(b.mqShort);
      expect(b.short, `${label}: short`).toBe(v.expectShort);
      expect(b.nm.left, `${label}: name left edge`).toBeGreaterThanOrEqual(0);
      expect(b.nm.right, `${label}: name right edge`).toBeLessThanOrEqual(
        v.width,
      );
      tracker.assertClean();
      await context.close();
    }
  });

  test("breakpoint matches CSS media queries with a desktop scrollbar (#94)", async ({
    baseURL,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const sbBrowser = await chromium.launch({
      headless: true,
      ignoreDefaultArgs: ["--hide-scrollbars"],
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--ignore-gpu-blocklist",
      ],
    });
    try {
      for (const w of [759, 760, 761, 774, 775]) {
        const label = `${w}x800 scrollbar`;
        const context = await sbBrowser.newContext({
          baseURL,
          viewport: { width: w, height: 800 },
          hasTouch: false,
          reducedMotion: "reduce",
        });
        const page = await context.newPage();
        const tracker = trackErrors(page);
        await page.goto("/");
        await waitForReady(page, tracker);

        const b = await getBounds(page);
        expect(
          b.innerW - b.clientW,
          `${label}: scrollbar takes width`,
        ).toBeGreaterThan(0);
        expect(b.small, `${label}: small matches media query`).toBe(b.mqSmall);
        expect(b.nm.left, `${label}: name left edge`).toBeGreaterThanOrEqual(0);
        expect(b.nm.right, `${label}: name right edge`).toBeLessThanOrEqual(w);

        await goToPos(page, 7.2);
        const about = await page.evaluate(() => {
          const face = document.querySelector("#face")?.getBoundingClientRect();
          const hdr = [
            ...document.querySelectorAll(
              "header .brand, header #dial, header .go",
            ),
          ]
            .map((e) => e.getBoundingClientRect())
            .filter((r) => r.width > 0 && r.height > 0);
          return {
            faceTop: face?.top ?? 0,
            hdrBottom: Math.max(...hdr.map((r) => r.bottom)),
          };
        });
        expect(
          about.faceTop,
          `${label}: portrait clears header`,
        ).toBeGreaterThan(about.hdrBottom);

        tracker.assertClean();
        await context.close();
      }
    } finally {
      await sbBrowser.close();
    }
  });

  test("canvas covers a 56 px phone height growth without a blue strip (#65)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const context = await browser.newContext({
      viewport: { width: 412, height: 783 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    await page.setViewportSize({ width: 412, height: 839 });
    await page.waitForTimeout(300);

    const check = await page.evaluate(() => {
      const cv = document.querySelector("#sky")?.getBoundingClientRect();
      return {
        innerH: window.innerHeight,
        cvBottom: cv?.bottom ?? 0,
        cvHeight: cv?.height ?? 0,
      };
    });
    expect(
      check.cvBottom,
      "canvas reaches bottom after +56px height change",
    ).toBeGreaterThanOrEqual(check.innerH);

    tracker.assertClean();
    await context.close();
  });

  test("extra canvas height keeps artwork anchored to H0 on WebGL and CPU (#65)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const hash of ["", "#plain"]) {
      const context = await browser.newContext({
        viewport: { width: 412, height: 783 },
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto(`/${hash}`);
      await waitForReady(page, tracker);

      const res = await page.evaluate(() => {
        const hz = (
          window as unknown as {
            HZ: SizeState & {
              WD: { draw: (s: unknown) => void };
              cpu: boolean;
            };
          }
        ).HZ;
        const h0 = hz.G.H;
        const hLarge = Math.ceil(839 / hz.Z);
        const before: Record<string, { cy: number; f: number }> = {};
        const after: Record<string, { cy: number; f: number }> = {};
        for (const p of [0, 1.42, 4.35, 5.4, 7.2, 7.9]) {
          hz.s.pos = p;
          hz.WD.draw(hz.s);
          before[p] = { cy: hz.G.cy, f: hz.G.f };
        }
        hz.G.H = hLarge;
        (hz.G as unknown as { H0: number }).H0 = h0;
        for (const p of [0, 1.42, 4.35, 5.4, 7.2, 7.9]) {
          hz.s.pos = p;
          hz.WD.draw(hz.s);
          after[p] = { cy: hz.G.cy, f: hz.G.f };
        }
        hz.G.H = h0;
        return { cpu: hz.cpu, before, after };
      });
      expect(res.after, `${hash || "webgl"}: horizon/focal unchanged`).toEqual(
        res.before,
      );
      tracker.assertClean();
      await context.close();
    }
  });
});
