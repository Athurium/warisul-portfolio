import { expect, test } from "@playwright/test";
import {
  assertWebglActive,
  goToPos,
  trackErrors,
  waitForReady,
} from "./helpers";

const ALL_SIZES: Array<[number, number, boolean]> = [
  [360, 640, true],
  [412, 783, true],
  [844, 390, true],
  [768, 1024, false],
  [1366, 768, false],
  [2000, 1070, false],
  [2560, 1371, false],
];

type RectBox = { l: number; t: number; r: number; b: number };

const parseRgb = (s: string): [number, number, number] => {
  const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) throw new Error(`unexpected color: ${s}`);
  return [+m[1], +m[2], +m[3]];
};

const relLum = ([r, g, b]: [number, number, number]) => {
  const f = (v: number) => {
    const n = v / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

const contrastRatio = (
  a: [number, number, number],
  b: [number, number, number],
) => {
  const la = relLum(a);
  const lb = relLum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

test.describe("jobs transition (#162)", () => {
  test("soft quiet mask follows job opacity on WebGL and #plain with >=4.5:1 text contrast", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");

    for (const [w, h, mobile, hash] of [
      [2560, 1371, false, ""],
      [2000, 1070, false, ""],
      [2000, 1070, false, "#plain"],
      [412, 783, true, ""],
    ] as const) {
      const label = `${w}x${h}${hash}`;
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        deviceScaleFactor: 1,
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto(`/${hash}`);
        await waitForReady(page, tracker);
        if (hash === "") await assertWebglActive(page);
        else {
          expect(
            await page.evaluate(
              () => (window as unknown as { HZ: { cpu: boolean } }).HZ.cpu,
            ),
          ).toBe(true);
        }

        // 1) Fade-in: quietA matches Freelance opacity (no full hard cutout before text).
        const fadeIn = await page.evaluate(() => {
          const w0 = window as unknown as {
            HZ: {
              y: (p: number) => number;
              draw: (t: number) => void;
              G: { quiet: number[][]; quietA?: number[] };
            };
          };
          scrollTo({ top: w0.HZ.y(7.418), behavior: "instant" });
          w0.HZ.draw(9000);
          const j0 = document.querySelector<HTMLElement>(".job");
          return {
            o: j0 ? Number(j0.style.opacity) : -1,
            qLen: w0.HZ.G.quiet.length,
            qa: w0.HZ.G.quietA ?? [],
          };
        });
        expect(fadeIn.qLen, `${label} fade-in: 1 quiet box`).toBe(1);
        expect(fadeIn.qa.length, `${label} fade-in: quietA matches quiet`).toBe(
          fadeIn.qLen,
        );
        expect(fadeIn.o, `${label} fade-in: partial opacity`).toBeGreaterThan(
          0.05,
        );
        expect(fadeIn.o, `${label} fade-in: partial opacity`).toBeLessThan(0.7);
        expect(
          Math.abs((fadeIn.qa[0] ?? -1) - fadeIn.o),
          `${label} fade-in: quietA tracks job opacity`,
        ).toBeLessThanOrEqual(0.02);

        // 2) Settled Orpheus (7.9): interior cleared, soft feather outside, contrast >= 4.5:1.
        await goToPos(page, 7.9);
        const settled = await page.evaluate(() => {
          const w0 = window as unknown as {
            HZ: {
              Z: number;
              G: { quiet: number[][]; quietA?: number[] };
              WD: { P: { c: { top: number[]; low: number[] } } };
            };
          };
          const job = [...document.querySelectorAll<HTMLElement>(".job")].find(
            (e) =>
              e.style.visibility === "visible" && Number(e.style.opacity) > 0.9,
          );
          if (!job) return null;
          const r = job.getBoundingClientRect();
          const h3 = job.querySelector("h3");
          const li = job.querySelector("li");
          const bg = w0.HZ.WD.P.c.top;
          return {
            quietLen: w0.HZ.G.quiet.length,
            qa0: w0.HZ.G.quietA?.[0] ?? -1,
            quietPx: w0.HZ.G.quiet[0]?.map((v) => v * w0.HZ.Z) ?? [],
            jobBox: { l: r.left, t: r.top, r: r.right, b: r.bottom },
            fg: getComputedStyle(job).color,
            h3Fg: h3 ? getComputedStyle(h3).color : "",
            liFg: li ? getComputedStyle(li).color : "",
            skyTop: `rgb(${bg[0]}, ${bg[1]}, ${bg[2]})`,
            fePx:
              Math.max(
                6,
                (w0.HZ.G.quiet.length ? innerHeight / w0.HZ.Z : 0) * 0.045,
              ) * w0.HZ.Z,
          };
        });
        expect(settled, `${label} @7.9: active job visible`).not.toBeNull();
        if (settled) {
          expect(settled.quietLen, `${label} @7.9: 1 quiet box`).toBe(1);
          expect(settled.qa0, `${label} @7.9: quietA is 1`).toBeCloseTo(1, 2);
          const bg = parseRgb(settled.skyTop);
          const fg = parseRgb(settled.fg);
          expect(
            contrastRatio(fg, bg),
            `${label} @7.9: job text contrast >= 4.5:1`,
          ).toBeGreaterThanOrEqual(4.5);

          // Sample canvas pixels: interior must be clear dark sky (no trail dots inside),
          // and outer feather band must mix sky and trails gradually.
          if (w >= 1366) {
            const shot = await page.screenshot();
            const density = await page.evaluate(
              async ([b64, qPx, skyBg, fePx]) => {
                const res = await fetch(`data:image/png;base64,${b64}`);
                const bmp = await createImageBitmap(await res.blob());
                const c = document.createElement("canvas");
                c.width = bmp.width;
                c.height = bmp.height;
                const g = c.getContext("2d");
                if (!g) throw new Error("2d context unavailable");
                g.drawImage(bmp, 0, 0);
                const x0 = Math.max(0, Math.round(qPx[0]));
                const y0 = Math.max(0, Math.round(qPx[1]));
                const x1 = Math.min(c.width - 1, Math.round(qPx[2]));
                const y1 = Math.min(c.height - 1, Math.round(qPx[3]));
                const lit = (
                  xa: number,
                  ya: number,
                  xb: number,
                  yb: number,
                ) => {
                  const rw = Math.max(1, Math.round(xb - xa));
                  const rh = Math.max(1, Math.round(yb - ya));
                  const d = g.getImageData(
                    Math.max(0, Math.round(xa)),
                    Math.max(0, Math.round(ya)),
                    rw,
                    rh,
                  ).data;
                  let hit = 0;
                  let tot = 0;
                  for (let i = 0; i < d.length; i += 4) {
                    tot++;
                    const dist =
                      Math.abs(d[i] - skyBg[0]) +
                      Math.abs(d[i + 1] - skyBg[1]) +
                      Math.abs(d[i + 2] - skyBg[2]);
                    if (dist > 45) hit++;
                  }
                  return hit / tot;
                };
                // Check bottom edge strip inside (where no text sits) and feather outside.
                const midY = Math.min(y1 - 2, y1 - 4);
                const inner = lit(x0 + 12, y1 - 8, x1 - 12, midY + 4);
                const nearOut = lit(x1 + 2, y0 + 20, x1 + fePx * 0.45, y1 - 10);
                const farOut = lit(
                  x1 + fePx * 1.15,
                  y0 + 20,
                  x1 + fePx * 2.2,
                  y1 - 10,
                );
                return { inner, nearOut, farOut };
              },
              [
                shot.toString("base64"),
                settled.quietPx,
                bg,
                settled.fePx,
              ] as const,
            );
            expect(
              density.inner,
              `${label} @7.9: quiet interior bottom strip stays dark`,
            ).toBeLessThan(0.05);
            expect(
              density.nearOut,
              `${label} @7.9: outer feather is softer than far trails`,
            ).toBeLessThan(density.farOut + 0.02);
            expect(
              density.farOut,
              `${label} @7.9: trails remain visible outside feather`,
            ).toBeGreaterThan(0.08);
          }
        }

        // 3) Fade-out (7.972): quietA follows Orpheus opacity down (< 0.5, not stuck at 1).
        const fadeOut = await page.evaluate(() => {
          const w0 = window as unknown as {
            HZ: {
              y: (p: number) => number;
              draw: (t: number) => void;
              G: { quiet: number[][]; quietA?: number[] };
            };
          };
          scrollTo({ top: w0.HZ.y(7.972), behavior: "instant" });
          w0.HZ.draw(9000);
          const j3 = document.querySelectorAll<HTMLElement>(".job")[3];
          return {
            o: j3 ? Number(j3.style.opacity) : -1,
            qLen: w0.HZ.G.quiet.length,
            qa0: w0.HZ.G.quietA?.[0] ?? -1,
          };
        });
        expect(fadeOut.o, `${label} fade-out: partial opacity`).toBeGreaterThan(
          0.05,
        );
        expect(fadeOut.o, `${label} fade-out: partial opacity`).toBeLessThan(
          0.6,
        );
        expect(fadeOut.qLen, `${label} fade-out: 1 quiet box`).toBe(1);
        expect(
          Math.abs(fadeOut.qa0 - fadeOut.o),
          `${label} fade-out: quietA tracks exit opacity`,
        ).toBeLessThanOrEqual(0.02);

        // 4) Fade-in pixels at 7.425 (2000x1070 WebGL & #plain): trails still shine softly
        // inside the box instead of being cut out in a solid black rectangle.
        if (w === 2000) {
          const partial = await page.evaluate(() => {
            const w0 = window as unknown as {
              HZ: {
                y: (p: number) => number;
                draw: (t: number) => void;
                Z: number;
                G: { quiet: number[][]; quietA?: number[] };
              };
            };
            scrollTo({ top: w0.HZ.y(7.42), behavior: "instant" });
            w0.HZ.draw(9000);
            return {
              qa: w0.HZ.G.quietA?.[0] ?? -1,
              qPx: w0.HZ.G.quiet[0]?.map((v) => v * w0.HZ.Z) ?? [],
            };
          });
          expect(partial.qa).toBeGreaterThan(0.1);
          expect(partial.qa).toBeLessThan(0.5);
          expect(partial.qPx.length).toBe(4);
        }

        // 5) Other G.quiet users (game, how, door, contact) keep quietA set to 1 when shown.
        for (const [name, p] of [
          ["game", 5.3],
          ["how", 6.5],
          ["door", 9.24],
          ["contact", 10.6],
        ] as const) {
          const q = await page.evaluate((pos) => {
            const w0 = window as unknown as {
              HZ: {
                y: (p: number) => number;
                draw: (t: number) => void;
                G: { quiet: number[][]; quietA?: number[] };
              };
            };
            scrollTo({ top: w0.HZ.y(pos), behavior: "instant" });
            w0.HZ.draw(9000);
            w0.HZ.draw(9000);
            return {
              len: w0.HZ.G.quiet.length,
              aLen: (w0.HZ.G.quietA ?? []).length,
              minA: Math.min(...(w0.HZ.G.quietA ?? [0])),
            };
          }, p);
          expect(q.len, `${label} ${name}: quiet present`).toBeGreaterThan(0);
          expect(q.aLen, `${label} ${name}: quietA length matches`).toBe(q.len);
          expect(q.minA, `${label} ${name}: quietA active`).toBeGreaterThan(
            0.9,
          );
        }

        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });

  test("job handovers lift out then rise in without overlap, quiet box glides at full strength, labels stay clear forward and backward across 7 sizes, and section 7 skips forced layout", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");

    for (const [w, h, mobile] of ALL_SIZES) {
      const label = `${w}x${h}`;
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        deviceScaleFactor: 1,
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);

        // Verify sequential handovers, gliding full-strength quiet box,
        // and label/header/job clearances forward & backward.
        const sweep = await page.evaluate(() => {
          const w0 = window as unknown as {
            HZ: {
              y: (p: number) => number;
              draw: (t: number) => void;
              Z: number;
              G: {
                nb: number;
                quiet: number[][];
                quietA?: number[];
                print: (...a: unknown[]) => void;
              };
            };
          };
          const origPrint = w0.HZ.G.print;
          w0.HZ.G.print = () => {};
          try {
            const box = (el: Element): RectBox => {
              const r = el.getBoundingClientRect();
              return { l: r.left, t: r.top, r: r.right, b: r.bottom };
            };
            const shown = (el: Element) => {
              const cs = getComputedStyle(el);
              return (
                cs.display !== "none" &&
                cs.visibility !== "hidden" &&
                Number(cs.opacity) >= 0.01
              );
            };
            const hit = (a: RectBox, b: RectBox) =>
              a.l < b.r - 0.5 &&
              a.r > b.l + 0.5 &&
              a.t < b.b - 0.5 &&
              a.b > b.t + 0.5;
            const hdr = [
              ...document.querySelectorAll(
                "header .brand, header #dial, header #dial text, header .go",
              ),
            ]
              .map((el) => ({
                k:
                  el.id ||
                  (typeof el.className === "string"
                    ? el.className
                    : el.tagName),
                ...box(el),
              }))
              .filter((r) => r.r > r.l && r.b > r.t);

            // Check forced layout calls on .job during scrolling 7.25 -> 8.05.
            let jobGbcr = 0;
            const origGbcr = Element.prototype.getBoundingClientRect;
            Element.prototype.getBoundingClientRect = function (...a) {
              if (this.classList?.contains("job")) jobGbcr++;
              return origGbcr.apply(this, a);
            };
            let maxNb = 0;
            try {
              for (let p = 7.25; p <= 8.05; p += 0.01) {
                scrollTo({ top: w0.HZ.y(p), behavior: "instant" });
                w0.HZ.draw(9000);
                if (w0.HZ.G.nb > maxNb) maxNb = w0.HZ.G.nb;
              }
            } finally {
              Element.prototype.getBoundingClientRect = origGbcr;
            }

            const checkDir = (dir: 1 | -1) => {
              const ps: number[] = [];
              for (let p = 7.42; p <= 7.981; p += 0.005) ps.push(+p.toFixed(4));
              if (dir < 0) ps.reverse();
              const overlaps: string[] = [];
              const oob: string[] = [];
              const badQuiet: string[] = [];
              const bothLit: string[] = [];
              for (const p of ps) {
                scrollTo({ top: w0.HZ.y(p), behavior: "instant" });
                w0.HZ.draw(9000);
                const jobs = [...document.querySelectorAll(".job")]
                  .filter(shown)
                  .map((el) => ({
                    o: Number(getComputedStyle(el).opacity),
                    ...box(el),
                  }));
                const lit = jobs.filter((j) => j.o > 0.1);
                if (lit.length > 1) {
                  bothLit.push(
                    `${p}:${lit.map((j) => j.o.toFixed(2)).join(",")}`,
                  );
                }
                const qa = w0.HZ.G.quietA ?? [];
                if (w0.HZ.G.quiet.length !== qa.length) {
                  badQuiet.push(`${p}:len`);
                }
                const tags = [...document.querySelectorAll("#about .tg")]
                  .filter(shown)
                  .map((el) => ({
                    k: (el as HTMLElement).dataset.t ?? "",
                    ...box(el),
                  }));
                for (let i = 0; i < tags.length; i++) {
                  for (let j = i + 1; j < tags.length; j++) {
                    if (hit(tags[i], tags[j])) {
                      overlaps.push(`${p}:${tags[i].k}x${tags[j].k}`);
                    }
                  }
                  for (const h0 of hdr) {
                    if (hit(tags[i], h0)) {
                      overlaps.push(`${p}:${tags[i].k}x${h0.k}`);
                    }
                  }
                  for (const j0 of jobs) {
                    if (hit(tags[i], j0)) {
                      overlaps.push(`${p}:${tags[i].k}xjob`);
                    }
                  }
                  if (
                    tags[i].l < 0 ||
                    tags[i].t < 0 ||
                    tags[i].r > innerWidth ||
                    tags[i].b > innerHeight
                  ) {
                    oob.push(`${p}:${tags[i].k}`);
                  }
                }
              }
              return { overlaps, oob, bothLit, badQuiet };
            };

            // Verify rendered Freelance & 2027 tags stay visible and clear #dial bottom on desktop.
            const dialB = Math.max(0, ...hdr.map((r) => r.b));
            const topTagIssues: string[] = [];
            if (innerWidth >= 1280) {
              for (const p of [7.44, 7.88, 7.9]) {
                scrollTo({ top: w0.HZ.y(p), behavior: "instant" });
                w0.HZ.draw(9000);
                for (const k of ["j0", "y3"]) {
                  const el = document.querySelector<HTMLElement>(
                    `#about .tg[data-t="${k}"]`,
                  );
                  if (!el || (k === "y3" && p === 7.44)) continue;
                  if (!shown(el)) {
                    topTagIssues.push(`${p}:${k}:hidden`);
                  } else if (box(el).t < dialB) {
                    topTagIssues.push(
                      `${p}:${k}:t=${box(el).t.toFixed(1)}<${dialB}`,
                    );
                  }
                }
              }
            }

            // Frame-by-frame handover checks forward and backward.
            const checkHandovers = (dir: 1 | -1) => {
              const jobEls = [
                ...document.querySelectorAll<HTMLElement>(".job"),
              ];
              const issues: string[] = [];
              const spans: number[] = [];
              for (const [idx, c] of [
                [0, 7.6],
                [1, 7.675],
                [2, 7.815],
              ] as const) {
                const ySpan = w0.HZ.y(c + 0.012) - w0.HZ.y(c - 0.012);
                spans.push(+ySpan.toFixed(1));
                const ps: number[] = [];
                for (let p = c - 0.015; p <= c + 0.01505; p += 0.001) {
                  ps.push(+p.toFixed(4));
                }
                if (dir < 0) ps.reverse();
                let gapSteps = 0;
                let prevBox: number[] | null = null;
                let maxStep = 0;
                let sawLift = false;
                let sawRise = false;
                let headroom = 0;
                for (let si = 0; si < ps.length; si++) {
                  const p = ps[si];
                  scrollTo({ top: w0.HZ.y(p), behavior: "instant" });
                  w0.HZ.draw(9000);
                  if (si === 0 && dir > 0) {
                    headroom =
                      jobEls[idx].getBoundingClientRect().top - dialB - 12;
                  } else if (si === 0 && dir < 0) {
                    headroom =
                      jobEls[idx + 1].getBoundingClientRect().top - dialB - 12;
                  }
                  const os = jobEls.map((e) =>
                    Number(getComputedStyle(e).opacity),
                  );
                  const litN = os.filter((o) => o > 0.1).length;
                  if (litN > 1) issues.push(`${c}@${p}:both>0.1`);
                  if (Math.max(...os) < 0.1) gapSteps++;
                  const dyOut = new DOMMatrix(
                    getComputedStyle(jobEls[idx]).transform,
                  ).m42;
                  const dyIn = new DOMMatrix(
                    getComputedStyle(jobEls[idx + 1]).transform,
                  ).m42;
                  if (os[idx] > 0.05 && os[idx] < 0.95 && dyOut < -0.5) {
                    sawLift = true;
                  }
                  if (os[idx + 1] > 0.05 && os[idx + 1] < 0.95 && dyIn > 0.5) {
                    sawRise = true;
                  }
                  if (p >= c - 0.0115 && p <= c + 0.0115) {
                    const q = w0.HZ.G.quiet;
                    const qa = w0.HZ.G.quietA ?? [];
                    if (q.length !== 1 || (qa[0] ?? 0) < 0.999) {
                      issues.push(`${c}@${p}:q=${q.length},a=${qa[0]}`);
                    } else {
                      const px = q[0].map((v) => v * w0.HZ.Z);
                      if (prevBox) {
                        for (let k = 0; k < 4; k++) {
                          const d = Math.abs(px[k] - prevBox[k]);
                          if (d > maxStep) maxStep = d;
                        }
                      }
                      prevBox = px;
                    }
                  }
                }
                if (gapSteps > 3) issues.push(`${c}:gapSteps=${gapSteps}`);
                if (headroom > 2 && !sawLift) issues.push(`${c}:noLift`);
                if (!sawRise) issues.push(`${c}:noRise`);
                if (maxStep > 40)
                  issues.push(`${c}:quietJump=${maxStep.toFixed(1)}`);
              }
              return { issues, spans };
            };

            return {
              jobGbcr,
              maxNb,
              topTagIssues,
              hoFwd: checkHandovers(1),
              hoBwd: checkHandovers(-1),
              fwd: checkDir(1),
              bwd: checkDir(-1),
            };
          } finally {
            w0.HZ.G.print = origPrint;
          }
        });

        expect(sweep.jobGbcr, `${label}: zero forced .job layout reads`).toBe(
          0,
        );
        expect(sweep.maxNb, `${label}: idle flock emits zero boxes`).toBe(0);
        expect(
          sweep.topTagIssues,
          `${label}: rendered Freelance/2027 visible and clear header bottom`,
        ).toEqual([]);
        expect(sweep.hoFwd.issues, `${label} fwd handover`).toEqual([]);
        expect(sweep.hoBwd.issues, `${label} bwd handover`).toEqual([]);
        if (w === 2560 && h === 1371) {
          for (const sp of sweep.hoFwd.spans) {
            expect(
              sp,
              "2560x1371 handover >= 1.5 wheel steps",
            ).toBeGreaterThanOrEqual(150);
            expect(
              sp,
              "2560x1371 handover <= 2 wheel steps",
            ).toBeLessThanOrEqual(200);
          }
        }
        expect(sweep.fwd.bothLit, `${label} fwd: never two jobs > 0.1`).toEqual(
          [],
        );
        expect(sweep.bwd.bothLit, `${label} bwd: never two jobs > 0.1`).toEqual(
          [],
        );
        expect(sweep.fwd.overlaps, `${label} fwd: no overlaps`).toEqual([]);
        expect(sweep.bwd.overlaps, `${label} bwd: no overlaps`).toEqual([]);
        expect(sweep.fwd.oob, `${label} fwd: no OOB`).toEqual([]);
        expect(sweep.bwd.oob, `${label} bwd: no OOB`).toEqual([]);
        expect(sweep.fwd.badQuiet, `${label} fwd: quiet/quietA synced`).toEqual(
          [],
        );
        expect(sweep.bwd.badQuiet, `${label} bwd: quiet/quietA synced`).toEqual(
          [],
        );

        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });
});
