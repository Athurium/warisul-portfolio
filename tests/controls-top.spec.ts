import { expect, test } from "@playwright/test";
import { trackErrors, waitForReady } from "./helpers";

test.describe("top controls and dialogs", () => {
  test("hills, play/stop, sun dial, speed panel, See all, In short, copy, and start again", async ({
    browser,
    viewport,
    hasTouch,
  }) => {
    const context = await browser.newContext({
      viewport: viewport ?? undefined,
      hasTouch: hasTouch ?? false,
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const page = await context.newPage();
    const tracker = trackErrors(page);

    await page.goto("/");
    await waitForReady(page, tracker);

    // Hills: drag sky canvas
    await expect(page.locator("#hint")).toHaveText(
      "This horizon is yours. Drag the hills.",
    );
    const initialPath = await page.locator("#dial path").getAttribute("d");
    const vp = page.viewportSize();
    expect(vp).not.toBeNull();
    if (!vp) return;
    await page.mouse.move(vp.width * 0.25, vp.height * 0.55);
    await page.mouse.down();
    await page.mouse.move(vp.width * 0.7, vp.height * 0.35, { steps: 3 });
    await page.mouse.up();
    await expect(page.locator("#hint")).toHaveText(
      "Yours. It comes along from here.",
    );
    const newPath = await page.locator("#dial path").getAttribute("d");
    expect(newPath).not.toBe(initialPath);

    // Play and stop
    await page.locator("#film").click();
    await expect(page.locator("#stop")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 10_000 })
      .toBeGreaterThan(20);
    await page.locator("#stop").click();
    await expect(page.locator("#stop")).toBeHidden();

    // Sun dial drag
    const dialBox = await page.locator("#dial").boundingBox();
    expect(dialBox).not.toBeNull();
    if (!dialBox) return;
    const beforeDialY = await page.evaluate(() => window.scrollY);
    await page.mouse.move(
      dialBox.x + dialBox.width * 0.15,
      dialBox.y + dialBox.height * 0.5,
    );
    await page.mouse.down();
    await page.mouse.move(
      dialBox.x + dialBox.width * 0.75,
      dialBox.y + dialBox.height * 0.5,
      { steps: 3 },
    );
    await page.mouse.up();
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(beforeDialY + 1000);
    await expect(page.locator("#dial text")).not.toHaveText("5:40 AM");

    // Sun dial keys
    await page.locator("#dial").focus();
    const yBeforeKeys = await page.evaluate(() => window.scrollY);
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(yBeforeKeys);
    const yAfterRight = await page.evaluate(() => window.scrollY);
    await page.keyboard.press("ArrowLeft");
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeLessThan(yAfterRight);

    // Speed panel (P key)
    await expect(page.locator("#pace")).toBeHidden();
    await page.keyboard.press("p");
    await expect(page.locator("#pace")).toBeVisible();
    await expect(page.locator("#pace")).toContainText(
      "Horizon, with the graphics card",
    );
    await expect(page.locator("#pace")).toContainText("worst ms");
    await page.locator("#pace button[data-x]").click();
    await expect(page.locator("#pace")).toBeHidden();

    // See all
    await page.locator("#all").click();
    await expect(page.locator("#map")).toHaveAttribute("open", "");
    await expect(page.locator("#map li")).toHaveCount(19);
    await expect(page.locator('#map [data-m="3"]')).toHaveAttribute(
      "href",
      "#many",
    );
    await expect(page.locator('#map [data-m="11"] span')).not.toHaveText("");
    await page.locator('#map [data-m="11"]').click();
    await expect(page.locator("#map")).not.toHaveAttribute("open", "");
    await expect(page.locator("section#how")).toHaveClass(/live/);
    await expect(page.locator("#howb")).toBeVisible();

    // In short -> fills message and jumps to talk. On phones the header button
    // is hidden, so it is reached through Menu (#all) -> the sheet's "In short".
    if ((viewport?.width ?? 1280) <= 760) {
      await page.locator("#all").click();
      await expect(page.locator("#map")).toHaveAttribute("open", "");
      await page.locator("#map [data-short]").click();
      await expect(page.locator("#map")).not.toHaveAttribute("open", "");
    } else {
      await page.locator("#short").click();
    }
    await expect(page.locator("#brief")).toHaveAttribute("open", "");
    await page.locator('#nd button[data-n="0"]').click();
    await page.locator('#nd button[data-n="1"]').click();
    await page.locator('#st button[data-n="1"]').click();
    await expect(page.locator("#brief .say b")).toHaveText(
      "Build me software and AI.",
    );
    await expect(page.locator("#brief [data-see]")).toHaveText(
      "See AI on this page",
    );
    await page.locator("#brief [data-go]").click();
    await expect(page.locator("#brief")).not.toHaveAttribute("open", "");
    await expect(page.locator("#msg")).toHaveValue(
      "software and AI. Something exists already.",
    );
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
        ),
      )
      .toBeGreaterThan(10);

    // Message copy and start again
    await page.locator("#send").click();
    await expect(page.locator("#note")).toContainText(
      "Your message is copied.",
    );
    await expect(
      page.locator('#note a[href^="mailto:contact@warisul.com"]'),
    ).toHaveCount(1);

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toBe(
      "Hey Warisul, software and AI. Something exists already.",
    );

    await expect(page.locator("#again")).toBeVisible({ timeout: 10_000 });
    await page.locator("#again").click();
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
          ),
        { timeout: 15_000 },
      )
      .toBeLessThan(0.1);
    await expect(page.locator("section#hello")).toHaveClass(/live/);

    tracker.assertClean();
    await context.close();
  });
});
