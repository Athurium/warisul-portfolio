import { expect, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

interface Box {
  l: number;
  t: number;
  r: number;
  b: number;
}

const overlap = (a: Box, b: Box, pad = 0) =>
  a.l < b.r - pad && a.r > b.l + pad && a.t < b.b - pad && a.b > b.t + pad;

test.describe("short landscape phone header clearance (#110)", () => {
  const sizes: Array<[number, number]> = [
    [568, 320],
    [640, 360],
    [667, 375],
    [720, 450],
    [740, 360],
    [844, 390],
    [932, 430],
  ];

  test("confidentiality card and drawing game clear the header", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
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

        // Drawing game: heading, text, buttons, pad and touch button stay
        // clear of each other and of the header.
        await goToPos(page, 5.4);
        const game = await page.evaluate(() => {
          const boxOf = (el: Element): Box => {
            const r = el.getBoundingClientRect();
            return { l: r.left, t: r.top, r: r.right, b: r.bottom };
          };
          const controls = [
            ...document.querySelectorAll<HTMLElement>(
              "header .brand, header #dial, header .go",
            ),
          ]
            .map(boxOf)
            .filter((b) => b.r > b.l && b.b > b.t);
          const headerBottom = Math.max(0, ...controls.map((b) => b.b));
          const items = [
            ...document.querySelectorAll<HTMLElement>(
              "#gm h2, #gm .gmp, #gm output, #gm .bt, #padw",
            ),
          ]
            .filter((el) => {
              const cs = getComputedStyle(el);
              return (
                cs.display !== "none" &&
                cs.visibility !== "hidden" &&
                Number(cs.opacity) > 0.05
              );
            })
            .map((el) => ({
              name: el.id || el.className || el.tagName.toLowerCase(),
              box: boxOf(el),
            }));
          const drw = document.querySelector<HTMLElement>("#drw");
          if (drw) {
            const cs = getComputedStyle(drw);
            if (
              cs.display !== "none" &&
              cs.visibility !== "hidden" &&
              Number(cs.opacity) > 0.05 &&
              drw.getBoundingClientRect().width > 0
            ) {
              items.push({ name: "Tap to draw", box: boxOf(drw) });
            }
          }
          return { headerBottom, items };
        });
        for (const item of game.items) {
          expect(
            item.box.l,
            `${label}: ${item.name} starts inside the screen`,
          ).toBeGreaterThanOrEqual(0);
          expect(
            item.box.r,
            `${label}: ${item.name} ends inside the screen`,
          ).toBeLessThanOrEqual(width);
          expect(
            item.box.b,
            `${label}: ${item.name} fits vertically`,
          ).toBeLessThanOrEqual(height);
        }
        // The first item is #gm h2: its top must sit below the header.
        const h2 = game.items[0];
        expect(h2, `${label}: game heading exists`).toBeDefined();
        expect(
          h2.box.t,
          `${label}: game heading clears the header`,
        ).toBeGreaterThanOrEqual(game.headerBottom + 6);
        for (let i = 0; i < game.items.length; i++) {
          for (let j = i + 1; j < game.items.length; j++) {
            expect(
              overlap(game.items[i].box, game.items[j].box, 0.5),
              `${label}: ${game.items[i].name} overlaps ${game.items[j].name}`,
            ).toBe(false);
          }
        }
        // Confidentiality card: every visible line of text and the share link
        // fit below the header and on screen.
        await goToPos(page, 8.45);
        await page.waitForTimeout(100);
        const nda = await page.evaluate(() => {
          const boxOf = (el: Element): Box => {
            const r = el.getBoundingClientRect();
            return { l: r.left, t: r.top, r: r.right, b: r.bottom };
          };
          const controls = [
            ...document.querySelectorAll<HTMLElement>(
              "header .brand, header #dial, header .go",
            ),
          ]
            .map(boxOf)
            .filter((b) => b.r > b.l && b.b > b.t);
          const card = document.querySelector<HTMLElement>("#ndx");
          if (!card) throw new Error("missing #ndx");
          const cr = boxOf(card);
          const link = card.querySelector<HTMLElement>(".s a");
          const linkBox = link ? boxOf(link) : null;
          const linkVisible = Boolean(
            link &&
              getComputedStyle(link).display !== "none" &&
              link.getBoundingClientRect().width > 0 &&
              link.getBoundingClientRect().height > 0,
          );
          const textBoxes: Box[] = [];
          const walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            if (!n.nodeValue?.trim()) continue;
            const parent = n.parentElement;
            if (!parent || parent.closest(".rd")) continue;
            const range = document.createRange();
            range.selectNodeContents(n);
            for (const r of range.getClientRects()) {
              if (r.width > 1 && r.height > 1) {
                textBoxes.push({
                  l: r.left,
                  t: r.top,
                  r: r.right,
                  b: r.bottom,
                });
              }
            }
          }
          return {
            headerBottom: Math.max(0, ...controls.map((b) => b.b)),
            card: cr,
            linkBox,
            linkVisible,
            textBoxes,
          };
        });
        expect(nda.linkVisible, `${label}: share link is shown`).toBe(true);
        expect(nda.linkBox, `${label}: share link exists`).not.toBeNull();
        expect(
          nda.card.t,
          `${label}: card clears the header`,
        ).toBeGreaterThanOrEqual(nda.headerBottom + 6);
        expect(
          nda.card.l,
          `${label}: card starts on screen`,
        ).toBeGreaterThanOrEqual(0);
        expect(nda.card.r, `${label}: card ends on screen`).toBeLessThanOrEqual(
          width,
        );
        expect(
          nda.card.b,
          `${label}: card bottom fits on screen`,
        ).toBeLessThanOrEqual(height);
        for (const t of nda.textBoxes) {
          expect(
            t.t,
            `${label}: card text clears header`,
          ).toBeGreaterThanOrEqual(nda.headerBottom);
          expect(t.b, `${label}: card text fits on screen`).toBeLessThanOrEqual(
            height,
          );
          expect(
            t.l,
            `${label}: card text starts on screen`,
          ).toBeGreaterThanOrEqual(0);
          expect(t.r, `${label}: card text ends on screen`).toBeLessThanOrEqual(
            width,
          );
        }
        if (nda.linkBox) {
          expect(
            nda.linkBox.b,
            `${label}: share link fits on screen`,
          ).toBeLessThanOrEqual(height);
          expect(
            nda.linkBox.r,
            `${label}: share link ends on screen`,
          ).toBeLessThanOrEqual(width);
        }

        if (width === 667 && height === 375) {
          // The strips are drawn from the measured card boxes, so they must
          // still sit exactly on their gaps after the card moved.
          const strips = await page.evaluate(() =>
            [...document.querySelectorAll<HTMLElement>(".rd")]
              .filter((el) => {
                const r = el.getBoundingClientRect();
                return r.width > 1 && r.height > 1;
              })
              .map((el) => {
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
          expect(
            strips.length,
            `${label}: visible redacted strips`,
          ).toBeGreaterThanOrEqual(3);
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
            expect(run.centerDark, `${label}: "${b.t}" strip is dark`).toBe(
              true,
            );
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
      } finally {
        await ctx.close();
      }
    }
  });

  test("portrait phones and desktop keep the previous card and game tops", async ({
    browser,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "uses explicit viewports");
    const cases: Array<[number, number, number, number, number]> = [
      // width, height, card top, game heading top, tolerance
      [320, 568, 51.1, 59.6, 0.6],
      [390, 844, 76, 84.4, 0.6],
      [1280, 800, 80, 120, 0.6],
    ];
    for (const [width, height, cardTop, gameTop, tol] of cases) {
      const ctx = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      try {
        await page.goto("/");
        await waitForReady(page, tracker);
        await goToPos(page, 5.4);
        const gmTop = await page.evaluate(() => {
          const el = document.querySelector("#gm h2");
          if (!el) throw new Error("missing #gm h2");
          return el.getBoundingClientRect().top;
        });
        await goToPos(page, 8.45);
        await page.waitForTimeout(80);
        const ndTop = await page.evaluate(() => {
          const el = document.querySelector("#ndx");
          if (!el) throw new Error("missing #ndx");
          return el.getBoundingClientRect().top;
        });
        expect(
          Math.abs(gmTop - gameTop),
          `${width}x${height}: game heading top unchanged`,
        ).toBeLessThanOrEqual(tol);
        expect(
          Math.abs(ndTop - cardTop),
          `${width}x${height}: card top unchanged`,
        ).toBeLessThanOrEqual(tol);
        tracker.assertClean();
      } finally {
        await ctx.close();
      }
    }
  });
});
