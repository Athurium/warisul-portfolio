import { expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

/**
 * The demo phone's status bar takes its time from the page's own clock
 * (`#dial text`) and the drawing scene's quiet stretch was cut on phones, so
 * both are checked against the story positions map (`HZ.y`).
 */

const PHONE = { width: 412, height: 783 };
const POSITIONS = [4.3, 4.4, 4.7, 4.9, 4.95];

/** The phone demo is at rest inside this part of section 4. */
const PHONE_SIZES: Array<[number, number]> = [
  [320, 568],
  [360, 800],
  [390, 844],
  [412, 783],
  [568, 320],
  [640, 360],
  [667, 375],
  [720, 450],
  [740, 360],
  [768, 1024],
  [844, 390],
  [932, 430],
  [1366, 501],
  [1366, 768],
  [1920, 1080],
];

async function readClocks(page: Page) {
  return page.evaluate(() => {
    const text = (el: Element | null) => (el?.textContent ?? "").trim();
    return {
      page: text(document.querySelector("#dial text")),
      spoken:
        document.querySelector("#dial")?.getAttribute("aria-valuetext") ?? "",
      phone: text(document.querySelector(".sbr > span")),
    };
  });
}

/** WCAG contrast ratio of two `rgb()` colours, 1 to 21. */
function contrast(a: string, b: string): number {
  const lum = (css: string) => {
    const [r, g, bl] = (css.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const f = (v: number) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl);
  };
  const l1 = lum(a);
  const l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test.describe("demo phone clock (#125)", () => {
  test("the phone shows the page's own time at five positions", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: PHONE,
      isMobile: true,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    try {
      await page.goto("/");
      await waitForReady(page, tracker);

      for (const pos of POSITIONS) {
        await goToPos(page, pos);
        const clock = await readClocks(page);
        const short = clock.page.replace(/ [AP]M$/, "");
        expect(clock.page, `pos ${pos}: the page clock has a time`).toMatch(
          /^\d{1,2}:\d{2} [AP]M$/,
        );
        expect(
          clock.phone,
          `pos ${pos}: phone time matches the page clock`,
        ).toBe(short);
        expect(clock.phone, `pos ${pos}: a phone leaves out AM and PM`).toMatch(
          /^([1-9]|1[0-2]):[0-5]\d$/,
        );
        expect(
          clock.spoken,
          `pos ${pos}: the dial still speaks AM and PM`,
        ).toBe(clock.page);
      }

      // Tapping the phone's tabs must not leave the bar behind.
      await goToPos(page, 4.4);
      for (const tab of [1, 2, 0]) {
        await page.locator(`.tb button[data-k="${tab}"]`).tap();
        await page.waitForTimeout(120);
        const clock = await readClocks(page);
        expect(clock.phone, `after tapping tab ${tab}: phone time`).toBe(
          clock.page.replace(/ [AP]M$/, ""),
        );
      }

      tracker.assertClean();
    } finally {
      await ctx.close();
    }
  });

  test("the home screen shows a readable status bar with the time", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: PHONE,
      isMobile: true,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    try {
      await page.goto("/");
      await waitForReady(page, tracker);
      await goToPos(page, 4.95);

      const bar = await page.evaluate(() => {
        const must = <T extends Element>(el: T | null): T => {
          if (!el) throw new Error("missing element");
          return el;
        };
        const rect = (el: Element) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        };
        const clock = must(document.querySelector(".sbr > span"));
        const home = must(document.querySelector(".hms"));
        const scr = must(document.querySelector("#scr"));
        const cr = rect(clock);
        const hit = document.elementFromPoint(
          (cr.left + cr.right) / 2,
          (cr.top + cr.bottom) / 2,
        );
        const battery = [...document.querySelectorAll(".sbr svg > rect")]
          .map(rect)
          .filter((r) => r.right - r.left > 1 && r.bottom - r.top > 1);
        const signal = must(document.querySelector("#sig"));
        return {
          homeShown: Number(getComputedStyle(home).opacity) > 0.99,
          text: (clock.textContent ?? "").trim(),
          colour: getComputedStyle(clock).color,
          background: getComputedStyle(home).backgroundColor,
          onTop: Boolean(hit && (hit === clock || clock.contains(hit))),
          clockSize: cr.right - cr.left,
          clockInside:
            cr.left >= rect(scr).left - 1 &&
            cr.right <= rect(scr).right + 1 &&
            cr.top >= rect(scr).top - 1,
          battery: battery.length,
          signalShown: getComputedStyle(signal).opacity !== "0",
        };
      });

      expect(bar.homeShown, "home screen is up").toBe(true);
      expect(bar.text, "home screen time").toMatch(/^([1-9]|1[0-2]):[0-5]\d$/);
      expect(bar.onTop, "the home screen does not cover the time").toBe(true);
      expect(bar.clockSize, "the time has room").toBeGreaterThan(10);
      expect(bar.clockInside, "the time sits inside the screen").toBe(true);
      expect(bar.battery, "the battery is drawn").toBeGreaterThan(0);
      expect(bar.signalShown, "the signal is drawn").toBe(true);
      expect(
        contrast(bar.colour, bar.background),
        "time on the light blue home screen",
      ).toBeGreaterThan(4.5);

      tracker.assertClean();
    } finally {
      await ctx.close();
    }
  });

  test("the longest times fit beside the camera cutout at every size", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, height] of PHONE_SIZES) {
      const label = `${width}x${height}`;
      const ctx = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);
        await goToPos(page, 4.4);

        const rows = await page.evaluate(() => {
          const must = <T extends Element>(el: T | null): T => {
            if (!el) throw new Error("missing element");
            return el;
          };
          const span = must(
            document.querySelector<HTMLSpanElement>(".sbr > span"),
          );
          const island = must(document.querySelector(".isl"));
          const scr = must(document.querySelector("#scr"));
          const cs = getComputedStyle(span);
          const base = Number.parseFloat(cs.fontSize);
          const out: Array<{
            time: string;
            scale: number;
            gap: number;
            inside: boolean;
            size: string;
          }> = [];
          for (const time of ["12:55", "10:55"]) {
            for (const scale of [1, 1.1]) {
              span.textContent = time;
              // Text drawn 10% larger, as a bigger browser text setting does.
              span.style.fontSize =
                scale === 1 ? "" : `${(base * scale).toFixed(2)}px`;
              const t = span.getBoundingClientRect();
              const i = island.getBoundingClientRect();
              const s = scr.getBoundingClientRect();
              out.push({
                time,
                scale,
                gap: i.left - t.right,
                inside: t.left >= s.left - 0.5 && t.right <= s.right + 0.5,
                size: `${t.width.toFixed(1)}px`,
              });
            }
          }
          span.style.fontSize = "";
          return out;
        });
        for (const row of rows) {
          expect(
            row.gap,
            `${label}: ${row.time} at ${row.scale * 100}% clears the cutout (${row.size})`,
          ).toBeGreaterThanOrEqual(1);
          expect(row.inside, `${label}: ${row.time} stays on the screen`).toBe(
            true,
          );
        }
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });
});

test.describe("drawing scene length (#126)", () => {
  /**
   * The words and the pad are fully opaque between the fade in and the fade
   * out, which is the part where the finished scene stands still. Both edges
   * are found by bisection so the measured stretch does not depend on a step.
   */
  async function readScene(page: Page) {
    return page.evaluate(() => {
      const must = <T extends Element>(el: T | null): T => {
        if (!el) throw new Error("missing element");
        return el;
      };
      const hz = (
        window as unknown as {
          HZ: { y: (p: number) => number; draw: (t: number) => void };
        }
      ).HZ;
      const pad = must(document.querySelector("#padw"));
      const full = (p: number) => {
        scrollTo({ top: hz.y(p), behavior: "instant" });
        hz.draw(9000);
        return Number((pad as HTMLElement).style.opacity) >= 0.999;
      };
      const middle = full(5.5);
      let start = 5.5;
      if (middle) {
        let lo = 5;
        let hi = 5.5; // full(lo) is false, full(hi) is true
        for (let i = 0; i < 22; i++) {
          const mid = (lo + hi) / 2;
          if (full(mid)) hi = mid;
          else lo = mid;
        }
        start = hi;
      }
      let end = 5.5;
      if (middle) {
        let lo = 5.5;
        let hi = 6; // full(lo) is true, full(hi) is false
        for (let i = 0; i < 22; i++) {
          const mid = (lo + hi) / 2;
          if (full(mid)) lo = mid;
          else hi = mid;
        }
        end = lo;
      }
      const sec = must(document.getElementById("game"));
      return {
        middle,
        start,
        end,
        svh: Math.round(
          (sec.getBoundingClientRect().height / innerHeight) * 100,
        ),
        still: hz.y(end) - hz.y(start),
        fadeIn: hz.y(start) - hz.y(5),
        fadeOut: hz.y(6) - hz.y(end),
        height: innerHeight,
      };
    });
  }

  test("the finished scene stands still for about one screen on a phone", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const results: Record<string, Awaited<ReturnType<typeof readScene>>> = {};
    for (const [width, height] of [
      [412, 783],
      [390, 844],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);
        await goToPos(page, 4.4);
        const scene = await readScene(page);
        results[`${width}x${height}`] = scene;
        expect(
          scene.middle,
          `at ${width}x${height}: the pad is fully shown`,
        ).toBe(true);
        if (width === 412) {
          expect(
            scene.still,
            `at ${width}x${height}: the still stretch in px`,
          ).toBeGreaterThanOrEqual(550);
          expect(
            scene.still,
            `at ${width}x${height}: the still stretch in px`,
          ).toBeLessThanOrEqual(650);
        }
        // The fade in and the fade out keep the pace they had before the cut.
        expect(
          scene.fadeIn,
          `at ${width}x${height}: the fade in in px`,
        ).toBeGreaterThan(100);
        expect(
          scene.fadeOut,
          `at ${width}x${height}: the fade out in px`,
        ).toBeGreaterThan(135);
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
    // In proportion on a taller phone: the same share of the viewport.
    const a = results["412x783"];
    const b = results["390x844"];
    expect(
      b.still / a.still,
      "still stretch scales with the viewport",
    ).toBeCloseTo(844 / 783, 1);
  });

  test("desktop keeps the old stretch and the old fades", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewport");
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    try {
      await page.goto("/");
      await waitForReady(page, tracker);
      await goToPos(page, 4.4);
      const scene = await readScene(page);
      expect(scene.svh, "desktop #game height in svh").toBe(190);
      expect(scene.still, "desktop still stretch in px").toBeGreaterThan(1160);
      expect(scene.still, "desktop still stretch in px").toBeLessThan(1215);
      expect(scene.fadeIn, "desktop fade in in px").toBeGreaterThan(110);
      expect(scene.fadeIn, "desktop fade in in px").toBeLessThan(130);
      expect(scene.fadeOut, "desktop fade out in px").toBeGreaterThan(150);
      expect(scene.fadeOut, "desktop fade out in px").toBeLessThan(215);
      tracker.assertClean();
    } finally {
      await ctx.close();
    }
  });
});
