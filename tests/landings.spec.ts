import { expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

const VIEWPORTS = [
  { width: 1366, height: 768, mobile: false },
  { width: 2560, height: 1371, mobile: false },
  { width: 412, height: 783, mobile: true },
  { width: 375, height: 667, mobile: true },
] as const;

const LANDINGS = [
  {
    name: "Systems that learn",
    m: 4,
    pos: 2.42,
    prev: 1.999999,
    prevMany: 0.6,
    far: 10.9,
  },
  {
    name: "What AI can do",
    m: 5,
    pos: 2.83,
    prev: 2.42,
    prevMany: 0,
    far: 10.9,
  },
  {
    name: "Apps",
    m: 7,
    pos: 4.35,
    prev: 3.6,
    prevMany: 0,
    far: 10.9,
  },
  {
    name: "Handed back to you",
    m: 12,
    pos: 6.832,
    prev: 6.5,
    prevMany: 0,
    far: 0,
  },
  {
    name: "About me",
    m: 13,
    pos: 7.22,
    prev: 6.832,
    prevMany: 0,
    far: 0,
  },
] as const;

async function assertLanding(page: Page, m: number, label: string) {
  const stop = LANDINGS.find((s) => s.m === m);
  if (!stop) throw new Error(`unknown stop ${m}`);

  await expect
    .poll(
      () =>
        page.evaluate(
          () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
        ),
      { timeout: 15_000, message: `${label}: story position` },
    )
    .toBeCloseTo(stop.pos, 2);

  if (m === 4) {
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const note = document.querySelector<HTMLElement>(
              '#ai .note[data-b="1"]',
            );
            const chips = [...document.querySelectorAll<HTMLElement>(".ch")];
            return {
              noteOp: note ? Number(getComputedStyle(note).opacity) : 0,
              chipsReady:
                chips.length === 9 &&
                chips.every((c) => Number(getComputedStyle(c).opacity) >= 0.99),
            };
          }),
        { timeout: 10_000, message: `${label}: ridges note and chips settled` },
      )
      .toEqual({ noteOp: 1, chipsReady: true });
  } else if (m === 5) {
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const li = document.querySelector<HTMLElement>("#ans li");
            if (!li) return null;
            return {
              title: li.children[0]?.textContent ?? "",
              body: li.children[1]?.textContent ?? "",
              op: Number(getComputedStyle(li).opacity),
              bodyOp: Number(getComputedStyle(li.children[1]).opacity),
            };
          }),
        { timeout: 10_000, message: `${label}: Automation card complete` },
      )
      .toEqual({
        title: "Automation",
        body: "Repetitive work runs itself.",
        op: 1,
        bodyOp: 1,
      });
  } else if (m === 7) {
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const pus = document.querySelector<HTMLElement>(".pus");
            const ofl = document.querySelector<HTMLElement>(".ofl");
            const pusOp = pus ? Number(getComputedStyle(pus).opacity) : 0;
            const oflShown = ofl
              ? getComputedStyle(ofl).visibility !== "hidden" &&
                Number(getComputedStyle(ofl).opacity) > 0.05 &&
                (ofl.textContent ?? "").trim().length > 0
              : false;
            return { pusReady: pusOp >= 0.95, oflShown };
          }),
        { timeout: 10_000, message: `${label}: push shown, no offline note` },
      )
      .toEqual({ pusReady: true, oflShown: false });
  } else if (m === 12) {
    const boats = await page.evaluate(() => {
      const w = window as unknown as { HZ: { s: { hvA: number[] } } };
      return {
        labels: [...document.querySelectorAll("#hv button")].map(
          (b) => b.lastChild?.textContent ?? "",
        ),
        note: document.querySelector("#hvs")?.textContent ?? "",
        hvA: w.HZ.s.hvA,
      };
    });
    expect(boats, `${label}: all three boats waiting`).toEqual({
      labels: ["Bring it over", "Bring it over", "Bring it over"],
      note: "Three boats are waiting on my side.",
      hvA: [0, 0, 0],
    });
  } else if (m === 13) {
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const w = window as unknown as { HZ: { s: { step: number } } };
            const tags = [
              ...document.querySelectorAll<HTMLElement>('[data-t^="s"]'),
            ].map((el) => Number(getComputedStyle(el).opacity));
            const face = document.querySelector<HTMLElement>("#face");
            const tfs = [
              ...document.querySelectorAll<HTMLCanvasElement>("#face canvas"),
            ].map((c) => c.style.transform);
            return {
              step: w.HZ.s.step,
              allTags: tags.length === 4 && tags.every((o) => o >= 0.99),
              faceOp: face ? Number(getComputedStyle(face).opacity) : 0,
              tfs,
            };
          }),
        { timeout: 10_000, message: `${label}: four labels and portrait` },
      )
      .toEqual({
        step: 3,
        allTags: true,
        faceOp: 1,
        tfs: [
          "translate(-4px, 2px)",
          "translate(4px, -1.6px)",
          "translate(0px, 0px)",
        ],
      });
  }
}

test.describe("See all landings (#179)", () => {
  test("each changed stop lands on the finished scene from far away and from the previous stop", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    test.setTimeout(240_000);

    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        hasTouch: vp.mobile,
        isMobile: vp.mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);

      for (const stop of LANDINGS) {
        for (const fromKind of ["far", "prev"] as const) {
          const fromPos = fromKind === "far" ? stop.far : stop.prev;
          const fromMany = fromKind === "prev" ? stop.prevMany : 0;
          await goToPos(page, fromPos, fromMany);
          await page.locator("#all").click();
          await expect(page.locator("#map")).toHaveAttribute("open", "");
          await page.locator(`#map [data-m="${stop.m}"]`).click();
          await expect(page.locator("#map")).not.toHaveAttribute("open", "");
          await assertLanding(
            page,
            stop.m,
            `${vp.width}x${vp.height} ${stop.name} (${fromKind})`,
          );
        }
      }

      tracker.assertClean();
      await ctx.close();
    }
  });

  test("About me steps arrive one by one in both WebGL and #plain, NEED and KT match MAP", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "runs once on desktop");
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    for (const url of ["/", "/#plain"]) {
      await page.goto(url);
      await waitForReady(page, tracker);
      const seq = await page.evaluate(() => {
        const w = window as unknown as {
          HZ: {
            y: (p: number) => number;
            draw: (t: number) => void;
            s: { step: number };
          };
        };
        return [7.09, 7.12, 7.152, 7.184, 7.22].map((p) => {
          window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
          w.HZ.draw(9000);
          return {
            p,
            step: w.HZ.s.step,
            ops: [
              ...document.querySelectorAll<HTMLElement>('[data-t^="s"]'),
            ].map((e) => Number(getComputedStyle(e).opacity)),
          };
        });
      });
      expect(
        seq.map((x) => x.step),
        `${url}: stair steps`,
      ).toEqual([-1, 0, 1, 2, 3]);
      expect(
        seq.map((x) => x.ops.filter((o) => o >= 0.99).length),
        `${url}: step labels arrive one by one`,
      ).toEqual([0, 1, 2, 3, 4]);
    }

    // "In short" -> "An app" lands at 4.35.
    await page.goto("/");
    await waitForReady(page, tracker);
    await page.locator("#short").click();
    await page.locator('#nd button[data-n="3"]').click();
    await page.locator("#brief [data-see]").click();
    await assertLanding(page, 7, "In short -> An app");

    // Tab from AI chips goes to website toggle at 3.6 (hero card visible, "Make it morning").
    await goToPos(page, 2.83);
    await page.locator("#rl button").last().focus();
    await page.keyboard.press("Tab");
    await expect(page.locator("#fc button")).toBeFocused({ timeout: 10_000 });
    await expect(page.locator("#fc button")).toHaveText("Make it morning");
    const webAt = await page.evaluate(() => ({
      pos: (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
      hcOp: Number(
        getComputedStyle(document.querySelector(".hc") as Element).opacity,
      ),
    }));
    expect(webAt.pos).toBeCloseTo(3.6, 1);
    expect(webAt.hcOp).toBe(1);

    tracker.assertClean();
    await ctx.close();
  });
});
