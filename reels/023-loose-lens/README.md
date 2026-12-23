# 023 · العدسة المعلّقة («The loose lens»)

A 26.8-second vertical film, 1080×1920 at 30 fps, no cuts, 104 BPM, with no voice: music, recorded hits and the words on screen. Shake your phone and something knocks. It is not broken: the camera's lens hangs loose inside it. Open the camera, shake it again, and it goes quiet, because magnets now hold the lens still while everything else shakes. That is how a trembling hand takes a steady picture. The lens then focuses on the FortuneCode mark.

- Nothing is sold: no offer, price, phone number, link or call to action, in the film or in the caption.
- The free play of the lens is drawn about ten times too large, and the film says so. Facts and quotes: `SOURCES.md`. Idea, scores and beats: `SCRIPT.md`. Fix rounds: `REVIEW.md`.
- The picture was timed on a voice-over that the owner rejected on 2026-12-23. The two takes stay in `audio/vo/`; nothing uses them.

## Files

| Path | What it is |
|---|---|
| `js/timeline.mjs` | The one timeline: knocks and cues, plus the places of the unused voice. `node js/timeline.mjs` writes `blender/timeline.json`. |
| `blender/copy.json` | The words on screen. `python blender/outlines.py` shapes them (Arabic joining) into `outlines.json`. |
| `blender/motion.py` | Every movement as a pure function of time: shake, loose lens, catch, cutting plane, camera. |
| `blender/film.py` | The scene: phone, camera module, cut, light, words, mark. Cycles on OptiX. |
| `audio/score.mjs` | The score, on the same knocks and cues. |
| `tools/still.sh` | Renders frames through the shared slot of the machine. |
| `tools/safe.py` | Measures where every line of text sits on the screen while it is shown, against the safe zone. |
| `tools/build.mjs` | Frames and score to MP4, web copy and cover. |

## How to render

```bash
node js/timeline.mjs && python blender/outlines.py && python tools/safe.py   # after a change of times or words
bash tools/still.sh look --frames 1,250,440 --scale .4 --spp 24          # look at a few frames
node audio/score.mjs out/music.wav --report && node tools/audio-check.mjs out/music.wav
bash tools/still.sh render --range 0 804 --scale .5 --spp 14 --out out/draft && node tools/build.mjs --draft
bash tools/still.sh render --range 0 201 --spp 26 --out out/frames       # final, in parts; frames that exist are skipped
node tools/build.mjs && node tools/qa.mjs out/fc-loose-lens.mp4
```

A full-size frame takes about 4 seconds on the RTX 3060 (OptiX), 53 minutes for the film. After a change of the score only, run `node tools/build.mjs --sound`: it keeps the picture.

## Reuse

`blender/film.py` cuts any set of closed meshes with one moving plane, gives each part its own colour on the cut face and draws a green line around it (`cuttable`, `bake()`, `edge_group()`). Change the parts and keep the rest to open another object.

Synth and checks: Mort1d motion-graphics, MIT (`LICENSE-engine-Mort1d-MIT.txt`). Recorded sounds: sfx-kit, CC0, in `assets/sfx-library/` (not in git). Font: IBM Plex Sans Arabic, OFL.
