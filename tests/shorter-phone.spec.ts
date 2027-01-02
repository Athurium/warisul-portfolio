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
  how: 1300,
  about: 560,
  nda: 260,
  shelf: 840,
};

const PHONE_SVH: Record<string, number> = {
  hello: 270,
  soft: 500,
  many: 540,
  ai: 980,
  web: 740,
  apps: 840,
  game: 113,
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
  test("phone section heights match targets", async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 783 },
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

    tracker.assertClean();
    await ctx.close();
  });

  for (const [name, fromIdx, toIdx, min, max] of [
    ["nda", 8, 9, 3, 5],
    ["about", 7, 8, 10, 14],
    ["shelf", 9, 10, 10, 15],
    ["how", 6, 7, 0, 25],
  ] as const) {
    test(`real touch swipes in ${name} stay in range at 412x783`, async ({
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

      const tops = await page.evaluate(() =>
        (window as unknown as { HZ: { tops: () => number[] } }).HZ.tops(),
      );
      const cdp = await ctx.newCDPSession(page);
      await page.evaluate(
        (y) => window.scrollTo({ top: y, behavior: "instant" }),
        tops[fromIdx],
      );
      await page.waitForTimeout(120);
      let n = 0;
      const y0 = H * 0.7;
      while (n < 35) {
        const sy = await page.evaluate(() => window.scrollY);
        if (sy >= tops[toIdx]) break;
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
        n++;
      }

      if (min > 0) {
        expect(n, `${name} swipes at 412x783`).toBeGreaterThanOrEqual(min);
      }
      expect(n, `${name} swipes at 412x783`).toBeLessThanOrEqual(max);

      tracker.assertClean();
      await ctx.close();
    });
  }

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
          [0.2, 0.28],
          [0.25, 0.362],
          [0.3753, 0.445],
          [0.71, 0.71],
          [1, 1],
        ],
        6: [
          [0, 0],
          [0.098, 0.085],
          [0.182, 0.215],
          [0.612, 0.585],
          [0.756, 0.785],
          [1, 1],
        ],
        8: [
          [0, 0],
          [0.225, 0.16],
          [0.425, 0.34],
          [0.85, 0.86],
          [1, 1],
        ],
        9: [
          [0, 0],
          [0.685, 0.6],
          [0.84, 0.86],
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

  test("desktop NDA section uses approved length, warp, wheel pace and navigation (#132)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    test.setTimeout(90_000);
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    // Exact section and phase distances at 1366x768 (updated for #163 unroll + staggered strips).
    const dist = await page.evaluate(() => {
      const w = window as unknown as {
        HZ: { tops: () => number[]; y: (p: number) => number };
      };
      const tops = w.HZ.tops();
      const total = tops[9] - tops[8];
      const unroll = w.HZ.y(8.16) - tops[8];
      const strips = w.HZ.y(8.34) - w.HZ.y(8.16);
      const still = w.HZ.y(8.86) - w.HZ.y(8.34);
      const leaving = tops[9] - w.HZ.y(8.86);
      return {
        total,
        unroll,
        strips,
        still,
        leaving,
        start: tops[8],
        end: tops[9],
      };
    });
    expect(Math.abs(dist.total - 1997), "nda total px").toBeLessThanOrEqual(2);
    expect(Math.abs(dist.unroll - 449), "nda unroll px").toBeLessThanOrEqual(2);
    expect(Math.abs(dist.strips - 399), "nda strips px").toBeLessThanOrEqual(2);
    expect(Math.abs(dist.still - 849), "nda still px").toBeLessThanOrEqual(2);
    expect(Math.abs(dist.leaving - 300), "nda leaving px").toBeLessThanOrEqual(
      2,
    );

    // Real 100 px wheel steps across pos 8..9 (~20 steps, never over 23).
    // Wait for scroll spring each step; track card opacity and unroll clip.
    const readNda = () =>
      page.evaluate(() => {
        const w = window as unknown as {
          HZ: { s: { pos: number; paper: number[] | null } };
        };
        const el = document.getElementById("ndx");
        if (!el) throw new Error("missing #ndx");
        const cs = getComputedStyle(el);
        const op = cs.visibility === "hidden" ? 0 : parseFloat(cs.opacity);
        const cp = el.style.clipPath;
        const full = op >= 0.995 && (!cp || cp === "none");
        const paperH = w.HZ.s.paper ? w.HZ.s.paper[3] - w.HZ.s.paper[1] : 0;
        const time = document.querySelector("#dial text")?.textContent ?? "";
        return {
          pos: w.HZ.s.pos,
          op,
          cp,
          full,
          paperH,
          time,
          y: window.scrollY,
        };
      });
    const settle = async (targetY: number) => {
      await page.waitForFunction(
        (ty) => Math.abs(window.scrollY - ty) < 2,
        targetY,
        { timeout: 5000 },
      );
      await page.waitForTimeout(350);
    };

    await page.evaluate((y) => {
      window.scrollTo({ top: y, behavior: "instant" });
    }, dist.start);
    await page.waitForTimeout(200);
    await page.mouse.move(683, 384);

    const steps: Array<{
      pos: number;
      op: number;
      cp: string;
      full: boolean;
      paperH: number;
      time: string;
      y: number;
    }> = [];
    let cur = await readNda();
    steps.push(cur);
    let clockSteps = 0;
    for (let i = 0; i < 25; i++) {
      const target = cur.y + 100;
      await page.mouse.wheel(0, 100);
      await settle(target);
      cur = await readNda();
      steps.push(cur);
      if (cur.time.startsWith("11:") && cur.time.endsWith("PM")) {
        const min = Number(cur.time.slice(3, 5));
        if (min <= 20) clockSteps++;
      }
      if (cur.pos >= 9.0) break;
    }

    const fullSteps = steps.filter((s) => s.full).length;
    console.log(
      "NDA wheel steps:",
      JSON.stringify({
        totalSteps: steps.length - 1,
        clockSteps,
        fullSteps,
        steps: steps.map((s) => ({
          p: +s.pos.toFixed(2),
          op: +s.op.toFixed(2),
          ph: s.paperH,
          full: s.full,
          t: s.time,
        })),
      }),
    );
    expect(fullSteps, `nda fully unrolled wheel steps`).toBeGreaterThanOrEqual(
      11,
    );
    expect(steps.length - 1, `nda total wheel steps`).toBeGreaterThanOrEqual(
      18,
    );
    expect(steps.length - 1, `nda total wheel steps`).toBeLessThanOrEqual(23);
    expect(clockSteps, `11:00–11:20 PM wheel steps`).toBeGreaterThanOrEqual(14);
    expect(clockSteps, `11:00–11:20 PM wheel steps`).toBeLessThanOrEqual(23);
    for (let i = 1; i < steps.length; i++) {
      expect(
        steps[i - 1].paperH === 0 && steps[i].full,
        `never jumps empty -> full in one wheel step (${steps[i - 1].pos}->${steps[i].pos})`,
      ).toBe(false);
    }

    // Three quick wheel steps from start unroll smoothly without skipping nda.
    await page.evaluate((y) => {
      window.scrollTo({ top: y, behavior: "instant" });
    }, dist.start);
    await page.waitForTimeout(200);
    await page.mouse.wheel(0, 100);
    await page.mouse.wheel(0, 100);
    await page.mouse.wheel(0, 100);
    await settle(dist.start + 300);
    const afterThree = await readNda();
    expect(afterThree.pos, "3 quick steps stay inside nda").toBeLessThan(9);
    expect(afterThree.op, "3 quick steps show the unrolling card").toBe(1);
    expect(afterThree.full, "3 quick steps are still unrolling downward").toBe(
      false,
    );

    // Scrolling back up returns smoothly to the top of nda.
    await page.mouse.wheel(0, -100);
    await settle(dist.start + 200);
    expect((await readNda()).pos).toBeLessThan(afterThree.pos);

    // #nda link, "See all", back button.
    await page.evaluate(() => {
      window.location.hash = "#about";
    });
    await expect
      .poll(async () => (await readNda()).pos, { timeout: 10_000 })
      .toBeCloseTo(7.22, 1);
    await page.evaluate(() => {
      window.location.hash = "#nda";
    });
    await expect
      .poll(async () => (await readNda()).pos, { timeout: 10_000 })
      .toBeCloseTo(8.45, 1);
    await page.goBack();
    await expect
      .poll(async () => (await readNda()).pos, { timeout: 10_000 })
      .toBeCloseTo(7.22, 1);
    await page.locator("#all").click();
    await expect(page.locator("#map")).toHaveAttribute("open", "");
    await page.locator('#map [data-m="15"]').click();
    await expect
      .poll(async () => (await readNda()).pos, { timeout: 10_000 })
      .toBeCloseTo(8.45, 1);

    // Tab order goes through the 5 strips + link and on to the Workshop.
    await page.locator(".rd").first().focus();
    const seen: string[] = [];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press("Tab");
      seen.push(
        await page.evaluate(() =>
          (document.activeElement?.textContent ?? "").trim(),
        ),
      );
    }
    expect(seen.at(-1)).toBe("Ask what I can share");
    await page.keyboard.press("Tab");
    await expect
      .poll(
        () =>
          page.evaluate(() =>
            Boolean(document.activeElement?.closest('.door[data-d="0"]')),
          ),
        { timeout: 10_000 },
      )
      .toBe(true);

    // "Let it play" rolls through nda with the card showing.
    await page.evaluate((y) => {
      window.scrollTo({ top: y, behavior: "instant" });
    }, dist.start - 50);
    await page.waitForTimeout(150);
    await page.evaluate(() => {
      (document.getElementById("film") as HTMLButtonElement).click();
    });
    await expect
      .poll(async () => (await readNda()).op, { timeout: 8000 })
      .toBeGreaterThan(0.95);
    await page.locator("#stop").click();

    tracker.assertClean();
    await ctx.close();
  });

  test("desktop how and shelf shorten still stretches and keep links, See all, clock and keyboard stops (#135)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    test.setTimeout(90_000);
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    const d = await page.evaluate(() => {
      const w = window as unknown as {
        HZ: { tops: () => number[]; y: (p: number) => number };
      };
      const tops = w.HZ.tops();
      const s = (a: number, b: number) => (w.HZ.y(b) - w.HZ.y(a)) / 100;
      return {
        howPx: tops[7] - tops[6],
        shelfPx: tops[10] - tops[9],
        convIn: s(6, 6.085),
        convStill: s(6.085, 6.207),
        convToBridge: s(6.207, 6.588),
        bridgeFly: s(6.588, 6.779),
        handover: s(6.779, 7),
        workshop: s(9, 9.45),
        wsToHl: s(9.45, 9.6),
        hlStill: s(9.621, 9.865),
        shelfExit: s(9.86, 10),
      };
    });
    expect(Math.abs(d.howPx - 9984), "how total px").toBeLessThanOrEqual(4);
    expect(Math.abs(d.shelfPx - 6451), "shelf total px").toBeLessThanOrEqual(4);
    expect(Math.abs(d.convIn - 9.8), "6.000-6.085").toBeLessThanOrEqual(1);
    expect(Math.abs(d.convStill - 8), "6.085-6.207").toBeLessThanOrEqual(0.5);
    expect(Math.abs(d.convToBridge - 43.9), "6.207-6.588").toBeLessThanOrEqual(
      2,
    );
    expect(Math.abs(d.bridgeFly - 14), "6.588-6.779").toBeLessThanOrEqual(0.5);
    expect(Math.abs(d.handover - 25.5), "6.779-7.000").toBeLessThanOrEqual(2);
    expect(Math.abs(d.workshop - 33.2), "9.000-9.450").toBeLessThanOrEqual(2);
    expect(Math.abs(d.wsToHl - 11.1), "9.450-9.600").toBeLessThanOrEqual(2);
    expect(Math.abs(d.hlStill - 10), "9.621-9.865").toBeLessThanOrEqual(0.5);
    expect(Math.abs(d.shelfExit - 10.3), "9.860-10.000").toBeLessThanOrEqual(2);

    // Hash links and clock text.
    for (const [hash, expected] of [
      ["#how", 6.14],
      ["#shelf", 9.24],
    ] as const) {
      await page.evaluate((h) => {
        window.location.hash = h;
      }, hash);
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const w = window as unknown as {
                HZ: { s: { pos: number } };
              };
              return w.HZ.s.pos;
            }),
          { timeout: 10_000 },
        )
        .toBeCloseTo(expected, 1);
    }
    const clockTexts = await page.evaluate(() => {
      const w = window as unknown as {
        HZ: { y: (p: number) => number; draw: (t: number) => void };
      };
      const out: string[] = [];
      for (const p of [6.14, 6.5, 6.832, 9.24, 9.7]) {
        window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
        w.HZ.draw(9000);
        out.push(document.querySelector("#dial text")?.textContent ?? "");
      }
      return out;
    });
    expect(clockTexts).toEqual([
      "9:20 PM",
      "9:35 PM",
      "9:50 PM",
      "11:35 PM",
      "11:55 PM",
    ]);

    // "See all" stops land on their exact story positions.
    for (const [m, expected] of [
      [10, 6.14],
      [11, 6.5],
      [12, 6.832],
      [16, 9.24],
      [17, 9.7],
    ] as const) {
      await page.locator("#all").click();
      await expect(page.locator("#map")).toHaveAttribute("open", "");
      await page.locator(`#map [data-m="${m}"]`).click();
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const w = window as unknown as {
                HZ: { s: { pos: number } };
              };
              return w.HZ.s.pos;
            }),
          { timeout: 10_000 },
        )
        .toBeCloseTo(expected, 1);
    }

    // Keyboard order reaches #howb -> #hv button and Workshop -> both homelab links.
    await page.evaluate(() => {
      const w = window as unknown as {
        HZ: { y: (p: number) => number; draw: (t: number) => void };
      };
      window.scrollTo({ top: w.HZ.y(6.5), behavior: "instant" });
      w.HZ.draw(9000);
    });
    await page.locator("#howb").focus();
    await page.keyboard.press("Tab");
    await expect
      .poll(() =>
        page.evaluate(() => Boolean(document.activeElement?.closest("#hv"))),
      )
      .toBe(true);

    await page.evaluate(() => {
      const w = window as unknown as {
        HZ: { y: (p: number) => number; draw: (t: number) => void };
      };
      window.scrollTo({ top: w.HZ.y(9.24), behavior: "instant" });
      w.HZ.draw(9000);
    });
    await page.locator('.door[data-d="0"] .pk').last().focus();
    await page.keyboard.press("Tab");
    await expect
      .poll(() =>
        page.evaluate(() => document.activeElement?.getAttribute("href") ?? ""),
      )
      .toBe("https://homelab.athurium.com");
    await page.keyboard.press("Tab");
    await expect
      .poll(() =>
        page.evaluate(() => document.activeElement?.getAttribute("href") ?? ""),
      )
      .toBe("https://live.warisul.com");

    tracker.assertClean();
    await ctx.close();
  });

  test("Tab and Shift+Tab glide focus without reduced motion and cancel on scroll (#136)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop glide test");
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: "no-preference",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    // Jump to Workshop stop (9.24) and confirm Workshop -> homelab is a glide (<= 4 * vh).
    await page.evaluate(() => {
      const w = window as unknown as {
        HZ: { y: (p: number) => number; draw: (t: number) => void };
      };
      window.scrollTo({ top: w.HZ.y(9.24), behavior: "instant" });
      w.HZ.draw(9000);
    });
    const glideScreens = await page.evaluate(() => {
      const w = window as unknown as { HZ: { y: (p: number) => number } };
      return Math.abs(w.HZ.y(9.7) - w.HZ.y(9.24)) / window.innerHeight;
    });
    expect(glideScreens, "Workshop to homelab glides").toBeLessThanOrEqual(4);

    // Forward Tab from Workshop last picker glides to homelab first link.
    await page.locator('.door[data-d="0"] .pk').last().focus();
    await page.keyboard.press("Tab");
    await expect
      .poll(
        () =>
          page.evaluate(
            () => document.activeElement?.getAttribute("href") ?? "",
          ),
        { timeout: 6_000 },
      )
      .toBe("https://homelab.athurium.com");

    // Shift+Tab back from homelab first link glides back to Workshop last picker.
    await page.keyboard.press("Shift+Tab");
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document.activeElement?.getAttribute("data-w") ??
              document.activeElement?.className ??
              "",
          ),
        { timeout: 6_000 },
      )
      .toBe("3");

    // Same ktFocus glide path on #howb -> #hv.
    await page.evaluate(() => {
      const w = window as unknown as {
        HZ: { y: (p: number) => number; draw: (t: number) => void };
      };
      window.scrollTo({ top: w.HZ.y(6.5), behavior: "instant" });
      w.HZ.draw(9000);
    });
    await page.locator("#howb").focus();
    await page.keyboard.press("Tab");
    await expect
      .poll(
        () =>
          page.evaluate(() => Boolean(document.activeElement?.closest("#hv"))),
        { timeout: 6_000 },
      )
      .toBe(true);

    // Scrolling with the wheel cancels a pending glide focus.
    await page.evaluate(() => {
      const w = window as unknown as {
        HZ: { y: (p: number) => number; draw: (t: number) => void };
      };
      window.scrollTo({ top: w.HZ.y(9.24), behavior: "instant" });
      w.HZ.draw(9000);
    });
    await page.locator('.door[data-d="0"] .pk').last().focus();
    await page.keyboard.press("Tab");
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(1000);
    const stolen = await page.evaluate(
      () =>
        document.activeElement?.getAttribute("href") ===
        "https://homelab.athurium.com",
    );
    expect(stolen, "wheel scroll cancels pending glide focus").toBe(false);

    tracker.assertClean();
    await ctx.close();
  });
});
