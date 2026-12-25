# Colditz Escape Enhanced

Colditz Escape with high-definition graphics and smoother animation, for phones and computers.

**Play it: https://asifsatt.github.io/colditz-escape-enhanced/**

On an iPhone, open the link in Safari, then Share, Add to Home Screen, to play full screen and offline.

## What is new

- **HD graphics:** smooth outlines, stone, wood and cloth textures, fire light, shadows, day and night, at the full resolution of the screen.
  The original look is still there: Menu, Options, GFX Smoothing.
- **Smoother animation:** people and the castle move on every frame, with in-between poses.
- **Radar** of the guards nearby, with a warning in restricted areas and when a guard is close enough to catch you.
- **Peek** tells what is behind a locked door, and what opens it.
- **Hint** tells what to do next.
- **Map** of the rooms that you know, with locked doors and where every prisoner is.
- **Countdown** to roll calls and to when prisoners have to be in their quarters, with the way there.
- **Tap to walk:** tap a place or a door. The stick works at the same time, and Settings has the choice.
- **Rewind** about 30 seconds, also when somebody was just caught or shot.
- **Difficulty:** Easy has slower guards, Expert has none of the aids.

On Normal, the rules of the game are the same. Games saved in the
[first web version](https://asifsatt.github.io/colditz-escape-ios/) in the same browser are copied over the first time.

## Build and test

    pip install ziglang
    python3 web/build.py
    CC=gcc port/tests/run_tests.sh

## Credits and licence

Based on [Colditz Escape](https://github.com/aperture-software/colditz-escape) by Aperture Software, a rewritten engine for
"Escape from Colditz" (Digital Magic Software, 1991; design and programming by Mike Halsall and John Law, music by Bjorn Lynne).
The engine and the changes here are licensed under the GNU GPL version 3 or later: see `LICENSING.txt` and `docs/licenses/`.
The game data in `Colditz Escape/` belongs to its original authors and is not covered by the GPL.
