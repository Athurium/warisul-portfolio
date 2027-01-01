import { expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

interface Rect {
  l: number;
  t: number;
  r: number;
  b: number;
  w: number;
  h: number;
}

const overlaps = (a: Rect, b: Rect, pad = 0) =>
  a.l < b.r - pad && a.r > b.l + pad && a.t < b.b - pad && a.b > b.t + pad;

interface SceneCheckRow {
  name: string;
  project: "phone" | "desktop";
  sizes: [number, number][];
  positions: number[];
  subjectAllSizes: boolean;
  fullCrossingSizes?: [number, number][];
  uiSelectors: string[];
  buttonSelector?: string;
  labelSelector: string;
  minButtonHeight?: number;
  checkLabelOverlap?: boolean;
}

// Add future scene rows from #93 here.
const SCENE_ROWS: SceneCheckRow[] = [
  {
    name: "handover ferries (phone)",
    project: "phone",
    sizes: [
      [320, 568],
      [360, 800],
      [375, 667],
      [390, 844],
      [412, 783],
      [412, 839],
      [430, 932],
      [480, 800],
      [700, 800],
      [759, 800],
    ],
    fullCrossingSizes: [
      [320, 568],
      [360, 800],
      [390, 844],
      [412, 783],
      [412, 839],
      [430, 932],
    ],
    positions: [6.83, 6.86, 6.89, 6.91, 6.94],
    subjectAllSizes: true,
    uiSelectors: [
      "header .brand",
      "header #dial",
      "header .go",
      "#hand h2",
      "#hand > p:first-of-type",
      "#hv",
      "#hvs",
    ],
    buttonSelector: "#hv button",
    labelSelector: '[data-t^="k"]',
    minButtonHeight: 44,
  },
  {
    name: "job star trail labels (phone)",
    project: "phone",
    sizes: [
      [412, 783],
      [667, 375],
      [720, 450],
      [740, 360],
      [750, 600],
    ],
    positions: [7.4, 7.5, 7.6, 7.7, 7.8, 7.85, 7.9, 7.95],
    subjectAllSizes: false,
    uiSelectors: ["header .brand", "header #dial", "header .go", ".job"],
    labelSelector: '[data-t^="j"], [data-t^="y"]',
  },
  {
    name: "job star trail labels (desktop)",
    project: "desktop",
    sizes: [
      [768, 1024],
      [1366, 768],
    ],
    positions: [7.4, 7.5, 7.6, 7.7, 7.8, 7.85, 7.9, 7.95],
    subjectAllSizes: false,
    uiSelectors: ["header .brand", "header #dial", "header .go"],
    labelSelector: '[data-t^="j"], [data-t^="y"]',
  },
  {
    name: "handover ferries (desktop labels)",
    project: "desktop",
    sizes: [
      [1024, 600],
      [1280, 800],
    ],
    positions: [6.87, 6.895, 6.9, 6.925],
    subjectAllSizes: false,
    uiSelectors: [
      "header .brand",
      "header #dial",
      "header .go",
      "#hand h2",
      "#hand > p:first-of-type",
      "#hv",
      "#hvs",
    ],
    buttonSelector: "#hv button",
    labelSelector: '[data-t^="k"]',
    minButtonHeight: 44,
  },
];

async function measureScene(
  page: Page,
  uiSelectors: string[],
  buttonSelector: string | undefined,
  labelSelector: string,
) {
  return page.evaluate(
    ([uiSels, btnSel, lblSel]) => {
      const toRect = (el: Element): Rect => {
        const r = el.getBoundingClientRect();
        return {
          l: r.left,
          t: r.top,
          r: r.right,
          b: r.bottom,
          w: r.width,
          h: r.height,
        };
      };
      const isShown = (el: Element) => {
        const st = getComputedStyle(el);
        if (st.display === "none" || st.visibility === "hidden") return false;
        if (+st.opacity < 0.05) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const ui = uiSels
        .flatMap((sel) => [...document.querySelectorAll(sel)])
        .filter(isShown)
        .map((el) => ({
          name: el.tagName + (el.id ? `#${el.id}` : ""),
          rect: toRect(el),
        }));
      const buttons = btnSel
        ? [...document.querySelectorAll(btnSel)].filter(isShown).map((el) => {
            const sp = el.querySelector("span");
            return {
              text: el.textContent ?? "",
              rect: toRect(el),
              overflow: el.scrollWidth > el.clientWidth + 1,
              spanOverflow: sp
                ? sp.getBoundingClientRect().right >
                  el.getBoundingClientRect().right + 1
                : false,
            };
          })
        : [];
      const labels = [...document.querySelectorAll(lblSel)]
        .filter(isShown)
        .map((el) => ({
          key: (el as HTMLElement).dataset.t ?? "",
          text: el.textContent ?? "",
          rect: toRect(el),
        }));

      // Project the three ferries' real drawn 3D bounding boxes across their crossing.
      const w = window as unknown as {
        HZ: {
          Z: number;
          G: {
            at: (x: number, y: number, z: number) => number[] | null;
            e: number[];
            cx: number;
            cy: number;
            f: number;
          };
          s: { hv: number[]; hvA: number[]; pos: number };
        };
        ENG: { barge: (k: number, v: number, t: number) => number[] };
      };
      const { Z, G, s } = w.HZ;
      const K = 1.22;
      const boxAt = (k: number, v: number): Rect | null => {
        const [x, z, bob] = w.ENG.barge(k, v, 9000);
        const y0 = bob + 0.1;
        let l = 1e9;
        let t = 1e9;
        let r = -1e9;
        let b = -1e9;
        for (const dx of [-2.75 * K, 2.75 * K]) {
          for (const dy of [-0.05, 3.68 * K]) {
            for (const dz of [-1.5 * K, 1.5 * K]) {
              const p = G.at(x + dx, y0 + dy, z + dz);
              if (!p) continue;
              const px = p[0] * Z;
              const py = p[1] * Z;
              if (px < l) l = px;
              if (px > r) r = px;
              if (py < t) t = py;
              if (py > b) b = py;
            }
          }
        }
        return l < r ? { l, t, r, b, w: r - l, h: b - t } : null;
      };
      const hv = s.hv ?? s.hvA ?? [0, 0, 0];
      const liveBoats = [0, 1, 2].map((k) => boxAt(k, hv[k] ?? 0));
      const crossingBoats = [0, 1, 2].map((k) =>
        [0, 0.25, 0.5, 0.75, 1].map((v) => ({ v, rect: boxAt(k, v) })),
      );
      return {
        ui,
        buttons,
        labels,
        liveBoats,
        crossingBoats,
        cam: { e: [...G.e], cx: G.cx, cy: G.cy, f: G.f, Z },
      };
    },
    [uiSelectors, buttonSelector, labelSelector] as const,
  );
}

test.describe("Scene layout checks (#68, #93)", () => {
  for (const row of SCENE_ROWS) {
    test(row.name, async ({ browser }, testInfo) => {
      test.skip(
        testInfo.project.name !== row.project,
        `runs on ${row.project}`,
      );
      const ctx = await browser.newContext({
        viewport: { width: row.sizes[0][0], height: row.sizes[0][1] },
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);

      for (const [w, h] of row.sizes) {
        const sizeLabel = `${w}x${h}`;
        await page.setViewportSize({ width: w, height: h });
        // Wait for the page's debounced resize handler (120ms) to rebuild & re-measure.
        await page.waitForFunction(
          ([tw, th]) =>
            document.documentElement.clientWidth === tw &&
            window.innerHeight === th,
          [w, h],
        );
        await page.waitForTimeout(200);

        const checkFullCrossing = row.fullCrossingSizes?.some(
          ([fw, fh]) => fw === w && fh === h,
        );

        for (const pos of row.positions) {
          await goToPos(page, pos);
          const m = await measureScene(
            page,
            row.uiSelectors,
            row.buttonSelector,
            row.labelSelector,
          );
          const where = `${sizeLabel} pos=${pos}`;

          // Buttons: >= 44px high, no text overflow.
          if (row.minButtonHeight) {
            for (const btn of m.buttons) {
              expect(
                btn.rect.h,
                `${where}: button "${btn.text}" height`,
              ).toBeGreaterThanOrEqual(row.minButtonHeight);
              expect(
                btn.overflow,
                `${where}: button "${btn.text}" overflows width`,
              ).toBe(false);
              expect(
                btn.spanOverflow,
                `${where}: button "${btn.text}" status clips right`,
              ).toBe(false);
            }
          }

          // Floating labels must stay inside the viewport.
          for (const lbl of m.labels) {
            expect(
              lbl.rect.l,
              `${where}: label "${lbl.text}" left edge in view`,
            ).toBeGreaterThanOrEqual(0);
            expect(
              lbl.rect.t,
              `${where}: label "${lbl.text}" top edge in view`,
            ).toBeGreaterThanOrEqual(0);
            expect(
              lbl.rect.r,
              `${where}: label "${lbl.text}" right edge in view`,
            ).toBeLessThanOrEqual(w);
            expect(
              lbl.rect.b,
              `${where}: label "${lbl.text}" bottom edge in view`,
            ).toBeLessThanOrEqual(h);
          }

          // Floating labels must not overlap buttons, text, status, header, or each other.
          for (const lbl of m.labels) {
            for (const u of m.ui) {
              expect(
                overlaps(lbl.rect, u.rect, 1),
                `${where}: label "${lbl.text}" (${JSON.stringify(lbl.rect)}) overlaps ${u.name} (${JSON.stringify(u.rect)})`,
              ).toBe(false);
            }
          }
          if (row.checkLabelOverlap !== false) {
            for (let i = 0; i < m.labels.length; i++) {
              for (let j = i + 1; j < m.labels.length; j++) {
                expect(
                  overlaps(m.labels[i].rect, m.labels[j].rect, 1),
                  `${where}: label "${m.labels[i].text}" overlaps "${m.labels[j].text}"`,
                ).toBe(false);
              }
            }
          }

          // On phones, all three ferries must be clearly visible inside the free area.
          if (row.subjectAllSizes && pos >= 6.85 && pos <= 6.94) {
            const boatsToCheck = checkFullCrossing
              ? m.crossingBoats.flatMap((list, k) =>
                  list.map((entry) => ({
                    name: `ferry ${k} v=${entry.v}`,
                    rect: entry.rect,
                  })),
                )
              : m.liveBoats.map((rect, k) => ({ name: `ferry ${k}`, rect }));
            for (const b of boatsToCheck) {
              expect(b.rect, `${where}: ${b.name} visible`).not.toBeNull();
              if (!b.rect) continue;
              expect(
                b.rect.l,
                `${where}: ${b.name} left edge in viewport`,
              ).toBeGreaterThanOrEqual(0);
              expect(
                b.rect.r,
                `${where}: ${b.name} right edge in viewport`,
              ).toBeLessThanOrEqual(w);
              expect(
                b.rect.t,
                `${where}: ${b.name} top edge in viewport`,
              ).toBeGreaterThanOrEqual(0);
              expect(
                b.rect.b,
                `${where}: ${b.name} bottom edge in viewport`,
              ).toBeLessThanOrEqual(h);
              for (const u of m.ui) {
                expect(
                  overlaps(b.rect, u.rect, 1),
                  `${where}: ${b.name} (${Math.round(b.rect.l)},${Math.round(b.rect.t)}-${Math.round(b.rect.r)},${Math.round(b.rect.b)}) overlaps ${u.name} (${Math.round(u.rect.l)},${Math.round(u.rect.t)}-${Math.round(u.rect.r)},${Math.round(u.rect.b)})`,
                ).toBe(false);
              }
            }
          }
        }
      }

      tracker.assertClean();
      await ctx.close();
    });
  }

  test("handover button tap sends ferry and CPU fallback matches WebGL camera", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "runs on phone");
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 783 },
      reducedMotion: "reduce",
      hasTouch: true,
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    await goToPos(page, 6.83);
    // Tap button 0 via touch and verify it sends ferry 0.
    await page.locator('#hv button[data-h="0"]').tap();
    await expect(page.locator('#hv button[data-h="0"] span')).toHaveText(
      "Yours",
    );

    const glCam = await page.evaluate(() => {
      const { G, Z } = (
        window as unknown as {
          HZ: {
            G: { e: number[]; cx: number; cy: number; f: number };
            Z: number;
          };
        }
      ).HZ;
      return { e: [...G.e], cx: G.cx * Z, cy: G.cy * Z, f: G.f * Z };
    });

    // Smooth camera continuity from bridge into handover and out to stairs.
    const samples = await page.evaluate(() => {
      const w = window as unknown as {
        HZ: {
          s: Record<string, unknown>;
          WD: { draw: (s: Record<string, unknown>) => void };
          G: { cx: number; cy: number; f: number; e: number[] };
          Z: number;
        };
      };
      const out: { p: number; cx: number; cy: number; z: number }[] = [];
      const saved = w.HZ.s.pos;
      for (let p = 6.75; p <= 7.08; p += 0.01) {
        w.HZ.WD.draw({ ...w.HZ.s, pos: p, dry: 1 });
        out.push({
          p,
          cx: w.HZ.G.cx * w.HZ.Z,
          cy: w.HZ.G.cy * w.HZ.Z,
          z: w.HZ.G.e[2],
        });
      }
      w.HZ.WD.draw({ ...w.HZ.s, pos: saved });
      return out;
    });
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1];
      const b = samples[i];
      expect(
        Math.abs(b.cy - a.cy),
        `smooth cy step from ${a.p.toFixed(2)} to ${b.p.toFixed(2)}`,
      ).toBeLessThan(30);
      expect(
        Math.abs(b.cx - a.cx),
        `smooth cx step from ${a.p.toFixed(2)} to ${b.p.toFixed(2)}`,
      ).toBeLessThan(30);
    }

    // Compare CPU fallback camera at the same viewport and story position.
    await page.goto("/#plain");
    await waitForReady(page, tracker);
    await goToPos(page, 6.83);
    const cpuCam = await page.evaluate(() => {
      const { G, Z } = (
        window as unknown as {
          HZ: {
            G: { e: number[]; cx: number; cy: number; f: number };
            Z: number;
          };
        }
      ).HZ;
      return { e: [...G.e], cx: G.cx * Z, cy: G.cy * Z, f: G.f * Z };
    });
    expect(cpuCam.cx).toBeCloseTo(glCam.cx, 0);
    expect(cpuCam.cy).toBeCloseTo(glCam.cy, 0);
    expect(cpuCam.f).toBeCloseTo(glCam.f, 0);
    for (let i = 0; i < 4; i++) {
      expect(cpuCam.e[i]).toBeCloseTo(glCam.e[i], 2);
    }

    tracker.assertClean();
    await ctx.close();
  });

  test("about job dates stay on one line and 667x375 path labels stay apart (#80)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "runs on phone");

    const ctx = await browser.newContext({
      viewport: { width: 320, height: 568 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await page.evaluate(() => document.fonts?.ready);

    // Job dates never break between month and year or wrap awkwardly at phone sizes.
    for (const [w, h] of [
      [320, 568],
      [375, 667],
      [390, 844],
      [412, 783],
      [430, 932],
      [568, 320],
      [667, 375],
    ] as const) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForFunction(
        ([tw, th]) =>
          document.documentElement.clientWidth === tw &&
          window.innerHeight === th,
        [w, h],
      );
      await page.waitForTimeout(180);
      await goToPos(page, 7.9);
      const wrapped = await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll(".job li time")) {
          const lines: { y: number; text: string }[] = [];
          const range = document.createRange();
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          let node = walker.nextNode();
          while (node) {
            const text = node.textContent || "";
            for (let i = 0; i < text.length; i++) {
              range.setStart(node, i);
              range.setEnd(node, i + 1);
              const r = range.getBoundingClientRect();
              if (!r.width && !r.height) continue;
              const y = Math.round(r.top);
              let line = lines.find((l) => Math.abs(l.y - y) < 4);
              if (!line) {
                line = { y, text: "" };
                lines.push(line);
              }
              line.text += text[i];
            }
            node = walker.nextNode();
          }
          if (lines.length > 1) {
            out.push(lines.map((l) => l.text.trim()).join(" / "));
          }
        }
        return out;
      });
      expect(wrapped, `${w}x${h}: job date wrapped`).toEqual([]);

      // At 568x320, Orpheus's last role and date must fit fully inside the viewport.
      if (w === 568 && h === 320) {
        const bottom = await page.evaluate(() => {
          const last = document.querySelectorAll(
            "#about .job:last-of-type li:last-child, #about .job:last-of-type li:last-child time",
          );
          return Math.max(
            0,
            ...[...last].map((el) => el.getBoundingClientRect().bottom),
          );
        });
        expect(
          bottom,
          "568x320 @ 7.9: last role and date fit",
        ).toBeLessThanOrEqual(h);
      }

      // At 667x375, path labels (sysadmin, DevOps, etc.) must not collide with each other or #who.
      if (w === 667 && h === 375) {
        for (const pos of [7.2, 7.3]) {
          await goToPos(page, pos);
          const hits = await page.evaluate(() => {
            const shown = (el: Element) => {
              let n: Element | null = el;
              while (n) {
                const st = getComputedStyle(n);
                if (
                  st.display === "none" ||
                  st.visibility === "hidden" ||
                  +st.opacity < 0.05
                )
                  return false;
                n = n.parentElement;
              }
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0;
            };
            const items = [
              ...[...document.querySelectorAll('#about [data-t^="s"]')].map(
                (el) => ({
                  k: (el as HTMLElement).dataset.t ?? "",
                  el,
                }),
              ),
              ...[
                ...document.querySelectorAll(
                  "#about #who, header .brand, header #dial, header .go",
                ),
              ].map((el) => ({
                k: el.id || el.className,
                el,
              })),
            ]
              .filter((x) => shown(x.el))
              .map((x) => ({ k: x.k, r: x.el.getBoundingClientRect() }));
            const out: string[] = [];
            for (let i = 0; i < items.length; i++) {
              for (let j = i + 1; j < items.length; j++) {
                const a = items[i];
                const b = items[j];
                if (!/^[syj]/.test(a.k) && !/^[syj]/.test(b.k)) continue;
                const ox =
                  Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
                const oy =
                  Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
                if (ox > 1 && oy > 1) {
                  out.push(
                    `${a.k} x ${b.k} (${Math.round(ox)}x${Math.round(oy)})`,
                  );
                }
              }
            }
            return out;
          });
          expect(hits, `667x375 pos=${pos}: path label overlaps`).toEqual([]);
        }
      }
    }

    tracker.assertClean();
    await ctx.close();
  });

  for (const [w, h, maxBlinks] of [
    [375, 667, 16],
    [393, 852, 10],
    [412, 783, 10],
    [667, 375, 6],
  ] as const) {
    test(`about labels never collide during real touch swipes at ${w}x${h} (#80)`, async ({
      browser,
    }, testInfo) => {
      test.skip(testInfo.project.name !== "phone", "runs on phone");

      // Real touch swipes: no label overlaps another label, job text, or header on any frame.
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        isMobile: true,
        hasTouch: true,
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);

      await page.evaluate(() => {
        const win = window as unknown as {
          HZ: { s: { pos: number } };
          __cols: string[];
          __blinks: string[];
          __prevOp: Record<string, number>;
          __rec: boolean;
        };
        win.__cols = [];
        win.__blinks = [];
        win.__prevOp = {};
        win.__rec = true;
        const shown = (el: Element) => {
          let n: Element | null = el;
          while (n) {
            const st = getComputedStyle(n);
            if (
              st.display === "none" ||
              st.visibility === "hidden" ||
              +st.opacity < 0.05
            )
              return false;
            n = n.parentElement;
          }
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const tick = () => {
          const pos = win.HZ.s.pos;
          if (pos >= 7.05 && pos <= 8.0) {
            for (const el of document.querySelectorAll("#about .tg")) {
              const k = (el as HTMLElement).dataset.t ?? "";
              const st = getComputedStyle(el);
              const op = st.visibility === "hidden" ? 0 : +st.opacity;
              const prev = win.__prevOp[k];
              if (
                prev !== undefined &&
                pos > 7.32 &&
                pos < 7.92 &&
                (k[0] !== "s" || pos < 7.28) &&
                prev > 0.3 &&
                op < 0.05
              ) {
                win.__blinks.push(`${k}@${pos.toFixed(3)}`);
              }
              win.__prevOp[k] = op;
            }
            const labels = [...document.querySelectorAll("#about .tg")]
              .filter(shown)
              .map((el) => ({
                k: `${(el as HTMLElement).dataset.t}:${el.textContent?.trim()}`,
                r: el.getBoundingClientRect(),
              }));
            const obs = [
              ...document.querySelectorAll(
                "header .brand, header #dial, header .go, #about .job, #about #who",
              ),
            ]
              .filter(shown)
              .map((el) => ({
                k: el.id || el.className,
                r: el.getBoundingClientRect(),
              }));
            for (let i = 0; i < labels.length; i++) {
              for (let j = i + 1; j < labels.length; j++) {
                const a = labels[i];
                const b = labels[j];
                const ox =
                  Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
                const oy =
                  Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
                if (ox > 1 && oy > 1) {
                  win.__cols.push(
                    `@${win.HZ.s.pos.toFixed(3)} ${a.k} x ${b.k} (${Math.round(ox)}x${Math.round(oy)})`,
                  );
                }
              }
              for (const o of obs) {
                const a = labels[i];
                const ox =
                  Math.min(a.r.right, o.r.right) - Math.max(a.r.left, o.r.left);
                const oy =
                  Math.min(a.r.bottom, o.r.bottom) - Math.max(a.r.top, o.r.top);
                if (ox > 1 && oy > 1) {
                  win.__cols.push(
                    `@${win.HZ.s.pos.toFixed(3)} ${a.k} x ${o.k} (${Math.round(ox)}x${Math.round(oy)})`,
                  );
                }
              }
            }
          }
          if (win.__rec) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      const bounds = await page.evaluate(() => {
        const hz = (window as unknown as { HZ: { y: (p: number) => number } })
          .HZ;
        return { y0: hz.y(7.05), y1: hz.y(7.99) };
      });
      await page.evaluate(
        (y) => scrollTo({ top: y, behavior: "instant" }),
        bounds.y0,
      );
      await page.waitForTimeout(150);
      const cdp = await ctx.newCDPSession(page);
      for (let sw = 0; sw < 25; sw++) {
        const sy = await page.evaluate(() => scrollY);
        if (sy >= bounds.y1) break;
        const x = w / 2;
        const ys = h * 0.7;
        const d = h * 0.35;
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x, y: ys }],
        });
        for (let i = 1; i <= 8; i++) {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x, y: ys - (d * i) / 8 }],
          });
          await page.waitForTimeout(16);
        }
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
        await page.waitForTimeout(450);
      }

      const res = await page.evaluate(() => {
        const win = window as unknown as {
          __rec: boolean;
          __cols: string[];
          __blinks: string[];
        };
        win.__rec = false;
        return { cols: win.__cols, blinks: win.__blinks };
      });
      expect(res.cols, `${w}x${h}: swipe label collisions`).toEqual([]);
      expect(
        res.blinks.length,
        `${w}x${h}: sudden opacity drops (${res.blinks.join(", ")})`,
      ).toBeLessThanOrEqual(maxBlinks);
      tracker.assertClean();
      await ctx.close();
    });
  }
});
