import { expect, test } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  goToPos,
  trackErrors,
  waitForReady,
} from "./helpers";

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

function overlaps(a: Box, b: Box): boolean {
  return (
    a.left < b.right - 0.5 &&
    a.right > b.left + 0.5 &&
    a.top < b.bottom - 0.5 &&
    a.bottom > b.top + 0.5
  );
}

test.describe("footer rack dock, #note email link, and /changelog (#177)", () => {
  test("footer renders four ordered rack blades, matches heading left edge, and keeps GitHub/LinkedIn/Blog in About and In short", async ({
    browser,
  }, testInfo) => {
    const isPhone = testInfo.project.name === "phone";
    const year = Math.max(2026, new Date().getFullYear());
    const sizes: ReadonlyArray<readonly [number, number, string]> = isPhone
      ? [
          [412, 783, "phone-2x2"],
          [320, 568, "small-phone"],
          [844, 390, "sideways-strip"],
        ]
      : [
          [2560, 1371, "desktop-wide"],
          [1366, 768, "laptop"],
        ];

    for (const [width, height, kind] of sizes) {
      const label = `${width}x${height}`;
      const ctx = await browser.newContext({
        viewport: { width, height },
        hasTouch: isPhone,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      const tracker = trackErrors(page);
      await page.goto("/");
      await waitForReady(page, tracker);
      await page.evaluate(() => document.fonts?.ready);
      await goToPos(page, 10.9);

      const info = await page.evaluate(() => {
        const footer = document.querySelector("#tk footer");
        const h2 = document.querySelector("#tk h2");
        if (!footer || !h2) throw new Error("missing #tk footer or h2");
        const toBox = (el: Element): Box => {
          const r = el.getBoundingClientRect();
          return {
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          };
        };
        const fcp = footer.querySelector(".fcp");
        const links = [...footer.querySelectorAll("a")];
        const items = [fcp, ...links].map((el) => {
          if (!el) return null;
          const inner = el.querySelector(".rkd-in");
          return {
            tag: el.tagName,
            text: (el.textContent ?? "").trim(),
            href: el.getAttribute("href"),
            target: el.getAttribute("target"),
            rel: el.getAttribute("rel"),
            hasArrow: Boolean(el.querySelector("svg.rkd-ar")),
            box: toBox(el),
            innerOverflow: inner ? inner.scrollWidth - inner.clientWidth : 0,
          };
        });
        const controls = ["#tk h2", "#msg", "#note", "#send", "#pic", "#again"]
          .map((sel) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            const cs = getComputedStyle(el);
            if (cs.display === "none" || cs.visibility === "hidden")
              return null;
            const b = toBox(el);
            return b.width > 0 && b.height > 0 ? { sel, box: b } : null;
          })
          .filter((x): x is { sel: string; box: Box } => x !== null);
        const h2Range = document.createRange();
        h2Range.selectNodeContents(h2);
        const h2Box = toBox(h2);
        const noteText = (
          document.querySelector("#note")?.textContent ?? ""
        ).trim();
        const noteMail = document
          .querySelector("#note a")
          ?.getAttribute("href");
        const aboutLinks = [...document.querySelectorAll("#who a")].map((a) => [
          a.textContent?.trim(),
          a.getAttribute("href"),
        ]);
        const briefLinks = [...document.querySelectorAll("#brief .ft a")].map(
          (a) => [a.textContent?.trim(), a.getAttribute("href")],
        );
        return {
          footerBox: toBox(footer),
          h2Box,
          items,
          controls,
          noteText,
          noteMail,
          aboutLinks,
          briefLinks,
          viewportH: window.innerHeight,
        };
      });

      // Exact four blades in order.
      expect(info.items.length, `${label}: 4 footer blades`).toBe(4);
      const [copy, workbench, whatsNew, status] = info.items;
      expect(copy?.tag).toBe("SPAN");
      expect(copy?.text).toBe(`© ${year} SM Warisul A. Rafin`);
      expect(workbench?.tag).toBe("A");
      expect(workbench?.text).toBe("Workbench");
      expect(workbench?.href).toBe("https://workbench.warisul.com");
      expect(workbench?.target).toBe("_blank");
      expect(workbench?.rel).toBe("noopener");
      expect(workbench?.hasArrow).toBe(true);
      expect(whatsNew?.tag).toBe("A");
      expect(whatsNew?.text).toBe("What's new");
      expect(whatsNew?.href).toBe("/changelog");
      expect(whatsNew?.target).toBeNull();
      expect(whatsNew?.hasArrow).toBe(false);
      expect(status?.tag).toBe("A");
      expect(status?.text).toBe("Service status");
      expect(status?.href).toBe("https://status.athurium.com");
      expect(status?.target).toBe("_blank");
      expect(status?.rel).toBe("noopener");
      expect(status?.hasArrow).toBe(true);

      // Every blade is 44px high, stays inside viewport, and doesn't clip text.
      for (const item of info.items) {
        expect(item?.box.height, `${label}: ${item?.text} height`).toBeCloseTo(
          44,
          0,
        );
        expect(
          item?.box.bottom ?? 9999,
          `${label}: ${item?.text} inside viewport`,
        ).toBeLessThanOrEqual(info.viewportH + 0.5);
        expect(
          item?.innerOverflow ?? 99,
          `${label}: ${item?.text} no text overflow`,
        ).toBeLessThanOrEqual(1);
      }

      // Left edge lines up with "Hey Warisul," heading within 1 px.
      expect(
        Math.abs(info.footerBox.left - info.h2Box.left),
        `${label}: footer left (${info.footerBox.left}) matches h2 left (${info.h2Box.left})`,
      ).toBeLessThanOrEqual(1);

      // Layout geometry matches viewport class.
      if (kind === "phone-2x2") {
        expect(
          Math.abs((copy?.box.top ?? 0) - (workbench?.box.top ?? 9)),
        ).toBeLessThanOrEqual(1);
        expect(
          Math.abs((whatsNew?.box.top ?? 0) - (status?.box.top ?? 9)),
        ).toBeLessThanOrEqual(1);
        expect(whatsNew?.box.top ?? 0).toBeGreaterThan(
          (copy?.box.top ?? 0) + 40,
        );
      } else if (kind === "small-phone") {
        expect(workbench?.box.top ?? 0).toBeGreaterThan(
          (copy?.box.top ?? 0) + 40,
        );
        expect(
          Math.abs((workbench?.box.top ?? 0) - (whatsNew?.box.top ?? 9)),
        ).toBeLessThanOrEqual(1);
        expect(
          Math.abs((whatsNew?.box.top ?? 0) - (status?.box.top ?? 9)),
        ).toBeLessThanOrEqual(1);
      } else {
        const tops = info.items.map((it) => it?.box.top ?? 0);
        expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1);
      }

      // No horizontal overflow.
      await assertNoHorizontalOverflow(page);

      // #note exact copy & mailto link before sending.
      expect(info.noteText, `${label}: #note before send`).toBe(
        "Every word lets more of the lights go. Or write to hello@warisul.com.",
      );
      expect(info.noteMail, `${label}: #note mailto`).toBe(
        "mailto:hello@warisul.com",
      );

      // GitHub, LinkedIn and Blog left the footer, stay in About and In short.
      for (const removed of ["GitHub", "LinkedIn", "Blog"]) {
        expect(
          info.items.some((it) => it?.text === removed),
          `${label}: ${removed} not in footer`,
        ).toBe(false);
        expect(
          info.aboutLinks.some(([t]) => t === removed),
          `${label}: ${removed} still in About`,
        ).toBe(true);
        expect(
          info.briefLinks.some(([t]) => t === removed),
          `${label}: ${removed} still in In short`,
        ).toBe(true);
      }

      // No overlap before sending.
      for (const ctrl of info.controls) {
        expect(
          overlaps(info.footerBox, ctrl.box),
          `${label} before send: footer overlaps ${ctrl.sel}`,
        ).toBe(false);
      }
      for (let a = 0; a < info.items.length; a++) {
        for (let b = a + 1; b < info.items.length; b++) {
          const ba = info.items[a]?.box;
          const bb = info.items[b]?.box;
          if (!ba || !bb) continue;
          expect(
            overlaps(ba, bb),
            `${label}: blade ${a} overlaps blade ${b}`,
          ).toBe(false);
        }
      }

      // Send message and verify #note update + zero overlap after sending.
      await page.locator("#send").click();
      await expect(page.locator("#keep")).toHaveClass(/on/);
      await expect(page.locator("#note a")).toHaveAttribute(
        "href",
        /^mailto:hello@warisul\.com\?body=/,
      );
      await expect(page.locator("#note")).toContainText(
        "Send it to hello@warisul.com.",
      );

      const after = await page.evaluate(() => {
        const footer = document.querySelector("#tk footer");
        if (!footer) throw new Error("missing #tk footer");
        const toBox = (el: Element): Box => {
          const r = el.getBoundingClientRect();
          return {
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          };
        };
        const controls = ["#tk h2", "#msg", "#note", "#send", "#pic", "#again"]
          .map((sel) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            const cs = getComputedStyle(el);
            if (cs.display === "none" || cs.visibility === "hidden")
              return null;
            const b = toBox(el);
            return b.width > 0 && b.height > 0 ? { sel, box: b } : null;
          })
          .filter((x): x is { sel: string; box: Box } => x !== null);
        return {
          footerBox: toBox(footer),
          controls,
          viewportH: window.innerHeight,
        };
      });

      expect(after.footerBox.bottom).toBeLessThanOrEqual(after.viewportH + 0.5);
      for (const ctrl of after.controls) {
        expect(
          overlaps(after.footerBox, ctrl.box),
          `${label} after send: footer overlaps ${ctrl.sel}`,
        ).toBe(false);
      }

      tracker.assertClean();
      await ctx.close();
    }
  });

  test("#note mail link sits in Tab order between #msg and #send, then footer blades", async ({
    browser,
  }, testInfo) => {
    const isPhone = testInfo.project.name === "phone";
    const ctx = await browser.newContext({
      viewport: isPhone
        ? { width: 412, height: 783 }
        : { width: 1366, height: 768 },
      hasTouch: isPhone,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await goToPos(page, 10.9);

    const active = () =>
      page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        return {
          id: el?.id ?? "",
          text: (el?.textContent ?? "").trim(),
          href: el?.getAttribute("href") ?? "",
        };
      });

    // Forward Tab order before sending.
    await page.locator("#msg").focus();
    const fwd: Array<Awaited<ReturnType<typeof active>>> = [await active()];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press("Tab");
      fwd.push(await active());
    }
    expect(fwd.map((x) => x.id || x.text)).toEqual([
      "msg",
      "hello@warisul.com",
      "send",
      "Workbench",
      "What's new",
      "Service status",
    ]);
    expect(fwd[1]?.href).toBe("mailto:hello@warisul.com");

    // Shift+Tab walks cleanly back to #msg.
    const back: string[] = [];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press("Shift+Tab");
      const cur = await active();
      back.push(cur.id || cur.text);
    }
    expect(back).toEqual([
      "What's new",
      "Workbench",
      "send",
      "hello@warisul.com",
      "msg",
    ]);

    tracker.assertClean();
    await ctx.close();
  });

  test("/changelog has five versions, works without scripts, has no overflow, and is in sitemap", async ({
    browser,
    request,
  }, testInfo) => {
    const isPhone = testInfo.project.name === "phone";

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain("<loc>https://warisul.com/changelog</loc>");

    const llms = await request.get("/llms.txt");
    expect(llms.status()).toBe(200);
    const llmsText = await llms.text();
    expect(llmsText).toContain("https://warisul.com/changelog");
    expect(llmsText).toContain("https://workbench.warisul.com");

    // No-JS homepage readable fallback includes Workbench and What's new.
    const noJsHome = await browser.newContext({
      viewport: isPhone
        ? { width: 412, height: 783 }
        : { width: 1280, height: 800 },
      javaScriptEnabled: false,
    });
    const homePage = await noJsHome.newPage();
    await homePage.goto("/");
    await expect(
      homePage.locator('#talk a[href="https://workbench.warisul.com"]'),
    ).toHaveText("Workbench");
    await expect(homePage.locator('#talk a[href="/changelog"]')).toHaveText(
      "What's new",
    );
    await noJsHome.close();

    // /changelog without scripts, normal and 200% root font size.
    const ctx = await browser.newContext({
      viewport: isPhone
        ? { width: 412, height: 783 }
        : { width: 1366, height: 768 },
      javaScriptEnabled: false,
    });
    const page = await ctx.newPage();
    const tracker = trackErrors(page);
    const res = await page.goto("/changelog");
    expect(res?.status()).toBe(200);

    await expect(page).toHaveTitle("What's new - SM Warisul A. Rafin");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      "Recent updates to warisul.com.",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://warisul.com/changelog",
    );
    await expect(
      page.locator('script[type="application/ld+json"]'),
    ).toHaveCount(0);

    await expect(page.locator("h1")).toHaveText("What's new");
    await expect(page.locator(".lead")).toHaveText(
      "This is how warisul.com, the site of SM Warisul A. Rafin, has grown, newest version first.",
    );
    await expect(page.locator("section.rel h2")).toHaveText([
      "Version 3.1",
      "Version 3.0: Horizon",
      "Version 2.1",
      "Version 2.0",
      "Version 1.0",
    ]);
    await expect(page.locator("section.rel .dt")).toHaveText([
      "January 2027",
      "December 2026",
      "November 2026",
      "August 2026",
      "January 2025",
    ]);
    await expect(page.locator("footer p")).toHaveText(
      `No trackers. Your drawing stays in your browser, and your message is copied for you to email, not sent from the page. The drawing game was trained on Google's "Quick, Draw!" data (CC BY 4.0).`,
    );
    await expect(page.locator('a.back[href="/"]')).toHaveText(
      "Back to the horizon",
    );
    await expect(page.locator('a.brand[href="/"]')).toBeVisible();
    await expect(page.locator("body")).not.toContainText("(Closing line)");

    await assertNoHorizontalOverflow(page);
    tracker.assertClean();
    await ctx.close();

    // Check large text (200% root font size) doesn't overflow sideways.
    // Separate context because addStyleTag can hang when JavaScript is disabled.
    const bigCtx = await browser.newContext({
      viewport: isPhone
        ? { width: 412, height: 783 }
        : { width: 1366, height: 768 },
    });
    const bigPage = await bigCtx.newPage();
    const bigTracker = trackErrors(bigPage);
    await bigPage.goto("/changelog");
    await bigPage.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await assertNoHorizontalOverflow(bigPage);
    bigTracker.assertClean();
    await bigCtx.close();
  });
});
