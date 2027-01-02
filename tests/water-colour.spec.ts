import { expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

type Rect = [number, number, number, number];

const maxDelta = (a: number[], b: number[]) =>
  Math.max(...a.map((v, i) => Math.abs(v - b[i])));

async function waterRect(page: Page): Promise<Rect> {
  return page.evaluate(() => {
    const w = window as unknown as {
      HZ: { G: { cy: number }; Z: number };
    };
    const vw = innerWidth;
    const vh = innerHeight;
    const horizon = w.HZ.G.cy * w.HZ.Z;
    // Phones centre the strip across x=0.90; sample open water along the right margin between Logic and Integrations.
    const phone = vw <= 760;
    const x0 = Math.round(vw * (phone ? 0.94 : 0.9));
    const x1 = Math.round(vw * (phone ? 0.99 : 0.98));
    const y0 = Math.min(
      vh - 1,
      Math.max(0, Math.round(horizon + vh * (phone ? 0.26 : 0.12))),
    );
    const y1 = Math.min(
      vh,
      Math.max(y0 + 1, Math.round(horizon + vh * (phone ? 0.32 : 0.22))),
    );
    return [x0, y0, x1, y1] as [number, number, number, number];
  });
}

async function averageColour(page: Page, rect: Rect): Promise<number[]> {
  const png = await page.screenshot();
  return page.evaluate(
    async ([b64, r]) => {
      const res = await fetch(`data:image/png;base64,${b64}`);
      const bmp = await createImageBitmap(await res.blob());
      const c = document.createElement("canvas");
      c.width = bmp.width;
      c.height = bmp.height;
      const g = c.getContext("2d");
      if (!g) throw new Error("2d context unavailable");
      g.drawImage(bmp, 0, 0);
      const [x0, y0, x1, y1] = r;
      const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      const s = [0, 0, 0];
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        s[0] += d[i];
        s[1] += d[i + 1];
        s[2] += d[i + 2];
        n++;
      }
      return s.map((v) => Math.round(v / n));
    },
    [png.toString("base64"), rect] as const,
  );
}

async function waterSweep(page: Page, positions: number[]) {
  const avgs: number[][] = [];
  for (const pos of positions) {
    await goToPos(page, pos, 0, 0.008);
    await page.waitForTimeout(80);
    const avg = await averageColour(page, await waterRect(page));
    if (avgs.length) {
      const prev = avgs[avgs.length - 1];
      const d = maxDelta(avg, prev);
      expect(
        d,
        `soft water colour jumped from ${prev.join(",")} to ${avg.join(",")} by position ${pos}`,
      ).toBeLessThanOrEqual(30);
    }
    avgs.push(avg);
  }
  return avgs;
}

test.describe("soft water colour", () => {
  test("changes gradually between neighbouring positions", async ({ page }) => {
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);

    await waterSweep(page, [1.2, 1.36, 1.4, 1.42, 1.44, 1.47, 1.5, 1.56, 1.78]);

    // Stopping on the water keeps its colour.
    await goToPos(page, 1.44, 0, 0.008);
    const base = await averageColour(page, await waterRect(page));
    await page.waitForTimeout(700);
    const stopped = await averageColour(page, await waterRect(page));
    expect(
      maxDelta(base, stopped),
      "water changed while stopped",
    ).toBeLessThanOrEqual(10);

    // Leaving and coming back gives the same water.
    await goToPos(page, 1.47, 0, 0.008);
    await goToPos(page, 1.44, 0, 0.008);
    const back = await averageColour(page, await waterRect(page));
    expect(
      maxDelta(base, back),
      "water changed after coming back",
    ).toBeLessThanOrEqual(10);

    // Sending something through lights the floors without tinting the water.
    await page.locator('[data-f="0"]').click();
    await page.waitForTimeout(300);
    const pulse1 = await averageColour(page, await waterRect(page));
    await page.waitForTimeout(700);
    const pulse2 = await averageColour(page, await waterRect(page));
    expect(
      maxDelta(base, pulse1),
      "water changed with the light pulse",
    ).toBeLessThanOrEqual(12);
    expect(
      maxDelta(base, pulse2),
      "water changed after the light pulse",
    ).toBeLessThanOrEqual(12);

    tracker.assertClean();
  });

  test("changes gradually on the CPU drawing path (#plain)", async ({
    page,
  }) => {
    const tracker = trackErrors(page);
    await page.goto("/#plain");
    await waitForReady(page, tracker);

    await waterSweep(page, [1.2, 1.36, 1.4, 1.42, 1.44, 1.5, 1.53, 1.56, 1.78]);

    tracker.assertClean();
  });
});
