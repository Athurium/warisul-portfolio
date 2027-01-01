import { expect, type Page, test } from "@playwright/test";
import { goToPos, trackErrors, waitForReady } from "./helpers";

type Rect = [number, number, number, number];

async function moonWaterRect(page: Page): Promise<Rect> {
  return page.evaluate(() => {
    const w = window as unknown as {
      HZ: { G: { W: number; H0: number; cy: number }; Z: number };
    };
    const G = w.HZ.G;
    const Z = w.HZ.Z;
    const vw = innerWidth;
    const vh = innerHeight;
    const tall = G.H0 > G.W * 1.2;
    const moonX = G.W * (tall ? 0.86 : 0.8) * Z;
    const horizon = G.cy * Z;
    const x0 = Math.max(0, Math.round(moonX - vw * 0.06));
    const x1 = Math.min(vw, Math.round(moonX + vw * 0.06));
    const y0 = Math.max(0, Math.min(vh - 1, Math.round(horizon + 6)));
    const y1 = Math.min(vh, Math.max(y0 + 1, Math.round(horizon + vh * 0.14)));
    return [x0, y0, x1, y1] as [number, number, number, number];
  });
}

async function waterBrightness(page: Page, rect: Rect): Promise<number> {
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
      let sum = 0;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        n++;
      }
      return Math.round(sum / n);
    },
    [png.toString("base64"), rect] as const,
  );
}

test.describe("moon reflection", () => {
  for (const hash of ["/", "/#plain"]) {
    test(`water under the moon brightens gradually at night (${hash})`, async ({
      page,
    }) => {
      const tracker = trackErrors(page);
      await page.goto(hash);
      await waitForReady(page, tracker);

      const hours: number[] = [];
      const lums: number[] = [];
      for (const pos of [5.171, 5.229, 5.286, 5.343, 5.4, 5.45, 5.5]) {
        await goToPos(page, pos, 0, 0.008);
        await page.waitForTimeout(80);
        const hr = await page.evaluate(() => {
          const w = window as unknown as { HZ: { WD: { hr: number } } };
          return w.HZ.WD.hr;
        });
        hours.push(hr);
        lums.push(await waterBrightness(page, await moonWaterRect(page)));
      }
      expect(hours[0], "first hour near 20.2").toBeLessThanOrEqual(20.23);
      expect(
        hours[hours.length - 1],
        "last hour near 20.7",
      ).toBeGreaterThanOrEqual(20.67);
      for (let i = 1; i < lums.length; i++) {
        const d = Math.abs(lums[i] - lums[i - 1]);
        expect(
          d,
          `water under the moon jumped from ${lums[i - 1]} to ${lums[i]} at hour ${hours[i].toFixed(2)}`,
        ).toBeLessThanOrEqual(15);
      }

      tracker.assertClean();
    });
  }
});
