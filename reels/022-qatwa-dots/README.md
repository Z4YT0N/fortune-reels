# 022 · «القطوة»

A field of still dots. Some of them hang on a cat, so she can be seen only while she moves. Pause the film, or take a screenshot, and she is gone. At 15 s the ground falls away as sand and she has been there all along. 25 s, 96 BPM, 1080×1920, 30 fps, no voice-over.

| Path | What it is |
|---|---|
| `js/timeline.mjs` | Every cue, in beats, for picture and sound |
| `js/cat.mjs` | The cat: distance model, skeleton, performance, the path of the green dot |
| `tools/bake.mjs` | Hangs the dots on the cat, frame by frame → `assets/data/cat.dots` (about 30 s) |
| `js/dots.js` · `js/type.js` | Reads the dots · builds words out of dots |
| `js/scenes/film.js` | The film, one canvas |
| `audio/score.mjs` | The score, synthesised, with CC0 hits from `assets/sfx-library` |
| `tools/clay.mjs` | Quick look at the cat's poses without a browser |
| `tools/still_test.py` | Do the dots give her away in one frame? (before encoding) |
| `tools/effect_test.py` | The same question, asked of the encoded file, and whether motion shows her |
| `tools/chroma_test.py` | The same question for colour: does the codec tint her? |
| `tools/final.sh` | Master, QA, web file, and a harsh copy to test on |

## Render
From this folder. `S=../../engine/tools/slot.sh`
```bash
bash $S look node tools/bake.mjs                      # first, and after any change to js/cat.mjs or js/timeline.mjs
bash $S look node audio/score.mjs out/music.wav
bash $S render node tools/render.mjs --draft --jobs 2
bash $S render bash tools/final.sh                    # --skip-frames: only the encodes, from the finished chunks
```
`--sub 1`: the page blurs the solid things itself; the dots must stay sharp, or a paused frame would show her. `--grain 0`: grain would only cost bits and hide nothing.

Engine: Mort1d (MIT, see the licence file). Fonts: IBM Plex (OFL).
