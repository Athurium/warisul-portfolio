# How the code works

Paths here are inside `prototype/`, until the code moves to `src/` in the Astro build. See the [README](../README.md#file-structure).

## Files in `prototype/`

| File | What it holds |
|---|---|
| `index.html` | The built page. Don't edit it by hand |
| `qd_infer.js`, `qd_model.js` | The drawing network and its weights, loaded only when someone draws |
| `src/kit.js` | Facts (`window.W`: name, jobs, links, texts) and small helpers. Also `Pad` (drawing game) and `Letter` (message) |
| `src/me.webp` | The portrait, put into the page as text by the build |
| `src/page.html` | Styles, HTML, words, scrolling, all controls. The largest file |
| `src/world.js` | The scenes, the timeline, the camera, the hours |
| `src/engine.js` | The eye, light, inks and the drawing without a graphics card |
| `src/gl.js` | The same picture made by the graphics card (WebGL) |
| `src/many.js` | The plain of little apps, the QR code, the flock, the conversation and bridge pieces |
| `src/span.js` | Bridge details, load test, the three boats |
| `src/isles.js` | The Workshop and homelab piers |
| `tools/` | Build and checks |

The code is written tightly, with short names and long lines, and with plain comments above each idea. It has no imports: every file adds to `window.ENG`, `window.WORLD` or `window.W`. Order matters and is set in `tools/build.py`: kit, portrait, engine, many, gl, isles, span, world, page.

## The main ideas

**One sheet.** `NU` by `NV` points (181 by 37). Each scene is a function in `Q` (in `world.js`) that says where every point goes, which material it has, and where the sheet is cut. Between two scenes every point travels from one to the other.

**Three tables run the story,** all in `world.js`, all keyed by position:

- `L`: from where to where the sheet changes into which scene, and in what order the points leave.
- `CAM`: where the eye is. Columns are position, x, y, z, turn, centre across, height of the horizon, zoom, extra steps back on a phone.
- `HRS`: the hour of the day, which picks the inks.

**Position.** `pos` runs from 0 to 11. The whole number is the part, the rest is how far through it you are. `posOf()` in `page.html` works it out from the scroll. `WARPS` stretches the AI and app parts so that important moments get more road. `many` is a section of its own on the page, but not a whole number in the story: there `pos` stays at 1.999999 and `s.many` runs from 0 to 1.

| Part | 0 | 1 | many | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Section | hello | soft | many | ai | web | apps | game | how | about | nda | shelf | talk |
| Height (svh) | 270 | 700 | 760 | 1300 | 860 | 1120 | 190 | 1500 | 560 | 400 | 960 | by content |

**The flock.** Thousands of small boxes in `many.js`, with their own list of scenes. They make the cloud at the start, the AI answers, the strokes, the bridge and the lanterns.

**Words.** `UI` in `page.html` has one function per part. It places the words by position, using `vis()` for showing and hiding and `tagAt()` for labels that hang on something in the scene.

**State.** `s` in `page.html` is handed to the world for every picture. It holds the position, what the visitor pressed, and the measured places of the redacted strips and windows.

**Smooth scrolling.** The page follows the scroll on a damped spring. If a device stays slow, the dots get coarser, but only at a change of part, so nobody sees a jump. All scenes are run once in the background after load, so none is new to the machine when it appears.

## Where to change things

| To change | Go to |
|---|---|
| Name, jobs, links, most texts | `W` in `src/kit.js` |
| Job arcs in the sky | `JB` in `src/world.js`, in months since January 2023, and `lerp(10,48.3,…)` in both `page.html` and `world.js` for "today" |
| Confidentiality lines | `const NDA` in `src/page.html` |
| Services in the homelab | `W.lab.tools` in `kit.js`, and the rack in `isles.js` |
| Stops of "See all" | `const MAP` in `src/page.html` |
| Choices of "In short" | `const NEED` and `STEP` in `src/page.html` |
| Client website demo | `CODE`, `BL` and the `#fr` block in `src/page.html` |
| Length of a part | the number in its `act('id', height, …)` in `src/page.html` |
| Inks through the day | `HOURS` in `src/engine.js` |
| What the QR code says | the code rows in `src/many.js`. It is a version 1-M code (21 by 21), made for `HTTPS://WARISUL.COM` |
| Page title, fonts, head tags | `tools/build.py` |

## Checks

Run from `prototype/tools`, after `npm ci`.

| Command | What it does |
|---|---|
| `npm run check` | `index.html` matches `src/`; the page runs at 1280, 390 and with reduced motion, and the main controls are pressed; the QR code is read back at four sizes and four moments |
| `npm run smooth` | Walks the page and lists slow pictures and sudden jumps. Takes a few minutes. Lists some fast but intended movements too |
| `npm run cost` | The page's own work per picture. Reference: middle 1.5 ms, 95% 3.8 ms, worst 14.5 ms |
| `node shot.js cpu out.png 480 300 1 2 6.5 6.9` | Pictures of positions, without a browser: size, scale, columns, positions. Add `,many=.5` or any other state |
| `xvfb-run -a node shot.js gl …` | The same through WebGL. Needs `gl` and `xvfb` |
| `node snap.js dir 390 844 a~6.5 b~9.2`, then `python3 snap.py dir out.png 4 .5` | Lays out words and picture together without a browser. Make `dir` first, and run `pip install -r requirements.txt` |

`snap.py` is a rough stand-in for a browser. Ignore these in its pictures: the dial line as a black shape, hero letters on top of each other, an empty portrait, and a missing browser frame. It needs the fonts installed on the machine.

**In a real browser** the console has `HZ`. `scrollTo(0, HZ.y(6.5))` goes to a position, `scrollTo(0, HZ.y(1, .6))` into the thousand, `HZ.tell()` prints the speed, `HZ.cpu` says whether the graphics card is off.
