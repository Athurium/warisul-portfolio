// Rasterises the generated SVGs (16/32 px favicons, 180 px touch icons) with headless Chromium.
// Run: node scripts/icons/raster.mjs   (needs playwright-core; CHROME=/path/to/chrome overrides the browser)
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = new URL('./out/', import.meta.url).pathname;
fs.mkdirSync(`${OUT}png`, { recursive: true });
const base = 'f1b-w-bar-mid';
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });

async function shot(file, size, out) {
  const ctx = await browser.newContext({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto('file://' + file);
  await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  await ctx.close();
}

for (const th of ['light', 'dark']) {
  for (const sz of [16, 32]) await shot(`${OUT}svg/${base}-favicon-${th}.svg`, sz, `${OUT}png/${base}-favicon-${th}-${sz}.png`);
  await shot(`${OUT}svg/${base}-touch-${th}.svg`, 180, `${OUT}png/${base}-touch-${th}.png`);
}
await browser.close();
console.log('rasterised');
