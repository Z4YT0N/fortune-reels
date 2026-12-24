# 033 · The button, no script

An 11.5-second vertical film, 1080×1920 at 30 fps, one shot, a seamless loop. One button, «موافق», in 1985, 1995, 2001, 2007, 2013 and 2025. A green ball lands on it, a wave crosses the screen, and the next year is behind the wave. After 2025 the wave leaves our mark; the ball comes out of it and lands in 1985 again.

- **Why:** the owner called the script of every film so far «كرينج» (2026-12-24, after 032). This one has the picture of 032 and no script. The only words are the button's label, the year and our name.
- Beats: `js/timeline.mjs`. Words: `js/copy.mjs`. The film: `js/scenes/film.js`. Surfaces and renderer: from 032 (`js/plates.js`, `js/gl.js`). Pictures: the six Flow plates of 032, see its `PROMPTS.md`; they are on disk in `assets/flow/`, not in git.
- **The loop:** every sway is a whole number of turns, and the waves of the round before still ring at frame 0. The score is written for two rounds and the second one is cut out, so its start carries the tail of its own end.
- Years: `../032-same-button/SOURCES.md`. No offer, price, phone, link or call to action.
- Engine around it: Mort1d motion-graphics, MIT (`LICENSE-engine-Mort1d-MIT.txt`). Font: IBM Plex Sans Arabic, OFL.

```bash
bash tools/look.sh "tools/capture.mjs sheet 0b 23b 24 --cols 12 --scale 0.18 --out out/a.png"      # look
node audio/score.mjs --report && node tools/audio-check.mjs out/music.wav                           # sound
bash ../../engine/tools/slot.sh render node tools/render.mjs --query art=flow --jobs 3              # final
```
