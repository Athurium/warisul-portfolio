# AGENTS.md

Rules for coding agents working on **Warisul's Portfolio v3.0.0** (codename Horizon), the site that will replace the current warisul.com. For the stack, file structure, deployment plan and current status, read the [README](README.md) first.

## Setup

Use the Node version in `.node-version`. On the owner's server it is in `/opt/node-v26.15.1/bin`, and the system `node` is older, so put that folder first in `PATH`.

```bash
npm ci
npm run dev       # http://localhost:4321
npm run check     # types, lint and formatting
npm run build     # static site in dist/
npm run format    # fix formatting
```

`npm run check` and `npm run build` must pass before you hand work back. GitHub runs both, and `npm test`, on every pull request except those that only change Markdown files or `docs/`. Pushes to `release/v3.0.0` run only the check and build.

## Where things live

| To change | Go to |
|---|---|
| Name, jobs, links, most texts | `src/data/facts.js` |
| Other words, scrolling and controls | `src/engine/page.js` |
| Scenes, camera and time of day | `src/engine/world.js` |
| Styles | `src/styles/page.css` |
| Page shell and script order | `src/pages/index.astro` |
| Shared head tags, share image, fonts CSS, JSON-LD | `src/layouts/Base.astro` and `src/lib/seo.ts` |
| Readable text without scripts | `src/components/Readable.astro` and `src/styles/readable.css` |
| What's new page (`/changelog`) | `src/pages/changelog.astro` |
| Self-hosted fonts | `src/styles/fonts.css` and `public/fonts/` |
| `robots.txt`, `sitemap.xml`, `llms.txt`, cache headers | `src/pages/robots.txt.ts`, `src/pages/sitemap.xml.ts`, `public/llms.txt`, `public/_headers` |
| Cloudflare Workers preview | `wrangler.jsonc` (serves `dist/`, 404 page) and `public/_headers` (`workers.dev` noindex) |
| 404 page words and controls | `src/404/page.js` |
| 404 page scenes, places and ending | `src/404/world.js` |
| 404 page drawing | `src/404/engine.js` |
| 404 page styles | `src/styles/404.css` |
| 404 page shell, title and script order | `src/pages/404.astro` |

The 404 page ("The little world") is kept apart from the main page. `src/404/engine.js` is intentionally a separate copy of `src/engine/engine.js` (not shared): it has additions the main page does not use, such as a separate sky-glow height (`hc`), a fading crescent moon, staggered water glints, `G.stars`, and stars drawn with `TR`. Sharing one file would change the main page. The 404 page's design is locked; the files in `src/404/` and `src/styles/404.css` are verbatim copies and are excluded from Biome.

[docs/code.md](docs/code.md) has the full map and explains how the animation works. Never edit `dist/`.

## Working rules

- **Git:** the default branch is `release/v3.0.0`. Branch from it (`feat/…`, `fix/…`, `docs/…`, `build/…`), open a pull request back into it, and merge with a merge commit. Don't commit, push, merge, tag or deploy unless the owner asked for it.
- **Leave alone:** `prod` is the live site, and `v2.x` keeps its current design.
- **Packages:** pin exact versions and use the latest stable release. Don't add a dependency without asking. There is no UI framework, CSS framework or animation library, on purpose.
- **Public text:** never write a bare `@name` in commits, issues or pull requests, because GitHub notifies whoever has that name. Put package names in backticks.
- **Docs:** update them in the same pull request that makes them wrong.

## Design rules

1. One sheet of land becomes every scene. A new scene is a new shape for that sheet, not a new object with its own look.
2. Every scene change is a morph. No cuts, except the short fade when a visitor jumps far with "See all".
3. The page must stay smooth. The owner has complained about stutter before.
4. The two ways of drawing must match: `gl.js` (with a graphics card) and `engine.js` (without). Change both.
5. The QR code is real. It must read as `HTTPS://WARISUL.COM` at every size.
6. With reduced motion turned on, the page shows still pictures and jumps instead of gliding. Keep that working.
7. The pillar (or vase), the key, the four project cards, the "What I work with" list and the particle blob were rejected. Don't bring them back.

Ask the owner before changing how the page looks. [docs/decisions.md](docs/decisions.md) has what was chosen, what was rejected and why.

## Content rules

- Facts only, from the owner or `src/data/facts.js`. Don't invent clients, numbers, dates or claims.
- Never add client names or project details. Made-up demo content must stay clearly made up, such as example.com.
- The full name is "SM Warisul Alam Rafin", the short one is "SM Warisul A. Rafin", and the title is "Chief Vision Officer".
- Write in plain English, with headings in sentence case.

## Checking drawing changes

After `npm run build`, run the automated checks:

```bash
npm test          # Playwright browser suite against dist/ (Chromium, desktop + phone)
npm run qr        # CPU-path QR check across four sizes and positions
npm run cost      # CPU work per frame on the stubbed WebGL path
npm run smooth    # Walks the page to flag slow frames and sheet/word jumps
```

A person still needs to check:

- on a real graphics card (CI and headless checks use software WebGL)
- on a real phone
- scanning the QR code from the screen with a phone camera (if you can't, say in the pull request that it wasn't scanned)

## Known traps

- **Types can pass without checking.** `tsc` skips `.astro` files unless the content mapper is registered in `tsconfig.json` and the command has `--runExternalCode`. Keep both. `astro check` doesn't support TypeScript 7.
- **The dev server can keep running.** When an agent starts `astro dev`, it may go into the background by itself. Stop it when you finish.
- **One build per folder at a time.** Use separate worktrees for parallel work.
- **Script order matters.** The engine files share `window.W`, `window.ENG` and `window.WORLD`, and load in the order set in `index.astro`. Biome doesn't check them. The 404 page loads `engine`, `world`, `page` in that order from `src/pages/404.astro`.
- **The readable fallback shares the engine's section IDs on purpose.** `src/components/Readable.astro` fills `<main>` with text for visitors without scripts, built from `facts.js`, and reuses the section IDs (`hello`, `soft`, `ai`, `web`, `apps`, `game`, `how`, `about`, `nda`, `shelf`, `talk`) so `#anchor` links work without scripts. `src/engine/page.js` replaces `<main>` when scripts run. Don't add anything to `<main>` the engine needs.
- **Fonts and copied assets are verbatim.** `public/fonts/` holds the four `.woff2` files; `src/styles/fonts.css` declares them and is inlined into every page (no Google Fonts links). `public/ppic.png` is copied from the current site, while the Horizon v3 icons (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-*.png`), `site.webmanifest`, and the share image (`og.png`) are verbatim Horizon v3 assets and should not be reformatted; `public/*.svg` is excluded from Biome.
- **The 404 ending matches the opening hills.** If the opening hills of the main page change, change `DEF` and `land` in `src/404/world.js` too, or the flock at the end of the 404 page no longer matches the main page.
- **Whitespace matters in `index.astro`.** `page.js` uses `firstChild` in places.
- **Story position is not scroll distance.** `pos` runs from 0 to 11. The `many` part sits at position 1.999999 and has its own counter, `s.many`.
- **Depth restarts.** After position 2.765, depth values count from a new start (`SPL` and `SHF` in `world.js`).
- **The blocks beside the QR code shrink on purpose.** Larger ones stop scanners from reading it.
- **The drawing game fails quietly** if the two `qd_` files are missing from `public/`.
- **Job dates live in two places:** `W.jobs` and `W.end` in `facts.js` (driving dynamic "present" dates across `facts.js`, `world.js`, and `page.js`) and `JB` in `world.js`.
- **`wrangler.jsonc` is preview-only.** It serves `dist/` as static assets with `not_found_handling: "404-page"` and has no routes, so `warisul.com` stays on Cloudflare Pages until launch. Workers Static Assets rejects `https://*.workers.dev/*` in `_headers` because a rule may only have one `*`; the rule uses `https://:worker.:account.workers.dev/*` instead.

## More to read

- [docs/scenes.md](docs/scenes.md): every scene and what visitors can do
- [docs/resources.md](docs/resources.md): credits, licences and outside links
- [docs/launch.md](docs/launch.md): what is untested or unfinished
