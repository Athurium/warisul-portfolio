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

const VIEWPORTS: Array<[number, number]> = [
  [320, 568],
  [360, 800],
  [390, 844],
  [412, 783],
  [667, 375],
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

  test("offline label is honest on scroll, untick, and repeat rounds, updates tasks to Sent, and fades W (#133)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    for (const [width, height] of [
      [360, 640],
      [412, 783],
      [1366, 768],
      [1366, 500],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);

      // Scrolling past offline without tapping (forwards and backwards) never shows "sent".
      await goToPos(page, 4.4);
      await expect(page.locator(".ofl")).toHaveText("Works offline");
      const wOpOffline = await page.evaluate(() =>
        Number(
          getComputedStyle(document.querySelector(".day h3 i") as Element)
            .opacity,
        ),
      );
      expect(
        wOpOffline,
        `${width}x${height}: W faded out while .ofl shows`,
      ).toBe(0);

      // Check longest text ("Works offline, 4 waiting") clears Today and .hzc.
      const visCount = await page.evaluate(
        () =>
          [...document.querySelectorAll<HTMLElement>(".day li")].filter(
            (el) => getComputedStyle(el).display !== "none",
          ).length,
      );
      expect(visCount).toBeGreaterThanOrEqual(3);
      for (let i = 0; i < visCount; i++) {
        await page.locator(".day li button").nth(i).click();
      }
      await expect(page.locator(".ofl")).toHaveText(
        `Works offline, ${visCount} waiting`,
      );
      const geom = await page.evaluate(() => {
        const ofl = document.querySelector(".ofl") as HTMLElement;
        const prev = ofl.textContent;
        ofl.textContent = "Works offline, 4 waiting";
        const h3 = document.querySelector(".day h3") as HTMLElement;
        const r = document.createRange();
        if (h3.firstChild) r.selectNodeContents(h3.firstChild);
        const tr = r.getBoundingClientRect();
        const ofr = ofl.getBoundingClientRect();
        const hzr = (
          document.querySelector(".hzc") as HTMLElement
        ).getBoundingClientRect();
        ofl.textContent = prev;
        return {
          gapToToday: ofr.left - tr.right,
          gapToHzc: hzr.top - ofr.bottom,
        };
      });
      expect(
        geom.gapToToday,
        `${width}x${height}: 4 waiting clears Today`,
      ).toBeGreaterThanOrEqual(2);
      expect(
        geom.gapToHzc,
        `${width}x${height}: 4 waiting clears picture`,
      ).toBeGreaterThanOrEqual(0);

      // Unticking an offline task reverts waiting count and small text cleanly.
      await page.locator(".day li button").nth(0).click();
      await expect(page.locator(".ofl")).toHaveText(
        `Works offline, ${visCount - 1} waiting`,
      );
      await expect(page.locator(".day li button small").nth(0)).toHaveText(
        "Just came in",
      );

      // Re-tick all visible tasks, then scroll forward past offline -> "N sent" & tasks say "Sent".
      await page.locator(".day li button").nth(0).click();
      await expect(page.locator(".ofl")).toHaveText(
        `Works offline, ${visCount} waiting`,
      );
      await goToPos(page, 4.44);
      await expect(page.locator(".ofl")).toHaveText(`${visCount} sent`);
      for (let i = 0; i < visCount; i++) {
        await expect(page.locator(".day li button small").nth(i)).toHaveText(
          "Sent",
        );
      }

      // Scroll back into offline and leave without tapping: no stale "4 sent".
      await goToPos(page, 4.4);
      await expect(page.locator(".ofl")).toHaveText("Works offline");
      await goToPos(page, 4.44);
      expect(
        (await checkOfflineLabel(page)).visible,
        `${width}x${height}: no stale sent forward`,
      ).toBe(false);
      const wOpOnline = await page.evaluate(() =>
        Number(
          getComputedStyle(document.querySelector(".day h3 i") as Element)
            .opacity,
        ),
      );
      expect(wOpOnline, `${width}x${height}: W returns when .ofl hides`).toBe(
        1,
      );

      // Backward scroll past offline without tapping also never shows "sent".
      await goToPos(page, 4.4);
      await expect(page.locator(".ofl")).toHaveText("Works offline");
      await goToPos(page, 4.37);
      expect(
        (await checkOfflineLabel(page)).visible,
        `${width}x${height}: no stale sent backward`,
      ).toBe(false);

      // Unticking a Sent task while online changes text to Open again.
      await page.locator(".day li button").nth(0).click();
      await expect(page.locator(".day li button small").nth(0)).toHaveText(
        "Open again",
      );

      // Repeat offline round: toggling offline & back with no taps never shows "sent";
      // tapping once and toggling back shows "1 sent" and updates that task to "Sent".
      await goToPos(page, 4.4);
      await expect(page.locator(".ofl")).toHaveText("Works offline");
      await page.locator('.cb[data-j="1"]').click();
      expect(
        (await checkOfflineLabel(page)).visible,
        `${width}x${height}: toggle back empty`,
      ).toBe(false);
      await page.locator('.cb[data-j="1"]').click();
      await page.locator(".day li button").nth(0).click();
      await expect(page.locator(".day li button small").nth(0)).toHaveText(
        "Saved on the phone",
      );
      await expect(page.locator(".ofl")).toHaveText("Works offline, 1 waiting");
      await page.locator('.cb[data-j="1"]').click();
      await expect(page.locator(".ofl")).toHaveText("1 sent");
      await expect(page.locator(".day li button small").nth(0)).toHaveText(
        "Sent",
      );

      // Push notification hides .ofl so they never overlap (4.36 auto-shows .pus while offT keeps offline active).
      await page.locator('.cb[data-j="1"]').click();
      await goToPos(page, 4.36);
      await expect(page.locator(".pus")).toBeVisible();
      expect(
        (await checkOfflineLabel(page)).visible,
        `${width}x${height}: .ofl hidden under .pus`,
      ).toBe(false);

      tracker.assertClean();
      await ctx.close();
    }
  });
});
