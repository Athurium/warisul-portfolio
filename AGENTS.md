# AGENTS.md

Context for coding agents working on this repo (warisul.com). Read this,
then [DESIGN.md](DESIGN.md) for the visual system and [README.md](README.md)
for the human-facing overview.

## What this is

Single-page personal site of **SM Warisul Alam Rafin** (Chief Visionary
Officer at Orpheus, founder of Athurium). Next.js 15 App Router with
`output: "export"` (static, no server), React 19, TypeScript, GSAP +
ScrollTrigger, Lenis (desktop only), plain CSS in `src/app/globals.css`.
Hosted on **Cloudflare Pages** (project `portfolio-v2`, production branch
`prod`). There is no Docker/Coolify deploy — don't add one.

## Commands

```bash
npm run dev                  # http://localhost:3000  (add -- -H 0.0.0.0 for LAN)
npx tsc --noEmit             # type-check
npx next lint                # lint (deprecated in Next 16; still the project's lint)
npm run build                # static export → ./out  (there is no `npm start`)
node scripts/ground/gen-horizon.mjs --check   # horizon CSS fallback in sync
python3 -m http.server -d out 3000            # preview a build
```

**Never run two `next build`s in the same checkout at once** — they corrupt
`.next/` and `out/`. Parallel agents: split work by file, let only one lane
build, or work in separate checkouts.

## Architecture rules (don't regress these)

- **No GSAP `pin: true`.** The four acts (`SoftwareSolutions`, `AiSolutions`,
  `Websites`, `AppDev`) are CSS `position: sticky` stages: section height =
  `100svh × (1 + --act-k)` (per-act `--act-k` in `globals.css`, halved at
  ≤720 px), a non-pinned scrubbed ScrollTrigger with `trigger: section`, and
  `onRefresh: primeTimeline` (from `src/lib/setup.ts`). GSAP pins toggled
  `position: fixed` and produced a field CLS of ~7.9; sticky gives ~0.002.
- **Staggered setup:** act components wrap their effect in
  `useEffect(() => deferSetup(() => { … }), [])` (`src/lib/setup.ts`).
  `Providers.tsx` boots (`ScrollTrigger.sort()` + one `refresh()`, then
  `body.booted` and `window` event `site:booted`) after fonts and all
  deferred setups. Sections added via `next/dynamic`/Suspense must not rely
  on `setupsSettled()`.
- **Hero:** 160svh section with a sticky stage; the big name glides into the
  nav brand (FLIP measured at runtime — the hero name and `.brand__text` must
  render the same final string). First paint: inline head script sets
  `html.hero-wait`; `Hero.tsx` adds `hero-go`; `hero-late` after 700 ms shows
  everything by CSS. The name is the LCP element — never hide it with
  opacity 0.
- **Section links:** `Nav.tsx` `linkTo()` lands acts at their opening
  headline and re-lands the URL hash after `site:booted`.
- **Lenis** only on non-touch devices without reduced motion; everything must
  work with native scrolling (`getLenis()` may return null).
- **Ground** (`GroundLayer.tsx`): pure-CSS dithered horizon at first paint /
  no-JS, then a canvas painted once in idle slices. Colours come from
  `--h-*` tokens (color-mix of existing tokens). If you change its falloff or
  intensities, update `scripts/ground/gen-horizon.mjs` identically and run
  `--write`.
- **Reduced motion** = fully static page (no Lenis, no scrubs, no glide,
  instant back-to-top). Keep `body.reduced` overrides working and the page
  free of horizontal overflow at 360–1440 px.
- **Turnstile** is injected only when the contact form opens.

## Budgets & checks before you hand back

- Lighthouse mobile (local, `python3 -m http.server` on `out/`): performance
  ≥ 95, accessibility 100, best practices 100, SEO 100, CLS 0. Desktop 100.
- Scroll CLS (wheel-scroll the whole page with a `layout-shift`
  PerformanceObserver): < 0.01.
- Text contrast ≥ 4.5:1 in **both** themes (≥ 3:1 for large display text),
  including over the horizon ground. 44 px touch targets. One visible
  `:focus-visible` ring.
- No horizontal overflow at 360 / 390 / 768 / 1440, with and without reduced
  motion.
- After visual changes, screenshot 1440×900 and 390×844 in light and dark.

## Content rules

- **Facts only** — from the owner, his GitHub profile README / repos, or
  orpheusit.com. No invented numbers, clients, dates or testimonials. Client
  and employer work is under NDA: don't describe client projects.
- Visible name: **"SM Warisul A. Rafin"** (nav, footer, hero end state);
  full name **"SM Warisul Alam Rafin"** in the hero first view, metadata and
  JSON-LD. Title: **"Chief Visionary Officer"** (CVO).
- English only (identifiers, classes, ids, comments). Section ids:
  `#hero #software #ai #websites #apps #game #how-it-works #about #contact`.
- Menu and labels in sentence case. External links get `↗` and
  `target="_blank"`; third-party sites get `rel="noopener noreferrer"`, the
  owner's own sites (`*.warisul.com` subdomains and athurium.com) get
  `rel="noopener"` only (so his analytics see referrals from warisul.com).
- Names stay distinct: **workshop** = https://projects.warisul.com (all his
  projects, shipped to unfinished, incl. Athurium products; hero link
  "Browse the workshop ↗" + the lead row in About); **Athurium** — "a product
  lab" → https://athurium.com; **homelab** — "Tour the homelab ↗" →
  https://mylab.warisul.com. The owner is bringing these online; before
  tagging a release check each one serves real content (wildcard DNS makes
  `*.warisul.com` resolve even when nothing is there) and tell the owner about
  any that are still dead instead of shipping a dead link.

## Where things live

| Path | What |
|---|---|
| `src/app/layout.tsx` | metadata, JSON-LD graph, fonts, head scripts, global layers |
| `src/app/globals.css` | all styles; tokens at the top (`:root`, `[data-theme="dark"]`) |
| `src/components/*` | one component per section + Nav, Footer, BackToTop, GroundLayer, NoiseLayer, Providers, ThemeToggle |
| `src/lib/setup.ts` | `deferSetup`, `setupsSettled`, `primeTimeline` |
| `src/lib/motion.ts`, `gsap.ts`, `theme.ts` | motion helpers, GSAP registration, theme |
| `src/lib/qd/` | QuickDraw CNN (model loaded on demand) |
| `scripts/og/`, `scripts/ground/` | share-image and horizon generators (READMEs inside) |
| `public/_headers` | Cloudflare Pages cache headers |
| `public/llms.txt` | site map for LLMs (llmstxt.org); keep roles, dates and links in sync with About/JSON-LD |
| `.agents/skills/` | design skills — **git-ignored, installed per machine** (`npx skills add https://github.com/pbakaus/impeccable --skill impeccable -a opencode -y`, `npx skills add https://github.com/Leonxlnx/taste-skill --skill design-taste-frontend -a opencode -y`): `impeccable` (critique/audit/polish/animate/document guides + detector) and `design-taste-frontend` (rules + checkers). Use them for UI work when present. |
| `DESIGN.md`, `.impeccable/design.json` | design system (keep in sync when tokens change; frontmatter must stay valid YAML) |
| `CHANGELOG.md` | Keep a Changelog; add entries under the unreleased version |

## Git & release

- Branches (merge commits): releases are cut as `release/vX.Y.Z` from
  `prod`, reviewed on their own Cloudflare Pages preview and PR'd straight
  into `prod`; day-to-day feature branches go into `dev-alpha` (pre-prod).
  After each release, fast-forward `dev-alpha` to `prod`. Every push gets a
  preview (`<branch>.portfolio-v2-cu3.pages.dev`, sent with
  `x-robots-tag: noindex`, so Lighthouse SEO reads ~69 there — expected);
  `prod` deploys warisul.com.
- Versioning: SemVer in `package.json`; tag releases `vX.Y.Z` on the `prod`
  merge commit and publish a GitHub release from the matching
  `CHANGELOG.md` section.
- Don't commit, push, tag or deploy unless the owner asks.
