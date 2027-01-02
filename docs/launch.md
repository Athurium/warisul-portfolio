# Before and after going live

Nothing here has been deployed. Deploying needs the owner's go-ahead.

## Never tested

The site is tested automatically in headless Chromium (software WebGL, `#plain`, reduced motion, `1280x800` and `390x844` with touch), but has not yet been tested across all real devices and browsers. That leaves:

- [ ] other browsers: Safari, Firefox, Edge (plus real Chrome on desktop)
- [ ] a real graphics card. The WebGL code ran only through a software stand-in
- [ ] a real iPhone and a real Android phone, including touch, the address bar sliding away and rotation
- [ ] the 404 page on a real phone: a finger flick, a slow drag, and turning the phone halfway
- [ ] the 404 page on an older phone: whether it takes larger dots by itself soon enough when drawing is slow
- [ ] the 404 page on a high refresh rate screen
- [ ] smoothness of live scrolling. Press P and look at "late" and "worst ms" for each part
- [ ] scanning the QR code with a phone camera. It was read by software only
- [ ] saving the sunrise picture on a real phone. It is saved in headless Chromium, under the security headers, in `tests/cloudflare.spec.ts`
- [ ] screen readers and keyboard use from start to end

For comparison, an earlier build ran at 60 pictures a second in a cloud browser without a graphics card, with none late.

## Must be done before launch

- [ ] **The owner confirms the confidentiality wording** in [decisions.md](decisions.md). Also ask what "That section is gated" should point to, because this page has no gated section or link to one.
- [x] **Show the Quick, Draw! credit.** Added a `?` toggle button (`#gmi` / `#gmt`) inside `#gm` in `src/engine/page.js` showing `Trained on the “Quick, Draw!” dataset by Google (CC BY 4.0).`, and plain text inside `#game` in `src/components/Readable.astro`.
- [x] **Remove the old NDA text.** Removed `W.nda.h` and `W.nda.p` from `src/data/facts.js` (they were no longer shown, yet still claimed all client work was under NDA in the page source); kept `W.nda.a`, which is in use.
- [ ] **Decide how messages arrive.** The button copies the message and offers a mail link. Nothing is sent. The current site has a contact form with bot protection, so replacing it as it stands would lose that form.
- [x] **Head tags.** Built in `src/layouts/Base.astro` from `src/lib/seo.ts`: title, description, canonical address, Open Graph and Twitter tags, icons, web manifest, `theme-color` and JSON-LD (`Person`, `Orpheus`, `Athurium`, `Job Notified`, `WebSite`) matching the current site.
- [x] **Words without scripts.** `src/components/Readable.astro` puts the main text into `<main>` from `facts.js`; a `<noscript>` style shows it when scripts are off, and `src/engine/page.js` replaces `<main>` when scripts run.
- [x] **Look at job dates.** Replaced the hardcoded month `48` cap with a dynamic `new Date()` calculation (`>= 48`) in `src/data/facts.js`, `src/engine/world.js`, and `src/engine/page.js`, scaling the star-trail arc span and emitting `2027+` year ticks dynamically.
- [x] **Serve the 404 page with status 404.** `wrangler.jsonc` sets `not_found_handling: "404-page"`; checked locally with `wrangler dev`, where `/a/b/c` returns status 404 with the 404 page and no redirect. Check again on the first Cloudflare deploy.
- [x] **Keep the `workers.dev` preview out of search results.** `public/_headers` sends `X-Robots-Tag: noindex, nofollow` for `workers.dev` hosts only, leaving `warisul.com` untouched. Check the header on the first Cloudflare deploy.
- [x] **Send security headers.** `public/_headers` sets them for every response from a `/*` rule: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` (camera, microphone, geolocation and payment off), `Content-Security-Policy` and `Strict-Transport-Security` with a one-year `max-age`, no `includeSubDomains` and no `preload`, because other `warisul.com` names belong to other services. The policy allows only this site, plus `'unsafe-inline'` for the scripts and styles (they are inlined at build time; build-time hashes would be a bigger change and are left for later), `data:` and `blob:` for the portrait and the saved sunrise picture. `tests/cloudflare.spec.ts` reads the headers from `wrangler dev` and runs the page, the drawing game and the 404 page in a browser under them. Check the headers live on the first Cloudflare deploy.

## Worth doing

- [x] Host the three fonts with the site, so visitors make no request to Google. They live in `public/fonts/` with rules in `src/styles/fonts.css`.
- [x] Carry over `llms.txt`, `robots.txt` and the sitemap (`src/pages/robots.txt.ts`, `src/pages/sitemap.xml.ts`, `public/llms.txt`).
- [x] Redirect the old section links (`#hero`, `#software`, `#websites`, `#how-it-works`, `#about-nda`, `#contact`) via `history.replaceState` and scroll in `src/engine/page.js`, with no-JS anchor targets in `src/components/Readable.astro`.
- [x] Give `qd_model.js` (about 400 KB, loaded only when someone draws) a week-long cache in `public/_headers`.
- [ ] Shorten the source with a minifier, if size matters. The page is about 240 KB before compression.

## How to deploy

The plan is in the [README](../README.md#deployment).

### Cloudflare Workers Builds setup

Check these settings when connecting `warisul-portfolio` to Cloudflare Workers Builds:

- **Node version:** `.node-version` (`26.15.1`) is detected natively by Cloudflare Workers Builds, so no `NODE_VERSION` environment variable is needed.
- **Settings -> Build:** start with `release/v3.0.0` as the exact Production branch (wildcards are not supported for the Production branch), with no custom domain attached until launch. Leave preview builds off for other branches unless filtered under **Settings -> Build -> Branch control -> Include** (supports trailing `*` wildcards), because enabling preview builds without an `Include` filter would try to build `prod` and `v2.x`, neither of which has a Wrangler config. Set **Build watch paths -> Exclude paths** to `docs/*`, `tests/*`, `scripts/*`, `.github/*`, `*.md`, `playwright.config.ts`, `biome.json` so non-site edits do not burn builds.
- **Build-token permissions:** static `npx wrangler deploy` succeeds without `email_routing_*` or `artifacts_*` permissions, so that dashboard warning banner can be ignored.
- **Preview config:** in `wrangler.jsonc`, `"preview_urls": true` silences Wrangler `4.177.0`'s default-enabled warning on `npx wrangler deploy`, while `"previews": {}` is required so non-interactive `npx wrangler preview` does not fail with an error (`ensurePreviewsConfig`).
- **First live preview check:** verify `X-Robots-Tag: noindex, nofollow` live on both `<worker>.<account>.workers.dev` and the preview hostname emitted by `npx wrangler preview` (`<preview-name>-<worker>.<subdomain>.workers.dev`, two subdomain labels before `workers.dev`, matching `https://:worker.:account.workers.dev/*` in `public/_headers`). Check the security headers on the same two addresses with `curl -I`, each sent once and `Strict-Transport-Security` without `includeSubDomains`.

## After launch

- [ ] Check speed on real devices, and compare it with the numbers from the P panel.
- [ ] Scan the QR code from the live page. It points to warisul.com.
- [ ] Send a test message.
- [ ] Watch that both links, projects.warisul.com and homelab.athurium.com, answer. This page depends on them.
- [ ] `workbench.warisul.com`, `live.warisul.com` and `status.athurium.com` must answer before the next deploy.
