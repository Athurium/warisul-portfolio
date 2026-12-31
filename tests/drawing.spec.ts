import { expect, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

test.describe("drawing game", () => {
  test("loads both qd_ files on draw and returns a guess", async ({ page }) => {
    const tracker = trackErrors(page);
    const qdLoaded: string[] = [];

    page.on("response", (res) => {
      const path = new URL(res.url()).pathname;
      if (path.endsWith("/qd_infer.js") || path.endsWith("/qd_model.js")) {
        if (res.status() === 200) qdLoaded.push(path);
      }
    });

    await page.goto("/");
    await waitForReady(page, tracker);
    await goToPos(page, 5.4);

    await expect(page.locator("#pad")).toBeVisible();
    await expect(page.locator("#says")).toHaveText("It sees a clear sky.");
    expect(qdLoaded).toEqual([]);

    const box = await page.locator("#pad").boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;

    // Draw a simple house-like outline on the drawing pad
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const r = Math.min(box.width, box.height) * 0.25;

    await page.mouse.move(cx - r, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - r, { steps: 6 });
    await page.mouse.move(cx + r, cy, { steps: 6 });
    await page.mouse.move(cx + r, cy + r, { steps: 6 });
    await page.mouse.move(cx - r, cy + r, { steps: 6 });
    await page.mouse.move(cx - r, cy, { steps: 6 });
    await page.mouse.up();

    await expect
      .poll(() => qdLoaded.slice().sort(), { timeout: 10_000 })
      .toEqual(["/qd_infer.js", "/qd_model.js"]);

    await expect(page.locator("#says")).toHaveText(
      /^(I see (a|maybe a) |Got it: )/,
      { timeout: 10_000 },
    );

    await page.locator("#clr").click();
    await expect(page.locator("#says")).toHaveText("It sees a clear sky.");

    const oldWord = await page.locator("#word").textContent();
    await page.locator("#nw").click();
    await expect(page.locator("#word")).not.toHaveText(oldWord ?? "");

    tracker.assertClean();
  });

  test("gates touch drawing behind Tap to draw without trapping scroll", async ({
    page,
    context,
  }, testInfo) => {
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await goToPos(page, 5.4);

    const drw = page.locator("#drw");
    const pad = page.locator("#pad");

    if (testInfo.project.name !== "phone") {
      await expect(drw).toBeHidden();
      await expect(pad).toHaveCSS("touch-action", "pan-y");
      tracker.assertClean();
      return;
    }

    await expect(drw).toBeVisible();
    await expect(drw).toHaveText("Tap to draw");
    await expect(drw).toHaveAttribute("aria-pressed", "false");
    await expect(pad).toHaveCSS("touch-action", "pan-y");

    const drwBox = await drw.boundingBox();
    expect(drwBox).not.toBeNull();
    expect(drwBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    const box = await pad.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;

    const cdp = await context.newCDPSession(page);
    const swipe = async (x: number, y0: number, dy: number) => {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y: y0 }],
      });
      for (let i = 1; i <= 8; i++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x, y: y0 - (dy * i) / 8 }],
        });
        await page.waitForTimeout(16);
      }
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await page.waitForTimeout(350);
    };

    // Swipes starting inside #pad must scroll past section 5 when drawing mode is off
    let swipes = 0;
    while (
      swipes < 12 &&
      (await page.evaluate(
        () =>
          (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos < 6,
      ))
    ) {
      await swipe(
        box.x + box.width / 2,
        box.y + box.height * 0.7,
        box.height * 0.55,
      );
      swipes++;
    }
    const afterSwipe = await page.evaluate(() => {
      const hz = (
        window as unknown as { HZ: { s: { pos: number; sk: unknown } } }
      ).HZ;
      return { pos: hz.s.pos, hasSk: Boolean(hz.s.sk) };
    });
    expect(afterSwipe.pos).toBeGreaterThanOrEqual(6);
    expect(afterSwipe.hasSk).toBe(false);

    // Go back, turn drawing mode on, confirm touch-action switches and finger draws
    await goToPos(page, 5.4);
    await drw.tap();
    await expect(drw).toHaveText("Done drawing");
    await expect(drw).toHaveAttribute("aria-pressed", "true");
    await expect(pad).toHaveCSS("touch-action", "none");

    await swipe(
      box.x + box.width / 2,
      box.y + box.height * 0.75,
      box.height * 0.5,
    );
    await expect
      .poll(async () =>
        page.evaluate(() =>
          Boolean(
            (window as unknown as { HZ: { s: { sk: unknown } } }).HZ.s.sk,
          ),
        ),
      )
      .toBe(true);
    await expect(page.locator("#says")).toHaveText(
      /^(I see (a|maybe a) |Got it: )/,
      { timeout: 10_000 },
    );

    // Leaving the section must turn drawing mode off so nobody gets trapped returning
    await goToPos(page, 6.2);
    await goToPos(page, 5.4);
    await expect(drw).toHaveText("Tap to draw");
    await expect(drw).toHaveAttribute("aria-pressed", "false");
    await expect(pad).toHaveCSS("touch-action", "pan-y");

    // Toggle works with keyboard
    await drw.focus();
    await page.keyboard.press("Enter");
    await expect(drw).toHaveAttribute("aria-pressed", "true");
    await expect(drw).toHaveText("Done drawing");
    await page.keyboard.press(" ");
    await expect(drw).toHaveAttribute("aria-pressed", "false");
    await expect(drw).toHaveText("Tap to draw");

    tracker.assertClean();
  });
});
