import { expect, type Page } from "@playwright/test";

export interface ErrorTracker {
  errors: string[];
  assertClean: () => void;
}

export interface ErrorTrackerOptions {
  allowDocument404?: boolean;
}

export function trackErrors(
  page: Page,
  options: ErrorTrackerOptions = {},
): ErrorTracker {
  const errors: string[] = [];

  page.on("pageerror", (err) => {
    errors.push(`pageerror: ${err.message}`);
  });

  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    // Missing favicon.ico (404) is a known issue handled in PR 4.
    if (
      text.includes("status of 404") &&
      msg.location().url?.endsWith("/favicon.ico")
    ) {
      return;
    }
    if (options.allowDocument404 && text.includes("status of 404")) {
      const url = msg.location().url;
      try {
        if (url && new URL(url).pathname === new URL(page.url()).pathname) {
          return;
        }
      } catch {
        // Fall through and record the error.
      }
    }
    errors.push(`console.error: ${text}`);
  });

  page.on("requestfailed", (req) => {
    if (new URL(req.url()).pathname === "/favicon.ico") return;
    errors.push(
      `requestfailed: ${req.url()} (${req.failure()?.errorText ?? "unknown"})`,
    );
  });

  page.on("response", (res) => {
    if (res.status() < 400) return;
    if (new URL(res.url()).pathname === "/favicon.ico") return;
    if (
      options.allowDocument404 &&
      res.status() === 404 &&
      res.request().resourceType() === "document"
    ) {
      return;
    }
    errors.push(`http ${res.status()}: ${res.url()}`);
  });

  return {
    errors,
    assertClean() {
      expect(errors, "Unexpected page/network errors").toEqual([]);
    },
  };
}

export async function waitForReady(
  page: Page,
  tracker?: ErrorTracker,
): Promise<void> {
  if (tracker) tracker.assertClean();
  await Promise.race([
    page.waitForFunction(() => {
      const hz = (window as unknown as { HZ?: { G?: { C0?: number } } }).HZ;
      return Boolean(hz?.G?.C0);
    }),
    new Promise<never>((_, reject) => {
      page.once("pageerror", (err) => {
        reject(new Error(`pageerror while waiting for ready: ${err.message}`));
      });
    }),
  ]);
}

export async function assertWebglActive(page: Page): Promise<void> {
  const state = await page.evaluate(() => {
    const w = window as unknown as {
      HZ: { cpu: boolean };
      ENG: { why?: string };
    };
    return { cpu: w.HZ.cpu, why: w.ENG.why };
  });
  expect(state.why, "WebGL shader setup failed").toBeUndefined();
  expect(state.cpu, "Expected WebGL rendering, not the CPU fallback").toBe(
    false,
  );
}

export async function goToPos(
  page: Page,
  pos: number,
  many = 0,
  tolerance = 0.015,
): Promise<void> {
  // When target is close (<= 2.5*vh), the page's spring glides over many slow
  // software-rendered frames. Jump via the opposite end first so it snaps.
  const needsTwoStep = await page.evaluate(
    ([p, m]) => {
      const w = window as unknown as {
        HZ: { y: (p: number, m?: number) => number; tops: () => number[] };
      };
      const target = w.HZ.y(p, m);
      const maxY = w.HZ.tops()[11] ?? 0;
      if (Math.abs(window.scrollY - target) > window.innerHeight * 2.5) {
        return null;
      }
      if (maxY <= window.innerHeight * 6) return null;
      return target < maxY / 2 ? maxY : 0;
    },
    [pos, many],
  );

  if (needsTwoStep !== null) {
    await page.evaluate((farY) => {
      window.scrollTo({ top: farY, behavior: "instant" });
    }, needsTwoStep);
    await page.waitForFunction((farY) => {
      const w = window as unknown as { HZ: { s: { pos: number } } };
      return farY === 0 ? w.HZ.s.pos < 0.05 : w.HZ.s.pos > 10.9;
    }, needsTwoStep);
  }

  await page.evaluate(
    ([p, m]) => {
      const w = window as unknown as {
        HZ: { y: (p: number, m?: number) => number };
      };
      window.scrollTo({ top: w.HZ.y(p, m), behavior: "instant" });
    },
    [pos, many],
  );

  await page.waitForFunction(
    ([p, m, tol]) => {
      const w = window as unknown as {
        HZ: { s: { pos: number; many?: number } };
      };
      if (m > 0) return Math.abs((w.HZ.s.many ?? 0) - m) < tol;
      return Math.abs(w.HZ.s.pos - p) < tol;
    },
    [pos, many, tolerance],
  );
}

export async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
}
