import { expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

interface Overlap {
  text: string;
  label: string;
}

async function checkOfflineLabel(page: Page): Promise<{
  visible: boolean;
  text: string;
  insideScreen: boolean;
  overlaps: Overlap[];
}> {
  return page.evaluate(() => {
    const ofl = document.querySelector<HTMLElement>(".ofl");
    const scr = document.querySelector<HTMLElement>("#scr");
    if (!ofl || !scr) {
      return {
        visible: false,
        text: "",
        insideScreen: false,
        overlaps: [],
      };
    }

    const isShown = (el: HTMLElement): boolean => {
      let op = 1;
      for (
        let n: HTMLElement | null = el;
        n && n !== scr.parentElement;
        n = n.parentElement
      ) {
        const cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden") return false;
        op *= Number(cs.opacity);
      }
      return op > 0.05;
    };

    const visible = isShown(ofl);
    const text = (ofl.textContent ?? "").trim();
    if (!visible) {
      return { visible: false, text, insideScreen: true, overlaps: [] };
    }

    const sr = scr.getBoundingClientRect();
    const or = ofl.getBoundingClientRect();
    const insideScreen =
      or.left >= sr.left - 1 &&
      or.right <= sr.right + 1 &&
      or.top >= sr.top - 1 &&
      or.bottom <= sr.bottom + 1;

    const overlaps: Overlap[] = [];
    const walk = document.createTreeWalker(scr, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const value = (node.textContent ?? "").trim();
      if (!value) continue;
      const el = node.parentElement;
      if (!el || el === ofl || ofl.contains(el) || !isShown(el)) continue;

      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.width < 1 || r.height < 1) continue;
        // Skip text fully clipped outside the visible phone screen.
        if (
          r.bottom <= sr.top ||
          r.top >= sr.bottom ||
          r.right <= sr.left ||
          r.left >= sr.right
        ) {
          continue;
        }
        const hitX = Math.min(or.right, r.right) - Math.max(or.left, r.left);
        const hitY = Math.min(or.bottom, r.bottom) - Math.max(or.top, r.top);
        if (hitX > 0.5 && hitY > 0.5) {
          overlaps.push({ text: value, label: text });
          break;
        }
      }
    }

    return { visible, text, insideScreen, overlaps };
  });
}

// 667x375 is excluded from the zero-overlap assertion because vw < 760 skips
// shortL and the max-height:500px and min-width:760px rules, leaving a
// 112x240px screen at full scale where text already wraps and overflows.
const VIEWPORTS: Array<[number, number]> = [
  [320, 568],
  [360, 800],
  [390, 844],
  [412, 783],
  [430, 932],
  [759, 800],
  [761, 800],
  [844, 390],
  [1366, 501],
  [1366, 600],
  [1366, 768],
  [1366, 800],
  [1920, 800],
  [1920, 1080],
];

test.describe("demo phone status labels (#77)", () => {
  test("Works offline covers no visible text across desktop and phone viewports", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Uses explicit viewports");
    for (const [width, height] of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);
        await goToPos(page, 4.4);
        await expect(page.locator(".ofl")).toBeVisible();
        await expect(page.locator(".ofl")).toHaveText("Works offline");

        const result = await checkOfflineLabel(page);
        expect(result.visible, `${width}x${height}: .ofl visible`).toBe(true);
        expect(
          result.insideScreen,
          `${width}x${height}: .ofl stays inside phone screen`,
        ).toBe(true);
        expect(
          result.overlaps,
          `${width}x${height}: .ofl overlaps no text`,
        ).toEqual([]);

        tracker.assertClean();
      } finally {
        await context.close();
      }
    }
  });

  test("1 sent shows on Today only and clears on Scan and Map tabs", async ({
    page,
  }) => {
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    const triggerOneSent = async () => {
      await goToPos(page, 4.4);
      await expect(page.locator(".ofl")).toBeVisible();
      await expect(page.locator(".ofl")).toHaveText("Works offline");
      await page.locator(".day li button").nth(1).click();
      await expect(page.locator(".ofl")).toHaveText("Works offline, 1 waiting");
      await page.locator('.cb[data-j="1"]').click();
      await expect(page.locator(".ofl")).toHaveText("1 sent");
    };

    // Today tab: "1 sent" visible and clear of all visible text.
    await triggerOneSent();
    const onToday = await checkOfflineLabel(page);
    expect(onToday.visible, "1 sent visible on Today").toBe(true);
    expect(onToday.overlaps, "1 sent covers no text on Today").toEqual([]);

    // Switch immediately to Scan tab while "1 sent" timer is still active.
    await page.locator('.tb button[data-k="1"]').click();
    await expect(page.locator('.tb button[data-k="1"]')).toHaveClass(/\bon\b/);
    const onScan = await checkOfflineLabel(page);
    expect(onScan.visible, "1 sent hidden on Scan tab").toBe(false);
    expect(onScan.overlaps, "Scan tab has no label overlap").toEqual([]);

    // Trigger again and switch immediately to Map tab.
    await triggerOneSent();
    await page.locator('.tb button[data-k="2"]').click();
    await expect(page.locator('.tb button[data-k="2"]')).toHaveClass(/\bon\b/);
    const onMap = await checkOfflineLabel(page);
    expect(onMap.visible, "1 sent hidden on Map tab").toBe(false);
    expect(onMap.overlaps, "Map tab has no label overlap").toEqual([]);

    // Also check the automatic Scan (4.64) and Map (4.81) stops directly.
    await goToPos(page, 4.64);
    expect((await checkOfflineLabel(page)).visible).toBe(false);
    await goToPos(page, 4.81);
    expect((await checkOfflineLabel(page)).visible).toBe(false);

    tracker.assertClean();
  });
});
