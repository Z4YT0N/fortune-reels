# 019 · طلب الفجر («Dawn order»)

A 24-second vertical film, 1080×1920 at 30 fps, with no cuts. In Arabic the zero is a dot. The last zero of 3:00 turns green, falls, and becomes the order, its status, the QR centre, the courier, the four ticks, the zero of "0 clicks", the morning, and the full stop on the end card.

- Energy: calm start, steady middle, one held breath, bright morning. The owner asked for clean, consistent SaaS-style motion with strong VFX and SFX (2026-12-22).
- Beats: `js/timeline.mjs`. Words: `js/copy.mjs`. Picture: `js/scenes/film.js`. Score: `audio/score.mjs`.
- Engine: Mort1d motion-graphics, MIT (`LICENSE-engine-Mort1d-MIT.txt`). Recorded sounds: sfx-kit, CC0, in `assets/sfx-library/` (not in git).
- The order, prices and times are a demo order, not a claim.

```bash
node tools/capture.mjs sheet 0b 24b 24 --out out/a.png   # look
node audio/score.mjs out/music.wav --report              # sound
node tools/render.mjs --draft --jobs 3                   # quick preview
node tools/render.mjs --jobs 3                           # final
```
