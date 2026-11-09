---
name: Portfolio — SM Warisul A. Rafin
description: '"The translation machine": warm paper, ink and one terracotta accent, like an architecture studio''s technical drawings; an editorial serif over a code persona.'
colors:
  accent: "#b5470b"
  accent-dark: "#e07a3f"
  accent-earth: "#a04a28"
  accent-earth-dark: "#8f4524"
  accent-on-dark: "#e28a4f"
  ochre: "#a3780a"
  ochre-dark: "#d6a43c"
  bg: "#ebeae8"
  bg-dark: "#161513"
  panel: "#ffffff"
  panel-dark: "#201e1b"
  panel-2: "#f6f4f0"
  panel-2-dark: "#1b1a17"
  screen: "#f7f5f1"
  screen-dark: "#1b1a17"
  map: "#efece6"
  map-dark: "#24221e"
  stack-2: "#161513"
  stack-2-dark: "#27241f"
  fg: "#161513"
  fg-dark: "#ece9e3"
  fg-dim: "#44413c"
  fg-dim-dark: "#c8c3ba"
  muted: "#66615a"
  muted-dark: "#a29c92"
  muted-2: "#9b958c"
  muted-2-dark: "#6f6a62"
  placeholder: "#66615a"
  placeholder-dark: "#a29c92"
  fg-code: "#6b665d"
  fg-code-dark: "#a29c92"
  ink: "#161513"
  ink-dark: "#ece9e3"
  on-ink: "#faf9f7"
  on-ink-dark: "#161513"
  ink-hover: "#000000"
  ink-hover-dark: "#ffffff"
  on-dark: "#faf9f7"
  on-accent: "#fdf3ea"
  line: "rgba(22, 21, 19, .16)"
  line-dark: "rgba(236, 233, 227, .14)"
  line-2: "rgba(22, 21, 19, .09)"
  line-2-dark: "rgba(236, 233, 227, .08)"
  ok: "#188038"
  ok-dark: "#5cbf7a"
  danger: "#c0392b"
  danger-dark: "#e5604f"
  tok-comment: "#9b958c"
  tok-comment-dark: "#7d776d"
  tok-kw: "#b5470b"
  tok-kw-dark: "#e07a3f"
  tok-fn: "#161513"
  tok-fn-dark: "#ece9e3"
  tok-str: "#5f7036"
  tok-str-dark: "#a9bb78"
  tok-num: "#8a6508"
  tok-num-dark: "#d6a43c"
  tok-var: "#2e2c28"
  tok-var-dark: "#d9d4cb"
  tok-punc: "#8d867c"
  tok-punc-dark: "#948d83"
  tok-op: "#b5470b"
  tok-op-dark: "#e07a3f"
typography:
  display:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(2.6rem, 7.6vw, 5.6rem)"
    fontWeight: 400
    lineHeight: 1.04
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(2.3rem, 5.4vw, 4rem)"
    fontWeight: 400
    lineHeight: 1.04
    letterSpacing: "-0.012em"
  title:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(1.7rem, 3.2vw, 2.3rem)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "15.5px"
    fontWeight: 400
    lineHeight: 1.68
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 600
    lineHeight: 1.7
    letterSpacing: "0.22em"
  code-line:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "clamp(1rem, 2.2vw, 1.5rem)"
    fontWeight: 400
    letterSpacing: "-0.01em"
  mono-small:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.7
rounded:
  sm: "6px"
  md: "12px"
  lg: "16px"
  panel: "30px"
  full: "50%"
spacing:
  gutter: "6vw"
  nav-h: "58px"
  nav-top: "14px"
  stage-gap: "clamp(64px, 12vh, 120px)"
components:
  button-send:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-ink}"
    rounded: "{rounded.md}"
    padding: "12px 24px"
  button-send-hover:
    backgroundColor: "{colors.ink-hover}"
  button-ghost:
    textColor: "{colors.muted}"
    rounded: "{rounded.md}"
    padding: "12px 24px"
  field:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
  panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.lg}"
  stack-panel-ink:
    backgroundColor: "{colors.stack-2}"
    textColor: "{colors.on-ink}"
    rounded: "{rounded.panel}"
  totop:
    textColor: "{colors.fg-dim}"
    rounded: "{rounded.full}"
    size: "44px"
---

# Design System: Portfolio — SM Warisul A. Rafin

## Overview

**Creative North Star: "The Translation Machine"**

An architecture-sketchbook page: warm paper (`--bg`), near-black ink, and exactly one terracotta accent, with ochre reserved for data. Instrument Serif carries every headline at large, calm sizes; Inter does the reading; JetBrains Mono is the persona of the machine that "translates" ideas into systems (the typed hero line, spec lists, field labels). Dark mode is the same studio after hours: ink paper, warm light type, a brighter terracotta. It is never a different brand.

The page is one long, mostly empty, slowly paced scroll. Four scroll acts (software, AI, websites, apps), each a tall section with a sticky stage, play scrubbed demonstrations; static sections (About, Contact) are quiet reading. Depth is soft, long, ambient shadows and one fixed, static dithered "horizon" ground; there are no gradients on text, no glass cards, no decorative motion.

**Key Characteristics:**
- One accent (terracotta); ink and paper do the rest. No violet, blue or green in chrome (the code number token is ochre; the mock window dots are the one exception, see Exceptions).
- Serif display at 2.2–6.4rem, sentence case; tracked uppercase sans for small labels (never below 11.5px).
- Everything readable without JS or motion: the hero is a plain stack, acts become static stages.
- Texture comes from two static layers only: the horizon ground and a 2.5 % film grain.

## Colors

Paper, ink, one terracotta. Every colour is a custom property on `:root` (light) overridden on `:root[data-theme="dark"]` in `src/app/globals.css`; the theme is set on `<html>` before first paint (`THEME_SCRIPT`). The frontmatter keys are the CSS custom-property names without the `--` (`accent`, `bg`, `fg`, …), light values first and `-dark` twins after (tokens that do not flip, like `on-dark`, have none); `placeholder` is listed with its resolved `--muted` values. This table maps CSS variables to roles. Never use a raw hex in a component when a token exists.

| Variable | Light | Dark | Role |
|---|---|---|---|
| `--accent` | #b5470b | #e07a3f | The one accent: caret, active numerals, links-as-CTA, focus of attention. Rare. |
| `--accent-earth` | #a04a28 | #8f4524 | Solid fill of How-it-works panel 3: the accent calmed toward earth, a warm brick terracotta that is still alive (HSL 17° 60 % 39 % vs `--accent` 21° 89 % 38 %: redder and less saturated, same lightness). A shade deeper in dark so it does not glow. Tuned by eye against #b5470b (too bright), #8c4328 / #70391f (too dim and muddy) and a clay #9c5236 (too pink). Used only there |
| `--ochre` | #a3780a | #d6a43c | Data viz and the horizon's dark-theme rim only |
| `--ink` | #161513 | #ece9e3 | The "solid fill" (buttons, progress bar, avatars); flips with the theme |
| `--on-ink` / `--ink-hover` | #faf9f7 / #000 | #161513 / #fff | Text on `--ink` fills / its hover fill |
| `--on-dark` | #faf9f7 | (same) | Fixed type on the always-dark fills: How-it-works panel 2, the nav above it (`.is-ondark`), the scan tag in the app mock. Does not flip with the theme (unlike `--on-ink`) |
| `--on-accent` | #fdf3ea | (same) | Fixed type on `--accent-earth` (panel 3): 5.5 / 6.3:1 |
| `--accent-on-dark` | #e28a4f | (same) | The accent lightened for the ink panel (panel 2 numeral): 6.9 / 5.9:1 |
| `--bg` | #ebeae8 | #161513 | Page paper; also `theme-color` meta and the nav veil |
| `--panel` / `--panel-2` | #fff / #f6f4f0 | #201e1b / #1b1a17 | Cards, editor chrome, inputs / sunken UI areas |
| `--screen` / `--map` | #f7f5f1 / #efece6 | #1b1a17 / #24221e | Phone screens / map fills inside illustrations |
| `--stack-2` | #161513 | #27241f | Ink panel (How it works, 02) |
| `--fg` | #161513 | #ece9e3 | Headlines and primary text |
| `--fg-dim` | #44413c | #c8c3ba | Body copy |
| `--muted` | #66615a | #a29c92 | Small/secondary text, labels |
| `--muted-2` | #9b958c | #6f6a62 | Line numerals and illustration micro-labels: **decorative only** (below 4.5:1); never for placeholders, hints or notes |
| `--placeholder` | = `--muted` | = `--muted` | Placeholder text in fields and the contact prompt, hints over the game canvas: 5.1 / 6.7 on `--bg`, 6.1 / 6.1 on `--panel` |
| `--fg-code` | #6b665d | #a29c92 | The typed hero line |
| `--line` / `--line-2` | ink 16 % / 9 % | cream 14 % / 8 % | Borders / hairlines and list rules |
| `--ok` / `--danger` | #188038 / #c0392b | #5cbf7a / #e5604f | Form status only |
| `--tok-comment, -kw, -fn, -str, -num, -var, -punc, -op` | #9b958c, #b5470b, #161513, #5f7036, #8a6508, #2e2c28, #8d867c, #b5470b | #7d776d, #e07a3f, #ece9e3, #a9bb78, #d6a43c, #d9d4cb, #948d83, #e07a3f | Code syntax: "restrained, like a printed specification". `--tok-num` is ochre (a darkened ochre in light, = `--ochre` in dark): 5.3 / 7.3:1 on `--panel`, the editor background |
| `--ink-rgb, --shadow-rgb, --accent-rgb, --bg-rgb, --panel-rgb` | r,g,b triples | r,g,b triples | For `rgba(var(--x-rgb), a)` overlays; `--shadow-rgb` is ink in light, black in dark |

Fixed on-dark values (`--on-dark`, `--on-accent`, `--accent-on-dark`) are used by the nav and the ink/terracotta panels; no raw hex for them in components. `--panel-2-rgb` and `--muted-rgb` look unused in CSS but are read by the game canvas through `src/lib/theme.ts`: keep them.

### Contrast floor
Body and small text ≥ 4.5:1, large text ≥ 3:1. Known pairs (WCAG, measured): `--fg` on `--bg` 15.2 / 15.1; `--fg-dim` 8.5 / 10.4; `--muted` 5.1 / 6.7 (light / dark); `--accent` on `--bg` 4.5 / 6.1 (so the light accent is for large or short text); `--accent` on `--panel` 5.4 / 5.6; `--on-ink` on `--ink` 17.3 / 15.1; `--on-accent` on panel 3 (`--accent-earth`) 5.5 / 6.3 (headline, numeral and paragraph alike); `--placeholder` (= `--muted`) 5.1 / 6.7 on `--bg`. `--muted-2`, `--tok-comment` and `--tok-punc` fail text contrast; use them only where the text is decorative or aria-hidden. Placeholders never animate their opacity (the old "breathing" dropped them under the floor).

### Horizon ground (`src/components/GroundLayer.tsx`)
A huge off-centre arc fixed behind everything, drawn as a static dither: printed halftone on paper, embers on ink. Never animated, never above content. Three elements share one source of truth, the `--h-*` tokens: `.hz--css` (pure-CSS Bayer rings, server-rendered, the whole ground without JS), `.hz--cv` (canvas painted once after load in an idle callback, time-sliced at 6 ms, cross-faded over the CSS layer; repainted only on a theme switch or a real width change) and `.hz--rim` (the anti-aliased crest line, a CSS `radial-gradient` background, not a mask: contrast checkers ignore masks).

Colours are `color-mix(in oklab, <token> N%, var(--bg))`; the canvas reads the resolved values back through a probe element. No hand-picked tints.

| Token | Light (paper) | Dark (ink) |
|---|---|---|
| `--h-rim` | accent 78 % | ochre 34 % |
| `--h-hi` / `--h-mid` / `--h-lo` | accent 40 / 31 / 22 % | ochre 18 % / accent 19 % / accent 13 % |
| `--h-dust` | `--fg` 25 % | ochre 20 % |
| `--h-k` (body) / `--h-kd` (dust) | 0.2 / 0.55 | 1.2 / 0.7 |
| `--h-cx`, `--h-cy`, `--h-r` (vw, from the bottom-right corner) | 29.5, 96.5, 125 | -1.2, 302.5, 320 (flatter, larger radius) |
| ≤ 700px override | 75.7, 81.9, 150 | 103.1, 204, 260 |

Intensity is capped by contrast: over the densest 32 px window `--muted` text keeps ≥ 4.5:1 (light 4.6–4.7, dark 5.6); the footer row sits on a feathered solid `--bg` backing (5.1 / 6.7). Raise `--h-k` / `--h-kd` or the mix % only after re-measuring.

**Regenerating the CSS rings.** Geometry, intensities and ring distances live between `/* hz:generated:start */` and `/* hz:generated:end */` in `globals.css`, produced by `scripts/ground/gen-horizon.mjs` (`--write` rewrites, `--check` fails if stale; see `scripts/ground/README.md`). The falloff curves in the script must stay identical to those in `GroundLayer.tsx`; the ring count must equal the `Array.from({ length: N })` there.

### Named Rules
**The One Voice Rule.** Terracotta is the only accent. If a second hue seems needed, use ink, `--muted` or weight.
**The Both Themes Rule.** A colour exists as a token with a dark twin, or it is not used. Components never branch on theme except through tokens.
**The Quiet Ground Rule.** The horizon may be seen, never read against: its text-contrast cap is a hard limit.

## Typography

**Display Font:** Instrument Serif 400, normal and italic (Georgia fallback), `--font-plain`
**Body Font:** Inter 400 / 500 / 600 (system-ui fallback), `--font-sans`
**Label/Mono Font:** JetBrains Mono 400 / 500 / 700, normal and italic, `--font-mono`

All three load via `next/font/google` in `layout.tsx` (`display: swap`, Latin subset) and are exposed as `--ff-serif/--ff-sans/--ff-mono`, then composed into `--font-*` stacks. **Character:** a printed-specification serif at poster scale, a neutral grotesque for prose, and a monospace voice that reads as the machine speaking.

### Hierarchy
- **Display** (serif 400, lh 1–1.05, tracking −0.01 to −0.02em): hero name `clamp(2.2rem, 11vw, 6rem)` lh 1, +0.01em (matches the nav brand so the glide lands exactly); hero pitch `clamp(2.6rem, 7.6vw, 5.6rem)` lh 1.04; How-it-works `clamp(2.6rem, 8vw, 6rem)` lh 1.03, −0.02em; act titles `clamp(2.6rem, 9vw, 6.4rem)` lh 1, −0.015em; chat request `clamp(2rem, 6.2vw, 4.4rem)`; contact prompt `clamp(1.9rem, 5.4vw, 3.6rem)` lh 1.16.
- **Headline** (serif): About title `clamp(2.3rem, 5.4vw, 4rem)` lh 1.04 (`clamp(2rem, 7.2vw, 2.7rem)` ≤ 860px), `text-wrap: balance`, max 12em; game title `clamp(2.1rem, 5.4vw, 3.6rem)` lh 1.04, 400, balanced.
- **Title** (serif): the About **subhead**, one style for org names, "Homelab" and the NDA headline, 1.55rem lh 1.2 (never larger than the page's own headlines, and not a heading element); menu entries `clamp(22px, 2.8vw, 30px)`; brand 26px (19.5px ≤ 600px, Instrument Serif, lh 1, +0.01em).
- **Body** (Inter 400): About lede `clamp(1.02rem, 1.5vw, 1.14rem)` lh 1.72 (1rem lh 1.66 ≤ 860px), ≤ 35em; text 15.5px lh 1.68 (15px lh 1.6 ≤ 860px), ≤ 34em; job roles Inter 15.5/500 in sentence case, dates 14px `--muted` with tabular numerals; hero subline `clamp(13.5px, 1.5vw, 15px)` lh 1.65, ≤ 36em; How-it-works paragraph `clamp(1rem, 2.3vw, 1.35rem)` lh 1.5, ≤ 30ch; list copy 14.5px lh 1.6.
- **Label** (Inter 500–600, uppercase via CSS, tracked): section crumb, menu dir, contact preface 12.5px/600/.2–.22em (11.5px/.16em on phones); scroll cue and hint 11.5px/500/.18em; prompt cue 11.5px/600/.2em. **No label under 11.5px** (the crumb is 11.5px/.08em on phones; the "Currently" tag in the hero position line is 11.5px/600/.16em, kept only for screen readers ≤ 700px).
- **Mono**: typed hero line `clamp(1rem, 2.2vw, 1.5rem)` italic, −0.01em (`min(1rem, 3.6vw)` ≤ 480px); step numerals 15px/.12em in accent; About `// label` 14px/500 (the h3s, see About); repo names 13.5px; stack lines 13.5px lh 1.75; field labels 13px/.04em; notes 12.5px.

Body base: Inter 400, lh 1.5, antialiased, `optimizeLegibility`. Casing: headlines sentence case with a full stop ("It starts with a conversation."); the name is mixed-case serif with no `text-transform`, and has two visible forms that are one text in motion: **SM Warisul Alam Rafin** in the hero's first view and **SM Warisul A. Rafin** in the nav brand, the footer and the end of the glide ("lam" collapses, a "." grows in, so the glide is one scrubbed motion, never a crossfade between two strings); structured data uses the proper-case full name `SM Warisul Alam Rafin` (`SM Warisul A. Rafin` stays in `alternateName`); small labels are sentence case in source, uppercased by CSS; a number and its unit never break (`12\u00a0GB`, `3\u00a0s`, `84\u00a0%`); no exclamation marks in copy; CTAs sentence case with a trailing arrow glyph (`→` internal, `↗` external, both `aria-hidden`).

### Named Rules
**The Balance Rule.** `h1, h2` and the contact prompt prefix are `text-wrap: balance`; long prose (lede, About text, descriptions, notes) is `text-wrap: pretty`. Headings are 400, never the faux-bold the browser gives an unset `h2`.
**The Display Cap Rule.** Display type is serif 400 and capped at 6rem (act titles at 6.4rem are the one known overshoot). Tracking stays between −0.02em and +0.01em.
**The Machine Voice Rule.** Mono appears only for code, data, field labels, the typed line and the About `// labels` (the hero's comment voice), never as a "techy" costume on prose.

## Layout

Single column, centred, generous. Sections own their rhythm; gutters are `6vw` (`padding: … 6vw`). Containers: About 1080px (a 260px left rail + content column, gap `clamp(40px,7vw,96px)`: the portrait and each block's `// label` live in the rail, everything else starts under the H2; ≤ 860px the rail collapses to one column with a 96–132px portrait beside the H2); act stages max 760px (`.stage > *`); How-it-works inner 900px; contact 760px (form 540px); game 760px; hero pitch `min(92vw, 46rem)`. The nav is full-width with `padding: 0 clamp(20px, 4vw, 48px)`, row height 58px at top 14px (52px / 10px ≤ 600px). Its `--bg` veil holds ~90 % opacity through the whole row (brand, crumb, Menu) and fades over the 42px below it, so body text never shows through; at the very top of the hero (`.is-hero`) the veil is off so the big name is not dimmed.

Section rhythm:
- **Hero:** with JS and motion allowed the section is `160svh` with a `position: sticky; top: 0; height: 100svh` stage (`.hero__stage`). Otherwise (no JS, reduced motion) a plain stack with `gap: clamp(64px, 12vh, 120px)`; its subline gets a soft `--bg` scrim (`.hero__sub::before`, radial, `inset: -34px -4vw`) because the ground's arc passes behind it there, and the ground itself is untouched.
- **Acts** (`.act--software/--ai/--websites/--apps`): a sticky stage, no pin. The section is `calc(100svh * (1 + var(--act-k)))` tall (`100vh` fallback) and its stage (`.act__pin`: `position: sticky; top: 0; height: 100svh; overflow: hidden`) sticks while the page scrolls through the extra `--act-k` viewport heights, which is the scrub distance: software 5.9, AI 8, websites 10, apps 5.2, halved at ≤ 720px (2.95 / 4 / 5 / 2.6). Sticky is applied when `html.hero-wait` is set and motion is allowed; with no JS or reduced motion the act is a plain stack of static stages (`body.reduced`).
- **How it works:** three `position: sticky; min-height: 100svh` panels that stack; panel 1 transparent (shows the ground), 2 ink and 3 earth terracotta (`--accent-earth`, text `--on-accent`; headline "Then I hand it back to you.", `text-wrap: balance`, wraps on phones; the paragraph "Built, tested and running, with the code, the data and the keys in your hands." stays at full opacity, `.stack__p` `max-width: 30ch`) with `30px 30px 0 0` corners.
- **About:** opaque `--bg`, padding `clamp(80px,13vh,150px) 6vw clamp(64px,10vh,120px)` (80px / 24px ≤ 860px), blocks separated by `--block-gap` (`clamp(44px,6.5vh,64px)`, 40px ≤ 860px) with `--block-pad` (20px, 16px ≤ 860px) under a `--line` hairline; order: top (portrait, H2, bio, profile links), `// experience`, `// under nda`, `// built & running`, `// stack`. The intro is centred vertically: `.about__top` is `1fr auto auto 1fr` with the portrait spanning all four rows and `align-self: center`, so the text group (H2 cap top → link underline) sits on the portrait's centre within ±2px at 861–1440 (the links' 10px padding is cancelled by `margin-bottom: -10px`). **The GitHub / LinkedIn / Blog row is centred horizontally on the H2's rendered text**: the H2 is two nowrap halves ("From sysadmin" 5.072em, "to AI architect." 4.685em; whole line 9.915em, measured), so its line extent is known in CSS (`--tw`, em of `--title-fs`); the links `ul` is exactly that wide, starts at the title's left edge (`margin-left: --about-ph + 16px` beside the small portrait ≤ 860px), `flex-wrap: nowrap; justify-content: center`, and its items overflow equally on both sides when the title is narrower. One-line title ≥ 952px and 618–860px (`--tw` 9.915), the two halves stack below (861–951px and ≤ 617px, `--tw` 5.072, so phones always show "From sysadmin / to AI architect."). Gaps are equal (28px desktop, 24px ≤ 860px, 16px ≤ 600px); centre error vs the H2 text is 0.0–0.1px from 360 to 1440. Re-measure `--tw` and the two thresholds if the title copy or its font changes. Measured ≈ 2,270px at 1440×900 and ≈ 2,600px at 390. **Contact (`.finale`):** `min-height: 100dvh`, transparent, with a feathered top and a feathered footer backing.

Breakpoints actually used: 900 (crumb size), 860 (About), 720 (act `--act-k` halves, responsive block; `min-width: 720px` once), 700 (horizon geometry; hero "Currently" tag becomes screen-reader-only), 680 (crumb short label), 600 (nav and footer compaction), 400 (crumb dropped on phones: brand + crumb + theme + Menu is a crowded four-item row; the right cluster stays right-aligned via `grid-column: 3`), 560, 480 (hero code size), 460. There is no single scale; match the neighbour when adding one.

## Elevation & Depth

Hybrid: flat paper plus soft, long, low-opacity shadows that carry an offset and a large negative spread, on floating UI only. No hard offset shadows, no coloured glows except the accent halo on the compiling editor.

### Shadow Vocabulary
- **Floating UI** (`0 30px 80px -36px rgba(var(--shadow-rgb), .28)`; stage/game `0 30px 90px -40px … .3`; big browser `0 40px 110px -40px … .35`): editor, mock browser, game stage.
- **Small control** (`0 10px 30px -14px rgba(var(--shadow-rgb), .35)`): back-to-top.
- **Stacking panels** (`0 -24px 60px -26px … .55` plus `0 -56px 90px -56px … .2`, panel 3 `.45`/`.18`): shadow cast upward onto the previous panel.

### Layers and z-index
| z | Layer |
|---|---|
| 0 | Horizon ground (`.hz`, fixed, `100lvh`, `pointer-events: none`) |
| 1 | `main` (all content; act internals use local 1–9) |
| −1 | `.finale::before` feather (inside `main`'s context) |
| 70 / 75 / 80 | back-to-top / fullscreen menu / main nav |
| 90 / 95 | scroll-progress bar / "keep scrolling" hint |
| 9999 | Film grain (`NoiseLayer`, fixed canvas, 2.5 % opacity; `multiply` in light, `screen` in dark; redraws a 128 px noise tile at ~12.5 fps) |

### Named Rules
**The Below-All Rule.** Nothing decorative may sit above content except the grain. The ground is z 0, always under `main`.
**The Ambient Shadow Rule.** A shadow is long, soft and offset; never a zero-offset coloured halo or a hard block.

## Shapes

Quiet geometry: `16px` (`--radius`) for panels, the editor and the portrait; `12px` for buttons and fields; `10px` for menu rows; `6–8px` for chips and small UI; `30px` top corners for the stacking panels; `50%` for the back-to-top, theme switch and tap rings; 1px caret. Borders are 1px `--line` (hairlines `--line-2`); focus is one global rule, `:focus-visible { outline: 1px solid currentColor; outline-offset: 3px }` (keyboard only: a mouse click shows no ring). Ink-filled buttons (`.prompt__send`, `.cbtn--send`, `.oracle__again`) set `outline-color: var(--ink)` because their text colour is paper; the contact prompt, whose textarea has no outline, shows a 1px accent hairline under the field on focus; `.oracle__info` pulls its ring in (`outline-offset: -8px`) to sit 3px outside the drawn circle. The portrait sits on a soft plate gradient (`--plate-a/b`) inside a 1px border: warm paper in light (#e4ded2 → #cdc6b8), a warm mid-tone in dark (#8c8373 → #6c6458) so the cut-out does not glow on the ink page.

## Icon

**F1b, "W with a medium caret bar"**: Instrument Serif's W with a terracotta horizontal bar (about 63 % of the W's width) centred below it: the code caret turned into a cursor, so the serif voice and the machine voice share one mark. It sits on a rounded ink tile that behaves like the site's ink buttons: ink tile with paper W and light terracotta bar in light mode, paper tile with ink W and deep terracotta bar in dark mode. `favicon.svg` is adaptive through its own `prefers-color-scheme` rule (pure vector, no fonts or images); the 32 px PNG, `favicon.ico` and the opaque 180 px `apple-touch-icon.png` use the light tile. The icon is static (no animation). Built from site tokens by `scripts/icons/`.

## Components

### Navigation
Free-floating, no pill or container: wordmark left (serif 26px, 19.5px ≤ 600px), section breadcrumb centre (label style, hidden until a section is current; short labels 401–680px; not shown ≤ 400px, the menu names every section), `Menu` (Inter 13.5/500, `--muted`), theme switch (half-filled disc that rotates 180° in dark) and CTA `Start a project →` (13.5/500 with a 1px `--line` underline that darkens to `--fg`; hidden ≤ 600px, the menu repeats it in accent). A `--bg` veil sits behind it (~90 % through the row, then a fade); over the ink panels the nav switches to `--on-dark` (`.is-ondark`, with the same veil in ink). The fullscreen menu is a "file tree" curtain (`rgba(--bg, .94)` with a 22px blur, a deliberate functional exception) in **sentence case**: Services numbered 01–04 (Software solutions, AI solutions, Websites, App development; numbering only on these four acts), then Game, How it works, About, Blog ↗ and the CTA; the breadcrumb reuses these labels (uppercased by CSS). Serif entries `--fg-dim` to `--fg`, line numerals in `--muted-2`, active numeral in accent, entries step up 10px with 30 ms stagger.

### Touch targets
Every control is ≥ 44 × 44 CSS px without changing how it looks: where the drawn control is smaller, an invisible `::after` (inset negative) or a transparent border pads it (theme switch 30 → 44, Menu 37×32 → 45×44, CTA, footer links, inline About links, `.oracle__info` 22 → 44, the contact prompt `min-height: 44px`). Neighbouring tap areas never overlap: the nav's right group keeps ≥ 20px between the boxes; footer links keep ≥ 16px.

### Buttons, links, fields
- **Send** (ink fill): `--ink` bg, `--on-ink` text, 12px radius, 12–13px / 24–28px padding, weight 600; hover `--ink-hover` and `translateY(-2px)`.
- **Ghost:** `--muted` text, hover `--fg`, same shape. Labels in sentence case (`← Back`).
- **Contact prompt:** the line "Hey Warisul, build me …" is centred under its centred label and hint, on desktop and phones. The textarea is `field-sizing: content` (as wide as what is typed, up to the column), so the line centres as a unit and wraps centred; browsers without `field-sizing` keep a full-width centred field. The Send button stays centred under it and is `visibility: hidden` until there is text (out of the tab order too).
- **Text link (one style, `.about__ul`):** 1px underline at 30 % `currentColor`, offset .28em, going to 100 % on hover and focus-visible (`.25s ease`); external links end in `↗` (aria-hidden). Whole-row links (the featured repo, the one-liners) apply the same underline to the name and darken the card border on hover. The hero's position-line link follows the same rule. No italic links, no sliding underline.
- **Field:** `--panel` bg, 1px `--line`, 12px radius, 12/14px padding, Inter 15px; focus = border `rgba(var(--ink-rgb), .45)`, no glow; placeholder `--placeholder`; labels in mono 13px `--muted`; the note under the form is `--muted`.
- **Back-to-top:** 44px circle (`rgba(--panel, .82)`, 10px blur, 1px `--line`), bottom/right `clamp(16px, 3vw, 32px)`; appears after one viewport of scroll; hidden means `visibility: hidden` (no tabbing); hover darkens border and icon to `--fg`; hides while the menu is open.

### Hero
The name is the h1 (serif, `clamp(2.2rem, 10.4vw, 6rem)`, lh 1, +0.01em, same face and metrics as the brand): `aria-label="SM Warisul Alam Rafin"` on the h1 with the visual spans `aria-hidden`, so assistive tech and the HTML read the full name; the "." is generated (`.hero__dot::before`), not in the text. Under it the position line, a status sentence in Inter (`clamp(14.5px, 1.4vw, 16px)`, `--fg-dim`, role in `--fg`/500): a still 0.5em `--accent` dot (never animated; it hangs to the left of the text via a −1.25em margin, so wrapped lines stay optically centred) + the label "Currently" (11.5px/600/.16em uppercase, `--muted`) + "Chief Visionary Officer at **Orpheus ↗**, a software & AI studio", where Orpheus is a text link to orpheusit.com (30 % underline to 100 % on hover/focus, `::after` pads the hit area to ≥ 44px) and "at Orpheus," never splits across lines; ≤ 700px "Currently" is visually hidden but stays in the text. the pitch (serif, balanced) with the typed mono line (`//` comment glyph, text, terracotta block caret) and the subline arrive on scroll. Fully readable without JS. Under the subline sits the workshop link, **Browse the workshop ↗** (`.hero__work`: Instrument Serif italic `clamp(1.02rem, 1.9vw, 1.28rem)`, `--fg-dim` at rest so it outranks the muted subline, a 35 % underline that goes to `--fg` at 100 % on hover and `:focus-visible`, no arrow nudge, `::after` pads the hit area to ≥ 44px). It points at the owner's own subdomain (`https://projects.warisul.com/`, `target="_blank"`, `rel="noopener"` only, so his analytics see the referral). It has no animation of its own: it rides the pitch's fade, and while the pitch is out it is `visibility: hidden` (not tabbable) and inert; `Hero.tsx` marks the pitch `.is-live` from glide progress ≥ .6, which makes the link clickable (`pointer-events: auto`). No JS, reduced motion and the hero-late path show it statically under the subline.

### About
Static, opaque, readable without JS. Copy constants sit at the top of `About.tsx`.
- **Label pattern:** each block's h3 is a code comment in the hero's voice, JetBrains Mono 14px/500 `--fg` with a `--muted` `//` (`<h3><span aria-hidden>// </span>experience</h3>`, so the accessible name is just "experience"): `// experience`, `// under nda`, `// built & running`, `// stack`. Outline: one h2, four h3s; no h4. The labels sit in the left rail on desktop, above their content on phones.
- **Subhead:** one style (serif 1.55rem) for org names, "Homelab" and the NDA headline. It is a `<p>`, so no heading is ever larger than the label above it.
- **Experience:** an `<ol>` on a continuous 1px `--line` rail with one 11px dot per organisation: **current** = filled `--accent` (4.5 / 6.1:1 on `--bg`), **past** = a 2px `--fg-dim` ring on `--bg` (Job Notified; 8.5 / 10.4:1). Every organisation carries a **tagline** (Inter 14px `--muted`, inline after the name on desktop, on its own line at 13px on phones): Orpheus "a software & AI studio", Athurium "a product lab", Job Notified "a SaaS for freelancers", Freelance "independent client work". A current role line is Inter 15.5px/500 `--fg`; earlier roles are 400 `--fg-dim` (same size: tone and weight, not scale). Dates are `<time datetime>` in 14px `--muted`, right-aligned to the content column's right edge (the same edge as the repo list and the NDA plate); forms: "Nov 2026 – present", "Apr – Jun 2025", "Jan – Apr 2025". Current roles first. Orpheus and Athurium link out (`↗`).
- **Phone system (≤ 600px)** — one left edge (the gutter) except the title beside the 96px square portrait; five type sizes in `#about` (32 serif title · 22 serif subheads · 16 bio and profile links · 15 body, role titles, repo descriptions, "Tour the homelab" · 13 labels, dates, taglines, chips, repo names, stack) plus the 11.5px decorative plate caption; spacing only from 4/8/12/16/24/32/40 (40 above a hairline, 16 hairline → label, 12 label → content; 32 between organisations; 8 between roles and before a description; chips gap 6px is the one explicit exception). Experience drops the rail and dots (the role tone carries current vs past): org name, tagline, then each role with its date directly under it. Built & running drops the frame, radius and tint: flat rows with `--line-2` rules, 12px vertical padding, names on the gutter. Measured: 2,596px at 390 and 360.
- **Under NDA (`#about-nda`), one plate:** the left rail holds the `// under nda` label, a serif subhead ("Client work stays under NDA."), one plain sentence and the contact link ("Ask what I can share →", `.about__ul` inside `.about__links`, 44px hit area, → `#contact`). On the right ONE drawing plate (`.about__plate`: `--panel-2`, 1px `--line`, radius 6px, no shadow, 12px padding; **`clamp(208px, 17vw, 240px)` tall on desktop**, **vertically centred between the block's two hairlines**: `align-self: center` centres it in the block's grid row, then `translate: 0 calc((var(--block-gap) − var(--block-pad)) / 2)` moves its centre to the midpoint between the block's top hairline and the next block's hairline (measured within ±1px at 861–1440, ≥ 54px clearance each side). Never add `margin-bottom` to the NDA block: it would break that midpoint): an **empty drawing area** (`i.about__draw`, the horizon's terracotta Bayer dither: an 8px 50 % tile intersected with a gentle left-to-right fade: full strength to 40 %, still 40 % at the right edge — 60 % in dark via `--fade` — so the dither stays visible across the whole width; colour `color-mix(in oklab, --accent 55 %, --bg)`, lifted to 82 % in dark so it reads terracotta, not brown) above one **dimension line** (`.about__dim`: a 1px terracotta rule with 11px end ticks, built from a `flex` row of two gradient lines with `border-left`/`border-right` ticks) carrying "Not shown · under NDA" (11.5px/600/.16em caps, `color-mix(--accent 86 %, --fg)`: 6.0 / 6.6:1 on `--panel-2`). The whole plate is `aria-hidden` + `data-nosnippet`: it is decoration and repeats the sentence. It shows no fields, engagement names, dates or roles (those live only in `// experience`), no redaction bars, no stamps; static, no motion, no JS. ≤ 720px the plate is a short band under the text (56px dither + the line, ≈ 100px).
- **Built & running** (to be rewritten; kept simple): one grouped list first (a single 1px `--line` frame, radius 12px, hairline `--line-2` row dividers, whole rows are links), then Homelab. The **lead row** is the workshop: a quiet `--panel-2` tint (`.about__repo--feature`, name 14.5px/500, text 15.5px), name `projects.warisul.com ↗` → https://projects.warisul.com/, the text "The workshop: every project I've started, shipped to unfinished." and under it a legend in mono 12.5px `--muted` (13px on phones, to keep the five-size scale; 5.1 / 6.7:1) reading "shipped · beta · alpha · unfinished": categories only, no counts, no status dots, no colour. Then the plain repo rows (qwen-flash-next-arc-b580, athr-hub, bellionChat, lobehub-coolify), every name in mono 13.5px (one name style; link underline at 30 % → solid). Homelab = the serif subhead, the gloss "Self-hosted at home on Proxmox, LXC and Docker Compose.", then equal chips (1px `--line-2`, radius 8px, Inter 14px `--fg-dim`, an 18px glyph box each: Simple Icons marks from `src/lib/tool-icons.ts`, `currentColor`; Zoraxy and Beszel get a neutral line-drawn node as a placeholder, not a logo) ending in the "Tour the homelab ↗" link (→ mylab.warisul.com; on its own row on phones). Phones: 24px between the repo list and Homelab; measured 2,696px at 390 (limit 2,700).
- **Link rel rule (About):** every external link has `target="_blank"` and `↗`; third-party sites (GitHub, LinkedIn, orpheusit.com) get `rel="noopener noreferrer"`, the owner's own sites (`*.warisul.com`: projects, mylab, blog; and athurium.com) get `rel="noopener"` only so his analytics see the referral. Implemented by `ext(href)` in `About.tsx` (`OWN_HOSTS`).
- **Stack:** two compact mono lines. Items never split mid-name, and no line starts or ends with a separator: the "·" is a leading CSS dot on each item inside a clipped row pulled left by one separator width, so the dot of an item that begins a line is cut off. "full-stack" in the bio is a nowrap span.

### Footer
Centred 12.5px `--muted` row (© SM Warisul A. Rafin, Email, Service Status) absolutely placed at the bottom of the finale over a `linear-gradient(transparent → --bg over 72px)` backing so the ground never runs behind it; links get the underline-on-hover convention and a 44px invisible tap area; phones add 64px side padding to clear the back-to-top.

## Motion

Motion is authored, not scattered. Allowed moments: the hero entrance and name→brand glide, the four scroll acts, the How-it-works dimming, the contact stages, and small state transitions. Eases: `--ease-out: cubic-bezier(.16, 1, .3, 1)` for UI (350–600 ms), `--hero-ease: cubic-bezier(.22, 1, .36, 1)`, GSAP `power2/3` and `expo.out`; colour and border hovers use `.25s ease`. Transform and opacity first; blur is allowed inside the scrubbed acts.

- **Hero entrance (JS + motion allowed):** name and position are painted from the first frame; `.hero__intro` rises 28px in 1.05s, position 12px in .52s (delay .3s), scroll cue fades in .8s (delay .9s). The nav drops in (y −16, .9s `expo.out`, delay .15s) after fonts are ready; a 700 ms safety mark makes the CSS show the hero alone if JS is late (`.4s` fade).
- **Name→brand glide (scrubbed, reversible, no pin):** `ScrollTrigger` over the hero's extra 60svh. Timeline length 1: name FLIPs to the nav brand 0–.66 (`power2.inOut`, translate + scale); real brand takes over .62–.70; "lam" collapses .08–.42 (`width → 0` + opacity, `power2.inOut`) and the "." grows in .30–.44 (`width 0 → natural`, `power2.out`): the only layout properties animated, on two small inline spans (`clip-path` hides the overflow), measured once per refresh so the end rect matches `.brand__text` within 0.5px; position line (0–.22, y −12) and cue (0–.14) leave; pitch comes in from .30 (`power3.out`, y 24, ends .70); the first time progress passes .30 the headline chars rise (`yPercent 120 → 0`, `rotateX −85 → 0`, `expo.out`, .7s, stagger .014) and the mono line types at 55 ms (+0–34 ms jitter).
- **Scroll acts (sticky stages, no GSAP pin):** each act's stage is `position: sticky` (see Layout) and a non-pinned ScrollTrigger scrubs its timeline (`scrub: 1`, `trigger: section`, start `top top`, end `+=` section height − stage height, i.e. 5.2–10 viewport heights, **halved at ≤ 720px**). `onRefresh: primeTimeline` (`src/lib/setup.ts`) walks the timeline start → end → start on each refresh, because an un-pinned trigger does not and later `from()` tweens would otherwise keep the CSS default. Toggling `position: fixed` (GSAP `pin: true`) logged a field CLS of ~7.9; sticky gives ~0.002, so **never add `pin: true` back**. Setup runs through `deferSetup()` so the boot needs one `refresh()`. Title enters in .85s (`power3.out`: opacity, y, scale), exits at 1.5 (`y −44`, `scale .97`, `blur(6px)`, `power2.in`). No scroll reveals anywhere else.
- **How it works:** while panel N+1 slides over panel N, panel N's content scrubs to `opacity .2`, `y −60`.
- **Back-to-top:** from deep in the page, content fades out 180 ms, the page skips to the end of the hero (above every act, scrubbed timelines forced to their end), fades back, then glides 1000 ms with `easeInOutCubic`; within 1.5× the hero it just glides; wheel, touch or key press cancels; reduced motion jumps.
- **Loops (only these):** caret blink 1.05s steps; scroll-cue breathe 2.6s; tap rings 2.8s on the contact prompt (the placeholder does not animate).
- **Smooth scroll:** Lenis is **desktop only** (`!reduced && !(hover: none && pointer: coarse)`), `lerp: 0.1`, the downward scroll target may run at most .55 × viewport ahead of the animated position; phones and tablets scroll natively.
- **Reduced motion:** no Lenis, no glide (static stack; the nav brand appears via an IntersectionObserver once the name has left), `body.reduced .act__pin` becomes `height: auto` with static, fully visible stage layers, loops and tap rings stop, back-to-top jumps. The ground is identical (it never moves).
- **Forbidden:** scroll-triggered reveals outside the dealt moments, preloaders and loaders, parallax, animated or moving backgrounds, scroll-jacking beyond the sticky act stages (no GSAP pins), any bounce/elastic easing.

## Do's and Don'ts

### Do:
- **Do** change tokens first (`:root` and `:root[data-theme="dark"]` together), then components.
- **Do** keep headlines in Instrument Serif 400, sentence case, with tracking between −0.02em and +0.01em.
- **Do** use `rgba(var(--ink-rgb), a)` / `var(--line)` for borders and washes so both themes follow.
- **Do** keep every interactive target ≥ 44 × 44 (see Touch targets): pad invisibly, never enlarge the drawn control, and keep neighbouring tap areas apart.
- **Do** use `--placeholder` or `--muted` for any real text that is meant to be read; `--muted-2` is for decoration.
- **Do** give every motion a reduced-motion state that shows the content at rest.

### Don't:
- **Don't** add a second accent, gradient text, glass cards, or hard offset shadows.
- **Don't** put anything above `main` except nav, menu, back-to-top, progress, and the grain; the ground is z 0 and must never reach text contrast below 4.5:1.
- **Don't** add reveal-on-scroll, parallax, preloaders or auto-playing background motion.
- **Don't** write `outline: 0` on a focusable control without giving it another visible focus state; don't use `:focus` for rings (mouse clicks must show none).
- **Don't** uppercase the name with CSS or in the source, or set a heading in a weight other than 400.
- **Don't** hand-edit the generated block between the `hz:generated` markers in `globals.css`.
- **Don't** replace `--font-*` stacks or load other families; the three-font system is the identity.

### Deliberate exceptions to the installed skills (do not "fix")
- **Tracked uppercase labels** (crumb, menu dir, hero position, contact preface, scroll cue): the skills ban kickers above headings; here they are navigation and state labels owned by the design and stay.
- **The dimension line's caption** ("Not shown · under NDA", tracked uppercase Inter 11.5px terracotta) is a drawing annotation, not a kicker above a heading, and stays.
- **About `// labels`:** mono code-comment headings, chosen by the owner. They are the h3s themselves (not a kicker above another heading), and the same voice as the hero's typed `//` line.
- **JetBrains Mono persona** in the typed hero line, spec lists and field labels: intentional character, not a "tech costume".
- **A page-long fixed ground** (`.hz`): the skills discourage fixed or page-long effects; the owner chose it explicitly. It stays static, cheap, below all content and under a contrast cap.
- **Lenis smooth scroll on desktop** with a downward speed cap, off on touch and reduced motion.
- **Functional blur** on the fullscreen menu, back-to-top and mock-UI chrome (not decoration), and `blur(6px)` on act titles as they exit.
- **The macOS-style window dots** (`#e0635e/#e3b23c/#62b06a`) inside illustrated mock UI are not chrome. (The old violet `--tok-num` is gone: numbers in code are ochre.)

### Safe-change checklist
1. Edit tokens in both theme blocks; check the dark twin exists and reads.
2. Re-check contrast: text ≥ 4.5:1 on its real background in both themes (including over the horizon in its densest area).
3. If you touch the ground: update `scripts/ground/gen-horizon.mjs` constants and the matching ones in `GroundLayer.tsx`, run `node scripts/ground/gen-horizon.mjs --write`, then `--check`.
4. If colours, fonts or the portrait change: regenerate `public/og.png` per `scripts/og/README.md` (keep `/og.png`, 1200×630, < 200 KB).
5. Run `tsc --noEmit`, `next lint`, `next build`.
6. Lighthouse mobile budget: performance ≥ 95, accessibility 100, best practices 100, SEO 100, CLS 0, and a whole-page wheel-scroll layout-shift total < 0.01 (TBT is the pressure point: no new long tasks at 4× CPU).
7. Verify reduced motion, no-JS (hero stack plus the CSS ground) and both widths (1440, 390).
