import { expect, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

test.describe("phone confidentiality strip transition (#69)", () => {
  for (const [width, height] of [
    [390, 844],
    [412, 783],
    [412, 839],
  ] as const) {
    test(`strips stay inside card and clear of readable text at ${width}x${height}`, async ({
      browser,
    }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
      const ctx = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);

      // Measure the settled text and .rd rectangles once at 8.45.
      await goToPos(page, 8.45);
      await page.waitForTimeout(100);
      const layout = await page.evaluate(() => {
        const ndx = document.getElementById("ndx");
        if (!ndx) throw new Error("missing #ndx");
        const nr = ndx.getBoundingClientRect();
        const rds = [...document.querySelectorAll<HTMLElement>(".rd")].map(
          (el) => {
            const r = el.getBoundingClientRect();
            return { l: r.left, t: r.top, r: r.right, b: r.bottom };
          },
        );
        const textRects: { l: number; t: number; r: number; b: number }[] = [];
        const walk = document.createTreeWalker(ndx, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (!n.nodeValue?.trim()) continue;
          if (n.parentElement?.closest(".rd")) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          for (const r of range.getClientRects()) {
            if (r.width > 1 && r.height > 1) {
              textRects.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
            }
          }
        }
        return {
          nr: { l: nr.left, t: nr.top, r: nr.right, b: nr.bottom },
          rds,
          textRects,
        };
      });

      expect(layout.rds).toHaveLength(5);
      expect(layout.textRects.length).toBeGreaterThan(5);

      for (let step = 0; step <= 25; step++) {
        const pos = +(8 + step * 0.01).toFixed(2);
        await page.evaluate((p) => {
          const w = window as unknown as {
            HZ: { y: (p: number) => number; draw: (t: number) => void };
          };
          window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
          w.HZ.draw(9000);
        }, pos);

        const opacity = await page.evaluate(() => {
          const ndx = document.getElementById("ndx");
          if (!ndx) throw new Error("missing #ndx");
          const cs = getComputedStyle(ndx);
          return cs.visibility === "hidden" ? 0 : parseFloat(cs.opacity);
        });

        const png = await page.screenshot();
        const check = await page.evaluate(
          async ([b64, W, H, lay, op]) => {
            const bmp = await createImageBitmap(
              await (await fetch(`data:image/png;base64,${b64}`)).blob(),
            );
            const c = document.createElement("canvas");
            c.width = W;
            c.height = H;
            const g = c.getContext("2d");
            if (!g) throw new Error("2d context unavailable");
            g.drawImage(bmp, 0, 0, W, H);
            const d = g.getImageData(0, 0, W, H).data;
            // Pure black strip pixels (material 0x66, tone -2) are darker than the night sky.
            const isStrip = (x: number, y: number) => {
              const o = (y * W + x) * 4;
              return d[o] <= 7 && d[o + 1] <= 8 && d[o + 2] <= 18;
            };
            const y0 = Math.max(0, Math.floor(lay.nr.t));
            const y1 = Math.min(H - 1, Math.ceil(lay.nr.b));
            let outsidePaper = 0;
            let onEdge = 0;
            for (let y = y0; y <= y1; y++) {
              for (let x = 0; x < W; x++) {
                if (!isStrip(x, y)) continue;
                if (x < Math.floor(lay.nr.l) || x > Math.ceil(lay.nr.r)) {
                  outsidePaper++;
                }
                if (x <= 2 || x >= W - 3) {
                  onEdge++;
                }
              }
            }
            let textHits = 0;
            if (op > 0.01) {
              for (const tr of lay.textRects) {
                const tx0 = Math.max(0, Math.floor(tr.l));
                const tx1 = Math.min(W - 1, Math.ceil(tr.r));
                const ty0 = Math.max(0, Math.floor(tr.t));
                const ty1 = Math.min(H - 1, Math.ceil(tr.b));
                for (let y = ty0; y <= ty1; y++) {
                  for (let x = tx0; x <= tx1; x++) {
                    // Only count pixels strictly outside every .rd gap (+3px tolerance).
                    const inGap = lay.rds.some(
                      (r) =>
                        x >= r.l - 3 &&
                        x <= r.r + 3 &&
                        y >= r.t - 3 &&
                        y <= r.b + 3,
                    );
                    if (inGap) continue;
                    // Ignore anti-aliased glyph strokes; strips form solid blocks >= 3x3.
                    if (
                      x > 0 &&
                      x < W - 1 &&
                      y > 0 &&
                      y < H - 1 &&
                      isStrip(x, y) &&
                      isStrip(x - 1, y) &&
                      isStrip(x + 1, y) &&
                      isStrip(x, y - 1) &&
                      isStrip(x, y + 1)
                    ) {
                      textHits++;
                    }
                  }
                }
              }
            }
            return { outsidePaper, onEdge, textHits };
          },
          [png.toString("base64"), width, height, layout, opacity] as const,
        );

        expect(
          check.onEdge,
          `${width}x${height} pos=${pos}: no strip touches screen edge`,
        ).toBe(0);
        if (pos >= 8.03) {
          expect(
            check.outsidePaper,
            `${width}x${height} pos=${pos}: strips stay inside card`,
          ).toBe(0);
        }
        expect(
          check.textHits,
          `${width}x${height} pos=${pos} (op=${opacity}): no strip covers readable text`,
        ).toBe(0);
        if (pos >= 8.2) {
          expect(
            opacity,
            `${width}x${height} pos=${pos}: card text is fully readable`,
          ).toBe(1);
        }
      }

      // Tapping the first strip still lifts it.
      await goToPos(page, 8.45);
      const firstStrip = page.locator(".rd").first();
      await firstStrip.click();
      await expect(firstStrip).toHaveClass(/\bup\b/);

      tracker.assertClean();
      await ctx.close();
    });
  }

  test("CPU fallback (#plain) keeps strips inside card and clears text", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const width = 412;
    const height = 783;
    const ctx = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/#plain");
    await waitForReady(page, tracker);
    const isCpu = await page.evaluate(
      () => (window as unknown as { HZ: { cpu: boolean } }).HZ.cpu,
    );
    expect(isCpu).toBe(true);

    const paperLeftRight = await page.evaluate(() => {
      const ndx = document.getElementById("ndx");
      if (!ndx) throw new Error("missing #ndx");
      const r = ndx.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom };
    });

    for (const pos of [8.05, 8.1, 8.15, 8.2]) {
      await page.evaluate((p) => {
        const w = window as unknown as {
          HZ: { y: (p: number) => number; draw: (t: number) => void };
        };
        window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
        w.HZ.draw(9000);
      }, pos);

      const opacity = await page.evaluate(() => {
        const ndx = document.getElementById("ndx");
        if (!ndx) throw new Error("missing #ndx");
        const cs = getComputedStyle(ndx);
        return cs.visibility === "hidden" ? 0 : parseFloat(cs.opacity);
      });
      if (pos < 8.16) {
        expect(opacity, `CPU pos=${pos}: text hidden until strips land`).toBe(
          0,
        );
      } else {
        expect(opacity, `CPU pos=${pos}: text visible after landing`).toBe(1);
      }

      const png = await page.screenshot();
      const outside = await page.evaluate(
        async ([b64, W, H, nr]) => {
          const bmp = await createImageBitmap(
            await (await fetch(`data:image/png;base64,${b64}`)).blob(),
          );
          const c = document.createElement("canvas");
          c.width = W;
          c.height = H;
          const g = c.getContext("2d");
          if (!g) throw new Error("2d context unavailable");
          g.drawImage(bmp, 0, 0, W, H);
          const d = g.getImageData(0, 0, W, H).data;
          let bad = 0;
          for (
            let y = Math.max(0, Math.floor(nr.t));
            y <= Math.min(H - 1, Math.ceil(nr.b));
            y++
          ) {
            for (let x = 0; x < W; x++) {
              if (x >= Math.floor(nr.l) && x <= Math.ceil(nr.r)) continue;
              const o = (y * W + x) * 4;
              if (d[o] <= 7 && d[o + 1] <= 8 && d[o + 2] <= 18) bad++;
            }
          }
          return bad;
        },
        [png.toString("base64"), width, height, paperLeftRight] as const,
      );
      expect(outside, `CPU pos=${pos}: strips stay inside card`).toBe(0);
    }

    tracker.assertClean();
    await ctx.close();
  });

  test("desktop confidentiality timing stays unchanged", async ({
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

    await goToPos(page, 8.055);
    const op = await page.evaluate(() => {
      const ndx = document.getElementById("ndx");
      if (!ndx) throw new Error("missing #ndx");
      return parseFloat(getComputedStyle(ndx).opacity);
    });
    expect(op, "desktop still fades card in from 8.03..8.08").toBeGreaterThan(
      0.3,
    );

    tracker.assertClean();
    await ctx.close();
  });
});
