# Social share image (`/og.png`, 1200×630)

`og.html` is the template (same fonts and colours as the site; the three
font files in `fonts/` are the Latin subsets Next.js ships; the portrait is
`public/ppic.png`). To regenerate `public/og.png` from the repo root:

```sh
CHROME=$(find ~/.cache/ms-playwright -type f -name chrome -perm -u+x | head -1); "$CHROME" --headless=new --no-sandbox --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=3000 --screenshot=public/og.png "file://$PWD/scripts/og/og.html" && python3 scripts/og/shrink.py
```

`shrink.py` (needs Pillow) palette-quantizes the PNG to keep it under 200 KB.
Keep the path `/og.png` and the 1200×630 size: the page metadata points at it.
