import { expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

const FIGURES = [
  { name: "Automation (gears)", pos: 2.84 },
  { name: "Self-learning systems (rings)", pos: 2.87 },
  { name: "Forecasts (bars)", pos: 2.9 },
  { name: "AI assistants (chat bubbles)", pos: 2.93 },
  { name: "Custom models", pos: 2.965 },
];

async function figureLayout(page: Page) {
  return page.evaluate(() => {
    const hz = (
      window as unknown as {
        HZ: {
          draw: (t: number) => void;
          Z: number;
          G: {
            W: number;
            H: number;
            H0: number;
            cx: number;
            cy: number;
            f: number;
            e: number[];
            skyx: number;
            skyy: number;
            nb: number;
            B: Float32Array;
          };
          s: { pos: number; t: number; gu: number };
        };
      }
    ).HZ;
    hz.draw(performance.now());
    const G = hz.G;
    const Z = hz.Z;
    const s = hz.s;
    const ex = G.e[0];
    const ey = G.e[1];
    const ez = G.e[2];
    const yaw = G.e[3];
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const rx = fz;
    const rz = -fx;
    const proj = (x: number, y: number, z: number) => {
      const xx = x - ex;
      const zz = z - ez;
      const d = fx * xx + fz * zz;
      if (d < 0.35) return null;
      return [
        (G.cx + (G.f * (rx * xx + rz * zz)) / d) * Z,
        (G.cy - (G.f * (y - ey)) / d) * Z,
      ] as [number, number];
    };

    // Projected figure boxes.
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let corners = 0;
    for (let i = 0; i < G.nb; i++) {
      const o = i * 12;
      const x = G.B[o];
      const y = G.B[o + 1];
      const z = G.B[o + 2];
      const ys = G.B[o + 3];
      const sx = G.B[o + 4];
      const sy = G.B[o + 5];
      const sz = G.B[o + 6];
      const ro = G.B[o + 7];
      const cr = Math.cos(ro);
      const sr = Math.sin(ro);
      const cyw = Math.cos(ys);
      const syw = Math.sin(ys);
      for (let k = 0; k < 8; k++) {
        const a = k & 1 ? sx : -sx;
        const b = k & 2 ? sy : -sy;
        const c = k & 4 ? sz : -sz;
        const X = a * cr - b * sr;
        const Y = a * sr + b * cr;
        const pt = proj(x + X * cyw + c * syw, y + Y, z - X * syw + c * cyw);
        if (!pt) continue;
        corners++;
        if (pt[0] < minX) minX = pt[0];
        if (pt[0] > maxX) maxX = pt[0];
        if (pt[1] < minY) minY = pt[1];
        if (pt[1] > maxY) maxY = pt[1];
      }
    }

    // The top of the flower in Q.stage (as world.js draws it).
    let flowerTop = Infinity;
    const a0 = s.t * 0.00004;
    const zo = s.pos >= 2.765 ? 0 : 120;
    for (let j = 0; j <= 36; j++) {
      const v = j / 36;
      const R = 13 - v * 10.2;
      for (let i = 0; i <= 180; i += 2) {
        const k = Math.min(8, Math.floor(i / 20));
        const q = (i - k * 20) / 19 - 0.5;
        const an = ((k + 0.56) / 9) * Math.PI * 2 + 1.2 + a0;
        const w = Math.sin((1 - v) * Math.PI * 0.86 + 0.25) * 2.9;
        const ca = Math.cos(an);
        const sa = Math.sin(an);
        const X = ca * R - sa * q * w * 1.25;
        const Y =
          0.35 +
          (1 - v) ** 2 * 2.3 +
          Math.cos(q * Math.PI) * 0.35 * (1 - v) +
          0.5;
        const Zc = zo + 6 + (sa * R + ca * q * w * 1.25) * 0.92;
        const pt = proj(X, Y, Zc);
        if (pt && pt[1] < flowerTop) flowerTop = pt[1];
      }
    }

    const rect = (e: Element | null) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0
        ? { l: r.left, t: r.top, r: r.right, b: r.bottom }
        : null;
    };
    const hits = { heading: false, sun: false, buttons: false };
    const box = { l: minX, t: minY, r: maxX, b: maxY };
    const overlaps = (r: { l: number; t: number; r: number; b: number }) =>
      box.l < r.r && box.r > r.l && box.t < r.b && box.b > r.t;

    const active = [...document.querySelectorAll("#ans li")].find((li) => {
      const el = li as HTMLElement;
      return (
        el.style.visibility !== "hidden" &&
        parseFloat(el.style.opacity || "1") > 0.5
      );
    });
    if (active) {
      for (const el of [
        active,
        active.querySelector("b"),
        active.querySelector("p"),
      ]) {
        const r = rect(el);
        if (r && overlaps(r)) hits.heading = true;
      }
    }
    for (const b of document.querySelectorAll("#rl button")) {
      const r = rect(b);
      if (r && overlaps(r)) hits.buttons = true;
    }
    const sunX = G.skyx * G.W * Z;
    const sunY = G.skyy * G.H0 * Z;
    const sunR = Math.min(G.H0, G.W * 1.5) * 0.052 * Z;
    const dx = Math.max(box.l - sunX, 0, sunX - box.r);
    const dy = Math.max(box.t - sunY, 0, sunY - box.b);
    if (Math.hypot(dx, dy) < sunR) hits.sun = true;

    return {
      corners,
      box: { l: minX, t: minY, r: maxX, b: maxY },
      width: maxX - minX,
      height: maxY - minY,
      flowerTop,
      hits,
    };
  });
}

test.describe("AI answer figures", () => {
  for (const hash of ["/", "/#plain"]) {
    test(`rest above the flower and clear of the layout (${hash})`, async ({
      page,
    }) => {
      const tracker = trackErrors(page);
      await page.goto(hash);
      await waitForReady(page, tracker);

      for (const f of FIGURES) {
        await goToPos(page, f.pos, 0, 0.004);
        const info = await figureLayout(page);
        expect(info.corners, `${f.name}: figure has particles`).toBeGreaterThan(
          40,
        );
        expect(info.width, `${f.name}: figure width`).toBeGreaterThan(40);
        expect(info.height, `${f.name}: figure height`).toBeGreaterThan(40);
        expect(
          info.box.b,
          `${f.name}: figure bottom ${info.box.b.toFixed(1)} above flower top ${info.flowerTop.toFixed(1)}`,
        ).toBeLessThanOrEqual(info.flowerTop - 2);
        expect(info.hits.heading, `${f.name}: overlaps the heading`).toBe(
          false,
        );
        expect(info.hits.sun, `${f.name}: overlaps the sun`).toBe(false);
        expect(info.hits.buttons, `${f.name}: overlaps the buttons`).toBe(
          false,
        );
      }

      tracker.assertClean();
    });

    test(`changes size smoothly from the rings to forecasts (${hash})`, async ({
      page,
    }) => {
      const tracker = trackErrors(page);
      await page.goto(hash);
      await waitForReady(page, tracker);

      const widths: number[] = [];
      for (const pos of [2.874, 2.876, 2.878, 2.88, 2.882]) {
        await goToPos(page, pos, 0, 0.002);
        const info = await figureLayout(page);
        expect(info.corners, `particles at ${pos}`).toBeGreaterThan(40);
        widths.push(info.width);
      }
      for (let i = 1; i < widths.length; i++) {
        const ratio = widths[i] / widths[i - 1];
        expect(
          ratio,
          `figure width jumped from ${widths[i - 1].toFixed(1)} to ${widths[i].toFixed(1)}`,
        ).toBeGreaterThan(0.8);
        expect(
          ratio,
          `figure width jumped from ${widths[i - 1].toFixed(1)} to ${widths[i].toFixed(1)}`,
        ).toBeLessThan(1.25);
      }

      tracker.assertClean();
    });
  }

  test("whole flower fits desktop viewports clear of #rl and leaves phones unchanged (#168)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    test.setTimeout(180_000);
    const desktopSizes: Array<[number, number]> = [
      [2560, 1371],
      [2560, 1440],
      [2000, 1070],
      [1920, 1080],
      [1920, 1200],
      [1366, 768],
      [1280, 720],
      [1024, 768],
      [768, 1024],
    ];
    const ctx = await browser.newContext({
      viewport: { width: desktopSizes[0][0], height: desktopSizes[0][1] },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    try {
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      for (const [w, h] of desktopSizes) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForFunction(
          ([tw, th]) => {
            const hz = (
              window as unknown as {
                HZ: { G: { W: number; H0?: number; H: number }; Z: number };
              }
            ).HZ;
            return (
              document.documentElement.clientWidth === tw &&
              window.innerHeight === th &&
              Math.abs(hz.G.W * hz.Z - tw) <= 4 &&
              Math.abs((hz.G.H0 || hz.G.H) * hz.Z - th) <= 4
            );
          },
          [w, h],
        );
        await page.waitForTimeout(160);
        const res = await page.evaluate(() => {
          const hz = (
            window as unknown as {
              HZ: {
                y: (p: number) => number;
                draw: (t: number) => void;
                Z: number;
                s: Record<string, unknown>;
                WD: { draw: (s: Record<string, unknown>) => void };
                G: {
                  W: number;
                  H: number;
                  H0?: number;
                  cy: number;
                  print: () => void;
                  at: (x: number, y: number, z: number) => number[] | null;
                  nb: number;
                  B: Float32Array;
                };
              };
            }
          ).HZ;
          const G = hz.G;
          const origPrint = G.print;
          G.print = () => {};
          try {
            scrollTo({ top: hz.y(2.85), behavior: "instant" });
            hz.draw(9000);
            const Z = hz.Z;
            const W0 = G.W * Z;
            const H0 = (G.H0 || G.H) * Z;
            const rlEl = document.querySelector("#rl");
            if (!rlEl) throw new Error("missing #rl");
            const rl = rlEl.getBoundingClientRect();
            const PI = Math.PI;
            let minL = Infinity;
            let minR = Infinity;
            let minBot = Infinity;
            let minRl = Infinity;
            for (const p of [2.812, 2.85, 2.885, 2.93, 2.97]) {
              hz.WD.draw({ ...hz.s, pos: p, t: 9000 });
              const gu =
                (Math.min(0.9999, Math.max(0, (p - 2.815) / 0.157)) * 5) % 1;
              const wv = gu * 17 - 1;
              let l = Infinity;
              let r = -Infinity;
              let b = -Infinity;
              for (let ai = 0; ai < 12; ai++) {
                const a0 = (ai / 12) * ((PI * 2) / 9);
                for (let j = 0; j <= 36; j += 6) {
                  const v = j / 36;
                  const R = 13 - v * 10.2;
                  const ww = Math.sin((1 - v) * PI * 0.86 + 0.25) * 2.9;
                  for (let k = 0; k < 9; k++) {
                    for (const q of [-0.5, 0, 0.5]) {
                      const an = ((k + 0.56) / 9) * PI * 2 + 1.2 + a0;
                      const ca = Math.cos(an);
                      const sa = Math.sin(an);
                      const lit =
                        Math.exp(-((R - wv) ** 2) * 0.9) * (p > 2.812 ? 1 : 0);
                      const X = ca * R - sa * q * ww * 1.25;
                      const Y =
                        0.35 +
                        (1 - v) ** 2 * 2.3 +
                        Math.cos(q * PI) * 0.35 * (1 - v) +
                        lit * 0.5;
                      const Zc = 6 + (sa * R + ca * q * ww * 1.25) * 0.92;
                      const pt = G.at(X, Y, Zc);
                      if (!pt) continue;
                      const px = pt[0] * Z;
                      const py = pt[1] * Z;
                      if (px < l) l = px;
                      if (px > r) r = px;
                      if (py > b) b = py;
                    }
                  }
                }
              }
              minL = Math.min(minL, l);
              minR = Math.min(minR, W0 - r);
              minBot = Math.min(minBot, H0 - b);
              const rlGap = b > rl.top ? rl.left - r : rl.top - b;
              minRl = Math.min(minRl, rlGap);
            }
            // Smooth horizon across opening (2.77..2.812) and exit (2.97..3.1)
            let maxDcy = 0;
            let prevCy: number | null = null;
            for (let p = 2.75; p <= 3.1; p += 0.005) {
              hz.WD.draw({ ...hz.s, pos: p, t: 9000 });
              const cy = G.cy * Z;
              if (prevCy !== null)
                maxDcy = Math.max(maxDcy, Math.abs(cy - prevCy));
              prevCy = cy;
            }
            // Figures clear of answer headings across all 5 answers
            let figHitsAns = false;
            for (let i = 0; i < 5; i++) {
              const p = 2.815 + ((i + 0.5) / 5) * 0.157;
              scrollTo({ top: hz.y(p), behavior: "instant" });
              hz.draw(9000);
              const li = document.querySelectorAll("#ans li")[i];
              if (!li) continue;
              let fl = Infinity;
              let fr = -Infinity;
              let ft = Infinity;
              let fb = -Infinity;
              for (let n = 0; n < G.nb; n++) {
                const o = n * 12;
                const pt = G.at(G.B[o], G.B[o + 1], G.B[o + 2]);
                if (!pt) continue;
                const px = pt[0] * Z;
                const py = pt[1] * Z;
                if (px < fl) fl = px;
                if (px > fr) fr = px;
                if (py < ft) ft = py;
                if (py > fb) fb = py;
              }
              for (const el of [li.querySelector("b"), li.querySelector("p")]) {
                if (!el) continue;
                const r = el.getBoundingClientRect();
                if (
                  fl < r.right &&
                  fr > r.left &&
                  ft < r.bottom &&
                  fb > r.top
                ) {
                  figHitsAns = true;
                }
              }
            }
            return { minL, minR, minBot, minRl, maxDcy, figHitsAns };
          } finally {
            G.print = origPrint;
          }
        });
        expect(res.minL, `${w}x${h}: left margin`).toBeGreaterThanOrEqual(8);
        expect(res.minR, `${w}x${h}: right margin`).toBeGreaterThanOrEqual(8);
        expect(res.minBot, `${w}x${h}: bottom margin`).toBeGreaterThanOrEqual(
          10,
        );
        expect(res.minRl, `${w}x${h}: gap to #rl`).toBeGreaterThanOrEqual(10);
        expect(
          res.maxDcy,
          `${w}x${h}: smooth horizon step`,
        ).toBeLessThanOrEqual(h * 0.02);
        expect(res.figHitsAns, `${w}x${h}: figure clears answer text`).toBe(
          false,
        );
      }
      tracker.assertClean();
    } finally {
      await ctx.close();
    }

    // Upright phone must not use desktop aiFit.
    const phoneCtx = await browser.newContext({
      viewport: { width: 412, height: 783 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    const phonePage = await phoneCtx.newPage();
    const phoneTracker = trackErrors(phonePage);
    try {
      await phonePage.goto("/");
      await waitForReady(phonePage, phoneTracker);
      const aFit = await phonePage.evaluate(
        () => (window as unknown as { HZ: { s: { aFit: unknown } } }).HZ.s.aFit,
      );
      expect(aFit, "phone has no desktop aiFit").toBeNull();
      phoneTracker.assertClean();
    } finally {
      await phoneCtx.close();
    }
  });

  for (const hash of ["/", "/#plain"]) {
    test(`pieces go straight from flower to gears without ball (${hash})`, async ({
      browser,
    }) => {
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto(hash);
        await waitForReady(page, tracker);

        const sample = async (seq: number[]) =>
          page.evaluate((seq) => {
            const hz = (
              window as unknown as {
                HZ: {
                  y: (p: number) => number;
                  draw: (t: number) => void;
                  G: { nb: number; B: Float32Array };
                };
              }
            ).HZ;
            return seq.map((pos) => {
              scrollTo({ top: hz.y(pos), behavior: "instant" });
              hz.draw(9000);
              let minZ = Infinity;
              let maxZ = -Infinity;
              for (let i = 0; i < hz.G.nb; i++) {
                const z = hz.G.B[i * 12 + 2];
                if (z < minZ) minZ = z;
                if (z > maxZ) maxZ = z;
              }
              return { pos, nb: hz.G.nb, zSpan: maxZ - minZ };
            });
          }, seq);

        const seq = [2.79, 2.812, 2.818, 2.831, 2.84];
        const fwd = await sample(seq);
        const bwd = await sample([...seq].reverse());
        for (const rows of [fwd, bwd]) {
          const at279 = rows.find((r) => r.pos === 2.79);
          const at2812 = rows.find((r) => r.pos === 2.812);
          const at2818 = rows.find((r) => r.pos === 2.818);
          const at2831 = rows.find((r) => r.pos === 2.831);
          expect(at279?.nb, "pieces rise from flower at 2.79").toBeGreaterThan(
            100,
          );
          // The removed spherical air ball had zSpan ~11.07 at 2.812; flat gears are 1.50.
          expect(at2812?.zSpan, "no ball at 2.812").toBeLessThan(5);
          expect(at2818?.zSpan, "gears formed at 2.818").toBeCloseTo(1.5, 1);
          expect(at2831?.zSpan, "gears settled at 2.831").toBeCloseTo(1.5, 1);
        }

        // The other four answers keep their timing.
        for (const [pos, label] of [
          [2.86, "Self-learning systems"],
          [2.895, "Forecasts"],
          [2.925, "AI assistants"],
          [2.958, "Custom models"],
        ] as const) {
          await goToPos(page, pos, 0, 0.004);
          const text = await page.evaluate(() =>
            [...document.querySelectorAll("#ans li")]
              .filter(
                (el) =>
                  getComputedStyle(el).visibility !== "hidden" &&
                  parseFloat(getComputedStyle(el).opacity) > 0.2,
              )
              .map((el) => el.textContent ?? "")
              .join(" "),
          );
          expect(text, `answer visible at ${pos}`).toContain(label);
        }

        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    });
  }
});
