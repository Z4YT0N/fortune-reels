# 032 · نفس الزر («The same button»)

A 22.5-second vertical film, 1080×1920 at 30 fps, one shot with no cuts, no voice. One button, «موافق», through six years: 1985, 1995, 2001, 2007, 2013, 2025. A green ball hits it, a wave crosses the screen, and the next year is behind the wave. How many times did you press it? A million. How many times did you read it? Never. The button comes off, the camera falls through the hole into the fine print, and stops at clause 47: whoever was sent this video pays for dinner. «وافقت. العشاء عليك.»

It is also a **test**: does Google Flow make our motion pieces better? The film exists twice with the same motion, words and sound. Only the surfaces differ.

| Cut | Files | Surfaces |
|---|---|---|
| Flow | `out/fc-same-button-flow.mp4`, `-flow-web.mp4` | seven pictures from Google Flow (six years and the paper), 0 credits |
| Code | `out/fc-same-button-code.mp4`, `-code-web.mp4` | the same surfaces drawn in the shader |
| Side by side | `out/compare-web.mp4` | code on the left, Flow on the right |

- What the test showed: `REVIEW.md`. Prompts and picture ids: `PROMPTS.md`. Facts: `SOURCES.md`.
- No offer, price, phone, link or call to action.
- Beats and cues: `js/timeline.mjs`. Words: `js/copy.mjs`. The film: `js/scenes/film.js`. Surfaces: `js/plates.js`. The renderer: `js/gl.js` (WebGL2, one shader, no libraries). Score: `audio/score.mjs`: one seven-note tune, played in each year by an instrument of that year; the percussion is recorded button clicks.
- `?art=flow|code` on the page picks the cut. The page averages its own sub-frames on the GPU (`window.__ownBlur`), 16 to 32 for each frame.
- The Flow plates (`assets/flow/*.jpg`) and originals (`gen/`) are on disk, not in git, like all pictures here. To make them again: `PROMPTS.md`, then `python gen/conv.py`.
- Engine around it: Mort1d motion-graphics, MIT (`LICENSE-engine-Mort1d-MIT.txt`). Recorded sounds: `assets/sfx-library/` (not in git). Font: IBM Plex Sans Arabic, OFL.

```bash
bash tools/look.sh "tools/capture.mjs sheet 0b 45b 48 --cols 12 --scale 0.15 --out out/a.png"                      # look
bash tools/look.sh "audio/score.mjs out/music.wav --report" "tools/audio-check.mjs out/music.wav"                 # sound
bash ../../engine/tools/slot.sh render node tools/render.mjs --query art=flow --jobs 3                            # final, about 4 minutes
bash ../../engine/tools/slot.sh render node tools/render.mjs --query art=code --jobs 3
```
