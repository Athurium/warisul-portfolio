# Living horizon: start here

You are looking at a finished design for **warisul.com**, the personal site of SM Warisul Alam Rafin. This file is written so that an AI agent or a developer with no history can pick it up.

- **State:** version 6 is **locked** (30 Dec 2026). The owner wants the rest done on another platform after deployment. Don't redesign it unless the owner asks.
- **The page:** `v6/index.html`, plus `v6/qd_infer.js` and `v6/qd_model.js` beside it. It is a static page with no framework and no server.
- **The source:** `v6/src/`. Never edit `v6/index.html` by hand, because it is built from `src/`.
- **Not live:** the site at warisul.com is a different, older design in another repo. Nothing here has touched it.

## What to read

| You want to | Read |
|---|---|
| Know what the owner chose, rejected and why | [docs/decisions.md](docs/decisions.md) |
| See every scene and what visitors can do | [docs/scenes.md](docs/scenes.md) |
| Change the code, or find where something lives | [docs/code.md](docs/code.md) |
| Check credits, licences, fonts and outside links | [docs/resources.md](docs/resources.md) |
| Put it live, or know what is unfinished and untested | [docs/launch.md](docs/launch.md) |

## Five-minute start

```bash
cd portfolio-designs/02-living-horizon/v6
python3 -m http.server 8000      # then open http://localhost:8000
```

To change something:

```bash
# edit files in src/, then
