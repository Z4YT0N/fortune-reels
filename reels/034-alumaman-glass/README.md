# 034 · Which glass? for ألمنيوم نظم أمان

A 37-second vertical film for a client, 1080×1920 at 30 fps, one room, one window, no cuts, with a voice (Fahad). The sun comes through the window and writes the script on the floor as shadows. Aluminium slats flick shut and open to turn the page. A heat camera sweeps over the same floor and shows what the eye does not see: the darker glass lets in less light and more heat. The window then leaves the wall, opens into its layers and clicks shut.

It replaces the client's 86-second video of seven still slides («اعمل كل حاجه من جديد», owner, 2026-12-24).

- Script on the six beats: `SCRIPT.md`. Numbers and what still needs a check: `SOURCES.md`. Caption: `caption.txt`.
- Brand: `brands/alumaman.json` (teal, cool grey, Thmanyah fonts, «نافذة», no FortuneCode logo).
- Beats, cues and where each spoken sentence sits: `js/timeline.mjs`. Words: `js/copy.mjs`. The letters on the floor: `js/pages.js`. The film: `js/scenes/film.js`.
- **`js/gl.js` is a path tracer for one room with one window** (WebGL2, no libraries): sun, daylight, bounce from the floor, tinted double glass with a mirror image, slats, a window unit that opens, and the heat view. One to two seconds for a full-quality frame on an RTX 3060 (the whole film took 28 minutes on a busy machine). Reuse it for anything about windows, doors, shutters or facades.
- Pictures from Google Flow, 0 credits: the garden, the floor, the plant (`gen/`, on disk only; `python gen/conv.py` makes the textures).
- Score: `audio/score.mjs`, a calm bed 8 to 11 dB under the voice, with a light sound for each thing that moves.
- Engine around it: Mort1d motion-graphics, MIT (`LICENSE-engine-Mort1d-MIT.txt`).

```bash
bash tools/quick.sh out/a.png 6 0.1 1.75 2.4 ...                                                          # quick look, 40 % size
node audio/score.mjs --balance && node tools/audio-check.mjs out/music.wav                               # sound
bash ../../engine/tools/slot.sh render node tools/render.mjs --draft --query "res=0.4&k=3&spp=5" --jobs 2 --no-qa   # preview, 4 minutes
bash ../../engine/tools/slot.sh render node tools/render.mjs --jobs 2                                     # final
```
