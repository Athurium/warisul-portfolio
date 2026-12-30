# How the code works

## Files in `v6/`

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
