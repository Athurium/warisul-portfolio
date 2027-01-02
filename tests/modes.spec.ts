import { expect, test } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  assertWebglActive,
  goToPos,
  trackErrors,
  waitForReady,
} from "./helpers";

const SECTIONS = [
  "hello",
  "soft",
  "many",
  "ai",
  "web",
  "apps",
  "game",
  "how",
  "about",
  "nda",
  "shelf",
  "talk",
] as const;

const STOPS: Array<{
  name: string;
  section: (typeof SECTIONS)[number];
  pos: number;
  many?: number;
}> = [
  { name: "Your horizon", section: "hello", pos: 0 },
  { name: "Your idea", section: "hello", pos: 0.86 },
  { name: "Software that fits", section: "soft", pos: 1.42 },
  { name: "A thousand applications", section: "many", pos: 1, many: 0.6 },
  { name: "Systems that learn", section: "ai", pos: 2.42 },
  { name: "What AI can do", section: "ai", pos: 2.83 },
  { name: "Websites", section: "web", pos: 3.6 },
  { name: "Apps", section: "apps", pos: 4.35 },
  { name: "The code you can scan", section: "apps", pos: 4.55 },
  { name: "Draw for the AI", section: "game", pos: 5.4 },
  { name: "A conversation", section: "how", pos: 6.14 },
  { name: "The bridge", section: "how", pos: 6.5 },
  { name: "Handed back to you", section: "how", pos: 6.832 },
  { name: "About me", section: "about", pos: 7.22 },
  { name: "Jobs, as star trails", section: "about", pos: 7.9 },
  { name: "Client work", section: "nda", pos: 8.45 },
  { name: "The Workshop", section: "shelf", pos: 9.24 },
  { name: "The homelab", section: "shelf", pos: 9.7 },
  { name: "Write to me", section: "talk", pos: 10.9 },
];

test.describe("sections, stops, and modes", () => {
  test("every section exists, every stop is reachable, and nothing scrolls sideways", async ({
    page,
  }) => {
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await assertWebglActive(page);

    for (const id of SECTIONS) {
      await expect(page.locator(`main > section#${id}`)).toHaveCount(1);
    }

    // Visit stops from alternating ends so every jump exceeds 2.5*vh and snaps
    // instead of gliding slowly through the damped spring on software WebGL.
    const interleaved = [];
    for (let l = 0, r = STOPS.length - 1; l <= r; l++, r--) {
      interleaved.push(STOPS[l]);
      if (l !== r) interleaved.push(STOPS[r]);
    }

    for (const stop of interleaved) {
      await goToPos(page, stop.pos, stop.many ?? 0);
      await expect(
        page.locator(`section#${stop.section}`),
        `Stop "${stop.name}" should activate #${stop.section}`,
      ).toHaveClass(/live/);
      await assertNoHorizontalOverflow(page);
    }

    tracker.assertClean();
  });

  test("no errors or failed requests in #plain mode", async ({ page }) => {
    const tracker = trackErrors(page);
    await page.goto("/#plain");
    await waitForReady(page, tracker);

    const isCpu = await page.evaluate(
      () => (window as unknown as { HZ: { cpu: boolean } }).HZ.cpu,
    );
    expect(isCpu).toBe(true);

    for (const pos of [0, 1.42, 2.83, 3.6, 4.55, 6.5, 8.45, 9.7, 10.9]) {
      await goToPos(page, pos);
      await assertNoHorizontalOverflow(page);
    }

    tracker.assertClean();
  });

  test("no errors or failed requests with reduced motion", async ({
    browser,
    viewport,
    hasTouch,
  }) => {
    const context = await browser.newContext({
      viewport: viewport ?? undefined,
      hasTouch: hasTouch ?? false,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const tracker = trackErrors(page);

    await page.goto("/");
    await waitForReady(page, tracker);
    await assertWebglActive(page);

    for (const stop of STOPS) {
      await goToPos(page, stop.pos, stop.many ?? 0);
      await expect(page.locator(`section#${stop.section}`)).toHaveClass(/live/);
      await assertNoHorizontalOverflow(page);
    }

    tracker.assertClean();
    await context.close();
  });
});
