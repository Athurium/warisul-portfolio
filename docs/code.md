# How the code works

Code lives in `src/` and `public/`. See the [README](../README.md#file-structure).

## Files in `src/` and `public/`

| File | What it holds |
|---|---|
| `src/pages/index.astro` | The page shell, style and script load order, and the `<noscript>` rule for the readable fallback |
| `src/pages/changelog.astro` | The "What's new" page (`/changelog`), readable without scripts, with versions 3.1, 3.0, 2.1, 2.0 and 1.0 |
| `src/pages/404.astro` | The 404 page shell, title, `noindex`, styles and script load order |
| `src/layouts/Base.astro` | Shared head: title, description, canonical, Open Graph and Twitter tags, icons, `theme-color`, inlined `fonts.css` and JSON-LD (optional `description`, `canonicalPath` and `schema` props; or bare `noindex` head for 404) |
| `src/components/Readable.astro` | The main text in `<main>` when scripts are off, built from `facts.js`; `page.js` replaces it when scripts run |
| `src/lib/facts.ts` | Reads `src/data/facts.js` at build time (`globalThis.W`) without editing the file |
| `src/lib/seo.ts` | Title, description, share image, keywords and the JSON-LD `@graph`; career dates are derived from `facts.js` |
| `src/pages/robots.txt.ts`, `src/pages/sitemap.xml.ts` | Generated `/robots.txt` and `/sitemap.xml` endpoints (the sitemap lists `/` and `/changelog`) |
| `public/fonts/` | Self-hosted Latin `.woff2` files: Instrument Serif regular and italic, Inter and JetBrains Mono variable |
| `public/llms.txt`, `public/_headers` | Assistant summary, Cloudflare cache, security and `workers.dev` noindex headers, copied into `dist/` |
| `wrangler.jsonc` | Cloudflare Workers preview: serves `dist/` as static assets with a 404 page, no `warisul.com` routes |
| `public/ppic.png` | Portrait URL, copied from the current site |
| `public/favicon.svg`, `public/favicon.ico`, `public/apple-touch-icon.png`, `public/icon-*.png`, `public/site.webmanifest` | Horizon sun-shatter icons and web manifest for this version (Horizon), copied as is into `dist/` |
| `public/og.png` | OpenGraph share image for this version (Horizon), copied as is into `dist/` |
| `docs/banner.png` | README banner for Horizon v3.0.0 (not copied into `dist/`) |
| `public/qd_infer.js`, `public/qd_model.js` | The drawing network and its weights, loaded only when someone draws |
| `src/data/facts.js` | Facts (`globalThis.W`: name, jobs, links, texts) |
| `src/engine/kit.js` | Small helpers, `Pad` (drawing game) and `Letter` (message) |
| `src/assets/me.webp` | The portrait, put into `window.ME` as a data URI by the build |
| `src/styles/fonts.css` | `@font-face` rules with `font-display: swap`, inlined into every page |
| `src/styles/readable.css` | Layout for the readable fallback; hidden when scripts run |
| `src/styles/page.css` | Page styles |
| `src/styles/404.css` | 404 page styles |
| `src/engine/page.js` | Words, scrolling, all controls and the `#skytop` header dissolve layer. The largest file |
| `src/engine/world.js` | The scenes, the timeline, the camera, the hours |
| `src/engine/engine.js` | The eye, light, inks, `B8` dot pattern and the drawing without a graphics card |
| `src/engine/gl.js` | The same picture made by the graphics card (WebGL) |
| `src/engine/many.js` | The plain of little apps, the QR code, the flock, the conversation and bridge pieces |
| `src/engine/span.js` | Bridge details, load test, the three boats |
| `src/engine/isles.js` | The Workshop and homelab piers |
| `src/404/page.js` | 404 page words, controls, spin weight and end timing |
| `src/404/world.js` | 404 page scene: hours, ground, things, five places, searchers, unrolling, flock |
| `src/404/engine.js` | 404 page drawing: an extended, separate copy of `src/engine/engine.js` |
| `tests/` | Playwright browser tests against `dist/`, including `not-found.spec.ts` for the 404 page, `seo-and-fonts.spec.ts` for readable HTML, metadata and fonts, and `cloudflare.spec.ts` for the Worker config and `workers.dev` noindex |
| `scripts/` | Non-browser engine checks (`cost.js`, `smooth.js`, `qr.js`) and the shared engine loader (`load.js`) |

The code is written tightly, with short names and long lines, and with plain comments above each idea. The engine files have no imports: every file adds to `window.ENG`, `window.WORLD` or `window.W`. Order matters and is set in `src/pages/index.astro`: facts, kit, portrait, engine, many, gl, isles, span, world, page.

## The 404 page ("The little world")

`src/pages/404.astro` builds to `dist/404.html`; its scripts load in `engine`, `world`, `page` order, as on the main page. It has its own files under `src/404/` because it is a separate, locked design: the horizon is rolled into a small world that the visitor turns, with its own engine additions and ending. `src/404/engine.js` is intentionally separate from `src/engine/engine.js`: it is an extended copy with a separate height for the sky glow (`hc`), a fading crescent moon, staggered water glints, `G.stars`, and stars drawn with `TR`. Merging the two files would change the main page. The files in `src/404/` and `src/styles/404.css` are verbatim copies and are excluded from Biome; `src/pages/404.astro` is still checked.

**Important:** the 404 ending unrolls into the flock over the opening hills of the main page. If those opening hills change, change `DEF` and `land` in `src/404/world.js` too, or the 404 ending no longer matches the main page.

The missing address is read from `location.pathname`, decoded and inserted as plain text so nothing in an address can run as code. `window.HL` exposes the state for tests (`HL.s`, `HL.step`, `HL.mode`, `HL.left`). Reduced motion shows still pictures, one place at a time; without scripts the words and links remain.

## The main ideas

**One sheet.** `NU` by `NV` points (181 by 37). Each scene is a function in `Q` (in `world.js`) that says where every point goes, which material it has, and where the sheet is cut. Between two scenes every point travels from one to the other.

**Three tables run the story,** all in `world.js`, all keyed by position:

- `L`: from where to where the sheet changes into which scene, and in what order the points leave.
- `CAM`: where the eye is. Columns are position, x, y, z, turn, centre across, height of the horizon, zoom, extra steps back on a phone.
- `HRS`: the hour of the day, which picks the inks.

**Position.** `pos` runs from 0 to 11. The whole number is the part, the rest is how far through it you are. `posOf()` in `src/engine/page.js` works it out from the scroll. `WARPS` (and phone-only `WARPS_P`) stretches important moments and tightens empty stretches inside a section. `many` is a section of its own on the page, but not a whole number in the story: there `pos` stays at 1.999999 and `s.many` runs from 0 to 1.

| Part | 0 | 1 | many | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Section | hello | soft | many | ai | web | apps | game | how | about | nda | shelf | talk |
| Desktop height (svh) | 270 | 700 | 760 | 1300 | 860 | 1120 | 190 | 1300 | 560 | min(260svh, 2900px) | 840 | by content |
| Phone height (svh, <= 760 px) | 270 | 500 | 540 | 980 | 740 | 840 | 113 | 680 | 440 | 130 | 420 | by content |

On phones, every main text in the shortened sections stays still for at least one swipe (416 px at 412x783), and the shelf hides its doors before the contact heading scrolls into view.

**The flock.** Thousands of small boxes in `many.js`, with their own list of scenes. They make the cloud at the start, the AI answers, the strokes, the bridge and the lanterns.

**Words.** `UI` in `src/engine/page.js` has one function per part. It places the words by position, using `vis()` for showing and hiding and `tagAt()` for labels that hang on something in the scene.

**Header sky layer.** `#skytop` sits right after `#sky` at `z-index: 0` with `pointer-events: none` and `aria-hidden="true"`, outside `engine.js` and `gl.js` so it never appears in the saved picture or the "See all" thumbnails. `build()` and `measure()` size it in the page's dot size `Z` (solid behind all header text, then fading via `ENG.B8` with `k = 1 - t*t*(3-2*t)`, using `clamp(G.cy * Z, 96, 170)` px rounded to whole dots on tall phones and fixed `stE` elsewhere) and set `G.moonY` on wide screens so the crescent moon stays below the strip (falling back to `H0 * .17` when unset). `draw()` repaints `#skytop` only when `WD.P.c.top`, cover, size or an overlapping `s.win` or `s.paper` cutout changes, leaves `s.win` (using the mid-bezel rounded rect via `s.win[8]` for the demo phone) and `s.paper` empty so the demo phone, website windows and NDA paper see straight through to `#sky`, dissolves it in place over the QR wall (`4.514`–`4.530` out, `4.648`–`4.664` back in, `cover = q < .5 ? 1 - q/2 : 1 - q`), and picks `#000` or `#fff` header ink (switching at `q = .5`) for stronger contrast without hysteresis. `s.hqr` keeps outer QR wall dots away from header text and the sun logo without touching the code or its quiet zone. Inside `.brand`, `page.js` prepends an `aria-hidden` inline 32 px crisp-edges sun SVG (shown from `380 px`, snapped to whole CSS pixels in `measure()`), toggling `.dk` with `0.22`–`0.24` luminance hysteresis on `hL` to swap between `#cf4a22`/`#262433` and `#f0683a`/`#fdf4e2`, and using `.now` to skip the 450 ms CSS arrival on far jumps and initial non-opening hashes.

**State.** `s` in `src/engine/page.js` is handed to the world for every picture. It holds the position, what the visitor pressed, and the measured places of the redacted strips and windows.

**Smooth scrolling.** The page follows the scroll on a damped spring. If a device stays slow, the dots get coarser, but only at a change of part, so nobody sees a jump. All scenes are run once in the background after load, so none is new to the machine when it appears.

## Where to change things

| To change | Go to |
|---|---|
| Name, jobs, links, most texts | `W` in `src/data/facts.js` |
| Job arcs in the sky | `W.end` in `src/data/facts.js` (dynamic end month from Jan 2023 = 0, `>= 48`), `JB` in `src/engine/world.js`, and `s.month` in `src/engine/page.js` and `src/engine/world.js` |
| Confidentiality lines | `const NDA` in `src/engine/page.js` |
| Homelab links | `W.lab` in `src/data/facts.js` (`url` and `liveUrl`), and the rack in `src/engine/isles.js` |
| Stops of "See all" | `const MAP` in `src/engine/page.js` |
| Choices of "In short" | `const NEED` and `STEP` in `src/engine/page.js` |
| Client website demo | `CODE`, `BL` and the `#fr` block in `src/engine/page.js` |
| Length of a part | the number in its `act('id', height, …)` in `src/engine/page.js` (desktop) and the `@media(max-width:760px)` section-height line in `src/styles/page.css` (phone) |
| Inks through the day | `HOURS` in `src/engine/engine.js` |
| What the QR code says | the code rows in `src/engine/many.js`. It is a version 1-M code (21 by 21), made for `HTTPS://WARISUL.COM` |
| 404 page words and controls | `src/404/page.js` |
| 404 page world, places and ending | `src/404/world.js` (keep `DEF` and `land` in step with the opening hills of the main page) |
| 404 page styles | `src/styles/404.css` |
| 404 page title and `noindex` | `Base` props in `src/pages/404.astro` |
| What's new page (`/changelog`) | `src/pages/changelog.astro` |
| Page title, description, share image, keywords, JSON-LD | `src/lib/seo.ts` and `src/layouts/Base.astro` |
| Fonts | `src/styles/fonts.css` and `public/fonts/` |
| Readable text without scripts | `src/components/Readable.astro` and `src/styles/readable.css` |
| `robots.txt`, `sitemap.xml` | `src/pages/robots.txt.ts`, `src/pages/sitemap.xml.ts` |
| `llms.txt`, cache and security headers | `public/llms.txt`, `public/_headers` |
| Cloudflare Worker preview, `workers.dev` noindex | `wrangler.jsonc`, `public/_headers` |

## Checks

Run `npm run check`, `npm run build`, and the test and engine check commands from the repo root:

| Command | What it does |
|---|---|
| `npm run check` | Type checks `.astro` and TS/JS files and runs Biome lint and formatting |
| `npm run build` | Builds the static site into `dist/` |
| `npm test` | Runs Playwright Chromium tests against `dist/` at desktop (`1280x800`) and phone (`390x844` with touch), `#plain`, reduced motion, controls, drawing, the 404 page, readable HTML without scripts, metadata, self-hosted fonts and QR code |
| `npm run qr` | Renders the QR wall via `ENG.make` at four sizes and four positions and verifies `jsqr` reads `HTTPS://WARISUL.COM` |
| `npm run cost` | Measures the page's own CPU work per frame on a stubbed WebGL path |
| `npm run smooth` | Walks the page on the CPU path and lists slow frames, sheet jumps and label jumps |

**In a real browser** the console has `HZ`. `scrollTo(0, HZ.y(6.5))` goes to a position, `scrollTo(0, HZ.y(1, .6))` into the thousand, `HZ.tell()` prints the speed, `HZ.cpu` says whether the graphics card is off.
