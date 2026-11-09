// Builds the F1b icon SVGs into scripts/icons/out/svg/.
// Run: npm i --no-save svgo && node scripts/icons/gen-svg.mjs   (see README.md)
import fs from 'node:fs';
import { optimize } from 'svgo';
import { concepts, palette } from './concepts.mjs';

const OUT = new URL('./out/', import.meta.url).pathname;
fs.mkdirSync(`${OUT}svg`, { recursive: true });

const NS = 'xmlns="http://www.w3.org/2000/svg"';
const svgo = (s) => optimize(s, {
  multipass: true, floatPrecision: 2,
  plugins: [{ name: 'preset-default', params: { overrides: { inlineStyles: false } } }],
}).data;
const wrap = (vb, body, extra = '') => `<svg ${NS} viewBox="${vb}"${extra}>${body}</svg>`;
const rect = (fill, rx = 0) => `<rect width="64" height="64"${rx ? ` rx="${rx}"` : ''} fill="${fill}"/>`;
const write = (name, s) => fs.writeFileSync(`${OUT}svg/${name}.svg`, svgo(s));

const k = concepts[0];
const base = `${k.id}-${k.slug}`;
const RX = 13;
write(base, wrap(k.vb, k.mark({ ink: 'currentColor', acc: 'var(--accent,#b5470b)', bg: 'none' })));
for (const th of ['light', 'dark']) {
  write(`${base}-${th}`, wrap(k.vb, k.mark(palette('plain', th))));
  const p = palette(k.kind, th);
  write(`${base}-favicon-${th}`, wrap('0 0 64 64', rect(p.tile, RX) + k.fav(p)));
  // apple-touch: 180 px, full-bleed, opaque
  write(`${base}-touch-${th}`, wrap('0 0 64 64', rect(p.tile) + k.fav(p), ' width="180" height="180"'));
}
// adaptive favicon (prefers-color-scheme)
const L = palette(k.kind, 'light'), D = palette(k.kind, 'dark');
const css = (p) => `--i:${p.ink};--a:${p.acc};--t:${p.tile}`;
const style = `<style>:root{${css(L)}}@media(prefers-color-scheme:dark){:root{${css(D)}}}</style>`;
write(`${base}-favicon`, wrap('0 0 64 64', style + rect('var(--t)', RX) + k.fav({ ink: 'var(--i)', acc: 'var(--a)', tile: 'var(--t)' })));
console.log('wrote', fs.readdirSync(`${OUT}svg`).join(', '));
