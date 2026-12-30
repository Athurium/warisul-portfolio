import { expect, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

test.describe("main controls", () => {
  test("top controls, dialogs, message copy, and start again", async ({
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
    await expect(page.locator("#pace")).toContainText("Living Horizon");
    await expect(page.locator("#pace")).toContainText("worst ms");
    await page.locator("#pace button[data-x]").click();
    await expect(page.locator("#pace")).toBeHidden();

    // See all
    await page.locator("#all").click();
    await expect(page.locator("#map")).toHaveAttribute("open", "");
    await expect(page.locator("#map li")).toHaveCount(19);
    await expect(page.locator('#map [data-m="11"] span')).not.toHaveText("");
    await page.locator('#map [data-m="11"]').click();
    await expect(page.locator("#map")).not.toHaveAttribute("open", "");
    await expect(page.locator("section#how")).toHaveClass(/live/);
    await expect(page.locator("#howb")).toBeVisible();

    // In short -> fills message and jumps to talk
    await page.locator("#short").click();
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

  test("software, AI, website, and phone demos", async ({ page }) => {
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    // Software buttons
    await goToPos(page, 1.42);
    await expect(page.locator('[data-f="0"]')).toBeVisible();
    await page.locator('[data-f="0"]').click();
    await expect(page.locator('[data-f="0"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator("#soft output")).toHaveText(
      /^(On its way …|Confirmed, stored, and an email is on its way\.)$/,
    );
    await page.locator('[data-f="1"]').click();
    await expect(page.locator('[data-f="1"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator('[data-f="0"]')).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect(page.locator("#soft output")).toHaveText(
      "Reordered. The shop gets the new stock.",
      { timeout: 10_000 },
    );

    // AI editor Tab -> Phone Offline -> AI arches -> AI answers
    await goToPos(page, 2.18, 0, 0.005);
    await expect(page.locator("#ed kbd button")).toBeVisible();
    await page.locator("#ed kbd button").click();
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
          ),
        { timeout: 20_000 },
      )
      .toBeGreaterThan(2.25);

    await goToPos(page, 4.4);
    await expect(page.locator(".ofl")).toBeVisible();
    await expect(page.locator(".ofl")).toHaveText("Works offline");
    await expect
      .poll(
        async () =>
          (await page.locator(".day li").first().boundingBox())?.height ?? 0,
      )
      .toBeGreaterThan(50);
    const dayBtn = page.locator(".day li button").nth(2);
    await expect(dayBtn).toBeVisible();
    await dayBtn.hover();
    await page.waitForFunction(() => {
      const b = document.querySelectorAll(".day li button")[2];
      const r = b.getBoundingClientRect();
      return b.contains(
        document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2),
      );
    });
    await dayBtn.click();
    await expect(page.locator(".day li button small").nth(2)).toHaveText(
      "Saved on the phone",
    );
    await expect(page.locator(".ofl")).toHaveText("Works offline, 1 waiting");
    await page.locator('.cb[data-j="1"]').click();
    await expect(page.locator(".ofl")).toHaveText("1 sent");

    await goToPos(page, 2.55);
    await expect(page.locator('.ch[data-c="2"]')).toBeVisible();
    await page.locator('.ch[data-c="2"]').click();
    await expect(page.locator('.ch[data-c="2"]')).not.toHaveClass(/\bno\b/);
    await expect(page.locator('.ch[data-c="0"]')).toHaveClass(/\bno\b/);

    // Phone Camera & Map tabs (starting at 4.64 where phone tilt is 0 and #found is shown)
    await goToPos(page, 4.64);
    const scanTab = page.locator('.tb button[data-k="1"]');
    await expect(scanTab).toHaveClass(/\bon\b/);
    await expect(page.locator("#vfc")).toBeVisible();
    await expect(page.locator("#found")).toBeVisible();

    const mapTab = page.locator('.tb button[data-k="2"]');
    await mapTab.click();
    await expect(mapTab).toHaveClass(/\bon\b/, { timeout: 15_000 });
    await expect(page.locator("#here")).toBeVisible({ timeout: 15_000 });
    const scrBox = await page.locator("#scr").boundingBox();
    expect(scrBox).not.toBeNull();
    if (scrBox) {
      await page.mouse.click(
        scrBox.x + scrBox.width * 0.8,
        scrBox.y + scrBox.height * 0.25,
      );
      await expect(page.locator("#hr1")).toHaveText(
        /^Delivery is \d+ streets? away$/,
      );
    }

    await scanTab.click();
    await expect(scanTab).toHaveClass(/\bon\b/, { timeout: 15_000 });

    // AI answers
    await goToPos(page, 2.85);
    await expect(page.locator('#rl button[data-a="3"]')).toBeVisible();
    await page.locator('#rl button[data-a="3"]').click();
    await expect(page.locator('#rl button[data-a="3"]')).toHaveClass(/\bon\b/);
    await expect(page.locator("#ans li").nth(3)).toContainText("AI assistants");

    // Phone Push demo
    await goToPos(page, 4.35);
    await expect(page.locator('.cb[data-j="0"]')).toBeVisible();
    await page.locator('.cb[data-j="0"]').click();
    await expect(page.locator(".pus")).toBeVisible();
    await expect(page.locator(".pus")).toContainText("Order 1043 is in");

    // Website light toggle and window drag
    await goToPos(page, 3.75);
    await expect(page.locator("#fr")).toBeVisible();
    await expect(page.locator("#fc span")).toHaveText("example.com");
    await expect(page.locator("#fc button")).toHaveText("Make it night");
    await page.locator("#fc button").click();
    await expect(page.locator("#fc button")).toHaveText("Make it morning");
    await page.locator("#fc button").click();
    await expect(page.locator("#fc button")).toHaveText("Make it night");

    const fcBox = await page.locator("#fc").boundingBox();
    const frBefore = await page.locator("#fr").boundingBox();
    expect(fcBox).not.toBeNull();
    expect(frBefore).not.toBeNull();
    if (fcBox && frBefore) {
      await page.mouse.move(fcBox.x + 40, fcBox.y + fcBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(fcBox.x + 120, fcBox.y + fcBox.height / 2, {
        steps: 4,
      });
      await expect
        .poll(async () => (await page.locator("#fr").boundingBox())?.x ?? 0, {
          timeout: 10_000,
        })
        .toBeGreaterThan(frBefore.x + 20);
      await page.mouse.up();
    }

    tracker.assertClean();
  });

  test("bridge, handover, redacted strips, workshop, and homelab", async ({
    page,
  }) => {
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    // Bridge piece
    await goToPos(page, 6.5);
    await expect(page.locator("#howb")).toBeVisible();
    await expect(page.locator("#howb")).toBeEnabled();
    await page.locator("#howb").click();
    await expect(page.locator("#howb")).toBeDisabled();
    await expect(page.locator("#howb")).toHaveText(
      "It holds. Now it gets tested",
    );

    // Workshop (spaced out from bridge to avoid two-step jump)
    await goToPos(page, 9.24);
    await page.locator('button[data-w="1"]').click();
    await expect(page.locator('button[data-w="1"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Handover boats (at 6.92 so boat 3 completes within a few frames)
    await goToPos(page, 6.92);
    for (const idx of [0, 1, 2]) {
      await page.locator(`#hv button[data-h="${idx}"]`).click();
      await expect(page.locator(`#hv button[data-h="${idx}"] span`)).toHaveText(
        "Yours",
        { timeout: 20_000 },
      );
    }
    await expect(page.locator("#hvs")).toHaveText(
      "All three are yours. Owned by you, controlled by you.",
    );

    // Homelab
    await goToPos(page, 9.7);
    await page.locator('button[data-l="3"]').click();
    await expect(page.locator('button[data-l="3"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Redacted strips
    await goToPos(page, 8.45);
    const firstStrip = page.locator(".rd").first();
    await expect(firstStrip).toBeVisible();
    await firstStrip.click();
    await expect(firstStrip).toHaveClass(/\bup\b/);

    tracker.assertClean();
  });
});
