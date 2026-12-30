# Warisul's Portfolio: start here

This is **v3.0.0** of warisul.com, the personal site of SM Warisul Alam Rafin. Its codename is **Living Horizon**. This file is written so that an AI agent or a developer with no history can pick it up.

- **State:** the design works as a prototype in `prototype/`. The Astro scaffold is set up with a placeholder page, checks and CI; the site itself is not migrated yet. The [README](README.md) has the stack, the file structure and the deployment plan.
- **The prototype:** `prototype/index.html`, plus `qd_infer.js` and `qd_model.js` beside it.
- **Its source:** `prototype/src/`. Never edit `prototype/index.html` by hand, because it is built from `src/`.
- **Not live:** warisul.com still runs the older design from the `prod` branch.
- **Git:** don't commit, push, tag or deploy unless the owner asks.

## What to read

| You want to | Read |
|---|---|
| Know what the owner chose, rejected and why | [docs/decisions.md](docs/decisions.md) |
| See every scene and what visitors can do | [docs/scenes.md](docs/scenes.md) |
| Change the code, or find where something lives | [docs/code.md](docs/code.md) |
| Check credits, licences, fonts and outside links | [docs/resources.md](docs/resources.md) |
| Put it live, or know what is unfinished and untested | [docs/launch.md](docs/launch.md) |

## Five-minute start

For the Astro site:

```bash
npm ci
npm run dev                      # then open http://localhost:4321
npm run check                    # astro sync, tsc and Biome
npm run build                    # static build into dist/
```

For the prototype:

```bash
cd prototype
python3 -m http.server 8000      # then open http://localhost:8000
```

To change something:

```bash
# edit files in src/, then
python3 tools/build.py           # writes index.html (Python 3 only, nothing to install)
cd tools && npm ci               # once, for the checks (Node 22 was used)
npm run check                    # build is up to date, no script errors, the QR code still reads
```

`npm run check` takes about two minutes. If the optional `gl` package fails to install, that is fine: only `shot.js gl` needs it.

## Rules that keep the design intact

1. One sheet of land becomes every scene. A new scene is a new shape for that sheet, not a new object with its own look.
2. Every scene change is a morph. No cuts, except the short fade when a visitor jumps far with "See all".
3. The page must stay smooth. The owner has complained about stutter before, so run `npm run cost` and `npm run smooth` after touching anything that draws.
4. The two ways of drawing must match: `gl.js` (graphics card) and `engine.js` (without one). Change both.
5. The QR code is real and must read as `HTTPS://WARISUL.COM` at every size. `npm run check` tests it.
6. Facts about the owner come from `src/kit.js` and `src/page.html`. Don't invent clients, numbers or claims.
7. These were rejected and should not come back: the pillar (or vase), the key, the four project cards, the "What I work with" list, and the particle blob in the conversation.
8. Never add client names or details. Work is under NDA.

## Known traps

- `pos` is the story position, from 0 to 11. It is not the same as scroll distance. See [docs/code.md](docs/code.md).
- The part called `many` sits inside position 1.999999 and has its own counter, `s.many`, from 0 to 1.
- After position 2.765 all depth values are counted from a new start (`SPL` and `SHF` in `world.js`).
- The side blocks around the QR code shrink on purpose. Larger ones stop scanners from reading it.
- The drawing game fails quietly if the two `qd_` files are missing.
- Job dates live in two places: `W.jobs` in `kit.js` and `JB` in `world.js`.
