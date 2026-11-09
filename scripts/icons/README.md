# Icon generator

Build sources for the site icon, concept **F1b "W with medium caret bar"**:
Instrument Serif's W with a terracotta horizontal bar (about 63 % of the W's
width) centred below it, the code caret turned into a cursor, on an ink tile
that flips to a paper tile in dark mode. Pure vector, no embedded fonts or
images. The bar width is the `frac` argument of `below()` in `concepts.mjs`.

| File | What |
|---|---|
| `glyphs.py` | outlines the "W" from `scripts/og/fonts/InstrumentSerif-Regular.woff2` → `glyphs.json` (needs `pip install fonttools uharfbuzz`; only re-run if the font changes) |
| `glyphs.json` | the outlined glyphs (checked in) |
| `concepts.mjs` | the mark geometry and the light/dark palette (site tokens) |
| `gen-svg.mjs` | writes `out/svg/*` (mark, light/dark favicons, adaptive favicon, touch icons) through svgo |
| `raster.mjs` | renders 16/32 px favicons and 180 px touch icons to `out/png/*` with headless Chromium |
| `make-ico.py` | packs the light 16 + 32 px PNGs into `public/favicon.ico` (no dependencies) |

## Regenerate

```bash
cd scripts/icons
npm i --no-save --no-package-lock svgo playwright-core   # creates a throwaway node_modules (git-ignored)
node gen-svg.mjs
CHROME=/path/to/chrome node raster.mjs                    # or install a Playwright Chromium
python3 make-ico.py
```

Then copy into `public/` (`out/` is a scratch dir; do not commit it):

| From `out/` | To `public/` |
|---|---|
| `svg/f1b-w-bar-mid-favicon.svg` (adaptive, follows `prefers-color-scheme`) | `favicon.svg` |
| `png/f1b-w-bar-mid-favicon-light-32.png` | `favicon-32.png` |
| `png/f1b-w-bar-mid-touch-light.png` (180×180, opaque) | `apple-touch-icon.png` |

The other files (`-light` / `-dark` marks, dark rasters) are spare variants
for social avatars and the like. Output is deterministic: a re-run
reproduces the shipped files byte for byte.
