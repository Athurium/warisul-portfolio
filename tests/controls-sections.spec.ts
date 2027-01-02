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

    const vp = page.viewportSize() ?? { width: 1280, height: 800 };
    const getRotateY = () =>
      page.evaluate(() => {
        const tf = document.getElementById("phn")?.style.transform ?? "";
        const m = tf.match(/rotateY\(([-\d.]+)deg\)/);
        return m ? Number.parseFloat(m[1]) : 0;
      });

    // Actively tilt #phn with a negative rotateY (pointer left of center) and click without centering
    await page.mouse.move(20, vp.height * 0.35);
    await expect.poll(getRotateY, { timeout: 20_000 }).toBeLessThan(-3);
    const negHits = await page.evaluate(() =>
      [...document.querySelectorAll(".day li button")].map((b) => {
        const r = b.getBoundingClientRect();
        return b.contains(
          document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2),
        );
      }),
    );
    expect(negHits).toEqual([true, true, true, true]);
    const dayBtn2 = page.locator(".day li button").nth(2);
    const box2 = await dayBtn2.boundingBox();
    expect(box2).not.toBeNull();
    if (box2) {
      await page.mouse.click(box2.x + box2.width / 2, box2.y + box2.height / 2);
    }
    expect(await getRotateY()).toBeLessThan(-2);
    await expect(page.locator(".day li button small").nth(2)).toHaveText(
      "Saved on the phone",
    );
    await expect(page.locator(".ofl")).toHaveText("Offline, 1 waiting");

    // Also verify clicking works with a positive rotateY tilt (pointer right of center)
    await page.mouse.move(vp.width - 20, vp.height * 0.65);
    await expect.poll(getRotateY, { timeout: 20_000 }).toBeGreaterThan(3);
    const posHit = await page.evaluate(() => {
      const b = document.querySelectorAll(".day li button")[3];
      const r = b.getBoundingClientRect();
      return b.contains(
        document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2),
      );
    });
    expect(posHit).toBe(true);
    const dayBtn3 = page.locator(".day li button").nth(3);
    const box3 = await dayBtn3.boundingBox();
    expect(box3).not.toBeNull();
    if (box3) {
      await page.mouse.click(box3.x + box3.width / 2, box3.y + box3.height / 2);
    }
    expect(await getRotateY()).toBeGreaterThan(2);
    await expect(page.locator(".day li button small").nth(3)).toHaveText(
      "Saved on the phone",
    );
    await expect(page.locator(".ofl")).toHaveText("Offline, 2 waiting");

    await page.locator('.cb[data-j="1"]').click();
    await expect(page.locator(".ofl")).toHaveText("2 sent");
    await expect(page.locator(".day li button small").nth(2)).toHaveText(
      "Sent",
    );
    await expect(page.locator(".day li button small").nth(3)).toHaveText(
      "Sent",
    );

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
    expect(await page.locator('[data-l], .door[data-d="1"] .pk').count()).toBe(
      0,
    );
    const labLinks = page.locator('#shelf .door[data-d="1"] a.en');
    await expect(labLinks).toHaveCount(2);
    await expect(labLinks.nth(0)).toHaveAttribute(
      "href",
      "https://homelab.athurium.com",
    );
    await expect(labLinks.nth(0)).toContainText("homelab.athurium.com");
    await expect(labLinks.nth(0)).toHaveAttribute("target", "_blank");
    await expect(labLinks.nth(0)).toHaveAttribute("rel", "noopener");
    await expect(labLinks.nth(1)).toHaveAttribute(
      "href",
      "https://live.warisul.com",
    );
    await expect(labLinks.nth(1)).toContainText("See what's running");
    await expect(labLinks.nth(1)).toContainText("live.warisul.com");
    await expect(labLinks.nth(1)).toHaveAttribute("target", "_blank");
    await expect(labLinks.nth(1)).toHaveAttribute("rel", "noopener");
    const bladeMeta = await page.evaluate(() => {
      const links = [
        ...document.querySelectorAll<HTMLElement>('.door[data-d="1"] a.en'),
      ];
      const deco = [
        ...document.querySelectorAll<HTMLElement>(
          '.door[data-d="1"] .rk-vents, .door[data-d="1"] .rk-bar, .door[data-d="1"] .rk-bar-sm, .door[data-d="1"] .rk-dot',
        ),
      ];
      return {
        heights: links.map((l) => l.getBoundingClientRect().height),
        arrows: links.map(
          (l) =>
            l
              .querySelector(".rk-key path, .rk-go-sm path")
              ?.getAttribute("d") ?? "",
        ),
        decoHidden: deco.every(
          (el) => el.getAttribute("aria-hidden") === "true",
        ),
        decoAnim: deco.map((el) => getComputedStyle(el).animationName),
      };
    });
    for (const h of bladeMeta.heights) {
      expect(h, "homelab blade min height 44px").toBeGreaterThanOrEqual(44);
    }
    expect(bladeMeta.arrows[0], "primary link uses diagonal arrow").toContain(
      "M4 2h8v2H4z",
    );
    expect(bladeMeta.arrows[1], "both links share diagonal arrow").toBe(
      bladeMeta.arrows[0],
    );
    expect(bladeMeta.decoHidden, "decorative lights hidden from SR").toBe(true);
    for (const anim of bladeMeta.decoAnim) {
      expect(anim, "decorative lights do not blink").toBe("none");
    }

    // Redacted strips
    await goToPos(page, 8.45);
    const firstStrip = page.locator(".rd").first();
    await expect(firstStrip).toBeVisible();
    await firstStrip.click();
    await expect(firstStrip).toHaveClass(/\bup\b/);

    tracker.assertClean();
  });

  test("Today-tab clicks work under 3D tilt in short landscape", async ({
    browser,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "Desktop-only viewport check",
    );
    const context = await browser.newContext({
      viewport: { width: 844, height: 390 },
    });
    const page = await context.newPage();
    const tracker = trackErrors(page);
    try {
      await page.goto("/");
      await waitForReady(page, tracker);

      await goToPos(page, 4.4);
      await expect(page.locator(".ofl")).toHaveText("Works offline");
      await expect
        .poll(
          async () =>
            (await page.locator(".day li").first().boundingBox())?.height ?? 0,
        )
        .toBeGreaterThan(25);

      const getRotateY = () =>
        page.evaluate(() => {
          const tf = document.getElementById("phn")?.style.transform ?? "";
          const m = tf.match(/rotateY\(([-\d.]+)deg\)/);
          return m ? Number.parseFloat(m[1]) : 0;
        });

      await page.mouse.move(20, 140);
      await expect.poll(getRotateY, { timeout: 20_000 }).toBeLessThan(-3);
      const negHits = await page.evaluate(() =>
        [...document.querySelectorAll(".day li button")].map((b) => {
          const r = b.getBoundingClientRect();
          return b.contains(
            document.elementFromPoint(
              r.left + r.width / 2,
              r.top + r.height / 2,
            ),
          );
        }),
      );
      expect(negHits).toEqual([true, true, true, true]);
      const btn2 = page.locator(".day li button").nth(2);
      const box2 = await btn2.boundingBox();
      expect(box2).not.toBeNull();
      if (box2) {
        await page.mouse.click(
          box2.x + box2.width / 2,
          box2.y + box2.height / 2,
        );
      }
      expect(await getRotateY()).toBeLessThan(-2);
      await expect(page.locator(".day li button small").nth(2)).toHaveText(
        "Saved on the phone",
      );
      await expect(page.locator(".ofl")).toHaveText("Offline, 1 waiting");

      await page.mouse.move(824, 250);
      await expect.poll(getRotateY, { timeout: 20_000 }).toBeGreaterThan(3);
      const btn3 = page.locator(".day li button").nth(3);
      const box3 = await btn3.boundingBox();
      expect(box3).not.toBeNull();
      if (box3) {
        await page.mouse.click(
          box3.x + box3.width / 2,
          box3.y + box3.height / 2,
        );
      }
      expect(await getRotateY()).toBeGreaterThan(2);
      await expect(page.locator(".day li button small").nth(3)).toHaveText(
        "Saved on the phone",
      );
      await expect(page.locator(".ofl")).toHaveText("Offline, 2 waiting");

      tracker.assertClean();
    } finally {
      await context.close();
    }
  });

  test("homelab blades keep >= 12px gap from roof across 761..1250 x 560..1200", async ({
    browser,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "Desktop-only viewport check",
    );
    const context = await browser.newContext({
      viewport: { width: 900, height: 800 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const tracker = trackErrors(page);
    try {
      await page.goto("/");
      await waitForReady(page, tracker);
      for (const [w, h] of [
        [761, 560],
        [761, 1200],
        [820, 1180],
        [860, 900],
        [890, 900],
        [891, 900],
        [900, 800],
        [940, 1180],
        [1000, 760],
        [1050, 900],
        [1112, 900],
        [1250, 1200],
      ] as const) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(200);
        const res = await page.evaluate(() => {
          const win = window as unknown as {
            HZ: {
              y: (p: number) => number;
              draw: (t: number) => void;
              Z: number;
              G: { at: (x: number, y: number, z: number) => number[] | null };
            };
          };
          const roofPts: Array<[number, number, number]> = [];
          for (let i = 0; i < 4; i++) {
            const cy = 9.65 + i * 0.55;
            const sx = 8.6 - i * 2.1;
            const sy = 0.28;
            const sz = 3.7 - i * 0.3;
            for (const dx of [-sx, sx]) {
              for (const dy of [-sy, sy]) {
                for (const dz of [-sz, sz]) {
                  roofPts.push([dx, cy + dy, 10.2 + dz]);
                }
              }
            }
          }
          const roofLAt = (p: number) => {
            scrollTo({ top: win.HZ.y(p), behavior: "instant" });
            win.HZ.draw(9000);
            let ml = 1e9;
            for (const [x, y, z] of roofPts) {
              const q = win.HZ.G.at(24 + x, y, z);
              if (q && q[0] * win.HZ.Z < ml) ml = q[0] * win.HZ.Z;
            }
            return ml;
          };
          const gaps: number[] = [];
          const links = [
            ...document.querySelectorAll<HTMLElement>('.door[data-d="1"] a.en'),
          ];
          const textIssues: string[] = [];
          for (const p of [9.7, 9.79]) {
            const roofL = roofLAt(p);
            const maxVisR = Math.max(
              ...links.map((el) => el.getBoundingClientRect().right + 4),
            );
            gaps.push(roofL - maxVisR);
          }
          roofLAt(9.7);
          for (const [i, el] of links.entries()) {
            const lbl = el.querySelector(".rk-label");
            const sm = el.querySelector("small");
            const vents = el.querySelector(".rk-vents");
            const stopEl =
              vents && getComputedStyle(vents).display !== "none"
                ? vents
                : el.querySelector(".rk-key, .rk-go-sm");
            if (!lbl || !sm || !stopEl) continue;
            const lr = lbl.getBoundingClientRect();
            const sr = sm.getBoundingClientRect();
            const sameRow =
              Math.min(lr.bottom, sr.bottom) - Math.max(lr.top, sr.top) > 1;
            const gap = sameRow ? sr.left - lr.right : sr.top - lr.bottom;
            if (gap < 0.5) textIssues.push(`link${i}:gap=${gap.toFixed(1)}`);
            const rg1 = document.createRange();
            rg1.selectNodeContents(lbl);
            const rg2 = document.createRange();
            rg2.selectNodeContents(sm);
            const stopL = stopEl.getBoundingClientRect().left;
            const maxTextR = Math.max(
              rg1.getBoundingClientRect().right,
              rg2.getBoundingClientRect().right,
            );
            if (maxTextR > stopL - 2) {
              textIssues.push(
                `link${i}:right=${(stopL - maxTextR).toFixed(1)}`,
              );
            }
          }
          return { gap97: gaps[0], gap979: gaps[1], textIssues };
        });
        expect(res.gap97, `${w}x${h} @9.7 gap >= 12px`).toBeGreaterThanOrEqual(
          12,
        );
        expect(
          res.gap979,
          `${w}x${h} @9.79 gap >= 12px`,
        ).toBeGreaterThanOrEqual(12);
        expect(res.textIssues, `${w}x${h} label/address clearance`).toEqual([]);
      }
      tracker.assertClean();
    } finally {
      await context.close();
    }
  });

  test("Workshop B1 design, notes, crane clearance, and no-JS line (#167)", async ({
    browser,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "Desktop-only multi-viewport check",
    );
    test.setTimeout(120_000);
    const notes = [
      "Complete and documented.",
      "Core works, edges still rough.",
      "Early prototype, pieces missing.",
      "Paused or archived for reference.",
    ];

    // No-JS fallback carries the new line of text.
    const noJsCtx = await browser.newContext({ javaScriptEnabled: false });
    const noJsPage = await noJsCtx.newPage();
    try {
      await noJsPage.goto("/");
      await expect(noJsPage.locator("#shelf")).toContainText(
        "Every project I've started, from shipped to unfinished.",
      );
    } finally {
      await noJsCtx.close();
    }

    const sizes: Array<[number, number]> = [
      [320, 568],
      [360, 640],
      [412, 783],
      [568, 320],
      [667, 375],
      [844, 390],
      [768, 1024],
      [900, 800],
      [1366, 768],
      [2000, 1070],
      [2560, 1371],
    ];
    for (const [w, h] of sizes) {
      const isPhone = w <= 760;
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        hasTouch: isPhone,
        isMobile: isPhone,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);
        await page.evaluate(() => document.fonts?.ready);
        await goToPos(page, 9.24);
        const res = await page.evaluate((notes) => {
          const door = document.querySelector<HTMLElement>(
            '.door[data-d="0"].wk-b1',
          );
          if (!door) throw new Error("missing Workshop B1");
          const pri = door.querySelector<HTMLAnchorElement>(".wk-pri");
          const note = door.querySelector<HTMLElement>(".wk-note");
          const stack = door.querySelector<HTMLElement>(".wk-stack");
          const pks = [...door.querySelectorAll<HTMLButtonElement>(".pk")];
          const leds = [...door.querySelectorAll<HTMLElement>(".wk-led")];
          if (!pri || !note || !stack) throw new Error("missing B1 elements");

          const pksWrap = door.querySelector<HTMLElement>(".pks");
          if (!pksWrap) throw new Error("missing .pks");
          const bare = () => {
            const c = getComputedStyle(note);
            return [c.backgroundColor, c.borderLeftColor].every(
              (v) => v === "rgba(0, 0, 0, 0)",
            );
          };
          const bareAtStart = bare();
          const hs: number[] = [note.getBoundingClientRect().height];
          const tops: number[] = [pksWrap.getBoundingClientRect().top];
          const shown: string[] = [];
          for (let i = 0; i < 4; i++) {
            pks[i].click();
            hs.push(note.getBoundingClientRect().height);
            tops.push(pksWrap.getBoundingClientRect().top);
            shown.push(note.textContent ?? "");
            if (pks[i].getAttribute("aria-pressed") !== "true") {
              throw new Error(`chip ${i} not pressed`);
            }
          }
          pks[3].click();
          const offText = note.textContent ?? "";
          const bareWhenOff = bare();
          const offPressed = pks.every(
            (b) => b.getAttribute("aria-pressed") === "false",
          );
          pks[1].click();

          // Some computers draw these letters a little wider than Chromium here.
          for (const k of pks) k.style.letterSpacing = "0.4px";
          const rowsWide = new Set(pks.map((k) => k.offsetTop)).size;
          for (const k of pks) k.style.letterSpacing = "";

          const priR = pri.getBoundingClientRect();
          const stackR = stack.getBoundingClientRect();
          const noteR = note.getBoundingClientRect();
          const pkRs = pks.map((b) => b.getBoundingClientRect());
          let pkOverlap = false;
          for (let i = 0; i < pkRs.length; i++) {
            for (let j = i + 1; j < pkRs.length; j++) {
              const a = pkRs[i];
              const b = pkRs[j];
              if (
                a.left < b.right &&
                a.right > b.left &&
                a.top < b.bottom &&
                a.bottom > b.top
              ) {
                pkOverlap = true;
              }
            }
          }
          const hdrB = Math.max(
            ...[
              ...document.querySelectorAll(
                "header .brand, header #dial, header .go",
              ),
            ].map((el) => el.getBoundingClientRect().bottom),
          );
          const alphaMatch =
            getComputedStyle(note).backgroundColor.match(/[\d.]+\)$/);
          const noteAlpha = alphaMatch ? parseFloat(alphaMatch[0]) : 1;
          const h2 = door.querySelector<HTMLElement>("h2");
          const h2R = h2 ? h2.getBoundingClientRect() : priR;
          return {
            hasBays: door.querySelectorAll(".wk-bays").length,
            line: door.querySelector("p")?.textContent ?? "",
            btnText: pri.querySelector(".rk-label")?.textContent ?? "",
            btnHref: pri.getAttribute("href"),
            btnTarget: pri.getAttribute("target"),
            prompt: door.querySelector(".wk-pr")?.textContent ?? "",
            ariaLive: note.getAttribute("aria-live"),
            noteBr: getComputedStyle(note).borderRadius,
            ledBr: leds.map((l) => getComputedStyle(l).borderRadius),
            noteAlpha,
            noteW: noteR.width,
            stackW: stackR.width,
            sameH: new Set(hs.map((v) => Math.round(v))).size === 1,
            sameTop: new Set(tops.map((v) => Math.round(v))).size === 1,
            shown,
            offText,
            offPressed,
            bareAtStart,
            bareWhenOff,
            rowsWide,
            priH: priR.height,
            pkMinH: Math.min(...pkRs.map((r) => r.height)),
            pkOverlap,
            hdrGap: h2R.top - hdrB,
            outOfEdge:
              stackR.left < 0 ||
              stackR.right > innerWidth ||
              noteR.bottom > innerHeight,
            overflowX: document.documentElement.scrollWidth > innerWidth,
            matchesNotes: shown.every((t, i) => t === notes[i]),
          };
        }, notes);

        const label = `${w}x${h}`;
        expect(res.hasBays, `${label}: bar icon removed`).toBe(0);
        expect(res.line, `${label}: Workshop copy`).toBe(
          "Every project I've started, from shipped to unfinished.",
        );
        expect(res.btnText, `${label}: button label`).toBe(
          "Browse the workshop",
        );
        expect(res.btnHref).toBe("https://projects.warisul.com/");
        expect(res.btnTarget).toBe("_blank");
        expect(res.prompt).toBe("Highlight a stage on the pier");
        expect(res.ariaLive).toBe("polite");
        expect(res.noteBr, `${label}: note border-radius`).toBe("0px");
        expect(
          res.ledBr.every((b) => b === "0px"),
          `${label}: LED dots stay square`,
        ).toBe(true);
        expect(
          res.noteAlpha,
          `${label}: dark backing over horizon`,
        ).toBeGreaterThanOrEqual(0.88);
        expect(
          Math.abs(res.noteW - res.stackW),
          `${label}: note matches stack width`,
        ).toBeLessThanOrEqual(1);
        expect(res.sameH, `${label}: note height never jumps`).toBe(true);
        expect(res.sameTop, `${label}: chips never jump`).toBe(true);
        expect(res.matchesNotes, `${label}: stage notes match`).toBe(true);
        expect(res.offText, `${label}: toggle off clears note`).toBe("");
        expect(res.offPressed, `${label}: toggle off unpresses chips`).toBe(
          true,
        );
        expect(res.bareAtStart, `${label}: no empty note at first`).toBe(true);
        expect(res.bareWhenOff, `${label}: no empty note when off`).toBe(true);
        if (h >= 506 && w >= 400) {
          expect(res.rowsWide, `${label}: four states on one line`).toBe(1);
        }
        expect(res.priH, `${label}: primary >= 44px`).toBeGreaterThanOrEqual(
          44,
        );
        expect(res.pkMinH, `${label}: chips >= 44px`).toBeGreaterThanOrEqual(
          44,
        );
        expect(res.pkOverlap, `${label}: chips do not overlap`).toBe(false);
        expect(res.hdrGap, `${label}: clears header`).toBeGreaterThanOrEqual(0);
        expect(res.outOfEdge, `${label}: stays within viewport`).toBe(false);
        expect(res.overflowX, `${label}: no horizontal overflow`).toBe(false);

        if (w === 1366) {
          await page.locator('.door[data-d="0"] .wk-pri').focus();
          const outline = await page
            .locator('.door[data-d="0"] .wk-pri')
            .evaluate((el) => getComputedStyle(el).outlineStyle);
          expect(outline, "focus ring visible on button").not.toBe("none");
        }
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }

    // Crane post clearance >= 12px across 761..2560px
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    try {
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      for (const [w, h] of [
        [761, 768],
        [844, 390],
        [900, 800],
        [1024, 768],
        [1200, 800],
        [1250, 800],
        [1280, 720],
        [1280, 800],
        [1366, 768],
        [1440, 900],
        [1520, 900],
        [1600, 900],
        [1920, 1080],
        [2000, 1070],
        [2560, 1371],
        [2560, 1440],
      ] as const) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForFunction(
          ([tw, th]) =>
            document.documentElement.clientWidth === tw &&
            window.innerHeight === th,
          [w, h],
        );
        await page.waitForTimeout(160);
        await goToPos(page, 9.24);
        const gap = await page.evaluate(() => {
          const w = window as unknown as {
            HZ: {
              Z: number;
              G: { at: (x: number, y: number, z: number) => number[] | null };
            };
          };
          const pri = document
            .querySelector('.door[data-d="0"] .wk-pri')
            ?.getBoundingClientRect();
          if (!pri) throw new Error("missing .wk-pri");
          let postL = Infinity;
          let postT = Infinity;
          for (const z of [2.7, 15.3]) {
            for (const dx of [-12.36, -12.04]) {
              for (const y of [0.9, 5.8, 10.76]) {
                const pt = w.HZ.G.at(-24 + dx, y, z);
                if (!pt) continue;
                if (pt[0] * w.HZ.Z < postL) postL = pt[0] * w.HZ.Z;
                if (pt[1] * w.HZ.Z < postT) postT = pt[1] * w.HZ.Z;
              }
            }
          }
          return Math.max(postL - (pri.right + 4), postT - (pri.bottom + 5));
        });
        expect(
          gap,
          `${w}x${h}: button gap to crane post`,
        ).toBeGreaterThanOrEqual(12);
      }
      tracker.assertClean();
    } finally {
      await ctx.close();
    }
  });
});
