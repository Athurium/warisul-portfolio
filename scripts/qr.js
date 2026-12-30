// Renders the QR wall at four sizes and positions on the CPU path and verifies jsQR reads HTTPS://WARISUL.COM.
import jsQR from "jsqr";
import { loadEngine } from "./load.js";

const { ENG, WORLD } = loadEngine(["engine", "many", "isles", "span", "world"]);

const SCALE = 3;

for (const [w, h] of [
  [640, 400],
  [960, 540],
  [195, 422],
  [410, 500],
]) {
  const g = ENG.make(w, h);
  const world = WORLD(g, 300);
  const results = [];

  for (const p of [4.53, 4.56, 4.6, 4.64]) {
    const state = { pos: p, t: 1e4, small: w < h, look: -1, win: null };
    for (let i = 0; i < 4; i++) world.draw(state);

    const out = new Uint8ClampedArray(w * h * SCALE * SCALE * 4);
    const src = new Uint8Array(g.out.buffer);
    for (let y = 0; y < h * SCALE; y++) {
      for (let x = 0; x < w * SCALE; x++) {
        const dstIdx = (y * w * SCALE + x) * 4;
        const srcIdx = (((y / SCALE) | 0) * w + ((x / SCALE) | 0)) * 4;
        for (let c = 0; c < 4; c++) out[dstIdx + c] = src[srcIdx + c];
      }
    }

    const decoded = jsQR(out, w * SCALE, h * SCALE)?.data;
    if (decoded !== "HTTPS://WARISUL.COM") process.exitCode = 1;
    results.push(`${p}: ${decoded || "NOT READ"}`);
  }

  console.log(w, h, results.join(" | "));
}
