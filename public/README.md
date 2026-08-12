# Public assets

Static files served from the site root at `/`.

| File | Purpose |
|---|---|
| `assets/logo.svg` | Browser tab icon (SVG, sourced from warisul.com — 438 KB inlined logo, see TODO below) |

## TODO

The site currently lacks `og.png` (1200×630) and `apple-touch-icon.png` (180×180). Both are referenced by the OG / Twitter Card metadata and iOS home-screen pinning and should be added before launch:

- `og.png` — 1200×630 PNG, used for LinkedIn/Twitter/Slack/Discord link previews. Without it, social shares render with no image.
- `apple-touch-icon.png` — 180×180 PNG, used when an iOS user pins the site to their home screen.

Both can be sourced from warisul.com if available, or designed bespoke. Until then, the relevant `metadata.openGraph.images` and `metadata.icons.apple` entries in `src/app/layout.tsx` are commented out so the build doesn't 404 them.
