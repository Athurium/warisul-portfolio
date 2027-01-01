import { expect, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

const DESKTOP_SVH: Record<string, number> = {
  hello: 270,
  soft: 700,
  many: 760,
  ai: 1300,
  web: 860,
  apps: 1120,
  game: 190,
  how: 1500,
  about: 560,
  nda: 400,
  shelf: 960,
};

const PHONE_SVH: Record<string, number> = {
  hello: 270,
  soft: 500,
  many: 540,
  ai: 980,
  web: 740,
  apps: 840,
  game: 190,
  how: 680,
  about: 440,
  nda: 130,
  shelf: 420,
};

async function readSectionSvh(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const ids = [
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
    ];
    const out: Record<string, number> = {};
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`missing #${id}`);
      out[id] = Math.round(
        (el.getBoundingClientRect().height / innerHeight) * 100,
      );
    }
    return out;
  });
}

test.describe("shorter phone sections (#82)", () => {
  test("phone heights match targets and real touch swipes stay in range", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const W = 412;
    const H = 783;
    const ctx = await browser.newContext({
      viewport: { width: W, height: H },
      isMobile: true,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    const heights = await readSectionSvh(page);
    for (const [id, expected] of Object.entries(PHONE_SVH)) {
      expect(
        Math.abs(heights[id] - expected),
        `phone #${id} height in svh`,
      ).toBeLessThanOrEqual(1);
    }

    const bounds = await page.evaluate(() => {
      const w = window as unknown as { HZ: { tops: () => number[] } };
      return {
        tops: w.HZ.tops(),
      };
    });

    const cdp = await ctx.newCDPSession(page);
    const swipe = async (y0: number) => {
      const x = W / 2;
      const d = H * 0.35;
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y: y0 }],
      });
      for (let i = 1; i <= 8; i++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x, y: y0 - (d * i) / 8 }],
        });
        await page.waitForTimeout(16);
      }
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await page.waitForTimeout(450);
    };

    const countSwipes = async (startY: number, endY: number, y0: number) => {
      await page.evaluate(
        (y) => window.scrollTo({ top: y, behavior: "instant" }),
        startY,
      );
      await page.waitForTimeout(120);
      let n = 0;
      while (n < 35) {
        const sy = await page.evaluate(() => window.scrollY);
        if (sy >= endY) break;
        await swipe(y0);
        n++;
      }
      return n;
    };

    const ndaSwipes = await countSwipes(
      bounds.tops[8],
      bounds.tops[9],
      H * 0.7,
    );
    expect(ndaSwipes, "nda swipes at 412x783").toBeGreaterThanOrEqual(3);
    expect(ndaSwipes, "nda swipes at 412x783").toBeLessThanOrEqual(5);

    const aboutSwipes = await countSwipes(
      bounds.tops[7],
      bounds.tops[8],
      H * 0.7,
    );
    expect(aboutSwipes, "about swipes at 412x783").toBeGreaterThanOrEqual(10);
    expect(aboutSwipes, "about swipes at 412x783").toBeLessThanOrEqual(14);

    const shelfSwipes = await countSwipes(
      bounds.tops[9],
      bounds.tops[10],
      H * 0.7,
    );
    expect(shelfSwipes, "shelf swipes at 412x783").toBeGreaterThanOrEqual(10);
    expect(shelfSwipes, "shelf swipes at 412x783").toBeLessThanOrEqual(15);

    const howSwipes = await countSwipes(
      bounds.tops[6],
      bounds.tops[7],
      H * 0.7,
    );
    expect(howSwipes, "how swipes at 412x783").toBeLessThanOrEqual(25);

    tracker.assertClean();
    await ctx.close();
  });

  test("scripts-off readable page keeps normal heights on phones", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const W = 412;
    const H = 783;
    const ctx = await browser.newContext({
      viewport: { width: W, height: H },
      javaScriptEnabled: false,
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    const info = await page.evaluate(() => {
      const ids = [
        "hello",
        "soft",
        "ai",
        "web",
        "apps",
        "game",
        "how",
        "about",
        "shelf",
      ];
      const heights: Record<string, number> = {};
      for (const id of ids) {
        const el = document.querySelector(`main article.readable #${id}`);
        if (!el) throw new Error(`missing readable #${id}`);
        heights[id] = Math.round(el.getBoundingClientRect().height);
      }
      return {
        heights,
        scrollHeight: document.documentElement.scrollHeight,
      };
    });
    for (const [id, height] of Object.entries(info.heights)) {
      // Phone heights are hundreds of svh; readable text sections are a few
      // viewports at most.
      expect(height, `readable #${id} height`).toBeLessThan(H * 8);
    }
    expect(info.scrollHeight, "readable page height").toBeLessThan(H * 20);
    tracker.assertClean();
    await ctx.close();
  });

  test("desktop section heights stay completely unchanged", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    const heights = await readSectionSvh(page);
    for (const [id, expected] of Object.entries(DESKTOP_SVH)) {
      expect(
        Math.abs(heights[id] - expected),
        `desktop #${id} height in svh`,
      ).toBeLessThanOrEqual(1);
    }

    tracker.assertClean();
    await ctx.close();
  });

  test("shortened phone texts still keep at least one swipe at 412x783", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const W = 412;
    const H = 783;
    const ctx = await browser.newContext({
      viewport: { width: W, height: H },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    const STILLS: {
      name: string;
      pos: [number, number];
      many?: [number, number];
      min: number;
    }[] = [
      { name: "about heading", pos: [7.07, 7.3], min: 416 },
      { name: "Freelance", pos: [7.435, 7.58], min: 416 },
      { name: "Job Notified", pos: [7.625, 7.655], min: 416 },
      { name: "Athurium", pos: [7.7, 7.795], min: 416 },
      { name: "Orpheus", pos: [7.84, 7.95], min: 0.8 * H },
      { name: "soft note 0", pos: [1.258, 1.355], min: 416 },
      { name: "soft note 1", pos: [1.398, 1.535], min: 416 },
      { name: "soft tags", pos: [1.37, 1.52], min: 416 },
      { name: "many ms", many: [0.55, 0.71], pos: [0, 0], min: 416 },
      { name: "many mt span 0", many: [0.08, 0.45], pos: [0, 0], min: 416 },
      { name: "many mt span 1", many: [0.18, 0.45], pos: [0, 0], min: 416 },
      { name: "ai prompt", pos: [2.1, 2.2], min: 416 },
      { name: "ai tokens", pos: [2.272, 2.575], min: 416 },
      { name: "ai layer", pos: [2.665, 2.755], min: 416 },
      { name: "ai note 1", pos: [2.363, 2.435], min: 416 },
      { name: "ai note 2", pos: [2.488, 2.57], min: 416 },
      { name: "ai answers", pos: [2.812, 2.978], min: 416 },
      { name: "web code", pos: [3.225, 3.44], min: 416 },
      { name: "web projects", pos: [3.72, 3.905], min: 416 },
      { name: "apps title", pos: [4.03, 4.1], min: 416 },
      { name: "apps card 0", pos: [4.31, 4.425], min: 416 },
      { name: "apps card 3", pos: [4.75, 4.86], min: 416 },
      { name: "how block 0", pos: [6.085, 6.215], min: 416 },
      { name: "how block 1", pos: [6.305, 6.565], min: 416 },
      { name: "how block 2", pos: [6.815, 6.945], min: 416 },
      { name: "how button", pos: [6.465, 6.56], min: 416 },
      { name: "nda card", pos: [8.2, 8.88], min: 416 },
      { name: "shelf door 0", pos: [9.1, 9.38], min: 416 },
      { name: "shelf door 1", pos: [9.6, 9.86], min: 416 },
    ];
    const widths = await page.evaluate((items) => {
      const w = window as unknown as {
        HZ: { y: (p: number, m?: number) => number };
      };
      return items.map((it) => {
        const y = (v: number) =>
          it.many ? w.HZ.y(1.999999, v) : w.HZ.y(it.pos[0] + (v - it.pos[0]));
        if (it.many) {
          return w.HZ.y(1.999999, it.many[1]) - w.HZ.y(1.999999, it.many[0]);
        }
        return Math.abs(y(it.pos[1]) - y(it.pos[0]));
      });
    }, STILLS);
    for (let i = 0; i < STILLS.length; i++) {
      expect(
        widths[i],
        `${STILLS[i].name} still range in pixels`,
      ).toBeGreaterThanOrEqual(STILLS[i].min);
    }
    tracker.assertClean();
    await ctx.close();
  });

  test("no two sections show text at once across section borders", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [W, H] of [
      [390, 844],
      [412, 783],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width: W, height: H },
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      const conflicts = await page.evaluate(() => {
        const w = window as unknown as {
          HZ: {
            tops: () => number[];
            draw: (t: number) => void;
            s: { many: number };
          };
        };
        const ids = [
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
        ];
        const secs = ids.map((id) => {
          const el = document.getElementById(id);
          if (!el) throw new Error(`missing #${id}`);
          return el;
        });
        const vh = innerHeight;
        const shown = (el: Element) => {
          let n: Element | null = el;
          while (n) {
            const st = getComputedStyle(n);
            if (
              st.display === "none" ||
              st.visibility === "hidden" ||
              st.visibility === "collapse" ||
              +st.opacity < 0.05
            )
              return false;
            n = n.parentElement;
          }
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh;
        };
        const hasText = (el: Element) => {
          if (el.tagName === "TEXTAREA") return true;
          for (const n of el.childNodes) {
            if (n.nodeType === 3 && n.textContent && n.textContent.trim())
              return true;
          }
          return false;
        };
        const texts = (sec: Element) =>
          [...sec.querySelectorAll("*")].filter(
            (el) =>
              hasText(el) &&
              !["SCRIPT", "STYLE", "SVG"].includes(el.tagName) &&
              shown(el),
          );
        const tops = [...secs].map((s) => s.offsetTop);
        const found: string[] = [];
        for (let i = 0; i < secs.length - 1; i++) {
          const y0 = Math.max(0, tops[i + 1] - vh);
          const y1 = tops[i + 1] + 8;
          for (let y = y0; y <= y1; y += 32) {
            scrollTo({ top: y, behavior: "instant" });
            w.HZ.draw(9000);
            for (let a = 0; a < i + 1; a++) {
              const ta = texts(secs[a]);
              if (!ta.length) continue;
              for (let b = i + 1; b < secs.length; b++) {
                if (b <= a) continue;
                const tb = texts(secs[b]);
                if (!tb.length) continue;
                found.push(
                  `y=${y}: #${ids[a]} "${ta[0].textContent?.trim().slice(0, 24)}" and #${ids[b]} "${tb[0].textContent?.trim().slice(0, 24)}"`,
                );
              }
            }
          }
        }
        return found;
      });
      expect(conflicts, `${W}x${H}: sections show text at once`).toEqual([]);
      tracker.assertClean();
      await ctx.close();
    }
  });

  test("story position is preserved across 760px resize both ways", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 783 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    // Check unwarped and phone-warped sections, plus many.
    for (const [targetPos, targetMany] of [
      [1.42, 0],
      [1.999999, 0.55],
      [2.85, 0],
      [4.55, 0],
      [6.5, 0],
      [7.64, 0],
      [8.45, 0],
      [9.7, 0],
    ] as const) {
      await page.setViewportSize({ width: 412, height: 783 });
      await page.waitForTimeout(220);
      await goToPos(page, targetPos, targetMany, 0.02);
      const before = await page.evaluate(() => {
        const w = window as unknown as {
          HZ: { s: { pos: number; many: number } };
        };
        return { pos: w.HZ.s.pos, many: w.HZ.s.many };
      });

      await page.setViewportSize({ width: 900, height: 783 });
      await page.waitForTimeout(260);
      const afterUp = await page.evaluate(() => {
        const w = window as unknown as {
          HZ: { s: { pos: number; many: number } };
        };
        return { pos: w.HZ.s.pos, many: w.HZ.s.many };
      });
      if (targetMany > 0) {
        expect(
          Math.abs(afterUp.many - before.many),
          `many=${targetMany} resize 412->900`,
        ).toBeLessThan(0.02);
      } else {
        expect(
          Math.abs(afterUp.pos - before.pos),
          `pos=${targetPos} resize 412->900`,
        ).toBeLessThan(0.02);
      }

      await page.setViewportSize({ width: 412, height: 783 });
      await page.waitForTimeout(260);
      const afterDown = await page.evaluate(() => {
        const w = window as unknown as {
          HZ: { s: { pos: number; many: number } };
        };
        return { pos: w.HZ.s.pos, many: w.HZ.s.many };
      });
      if (targetMany > 0) {
        expect(
          Math.abs(afterDown.many - before.many),
          `many=${targetMany} resize 900->412`,
        ).toBeLessThan(0.02);
      } else {
        expect(
          Math.abs(afterDown.pos - before.pos),
          `pos=${targetPos} resize 900->412`,
        ).toBeLessThan(0.02);
      }
    }

    tracker.assertClean();
    await ctx.close();
  });

  test("reduced motion and phone HZ.y round-trip work across all sections", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 783 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    for (const p of [
      0.85, 1.42, 1.88, 2.38, 2.85, 3.6, 4.55, 5.4, 6.5, 6.88, 7.64, 8.45, 9.24,
      9.7,
    ]) {
      await goToPos(page, p, 0, 0.015);
      const got = await page.evaluate(
        () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
      );
      expect(Math.abs(got - p), `round-trip pos=${p}`).toBeLessThan(0.015);
    }

    tracker.assertClean();
    await ctx.close();
  });

  test("phone scroll pace is smooth, monotone, and round-trips cleanly (#109)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 783 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/#plain");
    await waitForReady(page, tracker);

    const results = await page.evaluate(() => {
      const w = window as unknown as {
        HZ: {
          s: { pos: number };
          tops: () => number[];
          y: (p: number, m?: number) => number;
          draw: (t: number) => void;
        };
      };
      const tops = w.HZ.tops();
      const manyEl = document.getElementById("many");
      const mTop = manyEl ? manyEl.offsetTop : tops[2];
      const sections = [1, 2, 4, 6, 7, 9];
      const dq = 0.005;
      const out: {
        sec: number;
        minS: number;
        maxS: number;
        maxRel: number;
        maxAbs: number;
        backwards: boolean;
        maxRtErr: number;
      }[] = [];

      for (const sec of sections) {
        const start = tops[sec];
        const end = sec === 1 ? mTop : tops[sec + 1];
        const span = end - start;
        const posAt = (y: number) => {
          scrollTo({ top: y, behavior: "instant" });
          w.HZ.draw(9000);
          return w.HZ.s.pos - sec;
        };
        const samples: number[] = [];
        for (let q = 0; q <= 1.00001; q += dq) {
          samples.push(posAt(start + Math.min(0.999999, q) * span));
        }
        let minS = 1e9;
        let maxS = 0;
        let maxRel = 0;
        let maxAbs = 0;
        let backwards = false;
        let prev: number | null = null;
        for (let i = 0; i < samples.length - 1; i++) {
          const dp = samples[i + 1] - samples[i];
          if (dp <= 0) backwards = true;
          const s = dp / dq;
          minS = Math.min(minS, s);
          maxS = Math.max(maxS, s);
          if (prev !== null && prev > 0 && s > 0) {
            maxRel = Math.max(maxRel, Math.max(s / prev, prev / s));
            maxAbs = Math.max(maxAbs, Math.abs(s - prev));
          }
          prev = s;
        }
        // Round-trip check through HZ.y -> scroll -> HZ.s.pos
        let maxRtErr = 0;
        for (let p = 0.02; p <= 0.98; p += 0.04) {
          const y = w.HZ.y(sec + p);
          const got = posAt(y);
          maxRtErr = Math.max(maxRtErr, Math.abs(got - p));
        }
        out.push({ sec, minS, maxS, maxRel, maxAbs, backwards, maxRtErr });
      }
      return out;
    });

    for (const r of results) {
      expect(r.backwards, `sec ${r.sec}: never goes backwards`).toBe(false);
      expect(r.maxS, `sec ${r.sec}: peak speed`).toBeLessThanOrEqual(2.1);
      expect(
        r.maxRel,
        `sec ${r.sec}: adjacent step speed ratio (maxAbs=${r.maxAbs.toFixed(3)})`,
      ).toBeLessThanOrEqual(1.4);
      expect(r.maxRtErr, `sec ${r.sec}: HZ.y round-trip error`).toBeLessThan(
        0.002,
      );
    }

    tracker.assertClean();
    await ctx.close();
  });

  test("desktop WARPS stays exact piecewise linear (#109)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    const errs = await page.evaluate(() => {
      const w = window as unknown as {
        HZ: {
          tops: () => number[];
          y: (p: number) => number;
        };
      };
      const tops = w.HZ.tops();
      const desktopWarps: Record<number, [number, number][]> = {
        2: [
          [0, 0],
          [0.56, 0.8],
          [0.965, 0.985],
          [1, 1],
        ],
        4: [
          [0, 0],
          [0.35, 0.425],
          [0.71, 0.71],
          [1, 1],
        ],
      };
      const lin = (pts: [number, number][], p: number) => {
        let i = 0;
        while (i < pts.length - 2 && p > pts[i + 1][1]) i++;
        const a = pts[i];
        const b = pts[i + 1];
        return a[0] + ((b[0] - a[0]) * (p - a[1])) / (b[1] - a[1]);
      };
      const out: { sec: number; p: number; err: number }[] = [];
      for (const [k, pts] of Object.entries(desktopWarps)) {
        const sec = Number(k);
        for (const p of [0.1, 0.25, 0.5, 0.65, 0.85, 0.95]) {
          const expected =
            tops[sec] + (tops[sec + 1] - tops[sec]) * lin(pts, p);
          out.push({ sec, p, err: Math.abs(w.HZ.y(sec + p) - expected) });
        }
      }
      return out;
    });
    for (const e of errs) {
      expect(e.err, `desktop sec ${e.sec} p=${e.p} linear`).toBeLessThan(0.01);
    }

    tracker.assertClean();
    await ctx.close();
  });
});
