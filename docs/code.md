# How the code works

Code now lives in `src/` and `public/`. `prototype/` stays as a reference until browser tests are added. See the [README](../README.md#file-structure).

## Files in `src/` and `public/`

| File | What it holds |
|---|---|
| `src/pages/index.astro` | The page shell, head tags, fonts, and the script and style load order |
| `public/qd_infer.js`, `public/qd_model.js` | The drawing network and its weights, loaded only when someone draws |
| `src/data/facts.js` | Facts (`globalThis.W`: name, jobs, links, texts) |
| `src/engine/kit.js` | Small helpers, `Pad` (drawing game) and `Letter` (message) |
| `src/assets/me.webp` | The portrait, put into `window.ME` as a data URI by the build |
| `src/styles/page.css` | Page styles |
| `src/engine/page.js` | Words, scrolling, all controls. The largest file |
| `src/engine/world.js` | The scenes, the timeline, the camera, the hours |
| `src/engine/engine.js` | The eye, light, inks and the drawing without a graphics card |
| `src/engine/gl.js` | The same picture made by the graphics card (WebGL) |
| `src/engine/many.js` | The plain of little apps, the QR code, the flock, the conversation and bridge pieces |
| `src/engine/span.js` | Bridge details, load test, the three boats |
| `src/engine/isles.js` | The Workshop and homelab piers |
| `prototype/tools/` | Checks for the reference prototype in `prototype/` |

The code is written tightly, with short names and long lines, and with plain comments above each idea. The engine files have no imports: every file adds to `window.ENG`, `window.WORLD` or `window.W`. Order matters and is set in `src/pages/index.astro`: facts, kit, portrait, engine, many, gl, isles, span, world, page.

## The main ideas

**One sheet.** `NU` by `NV` points (181 by 37). Each scene is a function in `Q` (in `world.js`) that says where every point goes, which material it has, and where the sheet is cut. Between two scenes every point travels from one to the other.

**Three tables run the story,** all in `world.js`, all keyed by position:

- `L`: from where to where the sheet changes into which scene, and in what order the points leave.
- `CAM`: where the eye is. Columns are position, x, y, z, turn, centre across, height of the horizon, zoom, extra steps back on a phone.
- `HRS`: the hour of the day, which picks the inks.

**Position.** `pos` runs from 0 to 11. The whole number is the part, the rest is how far through it you are. `posOf()` in `src/engine/page.js` works it out from the scroll. `WARPS` stretches the AI and app parts so that important moments get more road. `many` is a section of its own on the page, but not a whole number in the story: there `pos` stays at 1.999999 and `s.many` runs from 0 to 1.

| Part | 0 | 1 | many | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Section | hello | soft | many | ai | web | apps | game | how | about | nda | shelf | talk |
| Height (svh) | 270 | 700 | 760 | 1300 | 860 | 1120 | 190 | 1500 | 560 | 400 | 960 | by content |

**The flock.** Thousands of small boxes in `many.js`, with their own list of scenes. They make the cloud at the start, the AI answers, the strokes, the bridge and the lanterns.

**Words.** `UI` in `src/engine/page.js` has one function per part. It places the words by position, using `vis()` for showing and hiding and `tagAt()` for labels that hang on something in the scene.

**State.** `s` in `src/engine/page.js` is handed to the world for every picture. It holds the position, what the visitor pressed, and the measured places of the redacted strips and windows.

**Smooth scrolling.** The page follows the scroll on a damped spring. If a device stays slow, the dots get coarser, but only at a change of part, so nobody sees a jump. All scenes are run once in the background after load, so none is new to the machine when it appears.

## Where to change things

| To change | Go to |
|---|---|
| Name, jobs, links, most texts | `W` in `src/data/facts.js` |
| Job arcs in the sky | `JB` in `src/engine/world.js`, in months since January 2023, and `lerp(10,48.3,…)` in both `src/engine/page.js` and `src/engine/world.js` for "today" |
| Confidentiality lines | `const NDA` in `src/engine/page.js` |
| Services in the homelab | `W.lab.tools` in `src/data/facts.js`, and the rack in `src/engine/isles.js` |
| Stops of "See all" | `const MAP` in `src/engine/page.js` |
| Choices of "In short" | `const NEED` and `STEP` in `src/engine/page.js` |
| Client website demo | `CODE`, `BL` and the `#fr` block in `src/engine/page.js` |
| Length of a part | the number in its `act('id', height, …)` in `src/engine/page.js` |
| Inks through the day | `HOURS` in `src/engine/engine.js` |
| What the QR code says | the code rows in `src/engine/many.js`. It is a version 1-M code (21 by 21), made for `HTTPS://WARISUL.COM` |
| Page title, fonts, head tags | `src/pages/index.astro` |

## Checks

For the Astro site, run `npm run check` and `npm run build` from the repo root. Nothing tests the drawing code in `src/` automatically until browser tests are added, so check drawing changes by hand with `npm run dev` (including scanning the QR code).

The tools in `prototype/tools/` test only `prototype/` (not `src/`), after `npm ci` (`index.html` and `src/` in these commands mean `prototype/index.html` and `prototype/src/`):

| Command | What it does |
|---|---|
| `npm run check` | `prototype/index.html` matches `prototype/src/`; the page runs at 1280, 390 and with reduced motion, and the main controls are pressed; the QR code is read back at four sizes and four moments |
| `npm run smooth` | Walks the page and lists slow pictures and sudden jumps. Takes a few minutes. Lists some fast but intended movements too |
| `npm run cost` | The page's own work per picture. Reference: middle 1.5 ms, 95% 3.8 ms, worst 14.5 ms |
| `node shot.js cpu out.png 480 300 1 2 6.5 6.9` | Pictures of positions, without a browser: size, scale, columns, positions. Add `,many=.5` or any other state |
| `xvfb-run -a node shot.js gl …` | The same through WebGL. Needs `gl` and `xvfb` |
| `node snap.js dir 390 844 a~6.5 b~9.2`, then `python3 snap.py dir out.png 4 .5` | Lays out words and picture together without a browser. Make `dir` first, and run `pip install -r requirements.txt` |

`snap.py` is a rough stand-in for a browser. Ignore these in its pictures: the dial line as a black shape, hero letters on top of each other, an empty portrait, and a missing browser frame. It needs the fonts installed on the machine.

**In a real browser** the console has `HZ`. `scrollTo(0, HZ.y(6.5))` goes to a position, `scrollTo(0, HZ.y(1, .6))` into the thousand, `HZ.tell()` prints the speed, `HZ.cpu` says whether the graphics card is off.
