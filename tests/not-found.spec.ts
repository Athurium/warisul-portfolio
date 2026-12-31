import { expect, type Page, test } from "@playwright/test";
import { assertNoHorizontalOverflow, trackErrors } from "./helpers";

interface NotFoundWindow {
  HL: {
    s: {
      a: number;
      v: number;
      t: number;
      z: number;
      look: number;
      un: number;
      open: number;
      morn: number;
      w: number[];
    };
    step: (dt: number) => void;
    draw: () => void;
    G: { out: Uint32Array; W: number; H: number };
    Z: number;
    mode: number;
    left: number;
    W: { mid: () => [number, number, number]; settle?: (s: unknown) => void };
  };
  __xss?: number;
  __wheelDone?: boolean;
  __keyDone?: boolean;
}

function srgbToLinear(c: number): number {
  const n = c / 255;
  return n < 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(r: number, g: number, b: number): number {
  return (
    0.2126 * srgbToLinear(r) +
    0.7152 * srgbToLinear(g) +
    0.0722 * srgbToLinear(b)
  );
}

function contrastRatio(l1: number, l2: number): number {
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function parseRgb(cssColor: string): [number, number, number] {
  const m = cssColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) throw new Error(`Unexpected CSS color: ${cssColor}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

async function sampleElementContrast(page: Page, selector: string) {
  const raw = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`Missing element: ${sel}`);
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const hl = (window as unknown as NotFoundWindow).HL;
    const Z = hl.Z;
    const o = hl.G.out;
    const W = hl.G.W;
    const H = hl.G.H;
    const x0 = Math.max(0, Math.floor(r.left / Z));
    const y0 = Math.max(0, Math.floor(r.top / Z));
    const x1 = Math.min(W, Math.ceil(r.right / Z));
    const y1 = Math.min(H, Math.ceil(r.bottom / Z));
    let sumL = 0;
    let n = 0;
    const LIN = Float32Array.from({ length: 256 }, (_, i) => {
      const c = i / 255;
      return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const c = o[y * W + x];
        sumL +=
          LIN[c & 255] * 0.2126 +
          LIN[(c >>> 8) & 255] * 0.7152 +
          LIN[(c >>> 16) & 255] * 0.0722;
        n++;
      }
    }
    return {
      color: cs.color,
      day: document.body.classList.contains("day"),
      meanL: sumL / (n || 1),
    };
  }, selector);
  const [r, g, b] = parseRgb(raw.color);
  return {
    ...raw,
    contrast: contrastRatio(relativeLuminance(r, g, b), raw.meanL),
  };
}

async function waitForWorld(page: Page) {
  await page.waitForFunction(() => {
    const w = window as unknown as { HL?: { G?: unknown; W?: unknown } };
    return Boolean(w.HL?.G && w.HL?.W);
  });
}

// The page's listeners were registered on load, so these run after its update.
async function wheelWorld(page: Page, deltaY: number) {
  await page.evaluate(() => {
    const w = window as unknown as NotFoundWindow;
    w.__wheelDone = false;
    window.addEventListener(
      "wheel",
      () => {
        w.__wheelDone = true;
      },
      { once: true },
    );
  });
  await page.mouse.wheel(0, deltaY);
  await page.waitForFunction(
    () => (window as unknown as NotFoundWindow).__wheelDone === true,
  );
}

async function pressArrow(page: Page, key: "ArrowLeft" | "ArrowRight") {
  await page.evaluate(() => {
    const w = window as unknown as NotFoundWindow;
    w.__keyDone = false;
    window.addEventListener(
      "keydown",
      () => {
        w.__keyDone = true;
      },
      { once: true },
    );
  });
  await page.keyboard.press(key);
  await page.waitForFunction(
    () => (window as unknown as NotFoundWindow).__keyDone === true,
  );
}

test.describe("404 page (the little world)", () => {
  test("loads at a nested address, shows it as plain text, and links back", async ({
    page,
    baseURL,
  }) => {
    if (!baseURL) throw new Error("Playwright baseURL is not configured");
    const tracker = trackErrors(page, { allowDocument404: true });
    const response = await page.goto("/a/b/c");
    expect(response?.status()).toBe(404);
    await waitForWorld(page);

    await expect(page).toHaveTitle("Page not found, SM Warisul A. Rafin");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
      "content",
      "width=device-width,initial-scale=1",
    );
    await expect(
      page.locator(
        'link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]',
      ),
    ).toHaveCount(0);
    await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0);
    await expect(page.locator("h1")).toHaveText("Nowhere to be found.");
    await expect(page.locator("#at")).toHaveText(
      "404. Somebody is out looking for /a/b/c.",
    );
    await expect(page.locator("#at b")).toHaveText("/a/b/c");
    await expect(page.locator("canvas#sky")).toBeVisible();

    const brand = page.locator("a.brand");
    await expect(brand).toHaveText("SM Warisul A. Rafin");
    await expect(brand).toHaveAttribute("href", "/");
    const nav = page.locator('nav[aria-label="Ways back"] a');
    await expect(nav).toHaveCount(3);
    await expect(nav.nth(0)).toHaveText("Back to the horizon");
    await expect(nav.nth(0)).toHaveAttribute("href", "/");
    await expect(nav.nth(1)).toHaveText("The Workshop");
    await expect(nav.nth(1)).toHaveAttribute(
      "href",
      "https://projects.warisul.com/",
    );
    await expect(nav.nth(2)).toHaveText("The homelab");
    await expect(nav.nth(2)).toHaveAttribute(
      "href",
      "https://homelab.athurium.com",
    );

    await assertNoHorizontalOverflow(page);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    tracker.assertClean();

    const [navResponse] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url() === `${baseURL}/` &&
          res.request().resourceType() === "document",
      ),
      page.locator("#home").click(),
    ]);
    expect(navResponse.status()).toBe(200);
    await page.waitForURL(`${baseURL}/`);
    await expect(page).toHaveTitle(
      "SM Warisul Alam Rafin — CVO at Orpheus · AI Architect",
    );
  });

  test("renders dangerous-looking addresses as text and never runs them", async ({
    page,
  }) => {
    const tracker = trackErrors(page, { allowDocument404: true });

    const encoded = await page.goto(
      "/a/%3Cimg%20src%3Dx%20onerror%3Dwindow.__xss%3D1%3E",
    );
    expect(encoded?.status()).toBe(404);
    await waitForWorld(page);
    await expect(page.locator("#at b")).toHaveText(
      "/a/<img src=x onerror=window.__xss=1>",
    );
    expect(
      await page.evaluate(() => (window as unknown as NotFoundWindow).__xss),
    ).toBeUndefined();
    await expect(page.locator("#at img")).toHaveCount(0);
    expect(await page.locator("#at").innerHTML()).toContain("&lt;img");
    expect(await page.locator("#at").innerHTML()).not.toContain("<img");

    const raw = await page.goto("/a/<img src=x onerror=window.__xss=2>");
    expect(raw?.status()).toBe(404);
    await waitForWorld(page);
    await expect(page.locator("#at b")).toHaveText(
      "/a/<img src=x onerror=window.__xss=2>",
    );
    expect(
      await page.evaluate(() => (window as unknown as NotFoundWindow).__xss),
    ).toBeUndefined();
    await expect(page.locator("#at img")).toHaveCount(0);

    const script = await page.goto(
      "/x/%3Cscript%3Ewindow.__xss%3D3%3C%2Fscript%3E",
    );
    expect(script?.status()).toBe(404);
    await waitForWorld(page);
    await expect(page.locator("#at b")).toHaveText(
      "/x/<script>window.__xss=3</script>",
    );
    expect(
      await page.evaluate(() => (window as unknown as NotFoundWindow).__xss),
    ).toBeUndefined();
    await expect(page.locator("#at script")).toHaveCount(0);

    await assertNoHorizontalOverflow(page);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    tracker.assertClean();
  });

  test("drag, wheel and arrow keys turn the world", async ({ page }) => {
    const tracker = trackErrors(page, { allowDocument404: true });
    const response = await page.goto("/a/b/c");
    expect(response?.status()).toBe(404);
    await waitForWorld(page);

    // The normal animation loop keeps time running without any input.
    const t0 = await page.evaluate(
      () => (window as unknown as NotFoundWindow).HL.s.t,
    );
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as NotFoundWindow).HL.s.t),
      )
      .toBeGreaterThan(t0);

    // Dragging around the globe keeps the ground under the pointer.
    const drag = await page.evaluate(() => {
      const hl = (window as unknown as NotFoundWindow).HL;
      const [cx, cy, r] = hl.W.mid();
      const z = hl.Z;
      const at = (angle: number) => ({
        x: (cx + Math.sin(angle) * r * 0.9) * z,
        y: (cy - Math.cos(angle) * r * 0.9) * z,
      });
      return { start: at(0.5), end: at(-0.2), a: hl.s.a };
    });
    await page.mouse.move(drag.start.x, drag.start.y);
    await page.mouse.down();
    await expect(page.locator("body")).toHaveClass(/held/);
    await page.mouse.move(drag.end.x, drag.end.y, { steps: 20 });
    const dragged = await page.evaluate(() => {
      const hl = (window as unknown as NotFoundWindow).HL;
      return { a: hl.s.a, v: hl.s.v };
    });
    const deltaA = dragged.a - drag.a;
    expect(deltaA).toBeLessThan(-0.2);
    expect(deltaA).toBeGreaterThan(-1.5);
    expect(dragged.v).toBeLessThan(0);
    await page.waitForTimeout(120);
    await page.mouse.up();
    await expect(page.locator("body")).not.toHaveClass(/held/);

    // Wheel adds a push and the world carries on turning.
    const beforeWheel = await page.evaluate(() => {
      const hl = (window as unknown as NotFoundWindow).HL;
      hl.s.v = 0;
      return { a: hl.s.a, v: hl.s.v };
    });
    await wheelWorld(page, 300);
    const afterWheel = await page.evaluate(() => {
      const hl = (window as unknown as NotFoundWindow).HL;
      return { a: hl.s.a, v: hl.s.v };
    });
    expect(afterWheel.v).toBeLessThan(beforeWheel.v - 0.25);
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as NotFoundWindow).HL.s.a),
      )
      .toBeLessThan(afterWheel.a - 0.05);

    // Arrow keys spin the world in the pressed direction.
    await page.locator("#sky").focus();
    const beforeKey = await page.evaluate(() => {
      const hl = (window as unknown as NotFoundWindow).HL;
      hl.s.v = 0;
      return { a: hl.s.a, v: hl.s.v };
    });
    await pressArrow(page, "ArrowLeft");
    const afterLeft = await page.evaluate(
      () => (window as unknown as NotFoundWindow).HL.s.v,
    );
    expect(afterLeft).toBeGreaterThan(beforeKey.v + 0.4);
    await pressArrow(page, "ArrowLeft");
    await pressArrow(page, "ArrowLeft");
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as NotFoundWindow).HL.s.a),
      )
      .toBeGreaterThan(beforeKey.a + 0.05);

    const beforeRight = await page.evaluate(() => {
      const hl = (window as unknown as NotFoundWindow).HL;
      hl.s.v = 0;
      return hl.s.v;
    });
    await pressArrow(page, "ArrowRight");
    const afterRight = await page.evaluate(
      () => (window as unknown as NotFoundWindow).HL.s.v,
    );
    expect(afterRight).toBeLessThan(beforeRight - 0.4);

    tracker.assertClean();
  });

  test("plays through to the unrolled horizon ending", async ({ page }) => {
    const tracker = trackErrors(page, { allowDocument404: true });
    const response = await page.goto("/a/b/c");
    expect(response?.status()).toBe(404);
    await waitForWorld(page);

    const t0 = await page.evaluate(
      () => (window as unknown as NotFoundWindow).HL.s.t,
    );
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as NotFoundWindow).HL.s.t),
      )
      .toBeGreaterThan(t0);

    const advanced = await page.evaluate(() => {
      const hl = (window as unknown as NotFoundWindow).HL;
      let steps = 0;
      let drewMid = false;
      let drewLate = false;
      while ((hl.mode < 3 || hl.s.un < 0.999) && steps < 4000) {
        hl.step(0.05);
        if (!drewMid && hl.s.un >= 0.35) {
          drewMid = true;
          hl.draw();
        }
        if (!drewLate && hl.s.un >= 0.7) {
          drewLate = true;
          hl.draw();
        }
        steps++;
      }
      return {
        steps,
        drewMid,
        drewLate,
        mode: hl.mode,
        left: hl.left,
        un: hl.s.un,
        open: hl.s.open,
        morn: hl.s.morn,
        w: hl.s.w.slice(),
      };
    });
    expect(advanced.drewMid).toBe(true);
    expect(advanced.drewLate).toBe(true);
    expect(advanced.mode).toBe(3);
    expect(advanced.left).toBe(0);
    expect(advanced.un).toBeGreaterThan(0.999);
    expect(advanced.open).toBe(1);
    expect(advanced.morn).toBe(1);
    expect(advanced.w.every((v) => v >= 0)).toBe(true);

    await expect(page.locator("h1")).toHaveText("It was under your feet.");
    await expect(page.locator("#at")).toHaveText(
      "The whole world was one long page. Not the one you asked for, but a good one to start on.",
    );
    await expect(page.locator("#tip")).toHaveText("");
    await expect(page.locator("#home")).toBeVisible();
    await expect(page.locator("nav a")).toHaveCount(3);

    // The normal animation loop is still alive after the ending.
    const t1 = await page.evaluate(
      () => (window as unknown as NotFoundWindow).HL.s.t,
    );
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as NotFoundWindow).HL.s.t),
      )
      .toBeGreaterThan(t1);
    await assertNoHorizontalOverflow(page);
    tracker.assertClean();
  });

  test("reduced motion shows still pictures and jumps place by place to the end", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const tracker = trackErrors(page, { allowDocument404: true });
    const response = await page.goto("/a/b/c");
    expect(response?.status()).toBe(404);
    await waitForWorld(page);

    const calmState = await page.evaluate(() => {
      const hl = (window as unknown as NotFoundWindow).HL;
      return {
        t: hl.s.t,
        v: hl.s.v,
        z: hl.s.z,
        look: hl.s.look,
        left: hl.left,
        mode: hl.mode,
        drawn: hl.G.out.some((v) => v !== 0),
      };
    });
    expect(calmState.left).toBe(5);
    expect(calmState.mode).toBe(0);
    expect(calmState.v).toBe(0);
    expect(calmState.look).toBe(1);
    expect(calmState.z).toBe(1);
    expect(calmState.drawn).toBe(true);

    // No animation loop: the clock only moves when a place is chosen.
    await page.waitForTimeout(300);
    expect(
      await page.evaluate(() => (window as unknown as NotFoundWindow).HL.s.t),
    ).toBe(calmState.t);

    await page.locator("#sky").focus();
    const headings = [
      "Not at the fair.",
      "Not out at sea.",
      "Not in the mountains.",
      "Not in the woods.",
    ];
    for (let i = 0; i < headings.length; i++) {
      await page.keyboard.press("ArrowRight");
      await expect
        .poll(() =>
          page.evaluate(() => (window as unknown as NotFoundWindow).HL.left),
        )
        .toBe(4 - i);
      await expect(page.locator("h1")).toHaveText(headings[i]);
    }
    await expect(page.locator("#tip")).toHaveText("One place left to look.");

    // Click the right half of the world to look in the last place.
    const box = await page.locator("#sky").boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.click(
        box.x + box.width * 0.85,
        box.y + box.height * 0.5,
      );
    }
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as NotFoundWindow).HL.mode),
      )
      .toBe(3);
    await expect(page.locator("h1")).toHaveText("It was under your feet.");
    await expect(page.locator("#at")).toHaveText(
      "The whole world was one long page. Not the one you asked for, but a good one to start on.",
    );
    await expect(page.locator("#tip")).toHaveText("");

    const endState = await page.evaluate(() => {
      const hl = (window as unknown as NotFoundWindow).HL;
      return {
        left: hl.left,
        un: hl.s.un,
        open: hl.s.open,
        morn: hl.s.morn,
        z: hl.s.z,
        t: hl.s.t,
      };
    });
    expect(endState.left).toBe(0);
    expect(endState.un).toBeGreaterThan(0.999);
    expect(endState.open).toBe(1);
    expect(endState.morn).toBe(1);
    expect(endState.z).toBe(0);
    await page.waitForTimeout(300);
    expect(
      await page.evaluate(() => (window as unknown as NotFoundWindow).HL.s.t),
    ).toBe(endState.t);
    await assertNoHorizontalOverflow(page);
    tracker.assertClean();
  });

  test("works without JavaScript", async ({
    browser,
    viewport,
    hasTouch,
    baseURL,
  }) => {
    if (!baseURL) throw new Error("Playwright baseURL is not configured");
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: viewport ?? undefined,
      hasTouch: hasTouch ?? false,
      baseURL,
    });
    const page = await context.newPage();
    const response = await page.goto("/a/b/c");
    expect(response?.status()).toBe(404);

    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("h1")).toHaveText("Nowhere to be found.");
    await expect(page.locator("#at")).toHaveText(
      "404. Somebody is out looking for this address.",
    );
    await expect(page.locator("main")).toHaveCSS("position", "fixed");
    await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
    await expect(page.locator("a.brand")).toBeVisible();
    await expect(page.locator("a.brand")).toHaveAttribute("href", "/");
    await expect(page.locator("#home")).toBeVisible();
    await expect(page.locator("#home")).toHaveText("Back to the horizon");
    await expect(page.locator("#home")).toHaveAttribute("href", "/");
    await expect(
      page.locator('#low nav a[href="https://projects.warisul.com/"]'),
    ).toBeVisible();
    await expect(
      page.locator('#low nav a[href="https://homelab.athurium.com"]'),
    ).toBeVisible();

    const [navResponse] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url() === `${baseURL}/` &&
          res.request().resourceType() === "document",
      ),
      page.locator("#home").click(),
    ]);
    expect(navResponse.status()).toBe(200);
    await page.waitForURL(`${baseURL}/`);
    await expect(page).toHaveTitle(
      "SM Warisul Alam Rafin — CVO at Orpheus · AI Architect",
    );
    await context.close();
  });

  test("reduced motion updates day ink and contrast immediately with no transition delay", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const tracker = trackErrors(page, { allowDocument404: true });
    const response = await page.goto("/a/b/c");
    expect(response?.status()).toBe(404);
    await waitForWorld(page);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const durations = await page.evaluate(() => {
      const dur = (sel: string) => {
        const el = document.querySelector(sel);
        if (!el) throw new Error(`Missing element: ${sel}`);
        return getComputedStyle(el).transitionDuration;
      };
      return {
        main: dur("main"),
        brand: dur(".brand"),
        say: dur("#say"),
        nav: dur("nav a"),
      };
    });
    expect(durations).toEqual({
      main: "0s",
      brand: "0s",
      say: "0s",
      nav: "0s",
    });

    const checkContrast = async (expectedDay: boolean) => {
      const say = await sampleElementContrast(page, "#say");
      const brand = await sampleElementContrast(page, ".brand");
      expect(say.day).toBe(expectedDay);
      expect(say.contrast).toBeGreaterThanOrEqual(4.5);
      expect(brand.contrast).toBeGreaterThanOrEqual(4.5);
    };

    await checkContrast(false);

    await page.locator("#sky").focus();
    const expectedDays = [
      false, // Fair (night)
      true, // Sea (dawn/day)
      true, // Mountains (day)
      true, // Woods (day)
    ];
    for (let i = 0; i < expectedDays.length; i++) {
      await page.keyboard.press("ArrowRight");
      await expect
        .poll(() =>
          page.evaluate(() => (window as unknown as NotFoundWindow).HL.left),
        )
        .toBe(4 - i);
      await checkContrast(expectedDays[i]);
    }

    const box = await page.locator("#sky").boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.click(
        box.x + box.width * 0.85,
        box.y + box.height * 0.5,
      );
    }
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as NotFoundWindow).HL.mode),
      )
      .toBe(3);
    await checkContrast(true);
    tracker.assertClean();
  });

  test("settled scenes and rapid 180° to 0° spin maintain readable ink without lingering dark-on-dark", async ({
    page,
  }) => {
    const tracker = trackErrors(page, { allowDocument404: true });
    const response = await page.goto("/a/b/c");
    expect(response?.status()).toBe(404);
    await waitForWorld(page);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const settleAt = async (deg: number) => {
      await page.evaluate((d) => {
        const hl = (window as unknown as NotFoundWindow).HL;
        hl.s.a = (-d * Math.PI) / 180;
        hl.s.v = 0;
        hl.W.settle?.(hl.s);
        hl.draw();
      }, deg);
      await page.waitForTimeout(220);
    };

    // Settled fair (60°) -> night, light ink
    await settleAt(60);
    const fairSay = await sampleElementContrast(page, "#say");
    const fairBrand = await sampleElementContrast(page, ".brand");
    expect(fairSay.day).toBe(false);
    expect(fairSay.contrast).toBeGreaterThanOrEqual(4.5);
    expect(fairBrand.contrast).toBeGreaterThanOrEqual(4.5);

    // Settled bright daylight (180°) -> day, dark ink
    await settleAt(180);
    const daySay = await sampleElementContrast(page, "#say");
    const dayBrand = await sampleElementContrast(page, ".brand");
    expect(daySay.day).toBe(true);
    expect(daySay.contrast).toBeGreaterThanOrEqual(4.5);
    expect(dayBrand.contrast).toBeGreaterThanOrEqual(4.5);

    // Rapid 180° -> 0° transition flips body.day on first draw and recovers contrast promptly
    const immediateDay = await page.evaluate(() => {
      const hl = (window as unknown as NotFoundWindow).HL;
      hl.s.a = 0;
      hl.s.v = 0;
      hl.draw();
      return document.body.classList.contains("day");
    });
    expect(immediateDay).toBe(false);

    await page.waitForTimeout(180);
    const recoveredSay = await sampleElementContrast(page, "#say");
    const recoveredBrand = await sampleElementContrast(page, ".brand");
    expect(recoveredSay.day).toBe(false);
    expect(recoveredSay.contrast).toBeGreaterThanOrEqual(4.5);
    expect(recoveredBrand.contrast).toBeGreaterThanOrEqual(4.5);

    tracker.assertClean();
  });

  test("brand and message both meet WCAG AA contrast at 280° dusk", async ({
    page,
  }) => {
    const tracker = trackErrors(page, { allowDocument404: true });
    const response = await page.goto("/a/b/c");
    expect(response?.status()).toBe(404);
    await waitForWorld(page);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    await page.evaluate(() => {
      const hl = (window as unknown as NotFoundWindow).HL;
      hl.s.a = (-280 * Math.PI) / 180;
      hl.s.v = 0;
      hl.W.settle?.(hl.s);
      hl.draw();
    });
    await page.waitForTimeout(220);

    const say = await sampleElementContrast(page, "#say");
    const brand = await sampleElementContrast(page, ".brand");
    expect(say.contrast).toBeGreaterThanOrEqual(4.5);
    expect(brand.contrast).toBeGreaterThanOrEqual(4.5);
    tracker.assertClean();
  });
});
