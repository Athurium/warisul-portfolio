import { type Browser, expect, type Page, test } from "@playwright/test";
import {
  assertWebglActive,
  goToPos,
  trackErrors,
  waitForReady,
} from "./helpers";

interface Box {
  t: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

function overlaps(a: Box, b: Box, slack = 0.5): boolean {
  return (
    Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > slack &&
    Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > slack
  );
}

function expectClear(a: Box[], b: Box[], label: string): void {
  for (const p of a) {
    for (const q of b) {
      expect(overlaps(p, q), `${label}: "${p.t}" overlaps "${q.t}"`).toBe(
        false,
      );
    }
  }
}

function expectSelfClear(boxes: Box[], label: string): void {
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      expect(overlaps(a, b), `${label}: "${a.t}" overlaps "${b.t}"`).toBe(
        false,
      );
    }
  }
}

function expectInViewport(
  boxes: Box[],
  width: number,
  height: number,
  label: string,
  slack = 2,
): void {
  for (const b of boxes) {
    expect(
      b.x,
      `${label}: "${b.t}" starts left of the viewport`,
    ).toBeGreaterThanOrEqual(-slack);
    expect(
      b.y,
      `${label}: "${b.t}" starts above the viewport`,
    ).toBeGreaterThanOrEqual(-slack);
    expect(
      b.x + b.w,
      `${label}: "${b.t}" runs past the right edge`,
    ).toBeLessThanOrEqual(width + slack);
    expect(
      b.y + b.h,
      `${label}: "${b.t}" runs past the bottom edge`,
    ).toBeLessThanOrEqual(height + slack);
  }
}

async function visibleBoxes(page: Page, selector: string): Promise<Box[]> {
  return page.evaluate((sel) => {
    const out: {
      t: string;
      x: number;
      y: number;
      w: number;
      h: number;
    }[] = [];
    for (const el of document.querySelectorAll<HTMLElement>(sel)) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      let op = 1;
      for (let n: HTMLElement | null = el; n; n = n.parentElement) {
        op *= Number(getComputedStyle(n).opacity);
      }
      if (op < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      out.push({
        t: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 28),
        x: r.x,
        y: r.y,
        w: r.width,
        h: r.height,
      });
    }
    return out;
  }, selector);
}

async function controlState(
  page: Page,
  selector: string,
): Promise<{ text: string; opacity: number; hit: boolean } | null> {
  return page.evaluate((sel) => {
    const e = document.querySelector<HTMLElement>(sel);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    let op = 1;
    for (let n: HTMLElement | null = e; n; n = n.parentElement) {
      op *= Number(getComputedStyle(n).opacity);
    }
    const hit = e.contains(
      document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2),
    );
    return { text: (e.textContent ?? "").trim(), opacity: op, hit };
  }, selector);
}

function headerBoxes(page: Page): Promise<Box[]> {
  return visibleBoxes(page, "header .brand, header #dial, header .go");
}

interface Opened {
  context: Awaited<ReturnType<Browser["newContext"]>>;
  page: Page;
  tracker: ReturnType<typeof trackErrors>;
}

async function openAt(
  browser: Browser,
  viewport: { width: number; height: number },
  opts: { touch?: boolean; reducedMotion?: "reduce" } = {},
): Promise<Opened> {
  const context = await browser.newContext({
    viewport,
    hasTouch: opts.touch ?? false,
    reducedMotion: opts.reducedMotion,
  });
  const page = await context.newPage();
  const tracker = trackErrors(page);
  await page.goto("/");
  await waitForReady(page, tracker);
  return { context, page, tracker };
}

test.describe("layout fixes", () => {
  test("phone 390x844: bridge button, job tags, website toggle, and In short fit", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const W = 390;
    const H = 844;
    const { context, page, tracker } = await openAt(
      browser,
      { width: W, height: H },
      { touch: true },
    );

    // Bridge: the button sits below the paragraph, not over it.
    await goToPos(page, 6.5);
    const howText = await visibleBoxes(page, ".how p");
    const howTitle = await visibleBoxes(page, ".how h2");
    const bridgeBtn = await visibleBoxes(page, "#howb");
    expect(howText.length, "bridge paragraph").toBeGreaterThan(0);
    expect(howTitle.length, "bridge heading").toBeGreaterThan(0);
    expect(bridgeBtn.length, "bridge button").toBe(1);
    expectClear(bridgeBtn, howText, "bridge button vs paragraph");
    expectClear(bridgeBtn, howTitle, "bridge button vs heading");
    expectInViewport([...bridgeBtn, ...howText, ...howTitle], W, H, "bridge");
    const bridgeState = await controlState(page, "#howb");
    expect(bridgeState?.text).toBe("Set the last piece");
    expect(bridgeState?.hit, "bridge button is hittable").toBe(true);

    // Job star trails: tags clear the card, each other, and the screen edge.
    await goToPos(page, 7.9);
    const jobs = await visibleBoxes(page, "#about .job");
    const jobTags = await visibleBoxes(page, "#about .tg");
    expect(jobs.length, "job card").toBe(1);
    expect(jobTags.length, "job tags").toBeGreaterThanOrEqual(6);
    expectClear(jobTags, jobs, "job tags vs card");
    expectSelfClear(jobTags, "job tags");
    expectInViewport([...jobTags, ...jobs], W, H, "jobs");

    // Websites: the toggle is visible and readable at the exact stop.
    await goToPos(page, 3.6);
    const webBtn = await controlState(page, "#fc button");
    expect(webBtn?.text).toBe("Make it morning");
    expect(webBtn?.opacity ?? 0).toBeGreaterThan(0.9);
    expect(webBtn?.hit, "website toggle is hittable").toBe(true);

    // In short: on phones it opens from the Menu sheet; the footer buttons
    // stay inside the dialog and the screen.
    await page.locator("#all").click();
    await expect(page.locator("#map")).toHaveAttribute("open", "");
    await page.locator("#map [data-short]").click();
    await expect(page.locator("#map")).not.toHaveAttribute("open", "");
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
    const footer = await visibleBoxes(page, "#brief .bs button");
    expect(footer.length, "In short footer buttons").toBe(3);
    expectInViewport(footer, W, H, "In short");
    const footerHits = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("#brief .bs button")].map(
        (b) => {
          const r = b.getBoundingClientRect();
          return b.contains(
            document.elementFromPoint(
              r.left + r.width / 2,
              r.top + r.height / 2,
            ),
          );
        },
      ),
    );
    expect(footerHits).toEqual([true, true, true]);

    tracker.assertClean();
    await context.close();
  });

  test("desktop 1280x800: job tags clear the header and card; trails stay behind the header", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const W = 1280;
    const H = 800;
    const { context, page, tracker } = await openAt(browser, {
      width: W,
      height: H,
    });
    await assertWebglActive(page);

    await goToPos(page, 7.9);
    // Wait for the quiet zones to be recomputed for this stop (they include
    // the visible job card plus the header controls, within gl.js's 12-rect
    // cap).
    await page.waitForFunction(() => {
      const w = window as unknown as {
        HZ: { Z: number; G: { quiet?: number[][] } };
      };
      const Z = w.HZ.Z;
      const q = (w.HZ.G.quiet ?? []).slice(0, 12);
      for (const el of document.querySelectorAll<HTMLElement>(".job")) {
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || Number(cs.opacity) < 0.05) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1) continue;
        return q.some(
          (p) =>
            p[0] * Z <= r.left &&
            p[1] * Z <= r.top &&
            p[2] * Z >= r.right &&
            p[3] * Z >= r.bottom,
        );
      }
      return false;
    });
    const header = await headerBoxes(page);
    expect(header.length, "header controls").toBeGreaterThanOrEqual(4);
    const quiet = await page.evaluate(() => {
      const w = window as unknown as {
        HZ: { Z: number; G: { quiet?: number[][] } };
      };
      const Z = w.HZ.Z;
      const all = w.HZ.G.quiet ?? [];
      return {
        len: all.length,
        rects: all.slice(0, 12).map((p) => p.map((v) => v * Z)),
      };
    });
    expect(quiet.len, "quiet rects fit the WebGL cap").toBeLessThanOrEqual(12);
    for (const h of header) {
      const covered = quiet.rects.some(
        (q) =>
          q[0] <= h.x + 0.5 &&
          q[1] <= h.y + 0.5 &&
          q[2] >= h.x + h.w - 0.5 &&
          q[3] >= h.y + h.h - 0.5,
      );
      expect(covered, `trail quiet zone covers "${h.t}"`).toBe(true);
    }

    const jobs = await visibleBoxes(page, "#about .job");
    const jobTags = await visibleBoxes(page, "#about .tg");
    expect(jobs.length, "job card").toBe(1);
    expect(jobTags.length, "job tags").toBeGreaterThanOrEqual(5);
    expect(
      quiet.rects.some(
        (q) =>
          q[0] <= jobs[0].x + 0.5 &&
          q[1] <= jobs[0].y + 0.5 &&
          q[2] >= jobs[0].x + jobs[0].w - 0.5 &&
          q[3] >= jobs[0].y + jobs[0].h - 0.5,
      ),
      "trail quiet zone covers the active job card within the first 12 rects",
    ).toBe(true);
    expectClear(jobTags, jobs, "job tags vs card");
    expectClear(jobTags, header, "job tags vs header");
    expectSelfClear(jobTags, "job tags");
    expectInViewport([...jobTags, ...jobs], W, H, "jobs");

    tracker.assertClean();
    await context.close();
  });

  test("reduced motion 1280x800: quiet zones cover the active job card within the 12-rect cap", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const { context, page, tracker } = await openAt(
      browser,
      { width: 1280, height: 800 },
      { reducedMotion: "reduce" },
    );
    await assertWebglActive(page);

    const snapshot = () =>
      page.evaluate(() => {
        const w = window as unknown as {
          HZ: { Z: number; G: { quiet?: number[][] } };
        };
        const Z = w.HZ.Z;
        const all = w.HZ.G.quiet ?? [];
        const rects = all.slice(0, 12).map((p) => p.map((v) => v * Z));
        const jobs: number[][] = [];
        for (const el of document.querySelectorAll<HTMLElement>(".job")) {
          const cs = getComputedStyle(el);
          if (cs.visibility === "hidden" || Number(cs.opacity) < 0.05) {
            continue;
          }
          const r = el.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          jobs.push([r.left, r.top, r.right, r.bottom]);
        }
        const covers = (r: number[]) =>
          rects.some(
            (p) =>
              p[0] <= r[0] + 0.5 &&
              p[1] <= r[1] + 0.5 &&
              p[2] >= r[2] - 0.5 &&
              p[3] >= r[3] - 0.5,
          );
        return {
          len: all.length,
          jobs: jobs.length,
          covered: jobs.map(covers),
          index: jobs.map((r) =>
            rects.findIndex(
              (p) =>
                p[0] <= r[0] + 0.5 &&
                p[1] <= r[1] + 0.5 &&
                p[2] >= r[2] - 0.5 &&
                p[3] >= r[3] - 0.5,
            ),
          ),
        };
      });

    // Switch the active job card back and forth: the quiet rects must refresh
    // for the card that is now showing, inside gl.js's first 12 slots.
    for (const pos of [7.9, 7.7, 7.9]) {
      await goToPos(page, pos);
      await expect
        .poll(
          async () => {
            const s = await snapshot();
            return s.jobs === 1 && s.covered[0];
          },
          { timeout: 8000 },
        )
        .toBe(true);
      const s = await snapshot();
      expect(
        s.len,
        `quiet rects stay in the WebGL cap at ${pos}`,
      ).toBeLessThanOrEqual(12);
      expect(
        s.index[0],
        `active job card quiet rect within first 12 at ${pos}`,
      ).toBeGreaterThanOrEqual(0);
      const header = await headerBoxes(page);
      expect(s.len, `only the visible job card is collected at ${pos}`).toBe(
        header.length + 1,
      );
    }

    tracker.assertClean();
    await context.close();
  });

  test("job tags stay clear of the card, header, and each other at 7.7, 7.8, and 7.9", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const views = [
      { width: 390, height: 844, touch: true },
      { width: 844, height: 390, touch: true },
      { width: 1280, height: 800, touch: false },
      { width: 360, height: 640, touch: true },
    ];
    for (const v of views) {
      const { context, page, tracker } = await openAt(browser, v);
      for (const pos of [7.7, 7.8, 7.9]) {
        const label = `${v.width}x${v.height} @ ${pos}`;
        await goToPos(page, pos);
        // Let the vertical nudges finish settling in slow software rendering.
        await page.waitForTimeout(500);
        const header = await headerBoxes(page);
        const jobs = await visibleBoxes(page, "#about .job");
        const jobTags = await visibleBoxes(page, "#about .tg");
        expect(jobs.length, `${label}: job card`).toBe(1);
        expect(jobTags.length, `${label}: job tags`).toBeGreaterThanOrEqual(
          pos === 7.9 ? 5 : 4,
        );
        expectSelfClear(jobTags, `${label}: job tags`);
        expectClear(jobTags, jobs, `${label}: job tags vs card`);
        expectClear(jobTags, header, `${label}: job tags vs header`);
        expectClear(jobs, header, `${label}: job card vs header`);
        expectInViewport([...jobTags, ...jobs], v.width, v.height, label);
        const freelance = jobTags.find((b) => b.t.includes("Freelance"));
        expect(freelance, `${label}: Freelance tag is visible`).toBeTruthy();
        expect(
          jobTags.some((b) => b.t.includes("Athurium")),
          `${label}: Athurium tag is visible`,
        ).toBe(true);
      }
      tracker.assertClean();
      await context.close();
    }
  });

  test("desktop 1280x800: lifting the second line of client work keeps the first line readable", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const { context, page, tracker } = await openAt(
      browser,
      { width: 1280, height: 800 },
      { reducedMotion: "reduce" },
    );

    await goToPos(page, 8.45);
    const strips = page.locator(".rd");
    await expect(strips).toHaveCount(5);
    const words = await page.evaluate(() => {
      const p = document.querySelector("#ndx p.l");
      if (!p) return [];
      const out: { t: string; x: number; y: number; w: number; h: number }[] =
        [];
      const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const t = n.textContent ?? "";
        if (!t.includes("We built") && t.trim() !== "for") continue;
        const r = document.createRange();
        r.selectNodeContents(n);
        const b = r.getBoundingClientRect();
        out.push({ t: t.trim(), x: b.x, y: b.y, w: b.width, h: b.height });
      }
      return out;
    });
    expect(words.length, "first-line words").toBe(2);

    await strips.nth(3).click();
    await strips.nth(4).click();
    await expect(strips.nth(3)).toHaveClass(/\bup\b/);
    await expect(strips.nth(4)).toHaveClass(/\bup\b/);
    await page.waitForFunction(() => {
      const s = (window as unknown as { HZ: { s: { lift: number[] } } }).HZ.s;
      return s.lift[3] > 0.95 && s.lift[4] > 0.95;
    });
    await page.evaluate(() => {
      for (const el of document.querySelectorAll<HTMLElement>(".rd")) {
        const r = el as HTMLElement & { _t?: number };
        clearTimeout(r._t);
      }
    });
    await page.waitForFunction(
      () => {
        const rds = document.querySelectorAll<HTMLElement>(".rd");
        return [3, 4].every((i) => {
          const span = rds[i]?.querySelector("span");
          return span ? Number(getComputedStyle(span).opacity) > 0.98 : false;
        });
      },
      null,
      { timeout: 5000 },
    );

    const marks = await page.evaluate((wordList) => {
      const strips = [...document.querySelectorAll<HTMLElement>(".rd")].map(
        (el, i) => {
          const r = el.getBoundingClientRect();
          return {
            t: (el.textContent ?? "").trim(),
            kind: i < 3 ? "unlifted" : "lifted",
            up: el.classList.contains("up"),
            x: r.x,
            y: r.y,
            w: r.width,
            h: r.height,
          };
        },
      );
      return [
        ...strips,
        ...wordList.map((w) => ({ ...w, kind: "word", up: false })),
      ];
    }, words);
    const unlifted = marks.filter((m) => m.kind === "unlifted");
    const lifted = marks.filter((m) => m.kind === "lifted");
    expect(unlifted, "unlifted first-line strips").toHaveLength(3);
    expect(lifted, "lifted second-line strips").toHaveLength(2);
    for (const m of unlifted) {
      expect(m.up, `"${m.t}" stays down`).toBe(false);
    }
    for (const m of lifted) {
      expect(m.up, `"${m.t}" is lifted`).toBe(true);
    }

    const png = await page.screenshot();
    const lum = await page.evaluate(
      async ([b64, rects]) => {
        const res = await fetch(`data:image/png;base64,${b64}`);
        const bmp = await createImageBitmap(await res.blob());
        const c = document.createElement("canvas");
        c.width = bmp.width;
        c.height = bmp.height;
        const g = c.getContext("2d");
        if (!g) throw new Error("2d context unavailable");
        g.drawImage(bmp, 0, 0);
        return rects.map((r) => {
          const x = Math.max(0, Math.round(r.x) - 1);
          const y = Math.max(0, Math.round(r.y) - 1);
          const w = Math.min(c.width - x, Math.round(r.w) + 2);
          const h = Math.min(c.height - y, Math.round(r.h) + 2);
          const d = g.getImageData(x, y, w, h).data;
          let bright = 0;
          let dark = 0;
          let orange = 0;
          const n = d.length / 4;
          for (let i = 0; i < d.length; i += 4) {
            const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            if (l > 160) bright++;
            if (l < 90) dark++;
            if (d[i] - d[i + 2] > 60) orange++;
          }
          return {
            t: r.t,
            kind: r.kind,
            bright: bright / n,
            dark: dark / n,
            orange: orange / n,
          };
        });
      },
      [png.toString("base64"), marks] as const,
    );
    for (const l of lum) {
      if (l.kind === "word") {
        expect(l.bright, `"${l.t}" stays bright`).toBeGreaterThan(0.6);
        expect(l.dark, `"${l.t}" keeps dark ink`).toBeGreaterThan(0.05);
      } else if (l.kind === "unlifted") {
        expect(l.dark, `"${l.t}" stays a dark strip`).toBeGreaterThan(0.8);
        expect(l.bright, `"${l.t}" stays a dark strip`).toBeLessThan(0.2);
        expect(l.orange, `"${l.t}" hides its text`).toBeLessThan(0.05);
      } else {
        expect(l.bright, `"${l.t}" shows the paper behind`).toBeGreaterThan(
          0.7,
        );
        expect(l.orange, `"${l.t}" text stays clear`).toBeGreaterThan(0.08);
        expect(l.dark, `"${l.t}" has no dark bar`).toBeLessThan(0.05);
      }
    }

    tracker.assertClean();
    await context.close();
  });

  test("websites toggle works at the stop and the drawing prompt says an airplane", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const { context, page, tracker } = await openAt(browser, {
      width: 1280,
      height: 800,
    });
    await assertWebglActive(page);

    await goToPos(page, 3.6);
    const toggle = page.locator("#fc button");
    await expect(toggle).toHaveText("Make it morning");
    const state = await controlState(page, "#fc button");
    expect(state?.opacity ?? 0).toBeGreaterThan(0.9);
    expect(state?.hit, "website toggle is hittable").toBe(true);
    await toggle.click();
    await expect(toggle).toHaveText("Make it night");
    await toggle.click();
    await expect(toggle).toHaveText("Make it morning");

    await goToPos(page, 5.4);
    const word = page.locator("#word");
    const article = page.locator("#art");
    for (let i = 0; i < 300; i++) {
      if ((await word.textContent()) === "airplane") break;
      await page.locator("#nw").click();
    }
    await expect(word).toHaveText("airplane");
    await expect(article).toHaveText("an");
    await expect(page.locator("#gm p")).toHaveText(
      "Draw an airplane in the sky. It stays up there.",
    );
    await page.locator("#nw").click();
    const next = await word.textContent();
    expect(next).not.toBe("airplane");
    const nextArticle = await article.textContent();
    expect(nextArticle, `article for "${next}"`).toBe(
      /^[aeiou]/i.test(next ?? "") ? "an" : "a",
    );

    tracker.assertClean();
    await context.close();
  });

  test("resizing mid-page keeps the story position", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const { context, page, tracker } = await openAt(browser, {
      width: 1280,
      height: 800,
    });
    const pos = () =>
      page.evaluate(
        () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
      );
    const many = () =>
      page.evaluate(
        () => (window as unknown as { HZ: { s: { many: number } } }).HZ.s.many,
      );
    const mode = () =>
      page.evaluate(() => {
        const s = (
          window as unknown as {
            HZ: { s: { small: boolean; short: boolean } };
          }
        ).HZ.s;
        return { small: s.small, short: s.short };
      });
    const expectPos = (target: number) =>
      expect
        .poll(async () => Math.abs((await pos()) - target), { timeout: 10_000 })
        .toBeLessThan(0.08);
    const expectMode = (small: boolean, short: boolean) =>
      expect
        .poll(
          async () => {
            const m = await mode();
            return m.small === small && m.short === short;
          },
          { timeout: 10_000 },
        )
        .toBe(true);

    await goToPos(page, 6.5);
    await expectPos(6.5);

    await page.setViewportSize({ width: 390, height: 844 });
    await expectMode(true, false);
    await expectPos(6.5);
    await expect(page.locator("section#how")).toHaveClass(/live/);

    await page.setViewportSize({ width: 1000, height: 500 });
    await expectMode(false, true);
    await expectPos(6.5);
    await expect(page.locator("section#how")).toHaveClass(/live/);

    await page.setViewportSize({ width: 1280, height: 800 });
    await expectMode(false, false);
    await expectPos(6.5);
    await expect(page.locator("section#how")).toHaveClass(/live/);

    await goToPos(page, 1, 0.5);
    await page.setViewportSize({ width: 1000, height: 500 });
    await expectMode(false, true);
    await expect
      .poll(async () => Math.abs((await many()) - 0.5), { timeout: 10_000 })
      .toBeLessThan(0.08);
    await expect
      .poll(async () => Math.abs((await pos()) - 1.999999), {
        timeout: 10_000,
      })
      .toBeLessThan(0.01);

    tracker.assertClean();
    await context.close();

    // Phone address bars shrink and grow the viewport while svh stays fixed: no jumps.
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    await phone.addInitScript(() => {
      const orig = Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect = function (this: Element) {
        const h = (this as HTMLElement).style?.height;
        if (h === "100svh" || h === "100lvh") return new DOMRect(0, 0, 0, 844);
        return orig.call(this);
      };
    });
    const p2 = await phone.newPage();
    const tracker2 = trackErrors(p2);
    await p2.goto("/");
    await waitForReady(p2, tracker2);
    await goToPos(p2, 6.5);
    const scrollY = () => p2.evaluate(() => window.scrollY);
    const phonePos = () =>
      p2.evaluate(
        () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
      );
    const y0 = await scrollY();
    await p2.setViewportSize({ width: 390, height: 760 });
    await p2.waitForTimeout(400);
    expect(
      Math.abs((await scrollY()) - y0),
      "address bar does not scroll",
    ).toBeLessThan(1);
    expect(Math.abs((await phonePos()) - 6.5)).toBeLessThan(0.08);
    await p2.setViewportSize({ width: 390, height: 844 });
    await p2.waitForTimeout(400);
    expect(
      Math.abs((await scrollY()) - y0),
      "address bar return does not scroll",
    ).toBeLessThan(1);
    await expect(p2.locator("section#how")).toHaveClass(/live/);
    await expect(p2.locator("#howb")).toBeVisible();
    tracker2.assertClean();
    await phone.close();
  });

  test("short landscape 844x390: a resize during active scrolling does not pull backwards", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const W = 844;
    const H = 390;

    // Same-size resize events fired mid-scroll must be ignored completely:
    // the old handler saved the position at the first event and jumped back
    // to it 120ms later, losing the scroll in between.
    const { context, page, tracker } = await openAt(
      browser,
      { width: W, height: H },
      { touch: true },
    );
    const run = await page.evaluate(async () => {
      window.scrollTo({ top: 0, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 100));
      let stop = false;
      let frames = 0;
      let maxBack = 0;
      let backAt: { prev: number; y: number; at: number } | null = null;
      let prev = window.scrollY;
      const start = performance.now();
      const loop = () => {
        if (stop) return;
        window.scrollBy(0, 24);
        const y = window.scrollY;
        if (prev - y > maxBack) {
          maxBack = prev - y;
          backAt = { prev, y, at: Math.round(performance.now() - start) };
        }
        prev = y;
        frames++;
        if (performance.now() - start < 900 || frames < 8)
          requestAnimationFrame(loop);
        else stop = true;
      };
      requestAnimationFrame(loop);
      const fire = () => window.dispatchEvent(new Event("resize"));
      const t1 = setTimeout(fire, 120);
      const t2 = setTimeout(fire, 280);
      await new Promise<void>((resolve) => {
        const wait = () => {
          if (stop) resolve();
          else requestAnimationFrame(wait);
        };
        requestAnimationFrame(wait);
      });
      clearTimeout(t1);
      clearTimeout(t2);
      const end = window.scrollY;
      await new Promise((r) => setTimeout(r, 400));
      return { maxBack, backAt, frames, end, after: window.scrollY };
    });
    expect(
      run.maxBack,
      `scroll jumped backwards ${JSON.stringify(run.backAt)}`,
    ).toBeLessThan(1);
    expect(run.frames, "scroll frames").toBeGreaterThan(3);
    expect(run.end, "scroll made progress").toBeGreaterThan(40);
    expect(
      Math.abs(run.after - run.end),
      "no delayed jump after the debounce",
    ).toBeLessThan(2);
    tracker.assertClean();
    await context.close();

    // A landscape phone's address bar shortens the viewport while svh stays
    // fixed on a touch/coarse device: the position must not jump either.
    const phone = await browser.newContext({
      viewport: { width: W, height: H },
      hasTouch: true,
    });
    await phone.addInitScript((fixedH) => {
      const orig = Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect = function (this: Element) {
        const h = (this as HTMLElement).style?.height;
        if (h === "100svh" || h === "100lvh")
          return new DOMRect(0, 0, 0, fixedH);
        return orig.call(this);
      };
    }, H);
    const p2 = await phone.newPage();
    const tracker2 = trackErrors(p2);
    await p2.goto("/");
    await waitForReady(p2, tracker2);
    await goToPos(p2, 6.5);
    const y0 = await p2.evaluate(() => window.scrollY);
    await p2.setViewportSize({ width: W, height: H - 50 });
    await p2.waitForTimeout(400);
    expect(
      Math.abs((await p2.evaluate(() => window.scrollY)) - y0),
      "landscape address bar slide does not scroll",
    ).toBeLessThan(1);
    await p2.setViewportSize({ width: W, height: H });
    await p2.waitForTimeout(400);
    expect(
      Math.abs((await p2.evaluate(() => window.scrollY)) - y0),
      "landscape address bar return does not scroll",
    ).toBeLessThan(1);
    const pos2 = await p2.evaluate(
      () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
    );
    expect(Math.abs(pos2 - 6.5)).toBeLessThan(0.08);
    await expect(p2.locator("section#how")).toHaveClass(/live/);
    tracker2.assertClean();
    await phone.close();
  });

  test("short landscape 844x390 keeps controls, tags, and the phone clear", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const W = 844;
    const H = 390;
    const { context, page, tracker } = await openAt(browser, {
      width: W,
      height: H,
    });
    await assertWebglActive(page);

    // Start: hint, cue buttons, and the header do not touch.
    const hdr0 = await headerBoxes(page);
    expect(hdr0.length, "header controls").toBeGreaterThanOrEqual(4);
    const hint = await visibleBoxes(page, "#hint");
    const status = await visibleBoxes(page, ".pos");
    const cue = await visibleBoxes(page, "#cue button");
    expect(hint.length, "hint").toBe(1);
    expect(cue.length, "cue buttons").toBe(2);
    expectClear(hint, cue, "hint vs cue");
    expectClear(hint, hdr0, "hint vs header");
    expectClear(cue, hdr0, "cue vs header");
    expectClear(status, hdr0, "status vs header");
    expectSelfClear([...hint, ...status], "hint and status");
    expectInViewport([...hint, ...cue, ...status], W, H, "start");

    // Software rule tags stack clear of the note and the header.
    await goToPos(page, 1.42);
    const hdr1 = await headerBoxes(page);
    const softTags = await visibleBoxes(page, "#soft .tg");
    const softNote = await visibleBoxes(page, "#soft .note");
    expect(softTags.length, "software tags").toBe(11);
    expect(softNote.length, "software note").toBe(1);
    expectSelfClear(softTags, "software tags");
    expectClear(softTags, softNote, "software tags vs note");
    expectClear(softNote, hdr1, "software note vs header");
    expectInViewport([...softTags, ...softNote], W, H, "software");

    // Websites: the frame clears the dial and the toggle is usable.
    await goToPos(page, 3.6);
    const hdr3 = await headerBoxes(page);
    const site = await visibleBoxes(page, "#fr");
    expect(site.length, "website frame").toBe(1);
    expectClear(site, hdr3, "website frame vs header");
    expectInViewport(site, W, H, "website frame");
    const webBtn = await controlState(page, "#fc button");
    expect(webBtn?.text).toBe("Make it morning");
    expect(webBtn?.opacity ?? 0).toBeGreaterThan(0.9);
    expect(webBtn?.hit, "website toggle is hittable").toBe(true);

    // Apps: the phone clears the header and buttons, and the app screen
    // scales inside its bezel instead of spilling out of it.
    await goToPos(page, 4.36);
    const hdr4 = await headerBoxes(page);
    const phone = await visibleBoxes(page, "#phn");
    const appBtns = await visibleBoxes(page, "#apps .cb");
    expect(phone.length, "phone").toBe(1);
    expect(appBtns.length, "app buttons").toBeGreaterThanOrEqual(1);
    expectClear(phone, hdr4, "phone vs header");
    expectClear(phone, appBtns, "phone vs app buttons");
    expectClear(appBtns, hdr4, "app buttons vs header");
    expectInViewport([...phone, ...appBtns], W, H, "apps");
    const screenFit = await page.evaluate(() => {
      const scr = document.querySelector<HTMLElement>("#scr");
      if (!scr) return [];
      const s = scr.getBoundingClientRect();
      return [
        ...document.querySelectorAll<HTMLElement>(".day li, .tb button"),
      ].map((el) => {
        const r = el.getBoundingClientRect();
        return {
          t: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 20),
          visible:
            getComputedStyle(el).visibility !== "hidden" &&
            r.width > 0 &&
            r.height > 0,
          inside:
            r.left >= s.left - 1 &&
            r.top >= s.top - 1 &&
            r.right <= s.right + 1 &&
            r.bottom <= s.bottom + 1,
        };
      });
    });
    const shown = screenFit.filter((b) => b.visible);
    expect(shown.length, "phone screen items").toBeGreaterThanOrEqual(7);
    for (const b of shown) {
      expect(b.inside, `"${b.t}" fits inside the phone screen`).toBe(true);
    }
    const appScale = await page.evaluate(() => {
      const pw = document.querySelector<HTMLElement>("#pw");
      const scr = document.querySelector<HTMLElement>("#scr");
      const phn = document.querySelector<HTMLElement>("#phn");
      if (!pw || !scr || !phn) throw new Error("phone parts missing");
      const ss = parseFloat(pw.style.getPropertyValue("--ss") || "0");
      const phys = (sel: string) => {
        const e = document.querySelector<HTMLElement>(sel);
        return e ? parseFloat(getComputedStyle(e).fontSize) * ss : 0;
      };
      const sr = scr.getBoundingClientRect();
      const fr = phn.getBoundingClientRect();
      const hit = (e: HTMLElement) => {
        const r = e.getBoundingClientRect();
        const t = document.elementFromPoint(
          r.left + r.width / 2,
          r.top + r.height / 2,
        );
        return !!t && (t === e || e.contains(t));
      };
      const tabs = [
        ...document.querySelectorAll<HTMLElement>("#scr .tb button"),
      ].map((b) => {
        const r = b.getBoundingClientRect();
        return {
          t: (b.textContent ?? "").trim(),
          w: r.width,
          h: r.height,
          hit: hit(b),
        };
      });
      const rows = [...document.querySelectorAll<HTMLElement>(".day li")]
        .map((li) => {
          const cs = getComputedStyle(li);
          if (cs.visibility === "hidden" || Number(cs.opacity) < 0.05) {
            return null;
          }
          const btn = li.querySelector<HTMLElement>("button");
          const r = (btn ?? li).getBoundingClientRect();
          return { h: r.height, hit: btn ? hit(btn) : false };
        })
        .filter((v): v is { h: number; hit: boolean } => v !== null);
      return {
        ss,
        scr: phys("#scr"),
        label: phys(".day li b"),
        small: phys(".day li small"),
        tab: phys(".tb button"),
        insideFrame:
          sr.left >= fr.left - 1 &&
          sr.top >= fr.top - 1 &&
          sr.right <= fr.right + 1 &&
          sr.bottom <= fr.bottom + 1,
        tabs,
        rows,
      };
    });
    expect(
      appScale.ss,
      "app screen scale is around 0.65x",
    ).toBeGreaterThanOrEqual(0.62);
    expect(appScale.ss, "app screen scale is around 0.65x").toBeLessThanOrEqual(
      0.68,
    );
    expect(appScale.insideFrame, "phone screen sits inside the frame").toBe(
      true,
    );
    for (const [name, size] of Object.entries({
      screen: appScale.scr,
      "list label": appScale.label,
      "list note": appScale.small,
      tab: appScale.tab,
    })) {
      expect(size, `${name} text is readable`).toBeGreaterThanOrEqual(9);
    }
    expect(appScale.tabs, "tab buttons").toHaveLength(3);
    for (const b of appScale.tabs) {
      expect(b.w, `"${b.t}" tap target width`).toBeGreaterThanOrEqual(34);
      expect(b.h, `"${b.t}" tap target height`).toBeGreaterThanOrEqual(30);
      expect(b.hit, `"${b.t}" is hittable`).toBe(true);
    }
    expect(appScale.rows.length, "order rows").toBeGreaterThanOrEqual(4);
    for (const r of appScale.rows) {
      expect(r.h, "order row tap target height").toBeGreaterThanOrEqual(28);
      expect(r.hit, "order row is hittable").toBe(true);
    }

    // Drawing game: text, buttons, and pad do not overlap each other or the header.
    await goToPos(page, 5.4);
    const hdr5 = await headerBoxes(page);
    const gm = await visibleBoxes(page, "#gm h2, #gm p, #gm output, #gm .bt");
    const pad = await visibleBoxes(page, "#padw");
    expect(gm.length, "drawing game items").toBeGreaterThanOrEqual(5);
    expect(pad.length, "drawing pad").toBe(1);
    expectSelfClear(gm, "drawing game items");
    expectClear(gm, pad, "drawing game text vs pad");
    expectClear(gm, hdr5, "drawing game vs header");
    expectClear(pad, hdr5, "drawing pad vs header");
    expectInViewport([...gm, ...pad], W, H, "drawing game");

    // Bridge: button, heading, and paragraph stay clear of each other.
    await goToPos(page, 6.5);
    const hdr6 = await headerBoxes(page);
    const howText = await visibleBoxes(page, ".how p");
    const howTitle = await visibleBoxes(page, ".how h2");
    const bridgeBtn = await visibleBoxes(page, "#howb");
    expect(howText.length, "bridge paragraph").toBe(1);
    expect(howTitle.length, "bridge heading").toBe(1);
    expect(bridgeBtn.length, "bridge button").toBe(1);
    expectClear(bridgeBtn, howText, "bridge button vs paragraph");
    expectClear(bridgeBtn, howTitle, "bridge button vs heading");
    expectClear(howText, hdr6, "bridge paragraph vs header");
    expectClear(howTitle, hdr6, "bridge heading vs header");
    expectClear(bridgeBtn, hdr6, "bridge button vs header");
    expectInViewport([...bridgeBtn, ...howText, ...howTitle], W, H, "bridge");

    // About: text and portrait clear each other and the header.
    await goToPos(page, 7.2);
    const hdr7 = await headerBoxes(page);
    const who = await visibleBoxes(page, "#who");
    const face = await visibleBoxes(page, "#face");
    expect(who.length, "about text").toBe(1);
    expect(face.length, "portrait").toBe(1);
    expectClear(who, face, "about text vs portrait");
    expectClear(who, hdr7, "about text vs header");
    expectClear(face, hdr7, "portrait vs header");
    expectInViewport([...who, ...face], W, H, "about");

    // Jobs: tags clear each other, the job card, and the header.
    await goToPos(page, 7.9);
    const hdr8 = await headerBoxes(page);
    const jobs = await visibleBoxes(page, "#about .job");
    const jobTags = await visibleBoxes(page, "#about .tg");
    expect(jobs.length, "job card").toBe(1);
    expect(jobTags.length, "job tags").toBeGreaterThanOrEqual(6);
    expectSelfClear(jobTags, "job tags");
    expectClear(jobTags, jobs, "job tags vs job card");
    expectClear(jobTags, hdr8, "job tags vs header");
    expectClear(jobs, hdr8, "job card vs header");
    expectInViewport([...jobTags, ...jobs], W, H, "jobs");

    // Client work: the block clears the header and the screen edges.
    await goToPos(page, 8.45);
    const hdr9 = await headerBoxes(page);
    const nda = await visibleBoxes(page, "#ndx");
    expect(nda.length, "client work block").toBe(1);
    expectClear(nda, hdr9, "client work vs header");
    expectInViewport(nda, W, H, "client work");

    tracker.assertClean();
    await context.close();
  });

  test("short landscape 844x390: Today, Scan, and Map tabs work and stay inside the screen", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const W = 844;
    const H = 390;
    const { context, page, tracker } = await openAt(
      browser,
      { width: W, height: H },
      { touch: true, reducedMotion: "reduce" },
    );
    await goToPos(page, 4.36);
    const pos = () =>
      page.evaluate(
        () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
      );
    const state = () =>
      page.evaluate(() => {
        const scr = document.querySelector<HTMLElement>("#scr");
        if (!scr) throw new Error("phone screen missing");
        const s = scr.getBoundingClientRect();
        const inside: string[] = [];
        const outside: string[] = [];
        for (const sel of [
          ".day",
          ".vf",
          "#vfc",
          "#found",
          ".hms",
          ".crd",
          ".pn",
          ".pr",
          ".pus",
        ]) {
          const e = document.querySelector<HTMLElement>(sel);
          if (!e) continue;
          const cs = getComputedStyle(e);
          if (cs.visibility === "hidden" || Number(cs.opacity) < 0.05) continue;
          const r = e.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          const fit =
            r.left >= s.left - 1 &&
            r.top >= s.top - 1 &&
            r.right <= s.right + 1 &&
            r.bottom <= s.bottom + 1;
          (fit ? inside : outside).push(sel);
        }
        const buttons = [
          ...document.querySelectorAll<HTMLElement>("#scr .tb button"),
        ].map((b) => {
          const r = b.getBoundingClientRect();
          const t = document.elementFromPoint(
            r.left + r.width / 2,
            r.top + r.height / 2,
          );
          return {
            t: (b.textContent ?? "").trim(),
            on: b.getAttribute("aria-pressed") === "true",
            hit: !!t && (t === b || b.contains(t)),
          };
        });
        const rows = [...document.querySelectorAll<HTMLElement>(".day li")]
          .map((row) => {
            const cs = getComputedStyle(row);
            const btn = row.querySelector<HTMLElement>("button");
            if (
              !btn ||
              cs.visibility === "hidden" ||
              Number(cs.opacity) < 0.05
            ) {
              return null;
            }
            const q = btn.getBoundingClientRect();
            const t = document.elementFromPoint(
              q.left + q.width / 2,
              q.top + q.height / 2,
            );
            return {
              inside:
                q.left >= s.left - 1 &&
                q.top >= s.top - 1 &&
                q.right <= s.right + 1 &&
                q.bottom <= s.bottom + 1,
              hit: !!t && (t === btn || btn.contains(t)),
            };
          })
          .filter((v): v is { inside: boolean; hit: boolean } => v !== null);
        return { inside, outside, buttons, rows };
      });
    const expectTab = async (
      name: "Today" | "Scan" | "Map",
      target: number,
      shown: string[],
    ) => {
      await expect
        .poll(async () => Math.abs((await pos()) - target), { timeout: 10_000 })
        .toBeLessThan(0.01);
      await expect
        .poll(async () => (await state()).buttons.find((b) => b.on)?.t, {
          timeout: 10_000,
        })
        .toBe(name);
      const s = await state();
      expect(s.outside, `${name}: nothing spills out of the screen`).toEqual(
        [],
      );
      for (const sel of shown) {
        expect(s.inside, `${name}: ${sel} is on screen`).toContain(sel);
      }
      for (const b of s.buttons) {
        expect(b.hit, `${name}: "${b.t}" is hittable`).toBe(true);
      }
      if (name === "Today") {
        expect(s.rows.length, "Today rows").toBeGreaterThanOrEqual(4);
        for (const r of s.rows) {
          expect(r.inside, "Today row fits the screen").toBe(true);
          expect(r.hit, "Today row is hittable").toBe(true);
        }
      }
    };

    await expectTab("Today", 4.36, [".day", ".pus"]);

    await page.locator("#scr .tb button").nth(1).click();
    await expectTab("Scan", 4.64, [".vf", "#vfc", "#found"]);

    await page.locator("#scr .tb button").nth(2).click();
    await expectTab("Map", 4.81, [".pn"]);

    await page.locator("#scr .tb button").nth(0).click();
    await expectTab("Today", 4.345, [".day", ".pus"]);

    tracker.assertClean();
    await context.close();
  });
});
