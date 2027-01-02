![Warisul's Portfolio v3.0.0 — Horizon](docs/banner.png)

# Warisul's Portfolio

**v3.0.0 · Codename: Horizon**

The personal site of SM Warisul Alam Rafin, Chief Vision Officer at Orpheus Pvt. Ltd. and founder of Athurium. It will replace the current site at [warisul.com](https://warisul.com).

One sheet of land carries the whole page. It starts at 5:40 in the morning, folds into software, AI, a website, an app and a bridge as you scroll, and ends in the next sunrise.

![Nineteen scenes of the page on a desktop screen](docs/scenes-desktop.png)

## Status

**In development.** The site builds from `src/` with Astro into `dist/`, with browser tests in `tests/` and engine checks in `scripts/`.

To run the Astro site and checks:

```bash
npm ci
npm run dev        # local server
npm run check      # types, lint and formatting
npm run build      # static build into dist/
npm test           # browser tests against dist/
npm run qr         # QR check on CPU renderer
npm run cost       # per-frame cost on stubbed WebGL
npm run smooth     # slow frame and jump scan
```

## Stack

| Package | Version | Job |
|---|---|---|
| Node.js (LTS) | 26.15.1 | Runs the build |
| `astro` | 7.5.5 | Builds the site as static files |
| `typescript` | 7.1.2 | Type checking |
| `@astrojs/ts-content-mapper` | 0.2.1 | Lets TypeScript check `.astro` files |
| `@types/node` | 26.6.12 | Types for config and test files |
| `@biomejs/biome` | 2.6.12 | Linting and formatting |
| `@playwright/test` | 1.66.1 | Tests in real browsers |
| `jsqr` | 1.4.0 | Checks that the QR code still scans |
| `wrangler` | 4.177.0 | Previews and deploys on Cloudflare Workers |

The animation is plain JavaScript on a canvas, with its own scrolling. The fonts are self-hosted from `public/fonts/` (no Google Fonts requests), and the main text is in the HTML so it reads without JavaScript. There is no UI framework, CSS framework or animation library, and no Cloudflare adapter, because the site is fully static.

Type checking runs with `npx tsc --noEmit --runExternalCode`. The content mapper must also be registered in `tsconfig.json`. Without that, the command passes and skips `.astro` files.

## File structure

The target layout:

```text
src/
  pages/
    index.astro          the page shell and script order
    404.astro            not-found page ("The little world")
    robots.txt.ts        /robots.txt
    sitemap.xml.ts       /sitemap.xml
  layouts/Base.astro     head tags, share image, icons, fonts CSS, JSON-LD
  components/            Readable.astro: main text shown when scripts are off
  data/facts.js          name, jobs, links and texts, all in one place
  lib/                   facts reader and SEO/JSON-LD data, used at build time
  engine/                the animation: kit, engine, many, gl, isles, span, world, page
  404/                   the 404 page: engine, world, page
  styles/                page.css, 404.css, fonts.css, readable.css
  assets/                portrait (me.webp)
public/                  copied as is: fonts/, icons, site.webmanifest, og.png, ppic.png, llms.txt, _headers, drawing model
tests/                   browser tests (11 Playwright specs and shared helpers)
scripts/                 speed, smoothness and QR checks, with load.js as the shared engine loader
docs/                    decisions, scenes, code notes, launch list
astro.config.mjs  wrangler.jsonc  tsconfig.json  biome.json  playwright.config.ts
package.json  .node-version  .gitignore  AGENTS.md  README.md  CHANGELOG.md
```

## Deployment

The site will run on **Cloudflare Workers** as static files. The current site stays on Cloudflare Pages (project `portfolio-v2`, branch `prod`) until launch.

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Output folder | `dist/`, set in `wrangler.jsonc` |
| Deploy command | `npx wrangler deploy` |
| Preview config | `"preview_urls": true` and `"previews": {}` in `wrangler.jsonc` |
| Node version | read from `.node-version` (`26.15.1`, detected natively) |
| Cache headers | `public/_headers` |
| Security headers | `public/_headers`, on every response |
| Preview noindex | `public/_headers`, for `workers.dev` hosts only |

To check the Worker setup locally, run `npm run build` and then `npx wrangler dev`. `wrangler.jsonc` has no routes or custom domain, so `warisul.com` is not touched.

### Before launch

1. Exclude `release/v3.0.0` from preview builds in the Pages project, which is set up for the current site.
2. Create a Worker, connect this repo and set its production branch to `release/v3.0.0`. It gets a `workers.dev` address, separate from warisul.com.
3. Leave preview builds off for other branches unless filtered under `Settings -> Build -> Branch control -> Include` (supports trailing `*` wildcards), because `prod` and `v2.x` have no Wrangler config. See [Cloudflare Workers Builds setup](docs/launch.md#cloudflare-workers-builds-setup) for branch filters, build watch paths, token warnings and preview checks.
4. Keep the `workers.dev` address out of search results. `public/_headers` already sends `X-Robots-Tag: noindex, nofollow` for `workers.dev` hosts, and leaves `warisul.com` alone.
5. Work through the [launch list](docs/launch.md) on real devices.

### Launch

1. Turn off automatic production builds in the Pages project.
2. Merge `release/v3.0.0` into `prod` by pull request, and set the Worker's production branch to `prod`.
3. Move `warisul.com` from the Pages project to the Worker. Cloudflare needs the old DNS record removed first, so expect a short gap.
4. Check that `www.warisul.com` still redirects, and that Email Address Obfuscation is still off.
5. Tag `v3.0.0` and publish the release from the changelog.

### Rollback

Move `warisul.com` back to the Pages project, which keeps its last build. Don't delete that project until the new site has proven itself.

## Branches

| Branch | Purpose |
|---|---|
| `prod` | The live site |
| `release/v3.0.0` | This version, until launch |
| `v2.x` | The current design, kept for fixes and reference |

## Documentation

| File | What is in it |
|---|---|
| [AGENTS.md](AGENTS.md) | Rules and quick start for coding agents |
| [docs/decisions.md](docs/decisions.md) | What was chosen, what was rejected and why |
| [docs/scenes.md](docs/scenes.md) | Every scene and what visitors can do |
| [docs/code.md](docs/code.md) | How the animation works and where to change things |
| [docs/resources.md](docs/resources.md) | Credits, licences and outside links |
| [docs/launch.md](docs/launch.md) | What is untested or unfinished |
