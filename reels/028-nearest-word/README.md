# 028 · الأقرب، مو الأصح («The nearest, not the truest»)

A 25-second vertical film, 1080×1920 at 30 fps, one shot with no cuts. Three quick questions train the viewer to say «أبيض». The fourth, «وش تشرب البقرة؟», makes them say «حليب». It is wrong. Then the camera leaves the front of the words and shows that every word was a slice of one sculpture of light: «حليب» was the nearest answer, not the truest. That is how a chatbot is wrong too. The voice stops before the last word, and the viewer completes it.

- Script, candidates and the reason for the voice: `SCRIPT.md`. Facts: `SOURCES.md`. What changed after each look: `REVIEW.md`.
- No offer, price, phone, link or call to action.
- Beats, voice placement and cues: `js/timeline.mjs`. Words: `js/copy.mjs`. The film: `js/scenes/film.js`. The renderer: `js/gl.js` (WebGL2, no libraries). Words turned into threads: `js/type.js`. Score: `audio/score.mjs`. Voice: `audio/vo/a.wav` (approved FortuneCode voice, through `engine/tools/say.py`).
- **Reuse:** `Light.bundle()` takes any list of shapes (stations with x, y points) and runs thousands of fibres through them; `wordFace` + `scatter` + `comb` turn a word or a logo into such a shape. The page averages its own sub-frames on the GPU (`window.__ownBlur`), 8 to 32 for each frame, so a full render takes minutes.
- Engine around it: Mort1d motion-graphics, MIT (`LICENSE-engine-Mort1d-MIT.txt`). Recorded sounds: sfx-kit, CC0, in `assets/sfx-library/` (not in git). Font: IBM Plex Sans Arabic, OFL.

```bash
bash tools/look.sh "tools/capture.mjs sheet 0b 45b 48 --cols 12 --scale 0.15 --out out/a.png"   # look (syntax check first, one queue slot)
bash tools/look.sh "audio/score.mjs out/music.wav --balance --report"                          # sound, and voice over music for each sentence
S=../../engine/tools/slot.sh
bash $S render node tools/render.mjs --draft --jobs 2                                          # preview
bash $S render node tools/render.mjs --jobs 2                                                  # final
```
Add `?side={"yaw":0.6}` to the page to try another camera for the side view, and `?k=4` for faster frames.
