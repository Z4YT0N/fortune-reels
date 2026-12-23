# 031 · A thousand photos are shorter than this video

A 26-second vertical film (1080 x 1920, 30 fps, 132 BPM), drawn in code: one continuous shot, no cuts, no footage, no
bought or generated picture. No voice: music, sound design and the words on screen carry it.

- Master: `out/fc-thousand-photos.mp4`. Web file: `out/fc-thousand-photos-web.mp4`. Cover: `out/covers/`.
- Caption: `caption.txt`. Script and scores of the ideas: `SCRIPT.md`. Facts: `SOURCES.md`. Fixes: `REVIEW.md`.

## How it is made

| File | What it does |
|---|---|
| `js/timeline.mjs` | The one clock for picture and score. Beat 44 is second 20.0 |
| `js/copy.mjs` | Every word on screen |
| `js/figure.mjs` | The dancer: ten capsules, a loop of eight beats |
| `js/film.mjs` | The whole film as a pure function of time: phone, cards, stack, camera, words |
| `js/gl.js` | The renderer: a small path tracer in WebGL2. The dancer is baked into a 3D texture whose third axis is time |
| `audio/score.mjs` | The score and every hit, on the same clock |
| `tools/gl-render.mjs` | Stills, contact sheets and film ranges |
| `tools/finish.mjs` | Joins the ranges with the sound; writes the master and the web file |
| `tools/splice.mjs` | Puts a re-rendered range into the finished files; only the frames around it are encoded again |
| `tools/sound.mjs` | Puts a new score on the finished files; the video stream is copied and its hash checked |

## Build it again (from this folder, each line through `engine/tools/slot.sh`)

```
node audio/score.mjs out/music.wav --report
node tools/gl-render.mjs sheet 0 26 48 --scale .2 --spp 12
node tools/gl-render.mjs film --range 0-390 --out out/part-1.mp4 --spp 80 --slices 20
node tools/gl-render.mjs film --range 390-780 --out out/part-2.mp4 --spp 80 --slices 20
node tools/finish.mjs                 # every out/part-*.mp4, in order
node tools/qa.mjs out/fc-thousand-photos.mp4 && node tools/audio-check.mjs
```

A new score only: `node audio/score.mjs out/music.wav && node tools/sound.mjs`. The film had a voice until 2026-12-23; the
owner rejected it. Its files stay in `audio/vo` (cut by `audio/cut-voice.mjs`) and nothing uses them.

`audio/synth/`, `tools/` and the fonts come from reel 021 (MIT engine, see `LICENSE-engine-Mort1d-MIT.txt`). Sounds: sfx-kit,
CC0. The renderer grew out of reel 020's `gl.js`.
