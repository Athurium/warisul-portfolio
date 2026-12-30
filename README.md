# Warisul's Portfolio

**v3.0.0 · Codename: Living Horizon**

The personal site of SM Warisul Alam Rafin, Chief Vision Officer at Orpheus and founder of Athurium. It will replace the current site at [warisul.com](https://warisul.com).

One sheet of land carries the whole page. It starts at 5:40 in the morning, folds into software, AI, a website, an app and a bridge as you scroll, and ends in the next sunrise.

![Nineteen scenes of the page on a desktop screen](docs/scenes-desktop.png)

## Status

**In development.** The design works as a prototype in `prototype/`. The Astro site described below is planned and not built yet.

To see the prototype:

```bash
python3 -m http.server 8000 -d prototype   # then open http://localhost:8000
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

The animation is plain JavaScript on a canvas, with its own scrolling. There is no UI framework, CSS framework or animation library, and no Cloudflare adapter, because the site is fully static.

Type checking runs with `npx tsc --noEmit --runExternalCode`. The content mapper must also be registered in `tsconfig.json`. Without that, the command passes and skips `.astro` files.

## File structure

The target layout:

```text
src/
  pages/
    index.astro          the page
    404.astro            not-found page
    robots.txt.ts        for search engines
    sitemap.xml.ts       for search engines
  layouts/Base.astro     head tags, share image, structured data
  components/            readable text for each section, contact form
  data/facts.js          name, jobs, links and texts, all in one place
  engine/                the animation: kit, engine, many, gl, isles, span, world, page
  styles/                page styles and fonts
  assets/                portrait and font files
public/                  copied as is: icons, share image, llms.txt, _headers, drawing model
tests/                   browser tests and the QR code check
scripts/                 speed and smoothness checks
docs/                    decisions, scenes, code notes, launch list
astro.config.mjs  wrangler.jsonc  tsconfig.json  biome.json  playwright.config.ts
package.json  .node-version  .gitignore  AGENTS.md  README.md  CHANGELOG.md
```

`prototype/` holds the working design today. Its code moves into `src/`, and the folder goes once the new build matches it in browser tests.
