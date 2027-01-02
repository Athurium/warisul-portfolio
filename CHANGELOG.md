# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [3.0.0] — Unreleased

The first Horizon release. A single sheet of land carries the whole page: it starts at 5:40 in the morning, folds into software, AI, a website, an app and a bridge as you scroll, and ends in the next sunrise.

### Added

- One living horizon canvas drawn two ways that match: WebGL (`gl.js`) with a graphics card and a CPU path (`engine.js`) without one
- Interactive sections: software layers, AI answers, a website demo, an app demo, a drawing game, and a self-supporting bridge
- "The little world" 404 page with its own scenes, places and ending
- Readable no-JS fallback: the main text stays in the HTML and reads without scripts
- SEO and sharing: shared head tags, JSON-LD, `llms.txt`, `sitemap.xml` and `robots.txt`
- Self-hosted fonts (Instrument Serif, Inter, JetBrains Mono) served from `public/fonts/` with no outside requests
- Horizon sun-shatter icon set (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `icon-one-colour-512.png`) and web manifest (`site.webmanifest`)
- Horizon v3 OpenGraph share image (`og.png`) and README banner
- Playwright browser suite (11 spec files plus shared helpers) running on desktop and phone, with an 8-shard CI workflow
- Cloudflare Workers preview config (`wrangler.jsonc`) serving `dist/` with a 404 page and `workers.dev` noindex
- Dynamic job dates that extend into 2027+ and a footer copyright year derived from the current year
- Quick, Draw! CC BY 4.0 credit behind the `?` toggle in the drawing section and in the no-JS fallback

### Changed

- Top bar consolidated into a Menu on mobile with a desktop "Start a project" call to action
- Homelab link moved from the retiring `mylab.warisul.com` to `homelab.athurium.com`
- Typography spacing tuned for Instrument Serif

### Fixed

- Mobile sun dial placement in the top bar
- Phone-tilt click handling on tilted app screens
- 404 page sky contrast across motion modes and dusk
- Quick, Draw! credit ring matching the v2 design
