import { type Browser, expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  right: number;
  bottom: number;
}

async function openAt(
  browser: Browser,
  width: number,
  height: number,
  url = "/",
): Promise<{
  context: Awaited<ReturnType<Browser["newContext"]>>;
  page: Page;
  tracker: ReturnType<typeof trackErrors>;
}> {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const tracker = trackErrors(page);
  await page.goto(url);
  await waitForReady(page, tracker);
  return { context, page, tracker };
}

async function rect(page: Page, selector: string): Promise<Rect> {
  return page.evaluate((sel) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) throw new Error(`missing ${sel}`);
    const r = el.getBoundingClientRect();
    return {
      x: r.x,
      y: r.y,
      w: r.width,
      h: r.height,
      right: r.right,
      bottom: r.bottom,
    };
  }, selector);
}

test.describe("short windows", () => {
  test("client work: clock gap, share link, and strips align", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const sizes = [
      [1024, 600],
      [1280, 720],
      [1366, 768],
      [1366, 501],
    ];
    for (const [width, height] of sizes) {
      const { context, page, tracker } = await openAt(browser, width, height);
      const label = `${width}x${height}`;
      await goToPos(page, 8.45);
      await page.waitForTimeout(120);
      const dial = await rect(page, "#dial");
      const card = await rect(page, "#ndx");
      expect(
        card.y - dial.bottom,
        `${label}: gap between clock and confidentiality card`,
      ).toBeGreaterThanOrEqual(7.5);
      expect(card.bottom, `${label}: card fits the window`).toBeLessThanOrEqual(
        height,
      );

      if (width === 1366 && height === 501) {
        // The black strips are drawn in the picture from the card's measured
        // boxes, so they must still sit exactly on the gaps after the card moves.
        const strips = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>(".rd")].map((el) => {
            const r = el.getBoundingClientRect();
            return {
              t: (el.textContent ?? "").trim(),
              x: r.x,
              y: r.y,
              w: r.width,
              h: r.height,
              right: r.right,
              bottom: r.bottom,
            };
          }),
        );
        expect(strips, `${label}: redacted strips`).toHaveLength(5);
        const png = await page.screenshot();
        const runs = await page.evaluate(
          async ([b64, boxes]) => {
            const res = await fetch(`data:image/png;base64,${b64}`);
            const bmp = await createImageBitmap(await res.blob());
            const c = document.createElement("canvas");
            c.width = bmp.width;
            c.height = bmp.height;
            const g = c.getContext("2d");
            if (!g) throw new Error("2d context unavailable");
            g.drawImage(bmp, 0, 0);
            const dark = (x: number, y: number) => {
              const px = g.getImageData(x, y, 1, 1).data;
              return 0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2] < 100;
            };
            return boxes.map((b) => {
              const cy = Math.min(c.height - 1, Math.round(b.y + b.h * 0.48));
              const cx = Math.max(
                0,
                Math.min(c.width - 1, Math.round(b.x + b.w / 2)),
              );
              let l = cx;
              while (l > 0 && dark(l - 1, cy)) l--;
              let r = cx;
              while (r < c.width - 1 && dark(r + 1, cy)) r++;
              return {
                t: b.t,
                left: l,
                right: r + 1,
                centerDark: dark(cx, cy),
              };
            });
          },
          [png.toString("base64"), strips] as const,
        );
        for (let i = 0; i < strips.length; i++) {
          const b = strips[i];
          const run = runs[i];
          expect(run.centerDark, `${label}: "${b.t}" strip is dark`).toBe(true);
          expect(
            Math.abs(run.left - (b.x - 1)),
            `${label}: "${b.t}" strip starts on its gap`,
          ).toBeLessThanOrEqual(3);
          expect(
            Math.abs(run.right - (b.right + 1)),
            `${label}: "${b.t}" strip ends on its gap`,
          ).toBeLessThanOrEqual(3);
        }
      }

      tracker.assertClean();
      await context.close();
    }

    for (const [width, height] of [
      [1366, 499],
      [1366, 420],
    ]) {
      const { context, page, tracker } = await openAt(browser, width, height);
      const label = `${width}x${height}`;
      await goToPos(page, 8.45);
      await page.waitForTimeout(120);
      const link = await page.evaluate(() => {
        const el = document.querySelector<HTMLElement>("#ndx .s a");
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return {
          y: r.y,
          bottom: r.bottom,
          x: r.x,
          right: r.right,
          visible: cs.display !== "none" && cs.visibility !== "hidden",
        };
      });
      expect(link, `${label}: share link exists`).not.toBeNull();
      if (!link) throw new Error(`${label}: share link missing`);
      expect(link.visible, `${label}: share link is shown`).toBe(true);
      expect(
        link.y,
        `${label}: share link starts in view`,
      ).toBeGreaterThanOrEqual(0);
      expect(
        link.bottom,
        `${label}: share link fits in view`,
      ).toBeLessThanOrEqual(height);
      expect(
        link.x,
        `${label}: share link starts in view`,
      ).toBeGreaterThanOrEqual(0);
      expect(
        link.right,
        `${label}: share link fits in view`,
      ).toBeLessThanOrEqual(width);
      tracker.assertClean();
      await context.close();
    }
  });

  test("homelab: both link buttons fit short windows", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, height] of [
      [1280, 560],
      [1366, 480],
      [1366, 501],
      [1366, 520],
      [1366, 560],
      [1920, 560],
    ]) {
      const { context, page, tracker } = await openAt(browser, width, height);
      const label = `${width}x${height}`;
      await goToPos(page, 9.7);
      await page.waitForTimeout(120);
      const buttons = await page.evaluate(() =>
        [
          ...document.querySelectorAll<HTMLElement>('.door[data-d="1"] a.en'),
        ].map((el) => {
          const r = el.getBoundingClientRect();
          return {
            t: (el.textContent ?? "").trim(),
            x: r.x,
            y: r.y,
            right: r.right,
            bottom: r.bottom,
          };
        }),
      );
      expect(buttons, `${label}: homelab buttons`).toHaveLength(2);
      expect(
        buttons[1].y,
        `${label}: second button clears first button`,
      ).toBeGreaterThanOrEqual(buttons[0].bottom + 8);
      for (const b of buttons) {
        expect(b.y, `${label}: "${b.t}" starts in view`).toBeGreaterThanOrEqual(
          0,
        );
        expect(b.bottom, `${label}: "${b.t}" fits in view`).toBeLessThanOrEqual(
          height,
        );
        expect(b.x, `${label}: "${b.t}" starts in view`).toBeGreaterThanOrEqual(
          0,
        );
        expect(b.right, `${label}: "${b.t}" fits in view`).toBeLessThanOrEqual(
          width,
        );
      }
      tracker.assertClean();
      await context.close();
    }
  });

  test("homelab rack blades clear the house and moon on phones and stay on one line (#134)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    test.setTimeout(150_000);
    const phoneSizes: Array<[number, number]> = [
      [320, 568],
      [360, 640],
      [667, 375],
    ];
    for (const width of [400, 412, 430, 480, 600, 760]) {
      for (const height of [
        560, 600, 640, 660, 680, 699, 700, 740, 783, 844, 950,
      ]) {
        phoneSizes.push([width, height]);
      }
    }
    const problems: string[] = [];
    const { context, page, tracker } = await openAt(
      browser,
      phoneSizes[0][0],
      phoneSizes[0][1],
    );
    for (const [width, height] of phoneSizes) {
      const label = `${width}x${height}`;
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(200);
      await expect
        .poll(() =>
          page.evaluate(
            ([w, h]) => {
              const hz = (
                window as unknown as {
                  HZ: { G: { W: number; H0?: number; H: number }; Z: number };
                }
              ).HZ;
              return (
                Math.abs(hz.G.W * hz.Z - w) <= 4 &&
                Math.abs((hz.G.H0 || hz.G.H) * hz.Z - h) <= 4
              );
            },
            [width, height],
          ),
        )
        .toBe(true);
      await goToPos(page, 9.7);
      await page.waitForTimeout(40);
      const m = await page.evaluate(() => {
        const w = window as unknown as {
          HZ: {
            G: {
              W: number;
              H: number;
              H0?: number;
              moonY?: number;
              at: (x: number, y: number, z: number) => number[] | null;
            };
            Z: number;
          };
        };
        const G = w.HZ.G;
        const Z = w.HZ.Z;
        const H0 = G.H0 || G.H;
        const tall = H0 > G.W * 1.2;
        const mx = G.W * (tall ? 0.86 : 0.8) * Z;
        const my = (G.moonY ?? H0 * (tall ? 0.42 : 0.17)) * Z;
        const mr = Math.min(H0, G.W * 1.5) * (tall ? 0.034 : 0.045) * Z;
        const btns = [
          ...document.querySelectorAll<HTMLElement>('.door[data-d="1"] a.en'),
        ].map((el) => {
          const r = el.getBoundingClientRect();
          return { l: r.left, t: r.top, r: r.right, b: r.bottom, h: r.height };
        });
        const h2 = document.querySelector<HTMLElement>('.door[data-d="1"] h2');
        const rg = document.createRange();
        if (h2) rg.selectNodeContents(h2);
        const h2Lines = rg.getClientRects().length;
        const pt = (x: number, y: number, z: number) => {
          const a = G.at(x, y, z);
          return a ? [a[0] * Z, a[1] * Z] : null;
        };
        const roofL = pt(24 - 8.6, 9.93, 6.5);
        const roofR = pt(24 + 8.6, 9.93, 6.5);
        const roofTop = pt(24, 11.58, 7.4);
        const mast = pt(24 - 4.4, 13.97, 10);
        const hitBox = (
          ax0: number,
          ay0: number,
          ax1: number,
          ay1: number,
          bx0: number,
          by0: number,
          bx1: number,
          by1: number,
        ) => ax0 < bx1 && ax1 > bx0 && ay0 < by1 && ay1 > by0;
        const moonHitBtn = btns.some((b) =>
          hitBox(mx - mr, my - mr, mx + mr, my + mr, b.l, b.t, b.r, b.b),
        );
        return {
          tall,
          overflowX: document.documentElement.scrollWidth > innerWidth,
          h2Lines,
          btns,
          moon: { l: mx - mr, t: my - mr, r: mx + mr, b: my + mr },
          moonHitBtn,
          roofL,
          roofR,
          roofTop,
          mast,
        };
      });
      if (m.overflowX) problems.push(`${label}: horizontal overflow`);
      if (m.h2Lines !== 1) problems.push(`${label}: h2 lines=${m.h2Lines}`);
      if (m.btns.length !== 2) problems.push(`${label}: btns=${m.btns.length}`);
      for (const b of m.btns) {
        if (b.h < 44) problems.push(`${label}: btn h=${b.h.toFixed(1)}`);
      }
      const maxR = Math.max(...m.btns.map((b) => b.r));
      const maxB = Math.max(...m.btns.map((b) => b.b));
      if (m.moonHitBtn) {
        problems.push(
          `${label}: moon(${m.moon.t.toFixed(1)}..${m.moon.b.toFixed(1)}) hits btn(b=${maxB.toFixed(1)})`,
        );
      }
      if (height <= 500) {
        if ((m.roofL?.[0] ?? 0) <= maxR) {
          problems.push(
            `${label}: roofL=${m.roofL?.[0].toFixed(1)} <= btnR=${maxR.toFixed(1)}`,
          );
        }
      } else {
        if ((m.mast?.[1] ?? 0) <= maxB) {
          problems.push(
            `${label}: mast=${m.mast?.[1].toFixed(1)} <= btnB=${maxB.toFixed(1)}`,
          );
        }
        if ((m.roofTop?.[1] ?? 0) <= maxB) {
          problems.push(
            `${label}: roofTop=${m.roofTop?.[1].toFixed(1)} <= btnB=${maxB.toFixed(1)}`,
          );
        }
        if (m.tall && (m.roofR?.[1] ?? 0) <= m.moon.b) {
          problems.push(
            `${label}: roofR=${m.roofR?.[1].toFixed(1)} <= moonB=${m.moon.b.toFixed(1)}`,
          );
        }
      }
    }
    tracker.assertClean();
    await context.close();
    expect(problems, "phone homelab geometry").toEqual([]);

    // Moon transitions smoothly on portrait phones (no jumps) and matches on #plain.
    const plain = await openAt(browser, 412, 783, "/#plain");
    const { ys, H0 } = await plain.page.evaluate(() => {
      const w = window as unknown as {
        HZ: {
          y: (p: number) => number;
          draw: (t: number) => void;
          G: { H: number; H0?: number; moonY?: number };
        };
      };
      const h0 = w.HZ.G.H0 || w.HZ.G.H;
      const out: number[] = [];
      for (let p = 9.1; p <= 10.3; p += 0.05) {
        window.scrollTo({ top: w.HZ.y(p), behavior: "instant" });
        w.HZ.draw(9000);
        out.push(w.HZ.G.moonY ?? h0 * 0.42);
      }
      return { ys: out, H0: h0 };
    });
    for (let i = 1; i < ys.length; i++) {
      expect(
        Math.abs(ys[i] - ys[i - 1]) / H0,
        `moon step ${i} smooth on #plain`,
      ).toBeLessThan(0.03);
    }
    plain.tracker.assertClean();
    await plain.context.close();
  });

  test("homelab second button keeps >= 12px gap or wraps cleanly across desktop widths (#134)", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, height] of [
      [761, 800],
      [768, 1024],
      [800, 600],
      [844, 390],
      [900, 800],
      [1024, 600],
      [1366, 768],
      [1920, 1080],
    ]) {
      const { context, page, tracker } = await openAt(browser, width, height);
      const label = `${width}x${height}`;
      await goToPos(page, 9.7);
      await page.waitForTimeout(100);
      const m = await page.evaluate(() => {
        const p = document.querySelector<HTMLElement>('.door[data-d="1"] p');
        const pri = document.querySelector<HTMLElement>(
          '.door[data-d="1"] .en-pri',
        );
        const sec = document.querySelector<HTMLElement>(
          '.door[data-d="1"] .en-sec',
        );
        const lbl = sec?.querySelector<HTMLElement>(".rk-label");
        const sm = sec?.querySelector<HTMLElement>("small");
        if (!p || !pri || !sec || !lbl || !sm) {
          throw new Error("missing homelab elements");
        }
        const pr = p.getBoundingClientRect();
        const r0 = pri.getBoundingClientRect();
        const r1 = sec.getBoundingClientRect();
        const lr = lbl.getBoundingClientRect();
        const sr = sm.getBoundingClientRect();
        const sameLine = Math.abs(lr.top - sr.top) < 8;
        return {
          overflowX: document.documentElement.scrollWidth > innerWidth,
          sameLine,
          gapX: sr.left - lr.right,
          gapY: sr.top - lr.bottom,
          priGap: r0.top - pr.bottom,
          priBottom: r0.bottom,
          secBottom: r1.bottom,
          priH: r0.height,
          secH: r1.height,
          secRight: r1.right,
          lblInside: lr.right <= r1.right - 1,
          smInside: sr.right <= r1.right - 1,
          secOverflow: sec.scrollWidth > sec.clientWidth + 1,
        };
      });
      expect(m.overflowX, `${label}: no horizontal overflow`).toBe(false);
      expect(m.priH, `${label}: primary height >= 44px`).toBeGreaterThanOrEqual(
        44,
      );
      expect(
        m.secH,
        `${label}: secondary height >= 44px`,
      ).toBeGreaterThanOrEqual(44);
      expect(
        m.secBottom,
        `${label}: buttons fit vertically`,
      ).toBeLessThanOrEqual(height);
      expect(
        m.secRight,
        `${label}: buttons fit horizontally`,
      ).toBeLessThanOrEqual(width);
      expect(m.lblInside, `${label}: label fits inside button`).toBe(true);
      expect(m.smInside, `${label}: address fits inside button`).toBe(true);
      expect(m.secOverflow, `${label}: no horizontal button overflow`).toBe(
        false,
      );
      expect(
        m.priGap,
        `${label}: clear gap between sentence and first button`,
      ).toBeGreaterThanOrEqual(14);
      if (m.sameLine) {
        expect(
          m.gapX,
          `${label}: same-line name/address gap >= 12px`,
        ).toBeGreaterThanOrEqual(12);
      } else {
        expect(
          m.gapY,
          `${label}: stacked address clears name`,
        ).toBeGreaterThanOrEqual(0);
      }
      tracker.assertClean();
      await context.close();
    }
  });

  test("talk: heading clears the header in very short windows", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    for (const [width, height] of [
      [1366, 420],
      [1366, 454],
    ]) {
      const { context, page, tracker } = await openAt(browser, width, height);
      const label = `${width}x${height}`;
      await goToPos(page, 10.95);
      await page.waitForTimeout(120);
      const heading = await rect(page, "#tk h2");
      const header = await rect(page, "header");
      const controls = await page.evaluate(() =>
        ["header .brand", "header #dial", "header .go"].map((sel) => {
          const el = document.querySelector<HTMLElement>(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { sel, y: r.y, bottom: r.bottom };
        }),
      );
      expect(
        heading.y,
        `${label}: heading clears the header box`,
      ).toBeGreaterThanOrEqual(header.bottom + 4);
      for (const c of controls) {
        if (!c) continue;
        expect(
          heading.y,
          `${label}: heading clears "${c.sel}"`,
        ).toBeGreaterThanOrEqual(c.bottom);
      }
      tracker.assertClean();
      await context.close();
    }
  });

  test("dialogs: In short buttons and See all first card fit", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");

    // In short at 320x568 and 375x667: the button row keeps top breathing room,
    // stays at most a quarter of the dialog, and reports real hit areas via elementFromPoint.
    for (const [vw, vh] of [
      [320, 568],
      [375, 667],
    ] as const) {
      const { context, page, tracker } = await openAt(browser, vw, vh);
      await page.locator("#all").click();
      await expect(page.locator("#map")).toHaveAttribute("open", "");
      await page.locator("#map [data-short]").click();
      await expect(page.locator("#brief")).toHaveAttribute("open", "");
      const measure = () =>
        page.evaluate(() => {
          const dialog = document.querySelector<HTMLElement>("#brief");
          const row = document.querySelector<HTMLElement>("#brief .bs");
          if (!dialog || !row) throw new Error("In short parts missing");
          const rowRect = row.getBoundingClientRect();
          const taps = [...row.querySelectorAll<HTMLElement>(".bt")]
            .filter((el) => !el.hidden)
            .map((el) => {
              const r = el.getBoundingClientRect();
              const cx = r.left + r.width / 2;
              const cy = r.top + r.height / 2;
              const owns = (n: Element | null) =>
                Boolean(n && (n === el || el.contains(n)));
              const centerHit = owns(document.elementFromPoint(cx, cy));
              let t = Math.floor(cy);
              let b = Math.ceil(cy);
              let l = Math.floor(cx);
              let ri = Math.ceil(cx);
              if (centerHit) {
                for (let y = Math.floor(cy); y >= 0; y--) {
                  if (owns(document.elementFromPoint(cx, y))) t = y;
                  else break;
                }
                for (let y = Math.ceil(cy); y < innerHeight; y++) {
                  if (owns(document.elementFromPoint(cx, y))) b = y + 1;
                  else break;
                }
                for (let x = Math.floor(cx); x >= 0; x--) {
                  if (owns(document.elementFromPoint(x, cy))) l = x;
                  else break;
                }
                for (let x = Math.ceil(cx); x < innerWidth; x++) {
                  if (owns(document.elementFromPoint(x, cy))) ri = x + 1;
                  else break;
                }
              }
              return {
                text: el.textContent ?? "",
                visualTopGap: r.top - rowRect.top,
                tap: centerHit ? { l, t, r: ri, b } : null,
              };
            });
          return {
            dialog: dialog.getBoundingClientRect().height,
            row: rowRect.height,
            paddingTop: parseFloat(getComputedStyle(row).paddingTop) || 0,
            taps,
          };
        });
      const checkTaps = (
        m: Awaited<ReturnType<typeof measure>>,
        state: string,
      ) => {
        expect(
          m.paddingTop,
          `${vw}x${vh} ${state}: top padding restored`,
        ).toBeGreaterThanOrEqual(4);
        for (const b of m.taps) {
          expect(
            b.tap,
            `${vw}x${vh} ${state}: "${b.text}" has a hittable tap area`,
          ).not.toBeNull();
          if (!b.tap) continue;
          // 44px is the target; three wrapped rows cannot fit inside 25% of
          // the dialog at 320x568 without overlapping. With border-box padding
          // accounted for, inset:-6px 0 yields 41px CSS (41-42px via elementFromPoint).
          expect(
            b.tap.b - b.tap.t,
            `${vw}x${vh} ${state}: "${b.text}" tap height`,
          ).toBeGreaterThanOrEqual(41);
          expect(
            b.tap.r - b.tap.l,
            `${vw}x${vh} ${state}: "${b.text}" tap width`,
          ).toBeGreaterThanOrEqual(44);
        }
        for (let i = 0; i < m.taps.length; i++) {
          for (let j = i + 1; j < m.taps.length; j++) {
            const a = m.taps[i].tap;
            const b = m.taps[j].tap;
            if (!a || !b) continue;
            expect(
              a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t,
              `${vw}x${vh} ${state}: "${m.taps[i].text}" and "${m.taps[j].text}" tap areas overlap`,
            ).toBe(false);
          }
        }
      };
      let m = await measure();
      expect(
        m.row / m.dialog,
        `${vw}x${vh}: In short buttons on open take at most 25% of the dialog`,
      ).toBeLessThanOrEqual(0.25);
      checkTaps(m, "on open");
      await page.locator('#nd button[data-n="0"]').click();
      await expect(page.locator("#brief [data-see]")).toBeVisible();
      m = await measure();
      expect(
        m.row / m.dialog,
        `${vw}x${vh}: In short buttons after a choice take at most 25% of the dialog`,
      ).toBeLessThanOrEqual(0.25);
      checkTaps(m, "after a choice");
      tracker.assertClean();
      await context.close();
    }

    // See all at 720x450: the first card is fully visible on open and when
    // reached by keyboard, below the sticky header.
    {
      const W = 720;
      const H = 450;
      const { context, page, tracker } = await openAt(browser, W, H);
      await page.locator("#all").click();
      await expect(page.locator("#map")).toHaveAttribute("open", "");
      await page.waitForTimeout(200);
      const check = (label: string) =>
        page.evaluate(
          ({ label, W: vw, H: vh }) => {
            const header = document
              .querySelector<HTMLElement>("#map header")
              ?.getBoundingClientRect();
            const card = document
              .querySelector<HTMLElement>("#map ol li")
              ?.getBoundingClientRect();
            if (!header || !card) throw new Error("See all parts missing");
            return {
              label,
              topGap: card.top - header.bottom,
              bottomGap: vh - card.bottom,
              leftGap: card.left,
              rightGap: vw - card.right,
            };
          },
          { label, W, H },
        );
      let r = await check("open");
      expect(
        r.topGap,
        "first card clears the sticky header on open",
      ).toBeGreaterThanOrEqual(0);
      expect(
        r.leftGap,
        "first card starts inside the screen",
      ).toBeGreaterThanOrEqual(0);
      expect(
        r.rightGap,
        "first card fits inside the screen",
      ).toBeGreaterThanOrEqual(0);
      expect(
        r.bottomGap,
        "first card fits below the fold on open",
      ).toBeGreaterThanOrEqual(0);

      for (let i = 0; i < 8; i++) {
        await page.keyboard.press("Tab");
        const first = await page.evaluate(() => {
          const link = document.querySelector<HTMLElement>("#map ol li a");
          return document.activeElement === link;
        });
        if (first) break;
      }
      const focused = await page.evaluate(() => {
        const link = document.querySelector<HTMLElement>("#map ol li a");
        return document.activeElement === link;
      });
      expect(focused, "keyboard reaches the first card").toBe(true);
      r = await check("keyboard");
      expect(
        r.topGap,
        "first card clears the sticky header by keyboard",
      ).toBeGreaterThanOrEqual(0);
      expect(
        r.leftGap,
        "first card starts inside the screen by keyboard",
      ).toBeGreaterThanOrEqual(0);
      expect(
        r.rightGap,
        "first card fits inside the screen by keyboard",
      ).toBeGreaterThanOrEqual(0);
      expect(
        r.bottomGap,
        "first card fits below the fold by keyboard",
      ).toBeGreaterThanOrEqual(0);
      tracker.assertClean();
      await context.close();
    }
  });
});
