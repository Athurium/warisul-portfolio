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

  test("keeps the sky drawing clear of text and buttons in game and talk scenes", async ({
    page,
  }, testInfo) => {
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await goToPos(page, 5.4);

    const box = await page.locator("#pad").boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;

    // Draw 6 vertical strokes filling the pad edge-to-edge (worst case)
    for (let k = 0; k < 6; k++) {
      const x = box.x + 8 + ((box.width - 16) * k) / 5;
      await page.mouse.move(x, box.y + 4);
      await page.mouse.down();
      await page.mouse.move(x, box.y + box.height - 4, { steps: 6 });
      await page.mouse.up();
    }

    const getDrawRect = async () =>
      page.evaluate(() => {
        const w = window as unknown as {
          HZ: {
            s: {
              sk: unknown;
              skBox: [number, number, number, number] | null;
              skA: [number, number] | null;
            };
          };
        };
        const sb = w.HZ.s.skBox;
        const a = w.HZ.s.skA ?? [1, 1];
        if (!w.HZ.s.sk || !sb || sb[3] <= 0) return null;
        const hw = (sb[2] * innerHeight * a[0]) / 2;
        const hh = (sb[2] * innerHeight * a[1]) / 2;
        const cx = sb[0] * innerWidth;
        const cy = sb[1] * innerHeight;
        return {
          sb,
          left: cx - hw,
          top: cy - hh,
          right: cx + hw,
          bottom: cy + hh,
        };
      });

    const overlaps = (
      a: { left: number; top: number; right: number; bottom: number },
      b: { left: number; top: number; right: number; bottom: number },
    ) =>
      a.left < b.right &&
      a.right > b.left &&
      a.top < b.bottom &&
      a.bottom > b.top;

    // Check game scene at 5.4 and 5.6
    for (const pos of [5.4, 5.6]) {
      await goToPos(page, pos);
      const drawRect = await getDrawRect();
      expect(drawRect).not.toBeNull();
      if (!drawRect) return;

      for (const sel of ["#gm", "#clr", "#nw"]) {
        const r = await page.locator(sel).boundingBox();
        if (!r) continue;
        expect(
          overlaps(drawRect, {
            left: r.x,
            top: r.y,
            right: r.x + r.width,
            bottom: r.y + r.height,
          }),
          `sky drawing should not overlap ${sel} at pos ${pos}`,
        ).toBe(false);
      }

      if (testInfo.project.name === "phone") {
        const drwR = await page.locator("#drw").boundingBox();
        expect(drwR).not.toBeNull();
        if (drwR) {
          expect(
            overlaps(drawRect, {
              left: drwR.x,
              top: drwR.y,
              right: drwR.x + drwR.width,
              bottom: drwR.y + drwR.height,
            }),
            `sky drawing should not overlap #drw at pos ${pos}`,
          ).toBe(false);
        }
      } else {
        expect(drawRect.sb).toEqual([0.6, 0.24, 0.24, 1]);
      }

      // The drawing's dots glide to their places from the previous flock
      // positions. On slow machines they may still be crossing the sky, so
      // wait until they have stopped moving before checking they clear the UI.
      await page.evaluate(async () => {
        const w = window as unknown as {
          HZ: {
            draw: (t: number) => void;
            G: { nb: number; B: Float32Array };
          };
        };
        const visible = () => {
          const out: number[] = [];
          const { nb, B } = w.HZ.G;
          for (let i = 0; i < nb; i++) {
            const o = i * 12;
            if (Math.abs(B[o + 2] - 70) < 0.05) continue;
            out.push(B[o], B[o + 1], B[o + 2]);
          }
          return out;
        };
        let prev = visible();
        const start = performance.now();
        while (performance.now() - start < 20_000) {
          await new Promise((r) => requestAnimationFrame(r));
          w.HZ.draw(performance.now());
          const cur = visible();
          let max = cur.length === prev.length ? 0 : Infinity;
          if (cur.length === prev.length) {
            for (let k = 0; k < cur.length; k++)
              max = Math.max(max, Math.abs(cur[k] - prev[k]));
          }
          prev = cur;
          if (max < 0.02) return;
        }
        throw new Error("drawing dots did not settle");
      });

      // Check actual projected particles (catches WD.dry/flock teleporting onto text/buttons)
      const hitCounts = await page.evaluate(async () => {
        const sels = ["#gm", "#clr", "#nw", "#drw"];
        const rects = sels
          .map((s) => {
            const el = document.querySelector(s);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0
              ? { s, l: r.left, t: r.top, r: r.right, b: r.bottom }
              : null;
          })
          .filter(Boolean) as Array<{
          s: string;
          l: number;
          t: number;
          r: number;
          b: number;
        }>;
        const w = window as unknown as {
          HZ: {
            Z: number;
            draw: (t: number) => void;
            G: {
              nb: number;
              B: Float32Array;
              at: (x: number, y: number, z: number) => number[] | null;
            };
          };
        };
        const hits: Record<string, number> = {};
        for (let f = 0; f < 6; f++) {
          await new Promise((r) => requestAnimationFrame(r));
          w.HZ.draw(performance.now());
          const { G, Z } = w.HZ;
          for (let i = 0; i < G.nb; i++) {
            const o = i * 12;
            // Skip ambient background stars (fixed at z=70 in F.stars)
            if (Math.abs(G.B[o + 2] - 70) < 0.05) continue;
            const pt = G.at(G.B[o], G.B[o + 1], G.B[o + 2]);
            if (!pt) continue;
            const x = pt[0] * Z;
            const y = pt[1] * Z;
            for (const r of rects) {
              if (x >= r.l && x <= r.r && y >= r.t && y <= r.b) {
                hits[r.s] = (hits[r.s] ?? 0) + 1;
              }
            }
          }
        }
        return hits;
      });
      expect(hitCounts, `rendered particles hit UI at pos ${pos}`).toEqual({});
    }

    // Check talk scene at 10.95
    await goToPos(page, 10.95);
    const talkRect = await getDrawRect();
    expect(talkRect).not.toBeNull();
    if (!talkRect) return;

    for (const sel of ["#note", "#send", "#tk footer"]) {
      const r = await page.locator(sel).boundingBox();
      if (!r) continue;
      expect(
        overlaps(talkRect, {
          left: r.x,
          top: r.y,
          right: r.x + r.width,
          bottom: r.y + r.height,
        }),
        `sky drawing should not overlap ${sel} at pos 10.95`,
      ).toBe(false);
    }

    if (testInfo.project.name === "desktop") {
      expect(talkRect.sb).toEqual([0.6, 0.24, 0.24, 1]);
    }

    // Clear the sky removes the drawing everywhere
    await goToPos(page, 5.4);
    await page.locator("#clr").click();
    await expect
      .poll(async () =>
        page.evaluate(
          () => (window as unknown as { HZ: { s: { sk: unknown } } }).HZ.s.sk,
        ),
      )
      .toBeNull();
    await goToPos(page, 10.95);
    expect(await getDrawRect()).toBeNull();

    tracker.assertClean();
  });

  test("keeps the sky drawing clear after Copy my message and Keep this sunrise", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "phone viewport test");

    const tracker = trackErrors(page);
    await page.emulateMedia({ reducedMotion: "reduce" });

    const overlaps = (
      a: { left: number; top: number; right: number; bottom: number },
      b: { left: number; top: number; right: number; bottom: number },
    ) =>
      a.left < b.right &&
      a.right > b.left &&
      a.top < b.bottom &&
      a.bottom > b.top;

    for (const [w, h] of [
      [320, 568],
      [390, 844],
      [412, 783],
      [667, 375],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/");
      await waitForReady(page, tracker);
      await goToPos(page, 5.4);

      const box = await page.locator("#pad").boundingBox();
      expect(box).not.toBeNull();
      if (!box) return;

      // Worst-case full-pad drawing
      for (let k = 0; k < 6; k++) {
        const x = box.x + 8 + ((box.width - 16) * k) / 5;
        await page.mouse.move(x, box.y + 4);
        await page.mouse.down();
        await page.mouse.move(x, box.y + box.height - 4, { steps: 5 });
        await page.mouse.up();
      }

      await goToPos(page, 10.95);

      const checkTalkClear = async (label: string) => {
        const drawRect = await page.evaluate(() => {
          const w = window as unknown as {
            HZ: {
              s: {
                sk: unknown;
                skBox: [number, number, number, number] | null;
                skA: [number, number] | null;
              };
            };
          };
          const sb = w.HZ.s.skBox;
          const a = w.HZ.s.skA ?? [1, 1];
          if (!w.HZ.s.sk || !sb || sb[3] <= 0) return null;
          const hw = (sb[2] * innerHeight * a[0]) / 2;
          const hh = (sb[2] * innerHeight * a[1]) / 2;
          const cx = sb[0] * innerWidth;
          const cy = sb[1] * innerHeight;
          return {
            left: cx - hw,
            top: cy - hh,
            right: cx + hw,
            bottom: cy + hh,
          };
        });
        if (!drawRect) return; // faded out because no free sky

        const rects = await page.evaluate(() => {
          const out: Array<{
            name: string;
            left: number;
            top: number;
            right: number;
            bottom: number;
          }> = [];
          for (const sel of [
            "#note",
            "#send",
            "#pic",
            "#again",
            "#tk footer",
          ]) {
            const el = document.querySelector(sel);
            if (!el) continue;
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) {
              out.push({
                name: sel,
                left: r.left,
                top: r.top,
                right: r.right,
                bottom: r.bottom,
              });
            }
          }
          const h2 = document.querySelector("#tk h2");
          if (h2) {
            const rg = document.createRange();
            rg.selectNodeContents(h2);
            const r = rg.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) {
              out.push({
                name: "#tk h2 text",
                left: r.left,
                top: r.top,
                right: r.right,
                bottom: r.bottom,
              });
            }
          }
          return out;
        });

        for (const r of rects) {
          expect(
            overlaps(drawRect, r),
            `${w}x${h} ${label}: drawing overlaps ${r.name}`,
          ).toBe(false);
        }
      };

      // State 1: after click, before #keep appears (#note wraps to 2 lines, pushing #send down)
      await page.evaluate(() => {
        const note = document.querySelector("#note");
        if (note) {
          note.innerHTML =
            'Your message is copied. Send it to <a href="mailto:contact@warisul.com">contact@warisul.com</a>.';
        }
      });
      await page.waitForTimeout(80);
      await checkTalkClear("note-wrapped-before-keep");

      // State 2: click #send so #keep.on appears immediately under reduced motion
      await page.locator("#send").click();
      await expect(page.locator("#keep")).toHaveClass(/on/);
      await page.waitForTimeout(80);
      await checkTalkClear("with-keep");
    }

    tracker.assertClean();
  });

  test("keeps the sky drawing clear after growing phone height by 56px without reload", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "phone viewport test");

    const tracker = trackErrors(page);
    await page.setViewportSize({ width: 412, height: 783 });
    await page.goto("/");
    await waitForReady(page, tracker);
    await goToPos(page, 5.4);

    const box = await page.locator("#pad").boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;

    // Draw 6 vertical strokes filling the pad edge-to-edge
    for (let k = 0; k < 6; k++) {
      const x = box.x + 8 + ((box.width - 16) * k) / 5;
      await page.mouse.move(x, box.y + 4);
      await page.mouse.down();
      await page.mouse.move(x, box.y + box.height - 4, { steps: 6 });
      await page.mouse.up();
    }

    // Grow height by 56 px without reloading (e.g. mobile address bar hiding)
    await page.setViewportSize({ width: 412, height: 839 });
    await page.waitForFunction(() => window.innerHeight === 839);
    await page.waitForTimeout(300);

    const getDrawRect = async () =>
      page.evaluate(() => {
        const w = window as unknown as {
          HZ: {
            s: {
              sk: unknown;
              skBox: [number, number, number, number] | null;
              skA: [number, number] | null;
            };
          };
        };
        const sb = w.HZ.s.skBox;
        const a = w.HZ.s.skA ?? [1, 1];
        if (!w.HZ.s.sk || !sb || sb[3] <= 0) return null;
        const hw = (sb[2] * innerHeight * a[0]) / 2;
        const hh = (sb[2] * innerHeight * a[1]) / 2;
        const cx = sb[0] * innerWidth;
        const cy = sb[1] * innerHeight;
        return {
          left: cx - hw,
          top: cy - hh,
          right: cx + hw,
          bottom: cy + hh,
        };
      });

    const overlaps = (
      a: { left: number; top: number; right: number; bottom: number },
      b: { left: number; top: number; right: number; bottom: number },
    ) =>
      a.left < b.right &&
      a.right > b.left &&
      a.top < b.bottom &&
      a.bottom > b.top;

    // Game scene (5.4 and 5.6): clear of #gm, #clr, #nw, #drw
    for (const pos of [5.4, 5.6]) {
      await goToPos(page, pos);
      const drawRect = await getDrawRect();
      expect(drawRect).not.toBeNull();
      if (!drawRect) return;
      for (const sel of ["#gm", "#clr", "#nw", "#drw"]) {
        const r = await page.locator(sel).boundingBox();
        if (!r) continue;
        expect(
          overlaps(drawRect, {
            left: r.x,
            top: r.y,
            right: r.x + r.width,
            bottom: r.y + r.height,
          }),
          `sky drawing should not overlap ${sel} at pos ${pos} after 56px height growth`,
        ).toBe(false);
      }
    }

    // Last section (10.95): clear of #note, #send, #tk footer
    await goToPos(page, 10.95);
    const talkRect = await getDrawRect();
    expect(talkRect).not.toBeNull();
    if (!talkRect) return;
    for (const sel of ["#note", "#send", "#tk footer"]) {
      const r = await page.locator(sel).boundingBox();
      if (!r) continue;
      expect(
        overlaps(talkRect, {
          left: r.x,
          top: r.y,
          right: r.x + r.width,
          bottom: r.y + r.height,
        }),
        `sky drawing should not overlap ${sel} at pos 10.95 after 56px height growth`,
      ).toBe(false);
    }

    tracker.assertClean();
  });
});
