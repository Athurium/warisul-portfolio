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
});
