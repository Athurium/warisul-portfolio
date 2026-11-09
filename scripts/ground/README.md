# Horizon ground — generated CSS

`src/components/GroundLayer.tsx` draws the page's fixed "horizon" ground twice: a canvas painted once
after load, and a pure-CSS version ("A") that is on screen from the first frame and is the whole ground
without JS. A's dither rings are *generated* here so they follow the same falloff curves as the canvas.

```bash
node scripts/ground/gen-horizon.mjs            # print the generated CSS
node scripts/ground/gen-horizon.mjs --write    # rewrite the block in src/app/globals.css
node scripts/ground/gen-horizon.mjs --check    # exit 1 if that block is stale (CI-friendly)
```

The script only touches what is between `/* hz:generated:start */` and `/* hz:generated:end */` in
`src/app/globals.css`: the geometry/intensity tokens (`--h-cx`, `--h-cy`, `--h-r`, `--h-k`, `--h-kd`),
and one `.hz--css .gN` rule pair per ring (distances per theme, Bayer / dust tile data-URIs).

## When to re-run it

Re-run `--write` after changing anything at the top of `gen-horizon.mjs`:

- `THEMES`: per-theme intensity `k` (body) / `kd` (dust), and the arc geometry (two chord points as
  fractions of a reference viewport plus a radius, desktop and phone).
- the falloff functions `inside()` / `outside()`. These **must stay identical** to `inside` / `outside` and
  the `1 - exp(-k·x)` saturation in `GroundLayer.tsx`, or the CSS fallback and the canvas will drift apart.
- ring levels (`K_IN`, `DUST`). The ring count must equal `Array.from({ length: N })` in
  `GroundLayer.tsx`; `--write` / `--check` fail with exit 3 if it does not.

Colours are *not* generated: they are `color-mix()` tokens (`--h-rim`, `--h-hi`, `--h-mid`, `--h-lo`,
`--h-dust`) written by hand in `globals.css` from `--accent` / `--ochre` / `--fg` / `--bg`; both layers
read them. The crest line (`.hz--rim`) is plain CSS and needs no generation.

Intensity is capped by contrast: with the current `k` / `kd` and colours, `--muted` text keeps ≥ 4.5:1 over
the densest 32px window of the ground in both themes. Raise intensities only after re-measuring.
