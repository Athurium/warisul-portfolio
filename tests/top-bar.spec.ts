import { type Browser, expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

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

async function openAt(
  browser: Browser,
  viewport: { width: number; height: number },
  opts: { touch?: boolean } = {},
) {
  const context = await browser.newContext({
    viewport,
    hasTouch: opts.touch ?? false,
  });
  const page = await context.newPage();
  const tracker = trackErrors(page);
  await page.goto("/");
  await waitForReady(page, tracker);
  return { context, page, tracker };
}

// The visible label of #all: only the span that is not display:none.
async function allLabel(page: Page): Promise<string> {
  return page.evaluate(() => {
    const b = document.querySelector("#all");
    if (!b) return "";
    return [...b.querySelectorAll("span")]
      .filter((s) => getComputedStyle(s).display !== "none")
      .map((s) => s.textContent)
      .join("");
  });
}

function brandLineTops(page: Page): Promise<number[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".brand span")].map((s) =>
      Math.round(s.getBoundingClientRect().top),
    ),
  );
}

const pos = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
  );

test.describe("top bar", () => {
  test("single-line brand and a clear header at 320, 390, 761, 844x390, and 1280", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const views = [
      { width: 320, height: 568, touch: true },
      { width: 390, height: 844, touch: true },
      { width: 761, height: 800, touch: false },
      { width: 844, height: 390, touch: true },
      { width: 1280, height: 800, touch: false },
    ];
    for (const v of views) {
      const label = `${v.width}x${v.height}`;
      const { context, page, tracker } = await openAt(browser, v, {
        touch: v.touch,
      });
      // Scroll so the brand is fully shown and the header is in its normal state.
      await goToPos(page, 1.42);
      const brand = await visibleBoxes(page, "header .brand");
      const dial = await visibleBoxes(page, "header #dial");
      const ctrls = await visibleBoxes(page, "header .rt .go");
      expect(brand.length, `${label}: brand`).toBe(1);
      expect(dial.length, `${label}: dial`).toBe(1);
      expect(
        ctrls.length,
        `${label}: right-side controls`,
      ).toBeGreaterThanOrEqual(1);

      const tops = await brandLineTops(page);
      expect(
        Math.max(...tops) - Math.min(...tops),
        `${label}: brand stays on one line`,
      ).toBeLessThanOrEqual(2);

      const all = [...brand, ...dial, ...ctrls];
      for (let i = 0; i < all.length; i++) {
        for (let j = i + 1; j < all.length; j++) {
          expect(
            overlaps(all[i], all[j]),
            `${label}: "${all[i].t}" overlaps "${all[j].t}"`,
          ).toBe(false);
        }
      }
      for (const b of all) {
        expect(b.x, `${label}: "${b.t}" left edge`).toBeGreaterThanOrEqual(-2);
        expect(b.x + b.w, `${label}: "${b.t}" right edge`).toBeLessThanOrEqual(
          v.width + 2,
        );
      }
      tracker.assertClean();
      await context.close();
    }
  });

  test("phone: the hero name lands in the bar as one line clear of the dial and Menu", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const v of [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
    ]) {
      const label = `${v.width}x${v.height}`;
      const { context, page, tracker } = await openAt(browser, v, {
        touch: true,
      });
      // End of the hero: the four words have flown into the brand.
      await goToPos(page, 0.9);
      await expect(page.locator("header .brand")).toHaveClass(/on/);
      const tops = await brandLineTops(page);
      expect(
        Math.max(...tops) - Math.min(...tops),
        `${label}: landed name is one line`,
      ).toBeLessThanOrEqual(2);
      const brand = await visibleBoxes(page, "header .brand");
      const dial = await visibleBoxes(page, "header #dial");
      const menu = await visibleBoxes(page, "header #all");
      expect(brand.length, `${label}: brand`).toBe(1);
      expect(menu.length, `${label}: Menu button`).toBe(1);
      for (const a of brand) {
        for (const b of [...dial, ...menu]) {
          expect(
            overlaps(a, b),
            `${label}: landed name overlaps "${b.t}"`,
          ).toBe(false);
        }
      }
      tracker.assertClean();
      await context.close();
    }
  });

  test("#map Close stays on screen when the sheet opens mid-page and after scrolling inside", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const v of [
      { width: 390, height: 844, touch: true },
      { width: 1280, height: 800, touch: false },
    ]) {
      const label = `${v.width}x${v.height}`;
      const { context, page, tracker } = await openAt(browser, v, {
        touch: v.touch,
      });
      await goToPos(page, 5.4);
      await page.locator("#all").click();
      await expect(page.locator("#map")).toHaveAttribute("open", "");
      const closeBox = () =>
        page.evaluate(() => {
          const cEl = document.querySelector("#map header [data-x]");
          const hEl = document.querySelector("#map header");
          if (!cEl || !hEl) throw new Error("map header missing");
          const c = cEl.getBoundingClientRect();
          const h = hEl.getBoundingClientRect();
          return {
            closeTop: c.top,
            closeBottom: c.bottom,
            headerTop: h.top,
            vh: innerHeight,
          };
        });
      let b = await closeBox();
      expect(b.closeTop, `${label}: Close top on open`).toBeGreaterThanOrEqual(
        0,
      );
      expect(
        b.closeBottom,
        `${label}: Close bottom on open`,
      ).toBeLessThanOrEqual(b.vh);
      // Scroll the sheet: the sticky header keeps Close on screen.
      await page.evaluate(() => {
        const m = document.querySelector("#map");
        if (m) m.scrollTop = 2000;
      });
      await page.waitForTimeout(150);
      b = await closeBox();
      expect(
        b.headerTop,
        `${label}: header sticks to the top`,
      ).toBeLessThanOrEqual(1);
      expect(
        b.closeTop,
        `${label}: Close top after scrolling`,
      ).toBeGreaterThanOrEqual(0);
      expect(
        b.closeBottom,
        `${label}: Close bottom after scrolling`,
      ).toBeLessThanOrEqual(b.vh);
      tracker.assertClean();
      await context.close();
    }
  });

  test("phone: Menu opens the sheet with Start a project and In short, and both work", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const { context, page, tracker } = await openAt(
      browser,
      { width: 390, height: 844 },
      { touch: true },
    );
    expect(await allLabel(page), "phone #all label").toBe("Menu");
    await expect(page.locator("#short")).toBeHidden();
    await expect(page.locator("header .rt a.go")).toBeHidden();

    await page.locator("#all").click();
    await expect(page.locator("#map")).toHaveAttribute("open", "");
    await expect(page.locator("#map .mnav")).toBeVisible();
    await expect(page.locator("#map .mnav a[href='#talk']")).toHaveText(
      "Start a project",
    );
    await expect(page.locator("#map .mnav [data-short]")).toHaveText(
      "In short",
    );

    // In short closes the sheet and opens the summary.
    await page.locator("#map .mnav [data-short]").click();
    await expect(page.locator("#map")).not.toHaveAttribute("open", "");
    await expect(page.locator("#brief")).toHaveAttribute("open", "");
    await page.evaluate(() => {
      const b = document.querySelector<HTMLDialogElement>("#brief");
      if (b) b.close();
    });

    // Start a project closes the sheet and jumps to the message section.
    await page.locator("#all").click();
    await expect(page.locator("#map")).toHaveAttribute("open", "");
    await page.locator("#map .mnav a[href='#talk']").click();
    await expect(page.locator("#map")).not.toHaveAttribute("open", "");
    await expect.poll(() => pos(page), { timeout: 10_000 }).toBeGreaterThan(10);
    tracker.assertClean();
    await context.close();
  });

  test("desktop: Start a project is a filled CTA while See all and In short stay plain weight-500 text", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const { context, page, tracker } = await openAt(browser, {
      width: 1280,
      height: 800,
    });
    await goToPos(page, 1.42);
    expect(await allLabel(page), "desktop #all label").toBe("See all");
    const d = await page.evaluate(() => {
      const cs = (sel: string) => {
        const e = document.querySelector(sel);
        return e ? getComputedStyle(e) : null;
      };
      const alpha = (c: string) => {
        const m = c.match(/rgba?\(([^)]+)\)/);
        if (!m) return 1;
        const parts = m[1].split(",").map((s) => Number.parseFloat(s));
        return parts.length === 4 ? parts[3] : 1;
      };
      const cta = cs("header .rt a.go");
      const all = cs("#all");
      const short = cs("#short");
      const mnav = cs("#map .mnav");
      if (!cta || !all || !short || !mnav) throw new Error("missing control");
      return {
        ctaBgAlpha: alpha(cta.backgroundColor),
        ctaFw: cta.fontWeight,
        ctaBorderStyle: cta.borderTopStyle,
        ctaBorderWidth: cta.borderTopWidth,
        allBgAlpha: alpha(all.backgroundColor),
        allFw: all.fontWeight,
        shortBgAlpha: alpha(short.backgroundColor),
        shortFw: short.fontWeight,
        mnavDisplay: mnav.display,
      };
    });
    expect(d.ctaBgAlpha, "CTA has no fill").toBe(0);
    expect(d.ctaBorderStyle, "CTA has a border").toBe("solid");
    expect(d.ctaBorderWidth, "CTA border is non-zero").not.toBe("0px");
    expect(d.allBgAlpha, "See all is plain text").toBe(0);
    expect(d.shortBgAlpha, "In short is plain text").toBe(0);
    expect(d.ctaFw, "CTA weight").toBe("500");
    expect(d.allFw, "See all weight").toBe("500");
    expect(d.shortFw, "In short weight").toBe("500");
    expect(d.mnavDisplay, "sheet shortcuts hidden on desktop").toBe("none");
    tracker.assertClean();
    await context.close();
  });

  test("phone 320px: the sheet's Start a project and In short shortcuts stay on one even line", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const { context, page, tracker } = await openAt(
      browser,
      { width: 320, height: 568 },
      { touch: true },
    );
    await goToPos(page, 1.0);
    await page.locator("#all").click();
    await expect(page.locator("#map")).toHaveAttribute("open", "");
    const btns = await page.evaluate(() => {
      const out: { t: string; h: number; lines: number; overflow: boolean }[] =
        [];
      for (const b of document.querySelectorAll<HTMLElement>(
        "#map .mnav .bt",
      )) {
        const r = b.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(b);
        const tops = new Set(
          [...range.getClientRects()].map((x) => Math.round(x.top)),
        );
        out.push({
          t: (b.textContent ?? "").trim(),
          h: r.height,
          lines: tops.size,
          overflow: b.scrollWidth > b.clientWidth + 1,
        });
      }
      return out;
    });
    expect(btns.length, "two shortcuts").toBe(2);
    for (const b of btns) {
      expect(b.lines, `"${b.t}" stays on one line`).toBe(1);
      expect(b.h, `"${b.t}" height stays compact`).toBeLessThanOrEqual(46);
      expect(b.overflow, `"${b.t}" does not overflow its button`).toBe(false);
    }
    const heights = btns.map((b) => b.h);
    expect(
      Math.max(...heights) - Math.min(...heights),
      "both shortcut buttons share one even height",
    ).toBeLessThanOrEqual(1);
    const docOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(docOverflow, "no horizontal page overflow").toBeLessThanOrEqual(0);
    tracker.assertClean();
    await context.close();
  });

  test("narrow desktop 761px: the sun dial stays clear of brand and controls with no busy bar", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const { context, page, tracker } = await openAt(browser, {
      width: 761,
      height: 800,
    });
    await goToPos(page, 1.6);
    const busy = await page.evaluate(() =>
      document.querySelector("header")?.classList.contains("busy"),
    );
    expect(busy, "header.busy is removed").toBe(false);
    const g = await page.evaluate(() => {
      const dial = document.querySelector("header #dial");
      const brand = document.querySelector("header .brand");
      const rt = document.querySelector("header .rt");
      if (!dial || !brand || !rt) throw new Error("header control missing");
      const d = dial.getBoundingClientRect();
      const b = brand.getBoundingClientRect();
      const r = rt.getBoundingClientRect();
      return {
        dialLeft: d.left,
        dialRight: d.right,
        brandRight: b.right,
        rtLeft: r.left,
      };
    });
    expect(
      g.dialRight,
      "dial clears the right-side controls",
    ).toBeLessThanOrEqual(g.rtLeft);
    expect(g.brandRight, "brand clears the dial").toBeLessThanOrEqual(
      g.dialLeft,
    );
    tracker.assertClean();
    await context.close();
  });

  test("serif headings and wordmark: eased tracking, even word gaps, no overflow at 320-1280", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const views = [
      { width: 320, height: 568, touch: true },
      { width: 390, height: 844, touch: true },
      { width: 761, height: 800, touch: false },
      { width: 1280, height: 800, touch: false },
    ];
    for (const v of views) {
      const label = `${v.width}x${v.height}`;
      const { context, page, tracker } = await openAt(browser, v, {
        touch: v.touch,
      });
      // Hero name at the top: eased tracking, words inside the viewport.
      await goToPos(page, 0);
      const hero = await page.evaluate(() => {
        const nm = document.querySelector("#hello .nm");
        if (!nm) throw new Error("hero name missing");
        const words = [...nm.querySelectorAll(".w")].map((w) =>
          w.getBoundingClientRect(),
        );
        return {
          ls: getComputedStyle(nm).letterSpacing,
          minLeft: Math.min(...words.map((r) => r.left)),
          maxRight: Math.max(...words.map((r) => r.right)),
        };
      });
      expect(hero.ls, `${label}: #hello .nm letter-spacing eased`).toBe(
        "normal",
      );
      expect(
        hero.minLeft,
        `${label}: hero name left edge`,
      ).toBeGreaterThanOrEqual(0);
      expect(
        hero.maxRight,
        `${label}: hero name right edge`,
      ).toBeLessThanOrEqual(v.width);

      // Brand and a section heading: word-spacing .06em, clear even word gaps.
      await goToPos(page, 1.42);
      const t = await page.evaluate(() => {
        const cs = (sel: string) => {
          const e = document.querySelector(sel);
          if (!e) throw new Error(`missing ${sel}`);
          return getComputedStyle(e);
        };
        const brand = cs("header .brand");
        const ti = cs("#soft .ti");
        const spans = [
          ...document.querySelectorAll<HTMLElement>("header .brand > span"),
        ].map((s) => s.getBoundingClientRect());
        const gaps = spans.slice(1).map((r, i) => r.left - spans[i].right);
        return {
          brandLs: brand.letterSpacing,
          brandWs: Number.parseFloat(brand.wordSpacing),
          brandFs: Number.parseFloat(brand.fontSize),
          tiLs: ti.letterSpacing,
          tiWs: Number.parseFloat(ti.wordSpacing),
          tiFs: Number.parseFloat(ti.fontSize),
          gaps,
          docOverflow:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        };
      });
      expect(t.brandLs, `${label}: .brand letter-spacing`).toBe("normal");
      expect(t.tiLs, `${label}: h2 letter-spacing eased`).toBe("normal");
      expect(t.brandWs, `${label}: .brand word-spacing is .06em`).toBeCloseTo(
        t.brandFs * 0.06,
        1,
      );
      expect(t.tiWs, `${label}: h2 word-spacing is .06em`).toBeCloseTo(
        t.tiFs * 0.06,
        1,
      );
      expect(t.gaps.length, `${label}: brand word gaps measured`).toBe(3);
      for (const g of t.gaps) {
        expect(
          g,
          `${label}: adjacent brand words keep a clear gap (>= .2em)`,
        ).toBeGreaterThanOrEqual(t.brandFs * 0.2 - 0.5);
      }
      // The wider wordmark still clears the dial and the right-side controls.
      const brand = await visibleBoxes(page, "header .brand");
      const dial = await visibleBoxes(page, "header #dial");
      const ctrls = await visibleBoxes(page, "header .rt .go");
      for (const a of brand) {
        for (const b of [...dial, ...ctrls]) {
          expect(overlaps(a, b), `${label}: "${a.t}" overlaps "${b.t}"`).toBe(
            false,
          );
        }
      }
      expect(
        t.docOverflow,
        `${label}: no horizontal page overflow`,
      ).toBeLessThanOrEqual(0);
      tracker.assertClean();
      await context.close();
    }
  });

  test("#map 'See all' and the no-JS readable headings keep the eased spacing", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const { context, page, tracker } = await openAt(browser, {
      width: 1280,
      height: 800,
    });
    await goToPos(page, 5.4);
    await page.locator("#all").click();
    await expect(page.locator("#map")).toHaveAttribute("open", "");
    const map = await page.evaluate(() => {
      const h = document.querySelector("#map h2");
      if (!h) throw new Error("map heading missing");
      const cs = getComputedStyle(h);
      // per-word rects via text walk
      const out: { t: string; x: number; right: number }[] = [];
      const walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const re = /\S+/g;
        for (
          let m = re.exec(n.textContent ?? "");
          m;
          m = re.exec(n.textContent ?? "")
        ) {
          const r = document.createRange();
          r.setStart(n, m.index);
          r.setEnd(n, m.index + m[0].length);
          const b = r.getBoundingClientRect();
          out.push({ t: m[0], x: b.x, right: b.right });
        }
      }
      return {
        ls: cs.letterSpacing,
        ws: Number.parseFloat(cs.wordSpacing),
        fs: Number.parseFloat(cs.fontSize),
        gap: out.length > 1 ? out[1].x - out[0].right : 0,
      };
    });
    expect(map.ls, "#map h2 letter-spacing eased").toBe("normal");
    expect(map.ws, "#map h2 word-spacing is .06em").toBeCloseTo(
      map.fs * 0.06,
      1,
    );
    expect(
      map.gap,
      '"See all" words keep a clear gap (>= .2em)',
    ).toBeGreaterThanOrEqual(map.fs * 0.2 - 0.5);
    tracker.assertClean();
    await context.close();

    // The no-JS readable fallback keeps the same eased tracking.
    const noJs = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      javaScriptEnabled: false,
    });
    const p2 = await noJs.newPage();
    await p2.goto("/");
    const readable = await p2.evaluate(() => {
      const h = document.querySelector(".readable h1");
      const root = document.querySelector(".readable");
      if (!h || !root) throw new Error("readable fallback missing");
      const cs = getComputedStyle(h);
      return {
        ls: cs.letterSpacing,
        ws: Number.parseFloat(cs.wordSpacing),
        fs: Number.parseFloat(cs.fontSize),
        display: getComputedStyle(root).display,
      };
    });
    expect(readable.display, "readable fallback is shown without scripts").toBe(
      "block",
    );
    expect(readable.ls, "readable h1 letter-spacing eased").toBe("normal");
    expect(readable.ws, "readable h1 word-spacing is .06em").toBeCloseTo(
      readable.fs * 0.06,
      1,
    );
    await noJs.close();
  });

  test("mobile header uses flex-centered dial with no box and does not shift on wall", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const views = [
      { width: 320, height: 568 },
      { width: 360, height: 640 },
      { width: 390, height: 844 },
      { width: 760, height: 800 },
    ];
    for (const v of views) {
      const label = `${v.width}x${v.height}`;
      const { context, page, tracker } = await openAt(browser, v, {
        touch: true,
      });
      await goToPos(page, 1.6);

      const measure = () =>
        page.evaluate(() => {
          const header = document.querySelector("body > header");
          const brand = header?.querySelector(".brand");
          const dial = header?.querySelector("#dial");
          const all = header?.querySelector("#all");
          if (!header || !brand || !dial || !all) {
            throw new Error("header control missing");
          }
          const rect = (el: Element) => {
            const r = el.getBoundingClientRect();
            return { x: r.x, y: r.y, w: r.width, h: r.height };
          };
          return {
            busy: header.classList.contains("busy"),
            headerBg: getComputedStyle(header).backgroundColor,
            brand: rect(brand),
            dial: rect(dial),
            all: rect(all),
            brandBg: getComputedStyle(brand).backgroundColor,
            dialBg: getComputedStyle(dial).backgroundColor,
            allBg: getComputedStyle(all).backgroundColor,
            brandShadow: getComputedStyle(brand).boxShadow,
            dialShadow: getComputedStyle(dial).boxShadow,
            allShadow: getComputedStyle(all).boxShadow,
            plateContent: getComputedStyle(header, "::before").content,
            plateBg: getComputedStyle(header, "::before").backgroundColor,
          };
        });

      const mid = await measure();
      const leftGap = mid.dial.x - (mid.brand.x + mid.brand.w);
      const rightGap = mid.all.x - (mid.dial.x + mid.dial.w);
      expect(mid.busy, `${label}: header.busy is removed`).toBe(false);
      expect(
        leftGap,
        `${label}: gap between brand and dial`,
      ).toBeGreaterThanOrEqual(12);
      expect(
        rightGap,
        `${label}: gap between dial and Menu`,
      ).toBeGreaterThanOrEqual(12);
      expect(
        Math.abs(leftGap - rightGap),
        `${label}: dial centered between brand and Menu`,
      ).toBeLessThanOrEqual(1);
      expect(mid.headerBg, `${label}: header has no background`).toBe(
        "rgba(0, 0, 0, 0)",
      );
      expect(mid.brandBg, `${label}: brand has no background`).toBe(
        "rgba(0, 0, 0, 0)",
      );
      expect(mid.dialBg, `${label}: dial has no background`).toBe(
        "rgba(0, 0, 0, 0)",
      );
      expect(mid.allBg, `${label}: Menu has no background`).toBe(
        "rgba(0, 0, 0, 0)",
      );
      expect(mid.brandShadow, `${label}: brand has no shadow`).toBe("none");
      expect(mid.dialShadow, `${label}: dial has no shadow`).toBe("none");
      expect(mid.allShadow, `${label}: Menu has no shadow`).toBe("none");
      expect(mid.plateContent, `${label}: header::before removed`).toBe("none");
      expect(mid.plateBg, `${label}: no plate background`).toBe(
        "rgba(0, 0, 0, 0)",
      );

      await goToPos(page, 4.6);
      await expect
        .poll(() =>
          page.evaluate(() => {
            const header = document.querySelector("body > header");
            const dial = header?.querySelector("#dial");
            return {
              wall: header?.classList.contains("wall") ?? false,
              dialOpacity: dial ? getComputedStyle(dial).opacity : null,
            };
          }),
        )
        .toEqual({ wall: true, dialOpacity: "0" });

      const wall = await measure();
      for (const key of ["brand", "dial", "all"] as const) {
        expect(
          Math.abs(wall[key].x - mid[key].x),
          `${label}: ${key} x unchanged on wall`,
        ).toBeLessThanOrEqual(1);
        expect(
          Math.abs(wall[key].y - mid[key].y),
          `${label}: ${key} y unchanged on wall`,
        ).toBeLessThanOrEqual(1);
        expect(
          Math.abs(wall[key].w - mid[key].w),
          `${label}: ${key} width unchanged on wall`,
        ).toBeLessThanOrEqual(1);
        expect(
          Math.abs(wall[key].h - mid[key].h),
          `${label}: ${key} height unchanged on wall`,
        ).toBeLessThanOrEqual(1);
      }

      tracker.assertClean();
      await context.close();
    }
  });
});
