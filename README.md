# portfolio-v2

A single-page portfolio in the style of an architecture sketchbook: warm
paper, ink text, one terracotta accent, editorial serif headlines — with
cinematic scroll choreography and a real in-browser neural network you can
play against while it guesses your drawings.

**Stack:** Next.js 15 (App Router) · TypeScript · GSAP ScrollTrigger ·
Lenis · plain CSS (`globals.css`, no Tailwind) · pure-JS QuickDraw CNN
(`src/lib/qd/`).

## Run it

```bash
npm install
npm run dev    # → http://localhost:3000  (binds 0.0.0.0 for LAN access)
npm run build  # production build
npm start      # serve the production build
```

## Deploy

The `prod` branch is the source of truth — anything there is deployment-ready.
Day-to-day work happens on `dev-alpha`; tested components are merged in via
pull request.

```bash
git checkout dev-alpha        # day-to-day
git checkout -b feat/something
# ... work, commit ...
git push -u origin feat/something
# open PR → dev-alpha → prod (after review)
```

## Sections

1. **Nav** — floating wordmark, section breadcrumb, fullscreen file-tree menu
2. **Hero** — char-flip intro + typewriter answer + scroll cue
3. **01 Software** (`#akt4`) — pinned exploded-view of an app's four layers
4. **02 AI** (`#akt3`) — pinned "Tab to accept" prompt that tokenises into
   chips, embedding matrix, attention arcs, feed-forward block, and emits
   the five use-case cards (autoregressive loop)
5. **03 Websites** (`#akt1`) — client chat message whose letters fly into a
   code editor, then a dark browser mock whose sunrise scrubs night → morning
6. **04 Apps** (`#akt5`) — pinned phone datasheet: push, offline, camera,
   location
7. **Drawing game** (`#spiel`) — real CNN (Quick, Draw!) running in the
   browser: stroke → 28×28 → conv/pool → softmax, with a live x-ray canvas
   of intermediate activations
8. **How it works** (`#ablauf`) — three sticky stacking panels
9. **Contact** (`#kontakt`) — three-stage form (prompt → form → confirmation)
   wired to Formgrid + Cloudflare Turnstile for bot protection
10. **Footer** — inside the finale, like the reference

## Accessibility & motion

`prefers-reduced-motion` is respected everywhere: no Lenis, no pinned scrub
timelines — every act renders as a finished static composition instead. The
drawing game works in both modes. Focus management is wired through the menu
toggle, the contact stage transitions, and the drawing game's canvas
activation. Touch targets meet the WCAG 2.5.5 44×44 px minimum on the main
navigation buttons.