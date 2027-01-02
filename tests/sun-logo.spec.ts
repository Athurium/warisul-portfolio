import { expect, type Page, test } from "@playwright/test";
import jsQR from "jsqr";
import { goToPos, trackErrors, waitForReady } from "./helpers";

const SUN_LIGHT = "rgb(207, 74, 34)"; // #cf4a22
const SUN_DARK = "rgb(240, 104, 58)"; // #f0683a
const PIECE_LIGHT = "rgb(38, 36, 51)"; // #262433
const PIECE_DARK = "rgb(253, 244, 226)"; // #fdf4e2

function relLum(rgb: readonly [number, number, number]): number {
  const f = (v: number) => {
    const n = v / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
}

function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

async function decodeQr(page: Page): Promise<string | null> {
  const b64 = (await page.screenshot({ animations: "disabled" })).toString(
    "base64",
  );
  for (const scale of [0.5, 0.33, 0.25]) {
    const img = await page.evaluate(
      async ([src, sc]) => {
        const bmp = await createImageBitmap(
          await (await fetch(`data:image/png;base64,${src}`)).blob(),
        );
        const w = Math.round(bmp.width * sc);
        const h = Math.round(bmp.height * sc);
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const g = c.getContext("2d");
        if (!g) throw new Error("no 2d");
        g.imageSmoothingEnabled = true;
        g.drawImage(bmp, 0, 0, w, h);
        return { w, h, data: [...g.getImageData(0, 0, w, h).data] };
      },
      [b64, scale] as const,
    );
    const qr = jsQR(new Uint8ClampedArray(img.data), img.w, img.h, {
      inversionAttempts: "attemptBoth",
    });
    if (qr?.data) return qr.data;
  }
  return null;
}

test.describe("sun logo in header (#170)", () => {
  test("position, gaps, whole pixels, accessible name and tap area across all sizes", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    const sizes: Array<{
      w: number;
      h: number;
      mobile: boolean;
      expectSun: boolean;
      mode: "phone" | "narrow" | "wide";
    }> = [
      { w: 320, h: 568, mobile: true, expectSun: false, mode: "phone" },
      { w: 360, h: 640, mobile: true, expectSun: false, mode: "phone" },
      { w: 390, h: 844, mobile: true, expectSun: true, mode: "phone" },
      { w: 412, h: 783, mobile: true, expectSun: true, mode: "phone" },
      { w: 568, h: 320, mobile: true, expectSun: true, mode: "phone" },
      { w: 667, h: 375, mobile: true, expectSun: true, mode: "phone" },
      { w: 844, h: 390, mobile: true, expectSun: true, mode: "narrow" },
      { w: 761, h: 1024, mobile: false, expectSun: true, mode: "narrow" },
      { w: 820, h: 1180, mobile: false, expectSun: true, mode: "narrow" },
      { w: 1000, h: 760, mobile: false, expectSun: true, mode: "wide" },
      { w: 1366, h: 768, mobile: false, expectSun: true, mode: "wide" },
      { w: 1920, h: 1080, mobile: false, expectSun: true, mode: "wide" },
      { w: 2560, h: 1371, mobile: false, expectSun: true, mode: "wide" },
    ];

    for (const s of sizes) {
      const label = `${s.w}x${s.h}`;
      const ctx = await browser.newContext({
        viewport: { width: s.w, height: s.h },
        deviceScaleFactor: 1,
        isMobile: s.mobile,
        hasTouch: s.mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      await goToPos(page, 1.42);

      await expect(
        page.locator("header .brand"),
        `${label}: accessible name stays name only`,
      ).toHaveAccessibleName("SM Warisul A. Rafin, back to the top");

      const m = await page.evaluate(() => {
        const q = (sel: string) => {
          const el = document.querySelector(sel);
          if (!el) return null;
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
        const sun = document.querySelector("header .brand .sun");
        const sunCs = sun ? getComputedStyle(sun) : null;
        const br = document.querySelector("header .brand");
        const brAfter = br ? getComputedStyle(br, "::after") : null;
        const brRect = q("header .brand");
        const topExtra =
          brAfter && brAfter.content !== "none"
            ? -Math.min(0, parseFloat(brAfter.top) || 0)
            : 0;
        const botExtra =
          brAfter && brAfter.content !== "none"
            ? -Math.min(0, parseFloat(brAfter.bottom) || 0)
            : 0;
        const pathStyles = [
          ...document.querySelectorAll("header .brand .sun path"),
        ].map((p) => {
          const cs = getComputedStyle(p);
          return {
            stroke: cs.stroke,
            filter: cs.filter,
            boxShadow: cs.boxShadow,
            bg: cs.backgroundColor,
          };
        });
        const spans = [
          ...document.querySelectorAll("header .brand > span"),
        ].map((e) => e.getBoundingClientRect());
        const rightSel = window.innerWidth <= 760 ? "#all" : "header .rt";
        return {
          sunDisplay: sunCs?.display ?? "missing",
          sunAriaHidden: sun?.getAttribute("aria-hidden"),
          sunShape: sun?.getAttribute("shape-rendering"),
          sunFilter: sunCs?.filter,
          sunBoxShadow: sunCs?.boxShadow,
          sunBg: sunCs?.backgroundColor,
          sun: q("header .brand .sun"),
          firstSpanLeft: spans[0]?.left ?? 0,
          brand: brRect,
          brandTapH: (brRect?.h ?? 0) + topExtra + botExtra,
          dial: q("header #dial"),
          right: q(rightSel),
          tiLeft: q("#soft .ti")?.l ?? 0,
          pathStyles,
        };
      });

      expect(m.sunAriaHidden, `${label}: svg aria-hidden`).toBe("true");
      expect(m.sunShape, `${label}: svg crispEdges`).toBe("crispEdges");

      if (!s.expectSun) {
        expect(m.sunDisplay, `${label}: sun hidden`).toBe("none");
      } else {
        expect(m.sunDisplay, `${label}: sun shown`).not.toBe("none");
        if (!m.sun || !m.brand || !m.dial || !m.right) {
          throw new Error(`${label}: missing header geometry`);
        }
        expect(
          Math.abs(m.sun.w - 32),
          `${label}: sun width 32px`,
        ).toBeLessThanOrEqual(0.5);
        expect(
          Math.abs(m.sun.h - 32),
          `${label}: sun height 32px`,
        ).toBeLessThanOrEqual(0.5);
        expect(
          Math.abs(m.firstSpanLeft - m.sun.r - 8),
          `${label}: 8px gap between sun and name`,
        ).toBeLessThanOrEqual(0.5);
        expect(
          Math.abs(m.sun.l - Math.round(m.sun.l)),
          `${label}: sun left on whole pixel (${m.sun.l})`,
        ).toBeLessThan(0.05);
        expect(
          Math.abs(m.sun.t - Math.round(m.sun.t)),
          `${label}: sun top on whole pixel (${m.sun.t})`,
        ).toBeLessThan(0.05);

        // No outline, glow or backing.
        expect(m.sunFilter, `${label}: no sun filter`).toBe("none");
        expect(m.sunBoxShadow, `${label}: no sun shadow`).toBe("none");
        expect(m.sunBg, `${label}: no sun bg`).toBe("rgba(0, 0, 0, 0)");
        for (const ps of m.pathStyles) {
          expect(ps.stroke, `${label}: no path outline`).toBe("none");
          expect(ps.filter, `${label}: no path glow`).toBe("none");
          expect(ps.boxShadow, `${label}: no path shadow`).toBe("none");
        }

        const gapL = m.dial.l - m.brand.r;
        const gapR = m.right.l - m.dial.r;
        if (s.mode === "phone") {
          expect(
            Math.abs(m.sun.l - 14),
            `${label}: sun at 14px`,
          ).toBeLessThanOrEqual(0.5);
          expect(
            Math.abs(m.firstSpanLeft - 54),
            `${label}: name at 54px`,
          ).toBeLessThanOrEqual(0.5);
          expect(gapL, `${label}: >=12px left of clock`).toBeGreaterThanOrEqual(
            12,
          );
          expect(
            gapR,
            `${label}: >=12px right of clock`,
          ).toBeGreaterThanOrEqual(12);
        } else if (s.mode === "narrow") {
          const pad = Math.max(s.w * 0.03, 16);
          expect(
            Math.abs(m.sun.l - pad),
            `${label}: sun at narrow side pad`,
          ).toBeLessThanOrEqual(0.6);
          expect(gapL, `${label}: brand clears clock`).toBeGreaterThan(0);
          expect(gapR, `${label}: clock clears right`).toBeGreaterThan(0);
        } else {
          expect(
            Math.abs(m.firstSpanLeft - m.tiLeft),
            `${label}: name level with headings`,
          ).toBeLessThanOrEqual(0.5);
          expect(
            Math.abs(m.firstSpanLeft - m.sun.r - 8),
            `${label}: sun hangs 8px left`,
          ).toBeLessThanOrEqual(0.5);
          const brMid = m.brand.t + m.brand.h / 2;
          const rtMid = m.right.t + m.right.h / 2;
          expect(
            Math.abs(brMid - rtMid),
            `${label}: name and buttons vertically centred`,
          ).toBeLessThanOrEqual(1);
          expect(gapL, `${label}: brand clears clock`).toBeGreaterThan(0);
          expect(gapR, `${label}: clock clears right`).toBeGreaterThan(0);
        }
      }

      if (s.w <= 760) {
        expect(
          m.brandTapH,
          `${label}: phone .brand tap height >= 44px`,
        ).toBeGreaterThanOrEqual(44);
      }

      tracker.assertClean();
      await ctx.close();
    }
  });

  test("always orange (two logo oranges only), matches sky contrast, no flicker, works in WebGL and #plain", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit modes");
    for (const hash of ["", "#plain"]) {
      const mode = hash || "webgl";
      const ctx = await browser.newContext({
        viewport: { width: 1366, height: 768 },
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto(`/${hash}`);
      await waitForReady(page, tracker);

      const walk = async (pts: number[]) =>
        page.evaluate((positions) => {
          const w = window as unknown as {
            HZ: {
              y: (p: number) => number;
              draw: (t: number) => void;
              WD: {
                P: {
                  c: {
                    top: [number, number, number];
                    paper: [number, number, number];
                  };
                };
              };
            };
          };
          const out: Array<{
            pos: number;
            sun: string;
            piece: string;
            bg: [number, number, number];
            qrPaper: boolean;
            skip: boolean;
          }> = [];
          for (const p of positions) {
            window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
            w.HZ.draw(9000);
            const ap = (w.HZ as unknown as { s: { pos: number } }).s.pos;
            const sb = document.querySelector(".brand .sun .sb") as Element;
            const si = document.querySelector(".brand .sun .si") as Element;
            let qrQ = 0;
            if (ap > 4.514 && ap < 4.664) {
              qrQ =
                ap < 4.53
                  ? (ap - 4.514) / 0.016
                  : ap <= 4.648
                    ? 1
                    : (4.664 - ap) / 0.016;
            }
            const qrPaper = qrQ >= 0.5;
            const c = w.HZ.WD.P.c;
            out.push({
              pos: p,
              sun: getComputedStyle(sb).fill,
              piece: getComputedStyle(si).fill,
              bg: qrPaper ? c.paper : c.top,
              qrPaper,
              skip: Math.abs(qrQ - 0.5) < 1e-4,
            });
          }
          return out;
        }, pts);

      const pts: number[] = [];
      for (let i = 0; i <= 220; i++) {
        const p = +(i * 0.05).toFixed(2);
        if (p < 4.5 || p > 4.69) pts.push(p);
      }
      for (let i = 0; i <= 95; i++) pts.push(+(4.5 + i * 0.002).toFixed(3));
      pts.sort((a, b) => a - b);

      const fwd = await walk(pts);
      const rev = await walk([...pts].reverse());
      for (const [dir, arr] of [
        ["fwd", fwd],
        ["rev", rev],
      ] as const) {
        for (const row of arr) {
          expect(
            [SUN_LIGHT, SUN_DARK],
            `${mode} ${dir} pos=${row.pos}: sun always orange`,
          ).toContain(row.sun);
          expect(
            row.piece,
            `${mode} ${dir} pos=${row.pos}: loose piece matches`,
          ).toBe(row.sun === SUN_DARK ? PIECE_DARK : PIECE_LIGHT);

          const bgL = relLum(row.bg);
          if (row.skip) continue;
          if (bgL < 0.22) {
            expect(row.sun, `${mode} ${dir} pos=${row.pos} L=${bgL}`).toBe(
              SUN_DARK,
            );
          } else if (bgL > 0.24) {
            expect(row.sun, `${mode} ${dir} pos=${row.pos} L=${bgL}`).toBe(
              SUN_LIGHT,
            );
          }
          const cLight = contrast(bgL, relLum([207, 74, 34]));
          const cDark = contrast(bgL, relLum([240, 104, 58]));
          if (bgL < 0.22) expect(cDark).toBeGreaterThan(cLight);
          if (bgL > 0.24) expect(cLight).toBeGreaterThan(cDark);
        }
      }

      // Hysteresis around sunset tie (no flicker when scrolling back and forth).
      const fine: number[] = [];
      for (let i = 0; i <= 40; i++) fine.push(+(3.95 + i * 0.005).toFixed(3));
      const fFwd = await walk(fine);
      const fRev = await walk([...fine].reverse());
      const flips = (rows: typeof fFwd) => {
        const res: number[] = [];
        for (let i = 1; i < rows.length; i++) {
          if (rows[i].sun !== rows[i - 1].sun) res.push(rows[i].pos);
        }
        return res;
      };
      const ff = flips(fFwd);
      const fr = flips(fRev);
      expect(ff, `${mode}: single sunset flip forward`).toHaveLength(1);
      expect(fr, `${mode}: single sunset flip backward`).toHaveLength(1);
      expect(
        ff[0] - fr[0],
        `${mode}: hysteresis gap avoids flicker`,
      ).toBeGreaterThan(0.015);

      // QR wall flips onto light paper and back out.
      const qr = await walk([4.5, 4.56, 4.68]);
      expect(qr.map((r) => r.sun)).toEqual([SUN_DARK, SUN_LIGHT, SUN_DARK]);

      tracker.assertClean();
      await ctx.close();
    }
  });

  test("opening words land exactly on .brand spans next to the sun", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    for (const [w, h, mobile] of [
      [390, 844, true],
      [761, 1024, false],
      [1366, 768, false],
      [2560, 1371, false],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        deviceScaleFactor: 1,
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      await goToPos(page, 0.52);

      const diffs = await page.evaluate(() => {
        const ws = [...document.querySelectorAll("#hello .nm .w")];
        const bs = [...document.querySelectorAll("header .brand > span")];
        const fz = parseFloat(getComputedStyle(bs[0]).fontSize);
        return ws.map((el, i) => {
          const a = el.getBoundingClientRect();
          const b = bs[i].getBoundingClientRect();
          return {
            dx: +(a.left - b.left).toFixed(2),
            dy: +(a.top - (b.top + fz * 0.145)).toFixed(2),
          };
        });
      });
      for (const [i, d] of diffs.entries()) {
        expect(Math.abs(d.dx), `${w}x${h} word ${i} dx`).toBeLessThanOrEqual(
          1.5,
        );
        expect(Math.abs(d.dy), `${w}x${h} word ${i} dy`).toBeLessThanOrEqual(
          1.5,
        );
      }
      tracker.assertClean();
      await ctx.close();
    }
  });

  test("arrival gathers once, scroll-back hides, jumps and reduced motion skip", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit motion modes");
    // Normal motion: arrival plays, scroll back hides, jump skips.
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      deviceScaleFactor: 1,
      reducedMotion: "no-preference",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    // Settle just before landing, then scroll across 0.53 (distance < 2.5*vh, no .now).
    await page.evaluate(() => {
      const w = window as unknown as { HZ: { y: (p: number) => number } };
      window.scrollTo({ top: w.HZ.y(0.5), behavior: "instant" });
    });
    await page.waitForFunction(
      () =>
        (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos > 0.48,
      { timeout: 5000 },
    );
    // Observe .brand.on inside the page so we inspect CSS transitions on the exact frame they start.
    const mid = await page.evaluate(
      () =>
        new Promise<{
          on: boolean;
          now: boolean;
          animCount: number;
          maxEnd: number;
          moving: boolean;
        }>((resolve, reject) => {
          const br = document.querySelector(".brand");
          if (!br) return reject(new Error("missing .brand"));
          const timer = setTimeout(
            () => reject(new Error(".brand.on timed out")),
            8000,
          );
          const obs = new MutationObserver(() => {
            if (!br.classList.contains("on")) return;
            obs.disconnect();
            clearTimeout(timer);
            const paths = [...br.querySelectorAll(".sun path")];
            for (const p of paths) getComputedStyle(p).opacity;
            const anims = document
              .getAnimations()
              .filter((a) =>
                (a.effect as KeyframeEffect | null)?.target?.closest?.(
                  ".brand .sun",
                ),
              );
            let maxEnd = 0;
            for (const a of anims) {
              const tm = a.effect?.getTiming();
              const end =
                (Number(tm?.delay) || 0) + (Number(tm?.duration) || 0);
              if (end > maxEnd) maxEnd = end;
              a.pause();
              a.currentTime = 80;
            }
            const moving = paths.some((p) => {
              const cs = getComputedStyle(p);
              return parseFloat(cs.opacity) < 0.99 || cs.transform !== "none";
            });
            for (const a of anims) a.play();
            resolve({
              on: br.classList.contains("on"),
              now: br.classList.contains("now"),
              animCount: anims.length,
              maxEnd,
              moving,
            });
          });
          obs.observe(br, { attributes: true, attributeFilter: ["class"] });
          const w = window as unknown as { HZ: { y: (p: number) => number } };
          window.scrollTo({ top: w.HZ.y(0.55), behavior: "instant" });
        }),
    );
    expect(mid.on, "brand is on").toBe(true);
    expect(mid.now, "normal arrival is not skipped").toBe(false);
    expect(
      mid.animCount,
      "sun arrival transitions started",
    ).toBeGreaterThanOrEqual(9);
    expect(mid.maxEnd, "arrival finishes within ~450ms").toBeLessThanOrEqual(
      460,
    );
    expect(mid.moving, "pieces/body still arriving at 80ms").toBe(true);

    await page.waitForTimeout(550);
    const done = await page.evaluate(() =>
      [...document.querySelectorAll(".brand .sun path")].every((p) => {
        const cs = getComputedStyle(p);
        return parseFloat(cs.opacity) > 0.99 && cs.transform === "none";
      }),
    );
    expect(done, "finished sun after ~630ms").toBe(true);

    // Scroll back to opening hides it immediately with the name.
    await page.evaluate(() => {
      const w = window as unknown as { HZ: { y: (p: number) => number } };
      window.scrollTo({ top: w.HZ.y(0.2), behavior: "instant" });
    });
    await page.waitForFunction(
      () => !document.querySelector(".brand")?.classList.contains("on"),
      { timeout: 5000 },
    );
    const back = await page.evaluate(() => {
      const br = document.querySelector(".brand") as Element;
      return {
        on: br.classList.contains("on"),
        now: br.classList.contains("now"),
        hidden: [...br.querySelectorAll(".sun path")].every(
          (p) => parseFloat(getComputedStyle(p).opacity) === 0,
        ),
      };
    });
    expect(back).toEqual({ on: false, now: false, hidden: true });

    // Jump via "See all" -> Workshop shows finished sun immediately.
    await page.locator("#all").click();
    await page.locator('#map a[data-m="16"]').click();
    await page.waitForTimeout(40);
    const jumped = await page.evaluate(() => {
      const br = document.querySelector(".brand") as Element;
      return {
        on: br.classList.contains("on"),
        now: br.classList.contains("now"),
        finished: [...br.querySelectorAll(".sun path")].every((p) => {
          const cs = getComputedStyle(p);
          return parseFloat(cs.opacity) > 0.99 && cs.transform === "none";
        }),
      };
    });
    expect(jumped).toEqual({ on: true, now: true, finished: true });

    tracker.assertClean();
    await ctx.close();

    // Reduced motion: instant finish and zero transition duration.
    const rCtx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
    });
    const rPage = await rCtx.newPage();
    const rTracker = trackErrors(rPage);
    await rPage.goto("/");
    await waitForReady(rPage, rTracker);
    await goToPos(rPage, 0.55);
    const rm = await rPage.evaluate(() => {
      const br = document.querySelector(".brand") as Element;
      const paths = [...br.querySelectorAll(".sun path")];
      return {
        finished: paths.every((p) => {
          const cs = getComputedStyle(p);
          return parseFloat(cs.opacity) > 0.99 && cs.transform === "none";
        }),
        durations: paths.map((p) => getComputedStyle(p).transitionDuration),
      };
    });
    expect(rm.finished, "reduced motion shows finished sun at once").toBe(true);
    for (const d of rm.durations) {
      expect(d, "reduced motion disables transition").toBe("0s");
    }
    rTracker.assertClean();
    await rCtx.close();
  });

  test("QR wall at 4.55 still decodes with the wider .brand at 412x783 and 1366x768", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    for (const [vw, vh, mobile] of [
      [412, 783, true],
      [1366, 768, false],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width: vw, height: vh },
        deviceScaleFactor: 1,
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await goToPos(page, 4.55);
      const data = await decodeQr(page);
      expect(data, `${vw}x${vh} pos=4.55 QR decode`).toBe(
        "HTTPS://WARISUL.COM",
      );
      tracker.assertClean();
      await ctx.close();
    }
  });
});
