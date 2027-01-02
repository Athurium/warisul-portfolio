import { expect, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

interface Box {
  l: number;
  t: number;
  r: number;
  b: number;
}

const SIZES: Array<[number, number]> = [
  [320, 568],
  [360, 800],
  [390, 844],
  [412, 783],
  [667, 375],
  [844, 390],
  [768, 1024],
  [1366, 501],
  [1366, 600],
  [1366, 768],
  [1920, 1080],
];

async function measurePhone(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const q = (s: string) => document.querySelector<HTMLElement>(s);
    const boxOf = (el: Element): Box => {
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom };
    };
    const scr = q("#scr");
    if (!scr) throw new Error("missing #scr");
    const sr = scr.getBoundingClientRect();
    const ancestorsShown = (el: Element): boolean => {
      for (
        let n: Element | null = el;
        n && n !== document.body;
        n = n.parentElement
      ) {
        const cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden") return false;
      }
      return true;
    };
    const isShown = (el: Element): boolean => {
      if (!ancestorsShown(el)) return false;
      let op = 1;
      for (
        let n: Element | null = el;
        n && n !== scr.parentElement;
        n = n.parentElement
      ) {
        op *= Number(getComputedStyle(n).opacity);
      }
      if (op <= 0.05) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };
    const outside: Array<{ sel: string; box: Box }> = [];
    for (const sel of [
      ".day",
      ".vf",
      "#found",
      "#here",
      ".pn",
      ".pr",
      ".pus",
      ".ofl",
      ".tb",
      ".hms",
      ".sbr",
      ".isl",
    ]) {
      for (const el of document.querySelectorAll<HTMLElement>(sel)) {
        if (!isShown(el)) continue;
        const r = el.getBoundingClientRect();
        if (
          r.left < sr.left - 1 ||
          r.top < sr.top - 1 ||
          r.right > sr.right + 1 ||
          r.bottom > sr.bottom + 1
        ) {
          outside.push({ sel, box: boxOf(el) });
        }
      }
    }
    const clipped: Array<{
      sel: string;
      sw: number;
      cw: number;
      sh: number;
      ch: number;
    }> = [];
    for (const sel of [
      ".day li button",
      ".tb button",
      "#found",
      "#here",
      ".pus",
    ]) {
      for (const el of document.querySelectorAll<HTMLElement>(sel)) {
        if (!isShown(el)) continue;
        if (
          el.scrollWidth > el.clientWidth + 1 ||
          el.scrollHeight > el.clientHeight + 1
        ) {
          clipped.push({
            sel,
            sw: el.scrollWidth,
            cw: el.clientWidth,
            sh: el.scrollHeight,
            ch: el.clientHeight,
          });
        }
      }
    }
    const tabClip: Array<{
      t: string;
      top: number;
      bottom: number;
      scrBottom: number;
    }> = [];
    for (const b of document.querySelectorAll<HTMLElement>(".tb button")) {
      if (!isShown(b)) continue;
      const range = document.createRange();
      range.selectNodeContents(b);
      for (const r of range.getClientRects()) {
        if (r.width < 1 || r.height < 1) continue;
        if (
          r.top < sr.top - 0.5 ||
          r.bottom > sr.bottom + 0.5 ||
          r.left < sr.left - 0.5 ||
          r.right > sr.right + 0.5
        ) {
          tabClip.push({
            t: (b.textContent ?? "").trim(),
            top: r.top,
            bottom: r.bottom,
            scrBottom: sr.bottom,
          });
        }
      }
    }
    const tb = q(".tb");
    const tbTop = tb ? tb.getBoundingClientRect().top : sr.bottom;
    const rowsBehindTab: Box[] = [];
    for (const li of document.querySelectorAll<HTMLElement>(".day li")) {
      if (!isShown(li)) continue;
      const btn = li.querySelector<HTMLElement>("button") ?? li;
      const r = btn.getBoundingClientRect();
      if (r.bottom > tbTop + 0.5) rowsBehindTab.push(boxOf(btn));
    }
    const pus = q(".pus");
    const pusShown = Boolean(pus && isShown(pus));
    let pusOnTop = false;
    let pusSolid = false;
    let pusClearStatus = false;
    if (pus && pusShown) {
      const pr = pus.getBoundingClientRect();
      const sbr = q(".sbr");
      const sbrBottom = sbr ? sbr.getBoundingClientRect().bottom : sr.top;
      pusClearStatus = pr.top >= sbrBottom - 0.5;
      const bg = getComputedStyle(pus).backgroundColor;
      const alphaMatch = bg.match(/rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/);
      pusSolid =
        bg !== "transparent" && (!alphaMatch || Number(alphaMatch[1]) >= 0.99);
      const pts = [
        [pr.left + pr.width / 2, pr.top + pr.height / 2],
        [pr.left + 8, pr.top + pr.height / 2],
        [pr.right - 8, pr.top + pr.height / 2],
      ];
      pusOnTop = pts.every(([x, y]) => {
        const hit = document.elementFromPoint(x, y);
        return Boolean(hit && (hit === pus || pus.contains(hit)));
      });
    }
    const rel = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        t: +(r.top - sr.top).toFixed(1),
        h: +r.height.toFixed(1),
      };
    };
    const appLayout = {
      day: rel(q(".day")),
      h3: rel(q(".day h3")),
      hzc: rel(q(".hzc")),
      ul: rel(q(".day ul")),
      tb: rel(q(".tb")),
      rows: [...document.querySelectorAll<HTMLElement>(".day li")].map(
        (li) => ({
          shown: isShown(li),
          ...(rel(li) ?? { t: 0, h: 0 }),
        }),
      ),
    };
    const isl = q(".isl");
    const islRect = isl && isShown(isl) ? isl.getBoundingClientRect() : null;
    const statusTouches: Array<{ n: string; box: Box }> = [];
    let statusClock = false;
    let statusBattery = false;
    const checkStatus = (n: string, el: Element) => {
      if (!islRect) return;
      const r = el.getBoundingClientRect();
      if (
        Math.min(r.right, islRect.right) - Math.max(r.left, islRect.left) >
          0.1 &&
        Math.min(r.bottom, islRect.bottom) - Math.max(r.top, islRect.top) > 0.1
      ) {
        statusTouches.push({ n, box: boxOf(el) });
      }
    };
    const clock = q(".sbr > span");
    if (clock && isShown(clock)) {
      statusClock = true;
      checkStatus("clock", clock);
    }
    const sig = q("#sig");
    if (sig && isShown(sig)) checkStatus("signal", sig);
    for (const el of document.querySelectorAll(".sbr svg > rect")) {
      if (!isShown(el)) continue;
      statusBattery = true;
      checkStatus("battery", el);
    }
    const pn = q(".pn");
    let pinIsland: Box | null = null;
    if (pn && isl && isShown(pn) && isShown(isl)) {
      const a = pn.getBoundingClientRect();
      const b = isl.getBoundingClientRect();
      if (
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0
      ) {
        pinIsland = boxOf(pn);
      }
    }
    return {
      outside,
      clipped,
      tabClip,
      rowsBehindTab,
      pusShown,
      pusOnTop,
      pusSolid,
      pusClearStatus,
      appLayout,
      pinIsland,
      statusTouches,
      statusClock,
      statusBattery,
      rowsShown: [...document.querySelectorAll<HTMLElement>(".day li")].filter(
        isShown,
      ).length,
    };
  });
}

test.describe("demo phone app fits its frame (#78)", () => {
  test("tabs, list, notification, and labels fit at every size", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, height] of SIZES) {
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

        const tabs: Array<["Today" | "Scan" | "Map", number]> = [
          ["Today", 4.4],
          ["Scan", 4.64],
          ["Map", 4.81],
        ];

        const check = async (tab: string, withPus: boolean) => {
          const m = await measurePhone(page);
          expect(
            m.outside,
            `${label} ${tab} (pus=${withPus}): elements inside screen`,
          ).toEqual([]);
          expect(
            m.clipped,
            `${label} ${tab} (pus=${withPus}): no clipped boxes`,
          ).toEqual([]);
          expect(
            m.tabClip,
            `${label} ${tab} (pus=${withPus}): tab labels visible`,
          ).toEqual([]);
          expect(
            m.rowsBehindTab,
            `${label} ${tab} (pus=${withPus}): list clear of tab bar`,
          ).toEqual([]);
          expect(
            m.pinIsland,
            `${label} ${tab} (pus=${withPus}): pin clear of cutout`,
          ).toBeNull();
          if (withPus) {
            expect(m.pusShown, `${label} ${tab}: notification shown`).toBe(
              true,
            );
            expect(
              m.pusSolid,
              `${label} ${tab}: notification background is solid`,
            ).toBe(true);
            expect(
              m.pusClearStatus,
              `${label} ${tab}: notification clears status bar`,
            ).toBe(true);
            expect(
              m.pusOnTop,
              `${label} ${tab}: notification lies on top of app`,
            ).toBe(true);
          } else if (tab === "Today") {
            expect(
              m.rowsShown,
              `${label} Today: at least one order row`,
            ).toBeGreaterThanOrEqual(1);
          }
          return m;
        };

        const sameLayout = (
          a: Awaited<ReturnType<typeof measurePhone>>["appLayout"],
          b: Awaited<ReturnType<typeof measurePhone>>["appLayout"],
          msg: string,
        ) => {
          for (const k of ["h3", "hzc", "ul", "tb"] as const) {
            const x = a[k];
            const y = b[k];
            expect(Boolean(x), `${msg}: ${k} present`).toBe(Boolean(y));
            if (x && y) {
              expect(
                Math.abs(x.t - y.t),
                `${msg}: ${k} top unchanged`,
              ).toBeLessThanOrEqual(0.5);
              expect(
                Math.abs(x.h - y.h),
                `${msg}: ${k} height unchanged`,
              ).toBeLessThanOrEqual(0.5);
            }
          }
          expect(
            a.rows.map((r) => r.shown),
            `${msg}: visible task rows unchanged`,
          ).toEqual(b.rows.map((r) => r.shown));
          for (let i = 0; i < a.rows.length; i++) {
            if (!a.rows[i].shown) continue;
            expect(
              Math.abs(a.rows[i].t - b.rows[i].t),
              `${msg}: row ${i} top unchanged`,
            ).toBeLessThanOrEqual(0.5);
            expect(
              Math.abs(a.rows[i].h - b.rows[i].h),
              `${msg}: row ${i} height unchanged`,
            ).toBeLessThanOrEqual(0.5);
          }
        };

        const beforeByTab: Record<
          string,
          Awaited<ReturnType<typeof measurePhone>>["appLayout"]
        > = {};
        for (const [tab, pos] of tabs) {
          await goToPos(page, pos);
          beforeByTab[tab] = (await check(tab, false)).appLayout;
        }

        for (const [tab, pos] of tabs) {
          await goToPos(page, 4.35);
          await page.locator('.cb[data-j="0"]').click();
          await page.evaluate((p) => {
            const w = window as unknown as {
              HZ: { y: (p: number) => number };
            };
            window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
          }, pos);
          await page.waitForTimeout(40);
          await page.evaluate(() => {
            (
              window as unknown as { HZ: { draw: (t: number) => void } }
            ).HZ.draw(performance.now());
          });
          await page.waitForTimeout(20);
          const during = (await check(tab, true)).appLayout;
          sameLayout(beforeByTab[tab], during, `${label} ${tab} during push`);
          if (tab === "Today") {
            // Also verify scroll-triggered notification (4.30..4.365) moves nothing:
            // just before (4.29), during (4.34), and after (4.39).
            await goToPos(page, 4.29, 0, 0.002);
            const justBefore = (await check(tab, false)).appLayout;
            await goToPos(page, 4.34, 0, 0.002);
            const scrollDuring = (await check(tab, true)).appLayout;
            await goToPos(page, 4.39, 0, 0.002);
            const justAfter = (await check(tab, false)).appLayout;
            sameLayout(
              justBefore,
              scrollDuring,
              `${label} Today scroll before vs during`,
            );
            sameLayout(
              justBefore,
              justAfter,
              `${label} Today scroll before vs after`,
            );
          }
        }

        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });

  test("status bar items stay clear of the camera cutout", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const sizes: Array<[number, number]> = [
      ...SIZES,
      [568, 320],
      [640, 360],
      [720, 450],
      [740, 360],
      [932, 430],
    ];
    for (const [width, height] of sizes) {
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
        const m = await measurePhone(page);
        expect(
          m.statusTouches,
          `${label}: status bar items clear of cutout`,
        ).toEqual([]);
        expect(m.statusClock, `${label}: clock shown`).toBe(true);
        expect(m.statusBattery, `${label}: battery shown`).toBe(true);
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });

  test("map pin stays below the camera cutout on a 412 px phone", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 783 },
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
      let hit = false;
      for (let pos = 4.66; pos <= 4.95; pos += 0.02) {
        await page.evaluate((p) => {
          const w = window as unknown as {
            HZ: { y: (p: number) => number; draw: (t: number) => void };
          };
          window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
          w.HZ.draw(9000);
        }, pos);
        await page.waitForTimeout(15);
        const overlap = await page.evaluate(() => {
          const pn = document.querySelector<HTMLElement>(".pn");
          const isl = document.querySelector<HTMLElement>(".isl");
          if (!pn || !isl) return false;
          const cs = getComputedStyle(pn);
          if (cs.visibility === "hidden" || Number(cs.opacity) < 0.05)
            return false;
          const a = pn.getBoundingClientRect();
          const b = isl.getBoundingClientRect();
          return (
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0
          );
        });
        if (overlap) hit = true;
      }
      expect(hit, "pin never touches the camera cutout").toBe(false);
      tracker.assertClean();
    } finally {
      await ctx.close();
    }
  });
  test("rows settle completely when scrolling into Today in steps", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const step = (page: import("@playwright/test").Page, to: number) =>
      page.evaluate(async (p) => {
        const w = window as unknown as {
          HZ: { y: (p: number) => number };
        };
        window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
        await new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => resolve(null)),
          ),
        );
      }, to);
    const waitPos = (page: import("@playwright/test").Page, to: number) =>
      page.waitForFunction(
        (p) => {
          const w = window as unknown as {
            HZ: { s: { pos: number } };
          };
          return Math.abs(w.HZ.s.pos - p) < 0.02;
        },
        to,
        { timeout: 20_000 },
      );
    const walk = async (
      page: import("@playwright/test").Page,
      from: number,
      to: number,
    ) => {
      await step(page, from);
      await waitPos(page, from);
      const dir = Math.sign(to - from);
      for (
        let p = from;
        dir > 0 ? p < to : p > to;
        p = dir > 0 ? Math.min(to, p + 0.05) : Math.max(to, p - 0.05)
      ) {
        await step(page, p);
      }
      await step(page, to);
      await waitPos(page, to);
      await page.waitForTimeout(120);
    };
    const rowCount = (page: import("@playwright/test").Page) =>
      page.evaluate(
        () =>
          [...document.querySelectorAll<HTMLElement>(".day li")].filter(
            (li) => {
              const cs = getComputedStyle(li);
              const r = li.getBoundingClientRect();
              return (
                cs.display !== "none" &&
                cs.visibility !== "hidden" &&
                Number(cs.opacity) > 0.05 &&
                r.width > 1 &&
                r.height > 1
              );
            },
          ).length,
      );
    for (const [width, height] of [
      [1440, 900],
      [412, 783],
      [390, 844],
    ] as const) {
      for (const dir of ["above", "below"] as const) {
        const ctx = await browser.newContext({
          viewport: { width, height },
        });
        const page = await ctx.newPage();
        const tracker = trackErrors(page);
        try {
          await page.goto("/");
          await waitForReady(page, tracker);
          if (dir === "above") {
            await walk(page, 4.05, 4.25);
          } else {
            await walk(page, 4.55, 4.25);
          }
          expect(
            await rowCount(page),
            `${width}x${height} from ${dir}: all four order rows shown`,
          ).toBe(4);
          tracker.assertClean();
        } finally {
          await ctx.close();
        }
      }
    }
  });

  test("demo phone glides in from below without jumping or overshooting (#117)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, height, isMobile, reducedMotion] of [
      [412, 783, true, "reduce"],
      [412, 783, true, "no-preference"],
      [1280, 800, false, "reduce"],
      [667, 375, true, "reduce"],
    ] as const) {
      const label = `${width}x${height} (${reducedMotion})`;
      const ctx = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 1,
        isMobile,
        hasTouch: isMobile,
        reducedMotion,
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);

        // Before the rise, the phone must be off screen and non-interactive.
        await goToPos(page, 4.05, 0, 0.002);
        await page.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(r)),
            ),
        );
        const beforeState = await page.evaluate(() => {
          const pw = document.getElementById("pw");
          const phn = document.getElementById("phn");
          const btn = document.querySelector<HTMLButtonElement>(".tb button");
          if (!pw || !phn || !btn) throw new Error("missing phone nodes");
          btn.focus();
          const cs = getComputedStyle(pw);
          const pr = phn.getBoundingClientRect();
          const hiddenTree =
            cs.display === "none" ||
            cs.visibility === "hidden" ||
            (pw.inert && pw.getAttribute("aria-hidden") === "true");
          return {
            display: cs.display,
            hiddenTree,
            focused: document.activeElement === btn,
            top: pr.top,
            vh: window.innerHeight,
          };
        });
        expect(beforeState.hiddenTree, `${label}: not exposed at 4.05`).toBe(
          true,
        );
        expect(beforeState.focused, `${label}: not focusable at 4.05`).toBe(
          false,
        );
        if (beforeState.display !== "none") {
          expect(
            beforeState.top,
            `${label}: staged strictly below viewport at 4.05`,
          ).toBeGreaterThanOrEqual(beforeState.vh);
        }

        // Measure resting top at 4.30.
        await goToPos(page, 4.3, 0, 0.002);
        const restState = await page.evaluate(() => {
          const pw = document.getElementById("pw");
          const phn = document.getElementById("phn");
          if (!pw || !phn) throw new Error("missing phone nodes");
          return {
            inert: Boolean(pw.inert),
            ariaHidden: pw.getAttribute("aria-hidden"),
            top: phn.getBoundingClientRect().top,
            height: phn.getBoundingClientRect().height,
          };
        });
        expect(restState.inert, `${label}: interactive at 4.30`).toBe(false);
        expect(restState.ariaHidden, `${label}: readable at 4.30`).toBeNull();

        // Walk down then back up across 4.05..4.30 in fixed scroll steps.
        await goToPos(page, 4.05, 0, 0.002);
        const samples = await page.evaluate(async (isReduce) => {
          const w = window as unknown as {
            HZ: {
              y: (p: number) => number;
              draw: (t: number) => void;
              s: { pos: number };
            };
          };
          const pw = document.getElementById("pw");
          const phn = document.getElementById("phn");
          if (!pw || !phn) throw new Error("missing phone nodes");
          const y0 = w.HZ.y(4.05);
          const y1 = w.HZ.y(4.3);
          const step = Math.max(25, Math.round((y1 - y0) / 40));
          const read = (dir: "down" | "up") => {
            const cs = getComputedStyle(pw);
            const shown = cs.display !== "none" && cs.visibility !== "hidden";
            return {
              dir,
              effY: w.HZ.y(w.HZ.s.pos),
              pos: w.HZ.s.pos,
              shown,
              top: phn.getBoundingClientRect().top,
              vh: window.innerHeight,
            };
          };
          const out: Array<ReturnType<typeof read>> = [];
          const stepTo = async (y: number) => {
            window.scrollTo({ top: y, behavior: "instant" });
            if (isReduce) {
              w.HZ.draw(9000);
            } else {
              for (let f = 0; f < 4; f++) {
                await new Promise((r) => requestAnimationFrame(r));
              }
            }
          };
          await stepTo(y0);
          out.push(read("down"));
          for (let y = y0 + step; y < y1; y += step) {
            await stepTo(y);
            out.push(read("down"));
          }
          await stepTo(y1);
          out.push(read("down"));
          for (let y = y1 - step; y > y0; y -= step) {
            await stepTo(y);
            out.push(read("up"));
          }
          await stepTo(y0);
          out.push(read("up"));
          return out;
        }, reducedMotion === "reduce");

        let minTop = Infinity;
        for (const dir of ["down", "up"] as const) {
          const list = samples.filter((s) => s.dir === dir);
          for (let i = 1; i < list.length; i++) {
            const prev = list[i - 1];
            const curr = list[i];
            if (curr.shown && curr.top < minTop) minTop = curr.top;
            const dEff = Math.abs(curr.effY - prev.effY);
            if (!prev.shown && curr.shown) {
              expect(
                curr.vh - curr.top,
                `${label} ${dir}: first visible peek at ${curr.pos.toFixed(3)}`,
              ).toBeLessThanOrEqual(60);
              continue;
            }
            if (prev.shown && curr.shown && dEff > 1) {
              const speed = Math.abs(curr.top - prev.top) / dEff;
              expect(
                speed,
                `${label} ${dir}: speed ${prev.pos.toFixed(3)}->${curr.pos.toFixed(3)}`,
              ).toBeLessThanOrEqual(1.25);
            }
          }
        }
        expect(
          minTop,
          `${label}: never overshoots above resting top`,
        ).toBeGreaterThanOrEqual(restState.top - 2);
        // At 4.10 the phone is still completely below the bottom edge.
        await goToPos(page, 4.1, 0, 0.002);
        const at410 = await page.evaluate(() => {
          const pw = document.getElementById("pw");
          const phn = document.getElementById("phn");
          if (!pw || !phn) throw new Error("missing phone nodes");
          return {
            top: phn.getBoundingClientRect().top,
            vh: window.innerHeight,
            inert: Boolean(pw.inert),
            ariaHidden: pw.getAttribute("aria-hidden"),
          };
        });
        expect(
          at410.top,
          `${label}: fully below viewport at 4.10`,
        ).toBeGreaterThanOrEqual(at410.vh);
        expect(at410.inert, `${label}: inert at 4.10`).toBe(true);
        expect(at410.ariaHidden, `${label}: aria-hidden at 4.10`).toBe("true");

        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });

  test("folding land sheet stays covered by the phone before vanishing (#117)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, height, isMobile] of [
      [320, 568, true],
      [412, 783, true],
      [667, 375, true],
      [844, 390, true],
      [1280, 800, false],
      [1366, 501, false],
      [1920, 1080, false],
    ] as const) {
      const label = `${width}x${height}`;
      const ctx = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 1,
        isMobile,
        hasTouch: isMobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);
        const results = await page.evaluate(() => {
          const w = window as unknown as {
            HZ: {
              Z: number;
              G: {
                at: (x: number, y: number, z: number) => number[] | null;
              };
              WD: { scene: string; B: { V: Float32Array } };
              s: { mapk?: number };
              y: (p: number) => number;
              draw: (t: number) => void;
            };
          };
          const phn = document.getElementById("phn");
          if (!phn) throw new Error("missing #phn");
          const check = (pos: number, dir: "down" | "up") => {
            window.scrollTo({ top: w.HZ.y(pos), behavior: "instant" });
            w.HZ.draw(9000);
            const scene = w.HZ.WD.scene;
            const mapk = w.HZ.s.mapk ?? 1;
            const V = w.HZ.WD.B.V;
            let minX = Infinity;
            let maxX = -Infinity;
            let minY = Infinity;
            let maxY = -Infinity;
            for (let i = 0; i < V.length; i += 3) {
              const a = w.HZ.G.at(V[i], V[i + 1], V[i + 2]);
              if (!a) continue;
              const x = a[0] * w.HZ.Z;
              const y = a[1] * w.HZ.Z;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
            const pr = phn.getBoundingClientRect();
            return {
              dir,
              pos,
              scene,
              mapk,
              hasSheet: minX < Infinity,
              sheet: [minX, minY, maxX, maxY],
              phn: [pr.left, pr.top, pr.right, pr.bottom],
            };
          };
          const out: Array<ReturnType<typeof check>> = [];
          for (let i = 10; i <= 30; i++) out.push(check(4 + i / 100, "down"));
          for (let i = 30; i >= 10; i--) out.push(check(4 + i / 100, "up"));
          return out;
        });

        for (const r of results) {
          if (r.scene !== "map" || !r.hasSheet) continue;
          // Once the folded map shrinks below 0.58 scale, the phone must fully
          // cover its bounding box so no small sheet floats outside the phone.
          if (r.mapk < 0.58) {
            expect(
              r.sheet[0],
              `${label} ${r.dir} ${r.pos.toFixed(2)}: sheet left covered`,
            ).toBeGreaterThanOrEqual(r.phn[0] - 2);
            expect(
              r.sheet[2],
              `${label} ${r.dir} ${r.pos.toFixed(2)}: sheet right covered`,
            ).toBeLessThanOrEqual(r.phn[2] + 2);
            expect(
              r.sheet[1],
              `${label} ${r.dir} ${r.pos.toFixed(2)}: sheet top covered`,
            ).toBeGreaterThanOrEqual(r.phn[1] - 2);
            expect(
              r.sheet[3],
              `${label} ${r.dir} ${r.pos.toFixed(2)}: sheet bottom covered`,
            ).toBeLessThanOrEqual(r.phn[3] + 2);
          }
        }
        // The last drawn map steps before dunes must already be tucked behind the phone.
        const lastDownMap = [...results]
          .filter((r) => r.dir === "down" && r.scene === "map")
          .at(-1);
        expect(
          lastDownMap,
          `${label}: has map scene before dunes`,
        ).toBeDefined();
        if (lastDownMap) {
          expect(
            lastDownMap.mapk,
            `${label}: map finishes shrinking before vanishing`,
          ).toBeLessThan(0.5);
          expect(
            lastDownMap.sheet[1],
            `${label}: last map top behind phone`,
          ).toBeGreaterThanOrEqual(lastDownMap.phn[1] - 2);
          expect(
            lastDownMap.sheet[0],
            `${label}: last map left behind phone`,
          ).toBeGreaterThanOrEqual(lastDownMap.phn[0] - 2);
          expect(
            lastDownMap.sheet[2],
            `${label}: last map right behind phone`,
          ).toBeLessThanOrEqual(lastDownMap.phn[2] + 2);
        }

        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });

  test("Today shows all four tasks on 360x700 to 412x800 even with 10% larger text (#121)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, height, textScale, minRows] of [
      [360, 700, 1, 4],
      [360, 700, 1.1, 4],
      [384, 740, 1, 4],
      [384, 740, 1.1, 4],
      [412, 740, 1, 4],
      [412, 740, 1.1, 4],
      [412, 783, 1, 4],
      [412, 783, 1.1, 4],
      [412, 800, 1, 4],
      [412, 800, 1.1, 4],
      [320, 568, 1, 3],
      [667, 375, 1, 1],
      [1280, 800, 1, 4],
    ] as const) {
      const label = `${width}x${height} text=${textScale}x`;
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
        if (textScale !== 1) {
          await page.addInitScript((s) => {
            addEventListener("DOMContentLoaded", () => {
              const st = document.createElement("style");
              st.textContent = `#scr{font-size:${(14 * s).toFixed(2)}px!important}.day h3{font-size:${(30 * s).toFixed(2)}px!important}.day li b{font-size:${(14 * s).toFixed(2)}px!important}.day li small{font-size:${(13 * s).toFixed(2)}px!important}.day li button{min-height:${(56 * s).toFixed(2)}px!important}.tb button{font-size:${(12 * s).toFixed(2)}px!important}`;
              document.head.append(st);
            });
          }, textScale);
        }
        await page.goto("/");
        await waitForReady(page, tracker);
        await goToPos(page, 4.4, 0, 0.002);
        const m = await page.evaluate(() => {
          const q = (s: string) => document.querySelector<HTMLElement>(s);
          const hzc = q(".hzc");
          const hzcLbl = q(".hzc span");
          const ul = q(".day ul");
          const tb = q(".tb");
          const ofl = q(".ofl");
          const h3 = q(".day h3");
          if (!hzc || !ul || !tb || !ofl || !h3)
            throw new Error("missing nodes");
          const rows = [...document.querySelectorAll<HTMLElement>(".day li")];
          const shown = rows.filter(
            (li) => getComputedStyle(li).display !== "none",
          );
          const rowH = rows[0].getBoundingClientRect().height;
          const lastBottom = shown.length
            ? (shown.at(-1)?.getBoundingClientRect().bottom ?? 0)
            : ul.getBoundingClientRect().top;
          const tbTop = tb.getBoundingClientRect().top;
          const scrRect = (q("#scr") as HTMLElement).getBoundingClientRect();
          const tbRect = tb.getBoundingClientRect();
          const hzcRect = hzc.getBoundingClientRect();
          const oflRect = ofl.getBoundingClientRect();
          const lblShown = Boolean(
            hzcLbl && getComputedStyle(hzcLbl).display !== "none",
          );
          const lblInside =
            !lblShown ||
            !hzcLbl ||
            (hzcLbl.getBoundingClientRect().bottom <= hzcRect.bottom - 1 &&
              hzcLbl.getBoundingClientRect().top >= hzcRect.top);
          const shownBorders = shown.map((li) => {
            const cs = getComputedStyle(li);
            return {
              color: cs.borderBottomColor,
              width: Number.parseFloat(cs.borderBottomWidth) || 0,
            };
          });
          return {
            shown: shown.length,
            rowH,
            gap: tbTop - lastBottom,
            hzcH: hzcRect.height,
            oflTouchesTab: Math.abs(tbRect.top - oflRect.bottom),
            oflFullWidth:
              Math.abs(oflRect.left - scrRect.left) <= 1 &&
              Math.abs(oflRect.right - scrRect.right) <= 1,
            oflClearLastRow: oflRect.top - lastBottom,
            lblInside,
            shownBorders,
          };
        });
        expect(m.shown, `${label}: visible task rows`).toBeGreaterThanOrEqual(
          minRows,
        );
        if (m.shownBorders.length > 0) {
          const lastBorder = m.shownBorders[m.shownBorders.length - 1];
          expect(
            lastBorder.color === "rgba(0, 0, 0, 0)" || lastBorder.width === 0,
            `${label}: last visible row hides bottom divider`,
          ).toBe(true);
          for (let i = 0; i < m.shownBorders.length - 1; i++) {
            expect(
              m.shownBorders[i].color !== "rgba(0, 0, 0, 0)" &&
                m.shownBorders[i].width >= 1,
              `${label}: row ${i} keeps bottom divider`,
            ).toBe(true);
          }
        }
        expect(m.gap, `${label}: rows clear of tab bar`).toBeGreaterThanOrEqual(
          -0.5,
        );
        expect(
          m.hzcH,
          `${label}: horizon picture keeps height`,
        ).toBeGreaterThanOrEqual(width === 667 && height === 375 ? 20 : 31);
        expect(m.lblInside, `${label}: horizon label readable inside box`).toBe(
          true,
        );
        expect(
          m.oflTouchesTab,
          `${label}: offline strip bottom touches tab bar top (#138)`,
        ).toBeLessThanOrEqual(1);
        expect(
          m.oflFullWidth,
          `${label}: offline strip spans full phone screen width (#138)`,
        ).toBe(true);
        expect(
          m.oflClearLastRow,
          `${label}: offline strip clears all visible tasks (#138)`,
        ).toBeGreaterThanOrEqual(-0.5);
        if (m.shown < 4) {
          expect(
            m.gap,
            `${label}: no near-row empty gap when rows hidden`,
          ).toBeLessThan(m.rowH * 0.7);
        }
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });

  test("staged and dipped demo phone stays below the screen when the address bar hides (#117)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, svh, lvh] of [
      [412, 783, 839],
      [667, 375, 431],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width, height: svh },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
      });
      await ctx.addInitScript(
        ([sh, lh]) => {
          const orig = Element.prototype.getBoundingClientRect;
          Element.prototype.getBoundingClientRect = function (this: Element) {
            const h = (this as HTMLElement).style?.height;
            if (h === "100svh") return new DOMRect(0, 0, 0, sh);
            if (h === "100lvh") return new DOMRect(0, 0, 0, lh);
            return orig.call(this);
          };
          addEventListener("DOMContentLoaded", () => {
            const fixCss = () => {
              for (const el of document.querySelectorAll("section")) {
                const h = el.style?.height;
                if (h?.endsWith("svh")) {
                  el.style.setProperty(
                    "height",
                    `${(Number.parseFloat(h) * sh) / 100}px`,
                    "important",
                  );
                }
              }
            };
            const main = document.querySelector("main") ?? document.body;
            new MutationObserver(fixCss).observe(main, {
              childList: true,
              subtree: true,
            });
            fixCss();
            const st = document.createElement("style");
            st.textContent = `.st{height:${sh}px!important}`;
            document.head.append(st);
          });
        },
        [svh, lvh],
      );
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);

        const checkBar = async (barState: "visible" | "hidden", ih: number) => {
          const label = `${width}x${svh}->${lvh} bar=${barState}`;
          const rows = await page.evaluate(() => {
            const w = window as unknown as {
              HZ: { y: (p: number) => number; draw: (t: number) => void };
            };
            const pw = document.getElementById("pw");
            if (!pw) throw new Error("missing #pw");
            const parts = [
              document.getElementById("phn"),
              document.getElementById("bd"),
              document.querySelector("#phn .sd"),
              ...document.querySelectorAll("#phn .ky"),
            ].filter((e): e is Element => Boolean(e));
            const positions: number[] = [];
            for (let i = 0; i <= 14; i++)
              positions.push(+(4 + i / 100).toFixed(2));
            for (let i = 47; i <= 55; i++)
              positions.push(+(4 + i / 100).toFixed(2));
            return positions.map((pos) => {
              window.scrollTo({ top: w.HZ.y(pos), behavior: "instant" });
              w.HZ.draw(9000);
              const disp = getComputedStyle(pw).display;
              const minTop = Math.min(
                ...parts.map((e) => e.getBoundingClientRect().top),
              );
              return {
                pos,
                ih: window.innerHeight,
                disp,
                inert: Boolean(pw.inert),
                aria: pw.getAttribute("aria-hidden"),
                minTop,
              };
            });
          });
          for (const r of rows) {
            expect(r.ih, `${label} ${r.pos}: innerHeight`).toBe(ih);
            // Parked positions: initial staging (4.01..4.10) and full dip (4.48..4.54).
            const parked =
              (r.pos >= 4.01 && r.pos <= 4.1) ||
              (r.pos >= 4.48 && r.pos <= 4.54);
            if (parked && r.disp !== "none") {
              expect(
                r.minTop,
                `${label} ${r.pos}: parked phone stays below bottom`,
              ).toBeGreaterThanOrEqual(r.ih);
              expect(r.inert, `${label} ${r.pos}: parked phone is inert`).toBe(
                true,
              );
              expect(
                r.aria,
                `${label} ${r.pos}: parked phone is aria-hidden`,
              ).toBe("true");
            }
            // Whenever actually below screen, must be inert and aria-hidden;
            // once clearly on screen, must not be inert.
            if (r.disp !== "none" && r.minTop >= r.ih + 4) {
              expect(
                r.inert,
                `${label} ${r.pos}: off-screen phone is inert`,
              ).toBe(true);
              expect(
                r.aria,
                `${label} ${r.pos}: off-screen phone is aria-hidden`,
              ).toBe("true");
            }
            if (r.disp !== "none" && r.minTop < r.ih - 8) {
              expect(
                r.inert,
                `${label} ${r.pos}: visible phone is interactive`,
              ).toBe(false);
              expect(
                r.aria,
                `${label} ${r.pos}: visible phone is readable`,
              ).toBeNull();
            }
          }
        };

        await checkBar("visible", svh);
        await page.setViewportSize({ width, height: lvh });
        await page.waitForTimeout(220);
        await checkBar("hidden", lvh);
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });

  test("demo app never overlaps the status bar while switching pages (#122)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, svh, lvh, isMobile] of [
      [412, 783, 839, true],
      [667, 375, 0, true],
      [1280, 800, 0, false],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width, height: svh },
        deviceScaleFactor: 1,
        isMobile,
        hasTouch: isMobile,
        reducedMotion: "reduce",
      });
      if (lvh > 0) {
        await ctx.addInitScript(
          ([sh, lh]) => {
            const orig = Element.prototype.getBoundingClientRect;
            Element.prototype.getBoundingClientRect = function (this: Element) {
              const h = (this as HTMLElement).style?.height;
              if (h === "100svh") return new DOMRect(0, 0, 0, sh);
              if (h === "100lvh") return new DOMRect(0, 0, 0, lh);
              return orig.call(this);
            };
            addEventListener("DOMContentLoaded", () => {
              const fixCss = () => {
                for (const el of document.querySelectorAll("section")) {
                  const h = el.style?.height;
                  if (h?.endsWith("svh")) {
                    el.style.setProperty(
                      "height",
                      `${(Number.parseFloat(h) * sh) / 100}px`,
                      "important",
                    );
                  }
                }
              };
              const main = document.querySelector("main") ?? document.body;
              new MutationObserver(fixCss).observe(main, {
                childList: true,
                subtree: true,
              });
              fixCss();
              const st = document.createElement("style");
              st.textContent = `.st{height:${sh}px!important}`;
              document.head.append(st);
            });
          },
          [svh, lvh],
        );
      }
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);

        const scan = async (tag: string) => {
          const hits = await page.evaluate(() => {
            const w = window as unknown as {
              HZ: {
                y: (p: number) => number;
                draw: (t: number) => void;
                s: { tab: number };
              };
            };
            const pw = document.getElementById("pw");
            const phn = document.getElementById("phn");
            const scr = document.getElementById("scr");
            const sbr = document.querySelector<HTMLElement>(".sbr");
            const day = document.querySelector<HTMLElement>(".day");
            const vf = document.querySelector<HTMLElement>(".vf");
            if (!pw || !phn || !scr || !sbr || !day || !vf) {
              throw new Error("missing demo phone nodes");
            }
            const effOp = (el: Element) => {
              let op = 1;
              for (
                let n: Element | null = el;
                n && n !== scr;
                n = n.parentElement
              ) {
                const cs = getComputedStyle(n);
                if (cs.display === "none" || cs.visibility === "hidden")
                  return 0;
                op *= Number(cs.opacity);
              }
              return op;
            };
            const checkCurrent = (pos: number, dir: string) => {
              const out: string[] = [];
              if (getComputedStyle(pw).display === "none") return out;
              const pr = phn.getBoundingClientRect();
              const onScreen = pr.top < window.innerHeight - 1 && pr.bottom > 1;
              if (!onScreen) return out;
              const sr = sbr.getBoundingClientRect();
              const dayOp = effOp(day);
              if (dayOp > 0.05) {
                for (const el of day.querySelectorAll<HTMLElement>(
                  "h3, h3 i, .hzc, .hzc span, .hzc canvas, li, li button, li b, li small",
                )) {
                  if (effOp(el) <= 0.05) continue;
                  const r = el.getBoundingClientRect();
                  if (r.width < 1 || r.height < 1) continue;
                  const ovX =
                    Math.min(r.right, sr.right) - Math.max(r.left, sr.left);
                  const ovY =
                    Math.min(r.bottom, sr.bottom) - Math.max(r.top, sr.top);
                  if (ovX > 0.5 && ovY > 0.5) {
                    out.push(
                      `${dir} ${pos.toFixed(2)}: ${el.tagName}.${el.className} overlaps .sbr by ${ovY.toFixed(1)}px`,
                    );
                  }
                }
              }
              // Check leaving with Today unchanged while on screen at .44..47.
              if (pos >= 4.44 && pos <= 4.47) {
                if (w.HZ.s.tab !== 0 || dayOp < 0.95) {
                  out.push(
                    `${dir} ${pos.toFixed(2)}: left Today early (tab=${w.HZ.s.tab}, dayOp=${dayOp.toFixed(2)})`,
                  );
                }
              }
              // Check returning with Scan ready as soon as phone reappears (.548..58).
              if (pos >= 4.55 && pos <= 4.58) {
                if (w.HZ.s.tab !== 1 || effOp(vf) < 0.9) {
                  out.push(
                    `${dir} ${pos.toFixed(2)}: Scan not ready (tab=${w.HZ.s.tab}, vfOp=${effOp(vf).toFixed(2)})`,
                  );
                }
              }
              return out;
            };

            const problems: string[] = [];
            const seqs: Array<[string, number[]]> = [
              [
                "down-40-60",
                Array.from(
                  { length: 21 },
                  (_, i) => +(4.4 + i / 100).toFixed(2),
                ),
              ],
              [
                "up-60-40",
                Array.from(
                  { length: 21 },
                  (_, i) => +(4.6 - i / 100).toFixed(2),
                ),
              ],
              [
                "down-84-90",
                Array.from(
                  { length: 7 },
                  (_, i) => +(4.84 + i / 100).toFixed(2),
                ),
              ],
              [
                "up-90-84",
                Array.from(
                  { length: 7 },
                  (_, i) => +(4.9 - i / 100).toFixed(2),
                ),
              ],
            ];
            for (const [dir, list] of seqs) {
              for (const pos of list) {
                window.scrollTo({ top: w.HZ.y(pos), behavior: "instant" });
                w.HZ.draw(9000);
                problems.push(...checkCurrent(pos, dir));
              }
            }
            return problems;
          });
          expect(hits, `${tag}: no status bar overlaps`).toEqual([]);

          // Also check tapping each tab button from Today, Scan, and Map.
          for (const startPos of [4.4, 4.64, 4.81]) {
            for (let i = 0; i < 3; i++) {
              await goToPos(page, startPos, 0, 0.002);
              await page.locator(".tb button").nth(i).click();
              await page.waitForTimeout(40);
              const tapHits = await page.evaluate(() => {
                const sbr = document.querySelector<HTMLElement>(".sbr");
                const day = document.querySelector<HTMLElement>(".day");
                const scr = document.getElementById("scr");
                if (!sbr || !day || !scr) return [];
                const effOp = (el: Element) => {
                  let op = 1;
                  for (
                    let n: Element | null = el;
                    n && n !== scr;
                    n = n.parentElement
                  ) {
                    const cs = getComputedStyle(n);
                    if (cs.display === "none" || cs.visibility === "hidden")
                      return 0;
                    op *= Number(cs.opacity);
                  }
                  return op;
                };
                if (effOp(day) <= 0.05) return [];
                const sr = sbr.getBoundingClientRect();
                const out: string[] = [];
                for (const el of day.querySelectorAll<HTMLElement>(
                  "h3, h3 i, .hzc, .hzc span, .hzc canvas, li, li button, li b, li small",
                )) {
                  if (effOp(el) <= 0.05) continue;
                  const r = el.getBoundingClientRect();
                  if (r.width < 1 || r.height < 1) continue;
                  const ovX =
                    Math.min(r.right, sr.right) - Math.max(r.left, sr.left);
                  const ovY =
                    Math.min(r.bottom, sr.bottom) - Math.max(r.top, sr.top);
                  if (ovX > 0.5 && ovY > 0.5) {
                    out.push(
                      `${el.tagName}.${el.className} overlaps .sbr by ${ovY.toFixed(1)}px`,
                    );
                  }
                }
                return out;
              });
              expect(
                tapHits,
                `${tag} tap tab=${i} from ${startPos}: clear of .sbr`,
              ).toEqual([]);
            }
          }
        };

        await scan(`${width}x${svh} bar=visible`);
        if (lvh > 0) {
          await page.setViewportSize({ width, height: lvh });
          await page.waitForTimeout(220);
          await scan(`${width}x${lvh} bar=hidden`);
        }
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });

  test("demo phone sinks smoothly behind the horizon (#123)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, svh, lvh, isMobile, maxStepPx] of [
      [412, 783, 839, true, 45],
      [667, 375, 0, true, 45],
      [1280, 800, 0, false, 65],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width, height: svh },
        deviceScaleFactor: 1,
        isMobile,
        hasTouch: isMobile,
        reducedMotion: "reduce",
      });
      if (lvh > 0) {
        await ctx.addInitScript(
          ([sh, lh]) => {
            const orig = Element.prototype.getBoundingClientRect;
            Element.prototype.getBoundingClientRect = function (this: Element) {
              const h = (this as HTMLElement).style?.height;
              if (h === "100svh") return new DOMRect(0, 0, 0, sh);
              if (h === "100lvh") return new DOMRect(0, 0, 0, lh);
              return orig.call(this);
            };
            addEventListener("DOMContentLoaded", () => {
              const fixCss = () => {
                for (const el of document.querySelectorAll("section")) {
                  const h = el.style?.height;
                  if (h?.endsWith("svh")) {
                    el.style.setProperty(
                      "height",
                      `${(Number.parseFloat(h) * sh) / 100}px`,
                      "important",
                    );
                  }
                }
              };
              const main = document.querySelector("main") ?? document.body;
              new MutationObserver(fixCss).observe(main, {
                childList: true,
                subtree: true,
              });
              fixCss();
              const st = document.createElement("style");
              st.textContent = `.st{height:${sh}px!important}`;
              document.head.append(st);
            });
          },
          [svh, lvh],
        );
      }
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);

        const checkSink = async (tag: string) => {
          const rows = await page.evaluate(() => {
            const w = window as unknown as {
              HZ: {
                Z: number;
                G: { cy: number };
                y: (p: number) => number;
                draw: (t: number) => void;
              };
            };
            const pw = document.getElementById("pw");
            const phn = document.getElementById("phn");
            const bd = document.getElementById("bd");
            if (!pw || !phn || !bd) throw new Error("missing phone nodes");
            const read = (pos: number, dir: "down" | "up") => {
              window.scrollTo({ top: w.HZ.y(pos), behavior: "instant" });
              w.HZ.draw(9000);
              const cs = getComputedStyle(pw);
              const disp = cs.display;
              const pwr = pw.getBoundingClientRect();
              const pr = phn.getBoundingClientRect();
              const br = bd.getBoundingClientRect();
              const rawTop = Math.min(pr.top, br.top);
              const rawBot = Math.max(pr.bottom, br.bottom);
              const clipStr = pw.style.clipPath;
              const m = clipStr.match(
                /inset\(\s*([-\d.]+)px\s+([-\d.]+)px\s+([-\d.]+)px(?:\s+([-\d.]+)px)?\s*\)/,
              );
              const clipB = m ? Number.parseFloat(m[3]) : null;
              const cutY = clipB !== null ? pwr.bottom - clipB : null;
              const visBot = cutY !== null ? Math.min(rawBot, cutY) : rawBot;
              const visH = disp === "none" ? 0 : Math.max(0, visBot - rawTop);
              return {
                dir,
                pos,
                disp,
                rawTop,
                rawBot,
                clipB,
                cutY,
                visH,
                hy: w.HZ.G.cy * w.HZ.Z,
              };
            };
            const out: Array<ReturnType<typeof read>> = [];
            for (let i = 920; i <= 1000; i += 5)
              out.push(read(+(4 + i / 1000).toFixed(3), "down"));
            for (let i = 1000; i >= 920; i -= 5)
              out.push(read(+(4 + i / 1000).toFixed(3), "up"));
            return out;
          });
          for (const dir of ["down", "up"] as const) {
            const list = rows.filter((r) => r.dir === dir);
            for (let i = 1; i < list.length; i++) {
              const prev = list[i - 1];
              const curr = list[i];
              const dVisH = Math.abs(curr.visH - prev.visH);
              expect(
                dVisH,
                `${tag} ${dir} ${prev.pos.toFixed(3)}->${curr.pos.toFixed(3)}: visH ${prev.visH.toFixed(1)}->${curr.visH.toFixed(1)} (hy=${curr.hy.toFixed(1)})`,
              ).toBeLessThanOrEqual(maxStepPx);
            }
            const at5 = list.find((r) => r.pos === 5);
            expect(at5?.disp, `${tag} ${dir}: hidden at 5.000`).toBe("none");
          }
        };

        await checkSink(`${width}x${svh} bar=visible`);
        if (lvh > 0) {
          await page.setViewportSize({ width, height: lvh });
          await page.waitForTimeout(220);
          await checkSink(`${width}x${lvh} bar=hidden`);
        }
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });
});
