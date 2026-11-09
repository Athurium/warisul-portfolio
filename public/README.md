# Public assets

Static files served from the site root at `/`.

| File | Purpose |
|---|---|
| `favicon.svg` | Browser tab icon, concept F1b, a serif W with a terracotta caret bar below (1.1 KB, pure vector). Adaptive: its own `prefers-color-scheme` rule flips ink/paper tile. |
| `favicon-32.png` | 32×32 PNG fallback for browsers without SVG favicons. |
| `favicon.ico` | 16×16 + 32×32 (PNG-in-ICO) for the default `/favicon.ico` request. |
| `apple-touch-icon.png` | 180×180 opaque PNG for iOS home screen. |
| `og.png` | 1200×630 social share image (Open Graph / Twitter card), referenced in `src/app/layout.tsx`. Regenerate from `scripts/og/` (see its README). |
| `ppic.png` | Portrait used in the About section and the JSON-LD `Person.image`. |
| `_headers` | Cloudflare Pages response headers (copied to `out/` by the export): one-year `immutable` cache for the content-hashed `/_next/static/*`, one-day cache for the favicon set. HTML keeps the Pages default so deploys show up at once. |
| `llms.txt` | Plain-language map of the site for LLM-based assistants and crawlers ([llmstxt.org](https://llmstxt.org)): who he is, section anchors, workshop / GitHub / homelab links, contact. Keep roles, dates and links in sync with About and the JSON-LD in `layout.tsx`. |

The icon set is generated from `scripts/icons/` (see its README); `src/app/layout.tsx` `metadata.icons` references it. Icons are not content-hashed, so `_headers` caches them for one day.
