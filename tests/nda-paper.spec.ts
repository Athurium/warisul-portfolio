import { expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

const SIZES: ReadonlyArray<[number, number, boolean]> = [
  [360, 640, true],
  [412, 783, true],
  [844, 390, true],
  [768, 1024, false],
  [1366, 768, false],
  [1920, 1080, false],
  [2560, 1371, false],
];

async function readPaper(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as {
      HZ: {
        Z: number;
        s: { pos: number; paper: number[] | null; slab: number[][] };
        WD: {
          B: { V: Float32Array };
          G?: unknown;
        };
      };
    };
    const ndx = document.getElementById("ndx");
    if (!ndx) throw new Error("missing #ndx");
    const cs = getComputedStyle(ndx);
    const sec = document.getElementById("nda");
    const shown =
      Boolean(sec?.classList.contains("live")) &&
      cs.display !== "none" &&
      cs.visibility !== "hidden";
    const nr = ndx.getBoundingClientRect();
    const op = shown ? parseFloat(cs.opacity) : 0;
    const cp = ndx.style.clipPath;
    const pp = w.HZ.s.paper ? w.HZ.s.paper.slice(0, 4) : null;
    const Z = w.HZ.Z;
    // Measure each strip's current screen box vs its target gap box (s.slab).
    const V = w.HZ.WD.B.V;
    const strips = w.HZ.s.slab.map((b, k) => {
      // Sample vertex j=0..36, i=k*36..k*36+35 via DOM .rd vs paper range?
      // Better: project strip center distance from target directly using W.scene & B.
      const i0 = k * 36;
      const i1 = k * 36 + 35;
      const idxA = (0 * 181 + i0) * 3;
      const idxB = (36 * 181 + i1) * 3;
      return {
        tx: +(b[0] * Z).toFixed(1),
        ty: +(b[1] * Z).toFixed(1),
        zMin: +Math.min(V[idxA + 2], V[idxB + 2]).toFixed(3),
        zMax: +Math.max(V[idxA + 2], V[idxB + 2]).toFixed(3),
      };
    });
    const rds = [...document.querySelectorAll<HTMLElement>(".rd")].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        l: +r.left.toFixed(1),
        t: +r.top.toFixed(1),
        w: +r.width.toFixed(1),
        h: +r.height.toFixed(1),
      };
    });
    return {
      pos: w.HZ.s.pos,
      Z,
      nr: { l: nr.left, t: nr.top, w: nr.width, h: nr.height },
      op,
      cp,
      pp,
      paperScreenBottom: pp ? pp[3] * Z : nr.top,
      paperScreenTop: pp ? pp[1] * Z : nr.top,
      paperH: pp ? (pp[3] - pp[1]) * Z : 0,
      strips,
      rds,
      transform: cs.transform,
      transition: cs.transitionDuration,
    };
  });
}

test.describe("redacted paper unroll and strip cadence (#163)", () => {
  for (const [width, height, mobile] of SIZES) {
    test(`unrolls downward cleanly with aligned edge and rolls up at ${width}x${height}`, async ({
      browser,
    }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
      const label = `${width}x${height}`;
      const ctx = await browser.newContext({
        viewport: { width, height },
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);

        await goToPos(page, 7.99, 0, 0.002);
        const before = await readPaper(page);
        expect(before.pp, `${label}: no paper before nda`).toBeNull();
        expect(before.op, `${label}: card hidden before nda`).toBe(0);

        await goToPos(page, 8.04, 0, 0.002);
        const early = await readPaper(page);
        await goToPos(page, 8.08, 0, 0.002);
        const mid = await readPaper(page);
        await goToPos(page, 8.12, 0, 0.002);
        const late = await readPaper(page);
        await goToPos(page, 8.45, 0, 0.002);
        const full = await readPaper(page);

        // Paper height grows strictly top-down (top edge stays fixed, bottom drops).
        expect(early.paperH, `${label}: paper started`).toBeGreaterThan(0);
        expect(mid.paperH, `${label}: paper grew at 8.08`).toBeGreaterThan(
          early.paperH,
        );
        expect(late.paperH, `${label}: paper grew at 8.12`).toBeGreaterThan(
          mid.paperH,
        );
        expect(full.paperH, `${label}: paper full at 8.45`).toBeGreaterThan(
          late.paperH,
        );
        expect(
          Math.abs(mid.paperScreenTop - full.paperScreenTop),
          `${label}: top edge locked while unrolling`,
        ).toBeLessThanOrEqual(full.Z + 1);

        // Desktop text unrolls with paper (no opacity fade); phone keeps text behind strips until 8.16.
        const isSmall = width <= 760;
        if (!isSmall) {
          expect(early.op, `${label}: desktop uses clip, not fade`).toBe(1);
          expect(early.cp, `${label}: desktop clips text early`).toContain(
            "inset(0px 0px",
          );
          expect(mid.op, `${label}: desktop full opacity mid-unroll`).toBe(1);
          expect(mid.cp, `${label}: desktop clips text mid-unroll`).toContain(
            "inset(0px 0px",
          );
        } else {
          expect(early.op, `${label}: phone keeps text hidden early`).toBe(0);
          await goToPos(page, 8.22, 0, 0.002);
          const pText = await readPaper(page);
          expect(pText.op, `${label}: phone text opacity 1`).toBe(1);
          expect(pText.cp, `${label}: phone text unrolls by clip`).toContain(
            "inset(0px 0px",
          );
        }

        // Settled card has no clip-path and every strip stays glued to its gap.
        expect(full.op, `${label}: settled opacity 1`).toBe(1);
        expect(full.cp, `${label}: settled clip cleared`).toBe("");
        expect(full.rds, `${label}: 5 gaps`).toHaveLength(5);
        for (let k = 0; k < 5; k++) {
          expect(
            Math.abs(full.strips[k].tx - (full.rds[k].l - full.Z)),
            `${label}: strip ${k} glued horizontally`,
          ).toBeLessThanOrEqual(full.Z + 1.5);
          expect(
            Math.abs(full.strips[k].ty - full.rds[k].t),
            `${label}: strip ${k} glued vertically`,
          ).toBeLessThanOrEqual(full.Z + 1.5);
        }

        // Rolls up cleanly from bottom edge (top stays fixed).
        await goToPos(page, 8.92, 0, 0.002);
        const roll = await readPaper(page);
        expect(roll.paperH, `${label}: rolling up`).toBeLessThan(
          full.paperH * 0.85,
        );
        expect(
          roll.paperH,
          `${label}: still visible mid roll-up`,
        ).toBeGreaterThan(0);
        expect(
          Math.abs(roll.paperScreenTop - full.paperScreenTop),
          `${label}: top edge locked while rolling up`,
        ).toBeLessThanOrEqual(full.Z + 1);
        expect(roll.cp, `${label}: text clipped on roll-up`).toContain(
          "inset(0px 0px",
        );

        await goToPos(page, 8.995, 0, 0.002);
        const gone = await readPaper(page);
        expect(gone.pp, `${label}: paper gone before shelf`).toBeNull();
        expect(gone.op, `${label}: card hidden before shelf`).toBe(0);

        if (width === 2560 && height === 1371) {
          const totalPx = await page.evaluate(() => {
            const tops = (
              window as unknown as { HZ: { tops: () => number[] } }
            ).HZ.tops();
            return tops[9] - tops[8];
          });
          expect(
            totalPx,
            `${label}: nda capped at <= 2900px (<= 29 steps)`,
          ).toBeLessThanOrEqual(2901);
        }

        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    });
  }

  test("desktop strips land one after another and overview picture shows all 5", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    try {
      await page.goto("/");
      await waitForReady(page, tracker);

      // Confirm each strip arrives strictly after the previous one by checking z convergence at d=9.
      const landingPos = await page.evaluate(() => {
        const w = window as unknown as {
          HZ: {
            y: (p: number) => number;
            draw: (t: number) => void;
            WD: { B: { V: Float32Array } };
            G: { e: number[] };
          };
        };
        const out: number[] = [];
        for (let k = 0; k < 5; k++) {
          let landed = -1;
          for (let step = 0; step <= 40; step++) {
            const p = +(8.05 + step * 0.01).toFixed(2);
            window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
            w.HZ.draw(9000);
            const i0 = k * 36;
            const idx = (18 * 181 + i0 + 18) * 3;
            const dz = Math.abs(w.HZ.WD.B.V[idx + 2] - (w.HZ.G.e[2] + 9));
            if (dz < 0.02) {
              landed = p;
              break;
            }
          }
          out.push(landed);
        }
        return out;
      });
      for (let k = 0; k < 5; k++) {
        expect(landingPos[k], `strip ${k} lands inside nda`).toBeGreaterThan(
          8.14,
        );
        expect(landingPos[k], `strip ${k} lands before still`).toBeLessThan(
          8.36,
        );
        if (k > 0) {
          expect(
            landingPos[k],
            `strip ${k} lands after strip ${k - 1}`,
          ).toBeGreaterThan(landingPos[k - 1]);
        }
      }

      // Overview picture ("See all") draws the Client work thumbnail (index 15) cleanly.
      await page.locator("#all").click();
      await expect(page.locator("#map")).toHaveAttribute("open", "");
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const c =
                document.querySelectorAll<HTMLCanvasElement>("#map canvas")[15];
              const g = c?.getContext("2d");
              if (!c || !g) return 0;
              const d = g.getImageData(0, 0, c.width, c.height).data;
              let paperPx = 0;
              let slabPx = 0;
              for (let i = 0; i < d.length; i += 4) {
                if (d[i] === 0xeb && d[i + 1] === 0xe5 && d[i + 2] === 0xd6)
                  paperPx++;
                if (d[i] <= 24 && d[i + 1] <= 24 && d[i + 2] <= 36) slabPx++;
              }
              return paperPx > 2000 && slabPx > 500 ? 1 : 0;
            }),
          { timeout: 10_000 },
        )
        .toBe(1);
      await page.locator("#map [data-x]").first().click();

      tracker.assertClean();
    } finally {
      await ctx.close();
    }
  });
});
