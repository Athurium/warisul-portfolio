import { expect, type Page, test } from "@playwright/test";
import jsQR from "jsqr";
import {
  assertWebglActive,
  goToPos,
  trackErrors,
  waitForReady,
} from "./helpers";

async function readQrFromPage(page: Page): Promise<string | null> {
  const png = await page.screenshot();
  const base64 = png.toString("base64");

  const img = await page.evaluate(async (b64) => {
    const res = await fetch(`data:image/png;base64,${b64}`);
    const blob = await res.blob();
    const bmp = await createImageBitmap(blob);
    // Downsampling 0.5x smooths #plain's 1px inter-module gaps like a camera lens.
    const w = Math.round(bmp.width * 0.5);
    const h = Math.round(bmp.height * 0.5);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2d context unavailable");
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(bmp, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    return { width: w, height: h, data: Array.from(data) };
  }, base64);

  const decoded = jsQR(new Uint8ClampedArray(img.data), img.width, img.height, {
    inversionAttempts: "attemptBoth",
  });
  return decoded?.data ?? null;
}

test.describe("QR code", () => {
  test("reads HTTPS://WARISUL.COM from the wall in normal mode", async ({
    page,
  }) => {
    const tracker = trackErrors(page);
    await page.goto("/");
    await waitForReady(page, tracker);
    await assertWebglActive(page);
    await goToPos(page, 4.54);

    await page.waitForFunction(() => {
      const w = window as unknown as {
        HZ: { s: { tilt: number; wall: number } };
      };
      return w.HZ.s.tilt > 0.99 && w.HZ.s.wall > 0.99;
    });

    const data = await readQrFromPage(page);
    expect(data).toBe("HTTPS://WARISUL.COM");
    tracker.assertClean();
  });

  test("reads HTTPS://WARISUL.COM from the wall in #plain mode", async ({
    page,
  }) => {
    const tracker = trackErrors(page);
    await page.goto("/#plain");
    await waitForReady(page, tracker);
    await goToPos(page, 4.54);

    await page.waitForFunction(() => {
      const w = window as unknown as {
        HZ: { cpu: boolean; s: { tilt: number; wall: number } };
      };
      return w.HZ.cpu && w.HZ.s.tilt > 0.99 && w.HZ.s.wall > 0.99;
    });

    const data = await readQrFromPage(page);
    expect(data).toBe("HTTPS://WARISUL.COM");
    tracker.assertClean();
  });
});
