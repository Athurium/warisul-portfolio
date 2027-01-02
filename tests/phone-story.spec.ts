import { expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

const SIZES: ReadonlyArray<[number, number, boolean]> = [
  [360, 640, true],
  [412, 783, true],
  [844, 390, true],
  [768, 1024, false],
  [1366, 768, false],
  [1920, 1080, false],
  [2560, 1371, false],
];

async function readStory(page: Page) {
  return page.evaluate(() => {
    const elOp = (sel: string) => {
      const el = document.querySelector<HTMLElement>(sel);
      if (!el) return 0;
      const cs = getComputedStyle(el);
      return cs.visibility === "hidden" ? 0 : parseFloat(cs.opacity);
    };
    const ofl = document.querySelector<HTMLElement>(".ofl");
    const b0 = document.querySelector<HTMLButtonElement>(".day li button");
    const sm0 = b0?.querySelector("small");
    const sig = document.getElementById("sig");
    const pw = document.getElementById("pw");
    const scr = document.getElementById("scr");
    const hzc = document.querySelector<HTMLElement>(".hzc");
    const ul = document.querySelector<HTMLElement>(".day ul");
    const tb = document.querySelector<HTMLElement>(".tb");
    const rel = (e: HTMLElement | null) => {
      if (!e || !scr) return { t: 0, h: 0 };
      const r = e.getBoundingClientRect();
      const s = scr.getBoundingClientRect();
      return { t: +(r.top - s.top).toFixed(1), h: +r.height.toFixed(1) };
    };
    return {
      pos: (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
      pusOp: elOp(".pus"),
      oflOp: elOp(".ofl"),
      oflText: (ofl?.textContent ?? "").trim(),
      oflSent: Boolean(ofl?.classList.contains("sent")),
      task0Pressed: b0?.getAttribute("aria-pressed") ?? "",
      task0Small: (sm0?.textContent ?? "").trim(),
      sigOp: sig ? parseFloat(sig.style.opacity || "1") : 1,
      pwTop: pw ? pw.getBoundingClientRect().top : 0,
      hzc: rel(hzc),
      ul: rel(ul),
      tb: rel(tb),
      row0: rel(document.querySelector<HTMLElement>(".day li")),
      oflRect: rel(ofl),
    };
  });
}

test.describe("demo phone automatic offline story (#161)", () => {
  for (const [width, height, mobile] of SIZES) {
    test(`plays forward, backward, by jump, and keeps rows steady at ${width}x${height}`, async ({
      browser,
    }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
      const label = `${width}x${height}`;
      const ctx = await browser.newContext({
        viewport: { width, height },
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);

        // Forward: push -> gap -> Works offline -> auto-tick -> 1 sent -> sink.
        await goToPos(page, 4.33, 0, 0.002);
        const push = await readStory(page);
        expect(push.pusOp, `${label}: push visible`).toBeGreaterThan(0.95);
        expect(push.oflOp, `${label}: offline hidden at push`).toBe(0);
        expect(push.sigOp, `${label}: signal on at push`).toBe(1);
        expect(push.task0Pressed, `${label}: task 0 unticked at push`).toBe(
          "false",
        );

        await goToPos(page, 4.39, 0, 0.002);
        const offline = await readStory(page);
        expect(offline.pusOp, `${label}: push gone`).toBe(0);
        expect(offline.oflOp, `${label}: offline strip shown`).toBe(1);
        expect(offline.oflText, `${label}: Works offline`).toBe(
          "Works offline",
        );
        expect(offline.oflSent, `${label}: offline ink not teal`).toBe(false);
        expect(offline.sigOp, `${label}: signal dimmed`).toBeLessThan(0.3);
        expect(offline.task0Pressed, `${label}: task 0 still unticked`).toBe(
          "false",
        );

        await goToPos(page, 4.412, 0, 0.002);
        const waiting = await readStory(page);
        expect(waiting.oflOp, `${label}: waiting strip shown`).toBe(1);
        expect(waiting.oflText, `${label}: Offline, 1 waiting`).toBe(
          "Offline, 1 waiting",
        );
        expect(waiting.oflSent, `${label}: waiting ink not teal`).toBe(false);
        expect(waiting.sigOp, `${label}: signal still dimmed`).toBeLessThan(
          0.3,
        );
        expect(waiting.task0Pressed, `${label}: task 0 auto-ticked`).toBe(
          "true",
        );
        expect(waiting.task0Small, `${label}: task 0 saved on phone`).toBe(
          "Saved on the phone",
        );

        await goToPos(page, 4.435, 0, 0.002);
        const sent = await readStory(page);
        expect(sent.oflOp, `${label}: sent strip shown`).toBe(1);
        expect(sent.oflText, `${label}: 1 sent`).toBe("1 sent");
        expect(sent.oflSent, `${label}: sent teal class`).toBe(true);
        expect(sent.sigOp, `${label}: signal returned`).toBe(1);
        expect(sent.task0Pressed, `${label}: task 0 stays ticked`).toBe("true");
        expect(sent.task0Small, `${label}: task 0 says Sent`).toBe("Sent");

        // Layout stays completely steady across every step.
        for (const [name, st] of [
          ["offline", offline],
          ["waiting", waiting],
          ["sent", sent],
        ] as const) {
          for (const key of ["hzc", "ul", "tb", "row0", "oflRect"] as const) {
            expect(
              Math.abs(st[key].t - push[key].t),
              `${label} ${name}: ${key} top steady`,
            ).toBeLessThanOrEqual(0.5);
            expect(
              Math.abs(st[key].h - push[key].h),
              `${label} ${name}: ${key} height steady`,
            ).toBeLessThanOrEqual(0.5);
          }
        }

        // Phone begins sinking only after the sent phase.
        await goToPos(page, 4.46, 0, 0.002);
        const sink = await readStory(page);
        expect(sink.pwTop, `${label}: phone sinks after sent`).toBeGreaterThan(
          sent.pwTop + 20,
        );

        // Backward: waiting -> Works offline -> push.
        await goToPos(page, 4.412, 0, 0.002);
        const backWait = await readStory(page);
        expect(backWait.oflText, `${label} back: Offline, 1 waiting`).toBe(
          "Offline, 1 waiting",
        );
        expect(backWait.task0Small, `${label} back: Saved on the phone`).toBe(
          "Saved on the phone",
        );
        expect(backWait.sigOp, `${label} back: signal dim`).toBeLessThan(0.3);

        await goToPos(page, 4.39, 0, 0.002);
        const backOff = await readStory(page);
        expect(backOff.oflText, `${label} back: Works offline`).toBe(
          "Works offline",
        );
        expect(backOff.task0Pressed, `${label} back: task 0 reverted`).toBe(
          "false",
        );
        expect(backOff.task0Small, `${label} back: task 0 text reverted`).toBe(
          "Just came in",
        );

        await goToPos(page, 4.33, 0, 0.002);
        const backPush = await readStory(page);
        expect(backPush.pusOp, `${label} back: push shown`).toBe(1);
        expect(backPush.oflOp, `${label} back: offline hidden`).toBe(0);
        expect(backPush.sigOp, `${label} back: signal on`).toBe(1);

        // Jumping directly to sent (4.435) renders 1 sent with no timers.
        await goToPos(page, 4.435, 0, 0.002);
        const jumped = await readStory(page);
        expect(jumped.oflText, `${label} jump: 1 sent`).toBe("1 sent");
        expect(jumped.task0Small, `${label} jump: Sent`).toBe("Sent");

        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    });
  }

  test("desktop 1366x768 gives each phase >= 2 wheel steps and preserves QR timing", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    try {
      await page.goto("/");
      await waitForReady(page, tracker);

      const spans = await page.evaluate(() => {
        const y = (p: number) =>
          (window as unknown as { HZ: { y: (p: number) => number } }).HZ.y(p);
        return {
          push: y(4.362) - y(4.295),
          worksOff: y(4.401) - y(4.372),
          autoTick: y(4.423) - y(4.401),
          sent1: y(4.446) - y(4.423),
          dip: y(4.47) - y(4.446),
          qr: y(4.71) - y(4.448),
        };
      });
      expect(spans.push, "push >= 200px").toBeGreaterThanOrEqual(200);
      expect(spans.worksOff, "Works offline >= 200px").toBeGreaterThanOrEqual(
        200,
      );
      expect(
        spans.autoTick,
        "Offline, 1 waiting >= 200px",
      ).toBeGreaterThanOrEqual(200);
      expect(spans.sent1, "1 sent >= 200px").toBeGreaterThanOrEqual(200);
      expect(spans.dip, "sink >= 200px").toBeGreaterThanOrEqual(200);
      expect(Math.abs(spans.qr - 2847), "QR scene duration kept").toBeLessThan(
        10,
      );

      tracker.assertClean();
    } finally {
      await ctx.close();
    }
  });

  test("visitor taps win, never double-count, and never show fake sent (#121, #161)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    try {
      await page.goto("/");
      await waitForReady(page, tracker);

      // 1) Visitor ticks task 0 during Works offline -> auto-tick does not double count.
      await goToPos(page, 4.39, 0, 0.002);
      await page.locator(".day li button").nth(0).click();
      expect((await readStory(page)).oflText).toBe("Offline, 1 waiting");
      await goToPos(page, 4.412, 0, 0.002);
      const st1 = await readStory(page);
      expect(st1.oflText, "not double counted").toBe("Offline, 1 waiting");
      expect(st1.task0Small).toBe("Saved on the phone");
      await goToPos(page, 4.435, 0, 0.002);
      expect((await readStory(page)).oflText).toBe("1 sent");

      // 2) Reload: visitor unticks auto-ticked task 0 -> no fake 1 sent on return online.
      await page.reload();
      await waitForReady(page, tracker);
      await goToPos(page, 4.412, 0, 0.002);
      expect((await readStory(page)).oflText).toBe("Offline, 1 waiting");
      await page.locator(".day li button").nth(0).click();
      const afterUntick = await readStory(page);
      expect(afterUntick.oflText, "reverted to Works offline").toBe(
        "Works offline",
      );
      expect(afterUntick.task0Pressed).toBe("false");
      await goToPos(page, 4.435, 0, 0.002);
      const afterReturn = await readStory(page);
      expect(afterReturn.oflOp, "no fake 1 sent after untick").toBe(0);

      // 3) Reload: visitor clicks Offline button during auto-tick -> sends 1 once and wins.
      await page.reload();
      await waitForReady(page, tracker);
      await goToPos(page, 4.412, 0, 0.002);
      expect((await readStory(page)).oflText).toBe("Offline, 1 waiting");
      await page.locator('.cb[data-j="1"]').click();
      const afterToggle = await readStory(page);
      expect(afterToggle.oflText, "manual online sends 1").toBe("1 sent");
      expect(afterToggle.task0Small).toBe("Sent");
      // Toggle offline again with nothing waiting and back -> no fake sent.
      await page.locator('.cb[data-j="1"]').click();
      expect((await readStory(page)).oflText).toBe("Works offline");
      await page.locator('.cb[data-j="1"]').click();
      expect(
        (await readStory(page)).oflOp,
        "no fake sent on empty toggle",
      ).toBe(0);

      // 4) Reload: auto-story is driven by position, not timers (stays showing after 2.2s).
      await page.reload();
      await waitForReady(page, tracker);
      await goToPos(page, 4.435, 0, 0.002);
      expect((await readStory(page)).oflText).toBe("1 sent");
      await page.waitForTimeout(2200);
      expect((await readStory(page)).oflText, "still 1 sent after 2.2s").toBe(
        "1 sent",
      );

      tracker.assertClean();
    } finally {
      await ctx.close();
    }
  });
});
