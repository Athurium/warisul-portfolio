import { expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

interface AppPoint {
  x: number;
  y: number;
  name: string;
}

async function pickVisibleApps(page: Page, count: number): Promise<AppPoint[]> {
  return page.evaluate((n) => {
    const w = window as unknown as {
      HZ: {
        Z: number;
        G: {
          W: number;
          H: number;
          e: number[];
          at: (x: number, y: number, z: number) => number[] | null;
        };
        s: {
          plain?: {
            zs: number;
            roll: number;
            qx: number;
            qz: number;
            q: number;
            c: number;
          };
        };
      };
      ENG: {
        plain: {
          lots: number[][];
          wrap: (x: number) => number;
          bend: (c: number, x: number, y: number, z: number) => number[];
          name: (l: number[]) => string;
        };
      };
    };
    const Z = w.HZ.Z;
    const G = w.HZ.G;
    const y = w.HZ.s.plain;
    const P0 = w.ENG.plain;
    if (!y) return [];
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const list: AppPoint[] = [];
    for (const l of P0.lots) {
      const lz = l[1] - y.zs;
      if (lz < G.e[2] + 20 || lz > G.e[2] + 330) continue;
      const lx = P0.wrap(l[0] + y.roll);
      if (y.c < 0.4 && Math.abs(lx) > lz * 0.8 + 90) continue;
      if (Math.hypot(lx - y.qx, lz - y.qz) > y.q - 40) continue;
      const b = P0.bend(y.c, lx, 9, lz);
      const a = G.at(b[0], b[1], b[2]);
      if (
        !a ||
        a[0] < 4 ||
        a[0] > G.W - 4 ||
        a[1] < G.H * 0.14 ||
        a[1] > G.H * 0.97
      ) {
        continue;
      }
      const px = Math.round(a[0] * Z);
      const py = Math.round(a[1] * Z);
      if (px < 36 || px > vw - 36 || py < vh * 0.25 || py > vh * 0.82) continue;
      list.push({ x: px, y: py, name: P0.name(l) });
    }

    const chosen: AppPoint[] = [];
    for (const p of list) {
      if (chosen.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 90)) continue;
      if (chosen.some((q) => q.name === p.name)) continue;
      chosen.push(p);
      if (chosen.length >= n) break;
    }
    return chosen;
  }, count);
}

async function getShownTip(page: Page): Promise<{
  text: string;
  visible: boolean;
  ptr: number[] | null;
  t: number;
  lastDown: number;
}> {
  return page.evaluate(() => {
    const el = document.querySelector<HTMLElement>("#many .nt.pt");
    const w = window as unknown as {
      HZ: { s: { ptr: number[] | null; t: number } };
      __lastDown?: number;
    };
    if (!el) {
      return {
        text: "",
        visible: false,
        ptr: w.HZ.s.ptr,
        t: w.HZ.s.t,
        lastDown: w.__lastDown ?? 0,
      };
    }
    return {
      text: (el.textContent ?? "").trim(),
      visible:
        getComputedStyle(el).visibility !== "hidden" &&
        Number(getComputedStyle(el).opacity) > 0.05,
      ptr: w.HZ.s.ptr,
      t: w.HZ.s.t,
      lastDown: w.__lastDown ?? 0,
    };
  });
}

test.describe("app taps in A thousand applications (#71)", () => {
  test("touch tap shows app name for ~2.6s, second tap switches, swipe clears", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "Phone touch test");
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    const tracker = trackErrors(page);
    const cdp = await context.newCDPSession(page);

    try {
      await page.goto("/");
      await waitForReady(page, tracker);
      await goToPos(page, 1, 0.6);
      await page.waitForTimeout(300);

      await page.waitForFunction(
        () =>
          Boolean(
            (window as unknown as { HZ: { s: { plain?: unknown } } }).HZ.s
              .plain,
          ),
        null,
        { timeout: 10_000 },
      );

      const apps = await pickVisibleApps(page, 2);
      expect(apps.length, "Need two distinct visible apps").toBe(2);

      await page.evaluate(() => {
        const w = window as unknown as { __lastDown?: number };
        addEventListener(
          "pointerdown",
          () => {
            w.__lastDown = performance.now();
          },
          { passive: true },
        );
      });

      // First tap: touchStart + touchEnd triggers pointerleave on touch release.
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: apps[0].x, y: apps[0].y }],
      });
      await page.waitForTimeout(40);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });

      // Must still be visible after finger lift (and well past pointerleave).
      await page.waitForTimeout(350);
      const afterFirst = await getShownTip(page);
      expect(
        afterFirst.ptr,
        "touch pointer stays set after lift",
      ).not.toBeNull();
      expect(afterFirst.visible, "app name stays visible after tap").toBe(true);
      expect(afterFirst.text.length).toBeGreaterThan(0);
      const firstText = afterFirst.text;
      expect(
        afterFirst.t - afterFirst.lastDown,
        "frame still inside 2.6s window",
      ).toBeLessThan(2600);

      // Second tap on another app switches to it and resets the 2.6s timer.
      const freshApps = await pickVisibleApps(page, 2);
      const second = freshApps.find((a) => a.name !== firstText) ?? apps[1];
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: second.x, y: second.y }],
      });
      await page.waitForTimeout(40);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });

      await page.waitForTimeout(250);
      const afterSecond = await getShownTip(page);
      expect(afterSecond.visible, "second tap shows app name").toBe(true);
      expect(afterSecond.text, "second tap switches app name").not.toBe(
        firstText,
      );

      // After ~2.6s the touch pointer clears itself.
      await expect
        .poll(async () => (await getShownTip(page)).ptr, { timeout: 6000 })
        .toBeNull();
      const cleared = await getShownTip(page);
      expect(
        cleared.t - cleared.lastDown,
        "name stays up for roughly 2.6s after second tap",
      ).toBeGreaterThanOrEqual(2500);
      await expect
        .poll(async () => (await getShownTip(page)).visible, { timeout: 2000 })
        .toBe(false);

      // Pen tap also survives pointerleave and auto-clears after ~2.6s.
      const penTarget = (await pickVisibleApps(page, 1))[0];
      expect(penTarget).toBeDefined();
      await page.evaluate(
        ([x, y]) => {
          const target = document.elementFromPoint(x, y) ?? document.body;
          target.dispatchEvent(
            new PointerEvent("pointerdown", {
              bubbles: true,
              pointerType: "pen",
              clientX: x,
              clientY: y,
            }),
          );
          target.dispatchEvent(
            new PointerEvent("pointerup", {
              bubbles: true,
              pointerType: "pen",
              clientX: x,
              clientY: y,
            }),
          );
          document.documentElement.dispatchEvent(
            new PointerEvent("pointerleave", {
              bubbles: false,
              pointerType: "pen",
              clientX: x,
              clientY: y,
            }),
          );
        },
        [penTarget.x, penTarget.y],
      );
      await page.waitForTimeout(400);
      expect(
        (await getShownTip(page)).ptr,
        "pen tap survives pointerleave",
      ).not.toBeNull();
      expect((await getShownTip(page)).visible, "pen tap shows name").toBe(
        true,
      );
      await expect
        .poll(async () => (await getShownTip(page)).ptr, { timeout: 6000 })
        .toBeNull();

      // Swipe that scrolls the page fires pointercancel and must not leave a name stuck.
      const swipeStart = (await pickVisibleApps(page, 1))[0];
      const yBefore = await page.evaluate(() => window.scrollY);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: swipeStart.x, y: swipeStart.y }],
      });
      for (let i = 1; i <= 8; i++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: swipeStart.x, y: swipeStart.y - i * 32 }],
        });
        await page.waitForTimeout(16);
      }
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await page.waitForTimeout(200);
      const yAfter = await page.evaluate(() => window.scrollY);
      expect(yAfter, "swipe scrolled the page").not.toBe(yBefore);
      const afterSwipe = await getShownTip(page);
      expect(
        afterSwipe.ptr,
        "swipe clears pointer via pointercancel",
      ).toBeNull();
      expect(afterSwipe.visible, "swipe leaves no app name stuck").toBe(false);

      tracker.assertClean();
    } finally {
      await context.close();
    }
  });

  test("mouse hover shows name and clears immediately on mouse pointerleave", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop mouse test");
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await goToPos(page, 1, 0.6);
    await page.waitForTimeout(300);

    await page.waitForFunction(
      () =>
        Boolean(
          (window as unknown as { HZ: { s: { plain?: unknown } } }).HZ.s.plain,
        ),
      null,
      { timeout: 10_000 },
    );

    const [app] = await pickVisibleApps(page, 1);
    expect(app).toBeDefined();

    await page.mouse.move(app.x, app.y);
    await expect
      .poll(async () => (await getShownTip(page)).visible, { timeout: 3000 })
      .toBe(true);
    const hovered = await getShownTip(page);
    expect(hovered.ptr).not.toBeNull();
    expect(hovered.text.length).toBeGreaterThan(0);

    // Mouse pointerleave clears immediately.
    await page.evaluate(() => {
      document.documentElement.dispatchEvent(
        new PointerEvent("pointerleave", {
          bubbles: false,
          pointerType: "mouse",
        }),
      );
    });
    await expect
      .poll(async () => (await getShownTip(page)).ptr, { timeout: 2000 })
      .toBeNull();
    await expect
      .poll(async () => (await getShownTip(page)).visible, { timeout: 2000 })
      .toBe(false);

    tracker.assertClean();
  });
});
