import { type Browser, expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

async function openAt(
  browser: Browser,
  width: number,
  height: number,
  mobile = false,
  hash = "",
) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const tracker = trackErrors(page);
  await page.goto(`/${hash}`);
  await waitForReady(page, tracker);
  await page.evaluate(async () => {
    await document.fonts?.ready;
  });
  return { context, page, tracker };
}

async function setWebMode(page: Page, wantMorning: boolean) {
  await page.evaluate((wm) => {
    const btn = document.querySelector<HTMLButtonElement>("#fc button");
    if (!btn) return;
    const isNight = btn.textContent?.trim() === "Make it morning";
    if (wm && isNight) btn.click();
    if (!wm && !isNight) btn.click();
    const w = window as unknown as { HZ: { draw: (t: number) => void } };
    w.HZ.draw(9000);
    w.HZ.draw(9000);
  }, wantMorning);
}

test.describe("demo website, tablets and sideways phone screen", () => {
  test("website header stays one line at 320px and headline/projects have >=4.5:1 theme-matched backing (#79)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [w, h, mobile] of [
      [320, 568, true],
      [360, 640, true],
      [390, 844, true],
      [412, 783, true],
      [1366, 768, false],
    ] as const) {
      const { context, page, tracker } = await openAt(browser, w, h, mobile);
      const label = `${w}x${h}`;

      // Backing comes and goes with text (hidden outside headline/projects windows).
      await goToPos(page, 3.6);
      const hiddenGc = await page.evaluate(() => {
        const gc = document.querySelector(".gc");
        return gc ? getComputedStyle(gc).visibility : "";
      });
      expect(hiddenGc, `${label} @3.6: .gc hidden`).toBe("hidden");

      await goToPos(page, 3.97);
      const bothHidden = await page.evaluate(() => {
        const hc = document.querySelector(".hc");
        const gc = document.querySelector(".gc");
        return {
          hc: hc ? getComputedStyle(hc).visibility : "",
          gc: gc ? getComputedStyle(gc).visibility : "",
        };
      });
      expect(bothHidden, `${label} @3.97: both hidden`).toEqual({
        hc: "hidden",
        gc: "hidden",
      });

      for (const pos of [3.6, 3.72, 3.75, 3.79, 3.84, 3.88]) {
        await goToPos(page, pos);
        for (const theme of ["morning", "night"] as const) {
          await setWebMode(page, theme === "morning");
          const sel = pos === 3.6 ? ".hc" : ".gc";
          const m = await page.evaluate((s) => {
            const pill = document.querySelector<HTMLElement>(".pill");
            const pillB = document.querySelector<HTMLElement>(".pill b");
            const el = document.querySelector<HTMLElement>(s);
            const inn = document.querySelector<HTMLElement>(".in");
            if (!pill || !pillB || !el || !inn) {
              throw new Error("missing website elements");
            }
            const cs = getComputedStyle(el);
            const pr = pill.getBoundingClientRect();
            const er = el.getBoundingClientRect();
            const inR = inn.getBoundingClientRect();
            const rg = document.createRange();
            rg.selectNodeContents(pillB);
            const lines = [...el.children]
              .filter((ch): ch is HTMLElement => ch instanceof HTMLElement)
              .map((ch) => {
                const lcs = getComputedStyle(ch);
                const lr = ch.getBoundingClientRect();
                const tr = document.createRange();
                tr.selectNodeContents(ch);
                const tRects = [...tr.getClientRects()].filter(
                  (rc) => rc.width > 1 && rc.height > 1,
                );
                const tw = tRects.length
                  ? Math.max(...tRects.map((rc) => rc.right)) -
                    Math.min(...tRects.map((rc) => rc.left))
                  : 0;
                return {
                  text: ch.textContent?.trim() ?? "",
                  bg: lcs.backgroundColor,
                  borderTop: lcs.borderTopWidth,
                  left: lr.left,
                  right: lr.right,
                  top: lr.top,
                  bottom: lr.bottom,
                  width: lr.width,
                  textWidth: tw,
                  lineCount: tRects.length,
                };
              });
            const rects: Array<{
              t: string;
              x: number;
              y: number;
              w: number;
              h: number;
            }> = [];
            const walk = (node: Node) => {
              if (node.nodeType === 3 && node.nodeValue?.trim()) {
                const r0 = document.createRange();
                r0.selectNodeContents(node);
                for (const rc of r0.getClientRects()) {
                  if (rc.width > 1 && rc.height > 1) {
                    rects.push({
                      t: node.nodeValue.trim(),
                      x: Math.max(0, Math.floor(rc.left)),
                      y: Math.max(0, Math.floor(rc.top)),
                      w: Math.ceil(rc.width),
                      h: Math.ceil(rc.height),
                    });
                  }
                }
              } else {
                for (const ch of node.childNodes) walk(ch);
              }
            };
            walk(el);
            return {
              pillLines: rg.getClientRects().length,
              pillH: pr.height,
              pillBottom: pr.bottom,
              elTop: er.top,
              elRight: er.right,
              erBox: { l: er.left, t: er.top, r: er.right, b: er.bottom },
              inRight: inR.right,
              bg: cs.backgroundColor,
              boxShadow: cs.boxShadow,
              borderTop: cs.borderTopWidth,
              color: cs.color,
              lines,
              rects,
            };
          }, sel);

          expect(
            m.pillLines,
            `${label} @${pos} ${theme}: company name on one line`,
          ).toBe(1);
          expect(
            m.pillH,
            `${label} @${pos} ${theme}: single-line header bar`,
          ).toBeLessThanOrEqual(36);
          expect(
            m.elTop,
            `${label} @${pos} ${theme}: text clears header bar`,
          ).toBeGreaterThanOrEqual(m.pillBottom);
          expect(
            m.elRight,
            `${label} @${pos} ${theme}: backing fits inside website frame`,
          ).toBeLessThanOrEqual(m.inRight + 0.5);
          expect(
            m.bg,
            `${label} @${pos} ${theme}: outer container has no slab background`,
          ).toBe("rgba(0, 0, 0, 0)");
          expect(
            m.boxShadow,
            `${label} @${pos} ${theme}: outer container has no slab shadow`,
          ).toBe("none");
          expect(m.borderTop, `${label} @${pos} ${theme}: no card border`).toBe(
            "0px",
          );
          expect(
            m.lines.length,
            `${label} @${pos} ${theme}: has per-line elements`,
          ).toBe(pos === 3.6 ? 2 : 3);
          for (const ln of m.lines) {
            expect(
              ln.borderTop,
              `${label} @${pos} ${theme} "${ln.text}": no line border`,
            ).toBe("0px");
            expect(
              ln.bg,
              `${label} @${pos} ${theme} "${ln.text}": backing follows site theme`,
            ).toContain(theme === "morning" ? "253, 244, 226" : "32, 38, 74");
            expect(
              ln.width - ln.textWidth,
              `${label} @${pos} ${theme} "${ln.text}": backing hugs line width`,
            ).toBeLessThanOrEqual(14);
            expect(
              ln.right,
              `${label} @${pos} ${theme} "${ln.text}": line fits inside frame`,
            ).toBeLessThanOrEqual(m.inRight + 0.5);
          }

          // Verify every rendered glyph stays inside its backing box and has >= 4.5:1 real-pixel contrast.
          const pngVis = await page.screenshot({ animations: "disabled" });
          await page.evaluate((s) => {
            const st = document.createElement("style");
            st.id = "__wt_test";
            st.textContent = `${s}, ${s} small, ${s} span { color: transparent !important; }`;
            document.head.appendChild(st);
          }, sel);
          const pngBg = await page.screenshot({ animations: "disabled" });
          const results = await page.evaluate(
            async ([b64Vis, b64Bg, colStr, lines, erBox]) => {
              document.getElementById("__wt_test")?.remove();
              const mc = colStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
              const fg = mc ? [+mc[1], +mc[2], +mc[3]] : [0, 0, 0];
              const lum = (r: number, g: number, b: number) => {
                const f = (v: number) => {
                  const n = v / 255;
                  return n <= 0.04045
                    ? n / 12.92
                    : ((n + 0.055) / 1.055) ** 2.4;
                };
                return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
              };
              const cr = (a: number, b: number) =>
                (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
              const fl = lum(fg[0], fg[1], fg[2]);
              const load = async (b64: string) => {
                const bmp = await createImageBitmap(
                  await (await fetch(`data:image/png;base64,${b64}`)).blob(),
                );
                const c = document.createElement("canvas");
                c.width = bmp.width;
                c.height = bmp.height;
                const g = c.getContext("2d");
                if (!g) throw new Error("no 2d context");
                g.drawImage(bmp, 0, 0);
                return {
                  w: bmp.width,
                  h: bmp.height,
                  d: g.getImageData(0, 0, bmp.width, bmp.height).data,
                };
              };
              const vis = await load(b64Vis);
              const bg = await load(b64Bg);
              const x0 = Math.max(0, Math.floor(erBox.l - 6));
              const x1 = Math.min(vis.w, Math.ceil(erBox.r + 6));
              const y0 = Math.max(0, Math.floor(erBox.t - 6));
              const y1 = Math.min(vis.h, Math.ceil(erBox.b + 6));
              let glyphOutside = 0;
              let minC = 99;
              let glyphCount = 0;
              for (let y = y0; y < y1; y++) {
                for (let x = x0; x < x1; x++) {
                  const o = (y * vis.w + x) * 4;
                  const diff =
                    Math.abs(vis.d[o] - bg.d[o]) +
                    Math.abs(vis.d[o + 1] - bg.d[o + 1]) +
                    Math.abs(vis.d[o + 2] - bg.d[o + 2]);
                  if (diff > 18) {
                    glyphCount++;
                    const inside = lines.some(
                      (ln) =>
                        x + 0.5 >= ln.left &&
                        x + 0.5 <= ln.right &&
                        y + 0.5 >= ln.top &&
                        y + 0.5 <= ln.bottom,
                    );
                    if (!inside) glyphOutside++;
                    const c0 = cr(fl, lum(bg.d[o], bg.d[o + 1], bg.d[o + 2]));
                    if (c0 < minC) minC = c0;
                  }
                }
              }
              return { glyphCount, glyphOutside, minC };
            },
            [
              pngVis.toString("base64"),
              pngBg.toString("base64"),
              m.color,
              m.lines,
              m.erBox,
            ] as const,
          );
          expect(
            results.glyphCount,
            `${label} @${pos} ${theme}: found rendered glyphs`,
          ).toBeGreaterThan(20);
          expect(
            results.glyphOutside,
            `${label} @${pos} ${theme}: every glyph pixel sits inside its line backing`,
          ).toBe(0);
          expect(
            results.minC,
            `${label} @${pos} ${theme}: glyph background contrast`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
      tracker.assertClean();
      await context.close();
    }
  });

  test("upright tablets keep cards >=20px from edges, fit phone rows/tabs/offline strip, and keep job dates inside box (#90)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [w, h] of [
      [761, 1024],
      [768, 1024],
      [820, 1180],
      [900, 1024],
    ] as const) {
      const { context, page, tracker } = await openAt(browser, w, h);
      const label = `${w}x${h}`;
      await goToPos(page, 4.4);
      const m = await page.evaluate(() => {
        const pw = document.querySelector<HTMLElement>("#pw");
        const scr = document.querySelector<HTMLElement>("#scr");
        const tb = document.querySelector<HTMLElement>(".tb");
        const ofl = document.querySelector<HTMLElement>(".ofl");
        if (!pw || !scr || !tb || !ofl) {
          throw new Error("missing phone elements");
        }
        const pwr = pw.getBoundingClientRect();
        const scrr = scr.getBoundingClientRect();
        const tbr = tb.getBoundingClientRect();
        const oflr = ofl.getBoundingClientRect();
        const cbs = [...document.querySelectorAll<HTMLElement>(".cb")]
          .filter((el) => getComputedStyle(el).visibility !== "hidden")
          .map((el) => {
            const r = el.getBoundingClientRect();
            return {
              edgeL: r.left,
              edgeR: innerWidth - r.right,
              overlapsPhone: r.right > pwr.left && r.left < pwr.right,
            };
          });
        const tasks = [
          ...document.querySelectorAll<HTMLElement>(".day li"),
        ].map((li) => ({
          visible: getComputedStyle(li).display !== "none",
          bottom: li.getBoundingClientRect().bottom,
          clipped: li.scrollWidth > li.clientWidth + 1,
        }));
        const tabs = [
          ...document.querySelectorAll<HTMLElement>(".tb button"),
        ].map((b) => ({
          text: b.textContent?.trim(),
          clipped: b.scrollWidth > b.clientWidth + 1,
          inside: b.getBoundingClientRect().right <= tbr.right + 0.5,
        }));
        return {
          pwW: pwr.width,
          narrow: pw.classList.contains("narrow"),
          cbs,
          tasks,
          tabs,
          oflText: ofl.textContent,
          oflClip: ofl.scrollWidth > ofl.clientWidth + 1,
          oflTop: oflr.top,
          oflBottom: oflr.bottom,
          tbTop: tbr.top,
          scrTop: scrr.top,
        };
      });
      expect(m.pwW, `${label}: narrower demo phone`).toBeLessThanOrEqual(280.5);
      expect(m.narrow, `${label}: phone not narrow mode`).toBe(false);
      expect(m.cbs.length, `${label}: visible feature cards`).toBe(2);
      for (const c of m.cbs) {
        expect(
          c.edgeL,
          `${label}: card left edge >= 20px`,
        ).toBeGreaterThanOrEqual(20);
        expect(
          c.edgeR,
          `${label}: card right edge >= 20px`,
        ).toBeGreaterThanOrEqual(20);
        expect(c.overlapsPhone, `${label}: card clear of phone`).toBe(false);
      }
      expect(
        m.tasks.filter((t) => t.visible).length,
        `${label}: all 4 tasks visible`,
      ).toBe(4);
      for (const t of m.tasks) {
        expect(
          t.bottom,
          `${label}: task above offline strip`,
        ).toBeLessThanOrEqual(m.oflTop + 0.5);
        expect(t.clipped, `${label}: task not clipped`).toBe(false);
      }
      expect(m.tabs.length, `${label}: 3 tabs`).toBe(3);
      for (const tb of m.tabs) {
        expect(tb.clipped, `${label}: tab "${tb.text}" not clipped`).toBe(
          false,
        );
        expect(tb.inside, `${label}: tab "${tb.text}" inside bar`).toBe(true);
      }
      expect(m.oflText, `${label}: offline strip text`).toBe("Works offline");
      expect(m.oflClip, `${label}: offline strip not clipped`).toBe(false);
      expect(
        Math.abs(m.tbTop - m.oflBottom),
        `${label}: offline strip sits on tab bar`,
      ).toBeLessThanOrEqual(1);

      const waiting = await page.evaluate(() => {
        const b = document.querySelector<HTMLButtonElement>(".day li button");
        const ofl = document.querySelector<HTMLElement>(".ofl");
        b?.click();
        const ww = window as unknown as { HZ: { draw: (t: number) => void } };
        ww.HZ.draw(9000);
        return {
          text: ofl?.textContent,
          clipped: ofl ? ofl.scrollWidth > ofl.clientWidth + 1 : true,
        };
      });
      expect(waiting.text, `${label}: waiting text`).toBe("Offline, 1 waiting");
      expect(waiting.clipped, `${label}: waiting strip not clipped`).toBe(
        false,
      );

      tracker.assertClean();
      await context.close();
    }

    // Job dates stay inside .job from 761 to 1250 px wide (and 844x390 landscape).
    for (const [w, h, mobile] of [
      [761, 1024, false],
      [768, 1024, false],
      [820, 1180, false],
      [844, 390, true],
      [900, 1024, false],
      [950, 1024, false],
      [961, 1024, false],
      [990, 1024, false],
      [991, 1024, false],
      [1024, 768, false],
      [1250, 800, false],
    ] as const) {
      const { context, page, tracker } = await openAt(browser, w, h, mobile);
      await goToPos(page, 7.9);
      const ovs = await page.evaluate(() => {
        const out: Array<{ text: string; ov: number }> = [];
        for (const job of document.querySelectorAll<HTMLElement>(".job")) {
          if (getComputedStyle(job).visibility !== "visible") continue;
          const jr = job.getBoundingClientRect();
          for (const tm of job.querySelectorAll<HTMLElement>("time")) {
            const rg = document.createRange();
            rg.selectNodeContents(tm);
            for (const rc of rg.getClientRects()) {
              out.push({ text: tm.textContent ?? "", ov: rc.right - jr.right });
            }
          }
        }
        return out;
      });
      expect(ovs.length, `${w}x${h}: found job dates`).toBeGreaterThanOrEqual(
        3,
      );
      for (const o of ovs) {
        expect(
          o.ov,
          `${w}x${h}: "${o.text}" inside .job box`,
        ).toBeLessThanOrEqual(0.5);
      }
      tracker.assertClean();
      await context.close();
    }
  });

  test("no slit above demo phone screen on sideways phones for WebGL and CPU fallback (#139)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const hash of ["", "#plain"]) {
      for (const [w, h] of [
        [667, 375],
        [844, 390],
      ] as const) {
        const { context, page, tracker } = await openAt(
          browser,
          w,
          h,
          true,
          hash,
        );
        for (const pos of [4.6, 4.72, 4.75, 4.8, 4.85, 4.9]) {
          await goToPos(page, pos);
          const info = await page.evaluate(() => {
            const ww = window as unknown as {
              HZ: {
                Z: number;
                s: { win: number[] | null };
                WD: { P: { c: { top: number[] } } };
              };
            };
            const st = document.querySelector<HTMLCanvasElement>("#skytop");
            const bd = document.querySelector<HTMLElement>("#bd");
            const scr = document.querySelector<HTMLElement>("#scr");
            if (!st || !bd || !scr) {
              throw new Error("missing skytop/phone elements");
            }
            const br = bd.getBoundingClientRect();
            const sr = scr.getBoundingClientRect();
            const bdTop = parseFloat(getComputedStyle(bd).borderTopWidth);
            const win = ww.HZ.s.win;
            const g = st.getContext("2d");
            const Z = ww.HZ.Z;
            const midX = Math.floor((sr.left + sr.right) / 2 / Z);
            const innerTopY = Math.floor((br.top + bdTop) / Z);
            const stTopAlpha =
              win && g ? g.getImageData(midX, innerTopY, 1, 1).data[3] : 0;
            // Compare corner pixel strictly outside the rounded bezel against
            // same Bayer-phase pixel left of the phone (cornerX - 8, cornerY).
            const cornerX = Math.floor(br.left / Z);
            const cornerY = Math.floor((br.top + bdTop) / Z);
            const cornerAlpha =
              win && g && cornerY < st.height
                ? g.getImageData(cornerX, cornerY, 1, 1).data[3]
                : 255;
            const refAlpha =
              win && g && cornerY < st.height && cornerX >= 8
                ? g.getImageData(cornerX - 8, cornerY, 1, 1).data[3]
                : 255;
            return {
              hasWin: Boolean(win),
              topRgb: ww.HZ.WD.P.c.top,
              stTopAlpha,
              cornerAlpha,
              refAlpha,
              sampleX0: Math.round(sr.left + sr.width * 0.35),
              sampleX1: Math.round(sr.left + sr.width * 0.65),
              sampleY: Math.ceil(br.top + bdTop),
            };
          });
          if (!info.hasWin) continue;
          const label = `${hash || "webgl"} ${w}x${h} @${pos}`;
          expect(
            info.stTopAlpha,
            `${label}: #skytop empty at inner top edge`,
          ).toBe(0);
          expect(
            info.cornerAlpha,
            `${label}: #skytop corner matches sky outside rounded bezel`,
          ).toBe(info.refAlpha);

          // Sample actual rendered row right below the inner top bezel edge.
          const png = await page.screenshot({ animations: "disabled" });
          const slitCount = await page.evaluate(
            async ([b64, x0, x1, sy, topRgb]) => {
              const bmp = await createImageBitmap(
                await (await fetch(`data:image/png;base64,${b64}`)).blob(),
              );
              const c = document.createElement("canvas");
              c.width = bmp.width;
              c.height = bmp.height;
              const g = c.getContext("2d");
              if (!g) throw new Error("no 2d context");
              g.drawImage(bmp, 0, 0);
              const d = g.getImageData(x0, sy, x1 - x0, 2).data;
              let bad = 0;
              for (let i = 0; i < d.length; i += 4) {
                const dist =
                  Math.abs(d[i] - topRgb[0]) +
                  Math.abs(d[i + 1] - topRgb[1]) +
                  Math.abs(d[i + 2] - topRgb[2]);
                if (dist < 18) bad++;
              }
              return bad;
            },
            [
              png.toString("base64"),
              info.sampleX0,
              info.sampleX1,
              info.sampleY,
              info.topRgb,
            ] as const,
          );
          expect(
            slitCount,
            `${label}: no dusk slit pixels at top of phone screen`,
          ).toBe(0);
        }
        tracker.assertClean();
        await context.close();
      }
    }
  });
});
