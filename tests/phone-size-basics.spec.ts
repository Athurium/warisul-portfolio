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

  test("opening name fits and clears header and hint on short narrow screens (#70)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const overlaps = (
      a: { left: number; top: number; right: number; bottom: number },
      b: { left: number; top: number; right: number; bottom: number },
    ) =>
      a.left < b.right &&
      a.right > b.left &&
      a.top < b.bottom &&
      a.bottom > b.top;

    const views = [
      { width: 320, height: 568, touch: true, portrait: true },
      { width: 360, height: 800, touch: true, portrait: true },
      { width: 390, height: 844, touch: true, portrait: true },
      { width: 412, height: 783, touch: true, portrait: true },
      { width: 430, height: 932, touch: true, portrait: true },
      { width: 667, height: 375, touch: true, portrait: false },
      { width: 720, height: 450, touch: false, portrait: false },
      { width: 760, height: 450, touch: true, portrait: false },
      { width: 768, height: 1024, touch: true, portrait: false },
      { width: 1366, height: 768, touch: false, portrait: false },
    ];
    for (const v of views) {
      const label = `${v.width}x${v.height}`;
      const context = await browser.newContext({
        viewport: { width: v.width, height: v.height },
        hasTouch: v.touch,
        isMobile: v.touch && v.width <= 760,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      await page.waitForTimeout(100);

      const info = await page.evaluate(() => {
        const toRect = (r: DOMRect) => ({
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
        });
        const words = [...document.querySelectorAll("#hello .nm .w")];
        const hint = document.querySelector("#hint")?.getBoundingClientRect();
        const dial = document.querySelector("#dial")?.getBoundingClientRect();
        return {
          fontSize: parseFloat(getComputedStyle(words[0]).fontSize),
          words: words.map((w) => toRect(w.getBoundingClientRect())),
          hint: hint ? toRect(hint) : null,
          dial: dial ? toRect(dial) : null,
        };
      });

      if (v.portrait) {
        expect(
          info.fontSize,
          `${label}: portrait font size unchanged`,
        ).toBeCloseTo(v.width * 0.205, 1);
      }

      for (const [idx, wr] of info.words.entries()) {
        expect(wr.left, `${label}: word ${idx} left`).toBeGreaterThanOrEqual(0);
        expect(wr.right, `${label}: word ${idx} right`).toBeLessThanOrEqual(
          v.width,
        );
        expect(wr.top, `${label}: word ${idx} top`).toBeGreaterThanOrEqual(0);
        expect(wr.bottom, `${label}: word ${idx} bottom`).toBeLessThanOrEqual(
          v.height,
        );
        if (info.dial) {
          expect(
            overlaps(wr, info.dial),
            `${label}: word ${idx} clears dial`,
          ).toBe(false);
        }
        if (info.hint) {
          expect(
            overlaps(wr, info.hint),
            `${label}: word ${idx} clears hint`,
          ).toBe(false);
        }
      }

      if (v.width === 667 || v.width === 720 || v.width === 390) {
        await goToPos(page, 0.55);
        const landed = await page.evaluate(() => {
          const nm = document.querySelector("#hello .nm");
          return {
            brandOn:
              document.querySelector(".brand")?.classList.contains("on") ??
              false,
            nmOpacity: nm ? getComputedStyle(nm).opacity : "",
          };
        });
        expect(landed.brandOn, `${label}: brand shown at 0.55`).toBe(true);
        expect(landed.nmOpacity, `${label}: hero name hidden at 0.55`).toBe(
          "0",
        );
      }

      tracker.assertClean();
      await context.close();
    }
  });

  test("taller lvh than svh covers bottom, places both suns, and aligns taps/labels (#65)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const hash of ["", "#plain"]) {
      const mode = hash ? "cpu" : "webgl";
      const context = await browser.newContext({
        viewport: { width: 412, height: 783 },
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
      });
      await context.addInitScript(() => {
        const orig = Element.prototype.getBoundingClientRect;
        Element.prototype.getBoundingClientRect = function (this: Element) {
          const h = (this as HTMLElement).style?.height;
          if (h === "100svh") return new DOMRect(0, 0, 0, 783);
          if (h === "100lvh") return new DOMRect(0, 0, 0, 839);
          return orig.call(this);
        };
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto(`/${hash}`);
      await waitForReady(page, tracker);

      const initial = await page.evaluate(() => {
        const hz = (
          window as unknown as {
            HZ: SizeState & {
              Z: number;
              G: { W: number; H: number; H0: number; cy: number; f: number };
            };
          }
        ).HZ;
        const cv = document.querySelector("#sky")?.getBoundingClientRect();
        return {
          z: hz.Z,
          w: hz.G.W,
          h: hz.G.H,
          h0: hz.G.H0,
          cvBottom: cv?.bottom ?? 0,
        };
      });
      expect(initial.h, `${mode}: buffer uses lvh`).toBe(
        Math.ceil(839 / initial.z),
      );
      expect(initial.h0, `${mode}: H0 uses svh`).toBe(
        Math.ceil(783 / initial.z),
      );
      expect(
        initial.cvBottom,
        `${mode}: canvas covers lvh`,
      ).toBeGreaterThanOrEqual(839);

      // Simulate the address bar hiding (innerHeight grows 783 -> 839, svh stays 783)
      await page.setViewportSize({ width: 412, height: 839 });
      await page.waitForTimeout(250);
      const afterGrow = await page.evaluate(() => {
        const hz = (
          window as unknown as {
            HZ: SizeState & { G: { H: number; H0: number; cy: number } };
          }
        ).HZ;
        const cv = document.querySelector("#sky")?.getBoundingClientRect();
        return {
          h: hz.G.H,
          h0: hz.G.H0,
          cy: hz.G.cy,
          cvBottom: cv?.bottom ?? 0,
        };
      });
      expect(afterGrow.h, `${mode}: no resize when bar hides`).toBe(initial.h);
      expect(afterGrow.h0, `${mode}: H0 unchanged when bar hides`).toBe(
        initial.h0,
      );
      expect(
        afterGrow.cvBottom,
        `${mode}: canvas still covers 839`,
      ).toBeGreaterThanOrEqual(839);

      // Bottom strip (y = 790..838) must be rendered artwork, not solid #7f93b4
      const shot = await page.screenshot({
        clip: { x: 0, y: 790, width: 412, height: 48 },
      });
      const strip = await page.evaluate(async (b64) => {
        const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const bmp = await createImageBitmap(
          new Blob([bin], { type: "image/png" }),
        );
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        const g = c.getContext("2d");
        if (!g) return { bgRatio: 1, unique: 0 };
        g.drawImage(bmp, 0, 0);
        const d = g.getImageData(0, 0, bmp.width, bmp.height).data;
        let bg = 0;
        const cols = new Set<number>();
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] === 127 && d[i + 1] === 147 && d[i + 2] === 180) bg++;
          cols.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
        }
        return { bgRatio: bg / (bmp.width * bmp.height), unique: cols.size };
      }, shot.toString("base64"));
      expect(strip.bgRatio, `${mode}: no html #7f93b4 strip`).toBeLessThan(
        0.05,
      );
      expect(
        strip.unique,
        `${mode}: rendered water pixels in strip`,
      ).toBeGreaterThan(2);

      // Tap on the canvas at the opening hills updates the horizon & hint
      const tapY = Math.round(afterGrow.cy * initial.z * 0.85);
      await page.mouse.move(206, tapY);
      await page.mouse.down();
      await page.mouse.up();
      await page.evaluate(() => {
        (window as unknown as { HZ: { draw: (t: number) => void } }).HZ.draw(
          9000,
        );
      });
      await expect(page.locator("#hint")).toContainText(
        "You shaped the hills. They'll be back.",
      );

      // Labels align with WD.tags * Z at pos = 1.42
      await goToPos(page, 1.42);
      const labelCheck = await page.evaluate(() => {
        const hz = (
          window as unknown as {
            HZ: {
              Z: number;
              WD: { tags: Record<string, [number, number] | null> };
            };
          }
        ).HZ;
        const el = document.querySelector('.tg[data-t="l0"]');
        const tag = hz.WD.tags.l0;
        if (!el || !tag) return null;
        const r = el.getBoundingClientRect();
        return {
          left: r.left,
          top: r.top,
          expectedY: tag[1] * hz.Z - 12,
          expectedXMin: 6,
          expectedXMax: document.documentElement.clientWidth - r.width - 8,
        };
      });
      expect(labelCheck, `${mode}: layer tag present`).not.toBeNull();
      if (labelCheck) {
        expect(
          Math.abs(labelCheck.top - labelCheck.expectedY),
          `${mode}: tag Y aligns`,
        ).toBeLessThan(2);
        expect(
          labelCheck.left,
          `${mode}: tag X clamped`,
        ).toBeGreaterThanOrEqual(labelCheck.expectedXMin - 1);
        expect(labelCheck.left, `${mode}: tag X clamped`).toBeLessThanOrEqual(
          labelCheck.expectedXMax + 1,
        );
      }

      // Window sun position at pos = 3.6 must use H0, not H
      await goToPos(page, 3.6);
      await page.evaluate(() => {
        (window as unknown as { HZ: { draw: (t: number) => void } }).HZ.draw(
          9000,
        );
      });
      const winSun = await page.evaluate(() => {
        const hz = (
          window as unknown as {
            HZ: {
              s: { win: number[] | null };
              G: { cy: number; H: number; H0: number };
            };
          }
        ).HZ;
        // At p = 0.6, mor = S(0.6, 0.62, 0.72) = 0
        const expected = hz.G.cy / hz.G.H0 + 0.06;
        return {
          actual: hz.s.win?.[6] ?? NaN,
          expected,
          h: hz.G.H,
          h0: hz.G.H0,
        };
      });
      expect(winSun.actual, `${mode}: window sun uses H0`).toBeCloseTo(
        winSun.expected,
        4,
      );

      // Map tab tap aligns with projection at pos = 4.8
      await goToPos(page, 4.8);
      await page.evaluate(() => {
        (window as unknown as { HZ: { draw: (t: number) => void } }).HZ.draw(
          9000,
        );
      });
      const expectedStreets = await page.evaluate(() => {
        const hz = (
          window as unknown as {
            HZ: {
              Z: number;
              G: { e: number[]; f: number; cx: number; cy: number };
            };
          }
        ).HZ;
        const X = 206 / hz.Z;
        const Y = 360 / hz.Z;
        const [ex, ey, ez] = hz.G.e;
        const d = (hz.G.f * (ey - 0.4)) / Math.max(8, Y - hz.G.cy);
        const px = ex + ((X - hz.G.cx) * d) / hz.G.f;
        const pz = ez + d;
        const n = Math.round(1 + Math.hypot(px, pz - 9) / 3.4);
        const scr = document.querySelector("#scr");
        scr?.dispatchEvent(
          new MouseEvent("click", {
            clientX: 206,
            clientY: 360,
            bubbles: true,
          }),
        );
        return `Delivery is ${n} street${n > 1 ? "s" : ""} away`;
      });
      await expect(page.locator("#hr1")).toHaveText(expectedStreets);

      // Final sunrise sun position at pos = 10.6 must use H0, not H
      await goToPos(page, 10.6);
      await page.fill("#msg", "Hello horizon test message");
      await page.click("#send");
      await page.evaluate(() => {
        (window as unknown as { HZ: { draw: (t: number) => void } }).HZ.draw(
          9000,
        );
      });
      const dawnSun = await page.evaluate(() => {
        const hz = (
          window as unknown as {
            HZ: {
              s: { sy?: number };
              G: { cy: number; H: number; H0: number };
            };
          }
        ).HZ;
        return {
          actual: hz.s.sy ?? NaN,
          expected: hz.G.cy / hz.G.H0 - 0.07,
        };
      });
      expect(dawnSun.actual, `${mode}: dawn sun uses H0`).toBeCloseTo(
        dawnSun.expected,
        4,
      );

      tracker.assertClean();
      await context.close();
    }
  });

  test("grow then shrink keeps last section reachable and story position intact (#65)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const assertReachableAndPos = async (
      page: import("@playwright/test").Page,
      expectedPos: number,
      label: string,
    ) => {
      const state = await page.evaluate(() => {
        const hz = (
          window as unknown as {
            HZ: {
              s: { pos: number };
              tops: () => number[];
              y: (p: number) => number;
            };
          }
        ).HZ;
        const maxScroll =
          document.documentElement.scrollHeight - window.innerHeight;
        return {
          pos: hz.s.pos,
          lastY: hz.y(10.95),
          top11: hz.tops()[11] ?? 0,
          maxScroll,
        };
      });
      expect(
        Math.abs(state.pos - expectedPos),
        `${label}: story position preserved`,
      ).toBeLessThan(0.08);
      expect(
        state.lastY,
        `${label}: last section reachable (maxScroll=${state.maxScroll})`,
      ).toBeLessThanOrEqual(state.maxScroll + 2);
      expect(
        Math.abs(state.top11 - state.maxScroll),
        `${label}: tops[11] matches scroll range`,
      ).toBeLessThanOrEqual(2);
    };

    const cases = [
      {
        label: "narrow touch grow +56 then shrink -56 (svh follows window)",
        start: { width: 412, height: 783 },
        touch: true,
        steps: [
          { width: 412, height: 839 },
          { width: 412, height: 783 },
        ],
      },
      {
        label: "narrow desktop grow +50 then shrink -50",
        start: { width: 640, height: 783 },
        touch: false,
        steps: [
          { width: 640, height: 833 },
          { width: 640, height: 783 },
        ],
      },
      {
        label: "rotation portrait -> landscape -> portrait",
        start: { width: 412, height: 783 },
        touch: true,
        steps: [
          { width: 783, height: 412 },
          { width: 412, height: 783 },
        ],
      },
      {
        label: "on-screen keyboard shrink and restore",
        start: { width: 412, height: 783 },
        touch: true,
        steps: [
          { width: 412, height: 450 },
          { width: 412, height: 783 },
        ],
      },
    ];

    for (const c of cases) {
      const context = await browser.newContext({
        viewport: c.start,
        hasTouch: c.touch,
        isMobile: c.touch,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await goToPos(page, 6.5);
      for (const s of c.steps) {
        await page.setViewportSize(s);
        await page.waitForTimeout(300);
        await page.evaluate(() => {
          (window as unknown as { HZ: { draw: (t: number) => void } }).HZ.draw(
            9000,
          );
        });
        await assertReachableAndPos(
          page,
          6.5,
          `${c.label} -> ${s.width}x${s.height}`,
        );
      }
      // Actually scroll to 10.95 and confirm #talk is reached
      await goToPos(page, 10.95);
      const endPos = await page.evaluate(
        () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
      );
      expect(endPos, `${c.label}: reached talk`).toBeGreaterThan(10.9);
      tracker.assertClean();
      await context.close();
    }
  });

  test("scene frames keep svh height and bottom controls stay put when the address bar hides (#65)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const SVH = 783;
    const LVH = 839;
    const context = await browser.newContext({
      viewport: { width: 412, height: SVH },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    // Headless Chromium has no address bar, so svh, lvh and innerHeight change
    // together. Freeze CSS svh units at the small viewport (as the browser does
    // while the bar is shown), stub the JS probes to match, then grow the
    // visible viewport to simulate hiding the bar.
    await page.route(
      (url) => url.pathname === "/",
      async (route) => {
        const response = await route.fetch();
        const body = await response.text();
        const patched = body.replace(
          /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
          (_all, open: string, css: string, close: string) =>
            open +
            css.replace(
              /(\d*\.?\d+)svh\b/g,
              (_m, n: string) => `${((Number(n) * SVH) / 100).toFixed(3)}px`,
            ) +
            close,
        );
        await route.fulfill({ response, body: patched });
      },
    );
    await context.addInitScript(
      ([sh, lh]) => {
        const orig = Element.prototype.getBoundingClientRect;
        Element.prototype.getBoundingClientRect = function (this: Element) {
          const h = (this as HTMLElement).style?.height;
          if (h === "100svh") return new DOMRect(0, 0, 0, sh);
          if (h === "100lvh") return new DOMRect(0, 0, 0, lh);
          return orig.call(this);
        };
      },
      [SVH, LVH],
    );
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await page.evaluate(() => document.fonts?.ready);

    const frameHeights = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>(".st")].map((e) => {
          const display = e.style.display;
          const visibility = e.style.visibility;
          e.style.display = "block";
          e.style.visibility = "hidden";
          const h = e.getBoundingClientRect().height;
          e.style.display = display;
          e.style.visibility = visibility;
          return h;
        }),
      );
    const initialHeights = await frameHeights();
    expect(initialHeights.length, "scene frames").toBeGreaterThan(10);
    expect(initialHeights, "every scene frame is sized by 100svh").toEqual(
      initialHeights.map(() => SVH),
    );

    const measure = (sels: string[]) =>
      page.evaluate((sels) => {
        const rect = (sel: string) => {
          const e = document.querySelector<HTMLElement>(sel);
          if (!e) return null;
          const r = e.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, height: r.height };
        };
        const frame = document
          .querySelector<HTMLElement>(".live > .st")
          ?.getBoundingClientRect();
        return {
          innerHeight: window.innerHeight,
          frame: frame
            ? { top: frame.top, height: frame.height, bottom: frame.bottom }
            : null,
          items: Object.fromEntries(sels.map((s) => [s, rect(s)])),
        };
      }, sels);

    const item = (m: Awaited<ReturnType<typeof measure>>, s: string) => {
      const r = m.items[s];
      expect(r, `${s} present`).not.toBeNull();
      if (!r) throw new Error(`${s} missing`);
      return r;
    };

    const checks: { pos: number; sels: string[] }[] = [
      { pos: 0, sels: ["#hello .pos", "#cue", "#hint"] },
      { pos: 1.42, sels: ["#soft .note", "#cap"] },
      { pos: 2.9, sels: ["#ai .note", "#rl"] },
      { pos: 5.4, sels: ["#padw"] },
      { pos: 6.9, sels: ["#hand", "#hv"] },
      { pos: 7.2, sels: ["#face"] },
      { pos: 9.7, sels: ['.door[data-d="1"]'] },
    ];
    for (const c of checks) {
      const label = `pos ${c.pos}`;
      await goToPos(page, c.pos);
      const base = await measure(c.sels);
      expect(base.innerHeight, `${label}: start innerHeight`).toBe(SVH);
      expect(base.frame?.height, `${label}: frame starts at svh`).toBeCloseTo(
        SVH,
        1,
      );
      for (const s of c.sels) item(base, s);

      await page.setViewportSize({ width: 412, height: LVH });
      await page.waitForTimeout(250);
      const grown = await measure(c.sels);
      expect(grown.innerHeight, `${label}: visible height grew`).toBe(LVH);
      expect(
        grown.frame?.height,
        `${label}: frame stays at svh when bar hides`,
      ).toBeCloseTo(SVH, 1);
      expect(
        await frameHeights(),
        `${label}: no scene frame follows the visible height`,
      ).toEqual(initialHeights.map(() => SVH));
      for (const s of c.sels) {
        const b = item(base, s);
        const g = item(grown, s);
        expect(
          Math.abs(g.top - b.top),
          `${label}: ${s} top stays put`,
        ).toBeLessThan(1);
        expect(
          Math.abs(g.bottom - b.bottom),
          `${label}: ${s} bottom stays put`,
        ).toBeLessThan(1);
      }

      await page.setViewportSize({ width: 412, height: SVH });
      await page.waitForTimeout(250);
      const back = await measure(c.sels);
      expect(back.innerHeight, `${label}: visible height restored`).toBe(SVH);
      expect(back.frame?.height, `${label}: frame stays at svh`).toBeCloseTo(
        SVH,
        1,
      );
      for (const s of c.sels) {
        expect(
          Math.abs(item(back, s).top - item(base, s).top),
          `${label}: ${s} returns to its place`,
        ).toBeLessThan(1);
      }
    }
    tracker.assertClean();
    await context.close();
  });
});
