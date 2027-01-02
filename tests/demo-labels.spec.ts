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
  touchesTab: boolean;
  fullWidth: boolean;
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
        touchesTab: false,
        fullWidth: false,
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
      return {
        visible: false,
        text,
        insideScreen: true,
        touchesTab: true,
        fullWidth: true,
        overlaps: [],
      };
    }

    const sr = scr.getBoundingClientRect();
    const or = ofl.getBoundingClientRect();
    const tb = document.querySelector<HTMLElement>(".tb");
    const tr = tb?.getBoundingClientRect();
    const insideScreen =
      or.left >= sr.left - 1 &&
      or.right <= sr.right + 1 &&
      or.top >= sr.top - 1 &&
      or.bottom <= sr.bottom + 1;
    const touchesTab = tr ? Math.abs(or.bottom - tr.top) <= 1 : true;
    const fullWidth =
      Math.abs(or.left - sr.left) <= 1 && Math.abs(or.right - sr.right) <= 1;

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

    return { visible, text, insideScreen, touchesTab, fullWidth, overlaps };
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
          result.touchesTab,
          `${width}x${height}: .ofl bottom touches tab bar top`,
        ).toBe(true);
        expect(
          result.fullWidth,
          `${width}x${height}: .ofl spans full phone screen width`,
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
      await expect(page.locator(".ofl")).toHaveText("Offline, 1 waiting");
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

  test("offline strip is honest on scroll, untick, and repeat rounds, moves nothing, keeps W/Today, and shows scan wording (#133, #138)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    const relContrast = (c1: string, c2: string): number => {
      const parse = (s: string) =>
        (s.match(/\d+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number);
      const lum = (rgb: number[]) => {
        const [r, g, b] = rgb.map((v) => {
          const x = v / 255;
          return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [l1, l2] = [lum(parse(c1)), lum(parse(c2))].sort((a, b) => b - a);
      return (l1 + 0.05) / (l2 + 0.05);
    };
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [412, 783],
      [568, 320],
      [667, 375],
      [1280, 501],
      [1366, 501],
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

      const snapshotLayout = () =>
        page.evaluate(() => {
          const scr = (
            document.querySelector("#scr") as HTMLElement
          ).getBoundingClientRect();
          const box = (sel: string) => {
            const r = (
              document.querySelector(sel) as HTMLElement
            ).getBoundingClientRect();
            return {
              t: +(r.top - scr.top).toFixed(1),
              h: +r.height.toFixed(1),
            };
          };
          return {
            h3: box(".day h3"),
            hzc: box(".hzc"),
            ul: box(".day ul"),
            tb: box(".tb"),
            rows: [...document.querySelectorAll<HTMLElement>(".day li")].map(
              (li) => {
                const shown = getComputedStyle(li).display !== "none";
                const r = li.getBoundingClientRect();
                return {
                  shown,
                  t: shown ? +(r.top - scr.top).toFixed(1) : 0,
                  h: shown ? +r.height.toFixed(1) : 0,
                };
              },
            ),
          };
        });

      const expectSameLayout = (
        a: Awaited<ReturnType<typeof snapshotLayout>>,
        b: Awaited<ReturnType<typeof snapshotLayout>>,
        msg: string,
      ) => {
        for (const k of ["h3", "hzc", "ul", "tb"] as const) {
          expect(
            Math.abs(a[k].t - b[k].t),
            `${msg}: ${k} top`,
          ).toBeLessThanOrEqual(0.5);
          expect(
            Math.abs(a[k].h - b[k].h),
            `${msg}: ${k} height`,
          ).toBeLessThanOrEqual(0.5);
        }
        expect(
          a.rows.map((r) => r.shown),
          `${msg}: visible rows`,
        ).toEqual(b.rows.map((r) => r.shown));
        for (let i = 0; i < a.rows.length; i++) {
          if (!a.rows[i].shown) continue;
          expect(
            Math.abs(a.rows[i].t - b.rows[i].t),
            `${msg}: row ${i} top`,
          ).toBeLessThanOrEqual(0.5);
          expect(
            Math.abs(a.rows[i].h - b.rows[i].h),
            `${msg}: row ${i} height`,
          ).toBeLessThanOrEqual(0.5);
        }
      };

      // Measure Today layout with strip hidden (4.37 is just before offline starts).
      await goToPos(page, 4.37);
      const layoutHidden = await snapshotLayout();

      // Scrolling into offline and back out (without ticking) moves nothing.
      await goToPos(page, 4.4);
      await expect(page.locator(".ofl")).toHaveText("Works offline");
      const layoutShown = await snapshotLayout();
      expectSameLayout(
        layoutShown,
        layoutHidden,
        `${width}x${height}: nothing moves when strip shows`,
      );
      await goToPos(page, 4.37);
      expect(
        (await checkOfflineLabel(page)).visible,
        `${width}x${height}: strip hides back at 4.37`,
      ).toBe(false);
      expectSameLayout(
        await snapshotLayout(),
        layoutHidden,
        `${width}x${height}: nothing moves after strip leaves`,
      );
      await goToPos(page, 4.4);
      await expect(page.locator(".ofl")).toHaveText("Works offline");

      const wAndH3 = await page.evaluate(() => ({
        wOp: Number(
          getComputedStyle(document.querySelector(".day h3 i") as Element)
            .opacity,
        ),
        h3Op: Number(
          getComputedStyle(document.querySelector(".day h3") as Element)
            .opacity,
        ),
      }));
      expect(wAndH3.wOp, `${width}x${height}: W stays visible`).toBe(1);
      expect(wAndH3.h3Op, `${width}x${height}: Today stays visible`).toBe(1);

      const isNarrow = width < 761 && height <= 500;
      const smallFont = await page.evaluate(() => {
        const sm = document.querySelector<HTMLElement>(".day li small");
        return sm ? Number.parseFloat(getComputedStyle(sm).fontSize) : 0;
      });
      if (!isNarrow) {
        expect(
          smallFont,
          `${width}x${height}: non-narrow task text >= 12px`,
        ).toBeGreaterThanOrEqual(12);
      }
      // Check longest text ("Offline, 4 waiting") stays on one line, full width, flush on tab bar, ink colours.
      const visCount = await page.evaluate(
        () =>
          [...document.querySelectorAll<HTMLElement>(".day li")].filter(
            (el) => getComputedStyle(el).display !== "none",
          ).length,
      );
      expect(visCount).toBeGreaterThanOrEqual(isNarrow ? 1 : 3);
      for (let i = 0; i < visCount; i++) {
        await page.locator(".day li button").nth(i).click();
      }
      await expect(page.locator(".ofl")).toHaveText(
        `Offline, ${visCount} waiting`,
      );
      const layoutWaiting = await snapshotLayout();
      expectSameLayout(
        layoutWaiting,
        layoutHidden,
        `${width}x${height}: nothing shifts or grows when tasks are ticked offline`,
      );
      const geom = await page.evaluate((narrow) => {
        const ofl = document.querySelector(".ofl") as HTMLElement;
        const prev = ofl.textContent;
        ofl.textContent = "Offline, 4 waiting";
        const ofr = ofl.getBoundingClientRect();
        const tb = (
          document.querySelector(".tb") as HTMLElement
        ).getBoundingClientRect();
        const scr = (
          document.querySelector("#scr") as HTMLElement
        ).getBoundingClientRect();
        const rows = [
          ...document.querySelectorAll<HTMLElement>(".day li"),
        ].filter((el) => getComputedStyle(el).display !== "none");
        const lastRowB = rows.length
          ? rows[rows.length - 1].getBoundingClientRect().bottom
          : 0;
        const cs = getComputedStyle(ofl);
        const fits = ofl.scrollWidth <= ofl.clientWidth + 1;
        ofl.textContent = prev;
        return {
          narrow,
          oflH: ofr.height,
          fits,
          radius: cs.borderRadius,
          bg: cs.backgroundColor,
          fg: cs.color,
          fullWidth:
            Math.abs(ofr.left - scr.left) <= 1 &&
            Math.abs(ofr.right - scr.right) <= 1,
          touchesTab: Math.abs(ofr.bottom - tb.top),
          gapAbove: ofr.top - lastRowB,
        };
      }, isNarrow);
      expect(
        geom.oflH,
        `${width}x${height}: Offline, 4 waiting strip height`,
      ).toBeLessThanOrEqual(isNarrow ? 19 : 25);
      expect(
        geom.fits,
        `${width}x${height}: Offline, 4 waiting fits on one line`,
      ).toBe(true);
      expect(geom.radius, `${width}x${height}: no rounded corners`).toBe("0px");
      expect(geom.bg, `${width}x${height}: offline ink background`).toBe(
        "rgb(29, 26, 38)",
      );
      expect(geom.fg, `${width}x${height}: offline cream text`).toBe(
        "rgb(251, 246, 234)",
      );
      expect(
        relContrast(geom.bg, geom.fg),
        `${width}x${height}: offline contrast >= 4.5`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(geom.fullWidth, `${width}x${height}: full screen width`).toBe(
        true,
      );
      expect(
        geom.touchesTab,
        `${width}x${height}: bottom edge touches tab bar top`,
      ).toBeLessThanOrEqual(1);
      expect(
        geom.gapAbove,
        `${width}x${height}: clears all visible tasks`,
      ).toBeGreaterThanOrEqual(-0.5);

      // Unticking an offline task reverts waiting count and small text cleanly.
      await page.locator(".day li button").nth(0).click();
      if (visCount > 1) {
        await expect(page.locator(".ofl")).toHaveText(
          `Offline, ${visCount - 1} waiting`,
        );
      } else {
        await expect(page.locator(".ofl")).toHaveText("Works offline");
      }
      await expect(page.locator(".day li button small").nth(0)).toHaveText(
        "Just came in",
      );

      // Re-tick all visible tasks, then scroll forward past offline -> "N sent" (teal) & tasks say "Sent".
      await page.locator(".day li button").nth(0).click();
      await expect(page.locator(".ofl")).toHaveText(
        `Offline, ${visCount} waiting`,
      );
      await goToPos(page, 4.44);
      await expect(page.locator(".ofl")).toHaveText(`${visCount} sent`);
      const sentColors = await page.evaluate(() => {
        const cs = getComputedStyle(document.querySelector(".ofl") as Element);
        return { bg: cs.backgroundColor, fg: cs.color };
      });
      expect(sentColors.bg, `${width}x${height}: sent teal background`).toBe(
        "rgb(35, 120, 138)",
      );
      expect(sentColors.fg, `${width}x${height}: sent white text`).toBe(
        "rgb(255, 255, 255)",
      );
      expect(
        relContrast(sentColors.bg, sentColors.fg),
        `${width}x${height}: sent contrast >= 4.5`,
      ).toBeGreaterThanOrEqual(4.5);
      for (let i = 0; i < visCount; i++) {
        await expect(page.locator(".day li button small").nth(i)).toHaveText(
          "Sent",
        );
      }

      // Scroll back into offline and leave without tapping: no stale "4 sent".
      await goToPos(page, 4.4);
      await expect(page.locator(".ofl")).toHaveText("Works offline");
      const layoutBeforeLeave = await snapshotLayout();
      await goToPos(page, 4.44);
      expect(
        (await checkOfflineLabel(page)).visible,
        `${width}x${height}: no stale sent forward`,
      ).toBe(false);
      expectSameLayout(
        await snapshotLayout(),
        layoutBeforeLeave,
        `${width}x${height}: nothing moves when stale-free strip leaves`,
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
      await expect(page.locator(".ofl")).toHaveText("Offline, 1 waiting");
      await page.locator('.cb[data-j="1"]').click();
      await expect(page.locator(".ofl")).toHaveText("1 sent");
      await expect(page.locator(".day li button small").nth(0)).toHaveText(
        "Sent",
      );

      // Push notification and offline strip are far apart, so both may show at once without overlapping.
      await page.locator('.cb[data-j="1"]').click();
      await goToPos(page, 4.36);
      await expect(page.locator(".pus")).toBeVisible();
      await expect(page.locator(".ofl")).toBeVisible();
      const gapPusOfl = await page.evaluate(() => {
        const pr = (
          document.querySelector(".pus") as HTMLElement
        ).getBoundingClientRect();
        const or = (
          document.querySelector(".ofl") as HTMLElement
        ).getBoundingClientRect();
        return or.top - pr.bottom;
      });
      expect(
        gapPusOfl,
        `${width}x${height}: push notification and offline strip stay clear`,
      ).toBeGreaterThan(20);

      // Scan card wording on phone and desktop.
      await goToPos(page, 4.64);
      await expect(page.locator("#found b")).toHaveText("warisul.com");
      await expect(page.locator("#found span")).toHaveText(
        "It's a real code. Any phone can scan it.",
      );

      tracker.assertClean();
      await ctx.close();
    }
  });
});
