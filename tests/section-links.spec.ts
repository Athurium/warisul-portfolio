import { expect, type Page, test } from "@playwright/test";
import { trackErrors, waitForReady } from "./helpers";

/**
 * A section link must land where the entry for that section in "See all"
 * lands, because that is where the scene has settled and its words are up.
 * The numbers are the positions of the first matching entry in the page's own
 * `MAP` list (`src/engine/page.js`): section index plus the stop inside it.
 */
const STOPS = [
  { id: "hello", pos: 0, probe: "#hint" },
  { id: "soft", pos: 1.42, probe: '#soft .note[data-b="1"] h3' },
  { id: "ai", pos: 2.42, probe: '#ai .note[data-b="1"] h3' },
  { id: "web", pos: 3.6, probe: "#fr .in .pill b" },
  { id: "apps", pos: 4.35, probe: "#co .cb b" },
  { id: "game", pos: 5.4, probe: "#gm h2" },
  { id: "how", pos: 6.14, probe: "#how .how h2" },
  { id: "about", pos: 7.22, probe: "#who h2" },
  { id: "nda", pos: 8.45, probe: "#ndx .l" },
  { id: "shelf", pos: 9.24, probe: "#shelf .door h2" },
  { id: "talk", pos: 10.9, probe: "#tk h2" },
];

function storyPosition(page: Page): Promise<number> {
  return page.evaluate(
    () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
  );
}

/** Waits for the page to settle on the stop and fails with the position it got. */
async function expectStop(
  page: Page,
  stop: { id: string; pos: number },
  label: string,
): Promise<void> {
  await expect
    .poll(() => storyPosition(page), {
      timeout: 20_000,
      message: `${label}: position of #${stop.id}`,
    })
    .toBeCloseTo(stop.pos, 1);
}

/** True when the element is shown, readable and at least partly on screen. */
function showsWords(page: Page, selector: string): Promise<boolean> {
  return page.evaluate((sel) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) return false;
    if (!(el.textContent ?? "").trim()) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    let opacity = 1;
    for (let n: HTMLElement | null = el; n; n = n.parentElement) {
      opacity *= Number(getComputedStyle(n).opacity);
    }
    if (opacity < 0.5) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    if (r.left >= window.innerWidth || r.right <= 0) return false;
    const shown = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    return shown >= Math.min(8, r.height);
  }, selector);
}

async function expectWords(
  page: Page,
  stop: { id: string; probe: string },
  label: string,
): Promise<void> {
  await expect
    .poll(() => showsWords(page, stop.probe), {
      timeout: 20_000,
      message: `${label}: ${stop.probe} shows its words`,
    })
    .toBe(true);
}

async function freshLoad(page: Page, url: string): Promise<void> {
  await page.goto("about:blank");
  await page.goto(url);
  await waitForReady(page);
}

test.describe("section links", () => {
  test("every section link opens on its words on first load", async ({
    page,
  }) => {
    test.setTimeout(220_000);
    const tracker = trackErrors(page);
    for (const stop of STOPS) {
      await freshLoad(page, `/#${stop.id}`);
      await expectStop(page, stop, `first load of /#${stop.id}`);
      await expectWords(page, stop, `first load of /#${stop.id}`);
      if (stop.id === "hello") {
        expect(
          await page.evaluate(() => window.scrollY),
          "#hello opens at the very top",
        ).toBeLessThanOrEqual(1);
      }
      tracker.assertClean();
    }
    // The address is left alone for a section link.
    expect(new URL(page.url()).hash).toBe("#talk");
  });

  test("a changed address and the back button use the same stops", async ({
    page,
  }) => {
    test.setTimeout(220_000);
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    const stopOf = (id: string) => {
      const stop = STOPS.find((s) => s.id === id);
      if (!stop) throw new Error(`no stop for #${id}`);
      return stop;
    };
    for (const id of ["nda", "ai", "shelf"]) {
      await page.evaluate((h) => {
        window.location.hash = `#${h}`;
      }, id);
      await expect
        .poll(() => new URL(page.url()).hash, { timeout: 5000 })
        .toBe(`#${id}`);
      await expectStop(page, stopOf(id), `address changed to #${id}`);
      await expectWords(page, stopOf(id), `address changed to #${id}`);
    }
    for (const id of ["ai", "nda"]) {
      await page.goBack();
      await expect
        .poll(() => new URL(page.url()).hash, { timeout: 5000 })
        .toBe(`#${id}`);
      await expectStop(page, stopOf(id), `back to #${id}`);
      await expectWords(page, stopOf(id), `back to #${id}`);
    }
    await page.goForward();
    await expect
      .poll(() => new URL(page.url()).hash, { timeout: 5000 })
      .toBe("#ai");
    await expectStop(page, stopOf("ai"), "forward to #ai");
    await expectWords(page, stopOf("ai"), "forward to #ai");
    tracker.assertClean();
  });

  test("reduced motion lands on the same stops", async ({ page }) => {
    test.setTimeout(220_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const tracker = trackErrors(page);
    for (const stop of STOPS.filter((s) =>
      ["ai", "how", "nda"].includes(s.id),
    )) {
      await freshLoad(page, `/#${stop.id}`);
      expect(
        await page.evaluate(
          () => (window as unknown as { calm: boolean }).calm,
        ),
        "the page runs with reduced motion on",
      ).toBe(true);
      await expectStop(page, stop, `reduced motion /#${stop.id}`);
      await expectWords(page, stop, `reduced motion /#${stop.id}`);
      tracker.assertClean();
    }
  });

  test("section links still work without scripts", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      baseURL: baseURL ?? undefined,
    });
    const page = await context.newPage();
    const tracker = trackErrors(page);
    for (const stop of STOPS) {
      await page.goto(`/#${stop.id}`);
      await expect(
        page.locator(`[id="${stop.id}"]`),
        `/#${stop.id} has its target without scripts`,
      ).toHaveCount(1);
      const shown = await page.evaluate((id) => {
        const el = document.getElementById(id);
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0;
      }, stop.id);
      expect(shown, `/#${stop.id} is in view without scripts`).toBe(true);
    }
    tracker.assertClean();
    await context.close();
  });
});
