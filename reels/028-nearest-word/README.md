# 028 · الأقرب، مو الأصح («The nearest, not the truest»)

A 25-second vertical film, 1080×1920 at 30 fps, one shot with no cuts. Three quick questions train the viewer to say «أبيض». The fourth, «وش تشرب البقرة؟», makes them say «حليب». It is wrong. Then the camera leaves the front of the words and shows that every word was a slice of one sculpture of light: «حليب» was the nearest answer, not the truest. That is how a chatbot is wrong too. The sound stops before the last word, and the viewer completes it.

- **Two versions, one picture.** `out/fc-nearest-word-web.mp4` and the master `out/fc-nearest-word.mp4` have the voice (Layan). `out/fc-nearest-word-novoice-web.mp4` has music and hits only. The film is complete without the voice.
- Script, candidates and what each version says: `SCRIPT.md`. Facts: `SOURCES.md`. What changed after each look: `REVIEW.md`.
- No offer, price, phone, link or call to action.
- Beats and cues: `js/timeline.mjs`. Words: `js/copy.mjs`. The film: `js/scenes/film.js`. The renderer: `js/gl.js` (WebGL2, no libraries). Words turned into threads: `js/type.js`. Score, and where each spoken sentence sits (`SAID`): `audio/score.mjs`. Voice: `audio/vo/l2.wav`, one sentence from `l1.wav` (`engine/tools/say.py --voice layan`). Takes `a` and `b` are the voice the owner rejected on 2026-12-23; nothing uses them.
- **Reuse:** `Light.bundle()` takes any list of shapes (stations with x, y points) and runs thousands of fibres through them; `wordFace` + `scatter` + `comb` turn a word or a logo into such a shape. The page averages its own sub-frames on the GPU (`window.__ownBlur`), 8 to 32 for each frame, so a full render takes minutes.
- Engine around it: Mort1d motion-graphics, MIT (`LICENSE-engine-Mort1d-MIT.txt`). Recorded sounds: sfx-kit, CC0, in `assets/sfx-library/` (not in git). Font: IBM Plex Sans Arabic, OFL.

```bash
bash tools/look.sh "tools/capture.mjs sheet 0b 45b 48 --cols 12 --scale 0.15 --out out/a.png"   # look (syntax check first, one queue slot)
bash tools/look.sh "audio/score.mjs out/music.wav --voice --balance --report" "tools/audio-check.mjs out/music.wav"    # with the voice, and its level over the music
bash tools/look.sh "audio/score.mjs out/music-novoice.wav --report" "tools/audio-check.mjs out/music-novoice.wav"    # without it
node tools/lay-sound.mjs out/fc-nearest-word-web.mp4 out/music.wav out/fc-nearest-word-web.mp4  # new sound, same picture (the video stream is copied)
S=../../engine/tools/slot.sh
bash $S render node tools/render.mjs --draft --jobs 2                                          # preview
bash $S render node tools/render.mjs --jobs 2                                                  # final
```
Add `?side={"yaw":0.6}` to the page to try another camera for the side view, and `?k=4` for faster frames.
