# 025 · تحت البحر («Red Sea ride»)

A 25.8-second vertical film, 1080×1920 at 30 fps, one unbroken shot. The camera is a message. It seems to go up from Jeddah to a satellite, then falls into the Red Sea and rides the glass of a submarine cable to Marseille: through the layers of the cable, beside a human hair at true relative size, past a shark that is innocent, past the anchor that is not, across Egypt, and up into daylight. Then the film asks how long the trip took and blinks. By the end of the blink the message has gone and come back. The green line leaves the map and draws the FortuneCode clover.

- No offer, price, phone, link or call to action, in the film or in the caption.
- World: real relief from NOAA ETOPO 2022, cut and packed in `assets/relief/`. The road follows the general corridor of the real systems between Jeddah and Marseille; it is not one operator's exact track. Depths are stretched, and the film says so on screen.
- Facts and their sources: `SOURCES.md`. Source video and script: `SCRIPT.md`. What was fixed and why: `REVIEW.md`.
- Tempo 128 BPM. Beats: `js/timeline.mjs`. Words: `js/copy.mjs`. Road and relief: `js/route.mjs`. Every position as a pure function of time: `js/film.mjs`. Drawing: `js/gl.js` and `js/shaders.mjs`. Solid things from formulas: `js/mesh.mjs`.
- Sound: `audio/score.mjs`, written for this film. Voice: Layan, chosen by the owner on 2026-12-23, ElevenLabs, made only with `engine/tools/say.py`. The sentences come from takes layan-f, -a, -d and -e in `audio/vo/`; the cut list is `VO` in `js/timeline.mjs`. The older takes a and b use the voice he rejected and are not in the film.
- Files: `out/fc-red-sea-ride.mp4` (master) and `out/fc-red-sea-ride-web.mp4` have the voice. `out/fc-red-sea-ride-novoice-web.mp4` is the same picture with music and sound design only.
- The renderer is new here: plain WebGL2, linear light, many jittered sub-frames per frame (edges and a 180-degree shutter together). It needs no packages, only a browser with WebGL2 and ffmpeg.
- Synth and check tools: Mort1d motion-graphics, MIT (`LICENSE-engine-Mort1d-MIT.txt`). Fonts: IBM Plex Sans Arabic and Inter, OFL.

```bash
S=../../engine/tools/slot.sh                                          # shares the laptop with other jobs
bash $S look node tools/render.mjs sheet 0 25.79 60 --cols 15 --out out/all.png   # contact sheet (seconds, or beats with a b: 7.5b)
bash $S look node tools/render.mjs strips 6.9b 38.35b --cols 13 --out out/s.png   # consecutive frames from each start
bash $S look node tools/render.mjs still 0b 26b --scale 1 --spp 24                # full-size stills
bash $S look node audio/score.mjs out/music.wav --report --balance    # sound with the voice, and how far the voice sits above the rest
bash $S look node audio/score.mjs out/music-novoice.wav --no-voice    # the same score without the voice
bash $S look node tools/audio-check.mjs                               # loudness, peaks, energy, likeness to other reels
bash $S render node tools/render.mjs film --draft                     # quick preview
for p in 0 1 2 3; do bash $S render node tools/render.mjs film --spp 40 --parts 4 --part $p; done   # final picture, about 45 s a part
bash $S render node tools/render.mjs join                             # out/fc-red-sea-ride.mp4, -web.mp4 (under 15 MB), covers
node tools/qa.mjs out/fc-red-sea-ride.mp4                             # checks on the finished file
```

Never run `render.mjs` with an unknown option such as `--help`: it starts a full render.
