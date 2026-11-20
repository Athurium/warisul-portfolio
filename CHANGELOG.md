# Changelog

All notable changes to warisul.com. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed
- Role title updated from **Chief Visionary Officer** to **Chief Vision Officer** across the hero, About timeline, metadata, JSON-LD, `public/llms.txt`, OG share image and docs.

## [2.1.0] — 2026-11-10

v2.1 puts the person back on the page, makes the site fast on phones, and
gives search engines an accurate picture of who this is.

### Added
- **Hero name moment** — the first view shows the full name ("SM Warisul
  Alam Rafin") and a status line ("● Currently Chief Visionary Officer at
  Orpheus, a software & AI studio", Orpheus linking to orpheusit.com); on
  scroll the name glides into the nav logo, "lam" collapsing to "A." on the
  way ("SM Warisul A. Rafin"), and the pitch takes over. One scrubbed,
  reversible motion, readable without JavaScript, static under reduced
  motion. The pitch ends with the workshop link, "Browse the workshop ↗"
  (projects.warisul.com), which becomes clickable and tabbable once the
  pitch is in.
- **About section** (`#about`), rebuilt from owner-approved copy: the intro
  (H2, bio, GitHub / LinkedIn / Blog) is vertically centred against the
  portrait, and the profile links are evenly spaced and centred horizontally
  on the title's text; a dated `// experience` timeline (Orpheus, Athurium, Job Notified,
  freelance; current roles first, `<time>` dates, a one-line tagline for each
  organisation, Orpheus and Athurium linked; current organisations get a filled
  terracotta dot and a stronger role line, past ones a ring); a `// under nda`
  block (`#about-nda`: "Client work stays under NDA.", one plain sentence, an
  "Ask what I can share →" link to `#contact`, and one decorative plate centred
  between its hairlines: an empty drawing area in the site's terracotta dither
  under a terracotta dimension line reading "Not shown · under NDA"; nothing
  about any engagement is repeated, nothing animates); `// built & running`
  with one grouped list led by the workshop row (projects.warisul.com, "every
  project I've started, shipped to unfinished", with a categories-only legend:
  shipped · beta · alpha · unfinished), then qwen-flash-next-arc-b580,
  athr-hub, bellionChat and lobehub-coolify (all names in mono), and the
  homelab (a gloss line, equal chips with Simple Icons marks from
  `src/lib/tool-icons.ts`, neutral node glyphs for Zoraxy and Beszel, and a
  "Tour the homelab ↗" link to mylab.warisul.com); a two-line `// stack`.
  Links to the owner's own sites (`*.warisul.com`, athurium.com) use
  `rel="noopener"` so analytics see the referral; third-party links keep
  `noopener noreferrer`. On phones
  the section follows one system: a single left edge, five type sizes, a fixed
  spacing scale, no rail or card chrome. Code-comment labels in JetBrains Mono,
  one subhead style, one link style; a warm mid-tone portrait plate in dark
  mode.
- **Horizon ground** — a static, dithered horizon behind the page in the
  site's own colours (derived from the existing tokens, calmer in dark mode):
  pure CSS at first paint and without JS, then a canvas painted once in idle
  time. Regenerate the CSS fallback with `scripts/ground/gen-horizon.mjs`.
- **Social share image** `public/og.png` (1200×630), generated from
  `scripts/og/`.
- **Structured data** as a JSON-LD graph: Person (Chief Visionary Officer,
  works for Orpheus, affiliated with Athurium), Organization (Athurium) and
  WebSite.
- **`DESIGN.md`** — the design system: colour tokens (light/dark, roles,
  contrast), type scale, layout, motion, layers, deliberate exceptions and a
  safe-change checklist.
- **`public/llms.txt`** — a plain-language map of the site for LLM-based
  assistants and crawlers ([llmstxt.org](https://llmstxt.org)).
- **`AGENTS.md`** — context and rules for coding agents working on the repo.
- **`CHANGELOG.md`** (this file).
- Smooth **back-to-top**: fades out, skips above the scroll acts, glides to
  the top; any wheel/touch/key cancels it.
- **New favicon set**: an Instrument Serif W with a terracotta caret bar
  below it (the code caret as a cursor) on an ink tile that flips to paper in
  dark mode. An adaptive 1.1 KB `favicon.svg`, a 32 px PNG, a 16 + 32 px
  `favicon.ico` and a 180 px `apple-touch-icon.png`, with a one-day cache in
  `_headers`. The generator lives in `scripts/icons/`.

### Changed
- **Search metadata**: title "SM Warisul Alam Rafin — CVO at Orpheus · AI
  Architect", a description that says who he is, current keywords; one `h1`
  (the name) and one `h2` per section; the fictional client demo is marked
  `data-nosnippet` so search snippets never quote it.
- **Section anchors** are English: `#software`, `#ai`, `#websites`,
  `#apps`, `#game`, `#how-it-works`, `#about`, `#contact`.
- **Navigation**: the logo is larger (26 px, 19.5 px on phones); the breadcrumb shows short labels on phones and is dropped at ≤ 400 px (Menu and the theme switch stay right-aligned); menu labels in
  sentence case; the nav backing is solid through the nav row.
- **Footer** keeps Email and Service status; GitHub, LinkedIn and Blog moved
  into About.
- **How it works, step 3**: new copy, "Then I hand it back to you." — "Built,
  tested and running, with the code, the data and the keys in your hands.";
  the panel is a calmer, earthier terracotta (`--accent-earth`,
  #a04a28 light / #8f4524 dark, in place of the bright #b5470b) with
  5.5 / 6.3:1 text contrast.
- **Phones scroll natively** — Lenis smooth scrolling now runs on desktop
  only.
- **Contrast and accessibility**: muted text darkened to ≥ 4.5:1 (new
  `--placeholder` and darkened code-number tokens), a single `:focus-visible`
  ring for keyboard users, 44 px touch targets that keep their drawn size, no
  lone last words in big headings.
- **Scroll acts** (software, AI, websites, apps) are CSS `position: sticky`
  stages instead of GSAP pins: each section is `100svh × (1 + --act-k)` tall
  (per-act `--act-k` 5.9 / 8 / 10 / 5.2, halved at ≤ 720 px) and scrubbed by a
  non-pinned ScrollTrigger. Reduced motion shows every act as a static stage.

### Performance
- Mobile Lighthouse (local): performance 56 → 95, LCP 8.0 s → ~1.7 s
  (uncompressed), accessibility 96 → 100, best practices 100, SEO 100.
- **Scroll layout shift fixed**: replacing the GSAP pins with CSS sticky
  stages (they toggled `position: fixed` and shifted the layout at every pin
  start/end) took the whole-page scroll CLS from ~7.9 to ~0.002, mobile
  Lighthouse from 88 to 95 and Total Blocking Time from ~440 to ~200 ms.
- The hero is painted on the first frame instead of waiting for the intro
  script (it used to be the LCP blocker).
- Section animations are set up one per task instead of in one ~700 ms block
  after hydration (`deferSetup`), and the page is measured once at boot
  instead of five times: un-pinned act triggers queue no refreshes of their
  own, and `primeTimeline` re-primes each scrubbed timeline on that one
  refresh.
- Cloudflare Turnstile loads only when the contact form opens.
- `public/_headers`: one-year immutable cache for `/_next/static/*` on
  Cloudflare Pages.

### Fixed
- Navigation and the hero could stay invisible on fast desktops after the
  intro timing changed.
- Opening a `#section` link directly landed far from the section (the
  browser jumped before the page had booted); it now re-lands after boot
  (acts land at their opening headline), and a visitor who already scrolled is
  not pulled back.
- Horizontal scrolling with reduced motion enabled: the page now has no
  horizontal overflow from 320 to 1440 px, with or without reduced motion.
- The menu could not scroll on short landscape phones, hiding the last links.
- Hero subline was empty without JavaScript.

### Removed
- The unused Coolify/Docker deployment files (`Dockerfile`,
  `docker-compose.yml`, `.dockerignore`, `DEPLOYMENT.md`); the site deploys
  on Cloudflare Pages.
- Outdated v1-era About copy and skills list; the German section names.
- The 438 KB auto-traced `public/assets/logo.svg` favicon.

## [2.0.0]

The v2 redesign: single-page architecture-sketchbook portfolio with four
pinned scroll acts (software, AI, websites, apps), an in-browser QuickDraw
CNN game, a three-panel "how it works" stack, a prompt-style contact flow
(Formgrid + Cloudflare Turnstile), dark mode, film grain and a back-to-top
button.
