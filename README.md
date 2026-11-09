# portfolio-v2

Personal site of **SM Warisul Alam Rafin** — Chief Visionary Officer at
Orpheus, founder of Athurium — live at **https://warisul.com**.

A single page in the style of an architecture sketchbook: warm paper (or
near-black ink in dark mode), one terracotta accent, editorial serif
headlines, a code-comment voice. Four scroll "acts" (CSS sticky stages) demonstrate
software, AI, websites and apps; a real in-browser neural network guesses
your drawings; a static dithered horizon and a film grain give the page its
texture.

**Stack:** Next.js 15 (App Router, static export) · React 19 · TypeScript ·
GSAP + ScrollTrigger · Lenis (desktop only) · plain CSS in
`src/app/globals.css` (no Tailwind) · pure-JS QuickDraw CNN (`src/lib/qd/`)
· Formgrid + Cloudflare Turnstile for the contact form · hosted on
**Cloudflare Pages**.

Design system (tokens, type, motion, layers, deliberate exceptions):
**[DESIGN.md](DESIGN.md)**.

## Run it

```bash
npm install
npm run dev                 # http://localhost:3000
npm run dev -- -H 0.0.0.0   # same, reachable from other devices on the LAN
npm run build               # static export → ./out
npm run lint                # next lint (deprecated in Next 16 — migrate to the ESLint CLI)
```

`output: "export"` (see `next.config.ts`, also `trailingSlash: true`) makes
the build a fully prerendered static site — there is no Node server and no
`npm start`. To preview a production build: `npx serve out` or
`python3 -m http.server -d out`.

## Deploy — Cloudflare Pages

The site is a Cloudflare Pages project (`portfolio-v2`) connected to this
GitHub repo through the Pages Git integration (no wrangler, no GitHub
Actions):

| Setting | Value |
|---|---|
| Production branch | `prod` → https://warisul.com |
| Preview deployments | every other branch / PR → `<branch>.portfolio-v2-cu3.pages.dev` (served with `x-robots-tag: noindex`) |
| Build command | `npm run build` |
| Output directory | `out` |
| Environment variables | none |

Branch flow (merge commits, history preserved; every push gets a Cloudflare
Pages preview and check run):
- **Releases:** cut `release/vX.Y.Z` from **`prod`**, review it on its own
  preview, PR it straight into **`prod`**, then tag `vX.Y.Z` on the merge
  commit and publish the GitHub release from `CHANGELOG.md`.
- **Day-to-day work:** feature branches → PR into **`dev-alpha`** (pre-prod).
  After every release, fast-forward `dev-alpha` to `prod` so it never goes
  stale.

**Headers:** `public/_headers` (copied into `out/` by the export) gives
`/_next/static/*` a one-year `immutable` cache; HTML keeps the Pages default
(`max-age=0, must-revalidate`) so deploys show up immediately.

**Dashboard settings (not in the repo):**
- `www.warisul.com` → `warisul.com`: a 301 *Redirect Rule* in the Cloudflare
  dashboard (Pages `_redirects` cannot match on hostname).
- Scrape Shield → *Email Address Obfuscation* should stay **off**: it injects
  a render-blocking script because of the footer's `mailto:` link.

## SEO surface

- **Metadata** (`src/app/layout.tsx`): title "SM Warisul Alam Rafin — CVO at
  Orpheus · AI Architect", description, canonical `https://warisul.com/`,
  Open Graph + Twitter card with `/og.png` (1200×630), robots/googleBot,
  theme-color (light + dark), keywords.
- **JSON-LD `@graph`**: `Person` (`#person`; jobTitle Chief Visionary
  Officer, `worksFor` Orpheus, `affiliation` Athurium, `knowsAbout`,
  `sameAs` GitHub / LinkedIn / blog, image `/ppic.png`), `Organization`
  Athurium (founder → person, `url` https://athurium.com/) and
  `WebSite`.
- **Headings**: one `h1` (the name in the hero), one `h2` per section (the
  four act titles, game, how-it-works panels, About), `h3` labels inside About.
- **`data-nosnippet`** on the fictional client demo inside the Websites act,
  so search snippets never quote the mock company.
- `src/app/robots.ts` / `sitemap.ts` (`dynamic = "force-static"`): allow all,
  single URL `https://warisul.com/`.
- **Social image**: `public/og.png`, rendered from `scripts/og/og.html` with
  headless Chromium (see `scripts/og/README.md`).

## Page structure

| # | Section | Component | Notes |
|---|---|---|---|
| — | Nav | `Nav.tsx` | brand top-left, section breadcrumb (short labels ≤ 680 px, hidden ≤ 400 px), theme toggle, full-screen menu |
| 1 | Hero (`#hero`) | `Hero.tsx` | 160svh section with a sticky stage: the full name ("SM Warisul Alam Rafin") + a "Currently Chief Visionary Officer at Orpheus ↗" line, then on scroll the name glides into the nav brand ("lam" collapses to "A.") and the pitch ("Your idea. Your language. Your rules." + typed `//` line, subline and a "Browse the workshop ↗" link to projects.warisul.com) comes in |
| 2 | 01 Software (`#software`) | `SoftwareSolutions.tsx` | sticky-stage exploded view of an app's layers |
| 3 | 02 AI (`#ai`) | `AiSolutions.tsx` | sticky-stage prompt → tokens, embeddings, attention, feed-forward, use-case cards |
| 4 | 03 Websites (`#websites`) | `Websites.tsx` | client chat → code editor → browser mock whose sunrise scrubs night → morning |
| 5 | 04 Apps (`#apps`) | `AppDev.tsx` | sticky-stage phone datasheet: push, offline, camera, location |
| 6 | Game (`#game`) | `DrawingGame.tsx` | QuickDraw CNN in the browser (28×28 → conv/pool → softmax) with a live activation x-ray; model loaded on demand |
| 7 | How it works (`#how-it-works`) | `HowItWorks.tsx` | three sticky stacking panels |
| 8 | About (`#about`) | `About.tsx` | static server component: bio + GitHub / LinkedIn / Blog, dated `// experience`, `// under nda`, `// built & running` (workshop lead row → projects.warisul.com, repos, "Tour the homelab ↗" → mylab.warisul.com), `// stack` |
| 9 | Contact (`#contact`) | `Contact.tsx` + `Footer.tsx` | prompt → form → confirmation via Formgrid; Turnstile script loaded only when the form opens; footer: Email + Service Status (status.athr.app) |
| — | Back to top | `BackToTop.tsx` | fade → skip above the scroll acts → glide to the top; cancelled by wheel/touch/keys |
| — | Ground | `GroundLayer.tsx` | static horizon: pure-CSS dither at first paint / without JS, then a canvas painted once in short idle-time slices (no long task); repainted only on theme or real width change |
| — | Grain | `NoiseLayer.tsx` | full-screen film-grain canvas above everything (`pointer-events: none`) |

## How the page boots (performance notes)

Measured locally with Lighthouse mobile: performance ~95, accessibility 100,
best practices 100, SEO 100, CLS 0; scroll CLS (wheel-scrolling the whole
page) ~0.002. Keep it there.

- **Sticky act stages, no GSAP pins**: each act section is
  `100svh × (1 + --act-k)` tall (per-act `--act-k` in `globals.css`, halved at
  ≤ 720 px) with a `position: sticky` stage and a non-pinned scrubbed
  ScrollTrigger (`trigger: section`, `onRefresh: primeTimeline` from
  `src/lib/setup.ts`). GSAP pins toggled `position: fixed` and logged a scroll
  CLS of ~7.9; sticky gives ~0.002. Don't reintroduce `pin: true`.

- **Hero first paint**: the name is server-rendered and painted on the first
  frame (it's the LCP element). A tiny head script in `layout.tsx` adds
  `html.hero-wait`; `Hero.tsx` adds `hero-go` when its intro starts, and if
  that hasn't happened within 700 ms the script adds `hero-late` so CSS shows
  everything without waiting for JS.
- **Staggered section setup** (`src/lib/setup.ts`): the act components wrap
  their GSAP/ScrollTrigger setup in `deferSetup()`, which runs them in page
  order across a few tasks instead of one long block after hydration.
  `Providers.tsx` boots (`ScrollTrigger.sort()` + one `refresh()`, then
  `body.booted` and the `site:booted` event) only after fonts and all
  deferred setups are done. A section added later via `next/dynamic` /
  Suspense must not rely on `setupsSettled()`.
- **Section links**: the browser's native `#hash` jump happens before the
  page has booted, so `Nav.tsx` re-lands the URL hash (or a link clicked before
  boot) on `site:booted`; user scrolling before boot cancels that.
- **Lenis** smooth scrolling runs on desktop only; touch devices scroll
  natively (and reduced motion disables it everywhere).
- **Turnstile** is injected on demand when the contact form opens, not on
  page load.
- `next.config.ts` has `productionBrowserSourceMaps: false`; images are
  `unoptimized` (static export).

## Accessibility & motion

`prefers-reduced-motion` gives a fully static page: no Lenis, no scrubs
(every act renders its finished composition as a static stage), no hero glide (the
name, position and pitch stack; the nav brand appears once the name has
scrolled away), back-to-top jumps instantly. The page has no horizontal
overflow at 360–1440 px with or without reduced motion. Small text keeps
≥ 4.5:1 contrast in both themes, including over the horizon ground. Focus
is managed for the menu, the contact stages and the drawing game.

## Scripts & assets

| Path | Purpose |
|---|---|
| `scripts/og/` | `og.html` template + `shrink.py` → `public/og.png` (README inside) |
| `scripts/ground/gen-horizon.mjs` | generates the CSS fallback rings of the horizon into `globals.css` (`--write`, `--check`); README inside |
| `public/_headers` | Cloudflare Pages cache headers |
| `public/llms.txt` | plain-language site map for LLMs (llmstxt.org); keep in sync with About / JSON-LD |
| `public/ppic.png` | portrait (About, JSON-LD) |
| `scripts/icons/` | generator for the favicon set (F1b: W with a caret bar): SVG, PNG, ICO → `public/favicon*`, `public/apple-touch-icon.png` (README inside) |
| `public/favicon.svg` (+ `favicon-32.png`, `favicon.ico`, `apple-touch-icon.png`) | favicon set, adaptive light/dark |

See `public/README.md` for what each public asset is.

## Agent tooling (optional)

Two design skills were used while building v2 with OpenCode:
**impeccable** (critique / animate / document guides and a design detector)
and **design-taste-frontend** (layout, motion and performance rules). They
live in the git-ignored `.agents/skills/` and are installed per machine — see
`AGENTS.md` for the commands. Neither is needed to build or deploy the site.
