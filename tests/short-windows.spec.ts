import { type Browser, expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  right: number;
  bottom: number;
}

async function openAt(
  browser: Browser,
  width: number,
  height: number,
): Promise<{
  context: Awaited<ReturnType<Browser["newContext"]>>;
  page: Page;
  tracker: ReturnType<typeof trackErrors>;
}> {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const tracker = trackErrors(page);
  await page.goto("/");
  await waitForReady(page, tracker);
  return { context, page, tracker };
}

async function rect(page: Page, selector: string): Promise<Rect> {
  return page.evaluate((sel) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) throw new Error(`missing ${sel}`);
    const r = el.getBoundingClientRect();
    return {
      x: r.x,
      y: r.y,
      w: r.width,
      h: r.height,
      right: r.right,
      bottom: r.bottom,
    };
  }, selector);
}

test.describe("short windows", () => {
  test("client work: clock gap, share link, and strips align", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const sizes = [
      [1024, 600],
      [1280, 720],
      [1366, 768],
      [1366, 501],
    ];
    for (const [width, height] of sizes) {
      const { context, page, tracker } = await openAt(browser, width, height);
      const label = `${width}x${height}`;
      await goToPos(page, 8.45);
      await page.waitForTimeout(120);
      const dial = await rect(page, "#dial");
      const card = await rect(page, "#ndx");
      expect(
        card.y - dial.bottom,
        `${label}: gap between clock and confidentiality card`,
      ).toBeGreaterThanOrEqual(7.5);
      expect(card.bottom, `${label}: card fits the window`).toBeLessThanOrEqual(
        height,
      );

      if (width === 1366 && height === 501) {
        // The black strips are drawn in the picture from the card's measured
        // boxes, so they must still sit exactly on the gaps after the card moves.
        const strips = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>(".rd")].map((el) => {
            const r = el.getBoundingClientRect();
            return {
              t: (el.textContent ?? "").trim(),
              x: r.x,
              y: r.y,
              w: r.width,
              h: r.height,
              right: r.right,
              bottom: r.bottom,
            };
          }),
        );
        expect(strips, `${label}: redacted strips`).toHaveLength(5);
        const png = await page.screenshot();
        const runs = await page.evaluate(
          async ([b64, boxes]) => {
            const res = await fetch(`data:image/png;base64,${b64}`);
            const bmp = await createImageBitmap(await res.blob());
            const c = document.createElement("canvas");
            c.width = bmp.width;
            c.height = bmp.height;
            const g = c.getContext("2d");
            if (!g) throw new Error("2d context unavailable");
            g.drawImage(bmp, 0, 0);
            const dark = (x: number, y: number) => {
              const px = g.getImageData(x, y, 1, 1).data;
              return 0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2] < 100;
            };
            return boxes.map((b) => {
              const cy = Math.min(c.height - 1, Math.round(b.y + b.h * 0.48));
              const cx = Math.max(
                0,
                Math.min(c.width - 1, Math.round(b.x + b.w / 2)),
              );
              let l = cx;
              while (l > 0 && dark(l - 1, cy)) l--;
              let r = cx;
              while (r < c.width - 1 && dark(r + 1, cy)) r++;
              return {
                t: b.t,
                left: l,
                right: r + 1,
                centerDark: dark(cx, cy),
              };
            });
          },
          [png.toString("base64"), strips] as const,
        );
        for (let i = 0; i < strips.length; i++) {
          const b = strips[i];
          const run = runs[i];
          expect(run.centerDark, `${label}: "${b.t}" strip is dark`).toBe(true);
          expect(
            Math.abs(run.left - (b.x - 1)),
            `${label}: "${b.t}" strip starts on its gap`,
          ).toBeLessThanOrEqual(3);
          expect(
            Math.abs(run.right - (b.right + 1)),
            `${label}: "${b.t}" strip ends on its gap`,
          ).toBeLessThanOrEqual(3);
        }
      }

      tracker.assertClean();
      await context.close();
    }

    for (const [width, height] of [
      [1366, 499],
      [1366, 420],
    ]) {
      const { context, page, tracker } = await openAt(browser, width, height);
      const label = `${width}x${height}`;
      await goToPos(page, 8.45);
      await page.waitForTimeout(120);
      const link = await page.evaluate(() => {
        const el = document.querySelector<HTMLElement>("#ndx .s a");
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return {
          y: r.y,
          bottom: r.bottom,
          x: r.x,
          right: r.right,
          visible: cs.display !== "none" && cs.visibility !== "hidden",
        };
      });
      expect(link, `${label}: share link exists`).not.toBeNull();
      if (!link) throw new Error(`${label}: share link missing`);
      expect(link.visible, `${label}: share link is shown`).toBe(true);
      expect(
        link.y,
        `${label}: share link starts in view`,
      ).toBeGreaterThanOrEqual(0);
      expect(
        link.bottom,
        `${label}: share link fits in view`,
      ).toBeLessThanOrEqual(height);
      expect(
        link.x,
        `${label}: share link starts in view`,
      ).toBeGreaterThanOrEqual(0);
      expect(
        link.right,
        `${label}: share link fits in view`,
      ).toBeLessThanOrEqual(width);
      tracker.assertClean();
      await context.close();
    }
  });

  test("homelab: all ten buttons fit short windows", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, height] of [
      [1280, 560],
      [1366, 501],
      [1366, 520],
      [1366, 560],
      [1920, 560],
    ]) {
      const { context, page, tracker } = await openAt(browser, width, height);
      const label = `${width}x${height}`;
      await goToPos(page, 9.7);
      await page.waitForTimeout(120);
      const buttons = await page.evaluate(() =>
        [
          ...document.querySelectorAll<HTMLElement>('.door[data-d="1"] .pk'),
        ].map((el) => {
          const r = el.getBoundingClientRect();
          return {
            t: (el.textContent ?? "").trim(),
            x: r.x,
            y: r.y,
            right: r.right,
            bottom: r.bottom,
          };
        }),
      );
      expect(buttons, `${label}: homelab buttons`).toHaveLength(10);
      for (const b of buttons) {
        expect(b.y, `${label}: "${b.t}" starts in view`).toBeGreaterThanOrEqual(
          0,
        );
        expect(b.bottom, `${label}: "${b.t}" fits in view`).toBeLessThanOrEqual(
          height,
        );
        expect(b.x, `${label}: "${b.t}" starts in view`).toBeGreaterThanOrEqual(
          0,
        );
        expect(b.right, `${label}: "${b.t}" fits in view`).toBeLessThanOrEqual(
          width,
        );
      }
      tracker.assertClean();
      await context.close();
    }
  });

  test("talk: heading clears the header in very short windows", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, height] of [
      [1366, 420],
      [1366, 454],
    ]) {
      const { context, page, tracker } = await openAt(browser, width, height);
      const label = `${width}x${height}`;
      await goToPos(page, 10.95);
      await page.waitForTimeout(120);
      const heading = await rect(page, "#tk h2");
      const header = await rect(page, "header");
      const controls = await page.evaluate(() =>
        ["header .brand", "header #dial", "header .go"].map((sel) => {
          const el = document.querySelector<HTMLElement>(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { sel, y: r.y, bottom: r.bottom };
        }),
      );
      expect(
        heading.y,
        `${label}: heading clears the header box`,
      ).toBeGreaterThanOrEqual(header.bottom + 4);
      for (const c of controls) {
        if (!c) continue;
        expect(
          heading.y,
          `${label}: heading clears "${c.sel}"`,
        ).toBeGreaterThanOrEqual(c.bottom);
      }
      tracker.assertClean();
      await context.close();
    }
  });
});
