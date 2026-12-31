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
      // Stay clear of the top header and the bottom caption.
      if (px < 36 || px > vw - 36 || py < 80 || py > vh - 130) continue;
      list.push({ x: px, y: py, name: P0.name(l) });
    }

    // Prefer apps deeper in the top/bottom ring (further from the horizon gap).
    const cy = Math.round(G.H * 0.5 * Z);
    list.sort((a, b) => Math.abs(b.y - cy) - Math.abs(a.y - cy));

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

// Draw at an exact offset after the last pointer event so slow software WebGL
// frames cannot expire the 2.6 s window before the assertion runs.
async function drawAtOffset(
  page: Page,
  offsetMs: number,
): Promise<{ text: string; visible: boolean; ptr: number[] | null }> {
  return page.evaluate((dt) => {
    const w = window as unknown as {
      HZ: { draw: (t: number) => void; s: { ptr: number[] | null } };
      __lastPtr?: number;
    };
    const t = (w.__lastPtr ?? performance.now()) + dt;
    w.HZ.draw(t);
    const el = document.querySelector<HTMLElement>("#many .nt.pt");
    if (!el) return { text: "", visible: false, ptr: w.HZ.s.ptr };
    return {
      text: (el.textContent ?? "").trim(),
      visible:
        getComputedStyle(el).visibility !== "hidden" &&
        Number(getComputedStyle(el).opacity) > 0.05,
      ptr: w.HZ.s.ptr,
    };
  }, offsetMs);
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
      await goToPos(page, 1, 0.6, 0.001);
      await page.waitForFunction(
        () => {
          const w = window as unknown as {
            HZ: { s: { plain?: unknown; many?: number } };
          };
          return (
            Boolean(w.HZ.s.plain) && Math.abs((w.HZ.s.many ?? 0) - 0.6) < 0.001
          );
        },
        null,
        { timeout: 10_000 },
      );

      await page.evaluate(() => {
        const w = window as unknown as {
          __lastPtr?: number;
          __leaves?: string[];
        };
        w.__leaves = [];
        for (const n of ["pointerdown", "pointermove"]) {
          addEventListener(
            n,
            () => {
              w.__lastPtr = performance.now();
            },
            { passive: true },
          );
        }
        document.documentElement.addEventListener("pointerleave", (e) => {
          w.__leaves?.push(e.pointerType);
        });
      });

      const apps = await pickVisibleApps(page, 2);
      expect(apps.length, "Need two distinct visible apps").toBe(2);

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

      const leaves = await page.evaluate(
        () => (window as unknown as { __leaves?: string[] }).__leaves ?? [],
      );
      expect(leaves, "real touch release sends pointerleave").toContain(
        "touch",
      );

      // Must remain visible after lift and through the 2.6 s window.
      const at500 = await drawAtOffset(page, 500);
      expect(at500.ptr, "touch pointer stays set after lift").not.toBeNull();
      expect(at500.visible, "app name stays visible after tap").toBe(true);
      expect(at500.text.length).toBeGreaterThan(0);
      const firstText = at500.text;

      const at2500 = await drawAtOffset(page, 2500);
      expect(at2500.ptr, "touch pointer still active at 2.5s").not.toBeNull();
      expect(at2500.visible, "app name still visible at 2.5s").toBe(true);

      // Second tap on another app switches to it and resets the 2.6 s timer.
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

      const secondAt500 = await drawAtOffset(page, 500);
      expect(secondAt500.visible, "second tap shows app name").toBe(true);
      expect(secondAt500.text, "second tap switches app name").not.toBe(
        firstText,
      );

      // After 2.6 s the touch pointer clears itself.
      const secondAt2650 = await drawAtOffset(page, 2650);
      expect(secondAt2650.ptr, "touch pointer clears after 2.6s").toBeNull();
      expect(secondAt2650.visible, "app name hides after 2.6s").toBe(false);

      // Pen tap also survives pointerleave and auto-clears after 2.6 s.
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
      const penAt500 = await drawAtOffset(page, 500);
      expect(penAt500.ptr, "pen tap survives pointerleave").not.toBeNull();
      expect(penAt500.visible, "pen tap shows name").toBe(true);
      const penAt2650 = await drawAtOffset(page, 2650);
      expect(penAt2650.ptr, "pen tap clears after 2.6s").toBeNull();
      expect(penAt2650.visible, "pen tap name hides after 2.6s").toBe(false);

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
      const afterSwipe = await drawAtOffset(page, 100);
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
    await goToPos(page, 1, 0.6, 0.001);
    await page.waitForFunction(
      () => {
        const w = window as unknown as {
          HZ: { s: { plain?: unknown; many?: number } };
        };
        return (
          Boolean(w.HZ.s.plain) && Math.abs((w.HZ.s.many ?? 0) - 0.6) < 0.001
        );
      },
      null,
      { timeout: 10_000 },
    );

    await page.evaluate(() => {
      const w = window as unknown as { __lastPtr?: number };
      for (const n of ["pointerdown", "pointermove"]) {
        addEventListener(
          n,
          () => {
            w.__lastPtr = performance.now();
          },
          { passive: true },
        );
      }
    });

    const [app] = await pickVisibleApps(page, 1);
    expect(app).toBeDefined();

    await page.mouse.move(app.x, app.y);
    const hovered = await drawAtOffset(page, 500);
    expect(hovered.ptr, "mouse hover sets pointer").not.toBeNull();
    expect(hovered.visible, "mouse hover shows app name").toBe(true);
    expect(hovered.text.length).toBeGreaterThan(0);

    // Mouse hover does not expire after 2.6 s.
    const stillHovered = await drawAtOffset(page, 5000);
    expect(stillHovered.ptr, "mouse hover does not expire").not.toBeNull();
    expect(stillHovered.visible, "mouse hover stays visible").toBe(true);

    // Mouse pointerleave clears immediately.
    await page.evaluate(() => {
      document.documentElement.dispatchEvent(
        new PointerEvent("pointerleave", {
          bubbles: false,
          pointerType: "mouse",
        }),
      );
    });
    const afterLeave = await drawAtOffset(page, 100);
    expect(afterLeave.ptr, "mouse pointerleave clears pointer").toBeNull();
    expect(afterLeave.visible, "mouse pointerleave hides app name").toBe(false);

    tracker.assertClean();
  });
});
