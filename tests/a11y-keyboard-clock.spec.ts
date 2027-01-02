import { expect, type Page, test } from "@playwright/test";
import jsQR from "jsqr";
import { goToPos, trackErrors, waitForReady } from "./helpers";

function relLum(rgb: readonly [number, number, number]): number {
  const f = (v: number) => {
    const n = v / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
}

function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

async function sampleHeaderRealPixels(
  page: Page,
  pos: number,
  vw: number,
  vh: number,
  solidCheckH: number,
) {
  const info = await page.evaluate((p) => {
    const w = window as unknown as {
      HZ: {
        y: (p: number) => number;
        draw: (t: number) => void;
        WD: { P: { c: { top: [number, number, number] } } };
      };
    };
    window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
    w.HZ.draw(9000);
    const parseRgb = (s: string): [number, number, number] => {
      const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [+m[1], +m[2], +m[3]] : [0, 0, 0];
    };
    const hdr = document.querySelector("header") as HTMLElement;
    if (!hdr) throw new Error("missing header");
    const wall = hdr.classList.contains("wall");
    const items: Array<{
      name: string;
      fg: [number, number, number];
      bgOverride?: [number, number, number];
      rect: { x: number; y: number; w: number; h: number };
    }> = [];
    const pairs: Array<[string, Element | null, boolean]> = [
      ["clock", document.querySelector("#dial text"), true],
      ["brand", document.querySelector(".brand"), false],
      ["all", document.querySelector("#all"), false],
      ["cta", document.querySelector("header .rt a.go"), false],
      ["short", document.querySelector("#short"), false],
    ];
    for (const [name, el, isSvg] of pairs) {
      if (!el) continue;
      if (name === "clock" && wall) continue;
      const cs = getComputedStyle(el);
      if (
        cs.display === "none" ||
        cs.visibility === "hidden" ||
        parseFloat(cs.opacity) < 0.05
      ) {
        continue;
      }
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      items.push({
        name,
        fg: parseRgb(isSvg ? cs.fill : cs.color),
        bgOverride: name === "cta" ? parseRgb(cs.backgroundColor) : undefined,
        rect: {
          x: Math.max(0, Math.floor(r.left)),
          y: Math.max(0, Math.floor(r.top)),
          w: Math.ceil(r.width),
          h: Math.ceil(r.height),
        },
      });
    }
    hdr.style.visibility = "hidden";
    return {
      wall,
      top: w.HZ.WD.P.c.top,
      items,
      time: document.querySelector("#dial text")?.textContent ?? "",
    };
  }, pos);

  const clipH = Math.min(
    vh,
    Math.max(solidCheckH, ...info.items.map((it) => it.rect.y + it.rect.h + 2)),
  );
  const skyPng = await page.screenshot({
    clip: { x: 0, y: 0, width: vw, height: clipH },
    animations: "disabled",
  });
  const measured = await page.evaluate(
    async ([b64, W, H, items, solidH, topRgb]) => {
      (document.querySelector("header") as HTMLElement).style.visibility = "";
      const bmp = await createImageBitmap(
        await (await fetch(`data:image/png;base64,${b64}`)).blob(),
      );
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const g = c.getContext("2d");
      if (!g) throw new Error("no 2d");
      g.drawImage(bmp, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data;
      const lum = (r: number, gr: number, b: number) => {
        const f = (v: number) => {
          const n = v / 255;
          return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(gr) + 0.0722 * f(b);
      };
      const bgLumByName: Record<string, number> = {};
      for (const it of items) {
        if (it.bgOverride) {
          bgLumByName[it.name] = lum(
            it.bgOverride[0],
            it.bgOverride[1],
            it.bgOverride[2],
          );
          continue;
        }
        const x0 = Math.max(0, it.rect.x);
        const y0 = Math.max(0, it.rect.y);
        const x1 = Math.min(W, it.rect.x + it.rect.w);
        const y1 = Math.min(H, it.rect.y + it.rect.h);
        let sl = 0;
        let n = 0;
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const o = (y * W + x) * 4;
            sl += lum(d[o], d[o + 1], d[o + 2]);
            n++;
          }
        }
        bgLumByName[it.name] = n ? sl / n : 0;
      }
      let solidDiff = 0;
      const st = document.querySelector("#skytop") as HTMLCanvasElement;
      const stg = st?.getContext("2d");
      const w = window as unknown as { HZ: { Z: number } };
      if (stg && st.width > 0 && st.height > 0) {
        const rows = Math.min(st.height, Math.floor((solidH - 1) / w.HZ.Z) + 1);
        const sd = stg.getImageData(0, 0, st.width, rows).data;
        for (let i = 0; i < sd.length; i += 4) {
          const m = Math.max(
            Math.abs(sd[i] - topRgb[0]),
            Math.abs(sd[i + 1] - topRgb[1]),
            Math.abs(sd[i + 2] - topRgb[2]),
            Math.abs(sd[i + 3] - 255),
          );
          if (m > solidDiff) solidDiff = m;
        }
      }
      return { bgLumByName, solidDiff };
    },
    [
      skyPng.toString("base64"),
      vw,
      clipH,
      info.items,
      solidCheckH,
      info.top,
    ] as const,
  );

  return { ...info, ...measured };
}

test.describe("keyboard, redacted strips and header contrast (#84, #85, #86)", () => {
  test("Tab walks every section forwards and backwards without trapping (#85)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop keyboard order");
    test.setTimeout(90_000);
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await page.evaluate(() => document.fonts?.ready);

    const active = () =>
      page.evaluate(() => {
        const w = window as unknown as { HZ: { s: { pos: number } } };
        const a = document.activeElement as HTMLElement | null;
        return {
          tag: a?.tagName ?? "",
          id: a?.id ?? "",
          cls: typeof a?.className === "string" ? a.className : "",
          text: (a?.textContent ?? "").trim().slice(0, 32),
          pos: +w.HZ.s.pos.toFixed(2),
          href: a?.getAttribute("href") ?? "",
          sec:
            a?.closest("section,header")?.id ??
            a?.closest("header")?.tagName ??
            "",
          inFr: Boolean(a?.closest("#fr")),
          inPw: Boolean(a?.closest("#pw")),
        };
      });

    // Walk forward from top through every section until Tab wraps to body.
    const fwd: Array<Awaited<ReturnType<typeof active>>> = [];
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press("Tab");
      const a = await active();
      if (a.tag === "BODY" || (i > 0 && a.cls === "skip")) break;
      fwd.push(a);
    }

    // Must start on skip link and end on talk footer link without trapping.
    expect(fwd[0]?.cls, "first Tab stop is the skip link").toBe("skip");
    expect(fwd.at(-1)?.text, "last Tab stop leaves talk footer").toBe(
      "Service status",
    );

    const visitedSections = new Set<string>();
    for (const item of fwd) {
      if (item.inFr) visitedSections.add("web");
      else if (item.inPw) visitedSections.add("apps");
      else if (item.sec) visitedSections.add(item.sec);
    }
    for (const sec of [
      "hello",
      "soft",
      "ai",
      "web",
      "apps",
      "game",
      "how",
      "about",
      "nda",
      "shelf",
      "talk",
    ]) {
      expect(
        visitedSections.has(sec),
        `forward Tab visited #${sec} (got: ${[...visitedSections].join(", ")})`,
      ).toBe(true);
    }

    // Key ordered milestones must appear strictly in page order.
    const findIdx = (
      pred: (x: (typeof fwd)[number]) => boolean,
      label: string,
    ) => {
      const idx = fwd.findIndex(pred);
      expect(idx, `forward Tab reaches ${label}`).toBeGreaterThanOrEqual(0);
      return idx;
    };
    const iFilm = findIdx((x) => x.id === "film", "#film");
    const iSoft = findIdx((x) => x.sec === "soft", "#soft");
    const iEd = findIdx((x) => x.sec === "ai" && x.text === "Tab", "#ed Tab");
    const iCh = findIdx((x) => x.cls.includes("ch"), ".ch");
    const iRl = findIdx((x) => x.cls.includes("pk") && x.sec === "ai", "#rl");
    const iWeb = findIdx((x) => x.inFr, "#fr night toggle");
    const iApps = findIdx((x) => x.cls.includes("cb"), ".cb");
    const iPw = findIdx((x) => x.inPw, "#pw controls");
    const iGame = findIdx((x) => x.id === "gmi", "#gmi");
    const iHow = findIdx((x) => x.id === "howb", "#howb");
    const iHv = findIdx(
      (x) => x.sec === "how" && x.tag === "BUTTON" && x.id !== "howb",
      "#hv",
    );
    const iAbout = findIdx((x) => x.sec === "about", "#about");
    const iNda = findIdx((x) => x.cls.includes("rd"), ".rd");
    const iShelf = findIdx((x) => x.sec === "shelf", "#shelf");
    const iTalk = findIdx((x) => x.id === "msg", "#msg");
    expect([
      iFilm,
      iSoft,
      iEd,
      iCh,
      iRl,
      iWeb,
      iApps,
      iPw,
      iGame,
      iHow,
      iHv,
      iAbout,
      iNda,
      iShelf,
      iTalk,
    ]).toEqual(
      [
        iFilm,
        iSoft,
        iEd,
        iCh,
        iRl,
        iWeb,
        iApps,
        iPw,
        iGame,
        iHow,
        iHv,
        iAbout,
        iNda,
        iShelf,
        iTalk,
      ].sort((a, b) => a - b),
    );

    // Pressing Tab past Service status leaves the page (no focus trap).
    await page.keyboard.press("Tab");
    const afterEnd = await active();
    expect(
      afterEnd.tag === "BODY" || afterEnd.cls === "skip",
      "Tab past last control does not trap focus",
    ).toBe(true);

    // Walk backwards with Shift+Tab from Service status to skip link.
    await page.locator("#tk footer a:last-child").focus();
    const back: Array<Awaited<ReturnType<typeof active>>> = [];
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press("Shift+Tab");
      const a = await active();
      if (a.tag === "BODY") break;
      back.push(a);
      if (a.cls === "skip") break;
    }
    expect(back.at(-1)?.cls, "Shift+Tab reaches the skip link").toBe("skip");
    const backSecs = new Set<string>();
    for (const item of back) {
      if (item.inFr) backSecs.add("web");
      else if (item.inPw) backSecs.add("apps");
      else if (item.sec) backSecs.add(item.sec);
    }
    for (const sec of [
      "shelf",
      "nda",
      "about",
      "how",
      "game",
      "apps",
      "web",
      "ai",
      "soft",
      "hello",
    ]) {
      expect(
        backSecs.has(sec),
        `Shift+Tab visited #${sec} (got: ${[...backSecs].join(", ")})`,
      ).toBe(true);
    }

    // Shift+Tab from skip link leaves the page (no focus trap).
    await page.keyboard.press("Shift+Tab");
    expect((await active()).tag).toBe("BODY");

    tracker.assertClean();
    await ctx.close();
  });

  test("skip link, message outline, invisible clock and faded controls (#85)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop focus checks");
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    // Skip link is off-screen before focus and visible on keyboard focus.
    const skip = page.locator(".skip");
    await expect(skip).toHaveCount(1);
    const beforeBox = await skip.boundingBox();
    expect(beforeBox && beforeBox.y + beforeBox.height).toBeLessThanOrEqual(0);

    await page.keyboard.press("Tab");
    await expect(skip).toBeFocused();
    const afterBox = await skip.boundingBox();
    expect(afterBox?.y).toBeGreaterThanOrEqual(0);

    // Activating skip link jumps to #talk and focuses #msg (instant under reduced motion).
    await page.keyboard.press("Enter");
    await expect(page.locator("#msg")).toBeFocused();
    const talkPos = await page.evaluate(
      () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
    );
    expect(talkPos).toBeGreaterThan(10.5);

    // Message box keeps a visible focus outline in both night and dawn scenes.
    const checkOutline = () =>
      page.evaluate(() => {
        const el = document.getElementById("msg");
        if (!el) throw new Error("missing #msg");
        const cs = getComputedStyle(el);
        return {
          style: cs.outlineStyle,
          width: parseFloat(cs.outlineWidth),
          color: cs.outlineColor,
        };
      });
    const nightOut = await checkOutline();
    expect(nightOut.style).not.toBe("none");
    expect(nightOut.width).toBeGreaterThanOrEqual(2);

    await page.locator("#send").click();
    await page.locator("#msg").focus();
    const dawnOut = await checkOutline();
    expect(dawnOut.style).not.toBe("none");
    expect(dawnOut.width).toBeGreaterThanOrEqual(2);

    // During QR scene, #dial is invisible and cannot take focus.
    await goToPos(page, 4.6);
    const qrDial = await page.evaluate(() => {
      const d = document.getElementById("dial");
      if (!d) throw new Error("missing #dial");
      d.focus();
      return {
        wall: document.querySelector("header")?.classList.contains("wall"),
        focused: document.activeElement === d,
      };
    });
    expect(qrDial.wall).toBe(true);
    expect(qrDial.focused).toBe(false);

    // Faded-out website frame (#fr at 3.98) and covered phone controls (#pw at 4.9) cannot take focus.
    await goToPos(page, 3.98, 0, 0.01);
    const frFocused = await page.evaluate(() => {
      const b = document.querySelector("#fc button") as HTMLElement | null;
      b?.focus();
      return document.activeElement === b;
    });
    expect(frFocused).toBe(false);

    await goToPos(page, 4.9, 0, 0.01);
    const pwFocused = await page.evaluate(() => {
      const b = document.querySelector(".tb button") as HTMLElement | null;
      b?.focus();
      return document.activeElement === b;
    });
    expect(pwFocused).toBe(false);

    tracker.assertClean();
    await ctx.close();
  });

  test("Tab accepts the code suggestion only with nothing focused and visible at 2.18 (#85)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop keyboard check");
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    // (1) At 2.18 with nothing focused, Tab accepts and moves on to about 2.29.
    await goToPos(page, 2.18);
    await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    expect(
      await page.evaluate(() => document.activeElement === document.body),
    ).toBe(true);
    await page.keyboard.press("Tab");
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
          ),
        { timeout: 3000 },
      )
      .toBeCloseTo(2.29, 2);

    // (2) At 2.18 with focus already on a control, Tab moves in order and does not accept.
    await goToPos(page, 2.18);
    await page.locator("#ed kbd button").focus();
    await expect(page.locator("#ed kbd button")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect
      .poll(() =>
        page.evaluate(
          () => document.activeElement?.classList.contains("ch") ?? false,
        ),
      )
      .toBe(true);
    const afterCtrlTab = await page.evaluate(
      () => (window as unknown as { HZ: { s: { pos: number } } }).HZ.s.pos,
    );
    expect(afterCtrlTab).toBeCloseTo(2.5, 2);

    // (3) Outside the suggestion range on a fresh load, first Tab still reaches the skip link.
    await page.goto("/");
    await waitForReady(page, tracker);
    await goToPos(page, 2.1);
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip")).toBeFocused();

    tracker.assertClean();
    await ctx.close();
  });

  test("redacted strips update spoken label on mouse, keyboard and touch (#86)", async ({
    browser,
  }, testInfo) => {
    const isPhone = testInfo.project.name === "phone";
    const ctx = await browser.newContext({
      viewport: isPhone
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
      hasTouch: isPhone,
      isMobile: isPhone,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await goToPos(page, 8.45);

    const strips = page.locator(".rd");
    await expect(strips).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      await expect(strips.nth(i)).toHaveAttribute("aria-label", "Redacted");
    }

    if (isPhone) {
      // Real touch via CDP Input.dispatchTouchEvent.
      const s0 = strips.nth(0);
      const text = ((await s0.textContent()) ?? "").trim();
      const box = await s0.boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        const cdp = await ctx.newCDPSession(page);
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x, y }],
        });
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      }
      await expect(s0).toHaveClass(/\bup\b/);
      await expect(s0).toHaveAttribute("aria-label", text);
      await expect(s0).toHaveAccessibleName(text);
      // Auto-drops back after 2.2s and restores "Redacted".
      await expect(s0).not.toHaveClass(/\bup\b/, { timeout: 4000 });
      await expect(s0).toHaveAttribute("aria-label", "Redacted");
    } else {
      // Mouse click lifts and drops.
      const s0 = strips.nth(0);
      const t0 = ((await s0.textContent()) ?? "").trim();
      await s0.click();
      await expect(s0).toHaveAttribute("aria-label", t0);
      await expect(s0).toHaveAccessibleName(t0);
      await s0.click();
      await expect(s0).toHaveAttribute("aria-label", "Redacted");

      // Keyboard Enter lifts and auto-drops.
      const s1 = strips.nth(1);
      const t1 = ((await s1.textContent()) ?? "").trim();
      await s1.focus();
      await page.keyboard.press("Enter");
      await expect(s1).toHaveAttribute("aria-label", t1);
      await expect(s1).toHaveAccessibleName(t1);
      await expect(s1).toHaveAttribute("aria-label", "Redacted", {
        timeout: 4000,
      });

      // Keyboard Space lifts and drops.
      const s2 = strips.nth(2);
      const t2 = ((await s2.textContent()) ?? "").trim();
      await s2.focus();
      await page.keyboard.press("Space");
      await expect(s2).toHaveAttribute("aria-label", t2);
      await page.keyboard.press("Space");
      await expect(s2).toHaveAttribute("aria-label", "Redacted");
    }

    tracker.assertClean();
    await ctx.close();
  });

  test("skytop covers header above sky and leaves star circles unclipped (#84)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    for (const [vw, vh] of [
      [1366, 768],
      [2560, 1440],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width: vw, height: vh },
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);

      const check = await page.evaluate(() => {
        const w = window as unknown as {
          HZ: {
            y: (p: number) => number;
            Z: number;
            draw: (t: number) => void;
            G: { quiet: number[][] };
          };
        };
        const sky = document.querySelector("#sky");
        const skytop = document.querySelector("#skytop") as HTMLCanvasElement;
        const okLayer =
          sky?.nextElementSibling === skytop &&
          skytop.getAttribute("aria-hidden") === "true" &&
          getComputedStyle(skytop).zIndex === "0" &&
          getComputedStyle(skytop).pointerEvents === "none";

        // At opening, #skytop must be 100% opaque behind every header control.
        window.scrollTo({ top: w.HZ.y(0), behavior: "instant" });
        w.HZ.draw(9000);
        const g = skytop.getContext("2d");
        const hdrRects = [
          ...document.querySelectorAll(
            "header .brand, header #dial, header .go",
          ),
        ]
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height > 0);
        let transparent = 0;
        if (g) {
          for (const r of hdrRects) {
            const x0 = Math.max(0, Math.floor(r.left / w.HZ.Z));
            const y0 = Math.max(0, Math.floor(r.top / w.HZ.Z));
            const x1 = Math.min(skytop.width, Math.ceil(r.right / w.HZ.Z));
            const y1 = Math.min(skytop.height, Math.ceil(r.bottom / w.HZ.Z));
            const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data;
            for (let i = 3; i < d.length; i += 4) {
              if (d[i] !== 255) transparent++;
            }
          }
        }

        // At 7.7 (star trails), G.quiet must not contain header boxes.
        window.scrollTo({ top: w.HZ.y(7.7), behavior: "instant" });
        w.HZ.draw(9000);
        const starQuietHits = w.HZ.G.quiet.filter((q) =>
          hdrRects.some(
            (r) =>
              q[0] * w.HZ.Z <= r.left &&
              q[2] * w.HZ.Z >= r.right &&
              q[1] * w.HZ.Z <= r.top &&
              q[3] * w.HZ.Z >= r.bottom,
          ),
        ).length;

        return { okLayer, transparent, starQuietHits };
      });
      expect(check.okLayer, `${vw}x${vh}: #skytop placement & attrs`).toBe(
        true,
      );
      expect(check.transparent, `${vw}x${vh}: solid behind header at 0`).toBe(
        0,
      );
      expect(check.starQuietHits, `${vw}x${vh}: header not in G.quiet`).toBe(0);
      tracker.assertClean();
      await ctx.close();
    }
  });

  test("skytop stays empty inside s.win at 4.72 and moon clears strip at 1366x768 and 667x375 (#84)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    for (const [vw, vh, mobile] of [
      [1366, 768, false],
      [667, 375, true],
    ] as const) {
      const label = `${vw}x${vh}`;
      const ctx = await browser.newContext({
        viewport: { width: vw, height: vh },
        deviceScaleFactor: 1,
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);

      const res = await page.evaluate(() => {
        const w = window as unknown as {
          HZ: {
            y: (p: number) => number;
            draw: (t: number) => void;
            s: { win: number[] | null };
            G: {
              W: number;
              H: number;
              H0?: number;
              moonY?: number;
            };
          };
        };
        const st = document.querySelector("#skytop") as HTMLCanvasElement;
        const g = st.getContext("2d");

        // At 4.72 the demo phone screen (s.win) opens onto #sky and must have zero #skytop dots.
        window.scrollTo({ top: w.HZ.y(4.72), behavior: "instant" });
        w.HZ.draw(9000);
        const win = w.HZ.s.win;
        let winAlpha = 0;
        let winOverlap = false;
        if (g && win) {
          const x0 = Math.max(0, Math.floor(win[0]));
          const y0 = Math.max(0, Math.floor(win[1]));
          const x1 = Math.min(st.width, Math.ceil(win[2]));
          const y1 = Math.min(st.height, Math.ceil(win[3]));
          const wr = win[8] || 0;
          const cx = (win[0] + win[2]) * 0.5;
          const cy = (win[1] + win[3]) * 0.5;
          const hx = (win[2] - win[0]) * 0.5 - wr;
          const hy = (win[3] - win[1]) * 0.5 - wr;
          if (x1 > x0 && y1 > y0) {
            winOverlap = true;
            const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data;
            for (let y = y0; y < y1; y++) {
              for (let x = x0; x < x1; x++) {
                const px = x + 0.5;
                const py = y + 0.5;
                if (
                  px < win[0] ||
                  px >= win[2] ||
                  py < win[1] ||
                  py >= win[3]
                ) {
                  continue;
                }
                if (wr > 0) {
                  const dx = Math.max(Math.abs(px - cx) - hx, 0);
                  const dy = Math.max(Math.abs(py - cy) - hy, 0);
                  if (dx * dx + dy * dy > wr * wr) continue;
                }
                const i = ((y - y0) * (x1 - x0) + (x - x0)) * 4 + 3;
                if (d[i] > 0) winAlpha++;
              }
            }
          }
        }

        // At 10.9 (night), the whole crescent moon must sit below #skytop's bottom edge.
        window.scrollTo({ top: w.HZ.y(10.9), behavior: "instant" });
        w.HZ.draw(9000);
        const G = w.HZ.G;
        const H0 = G.H0 || G.H;
        const tall = H0 > G.W * 1.2;
        const r = Math.min(H0, G.W * 1.5) * (tall ? 0.034 : 0.045);
        const my = G.moonY ?? H0 * (tall ? 0.42 : 0.17);
        const moonTop = my - r;
        return { winOverlap, winAlpha, moonTop, stH: st.height };
      });

      expect(res.winOverlap, `${label}: s.win overlaps #skytop at 4.72`).toBe(
        true,
      );
      expect(res.winAlpha, `${label}: #skytop empty inside s.win at 4.72`).toBe(
        0,
      );
      expect(
        res.moonTop,
        `${label}: whole moon below #skytop end`,
      ).toBeGreaterThanOrEqual(res.stH);
      tracker.assertClean();
      await ctx.close();
    }
  });

  test("skytop stays empty inside s.paper and first NDA line keeps >= 4.5 contrast at 8.1, 8.45 and 8.85 (#84)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    for (const [vw, vh, mobile] of [
      [360, 640, true],
      [412, 783, true],
      [1366, 768, false],
    ] as const) {
      const label = `${vw}x${vh}`;
      const ctx = await browser.newContext({
        viewport: { width: vw, height: vh },
        deviceScaleFactor: 1,
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);

      for (const pos of [8.1, 8.45, 8.85]) {
        const info = await page.evaluate((p) => {
          const w = window as unknown as {
            HZ: {
              y: (p: number) => number;
              Z: number;
              draw: (t: number) => void;
              s: { paper: number[] | null };
            };
          };
          window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
          w.HZ.draw(9000);
          const st = document.querySelector("#skytop") as HTMLCanvasElement;
          const g = st.getContext("2d");
          const pp = w.HZ.s.paper;
          let paperOverlap = false;
          let paperAlpha = 0;
          if (g && pp) {
            const x0 = Math.max(0, Math.floor(pp[0]));
            const y0 = Math.max(0, Math.floor(pp[1]));
            const x1 = Math.min(st.width, Math.ceil(pp[2]));
            const y1 = Math.min(st.height, Math.ceil(pp[3]));
            if (x1 > x0 && y1 > y0) {
              paperOverlap = true;
              const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data;
              for (let i = 3; i < d.length; i += 4) {
                if (d[i] > 0) paperAlpha++;
              }
            }
          }
          const ndx = document.querySelector("#ndx") as HTMLElement;
          const ndxOp =
            getComputedStyle(ndx).visibility === "hidden"
              ? 0
              : parseFloat(getComputedStyle(ndx).opacity);
          const firstP = document.querySelector("#ndx p.l") as HTMLElement;
          const fgMatch = getComputedStyle(firstP).color.match(
            /rgba?\((\d+),\s*(\d+),\s*(\d+)/,
          );
          const fg: [number, number, number] = fgMatch
            ? [+fgMatch[1], +fgMatch[2], +fgMatch[3]]
            : [20, 19, 24];
          const rects: Array<{
            text: string;
            x: number;
            y: number;
            w: number;
            h: number;
          }> = [];
          if (ndxOp >= 0.5) {
            for (const n of firstP.childNodes) {
              if (n.nodeType !== 3 || !n.nodeValue?.trim()) continue;
              const range = document.createRange();
              range.selectNodeContents(n);
              for (const r of range.getClientRects()) {
                if (r.width > 1 && r.height > 1) {
                  rects.push({
                    text: n.nodeValue.trim(),
                    x: Math.max(0, Math.floor(r.left)),
                    y: Math.max(0, Math.floor(r.top)),
                    w: Math.ceil(r.width),
                    h: Math.ceil(r.height),
                  });
                }
              }
            }
          }
          return {
            paperOverlap,
            paperAlpha,
            ndxOp,
            fg,
            rects,
          };
        }, pos);

        expect(
          info.paperOverlap,
          `${label} pos=${pos}: s.paper overlaps #skytop`,
        ).toBe(true);
        expect(
          info.paperAlpha,
          `${label} pos=${pos}: #skytop empty inside s.paper`,
        ).toBe(0);

        if (info.rects.length > 0) {
          const clipH = Math.min(
            vh,
            Math.max(...info.rects.map((r) => r.y + r.h + 2)),
          );
          await page.evaluate(() => {
            const s = document.createElement("style");
            s.id = "__nda_notxt";
            s.textContent = "#ndx p.l { color: transparent !important; }";
            document.head.appendChild(s);
          });
          const png = await page.screenshot({
            clip: { x: 0, y: 0, width: vw, height: clipH },
            animations: "disabled",
          });
          const lums = await page.evaluate(
            async ([b64, W, H, rects]) => {
              document.getElementById("__nda_notxt")?.remove();
              const bmp = await createImageBitmap(
                await (await fetch(`data:image/png;base64,${b64}`)).blob(),
              );
              const c = document.createElement("canvas");
              c.width = W;
              c.height = H;
              const g = c.getContext("2d");
              if (!g) throw new Error("no 2d");
              g.drawImage(bmp, 0, 0, W, H);
              const d = g.getImageData(0, 0, W, H).data;
              const lum = (r: number, gr: number, b: number) => {
                const f = (v: number) => {
                  const n = v / 255;
                  return n <= 0.04045
                    ? n / 12.92
                    : ((n + 0.055) / 1.055) ** 2.4;
                };
                return 0.2126 * f(r) + 0.7152 * f(gr) + 0.0722 * f(b);
              };
              return rects.map((rc) => {
                let sum = 0;
                let n = 0;
                for (let y = rc.y; y < Math.min(H, rc.y + rc.h); y++) {
                  for (let x = rc.x; x < Math.min(W, rc.x + rc.w); x++) {
                    const o = (y * W + x) * 4;
                    sum += lum(d[o], d[o + 1], d[o + 2]);
                    n++;
                  }
                }
                return { text: rc.text, bgLum: n ? sum / n : 0 };
              });
            },
            [png.toString("base64"), vw, clipH, info.rects] as const,
          );
          for (const item of lums) {
            const actual = contrast(relLum(info.fg), item.bgLum);
            expect(
              actual,
              `${label} pos=${pos} "${item.text}" real-pixel contrast`,
            ).toBeGreaterThanOrEqual(4.5);
          }
        }
      }
      tracker.assertClean();
      await ctx.close();
    }
  });

  test("header stays off the sky with rack-blade controls and 1.25 sun dot stroke (#84, #178)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    for (const [vw, vh, mobile] of [
      [360, 640, true],
      [412, 783, true],
      [667, 375, true],
      [1366, 768, false],
    ] as const) {
      const label = `${vw}x${vh}`;
      const ctx = await browser.newContext({
        viewport: { width: vw, height: vh },
        deviceScaleFactor: 1,
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);

      const bad = await page.evaluate(() => {
        const w = window as unknown as {
          HZ: {
            y: (p: number, m?: number) => number;
            draw: (t: number) => void;
          };
        };
        const positions: Array<[number, number]> = [];
        for (let s = 0; s <= 44; s++)
          positions.push([+(s * 0.25).toFixed(2), 0]);
        positions.push(
          [1.6, 0],
          [1.999999, 0.6],
          [2.65, 0],
          [4.56, 0],
          [4.8, 0],
        );
        const issues: string[] = [];
        for (const [p, m] of positions) {
          window.scrollTo({ top: w.HZ.y(p, m), behavior: "instant" });
          w.HZ.draw(9000);
          const hdr = document.querySelector("header") as HTMLElement;
          if (hdr.classList.contains("busy"))
            issues.push(`pos=${p}: busy class`);
          if (getComputedStyle(hdr, "::before").content !== "none") {
            issues.push(`pos=${p}: header::before present`);
          }
          for (const sel of [
            "body > header",
            "body > header .brand",
            "body > header #dial",
          ]) {
            for (const el of document.querySelectorAll(sel)) {
              const cs = getComputedStyle(el);
              if (cs.backgroundColor !== "rgba(0, 0, 0, 0)") {
                issues.push(`pos=${p} ${sel}: bg=${cs.backgroundColor}`);
              }
              if (cs.boxShadow !== "none") {
                issues.push(`pos=${p} ${sel}: shadow=${cs.boxShadow}`);
              }
            }
          }
          for (const el of document.querySelectorAll(
            "body > header #all, body > header #short",
          )) {
            const cs = getComputedStyle(el);
            if (cs.backgroundColor !== "rgba(0, 0, 0, 0)") {
              issues.push(`pos=${p} #${el.id}: bg=${cs.backgroundColor}`);
            }
            if (cs.boxShadow === "none") {
              issues.push(`pos=${p} #${el.id}: missing stepped outline`);
            }
          }
        }
        const dotStroke = getComputedStyle(
          document.querySelector("#dial circle") as Element,
        ).strokeWidth;
        const cta = getComputedStyle(
          document.querySelector("header .rt a.go") as Element,
        );
        return {
          issues,
          dotStroke,
          ctaBg: cta.backgroundColor,
          ctaColor: cta.color,
          ctaShadow: cta.boxShadow,
        };
      });

      expect(bad.issues, `${label}: header box issues`).toEqual([]);
      expect(bad.dotStroke, `${label}: sun dot stroke-width`).toBe("1.25px");
      expect(bad.ctaBg, `${label}: CTA rack blade fill`).toBe(
        "rgb(16, 20, 37)",
      );
      expect(bad.ctaColor, `${label}: CTA text color`).toBe(
        "rgb(255, 255, 255)",
      );
      expect(
        bad.ctaShadow,
        `${label}: CTA stepped outline and shadow`,
      ).not.toBe("none");
      tracker.assertClean();
      await ctx.close();
    }
  });

  test("header ink flips exactly 3 times from 0 to 10 (forwards and backwards) and darkens at sunrise (#84)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    const res = await page.evaluate(() => {
      const w = window as unknown as {
        HZ: { y: (p: number) => number; draw: (t: number) => void };
      };
      const pts: number[] = [];
      for (let s = 0; s <= 200; s++) {
        const p = +(s * 0.05).toFixed(2);
        if (p < 4.5 || p > 4.69) pts.push(p);
      }
      for (let s = 0; s <= 95; s++) pts.push(+(4.5 + s * 0.002).toFixed(3));
      pts.sort((a, b) => a - b);

      const walk = (arr: number[]) => {
        const out: Array<{ pos: number; hfg: string }> = [];
        for (const p of arr) {
          window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
          w.HZ.draw(9000);
          out.push({
            pos: p,
            hfg: getComputedStyle(document.documentElement)
              .getPropertyValue("--hfg")
              .trim(),
          });
        }
        const flips: string[] = [];
        for (let i = 1; i < out.length; i++) {
          if (out[i].hfg !== out[i - 1].hfg) {
            flips.push(
              `${out[i - 1].pos}->${out[i].pos} (${out[i - 1].hfg}->${out[i].hfg})`,
            );
          }
        }
        return { start: out[0].hfg, flips };
      };

      const fwd = walk(pts);
      const rev = walk([...pts].reverse());

      // Trigger sunrise at the end.
      window.scrollTo({ top: w.HZ.y(10.9), behavior: "instant" });
      const msg = document.querySelector("#msg") as HTMLTextAreaElement;
      msg.value = "Sunrise test message";
      msg.dispatchEvent(new Event("input", { bubbles: true }));
      (document.querySelector("#send") as HTMLButtonElement).click();
      w.HZ.draw(9000);
      w.HZ.draw(9000);
      const sunrise = getComputedStyle(document.documentElement)
        .getPropertyValue("--hfg")
        .trim();

      return { fwd, rev, sunrise };
    });

    expect(res.fwd.start).toBe("#000");
    expect(
      res.fwd.flips,
      `fwd flips: ${res.fwd.flips.join(", ")}`,
    ).toHaveLength(3);
    expect(res.fwd.flips[0]).toContain("#000->#fff");
    expect(res.fwd.flips[1]).toContain("#fff->#000");
    expect(res.fwd.flips[2]).toContain("#000->#fff");

    expect(res.rev.start).toBe("#fff");
    expect(
      res.rev.flips,
      `rev flips: ${res.rev.flips.join(", ")}`,
    ).toHaveLength(3);
    expect(res.rev.flips[0]).toContain("#fff->#000");
    expect(res.rev.flips[1]).toContain("#000->#fff");
    expect(res.rev.flips[2]).toContain("#fff->#000");

    expect(res.sunrise, "sunrise returns header ink to dark").toBe("#000");
    tracker.assertClean();
    await ctx.close();
  });

  test("empty .nt labels stay hidden in the many scene (#131)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewport");
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 783 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    for (const m of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const visibleEmpty = await page.evaluate((many) => {
        const w = window as unknown as {
          HZ: {
            y: (p: number, m: number) => number;
            draw: (t: number) => void;
          };
        };
        window.scrollTo({ top: w.HZ.y(1.999999, many), behavior: "instant" });
        w.HZ.draw(9000);
        return [...document.querySelectorAll("#many .nt")].filter((el) => {
          if (el.textContent !== "") return false;
          const cs = getComputedStyle(el);
          return (
            cs.display !== "none" &&
            cs.visibility !== "hidden" &&
            parseFloat(cs.opacity) > 0
          );
        }).length;
      }, m);
      expect(visibleEmpty, `many=${m}: no visible empty .nt`).toBe(0);
    }
    tracker.assertClean();
    await ctx.close();
  });

  test("QR code decodes from screenshots at 4.53, 4.56, 4.60 and 4.64 (#84)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "explicit viewports");
    test.setTimeout(90_000);
    for (const [vw, vh, mobile] of [
      [360, 640, true],
      [412, 783, true],
      [1366, 768, false],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width: vw, height: vh },
        deviceScaleFactor: 1,
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);

      for (const pos of [4.53, 4.56, 4.6, 4.64]) {
        await page.evaluate((p) => {
          const w = window as unknown as {
            HZ: { y: (p: number) => number; draw: (t: number) => void };
          };
          window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
          w.HZ.draw(9000);
        }, pos);
        const png = await page.screenshot({ animations: "disabled" });
        const b64 = png.toString("base64");
        let decoded: string | null = null;
        for (const scale of [0.5, 0.33, 0.25]) {
          const img = await page.evaluate(
            async ([src, sc]) => {
              const bmp = await createImageBitmap(
                await (await fetch(`data:image/png;base64,${src}`)).blob(),
              );
              const w = Math.round(bmp.width * sc);
              const h = Math.round(bmp.height * sc);
              const c = document.createElement("canvas");
              c.width = w;
              c.height = h;
              const g = c.getContext("2d");
              if (!g) throw new Error("no 2d");
              g.imageSmoothingEnabled = true;
              g.drawImage(bmp, 0, 0, w, h);
              return { w, h, data: [...g.getImageData(0, 0, w, h).data] };
            },
            [b64, scale] as const,
          );
          const qr = jsQR(new Uint8ClampedArray(img.data), img.w, img.h, {
            inversionAttempts: "attemptBoth",
          });
          if (qr?.data) {
            decoded = qr.data;
            break;
          }
        }
        expect(decoded, `${vw}x${vh} pos=${pos} QR decode`).toBe(
          "HTTPS://WARISUL.COM",
        );
      }
      tracker.assertClean();
      await ctx.close();
    }
  });

  for (const [vw, vh, mobile, solidCheckH, part] of [
    [360, 640, true, 50, "all"],
    [412, 783, true, 50, "all"],
    [667, 375, true, 46, "all"],
    [1366, 768, false, 74, "0-4.45"],
    [1366, 768, false, 74, "4.50-4.69"],
    [1366, 768, false, 74, "4.70-11"],
  ] as const) {
    const label = part === "all" ? `${vw}x${vh}` : `${vw}x${vh} (${part})`;
    test(`real-pixel header contrast >= 4.5 and solid top at ${label} (#84)`, async ({
      browser,
    }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "explicit viewports");
      test.setTimeout(180_000);
      const ctx = await browser.newContext({
        viewport: { width: vw, height: vh },
        deviceScaleFactor: 1,
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);

      const positions: number[] = [];
      if (part === "all" || part === "0-4.45" || part === "4.70-11") {
        for (let s = 0; s <= 220; s++) {
          const p = +(s * 0.05).toFixed(2);
          if (part === "0-4.45" && p >= 4.5) continue;
          if (part === "4.70-11" && p < 4.7) continue;
          positions.push(p);
        }
      }
      if (part === "all" || part === "4.50-4.69") {
        for (let s = 0; s <= 95; s++) {
          const p = +(4.5 + s * 0.002).toFixed(3);
          if (!positions.includes(p)) positions.push(p);
        }
      }
      positions.sort((a, b) => a - b);

      for (const pos of positions) {
        const s = await sampleHeaderRealPixels(page, pos, vw, vh, solidCheckH);
        if (pos <= 4.514 || pos >= 4.664) {
          expect(
            s.solidDiff,
            `${label} pos=${pos}: solid top band matches c.top`,
          ).toBeLessThanOrEqual(1);
        }
        for (const it of s.items) {
          const actual = contrast(relLum(it.fg), s.bgLumByName[it.name]);
          expect(
            actual,
            `${label} pos=${pos} (${s.time}) ${it.name} real-pixel contrast`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
      tracker.assertClean();
      await ctx.close();
    });
  }
});
