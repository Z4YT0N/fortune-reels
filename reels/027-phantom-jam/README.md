# 027 — Phantom jam («وش فيه قدام؟»)

A vertical film (1080×1920, 30 fps, 27.5 s, 118 BPM) about the traffic jam that has no cause. A real car-following
simulation of 22 cars runs on a road that is one part of the FortuneCode clover. Time is height: each car leaves a rope,
so the traffic weaves a vase and the jam is a white scar in it. The same cars play the music when they cross a line.

- `out/fc-phantom-jam.mp4` master, `out/fc-phantom-jam-web.mp4` web copy, `out/covers/` cover, `caption.txt` caption.
- `SCRIPT.md` idea, viral source, words, decisions. `SOURCES.md` facts. `REVIEW.md` what was wrong and what changed.

## How it is built

Everything is computed. No footage, no model or picture from outside, no random numbers.

| File | What it does |
|---|---|
| `tools/road.py` → `data/road.json` | takes the two strokes of the brand mark (`assets/logo/mark.svg`) and turns them into roads |
| `tools/sim.mjs` → `data/sim.json` | the traffic: 21 drivers (OV-FTL), one touch of the brakes, one car driven by code (FollowerStopper) |
| `tools/car.py` → `data/car.mesh` | the car, from a distance function |
| `tools/mark_field.py` → `data/mark.field`, `outline.json` | distance to the road's edge and the place along it, for the road shader |
| `js/timeline.mjs` | the only clock: beats, cues, and film time → traffic time (`tau`) |
| `js/world.mjs`, `js/film.mjs` | where each car, camera and word is at any moment `t`; no memory between frames |
| `js/shaders.js`, `js/gl.js` | the WebGL2 renderer: 64 samples a frame give motion blur, focus and soft shadows |
| `audio/score.mjs` | the score, played by `data/sim.json` on the same clock |

The other files in `tools/` are the shared engine's; `film.mjs`, `finish.mjs` and `tile.py` are this film's own.

## Render again

From this folder (Node 22, Python 3 with numpy and Pillow, ffmpeg, Brave or Chrome with a real graphics card):

```bash
S=../../engine/tools/slot.sh
bash $S look   node audio/score.mjs out/music.wav --report
bash $S look   node tools/film.mjs still 0b 20b 34b --scale .5 --spp 24     # frames to look at, in beats
bash $S render node tools/film.mjs film --spp 64 --out out/film.mp4         # picture only
bash $S look   node tools/finish.mjs                                        # sound on, master and web copy
bash $S look   node tools/qa.mjs out/fc-phantom-jam.mp4
```

To replace a few frames, render them with `--range a-b --out out/patch.mp4`, splice them into `out/film.mp4`, then run `finish.mjs`. `out/film-v1.mp4` and
`out/patch.mp4` are the picture before the last fix and its new frames; they can be deleted.

The page lint and `tools/capture.mjs`, `render.mjs`, `plan-check.mjs`, `export-timeline.mjs` come with the shared engine and are not used here.

Data files are kept. Rebuild them only if the road or the traffic changes: `python tools/road.py`, `node tools/sim.mjs`,
`python tools/car.py`, `python tools/mark_field.py`.
