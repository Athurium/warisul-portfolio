# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [3.1.0] — January 2027 (Unreleased)

Not released yet. Covers everything merged after `d481546`, the final preview round, the new footer and the "What's new" page.

### Added

- Four-blade rack-dock footer in `#talk` (`© <year> SM Warisul A. Rafin`, `Workbench`, `What's new`, `Service status`), aligned with the heading in a 2×2 grid on phones (stacked row below 370 px) and one strip on wide and short screens (#177)
- Public "What's new" page at `/changelog` (`src/pages/changelog.astro`) with versions 3.1, 3.0, 2.1, 2.0 and 1.0, readable without scripts, with its own title, description and canonical address and no homepage JSON-LD; added to `sitemap.xml`, `public/llms.txt` and `Readable.astro` (#177)
- Optional `description`, `canonicalPath` and `schema` props on `src/layouts/Base.astro`, and `workbench` in `src/data/facts.js` and `src/lib/facts.ts` (#177)
- Inline 32 px crisp-edges sun logo beside `.brand` (`#170`), always orange (`#cf4a22` / `#f0683a`) with `0.22`–`0.24` luminance hysteresis
- Workshop B1 rack-blade link (`Browse the workshop` with diagonal arrow), LED stage chips under `Highlight a stage on the pier`, and a fixed-height `aria-live` note strip explaining shipped, beta, alpha and unfinished (#167)
- Homelab rack-blade links (`Tour the homelab` and `See what's running` pointing to `live.warisul.com`), replacing the ten admin tool buttons (#134)
- `#skytop` header dissolve layer using `ENG.B8` dithering and `WD.P.c.top`, leaving cutouts for `s.win` and `s.paper`, with `#000`/`#fff` ink switching (#84)
- `theme-color` meta updates following the sky top colour, throttled to 300 ms (#108)
- Skip link to `#msg`, ordered keyboard `Tab`/`Shift+Tab` navigation across every section (`KT`), and `aria-label` updates on lifted redacted strips (#85, #86)
- Touch drawing gate behind `Tap to draw` / `Done drawing` on phones and pens (#97)
- Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`, `Strict-Transport-Security`) on `/*` in `public/_headers` (#114)
- Demo phone status-bar clock synced to the page's time of day (#128)

### Changed

- Contact email switched from `contact@warisul.com` to `hello@warisul.com`, moved from the footer into `#note` ("Every word lets more of the lights go. Or write to hello@warisul.com.") and reached in Tab order (`#msg,#note a,#send,#pic,#again,#tk footer a`); GitHub, LinkedIn and Blog leave the footer and stay in About and In short (#176, #177)
- Service status link updated from `https://status.warisul.com` to `https://status.athurium.com`
- Company name updated from `Orpheus` to `Orpheus Pvt. Ltd.` (kept together on one line with `.nw`), and tab title and description updated in `src/lib/seo.ts` (#164, #165)
- Demo phone offline story plays automatically while scrolling (including backwards and under reduced motion), with a reserved-height offline/sent strip above the tabs (#133, #138, #161)
- Redacted NDA paper unrolls smoothly from its top edge with staggered strips; desktop NDA, `how` and `shelf` still stretches shortened (#132, #135, #163)
- AI flower rings open straight into the gears without the intermediate striped ball (#166)
- Phone sections shortened with smoothed `WARPS_P` curves, aligned `matchMedia` breakpoints (`max-width:760px`, `short`, `shortP`), and `G.H0`/`svh` canvas anchoring (#65, #82, #94, #109, #110)
- `package.json` and `package-lock.json` bumped to `3.1.0`; desktop CI split from 5 to 8 shards and Playwright suite expanded from 11 to 35 spec files

### Fixed

- Sequential job handovers, softened quiet cutouts, unbroken job dates and original wheel size in About (#80, #162)
- Full AI flower framed on desktop (#168), AI answer figures kept above the flower (#116), and continuous water colour at a flat horizon (#115)
- Moon reflection kept while the moon is shown (#124), morning sun climbs without a drop (#137), and moon clears `#skytop` and the Workshop/homelab blades on portrait phones (#84)
- Software strip framing and drawn label spacing (#74), AI word labels attached to ridges and arches (#75), website backing hugging text line by line (#79), and empty `many` labels hidden (#131)
- Demo phone staged off-screen when the address bar hides (#117), sideways page transitions (#122), divider hidden under last visible task (#121), rounded cutout aligned to bezel (#139), map pin projection (#90), tapped app name hold (#98), and tablet/short-window layouts (#78, #83, #87, #89, #90, #95, #96, #102, #103, #104, #113)
- Sky drawing kept clear of `#gm`, post-send controls and drifting yellow stars (#97, #130), with the drawing pad initialized before measuring `#gm` quiet zone
- Homelab blades kept clear of the roof on 761–1250 px windows, Workshop empty stage note hidden until pressed with the four states kept on one line (#167), and hover styles for site name, clock and night/morning button (#91)
- Section hash links land on their settled stop (#114), and `Tab` accepts the AI code suggestion only when nothing is focused (#85)

## [3.0.0] — 2026-12-31

The first Horizon release, up to `d481546`. A single sheet of land carries the whole page: it starts at 5:40 in the morning, folds into software, AI, a website, an app and a bridge as you scroll, and ends in the next sunrise.

### Added

- One living horizon canvas drawn two ways that match: WebGL (`gl.js`) with a graphics card and a CPU path (`engine.js`) without one
- Interactive sections: software layers, AI answers, a website demo, an app demo, a drawing game, and a self-supporting bridge
- "The little world" 404 page with its own scenes, places and ending
- Readable no-JS fallback: the main text stays in the HTML and reads without scripts
- SEO and sharing: shared head tags, JSON-LD, `llms.txt`, `sitemap.xml` and `robots.txt`
- Self-hosted fonts (Instrument Serif, Inter, JetBrains Mono) served from `public/fonts/` with no outside requests
- Horizon sun-shatter icon set (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `icon-one-colour-512.png`) and web manifest (`site.webmanifest`)
- Horizon v3 OpenGraph share image (`og.png`) and README banner
- Playwright browser suite (11 spec files plus shared helpers) running on desktop and phone, with a 5-shard desktop CI workflow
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

## [2.1.0] — 2026-11-10

Shortened from the `prod` branch changelog.

### Added

- Hero name transition from full name to nav logo ("SM Warisul A. Rafin") with status line and workshop link
- Rebuilt About section (`#about`) with portrait, dated experience timeline, confidentiality note, workshop/projects/homelab section and stack
- Static dithered horizon background, `public/og.png`, JSON-LD graph, `public/llms.txt`, `DESIGN.md`, `AGENTS.md`, `CHANGELOG.md`, smooth back-to-top and W-with-caret favicon set

### Changed

- Updated search metadata, English section anchors, navigation sizing and contrast, Step 3 copy and colour, native phone scrolling, and CSS sticky scroll acts
- Later on `v2.x` (unreleased): role title updated from Chief Visionary Officer to Chief Vision Officer

### Fixed & Performance

- Mobile Lighthouse 56 → 95 and scroll CLS ~7.9 → ~0.002 via sticky stages, deferred setup, single boot refresh, lazy Turnstile and immutable asset caching
- Fixed hero/nav visibility on fast desktops, direct `#section` landing, reduced-motion horizontal overflow and landscape menu scrolling

### Removed

- Unused Coolify/Docker deployment files, v1-era About copy, German section names and the 438 KB auto-traced favicon

## [2.0.0] — August 2026

Single-page architecture-sketchbook portfolio with four pinned scroll acts (software, AI, websites, apps), an in-browser QuickDraw CNN game, a three-panel "how it works" stack, a prompt-style contact flow (Formgrid + Cloudflare Turnstile), dark mode, film grain and a back-to-top button.

## [1.0.0] — January 2025

First site, built with React and Tailwind, in the public repo `wari-sul/portfolio-v1`.
