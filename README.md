# portfolio-v2

A single-page portfolio in the style of an architecture sketchbook: warm
paper, ink text, one terracotta accent, editorial serif headlines — with
cinematic scroll choreography, a real in-browser neural network you can
play against while it guesses your drawings, and a film-grain overlay
tied to the page's own time signal.

**Stack:** Next.js 15 (App Router, `output: "export"`) · TypeScript · GSAP
ScrollTrigger · Lenis · plain CSS (`globals.css`, no Tailwind) · pure-JS
QuickDraw CNN (`src/lib/qd/`) · Cloudflare Turnstile + Formgrid for the
contact form.

## Run it

```bash
npm install
npm run dev    # → http://localhost:3000  (binds 0.0.0.0 for LAN access)
npm run build  # production static export → ./out
npm run lint   # ESLint (next lint — deprecated in Next 16; migrate to ESLint CLI)
```

`output: "export"` means the production build is a fully prerendered
static site — no Node server, no `npm start`. The `start` script was
removed on purpose.

## Deploy

The `prod` branch is the source of truth for deploys. Day-to-day work
happens on `dev-alpha`; tested changes are merged in via pull request
(merge commit, preserves history).

The site is deployed via the **Cloudflare Pages dashboard** (no wrangler
CLI). The dashboard is connected to the GitHub repo, so every push to
`prod` triggers a build:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Build output directory | `out` |
| Compatibility flags | (none — static export) |
| Environment variables | (none) |

```bash
git checkout dev-alpha        # day-to-day
git checkout -b feat/something
# ... work, commit ...
git push -u origin feat/something
# open PR → dev-alpha → prod (after review); merge commit
```

## SEO surface

The site ships with a full SEO surface designed for the static export:

- **Metadata API** in `src/app/layout.tsx` — `metadataBase`, title,
  description, canonical, Open Graph, Twitter Card, robots (with
  `googleBot` sub-config), authors/creator/publisher, theme-color
  (light + dark), category, keywords, icons.
- **JSON-LD `Person` schema** rendered in `<body>` — name, jobTitle,
  `knowsAbout` (17 skills), `sameAs` (GitHub + LinkedIn), `image`
  pointing at `/ppic.png` for the Knowledge Graph.
- **`src/app/robots.ts`** — `MetadataRoute.Robots` allowing all
  crawlers, with a sitemap reference. Both this and `sitemap.ts`
  export `dynamic = "force-static"` for `output: "export"`
  compatibility.
- **`src/app/sitemap.ts`** — `MetadataRoute.Sitemap` with a single
  entry for `/`.
- **`public/assets/logo.svg`** — favicon (sourced from the v1 repo).
- **`public/ppic.png`** — portrait (sourced from the v1 repo).

Outstanding (documented in `public/README.md`): `og.png` (1200×630) and
`apple-touch-icon.png` (180×180) for full social previews and iOS
home-screen pinning. The Metadata entries for those are deliberately
omitted so the build doesn't 404 them.

## Sections

1. **Nav** — floating wordmark, section breadcrumb, fullscreen file-tree
   menu. Includes a **Blog** link (external, `blog.warisul.com`) in the
   overlay menu and in the footer.
2. **NoiseLayer** — full-viewport canvas with a 128×128 monochrome noise
   tile regenerated ~12.5 times per second, pattern-filled and
   randomly offset each frame so the grain crawls. Multiplied at 2.5%
   opacity. Sits at `z-index: 9999` above everything, `pointer-events:
   none` so it never blocks interaction.
3. **Hero** — char-flip intro + typewriter answer + scroll cue
4. **01 Software** (`#akt4`) — pinned exploded-view of an app's four layers
5. **02 AI** (`#akt3`) — pinned "Tab to accept" prompt that tokenises into
   chips, embedding matrix, attention arcs, feed-forward block, and emits
   the five use-case cards (autoregressive loop)
6. **03 Websites** (`#akt1`) — client chat message whose letters fly into a
   code editor, then a dark browser mock whose sunrise scrubs night → morning
7. **04 Apps** (`#akt5`) — pinned phone datasheet: push, offline, camera,
   location
8. **Drawing game** (`#spiel`) — real CNN (Quick, Draw!) running in the
   browser: stroke → 28×28 → conv/pool → softmax, with a live x-ray canvas
   of intermediate activations
9. **How it works** (`#ablauf`) — three sticky stacking panels
10. **Contact** (`#kontakt`) — three-stage form (prompt → form → confirmation)
    wired to Formgrid + Cloudflare Turnstile for bot protection
11. **Footer** — inside the finale, like the reference. Email, GitHub,
    LinkedIn, Blog links.

The four pinned acts (Software, AI, Websites, Apps) each render a master
timeline inside `gsap.context()` for clean teardown, with a
`ScrollTrigger` that pins the section and scrubs the timeline. On
`max-width: 720px` the END distance is halved so a single swipe covers
~3% of the act — ~55–60 swipes total across the four acts.

## Accessibility & motion

`prefers-reduced-motion` is respected everywhere: no Lenis, no pinned scrub
timelines — every act renders as a finished static composition instead. The
drawing game works in both modes. Focus management is wired through the menu
toggle, the contact stage transitions, and the drawing game's canvas
activation. Touch targets meet the WCAG 2.5.5 44×44 px minimum on the main
navigation buttons.

## Repository

- **`prod`** — deployment source of truth
- **`dev-alpha`** — day-to-day work
- **Codemap** — `codemap.md` (root) and one per subdirectory under
  `src/`. Generated by the `codemap` skill from current source. Not
  committed; regenerate locally with `node
  ~/.config/opencode/skills/codemap/scripts/codemap.mjs update`.
- **`AGENTS.md`** — repo-root agent-context note (auto-loaded by
  OpenCode on every session). Not committed; regenerate or ignore.
