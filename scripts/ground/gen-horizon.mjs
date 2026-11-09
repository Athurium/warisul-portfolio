// Usage: node scripts/ground/gen-horizon.mjs [--write | --check]   (no flag: print the CSS)
// Generates the pure-CSS fallback ("A") of the horizon ground: geometry/intensity tokens +
// ring distances, between the hz:generated markers in src/app/globals.css.
// Falloff shape + per-theme intensity MUST match the painter in src/components/GroundLayer.tsx.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const GLOBALS = path.join(ROOT, 'src/app/globals.css');
const LAYER = path.join(ROOT, 'src/components/GroundLayer.tsx');
const START = '/* hz:generated:start */';
const END = '/* hz:generated:end */';

// ---- shared shape (same numbers as GroundLayer.tsx) ----
// body fill probability: three exponential bands, softly saturated (1 - e^-x) so there is no solid strip at the crest
const inside = (d, k) => 1 - Math.exp(-k * (0.55 * Math.exp(-d / 14) + 0.40 * Math.exp(-d / 120) + 0.30 * Math.exp(-d / 600)));
const outside = (d, kd) => kd * (0.30 * Math.exp(-d / 16) + 0.07 * Math.exp(-d / 100) + 0.005 * Math.exp(-d / 500));

// ---- per theme: intensity + geometry (chord endpoints as fractions of the
// reference viewport, R as multiple of its width → centre offset in vw from the
// bottom-right corner) ----
export const THEMES = {
  light: { k: +process.env.LK || 0.2, kd: +process.env.LKD || 0.55,
    desk: { ref: [1440, 900], p: [0.5, 1.0, 1.0, 0.6, 1.25] }, mob: { ref: [390, 844], p: [0.5, 1.0, 1.0, 0.78, 1.5] } },
  dark: { k: +process.env.DK || 1.2, kd: +process.env.DKD || 0.7,
    desk: { ref: [1440, 900], p: [0.0, 0.97, 1.0, 0.72, 3.2] }, mob: { ref: [390, 844], p: [0.42, 1.0, 1.0, 0.84, 2.6] } },
};
function circle(ref, p) {
  const [W, H] = ref, [x1, y1, x2, y2, Rm] = p;
  const X1 = x1 * W, Y1 = y1 * H, X2 = x2 * W, Y2 = y2 * H, R = Rm * W;
  const mx = (X1 + X2) / 2, my = (Y1 + Y2) / 2, dx = X2 - X1, dy = Y2 - Y1, len = Math.hypot(dx, dy);
  let nx = -dy / len, ny = dx / len; if (ny < 0) { nx = -nx; ny = -ny; }
  const h = Math.sqrt(Math.max(0, R * R - (len / 2) ** 2));
  const cx = mx + nx * h, cy = my + ny * h;
  return { cx: +((cx - W) / W * 100).toFixed(1), cy: +((cy - H) / W * 100).toFixed(1), r: +(R / W * 100).toFixed(1) };
}
export const geo = (t, bp) => circle(THEMES[t][bp].ref, THEMES[t][bp].p);

function solve(f, target, hi = 3000) { if (f(0) < target) return 0; let lo = 0; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; f(m) > target ? (lo = m) : (hi = m); } return lo; }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const svg = (s, d) => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}'%3E%3Cpath d='${d}'/%3E%3C/svg%3E")`;
function bayerTile(k) { let d = ''; for (let i = 0; i < 16; i++) if (BAYER[i] < k) d += `M${(i % 4) * 2} ${Math.floor(i / 4) * 2}h2v2h-2z`; return svg(8, d); }
function rand(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
function dustTile(p, seed) { const cells = 80, n = Math.round(cells * cells * p), r = rand(seed), used = new Set(); let d = ''; while (used.size < n) { const x = Math.floor(r() * cells), y = Math.floor(r() * cells), q = x + ',' + y; if (used.has(q)) continue; used.add(q); d += `M${x * 2} ${y * 2}h2v2h-2z`; } return svg(160, d); }

const K_IN = [15, 12, 10, 8, 6, 5, 4, 3, 2, 1];
const DUST = [{ t: bayerTile(5), p: 5 / 16 }, { t: bayerTile(2), p: 2 / 16 }, { t: bayerTile(1), p: 1 / 16 }, { t: dustTile(0.02, 5), p: 0.02 }, { t: dustTile(0.006, 9), p: 0.006 }];

function rings(theme) {
  const { k, kd } = THEMES[theme];
  const I = d => inside(d, k), P = d => outside(d, kd);
  const Imax = 1 - Math.exp(-k * 1.25);
  const out = [];
  let prev = 2;
  K_IN.forEach((lv, i) => {
    const next = K_IN[i + 1] ?? 0;
    const edge = i === K_IN.length - 1 ? 1800 : Math.max(prev, solve(I, (lv + next) / 2 / 16));
    // a ring only exists where its density can occur (I(prev) must reach the level boundary)
    const dEnd = Math.max(prev, edge);
    const mid = I((prev + dEnd) / 2) / Imax;
    out.push({ lo: -dEnd, hi: -prev, col: mid > 0.72 ? 'hi' : mid > 0.38 ? 'mid' : 'lo' });
    prev = dEnd;
  });
  let from = 0;
  DUST.forEach((d, j) => {
    const next = DUST[j + 1];
    const to = j === DUST.length - 1 ? 760 : Math.max(from, solve(P, (d.p + next.p) / 2));
    out.push({ lo: from, hi: to, col: 'dust' });
    from = to;
  });
  return out;
}

export function css() {
  const R = { light: rings('light'), dark: rings('dark') };
  const n = R.light.length;
  const tiles = [...K_IN.map(bayerTile), ...DUST.map(d => d.t)];
  const px = v => (Math.round(v) || 0) + 'px';
  let s = '/* ---- generated: geometry, intensity (--h-k body, --h-kd dust) and ring distances — scripts/ground/gen-horizon.mjs --write ---- */\n';
  // geometry + intensity tokens
  const gl = geo('light', 'desk'), glm = geo('light', 'mob'), gd = geo('dark', 'desk'), gdm = geo('dark', 'mob');
  const gv = g => `--h-cx:${g.cx};--h-cy:${g.cy};--h-r:${g.r};`;
  s += `:root{${gv(gl)}--h-k:${THEMES.light.k};--h-kd:${THEMES.light.kd}}\n`;
  s += `:root[data-theme="dark"]{${gv(gd)}--h-k:${THEMES.dark.k};--h-kd:${THEMES.dark.kd}}\n`;
  s += `@media (max-width:700px){:root{${gv(glm)}}:root[data-theme="dark"]{${gv(gdm)}}}\n`;
  // ring rules
  for (let i = 0; i < n; i++) {
    const L = R.light[i], D = R.dark[i];
    s += `.hz--css .g${i}{--t:${tiles[i]};--lo:${px(L.lo)};--hi:${px(L.hi)};--c:var(--h-${L.col})}\n`;
    s += `[data-theme="dark"] .hz--css .g${i}{--lo:${px(D.lo)};--hi:${px(D.hi)};--c:var(--h-${D.col})}\n`;
  }
  s += `.hz--css .g${n - 2}{mask-size:160px 160px,100% 100%}\n.hz--css .g${n - 1}{mask-size:160px 160px,100% 100%;--ft:480px}\n`;
  return s;
}
export const ringCount = () => rings('light').length;

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  const out = css();
  const src = fs.readFileSync(GLOBALS, 'utf8');
  const a = src.indexOf(START), b = src.indexOf(END);
  const block = `${START}\n${out}${END}`;
  if (mode === '--write' || mode === '--check') {
    if (a < 0 || b < a) { console.error(`markers ${START} … ${END} not found in ${GLOBALS}`); process.exit(2); }
    const next = src.slice(0, a) + block + src.slice(b + END.length);
    const rings = fs.readFileSync(LAYER, 'utf8').includes(`length: ${ringCount()} }`);
    if (!rings) { console.error(`GroundLayer.tsx must render ${ringCount()} ring elements (Array.from({ length: ${ringCount()} }))`); process.exit(3); }
    if (mode === '--check') { if (next !== src) { console.error('globals.css generated block is out of date: run with --write'); process.exit(1); } console.log('ok: generated block is up to date'); }
    else { fs.writeFileSync(GLOBALS, next); console.log(`wrote ${Buffer.byteLength(out)} bytes between the hz:generated markers (${ringCount()} rings)`); }
  } else {
    process.stdout.write(out);
  }
}
