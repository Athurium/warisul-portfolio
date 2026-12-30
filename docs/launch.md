# Before and after going live

Nothing here has been deployed. Deploying needs the owner's go-ahead.

## Never tested

The prototype has **not been seen in a real browser**. It was checked in code, as still pictures of the scenes, and in a rough layout tool at 1280x800, 1920x1080, 820x1180, 844x390, 390x844 and 360x640. That leaves:

- [ ] any real browser: Chrome, Safari, Firefox, Edge
- [ ] a real graphics card. The WebGL code ran only through a software stand-in
- [ ] a real iPhone and a real Android phone, including touch, the address bar sliding away and rotation
- [ ] smoothness of live scrolling. Press P and look at "late" and "worst ms" for each part
- [ ] scanning the QR code with a phone camera. It was read by software only
- [ ] saving the sunrise picture, "Copy my message", and dragging the browser window
- [ ] screen readers and keyboard use from start to end

For comparison, an earlier build ran at 60 pictures a second in a cloud browser without a graphics card, with none late.

## Must be done before launch

- [ ] **The owner confirms the confidentiality wording** in [decisions.md](decisions.md). Also ask what "That section is gated" should point to, because this page has no gated section or link to one.
- [ ] **Show the Quick, Draw! credit.** The current site has "Trained on the “Quick, Draw!” dataset by Google (CC BY 4.0)". The prototype left it out, and the licence asks for it. Add a small line in the drawing part or the footer.
- [ ] **Remove the old NDA text.** `W.nda.h` and `W.nda.p` in `src/kit.js` are no longer shown, but they still say that all client work is under NDA, and anyone can read them in the page's code. Keep `W.nda.a`, which is in use.
- [ ] **Decide how messages arrive.** The button copies the message and offers a mail link. Nothing is sent. The current site has a contact form with bot protection, so replacing it as it stands would lose that form.
- [ ] **Head tags,** now in `prototype/tools/build.py`: a real title (now a placeholder), a description, canonical address, Open Graph picture, icons and the `Person` data from the current site. Remove the `claude:search` tag, which is only for the private preview.
- [ ] **Words without scripts.** All words are made by JavaScript, so search engines, link previews and visitors without scripts get an empty page. Put the main text into the HTML, or build it ahead of time.
- [ ] **Look at job dates.** They run to December 2026. "Present" stops at month 48, so the star trails need a new end date in 2027.

## Worth doing

- [ ] Host the three fonts with the site, so visitors make no request to Google.
- [ ] Carry over `llms.txt`, `robots.txt`, the sitemap and the old section links (`#software`, `#contact` and so on), or redirect them.
- [ ] Give `qd_model.js` (about 400 KB, loaded only when someone draws) a long cache time.
- [ ] Shorten the source with a minifier, if size matters. The page is about 220 KB before compression.

## How to deploy

The plan is in the [README](../README.md#deployment).

## After launch

- [ ] Check speed on real devices, and compare it with the numbers from the P panel.
- [ ] Scan the QR code from the live page. It points to warisul.com.
- [ ] Send a test message.
- [ ] Watch that both warisul.com links, projects and homelab, answer. This page depends on them.
