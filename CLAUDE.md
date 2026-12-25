# Colditz Escape Enhanced

HD web version of Aperture Software's Colditz Escape (C, GPLv3). Live: https://asifsatt.github.io/colditz-escape-enhanced/
The first version is a separate project: https://github.com/asifsatt/colditz-escape-ios

## Layout

- `/*.c`, `/*.h`: the engine. Changes for this port are inside `#if defined(COLDITZ_EMBEDDED)`.
- `port/`: software renderer, clock, mixer. `port/colditz_embed.h` is the only interface that the page uses.
  `port/hint.c` works out hints; `port/map.c` has the floor plan and the timetable, `port/walk.c` tap to walk.
  The radar, Peek, Rewind and difficulty are in `port/embed.c`. Aids only read the game. Only Easy changes the guards, in `move_guards()`.
- `web/renderer.js`: the HD view (WebGL2), for the graphics modes Enhanced and Remake (Classic is the engine's own picture).
  Players see the names Original, Enhanced and HD; in the code and in saved settings they are `classic`, `enhanced` and `remake`.
  Remake also needs `web/figures.js` (people as jointed 3D figures, one pose per original sprite) and `web/materials.json` (what every
  pixel of the tiles is made of, made by `web/materials.py`).
  `web/art/`: Remake's furniture, doors and portraits. `models.js`, `items.js`, `floor.js` and `faces.js` are 3D models, `make.js` draws them with Chromium, and
  `pack.py` says which tile or sprite each one replaces (`fit` shows them over the original) and writes `art.webp` and `art.json`.
  The story pictures are 3D sets too: `sets.js` (camera, light, people, things) and `scenes.js` (the figures of `figures.js` with the heads of `faces.js`).
  `pictures.js` draws them as PNG; convert those to `web/art/story/*.webp`. Their words are in `STORY` in `web/page.html`.
  `web/page.html`: buttons, status bar, saves. `web/files.c`: files in memory.
- `Colditz Escape/`: the 1991 game data. Read only.

## Commands

- Test the engine after any C change: `CC=gcc port/tests/run_tests.sh` (`run_tests.sh 2000` is quicker, and `ONLY`/`SKIP` pick tests).
- Build: `pip install ziglang`, then `python3 web/build.py`. New exports go in the list in `web/build.py`.

## Rules

- Never edit the built files: `/index.html`, `/sw.js`, `/manifest.webmanifest`, `/*.png`, `web/dist/`. Edit `web/`, then build.
- GitHub Pages serves the top folder of `main`: pushing a build to `main` makes it live.
- When the page changes, raise the number in `CACHE` in `web/static/sw.js`.
- Don't change the savegame layout, the order of `pending_function` in `game.c`, or the storage prefix `colditz-enhanced/`.
  Both versions share one origin: never write to `colditz-escape/`, and keep the cache names apart.
- Menu text can only use characters from space to Z, in capitals.
- Design for landscape on an iPhone first.
