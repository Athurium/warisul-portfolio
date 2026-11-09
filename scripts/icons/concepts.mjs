// Icon F1b "W with medium caret bar" for warisul.com — hand-built vector (glyph outlined from Instrument Serif).
import fs from 'node:fs';

const G = JSON.parse(fs.readFileSync(new URL('./glyphs.json', import.meta.url), 'utf8'));
export const n1 = (n) => String(+Number(n).toFixed(1));
export const n2 = (n) => String(+Number(n).toFixed(2));

// ---------- palettes (site tokens) ----------
export const TOKENS = {
  light: { bg: '#ebeae8', ink: '#161513', acc: '#b5470b', onInk: '#faf9f7', accOnDark: '#e28a4f' },
  dark: { bg: '#161513', ink: '#ece9e3', acc: '#e07a3f', onInk: '#161513', accOnDark: '#b5470b' },
};
// kind: plain = glyph on transparent/paper; invert = ink tile (flips like the site's ink buttons);
//       ground = paper/ink tile with terracotta (the horizon)
export function palette(kind, theme) {
  const t = TOKENS[theme];
  if (kind === 'invert') {
    return theme === 'light'
      ? { tile: '#161513', ink: '#faf9f7', acc: '#e28a4f', bg: '#161513' }
      : { tile: '#ece9e3', ink: '#161513', acc: '#b5470b', bg: '#ece9e3' };
  }
  if (kind === 'ground') return { tile: t.bg, ink: t.ink, acc: t.acc, bg: t.bg };
  return { ink: t.ink, acc: t.acc, bg: t.bg };
}

// ---------- font glyphs -> path data ----------
function tokens(d) { return d.match(/[MLHVCQZ]|-?\d*\.?\d+(?:e-?\d+)?/g); }
function glyphD(cmd, s, ox, oy, extraX = 0, dec = 1) {
  const n1 = (n) => String(+Number(n).toFixed(dec));
  const t = tokens(cmd); let i = 0, out = '', c = '';
  const X = (v) => n1(ox + (v + extraX) * s), Y = (v) => n1(oy - v * s);
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) c = t[i++];
    if (c === 'Z') { out += 'Z'; continue; }
    if (c === 'H') { out += 'H' + X(+t[i++]); continue; }
    if (c === 'V') { out += 'V' + Y(+t[i++]); continue; }
    const k = c === 'C' ? 3 : c === 'Q' ? 2 : 1;
    out += c;
    for (let j = 0; j < k; j++) { out += X(+t[i]) + ' ' + Y(+t[i + 1]) + (j < k - 1 ? ' ' : ''); i += 2; }
  }
  return out;
}
// -> { ink: d (all but period), acc: d (period) , width }
function text(key, s, ox, oy, dec = 1) {
  const run = G.strings[key].run; let ink = '', acc = '';
  for (const g of run) {
    if (g.g === 'space') continue;
    const d = glyphD(G.glyphs[g.g], s, ox, oy, g.x, dec);
    if (g.g === 'period') acc += d; else ink += d;
  }
  return { ink, acc, width: G.strings[key].w * s };
}

// ---------- W geometry ----------
const WB = (() => {
  const t = tokens(G.glyphs.W); let i = 0, cmd = '', xs = [];
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) cmd = t[i++];
    if (cmd === 'Z') continue;
    if (cmd === 'H') { xs.push(+t[i++]); continue; }
    if (cmd === 'V') { i++; continue; }
    const k = cmd === 'C' ? 3 : cmd === 'Q' ? 2 : 1;
    for (let j = 0; j < k; j++) { xs.push(+t[i]); i += 2; }
  }
  return [Math.min(...xs), Math.max(...xs)];
})();
const wWidth = (s) => (WB[1] - WB[0]) * s;
const wPath = (s, left, base) => text('W', s, left - WB[0] * s, base).ink;
const rectd = (x, y, w, h) => `M${n2(x)} ${n2(y)}h${n2(w)}v${n2(h)}h${n2(-w)}z`;
const EMB = (col) => `fill="${col}" stroke="${col}" stroke-width="1.3" stroke-linejoin="round"`;

// The caret turned horizontal, centred below the W. frac = bar width / W width.
function below(id, slug, name, frac, why, tune = {}) {
  const lay = (cap, gap, bh, emb) => (col, c) => {
    const s = cap / 720, w = wWidth(s), total = cap + gap + bh, top = (64 - total) / 2 + (tune.dy || 0), base = top + cap;
    const bw = frac === 1 ? w : w * frac, x0 = (64 - w) / 2;
    const bar = rectd(x0 + (w - bw) / 2, base + gap, bw, bh);
    return `<path d="${wPath(s, x0, base)}" ${emb ? EMB(c.ink) : `fill="${c.ink}"`}/><path d="${bar}" fill="${c.acc}"/>`;
  };
  const m = lay(tune.mcap || 34, tune.mgap || 4.5, tune.mbh || 5.5, false);
  const f = lay(tune.fcap || 36, tune.fgap || 5.5, tune.fbh || 8, true);
  return {
    id, slug, name, tags: 'fusion · caret below', kind: 'invert', vb: '0 0 64 64', touchScale: 1, favTile: true, fusion: true, below: true,
    rationale: why,
    mark(c) { return m(null, c); },
    fav(c) { return f(null, c); },
  };
}

// =====================================================================
export const concepts = [
  below('f1b', 'w-bar-mid', 'W, medium bar', 0.63, 'The cursor bar at roughly two thirds of the W’s width, centred: reads as a cursor rather than an underline while still anchoring the letter.'),
];
