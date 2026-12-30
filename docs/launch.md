# Before and after going live

Nothing here has been deployed, and the owner has not asked for it yet. Deploying needs the owner's go-ahead.

## Never tested

Version 6 has **not been seen in a real browser**. It was checked in code, as still pictures of the scenes, and in a rough layout tool at 1280x800, 1920x1080, 820x1180, 844x390, 390x844 and 360x640. That leaves:

- [ ] any real browser: Chrome, Safari, Firefox, Edge
- [ ] a real graphics card. The WebGL code ran only through a software stand-in
- [ ] a real iPhone and a real Android phone, including touch, the address bar sliding away and rotation
- [ ] smoothness of live scrolling. Press P and look at "late" and "worst ms" for each part
- [ ] scanning the QR code with a phone camera. It was read by software only
- [ ] saving the sunrise picture, "Copy my message", and dragging the browser window
- [ ] screen readers and keyboard use from start to end

For comparison, version 5 ran at 60 pictures a second in a cloud browser without a graphics card, with none late.

## Must be done before launch

- [ ] **The owner confirms the confidentiality wording** in [decisions.md](decisions.md). Also ask what "That section is gated" should point to, because this page has no gated section or link to one.
- [ ] **Show the Quick, Draw! credit.** The current site has "Trained on the “Quick, Draw!” dataset by Google (CC BY 4.0)". Version 6 left it out, and the licence asks for it. Add a small line in the drawing part or the footer.
- [ ] **Remove the old NDA text.** `W.nda.h` and `W.nda.p` in `src/kit.js` are no longer shown, but they still say that all client work is under NDA, and anyone can read them in the page's code. Keep `W.nda.a`, which is in use.
- [ ] **Decide how messages arrive.** The button copies the message and offers a mail link. Nothing is sent. The current site has a contact form with bot protection, so replacing it as it stands would lose that form.
- [ ] **Head tags,** in `tools/build.py`: a real title (now "Living horizon 6"), a description, canonical address, Open Graph picture, icons and the `Person` data from the current site. Remove the `claude:search` tag, which is only for the private preview.
- [ ] **Words without scripts.** All words are made by JavaScript, so search engines, link previews and visitors without scripts get an empty page. Put the main text into the HTML, or build it ahead of time.
- [ ] **Look at job dates.** They run to December 2026. "Present" stops at month 48, so the star trails need a new end date in 2027.

## Worth doing

- [ ] Host the three fonts with the site, so visitors make no request to Google.
- [ ] Carry over `llms.txt`, `robots.txt`, the sitemap and the old section links (`#software`, `#contact` and so on), or redirect them.
- [ ] Give `qd_model.js` (about 400 KB, loaded only when someone draws) a long cache time.
- [ ] Shorten the source with a minifier, if size matters. The page is about 220 KB before compression.

## How to deploy

It is three static files: `index.html`, `qd_infer.js` and `qd_model.js`. Any static host works, and there is no build step on the server. Keep the three together at the same level.

The current site is a Next.js static export on Cloudflare Pages, in its own repo, where the `prod` branch is what visitors see. Two ways in:

1. **Replace it.** Serve the three files as the site, with the icons, headers and `llms.txt` from the old one. Simplest.
2. **Move it into Next.js.** Put the files in `public/` and serve them at the root, or make the page a client component that loads the scripts in the order given in [code.md](code.md). Choose this only if the site needs more pages.

Either way, use a preview address first and go through the lists above there.

## After launch

- [ ] Check speed on real devices, and compare it with the numbers from the P panel.
- [ ] Scan the QR code from the live page. It points to warisul.com.
- [ ] Send a test message.
- [ ] Watch that both warisul.com links, projects and homelab, answer. This page depends on them.
