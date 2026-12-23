# 030 · «أرقام الغبار» (dust digits)

One bed of white dust, one green ball, one shot. ٢ ٣ is carved in the dust; the bed rolls a quarter turn and it reads 2 3. The ball writes the nine old dust figures, then wipes the dust away: it was lying on a phone, and the same digits are the keypad. 27.9 s, 84 BPM, 1080×1920, 30 fps, no voice-over: music, sound design and the words on screen.

| Path | What it is |
|---|---|
| `js/timeline.mjs` | Every cue, in beats, for picture and sound |
| `js/copy.mjs` | Every word on screen |
| `js/shapes.mjs` | The strokes: 2/٢, 3/٣ and the nine figures after Ibn al-Bannāʾ |
| `js/film.mjs` | What is where at time t: ball, layers, camera. Pure functions, no drawing |
| `js/gl.js` | The WebGL 2 renderer: signed distances → height of the dust → traced relief with grains, shadow, glass; then the flying grains |
| `index.html` | `shoot(frame)`: one frame, straight to the render server |
| `audio/score.mjs` | The score: synth, plucked strings, sand, real key tones, CC0 hits |
| `audio/vo/` | Voice takes that were made and rejected by the owner. Not used |
| `tools/render.mjs` | Stills, contact sheets and the film, in one headless browser on the GPU |
| `tools/finish.mjs` | Picture + sound → master, web copy, covers |
| `tools/qa.mjs` · `tools/audio-check.mjs` | The checks |

## Render
From this folder. `S=../../engine/tools/slot.sh`
```bash
bash $S look node audio/score.mjs
bash $S look node tools/render.mjs still 0 6.7b 21.6b            # out/still/*.png
bash $S look node tools/render.mjs sheet 0b 39b 32               # out/sheet.png
bash $S render bash out/final.sh                                  # the picture in 4 parts (--spp 96 --slices 12), joined, then finish.mjs
bash $S look node tools/finish.mjs --sound                       # only the score changed: new sound, same video stream
bash $S look node tools/qa.mjs out/fc-dust-digits.mp4
bash $S look node tools/audio-check.mjs
```
`--spp` is light samples for a pixel, `--slices` the number of moments that make one frame's motion blur.

Synth: Mort1d (MIT, see the licence file). Fonts: IBM Plex (OFL). Hits: `assets/sfx-library` (CC0).
