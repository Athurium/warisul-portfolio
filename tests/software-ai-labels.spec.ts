import { expect, test } from "@playwright/test";
import { trackErrors, waitForReady } from "./helpers";

const PHONE_SIZES: [number, number][] = [
  [320, 568],
  [360, 640],
  [360, 800],
  [390, 844],
  [412, 783],
  [667, 375],
];

const DESKTOP_SIZES: [number, number][] = [
  [768, 1024],
  [900, 800],
  [1366, 501],
  [1366, 600],
  [1366, 768],
  [1920, 1080],
];

const SOFT_POSITIONS = [
  1.24, 1.3, 1.34, 1.36, 1.38, 1.4, 1.42, 1.44, 1.46, 1.48, 1.5, 1.52, 1.54,
];
const AI_POSITIONS = [
  2.28, 2.3, 2.34, 2.36, 2.38, 2.4, 2.42, 2.44, 2.46, 2.48, 2.5, 2.52, 2.54,
  2.56, 2.58,
];

type SoftMeasure = {
  overlaps: string[];
  oob: string[];
  stripOob: string[];
  swaps: string[];
  tags142: number;
  centerDiff142: number | null;
};

async function measureSoft(
  page: import("@playwright/test").Page,
  vw: number,
  vh: number,
  checkStrip: boolean,
): Promise<SoftMeasure> {
  return page.evaluate(
    ([positions, w, h, wantStrip]) => {
      const shown = (el: Element | null) => {
        if (!el) return false;
        const cs = getComputedStyle(el);
        if (
          cs.display === "none" ||
          cs.visibility === "hidden" ||
          +cs.opacity < 0.05
        )
          return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const hit = (a: DOMRect, b: DOMRect) => {
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        return ox > 0.5 && oy > 0.5 ? `${ox.toFixed(1)}x${oy.toFixed(1)}` : "";
      };
      const win = window as unknown as {
        HZ: {
          y: (p: number) => number;
          draw: (t: number) => void;
          Z: number;
          G: { at: (x: number, y: number, z: number) => number[] | null };
          s: { open: number };
        };
      };
      const overlaps: string[] = [];
      const oob: string[] = [];
      const stripOob: string[] = [];
      const swaps: string[] = [];
      let tags142 = 0;
      let centerDiff142: number | null = null;

      for (const pos of positions) {
        scrollTo({ top: win.HZ.y(pos), behavior: "instant" });
        win.HZ.draw(9000);
        const tags = [...document.querySelectorAll("#soft .tg")]
          .filter(shown)
          .map((el) => ({
            k: (el as HTMLElement).dataset.t ?? "",
            txt: el.textContent?.trim() ?? "",
            r: el.getBoundingClientRect(),
          }));
        if (Math.abs(pos - 1.42) < 0.001) tags142 = tags.length;
        const obs = [
          ...document.querySelectorAll(
            "header .brand, header #dial, header #dial text, header .go, #soft .ti, #soft .note",
          ),
        ]
          .filter(shown)
          .map((el) => ({
            k: el.id || el.className || el.tagName,
            r: el.getBoundingClientRect(),
          }));
        for (let i = 0; i < tags.length; i++) {
          for (let j = i + 1; j < tags.length; j++) {
            const ov = hit(tags[i].r, tags[j].r);
            if (ov)
              overlaps.push(`@${pos} ${tags[i].txt} x ${tags[j].txt} (${ov})`);
          }
          for (const o of obs) {
            const ov = hit(tags[i].r, o.r);
            if (ov) overlaps.push(`@${pos} ${tags[i].txt} x ${o.k} (${ov})`);
          }
          const r = tags[i].r;
          if (r.left < 0 || r.top < 0 || r.right > w || r.bottom > h) {
            oob.push(`@${pos} ${tags[i].txt}`);
          }
        }
        const byK = Object.fromEntries(tags.map((t) => [t.k, t.r]));
        if (
          byK.l0 &&
          byK.l1 &&
          byK.l2 &&
          byK.l3 &&
          !(
            byK.l0.top < byK.l1.top &&
            byK.l1.top < byK.l2.top &&
            byK.l2.top < byK.l3.top
          )
        ) {
          swaps.push(`@${pos} layers`);
        }
        if (
          byK.r0 &&
          byK.r1 &&
          byK.r2 &&
          !(byK.r2.top < byK.r1.top && byK.r1.top < byK.r0.top)
        ) {
          swaps.push(`@${pos} rules`);
        }
        if (
          byK.p0 &&
          byK.p1 &&
          byK.p2 &&
          byK.p3 &&
          !(
            byK.p0.left < byK.p1.left &&
            byK.p1.left < byK.p2.left &&
            byK.p2.left < byK.p3.left
          )
        ) {
          swaps.push(`@${pos} io`);
        }

        if (wantStrip && pos >= 1.24 && pos <= 1.501) {
          const { G, Z, s } = win.HZ;
          const gap = 0.42 + (3.3 - 0.42) * s.open;
          let sl = 1e9;
          let st = 1e9;
          let sr = -1e9;
          let sb = -1e9;
          for (let i = 0; i <= 48; i++) {
            const q = Math.min(i / 48, 0.9999);
            const k = Math.min(3, Math.floor(q / (4 / 15)));
            const r = q - k * (4 / 15);
            const dir = k % 2 ? -1 : 1;
            const y = 1.1 + (3 - k) * gap;
            let x: number;
            let yy: number;
            let hh = 0;
            if (r <= 0.2) {
              x = dir * (r / 0.2 - 0.5) * 12;
              yy = y;
              hh = [0.9, 1.35, 1.9, 1.15][k] * (0.25 + 0.75 * s.open);
            } else {
              const a = ((r - 0.2) / (1 / 15)) * Math.PI;
              const R = gap / 2;
              x = dir * (6 + R * 1.15 * Math.sin(a));
              yy = y - R * (1 - Math.cos(a));
            }
            for (const z of [0, 9.4]) {
              for (const py of [yy, yy + hh]) {
                const pt = G.at(x, py, z);
                if (!pt) continue;
                const sx = pt[0] * Z;
                const sy = pt[1] * Z;
                if (sx < sl) sl = sx;
                if (sx > sr) sr = sx;
                if (sy < st) st = sy;
                if (sy > sb) sb = sy;
              }
            }
          }
          if (sl < 0 || sr > w || st < 0 || sb > h) {
            stripOob.push(
              `@${pos} [${sl.toFixed(1)}..${sr.toFixed(1)}, ${st.toFixed(1)}..${sb.toFixed(1)}]`,
            );
          }
          if (Math.abs(pos - 1.42) < 0.001) {
            centerDiff142 = Math.abs(sl - (w - sr));
          }
        }
      }
      return { overlaps, oob, stripOob, swaps, tags142, centerDiff142 };
    },
    [SOFT_POSITIONS, vw, vh, checkStrip] as const,
  );
}

async function measureAi(
  page: import("@playwright/test").Page,
  vw: number,
  vh: number,
  isPhone: boolean,
) {
  return page.evaluate(
    ([positions, w, h, phone]) => {
      const shown = (el: Element | null) => {
        if (!el) return false;
        const cs = getComputedStyle(el);
        if (
          cs.display === "none" ||
          cs.visibility === "hidden" ||
          +cs.opacity < 0.05
        )
          return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const hit = (
        a: { l: number; t: number; r: number; b: number },
        b: { l: number; t: number; r: number; b: number },
      ) => {
        const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l);
        const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        return ox > 0.5 && oy > 0.5 ? `${ox.toFixed(1)}x${oy.toFixed(1)}` : "";
      };
      const rect = (el: Element) => {
        const r = el.getBoundingClientRect();
        return {
          l: r.left,
          t: r.top,
          r: r.right,
          b: r.bottom,
          w: r.width,
          h: r.height,
        };
      };
      const tapRect = (el: HTMLButtonElement) => {
        const r = el.getBoundingClientRect();
        const af = getComputedStyle(el, "::after");
        if (af.content === "none" || af.pointerEvents === "none")
          return rect(el);
        const cs = getComputedStyle(el);
        const pl = r.left + (parseFloat(cs.borderLeftWidth) || 0);
        const pt = r.top + (parseFloat(cs.borderTopWidth) || 0);
        const l = pl + (parseFloat(af.left) || 0);
        const t = pt + (parseFloat(af.top) || 0);
        const aw = parseFloat(af.width);
        const ah = parseFloat(af.height);
        return { l, t, r: l + aw, b: t + ah, w: aw, h: ah };
      };
      const win = window as unknown as {
        HZ: {
          y: (p: number) => number;
          draw: (t: number) => void;
          Z: number;
          WD: { tags: Record<string, number[] | null> };
        };
      };
      const overlaps: string[] = [];
      const tapOverlaps: string[] = [];
      const smallTap: string[] = [];
      const smallFont: string[] = [];
      const oob: string[] = [];
      const far: string[] = [];
      const order: string[] = [];
      const minTapW = phone ? 27.9 : 43.9;

      for (const pos of positions) {
        scrollTo({ top: win.HZ.y(pos), behavior: "instant" });
        win.HZ.draw(9000);
        const chs = [...document.querySelectorAll<HTMLButtonElement>(".ch")]
          .filter(shown)
          .map((el) => {
            const sm = el.querySelector("small");
            const i = +(el.dataset.c ?? -1);
            const tag = win.HZ.WD.tags[`t${i}`];
            const r = rect(el);
            const ax = tag ? tag[0] * win.HZ.Z : r.l + r.w / 2;
            const ay = tag ? tag[1] * win.HZ.Z - r.h / 2 - 8 : r.t + r.h / 2;
            return {
              i,
              txt: el.childNodes[0]?.textContent?.trim() ?? "",
              dis: el.disabled,
              fs: parseFloat(getComputedStyle(el).fontSize),
              smFs:
                sm && getComputedStyle(sm).display !== "none"
                  ? parseFloat(getComputedStyle(sm).fontSize)
                  : null,
              r,
              tr: tapRect(el),
              dx: Math.abs(r.l + r.w / 2 - ax),
              dy: Math.abs(r.t + r.h / 2 - ay),
            };
          });
        const obs = [
          ...document.querySelectorAll(
            "header .brand, header #dial, header #dial text, header .go, #ai .ti, #ai .note, #ed",
          ),
        ]
          .filter(shown)
          .map((el) => ({
            k: el.id || el.className || el.tagName,
            r: rect(el),
          }));
        for (let i = 0; i < chs.length; i++) {
          if (
            i > 0 &&
            chs[i].r.l + chs[i].r.w / 2 <= chs[i - 1].r.l + chs[i - 1].r.w / 2
          ) {
            order.push(`@${pos} ${chs[i - 1].txt}/${chs[i].txt}`);
          }
          const lim = pos <= 2.52 ? 20 : 25;
          if (phone && h >= 500 && (chs[i].dx > lim || chs[i].dy > lim)) {
            far.push(
              `@${pos} ${chs[i].txt} (${chs[i].dx.toFixed(1)},${chs[i].dy.toFixed(1)})`,
            );
          }
          if (chs[i].fs < 12)
            smallFont.push(`@${pos} ${chs[i].txt}=${chs[i].fs}`);
          if (chs[i].smFs !== null && (chs[i].smFs ?? 0) < 12) {
            smallFont.push(`@${pos} ${chs[i].txt} small=${chs[i].smFs}`);
          }
          if (
            chs[i].r.l < 0 ||
            chs[i].r.t < 0 ||
            chs[i].r.r > w ||
            chs[i].r.b > h
          ) {
            oob.push(`@${pos} ${chs[i].txt}`);
          }
          if (!chs[i].dis && (chs[i].tr.w < minTapW || chs[i].tr.h < 43.9)) {
            smallTap.push(
              `@${pos} ${chs[i].txt}=${chs[i].tr.w.toFixed(1)}x${chs[i].tr.h.toFixed(1)}`,
            );
          }
          for (let j = i + 1; j < chs.length; j++) {
            const ov = hit(chs[i].r, chs[j].r);
            if (ov)
              overlaps.push(`@${pos} ${chs[i].txt} x ${chs[j].txt} (${ov})`);
            if (!chs[i].dis && !chs[j].dis) {
              const tov = hit(chs[i].tr, chs[j].tr);
              if (tov)
                tapOverlaps.push(
                  `@${pos} ${chs[i].txt} x ${chs[j].txt} (${tov})`,
                );
            }
          }
          for (const o of obs) {
            const ov = hit(chs[i].r, o.r);
            if (ov) overlaps.push(`@${pos} ${chs[i].txt} x ${o.k} (${ov})`);
          }
        }
      }
      return { overlaps, tapOverlaps, smallTap, smallFont, oob, far, order };
    },
    [AI_POSITIONS, vw, vh, isPhone] as const,
  );
}

test.describe("Software strip and AI word labels (#74, #75)", () => {
  test("software strip stays framed and labels never overlap or swap (phone)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "runs on phone");
    for (const [w, h] of PHONE_SIZES) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        reducedMotion: "reduce",
        hasTouch: true,
        isMobile: true,
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      const m = await measureSoft(page, w, h, true);
      expect(m.stripOob, `${w}x${h} strip in view`).toEqual([]);
      expect(m.centerDiff142 ?? 99, `${w}x${h} strip centered`).toBeLessThan(2);
      expect(m.overlaps, `${w}x${h} soft label overlaps`).toEqual([]);
      expect(m.oob, `${w}x${h} soft labels in view`).toEqual([]);
      expect(m.swaps, `${w}x${h} soft label order`).toEqual([]);
      tracker.assertClean();
      await ctx.close();
    }
  });

  test("software labels never overlap, clip, or swap (desktop)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "runs on desktop");
    for (const [w, h] of DESKTOP_SIZES) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      const m = await measureSoft(page, w, h, false);
      expect(m.tags142, `${w}x${h} all 11 tags shown at 1.42`).toBe(11);
      expect(m.overlaps, `${w}x${h} soft label overlaps`).toEqual([]);
      expect(m.oob, `${w}x${h} soft labels in view`).toEqual([]);
      expect(m.swaps, `${w}x${h} soft label order`).toEqual([]);
      tracker.assertClean();
      await ctx.close();
    }
  });

  test("software labels stay clear and ordered while scrolling frame by frame over 1.48..1.56", async ({
    browser,
  }, testInfo) => {
    const sizes: Array<[number, number, boolean]> =
      testInfo.project.name === "phone"
        ? [
            [320, 568, true],
            [667, 375, true],
            [390, 844, true],
          ]
        : [
            [768, 1024, false],
            [1366, 768, false],
          ];
    for (const [w, h, touch] of sizes) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        hasTouch: touch,
        isMobile: touch,
        reducedMotion: "no-preference",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      const res = await page.evaluate(() => {
        const win = window as unknown as {
          HZ: {
            y: (p: number) => number;
            draw: (t: number) => void;
            s: { pos: number };
          };
        };
        const shown = (el: Element) => {
          const cs = getComputedStyle(el);
          return (
            cs.display !== "none" &&
            cs.visibility !== "hidden" &&
            +cs.opacity >= 0.05 &&
            el.getBoundingClientRect().width > 0
          );
        };
        const hit = (a: DOMRect, b: DOMRect) => {
          const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          return ox > 0.5 && oy > 0.5
            ? `${ox.toFixed(1)}x${oy.toFixed(1)}`
            : "";
        };
        const sweep = (positions: number[], t0: number, dir: string) => {
          let t = t0;
          scrollTo({ top: win.HZ.y(positions[0]), behavior: "instant" });
          for (let k = 0; k < 60; k++) {
            t += 16.7;
            win.HZ.draw(t);
          }
          const overlaps: string[] = [];
          const blinks: string[] = [];
          const swaps: string[] = [];
          const jumps: string[] = [];
          const prev = new Map<string, { vis: boolean; top: number }>();
          const prevOp = new Map<string, number>();
          for (const p of positions) {
            t += 16.7;
            scrollTo({ top: win.HZ.y(p), behavior: "instant" });
            win.HZ.draw(t);
            const sp = win.HZ.s.pos;
            const tags = [
              ...document.querySelectorAll<HTMLElement>("#soft .tg"),
            ].map((el) => {
              const cs = getComputedStyle(el);
              const op = cs.visibility === "hidden" ? 0 : +cs.opacity;
              const r = el.getBoundingClientRect();
              return {
                k: el.dataset.t ?? "",
                txt: el.textContent?.trim() ?? "",
                op,
                vis: op >= 0.05 && r.width > 0,
                r,
              };
            });
            const visTags = tags.filter((x) => x.vis);
            const obs = [
              ...document.querySelectorAll(
                "header .brand, header #dial, header #dial text, header .go, #soft .ti, #soft .note",
              ),
            ]
              .filter(shown)
              .map((el) => ({
                k: el.id || el.className || el.tagName,
                r: el.getBoundingClientRect(),
              }));
            for (let i = 0; i < visTags.length; i++) {
              for (let j = i + 1; j < visTags.length; j++) {
                const ov = hit(visTags[i].r, visTags[j].r);
                if (ov) {
                  overlaps.push(
                    `${dir}@${sp.toFixed(4)} ${visTags[i].txt} x ${visTags[j].txt} (${ov})`,
                  );
                }
              }
              for (const o of obs) {
                const ov = hit(visTags[i].r, o.r);
                if (ov) {
                  overlaps.push(
                    `${dir}@${sp.toFixed(4)} ${visTags[i].txt} x ${o.k} (${ov})`,
                  );
                }
              }
            }
            const byK = Object.fromEntries(visTags.map((x) => [x.k, x.r]));
            if (
              byK.l0 &&
              byK.l1 &&
              byK.l2 &&
              byK.l3 &&
              !(
                byK.l0.top < byK.l1.top &&
                byK.l1.top < byK.l2.top &&
                byK.l2.top < byK.l3.top
              )
            ) {
              swaps.push(`${dir}@${sp.toFixed(4)}`);
            }
            for (const tg of tags) {
              const pr = prev.get(tg.k);
              const po = prevOp.get(tg.k);
              if (tg.vis && pr?.vis && tg.op >= 0.2) {
                const dy = Math.abs(tg.r.top - pr.top);
                if (dy > 15) {
                  jumps.push(
                    `${dir}@${sp.toFixed(4)} ${tg.txt} dy=${dy.toFixed(1)}`,
                  );
                }
              }
              if (
                po !== undefined &&
                tg.op === 0 &&
                po > 0.3 &&
                sp > 1.485 &&
                sp < 1.545
              ) {
                blinks.push(`${dir}@${sp.toFixed(4)} ${tg.txt}`);
              }
              prev.set(tg.k, { vis: tg.vis, top: tg.r.top });
              prevOp.set(tg.k, tg.op);
            }
          }
          return { overlaps, blinks, swaps, jumps };
        };
        const fwd: number[] = [];
        for (let p = 1.48; p <= 1.5601; p += 0.002) fwd.push(p);
        const f = sweep(fwd, 9000, "fwd");
        const b = sweep([...fwd].reverse(), 19000, "bwd");
        return {
          overlaps: [...f.overlaps, ...b.overlaps],
          blinks: [...f.blinks, ...b.blinks],
          swaps: [...f.swaps, ...b.swaps],
          jumps: [...f.jumps, ...b.jumps],
        };
      });
      expect(res.overlaps, `${w}x${h} frame-by-frame overlaps`).toEqual([]);
      expect(res.blinks, `${w}x${h} frame-by-frame blinks`).toEqual([]);
      expect(res.swaps, `${w}x${h} frame-by-frame layer swaps`).toEqual([]);
      expect(res.jumps, `${w}x${h} frame-by-frame jumps`).toEqual([]);
      tracker.assertClean();
      await ctx.close();
    }
  });

  test("software framing matches between WebGL and CPU fallback (phone)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "runs on phone");
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 783 },
      reducedMotion: "reduce",
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    const readCam = async () =>
      page.evaluate(() => {
        const w = window as unknown as {
          HZ: {
            y: (p: number) => number;
            draw: (t: number) => void;
            Z: number;
            G: { cx: number; cy: number; f: number; e: number[] };
          };
        };
        scrollTo({ top: w.HZ.y(1.42), behavior: "instant" });
        w.HZ.draw(9000);
        const { G, Z } = w.HZ;
        return { cx: G.cx * Z, cy: G.cy * Z, f: G.f * Z, e: [...G.e] };
      });
    await page.goto("/");
    await waitForReady(page, tracker);
    await page.evaluate(() => document.fonts?.ready);
    const gl = await readCam();
    await page.goto("/#plain");
    await waitForReady(page, tracker);
    await page.evaluate(() => document.fonts?.ready);
    const cpu = await readCam();
    expect(cpu.cx).toBeCloseTo(gl.cx, 1);
    expect(cpu.cy).toBeCloseTo(gl.cy, 1);
    expect(cpu.f).toBeCloseTo(gl.f, 1);
    for (let i = 0; i < 4; i++) expect(cpu.e[i]).toBeCloseTo(gl.e[i], 2);
    tracker.assertClean();
    await ctx.close();
  });

  test("AI word labels stay near anchors, >= 12px, clear, and tappable (phone)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "runs on phone");
    for (const [w, h] of PHONE_SIZES) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        reducedMotion: "reduce",
        hasTouch: true,
        isMobile: true,
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      const m = await measureAi(page, w, h, true);
      expect(m.smallFont, `${w}x${h} .ch font >= 12px`).toEqual([]);
      expect(m.overlaps, `${w}x${h} .ch overlaps`).toEqual([]);
      expect(m.oob, `${w}x${h} .ch in view`).toEqual([]);
      expect(m.order, `${w}x${h} .ch left-to-right order`).toEqual([]);
      expect(m.far, `${w}x${h} .ch near 3D anchor`).toEqual([]);
      expect(m.smallTap, `${w}x${h} .ch tap >= 28x44`).toEqual([]);
      expect(m.tapOverlaps, `${w}x${h} .ch tap areas clear`).toEqual([]);
      tracker.assertClean();
      await ctx.close();
    }
  });

  test("AI word labels are >= 12px, clear, and have non-overlapping >= 44px tap areas (desktop)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "runs on desktop");
    for (const [w, h] of DESKTOP_SIZES) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      const m = await measureAi(page, w, h, false);
      expect(m.smallFont, `${w}x${h} .ch font >= 12px`).toEqual([]);
      expect(m.overlaps, `${w}x${h} .ch overlaps`).toEqual([]);
      expect(m.oob, `${w}x${h} .ch in view`).toEqual([]);
      expect(m.order, `${w}x${h} .ch left-to-right order`).toEqual([]);
      expect(m.smallTap, `${w}x${h} .ch tap >= 44x44`).toEqual([]);
      expect(m.tapOverlaps, `${w}x${h} .ch tap areas clear`).toEqual([]);
      tracker.assertClean();
      await ctx.close();
    }
  });

  test("every AI word label responds to real CDP touch across its tap area", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "runs on phone");
    for (const [w, h] of [
      [320, 568],
      [360, 800],
      [390, 844],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        reducedMotion: "reduce",
        hasTouch: true,
        isMobile: true,
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => {
        const win = window as unknown as {
          HZ: { y: (p: number) => number; draw: (t: number) => void };
        };
        return document.fonts?.ready.then(() => {
          scrollTo({ top: win.HZ.y(2.52), behavior: "instant" });
          win.HZ.draw(9000);
        });
      });
      const cdp = await ctx.newCDPSession(page);
      const items = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLButtonElement>(".ch")].map((el) => {
          const r = el.getBoundingClientRect();
          const af = getComputedStyle(el, "::after");
          const cs = getComputedStyle(el);
          const pl = r.left + (parseFloat(cs.borderLeftWidth) || 0);
          const pt = r.top + (parseFloat(cs.borderTopWidth) || 0);
          const tl = pl + (parseFloat(af.left) || 0);
          const tt = pt + (parseFloat(af.top) || 0);
          const tw = parseFloat(af.width);
          const th = parseFloat(af.height);
          return {
            i: +(el.dataset.c ?? -1),
            txt: el.textContent?.trim() ?? "",
            cx: tl + tw / 2,
            cy: tt + th / 2,
            l: tl + 2,
            r: tl + tw - 2,
            t: tt + 2,
            b: tt + th - 2,
          };
        }),
      );
      for (const it of items) {
        for (const [label, x, y] of [
          ["center", it.cx, it.cy],
          ["top-left", it.l, it.t],
          ["bottom-right", it.r, it.b],
        ] as const) {
          await page.evaluate(() => {
            const win = window as unknown as {
              HZ: { s: { look: number }; draw: (t: number) => void };
            };
            win.HZ.s.look = -1;
            win.HZ.draw(9000);
          });
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [{ x, y }],
          });
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
          const got = await page.evaluate(
            () =>
              (window as unknown as { HZ: { s: { look: number } } }).HZ.s.look,
          );
          expect(got, `${w}x${h} "${it.txt}" ${label} tap`).toBe(it.i);
        }
      }
      tracker.assertClean();
      await ctx.close();
    }
  });
});
