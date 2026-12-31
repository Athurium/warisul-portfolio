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
    const portrait = [
      [320, 568],
      [360, 800],
      [390, 844],
      [412, 783],
      [430, 932],
      [759, 800],
    ];
    for (const [width, height] of portrait) {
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
        const cue = document.querySelector("#cue")?.getBoundingClientRect();
        return {
          words,
          lines,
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
      if (width === 320) {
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
});
