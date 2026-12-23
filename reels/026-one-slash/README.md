# 026, "One slash" («علامة وحدة»)

One `/` got into Google's list of dangerous sites on 31 January 2009, and Google warned people about the whole web, itself included, for about 40 minutes. The slash is a leaning domino. It falls into a field of about 80,000 more, and the falling dominoes write the story on the ground.

27.3 s, 1080x1920, 30 fps, 90 BPM, D minor to D major. Voice: Fahad (owner's pick, 23 December 2026). A voice-free copy exists too. Works muted.

## Files

| Path | What it is |
|---|---|
| `js/copy.mjs` | Every word on screen |
| `js/timeline.mjs` | Beats and cues |
| `js/world.mjs` | The physics and the camera as a pure function of the beat. The score reads the same module, so a click is the moment two dominoes really touch |
| `js/rows.mjs` | How many rows the field has. The page measures it and warns when the number is old |
| `js/art.js` | Words as distance fields, the cards, the giant's two faces, the picture under the field |
| `js/gl.js` | The renderer (WebGL2) |
| `audio/score.mjs` | The score. With `--no-voice` it writes the bed alone |
| `audio/voice.mjs` | Where each sentence of the take sits on the film |
| `audio/vo/` | `fahad1` is the take in use. `a` is the rejected one, kept, not used |
| `out/fc-one-slash-web.mp4`, `out/fc-one-slash.mp4` | Web copy and master, with the voice |
| `out/fc-one-slash-novoice-web.mp4` | Web copy without the voice, same picture |
| `SCRIPT.md`, `SOURCES.md`, `REVIEW.md`, `caption.txt` | Candidates and script, proof, fixes, caption |

## How it works

- **Dominoes.** Row *i* leans on row *i+1*. The angle of every row is solved from the front of the wave to the back with the exact contact equation, `sin(a - b) = (D cos b - d) / h`. No simulation is stored, so any frame can be drawn alone and the film can run backwards.
- **Writing.** The back of each domino has the colour of the picture under it. The back is hidden while it stands and faces up when it lies. The dominoes are the pixels.
- **Picture.** Each frame is the mean of many complete drawings. Each drawing has its own moment inside the shutter, its own point on the lens, its own point on the lamp and its own direction of sky with its own shadow map. The mean has motion blur, depth of field, soft shadows and real occlusion.
- **Flat to deep.** For the first 3.6 beats the lens is almost orthographic and the light is off, so the dominoes are plain characters on a screen. The light arrives with the camera move.
- **Far rows.** Rows closer than about 10 pixels would make moire rings. Each drawing moves them by a part of one row, chosen from the speed of the camera, so they blend into an even tone (`lattice()` in `js/gl.js`).

## Commands

Run from this folder, always through `../../engine/tools/slot.sh`.

```bash
bash $S look   node tools/capture.mjs sheet 0b 41b 40 --cols 10 --scale 0.18 --query "q=5&rs=0.4" --out out/a.png
bash $S look   node audio/score.mjs out/music.wav --report
bash $S look   node audio/score.mjs out/music-novoice.wav --no-voice --report
bash $S render node tools/render.mjs --draft --jobs 2
bash $S render node tools/render.mjs --jobs 2
```

`q` is the number of drawings a frame, `rs` the size of the drawing (1 = 1080x1920). `smear=0` turns off the filter of the far rows, to compare. `tools/voice-level.mjs` measures the voice against the bed, sentence by sentence (its first lines say how). Motion blur is inside the renderer, so the tools take one capture a frame.

## Honest notes

- The number of dominoes is not a number of websites. The field is a picture of "every link", not to scale.
- The words google.com are plain text, the address that was flagged. No other company's logo is used.
- In the voice-free copy, the screen does not say why everything came back (Google took the mark out of its list). The caption names the list; nothing names the fix.
- The voice's accent and the sound are not verified until the owner listens. Speech-to-text proves the words only.
