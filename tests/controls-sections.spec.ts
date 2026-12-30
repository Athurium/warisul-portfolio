import { expect, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

test.describe("section controls", () => {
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
    // Settle where the tab click jumps (pos 4.81) before reading the pin geometry.
    await goToPos(page, 4.81);
    const hr1Before = await page.locator("#hr1").textContent();
    expect(hr1Before).toBe("Delivery is 6 streets away");
    const scrBox = await page.locator("#scr").boundingBox();
    expect(scrBox).not.toBeNull();
    if (scrBox) {
      await page.mouse.click(
        scrBox.x + scrBox.width * 0.8,
        scrBox.y + scrBox.height * 0.25,
      );
      await expect(page.locator("#hr1")).not.toHaveText(hr1Before ?? "");
      await expect(page.locator("#hr1")).toHaveText(
        /^Delivery is \d+ streets? away$/,
      );
    }

    // AI answers
    await goToPos(page, 2.85);
    await expect(page.locator('#rl button[data-a="3"]')).toBeVisible();
    await page.locator('#rl button[data-a="3"]').click();
    await expect(page.locator('#rl button[data-a="3"]')).toHaveClass(/\bon\b/);
    await expect(page.locator("#ans li").nth(3)).toContainText("AI assistants");

    // Phone Push demo (at 4.38 it is past the 0.365 auto-show window, so only the tap shows it)
    await goToPos(page, 4.38);
    await expect(page.locator('.cb[data-j="0"]')).toBeVisible();
    await expect(page.locator(".pus")).toBeHidden();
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

    // Handover boats (at 6.92 boats 0 and 1 have arrived; boat 2 is still on its way)
    await goToPos(page, 6.92);
    await expect(page.locator('#hv button[data-h="2"] span')).toHaveText(
      "On its way",
    );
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
