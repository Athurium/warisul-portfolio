import { expect, test } from "@playwright/test";
import { trackErrors, waitForReady } from "./helpers";

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function overlaps(a: Rect, b: Rect): boolean {
  return (
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
  );
}

test.describe("opening and AI sun fixes", () => {
  test("opening name rows and job line are centred on phones (#72)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const portrait: Array<[number, number, boolean?]> = [
      [320, 568],
      [360, 800],
      [390, 844],
      [412, 783],
      [412, 783, true],
      [430, 932],
      [759, 800],
    ];
    for (const [width, height, big] of portrait) {
      const label = `${width}x${height}${big ? " font+15%" : ""}`;
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      if (big) {
        await page.evaluate(() => {
          const el = document.body;
          el.style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * 1.15}px`;
        });
      }
      await page.waitForTimeout(100);

      const info = await page.evaluate(() => {
        const toRect = (r: DOMRect): Rect => ({
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
        });
        const words = [...document.querySelectorAll("#hello .nm .w")].map((w) =>
          toRect(w.getBoundingClientRect()),
        );
        const pos = document.querySelector<HTMLElement>("#hello .pos");
        const span = pos?.querySelector("span");
        const lines = span
          ? [...span.getClientRects()]
              .filter((r) => r.width > 1 && r.height > 1)
              .map(toRect)
          : [];
        const lineTexts: string[] = [];
        if (span) {
          const groups = new Map<number, string>();
          const walker = document.createTreeWalker(span, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const text = node.textContent ?? "";
            for (let i = 0; i < text.length; i++) {
              const range = document.createRange();
              range.setStart(node, i);
              range.setEnd(node, i + 1);
              for (const r of range.getClientRects()) {
                if (r.width <= 1 && text[i] !== " ") continue;
                const key = Math.round(r.top);
                groups.set(key, (groups.get(key) ?? "") + text[i]);
              }
            }
          }
          for (const [, text] of [...groups.entries()].sort(
            (a, b) => a[0] - b[0],
          )) {
            lineTexts.push(text.replace(/\u00a0/g, " ").trim());
          }
        }
        const cue = document.querySelector("#cue")?.getBoundingClientRect();
        return {
          words,
          lines,
          lineTexts,
          cueTop: cue?.top ?? 0,
          lineBottom: lines.length
            ? Math.max(...lines.map((r) => r.bottom))
            : 0,
        };
      });

      const row = (words: Rect[], a: number, b: number) => {
        const left = Math.min(words[a].left, words[b].left);
        const right = Math.max(words[a].right, words[b].right);
        return { left, right, leftGap: left, rightGap: width - right };
      };
      for (const [name, r] of [
        ["row 1", row(info.words, 0, 1)],
        ["row 2", row(info.words, 2, 3)],
      ] as const) {
        expect(
          Math.abs(r.leftGap - r.rightGap),
          `${label}: ${name} centred within 2 px`,
        ).toBeLessThanOrEqual(2);
      }
      expect(info.lines.length, `${label}: job line present`).toBeGreaterThan(
        0,
      );
      for (const [i, line] of info.lines.entries()) {
        expect(
          Math.abs(line.left - (width - line.right)),
          `${label}: job line ${i + 1} centred within 2 px`,
        ).toBeLessThanOrEqual(2);
      }
      if (width <= 430) {
        expect(
          info.lines.length,
          `${label}: job line stays at most three lines`,
        ).toBeLessThanOrEqual(3);
        expect(info.lineTexts.length, `${label}: matching line texts`).toBe(
          info.lines.length,
        );
        const maxDiff = info.lines.length === 2 ? 75 : 65;
        const widths = info.lines.map((r) => r.right - r.left);
        expect(
          Math.max(...widths) - Math.min(...widths),
          `${label}: job lines balanced (${info.lineTexts.join(" / ")})`,
        ).toBeLessThanOrEqual(maxDiff);
        for (const text of info.lineTexts) {
          expect(
            text.endsWith(" a"),
            `${label}: no lone "a" at line end (${text})`,
          ).toBe(false);
        }
        expect(
          info.lineTexts.some((text) => text.includes("a software")),
          `${label}: "a software" stays together (${info.lineTexts.join(" / ")})`,
        ).toBe(true);
        expect(
          info.cueTop - info.lineBottom,
          `${label}: gap between job line and buttons`,
        ).toBeGreaterThan(4);
      }

      tracker.assertClean();
      await context.close();
    }

    for (const [width, height] of [
      [667, 375],
      [720, 450],
    ]) {
      const label = `${width}x${height}`;
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: width <= 760,
        isMobile: width <= 760,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      await page.waitForTimeout(100);
      const info = await page.evaluate(() => {
        const toRect = (r: DOMRect): Rect => ({
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
        });
        const words = [...document.querySelectorAll("#hello .nm .w")].map((w) =>
          toRect(w.getBoundingClientRect()),
        );
        const hint = document.querySelector("#hint")?.getBoundingClientRect();
        const dial = document.querySelector("#dial")?.getBoundingClientRect();
        return {
          words,
          hint: hint ? toRect(hint) : null,
          dial: dial ? toRect(dial) : null,
        };
      });
      for (const [i, w] of info.words.entries()) {
        expect(w.left, `${label}: word ${i} left`).toBeGreaterThanOrEqual(0);
        expect(w.right, `${label}: word ${i} right`).toBeLessThanOrEqual(width);
        expect(w.top, `${label}: word ${i} top`).toBeGreaterThanOrEqual(0);
        expect(w.bottom, `${label}: word ${i} bottom`).toBeLessThanOrEqual(
          height,
        );
        if (info.hint) {
          expect(
            overlaps(w, info.hint),
            `${label}: word ${i} clears hint`,
          ).toBe(false);
        }
        if (info.dial) {
          expect(
            overlaps(w, info.dial),
            `${label}: word ${i} clears dial`,
          ).toBe(false);
        }
      }
      tracker.assertClean();
      await context.close();
    }
  });

  test("hills messages use the approved wording and fit on one line at 320 px (#100)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const context = await browser.newContext({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(100);

    const hintInfo = () =>
      page.evaluate(() => {
        const hint = document.querySelector<HTMLElement>("#hint");
        if (!hint) return null;
        const range = document.createRange();
        range.selectNodeContents(hint);
        const rects = [...range.getClientRects()].filter(
          (r) => r.width > 1 && r.height > 1,
        );
        const rect = hint.getBoundingClientRect();
        return {
          text: hint.textContent,
          lines: new Set(rects.map((r) => Math.round(r.top))).size,
          rectCount: rects.length,
          left: rect.left,
          right: rect.right,
        };
      });

    await expect(page.locator("#hint")).toHaveText(
      "Drag the hills to shape them.",
    );
    const before = await hintInfo();
    expect(before?.lines, "before drag: one line at 320 px").toBe(1);
    expect(before?.rectCount, "before drag: one rect").toBe(1);
    expect(before?.left, "before drag: left edge").toBeGreaterThanOrEqual(0);
    expect(before?.right, "before drag: right edge").toBeLessThanOrEqual(320);

    await page.mouse.move(80, 312);
    await page.mouse.down();
    await page.mouse.move(224, 199, { steps: 3 });
    await page.mouse.up();

    await expect(page.locator("#hint")).toHaveText(
      "You shaped the hills. They'll be back.",
    );
    const after = await hintInfo();
    expect(after?.lines, "after drag: one line at 320 px").toBe(1);
    expect(after?.rectCount, "after drag: one rect").toBe(1);
    expect(after?.left, "after drag: left edge").toBeGreaterThanOrEqual(0);
    expect(after?.right, "after drag: right edge").toBeLessThanOrEqual(320);

    tracker.assertClean();
    await context.close();
  });

  test("AI answers do not cover the sun on phones (#76)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const sizes = [
      [320, 568],
      [360, 800],
      [390, 844],
      [412, 783],
      [430, 932],
    ];
    const clear = (
      sun: { x: number; y: number; r: number },
      rect: Rect,
    ): boolean => {
      const x = Math.max(rect.left, Math.min(sun.x, rect.right));
      const y = Math.max(rect.top, Math.min(sun.y, rect.bottom));
      return Math.hypot(sun.x - x, sun.y - y) > sun.r + 1;
    };
    for (const [width, height] of sizes) {
      const label = `${width}x${height}`;
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      await page.waitForTimeout(100);

      for (let card = 0; card < 5; card++) {
        const p = 2 + 0.815 + ((card + 0.6) / 5) * 0.157;
        const data = await page.evaluate((p) => {
          const hz = (
            window as unknown as {
              HZ: {
                y: (p: number) => number;
                draw: (t: number) => void;
                Z: number;
                G: {
                  W: number;
                  H0: number;
                  H: number;
                  skyx: number;
                  skyy: number;
                };
              };
            }
          ).HZ;
          window.scrollTo({ top: hz.y(p), behavior: "instant" });
          hz.draw(9000);
          const shown = (el: Element): boolean => {
            let opacity = 1;
            for (let n: Element | null = el; n; n = n.parentElement) {
              const cs = getComputedStyle(n);
              if (cs.display === "none" || cs.visibility === "hidden") {
                return false;
              }
              opacity *= Number(cs.opacity);
            }
            return opacity > 0.05;
          };
          const toRect = (r: DOMRect): Rect => ({
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
          });
          const texts: Array<{ tag: string; text: string; rect: Rect }> = [];
          for (const el of document.querySelectorAll(
            "#ai .ti, #ans li > b, #ans li > p",
          )) {
            if (!shown(el)) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 1 || r.height < 1) continue;
            texts.push({
              tag: el.tagName,
              text: (el.textContent ?? "").slice(0, 24),
              rect: toRect(r),
            });
          }
          const header: Rect[] = [];
          for (const el of document.querySelectorAll(
            "header .brand, header #dial, header .go",
          )) {
            if (!shown(el)) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 1 || r.height < 1) continue;
            header.push(toRect(r));
          }
          const G = hz.G;
          const S1 = Math.min(G.H0 || G.H, G.W * 1.5);
          return {
            sun: {
              x: G.skyx * G.W * hz.Z,
              y: G.skyy * (G.H0 || G.H) * hz.Z,
              r: S1 * 0.052 * hz.Z,
            },
            texts,
            header,
          };
        }, p);
        expect(
          data.texts.map((x) => x.tag),
          `${label} card ${card}: heading and description visible`,
        ).toEqual(expect.arrayContaining(["B", "P"]));
        for (const t of data.texts) {
          expect(
            clear(data.sun, t.rect),
            `${label} card ${card}: sun ${JSON.stringify(data.sun)} clears ${t.tag} "${t.text}" ${JSON.stringify(t.rect)}`,
          ).toBe(true);
        }
        for (const h of data.header) {
          expect(
            clear(data.sun, h),
            `${label} card ${card}: sun clears header ${JSON.stringify(h)}`,
          ).toBe(true);
        }
      }
      tracker.assertClean();
      await context.close();
    }
  });

  test("phone AI sun moves smoothly with the scene and time (#76)", async ({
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
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(100);

    const result = await page.evaluate(() => {
      const hz = (
        window as unknown as {
          HZ: {
            s: Record<string, unknown>;
            Z: number;
            WD: { draw: (s: Record<string, unknown>) => void };
            G: {
              W: number;
              H0: number;
              H: number;
              skyx: number;
              skyy: number;
            };
          };
        }
      ).HZ;
      const sample = (p: number) => {
        hz.WD.draw({ ...hz.s, pos: p, t: 9000 });
        const G = hz.G;
        return [G.skyx * G.W * hz.Z, G.skyy * (G.H0 || G.H) * hz.Z] as const;
      };
      // Entering the answers, the scene edge, an answer change, leaving.
      const pairs: Array<[number, number]> = [
        [2.72, 2.7205],
        [2.7275, 2.7285],
        [2.7995, 2.8005],
        [2.844, 2.848],
        [2.846, 2.847],
        [2.9845, 2.9855],
        [2.9995, 3.0005],
        [3.0795, 3.0805],
      ];
      const steps = pairs.map(([a, b]) => {
        const x = sample(a);
        const y = sample(b);
        return { a, b, dx: y[0] - x[0], dy: y[1] - x[1] };
      });
      const start = sample(2.84);
      const end = sample(2.98);
      return {
        steps,
        moved: Math.hypot(end[0] - start[0], end[1] - start[1]),
      };
    });
    for (const s of result.steps) {
      const step = Math.hypot(s.dx, s.dy);
      expect(
        step,
        `no sun jump from p ${s.a} to ${s.b} (${step.toFixed(1)} px)`,
      ).toBeLessThan(6);
    }
    expect(result.moved, "sun moves with the time of day").toBeGreaterThan(5);

    tracker.assertClean();
    await context.close();
  });

  test("W.dry restores the camera and shared drawing state (#101)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const hash of ["", "#plain"]) {
      const mode = hash || "webgl";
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
      await page.evaluate(() => document.fonts?.ready);
      const state = await page.evaluate(() => {
        const hz = (
          window as unknown as {
            HZ: {
              s: Record<string, unknown>;
              draw: (t: number) => void;
              Z: number;
              G: {
                e: number[];
                cx: number;
                cy: number;
                f: number;
                skyx: number;
                skyy: number;
              };
              WD: {
                dry: (
                  s: Record<string, unknown>,
                  pos: number,
                  many: number,
                ) => void;
                tags: Record<string, number[] | null>;
              };
            };
          }
        ).HZ;
        hz.draw(9000);
        const snap = () => ({
          e: [...hz.G.e],
          cx: hz.G.cx,
          cy: hz.G.cy,
          f: hz.G.f,
          skyx: hz.G.skyx,
          skyy: hz.G.skyy,
          tags: Object.fromEntries(
            Object.entries(hz.WD.tags).map(([k, v]) => [k, v ? [...v] : null]),
          ),
        });
        const before = snap();
        hz.WD.dry(hz.s, 2.9, 0);
        const after = snap();
        return { before, after };
      });
      expect(state.after, `${mode}: W.dry leaves state unchanged`).toEqual(
        state.before,
      );
      tracker.assertClean();
      await context.close();
    }
  });

  test("morning sun never drops suddenly from opening to noon (#137)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, height] of [
      [412, 783],
      [360, 640],
      [667, 375],
      [1366, 768],
      [1920, 1080],
    ]) {
      const label = `${width}x${height}`;
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: width <= 760,
        isMobile: width <= 760,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      const res = await page.evaluate(() => {
        const hz = (
          window as unknown as {
            HZ: {
              s: Record<string, unknown>;
              WD: { draw: (s: Record<string, unknown>) => void };
              G: {
                skyy: number;
                skyx: number;
                cy: number;
                H0: number;
                print: () => void;
              };
            };
          }
        ).HZ;
        const pr = hz.G.print;
        hz.G.print = () => {};
        const sample = (p: number) => {
          hz.WD.draw({ ...hz.s, pos: p, t: 9000 });
          return {
            sy: hz.G.skyy,
            sx: hz.G.skyx,
            cy: hz.G.cy / hz.G.H0,
          };
        };
        let maxDropOpen = -Infinity;
        let maxDropOpenAt = 0;
        let maxDropNoon = -Infinity;
        let maxDropNoonAt = 0;
        try {
          let prev = sample(0);
          for (let i = 1; i <= 540; i++) {
            const p = i * 0.005;
            const cur = sample(p);
            const dy = cur.sy - prev.sy;
            if (p <= 1.24 + 1e-9 && dy > maxDropOpen) {
              maxDropOpen = dy;
              maxDropOpenAt = p;
            }
            if (dy > maxDropNoon) {
              maxDropNoon = dy;
              maxDropNoonAt = p;
            }
            prev = cur;
          }
        } finally {
          hz.G.print = pr;
        }
        return {
          maxDropOpen,
          maxDropOpenAt,
          maxDropNoon,
          maxDropNoonAt,
        };
      });
      expect(
        res.maxDropOpen,
        `${label}: sun never drops from 0 to 1.24 (worst ${(res.maxDropOpen * 100).toFixed(4)}% at p=${res.maxDropOpenAt.toFixed(3)})`,
      ).toBeLessThanOrEqual(0);
      expect(
        res.maxDropNoon,
        `${label}: no sudden sun drop from 0 to 2.7 (worst ${(res.maxDropNoon * 100).toFixed(4)}% at p=${res.maxDropNoonAt.toFixed(3)})`,
      ).toBeLessThan(0.015);
      tracker.assertClean();
      await context.close();
    }
  });

  test("keeps Pvt. Ltd. together on one line at 320x568 with plain ASCII text", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewport");
    const context = await browser.newContext({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await page.evaluate(() => document.fonts?.ready);

    const checkLine = async (selector: string) =>
      page.evaluate((sel) => {
        const root = document.querySelector(sel);
        if (!root) throw new Error(`missing ${sel}`);
        const text = root.textContent ?? "";
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let pvtTop = -1;
        let ltdTop = -1;
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const val = node.textContent ?? "";
          const idx = val.indexOf("Pvt. Ltd.");
          if (idx < 0) continue;
          const r1 = document.createRange();
          r1.setStart(node, idx);
          r1.setEnd(node, idx + 4);
          pvtTop = Math.round(r1.getBoundingClientRect().top);
          const r2 = document.createRange();
          r2.setStart(node, idx + 5);
          r2.setEnd(node, idx + 9);
          ltdTop = Math.round(r2.getBoundingClientRect().top);
          break;
        }
        return { text, pvtTop, ltdTop };
      }, selector);

    const opening = await checkLine("#hello .pos");
    expect(opening.text).toContain("Orpheus Pvt. Ltd.");
    expect(opening.pvtTop).toBeGreaterThanOrEqual(0);
    expect(opening.pvtTop).toBe(opening.ltdTop);

    await page.locator("#all").click();
    await page.locator("#map [data-short]").click();
    await expect(page.locator("#brief")).toHaveAttribute("open", "");
    const brief = await checkLine("#brief");
    expect(brief.text).toContain("Orpheus Pvt. Ltd.");
    expect(brief.pvtTop).toBeGreaterThanOrEqual(0);
    expect(brief.pvtTop).toBe(brief.ltdTop);

    tracker.assertClean();
    await context.close();
  });
});
