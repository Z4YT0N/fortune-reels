# 021 · تحت الزر («Under the button»)

A 23.5-second vertical film, 1080×1920 at 30 fps, with no cuts. A green dot hits the button «اطلب» and time stops. The button opens into four sheets: the lock, the fingerprint, the code and the data. The dot falls through all of them, does one job on each, and shoots back up. Then the same trip runs once at its real speed, 0.80 s. The dot draws the FortuneCode clover, writes the two closing lines and stays as the full stop: «أنت تشوف الزر. وإحنا نبني اللي تحته.»

- Why: the owner asked for a piece with no selling at all, stronger than 019. He liked 020, but it had left the look of 019 and said nothing about FortuneCode (2026-12-22). So this one keeps the 019 look and takes its subject from our own work.
- No offer, price, phone, link or call to action, in the film or in the caption.
- The 0.80 seconds and the six code lines illustrate the idea. They are not a claim about a real system.
- Beats: `js/timeline.mjs`. Words: `js/copy.mjs`. Picture: `js/scenes/film.js`. Score: `audio/score.mjs`.
- `js/space.js` is new here: one camera, extruded shapes on canvas, and DOM text laid on the same planes. Reuse it for any film with stacked interface sheets.
- Engine: Mort1d motion-graphics, MIT (`LICENSE-engine-Mort1d-MIT.txt`). Recorded sounds: sfx-kit, CC0, in `assets/sfx-library/` (not in git). Code font: IBM Plex Mono, OFL.

```bash
node tools/capture.mjs sheet 0b 44b 48 --cols 12 --out out/a.png   # look
node audio/score.mjs out/music.wav --report                        # sound
node tools/render.mjs --draft --jobs 3                             # quick preview, about 30 s
node tools/render.mjs --jobs 3                                     # final
```
