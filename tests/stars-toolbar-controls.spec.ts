import { expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

interface TapResult {
  label: string;
  tapW: number;
  tapH: number;
  box: [number, number, number, number] | null;
}

async function measureTaps(
  page: Page,
  items: Array<{ sel: string; name: string }>,
): Promise<TapResult[]> {
  return page.evaluate((list) => {
    const hitEl = (x: number, y: number) =>
      x < 0 || y < 0 || x >= innerWidth || y >= innerHeight
        ? null
        : document.elementFromPoint(x, y);
    const out: TapResult[] = [];
    for (const item of list) {
      [...document.querySelectorAll<HTMLElement>(item.sel)].forEach(
        (el, idx) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          if (
            r.width <= 0 ||
            r.height <= 0 ||
            cs.display === "none" ||
            cs.visibility === "hidden" ||
            el.hidden
          ) {
            return;
          }
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const owns = (e: Element | null) =>
            Boolean(e && (e === el || el.contains(e)));
          const centerHit = owns(hitEl(cx, cy));
          let l = Math.floor(cx);
          let ri = Math.ceil(cx);
          let t = Math.floor(cy);
          let b = Math.ceil(cy);
          if (centerHit) {
            for (let x = Math.floor(cx); x >= 0; x--) {
              if (owns(hitEl(x, cy))) l = x;
              else break;
            }
            for (let x = Math.ceil(cx); x < innerWidth; x++) {
              if (owns(hitEl(x, cy))) ri = x + 1;
              else break;
            }
            for (let y = Math.floor(cy); y >= 0; y--) {
              if (owns(hitEl(cx, y))) t = y;
              else break;
            }
            for (let y = Math.ceil(cy); y < innerHeight; y++) {
              if (owns(hitEl(cx, y))) b = y + 1;
              else break;
            }
          }
          out.push({
            label: `${item.name}[${idx}] (${(el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 20)})`,
            tapW: centerHit ? ri - l : 0,
            tapH: centerHit ? b - t : 0,
            box: centerHit ? [l, t, ri, b] : null,
          });
        },
      );
    }
    return out;
  }, items);
}

test.describe("stars, toolbar colour, hover styles, and tap targets", () => {
  test("drifting stars stay clear of drawing text and buttons and fade near edge (#130)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");

    for (const [w, h, touch, hash] of [
      [1366, 768, false, ""],
      [1366, 768, false, "#plain"],
      [412, 783, true, ""],
      [667, 375, true, ""],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        hasTouch: touch,
        isMobile: touch,
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto(`/${hash}`);
        await waitForReady(page, tracker);
        const positions =
          hash === "#plain" || w === 667 ? [5.3] : [5.1, 5.3, 5.55, 5.8];

        for (const pos of positions) {
          await goToPos(page, pos);
          const check = await page.evaluate(() => {
            const hz = window as unknown as {
              HZ: {
                DRY: unknown[];
                Z: number;
                draw: (t: number) => void;
                G: {
                  nb: number;
                  B: Float32Array;
                  quiet: number[][];
                  at: (x: number, y: number, z: number) => number[] | null;
                };
              };
            };
            hz.HZ.DRY.length = 0;
            hz.HZ.draw(performance.now());
            const sels = [
              "#gm h2",
              "#gm .gmp",
              "#gm output",
              "#clr",
              "#nw",
              "#gmi",
              "#drw",
            ];
            const rects = sels
              .map((s) => {
                const el = document.querySelector<HTMLElement>(s);
                if (!el) return null;
                const cs = getComputedStyle(el);
                if (
                  cs.display === "none" ||
                  cs.visibility === "hidden" ||
                  Number(cs.opacity) < 0.05
                ) {
                  return null;
                }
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
            const { G, Z } = hz.HZ;
            const hits: Record<string, number> = {};
            let visible = 0;
            let edgeFullSize = 0;
            for (let i = 0; i < G.nb; i++) {
              const o = i * 12;
              const pt = G.at(G.B[o], G.B[o + 1], G.B[o + 2]);
              if (!pt) continue;
              const sx = pt[0] * Z;
              const sy = pt[1] * Z;
              if (sx < 0 || sx > innerWidth || sy < 0 || sy > innerHeight) {
                continue;
              }
              visible++;
              for (const q of G.quiet) {
                const dd = Math.hypot(
                  Math.max(q[0] - pt[0], 0, pt[0] - q[2]),
                  Math.max(q[1] - pt[1], 0, pt[1] - q[3]),
                );
                // Any star within 2 dots of the quiet border must already be shrunk well below full size (0.7*0.52 = 0.364)
                if (dd < 2 && G.B[o + 4] > 0.2) edgeFullSize++;
              }
              for (const r of rects) {
                if (sx >= r.l && sx <= r.r && sy >= r.t && sy <= r.b) {
                  hits[r.s] = (hits[r.s] ?? 0) + 1;
                }
              }
            }
            return {
              quietLen: G.quiet.length,
              visible,
              hits,
              edgeFullSize,
            };
          });
          expect(
            check.quietLen,
            `${w}x${h}${hash} pos=${pos}: quiet area present`,
          ).toBeGreaterThanOrEqual(1);
          expect(
            check.hits,
            `${w}x${h}${hash} pos=${pos}: stars clear of drawing text/buttons`,
          ).toEqual({});
          expect(
            check.edgeFullSize,
            `${w}x${h}${hash} pos=${pos}: no full-size star at quiet edge`,
          ).toBe(0);
          if (w === 1366 && hash === "") {
            expect(
              check.visible,
              `${w}x${h} pos=${pos}: sky stays full outside text`,
            ).toBeGreaterThan(150);
          }
        }

        // Verify visitor's own drawing stars still appear at pos 5.4
        if (w === 1366 && hash === "") {
          await goToPos(page, 5.4);
          const padBox = await page.locator("#pad").boundingBox();
          expect(padBox).not.toBeNull();
          if (padBox) {
            await page.mouse.move(
              padBox.x + padBox.width * 0.3,
              padBox.y + padBox.height * 0.3,
            );
            await page.mouse.down();
            await page.mouse.move(
              padBox.x + padBox.width * 0.7,
              padBox.y + padBox.height * 0.7,
              { steps: 5 },
            );
            await page.mouse.up();
            const ownCount = await page.evaluate(() => {
              const hz = window as unknown as {
                HZ: {
                  DRY: unknown[];
                  draw: (t: number) => void;
                  G: { nb: number; B: Float32Array };
                };
              };
              hz.HZ.DRY.length = 0;
              hz.HZ.draw(performance.now());
              let n = 0;
              for (let i = 0; i < hz.HZ.G.nb; i++) {
                if (Math.abs(hz.HZ.G.B[i * 12 + 2] - 70) > 0.5) n++;
              }
              return n;
            });
            expect(
              ownCount,
              "visitor's own drawing stars remain",
            ).toBeGreaterThan(10);
          }
        }
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }

    // Reduced motion: scrolling through 5.0 (hidden) into 5.3 (visible) puts #gm in G.quiet immediately
    {
      const ctx = await browser.newContext({
        viewport: { width: 1366, height: 768 },
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);
        // Scroll directly (without jumping via 10.9) so G.quiet must refresh on
        // the exact frame #gm becomes visible under reduced motion.
        const result = await page.evaluate(() => {
          const hz = window as unknown as {
            HZ: {
              Z: number;
              y: (p: number) => number;
              draw: (t: number) => void;
              G: {
                nb: number;
                B: Float32Array;
                quiet: number[][];
                at: (x: number, y: number, z: number) => number[] | null;
              };
            };
          };
          for (const pos of [4.9, 5.0, 5.004, 5.3]) {
            window.scrollTo({ top: hz.HZ.y(pos), behavior: "instant" });
            hz.HZ.draw(9000);
          }
          const gm = document.querySelector("#gm")?.getBoundingClientRect();
          if (!gm) return { quietLen: -1, hits: -1 };
          let hits = 0;
          for (let i = 0; i < hz.HZ.G.nb; i++) {
            const o = i * 12;
            const pt = hz.HZ.G.at(
              hz.HZ.G.B[o],
              hz.HZ.G.B[o + 1],
              hz.HZ.G.B[o + 2],
            );
            if (!pt) continue;
            const sx = pt[0] * hz.HZ.Z;
            const sy = pt[1] * hz.HZ.Z;
            if (
              sx >= gm.left &&
              sx <= gm.right &&
              sy >= gm.top &&
              sy <= gm.bottom
            ) {
              hits++;
            }
          }
          return { quietLen: hz.HZ.G.quiet.length, hits };
        });
        expect(
          result.quietLen,
          "reduced motion direct scroll 4.9->5.0->5.004->5.3 sets G.quiet in same frame",
        ).toBeGreaterThanOrEqual(1);
        expect(
          result.hits,
          "reduced motion direct scroll 4.9->5.0->5.004->5.3 has zero hits on #gm",
        ).toBe(0);
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });

  test("theme-color follows the top of the sky without flicker or idle writes (#108)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit contexts");

    // Without scripts: static fallback values remain sensible
    {
      const noJs = await browser.newContext({ javaScriptEnabled: false });
      const p = await noJs.newPage();
      await p.goto("/");
      const metas = await p
        .locator('meta[name="theme-color"]')
        .evaluateAll((els) =>
          els.map((e) => [e.getAttribute("media"), e.getAttribute("content")]),
        );
      expect(metas).toEqual([
        ["(prefers-color-scheme: light)", "#ebeae8"],
        ["(prefers-color-scheme: dark)", "#161513"],
      ]);
      await noJs.close();
    }

    // 404 page remains separate and locked
    {
      const ctx = await browser.newContext();
      const p = await ctx.newPage();
      await p.goto("/does-not-exist", { waitUntil: "domcontentloaded" });
      const metas = await p
        .locator('meta[name="theme-color"]')
        .evaluateAll((els) =>
          els.map((e) => [e.getAttribute("media"), e.getAttribute("content")]),
        );
      expect(metas).toEqual([
        ["(prefers-color-scheme: light)", "#ebeae8"],
        ["(prefers-color-scheme: dark)", "#161513"],
      ]);
      await ctx.close();
    }

    // Reduced motion: follows WD.P.c.top across the day and avoids flashing c.paper in QR
    {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);

        for (const pos of [0, 1.42, 2.5, 3.6, 4.55, 4.6, 5.4, 7.5, 10.9]) {
          await goToPos(page, pos);
          const state = await page.evaluate(() => {
            const hz = window as unknown as {
              HZ: { WD: { P: { c: { top: number[]; paper: number[] } } } };
            };
            const toHex = (rgb: number[]) =>
              `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
            return {
              top: toHex(hz.HZ.WD.P.c.top),
              paper: toHex(hz.HZ.WD.P.c.paper),
              metas: [
                ...document.querySelectorAll('meta[name="theme-color"]'),
              ].map((e) => e.getAttribute("content")),
            };
          });
          expect(state.metas, `pos=${pos}: both tags match sky top`).toEqual([
            state.top,
            state.top,
          ]);
          if (pos === 4.55 || pos === 4.6) {
            expect(
              state.metas[0],
              `pos=${pos}: QR scene does not flash paper`,
            ).not.toBe(state.paper);
          }
        }
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }

    // Motion mode: zero attribute writes when colour is unchanged, throttled to <= 4/sec
    {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);
        await goToPos(page, 5.4);
        await page.waitForTimeout(350);

        const idleWrites = await page.evaluate(async () => {
          let writes = 0;
          const obs = new MutationObserver((ms) => {
            writes += ms.length;
          });
          for (const m of document.querySelectorAll(
            'meta[name="theme-color"]',
          )) {
            obs.observe(m, { attributes: true, attributeFilter: ["content"] });
          }
          await new Promise((r) => setTimeout(r, 350));
          obs.disconnect();
          return writes;
        });
        expect(idleWrites, "zero meta writes when sky top is unchanged").toBe(
          0,
        );

        const rapidWrites = await page.evaluate(async () => {
          const hz = window as unknown as {
            HZ: { y: (p: number) => number };
          };
          let writes = 0;
          const first = document.querySelector('meta[name="theme-color"]');
          const obs = new MutationObserver((ms) => {
            writes += ms.length;
          });
          if (first) {
            obs.observe(first, {
              attributes: true,
              attributeFilter: ["content"],
            });
          }
          const t0 = performance.now();
          while (performance.now() - t0 < 850) {
            const q = (performance.now() - t0) / 850;
            window.scrollTo({
              top: hz.HZ.y(0.5 + q * 4.5),
              behavior: "instant",
            });
            await new Promise((r) => requestAnimationFrame(r));
          }
          obs.disconnect();
          return writes;
        });
        expect(rapidWrites, "updates happen while scrolling").toBeGreaterThan(
          0,
        );
        expect(
          rapidWrites,
          "throttled to a few times per second",
        ).toBeLessThanOrEqual(4);
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });

  test("site name, clock, and night/morning button react to hover only on hover devices (#91)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses hover device");

    const ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    try {
      await page.goto("/");
      await waitForReady(page, tracker);

      const snapshot = (sel: string, sub: string[]) =>
        page.evaluate(
          ([s, children]) => {
            const pick = (el: Element) => {
              const cs = getComputedStyle(el);
              return [
                cs.color,
                cs.backgroundColor,
                cs.boxShadow,
                cs.textDecorationLine,
                cs.strokeWidth,
                cs.r,
                cs.borderRadius,
              ].join("|");
            };
            const el = document.querySelector(s);
            if (!el) return null;
            const out: Record<string, string> = { self: pick(el) };
            for (const q of children) {
              const c = el.querySelector(q);
              if (c) out[q] = pick(c);
            }
            return out;
          },
          [sel, sub] as const,
        );

      // At the opening (pos 0, .brand not .on), hovering the empty top-left corner must not draw a line.
      await goToPos(page, 0);
      const hiddenBrandBox = await page.locator(".brand").boundingBox();
      expect(hiddenBrandBox).not.toBeNull();
      if (hiddenBrandBox) {
        await page.mouse.move(
          hiddenBrandBox.x + hiddenBrandBox.width / 2,
          hiddenBrandBox.y + hiddenBrandBox.height / 2,
        );
      }
      const hiddenBrandHover = await page.evaluate(() => {
        const b = document.querySelector(".brand");
        return b
          ? {
              on: b.classList.contains("on"),
              boxShadow: getComputedStyle(b).boxShadow,
            }
          : null;
      });
      expect(hiddenBrandHover).toEqual({ on: false, boxShadow: "none" });

      await goToPos(page, 1.42);
      for (const [sel, subs, name] of [
        [".brand", [], "brand"],
        ["#dial", ["path", "circle", "text"], "dial"],
      ] as const) {
        await page.mouse.move(10, 400);
        const before = await snapshot(sel, [...subs]);
        const box = await page.locator(sel).boundingBox();
        expect(box).not.toBeNull();
        if (!box) continue;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        const after = await snapshot(sel, [...subs]);
        expect(after, `${name} changes style on hover`).not.toEqual(before);
      }

      await goToPos(page, 3.75);
      await page.mouse.move(10, 400);
      const fcBefore = await snapshot("#fc button", []);
      const fcBox = await page.locator("#fc button").boundingBox();
      expect(fcBox).not.toBeNull();
      if (fcBox) {
        await page.mouse.move(
          fcBox.x + fcBox.width / 2,
          fcBox.y + fcBox.height / 2,
        );
      }
      const fcAfter = await snapshot("#fc button", []);
      expect(fcAfter, "#fc button changes style on hover").not.toEqual(
        fcBefore,
      );

      // Confirm all three hover rules live inside @media (hover: hover)
      const hoverScoped = await page.evaluate(() => {
        const targets = [
          ".brand.on:hover",
          "#dial:hover path",
          "#dial:hover circle",
          "#dial:hover text",
          "#fc button:hover",
        ];
        const found = new Map<string, boolean>();
        const walk = (rules: CSSRuleList, inHover: boolean) => {
          for (const rule of rules) {
            if (rule instanceof CSSMediaRule) {
              const h = inHover || rule.conditionText.includes("hover: hover");
              walk(rule.cssRules, h);
            } else if (rule instanceof CSSStyleRule) {
              for (const t of targets) {
                if (rule.selectorText.includes(t)) {
                  found.set(t, (found.get(t) ?? true) && inHover);
                }
              }
            }
          }
        };
        for (const sheet of document.styleSheets) {
          try {
            walk(sheet.cssRules, false);
          } catch {
            // ignore inaccessible sheets
          }
        }
        return Object.fromEntries(
          targets.map((t) => [t, found.get(t) ?? false]),
        );
      });
      expect(hoverScoped).toEqual({
        ".brand.on:hover": true,
        "#dial:hover path": true,
        "#dial:hover circle": true,
        "#dial:hover text": true,
        "#fc button:hover": true,
      });

      tracker.assertClean();
    } finally {
      await ctx.close();
    }
  });

  test("phone controls have >= 44x44 non-overlapping tap areas by elementFromPoint and real touch (#87)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");

    for (const [w, h] of [
      [390, 844],
      [375, 667],
      [320, 568],
      [412, 783],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);

        const checks: Array<[number, Array<{ sel: string; name: string }>]> = [
          [0, [{ sel: "#cue button", name: "cue" }]],
          [
            1.42,
            [
              { sel: ".brand", name: "brand" },
              { sel: "#dial", name: "dial" },
              { sel: "#all", name: "menu" },
              { sel: ".note button[data-f]", name: "note" },
            ],
          ],
          [2.85, [{ sel: "#rl button.pk", name: "ai-pk" }]],
          [4.4, [{ sel: ".cb", name: "cb-top" }]],
          [4.81, [{ sel: ".cb", name: "cb-all" }]],
          [
            5.4,
            [
              { sel: "#gmi", name: "gmi" },
              { sel: "#clr", name: "clr" },
              { sel: "#nw", name: "nw" },
              { sel: "#drw", name: "drw" },
            ],
          ],
          [6.5, [{ sel: "#howb", name: "howb" }]],
          [6.92, [{ sel: "#hv button", name: "hv" }]],
          [8.45, [{ sel: ".rd", name: "rd" }]],
          [9.24, [{ sel: '.door[data-d="0"] .pk', name: "shop-pk" }]],
        ];

        for (const [pos, items] of checks) {
          await goToPos(page, pos);
          const rs = await measureTaps(page, items);
          for (const r of rs) {
            expect(
              r.tapW,
              `${w}x${h} pos=${pos} ${r.label} width`,
            ).toBeGreaterThanOrEqual(44);
            expect(
              r.tapH,
              `${w}x${h} pos=${pos} ${r.label} height`,
            ).toBeGreaterThanOrEqual(44);
          }
          for (let i = 0; i < rs.length; i++) {
            for (let j = i + 1; j < rs.length; j++) {
              const a = rs[i].box;
              const b = rs[j].box;
              if (!a || !b) continue;
              expect(
                a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1],
                `${w}x${h} pos=${pos}: ${rs[i].label} overlaps ${rs[j].label}`,
              ).toBe(false);
            }
          }
        }

        // Talk buttons after clicking #send
        await goToPos(page, 10.95);
        await page.locator("#send").click();
        const talkRs = await measureTaps(page, [
          { sel: "#send", name: "send" },
          { sel: "#pic", name: "pic" },
          { sel: "#again", name: "again" },
        ]);
        for (const r of talkRs) {
          expect(r.tapW, `${w}x${h} ${r.label} width`).toBeGreaterThanOrEqual(
            44,
          );
          expect(r.tapH, `${w}x${h} ${r.label} height`).toBeGreaterThanOrEqual(
            44,
          );
        }

        // "In short" pick buttons (AI widened to >=44 without widening #st "Something exists")
        await page.locator("#all").click();
        await page.locator("#map [data-short]").click();
        const ndRs = await measureTaps(page, [
          { sel: "#nd button.pk", name: "nd-pk" },
        ]);
        for (const r of ndRs) {
          expect(r.tapW, `${w}x${h} ${r.label} width`).toBeGreaterThanOrEqual(
            44,
          );
          expect(r.tapH, `${w}x${h} ${r.label} height`).toBeGreaterThanOrEqual(
            44,
          );
        }
        const stAfter = await page.evaluate(() => {
          const el = document.querySelector('#st button[data-n="1"]');
          if (!el) return null;
          const af = getComputedStyle(el, "::after");
          return { left: af.left, right: af.right };
        });
        expect(stAfter, `${w}x${h}: #st Something exists not widened`).toEqual({
          left: "0px",
          right: "0px",
        });

        // Real CDP touch on expanded invisible edges at 390x844
        if (w === 390) {
          await page.locator("#brief [data-x]").click();
          const cdp = await ctx.newCDPSession(page);
          const tap = async (x: number, y: number) => {
            await cdp.send("Input.dispatchTouchEvent", {
              type: "touchStart",
              touchPoints: [{ x, y }],
            });
            await page.waitForTimeout(40);
            await cdp.send("Input.dispatchTouchEvent", {
              type: "touchEnd",
              touchPoints: [],
            });
            await page.waitForTimeout(80);
          };

          await goToPos(page, 0);
          const cueBox = await page.locator("#cue button").nth(1).boundingBox();
          expect(cueBox).not.toBeNull();
          if (cueBox) {
            await tap(cueBox.x + cueBox.width / 2, cueBox.y - 3);
            await expect(page.locator("#stop")).toBeVisible();
            await page.locator("#stop").click();
          }

          // At the opening already checked above; move to 1.42 for CDP brand tap.
          await goToPos(page, 1.42);
          const brBox = await page.locator(".brand").boundingBox();
          expect(brBox).not.toBeNull();
          if (brBox) {
            await tap(brBox.x + brBox.width / 2, brBox.y - 5);
            await expect
              .poll(() =>
                page.evaluate(
                  () =>
                    (window as unknown as { HZ: { s: { pos: number } } }).HZ.s
                      .pos,
                ),
              )
              .toBeLessThan(0.05);
          }

          await goToPos(page, 8.45);
          const rdBox = await page.locator(".rd").first().boundingBox();
          expect(rdBox).not.toBeNull();
          if (rdBox) {
            await tap(rdBox.x + rdBox.width / 2, rdBox.y - 10);
            await expect(page.locator(".rd").first()).toHaveClass(/\bup\b/);
          }
        }

        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }

    // Sideways phones: Workshop .pk and redacted strips .rd stay >= 44x44 without overlap
    for (const [w, h] of [
      [568, 320],
      [667, 375],
      [740, 360],
      [480, 400],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);

        for (const [pos, sel, name] of [
          [9.24, '.door[data-d="0"] .pk', "shop-pk"],
          [8.45, ".rd", "rd"],
        ] as const) {
          await goToPos(page, pos);
          const rs = await measureTaps(page, [{ sel, name }]);
          for (const r of rs) {
            expect(r.tapW, `${w}x${h} ${r.label} width`).toBeGreaterThanOrEqual(
              44,
            );
            expect(
              r.tapH,
              `${w}x${h} ${r.label} height`,
            ).toBeGreaterThanOrEqual(44);
          }
          for (let i = 0; i < rs.length; i++) {
            for (let j = i + 1; j < rs.length; j++) {
              const a = rs[i].box;
              const b = rs[j].box;
              if (!a || !b) continue;
              expect(
                a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1],
                `${w}x${h}: ${rs[i].label} overlaps ${rs[j].label}`,
              ).toBe(false);
            }
          }
        }
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });

  test("feature buttons stay visible, clear of the phone, and >= 44px on short sideways phones", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");

    for (const [w, h] of [
      [568, 320],
      [640, 360],
      [667, 375],
      [740, 360],
      [844, 390],
    ] as const) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        hasTouch: true,
        isMobile: true,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);
        await goToPos(page, 4.81);
        const rs = await measureTaps(page, [{ sel: ".cb", name: "cb" }]);
        expect(rs, `${w}x${h}: all 4 .cb visible`).toHaveLength(4);
        const geom = await page.evaluate(() => {
          const pw = document.getElementById("pw")?.getBoundingClientRect();
          return {
            pw: pw ? [pw.left, pw.top, pw.right, pw.bottom] : null,
            btns: [...document.querySelectorAll<HTMLElement>(".cb")].map(
              (el) => {
                const r = el.getBoundingClientRect();
                return [r.left, r.top, r.right, r.bottom];
              },
            ),
          };
        });
        for (let i = 0; i < rs.length; i++) {
          const r = rs[i];
          const b = geom.btns[i];
          expect(r.tapW, `${w}x${h} ${r.label} tapW`).toBeGreaterThanOrEqual(
            44,
          );
          expect(r.tapH, `${w}x${h} ${r.label} tapH`).toBeGreaterThanOrEqual(
            44,
          );
          expect(
            b[0],
            `${w}x${h} ${r.label} left in view`,
          ).toBeGreaterThanOrEqual(0);
          expect(
            b[1],
            `${w}x${h} ${r.label} top in view`,
          ).toBeGreaterThanOrEqual(0);
          expect(
            b[2],
            `${w}x${h} ${r.label} right in view`,
          ).toBeLessThanOrEqual(w);
          expect(
            b[3],
            `${w}x${h} ${r.label} bottom in view`,
          ).toBeLessThanOrEqual(h);
          if (r.box) {
            expect(
              r.box[0],
              `${w}x${h} ${r.label} tap left`,
            ).toBeGreaterThanOrEqual(0);
            expect(
              r.box[1],
              `${w}x${h} ${r.label} tap top`,
            ).toBeGreaterThanOrEqual(0);
            expect(
              r.box[2],
              `${w}x${h} ${r.label} tap right`,
            ).toBeLessThanOrEqual(w);
            expect(
              r.box[3],
              `${w}x${h} ${r.label} tap bottom`,
            ).toBeLessThanOrEqual(h);
          }
          if (geom.pw) {
            const p = geom.pw;
            expect(
              b[0] < p[2] && b[2] > p[0] && b[1] < p[3] && b[3] > p[1],
              `${w}x${h} ${r.label} clear of demo phone`,
            ).toBe(false);
          }
          for (let j = i + 1; j < rs.length; j++) {
            const a = r.box;
            const c = rs[j].box;
            if (a && c) {
              expect(
                a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1],
                `${w}x${h}: ${r.label} tap overlaps ${rs[j].label}`,
              ).toBe(false);
            }
            const d = geom.btns[j];
            expect(
              b[0] < d[2] && b[2] > d[0] && b[1] < d[3] && b[3] > d[1],
              `${w}x${h}: ${r.label} overlaps ${rs[j].label}`,
            ).toBe(false);
          }
        }
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });
});
