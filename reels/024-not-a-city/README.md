# 024 · «هذي مو مدينة»

A loop of 22 seconds: a night city is really the chip in a phone, and the way out of the phone ends in a real city that is the first frame again.

| File | What it is |
|---|---|
| `out/fc-not-a-city.mp4` | master, 1080x1920, 30 fps |
| `out/fc-not-a-city-web.mp4` | the file to post (under 15 MB) |
| `out/covers/fc-not-a-city-cover.png` | cover (the first frame) |
| `caption.txt` | caption |
| `SCRIPT.md` | idea, candidates, beats |
| `SOURCES.md` | every number with its two sources |
| `REVIEW.md` | what was wrong and what was changed |

## How it is made
Everything is drawn by code in WebGL2, in one page, with no library and no footage.

- `js/timeline.mjs`: one clock for picture and sound, and the width of the frame in nanometres at every moment.
- `js/copy.mjs`: every word on screen.
- `js/film.mjs`: the world as pure functions of time (city, claps, chip, phone, room, roof).
- `js/shaders.mjs`, `js/gl.js`: the renderer. Each frame is the mean of many small renders, each with its own moment, lens position and light position. Motion blur, focus and soft shadows all come from that one mean.
- `audio/score.mjs`: the score, written at 120 BPM from the same clock. The tail of the last bar is folded onto the first one, so the sound loops too.

## Render again
From this folder. Everything heavy goes through the slot script.

```bash
S=../../engine/tools/slot.sh
bash $S look   node tools/film.mjs still 0b 16b --scale 1 --spp 48   # single frames, "b" = beats
bash $S look   node tools/film.mjs strips 7.4b 15.7b                 # 12 frames in a row for each start
bash $S look   node audio/score.mjs                                  # out/music.wav
bash $S render node tools/film.mjs film --spp 48                     # out/film.mp4, silent
bash $S render node tools/deliver.mjs                                # master, web file, cover
bash $S look   node tools/qa.mjs out/fc-not-a-city.mp4
bash $S look   node tools/audio-check.mjs
```

## Limits
The sizes are real. The shapes are not: a transistor does not look like a building, a chip has no streets, and the film says so on screen («المقاسات حقيقية، والشكل تخيّلي»).
