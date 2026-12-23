# 029 · Cheating keyboard

A 25.8 s film (1080×1920, 30 fps, 100 BPM) about the hidden touch areas of a phone keyboard. `SCRIPT.md` has the story, `SOURCES.md` the
proof, `REVIEW.md` the rounds of fixes.

## The signature move
A keyboard made of rubber behind glass. All cushions share one sheet, so when one key grows its neighbours must give way. The glass with the
drawn letters never moves. The thumb is glass too and bends what is behind it, so the key stays readable under the finger.

How it is made (`js/gl.js`, plain WebGL2, no library):
1. **Simulation** (`js/film.mjs`). Each of the 32 keys has a reach, a height and a share of green. They are springs that pull on their neighbours,
   solved once from t = 0 at 240 steps a second and then only read. The target of each spring is the real next-letter share.
2. **Map pass.** The soft world is one height map: the cushions are cells of an additively weighted Voronoi diagram, with a rounded profile up
   to the seam. The words are inflated like balloons (a membrane solved inside each glyph) and pushed up through the sheet. The thumb
   presses the film, the film presses the rubber.
3. **Trace pass.** Rays are marched through that map with three soft lamps, shadows, one bounce, gloss, depth of field and a refracting thumb.
   Every sample has its own moment inside the open shutter, so the motion blur is real.
4. **Finish.** Bloom, a tone curve that keeps the hue of #00DB33, a little grain.

Every frame is a pure function of time: any frame can be rendered alone and comes out the same.

## Commands
From this folder. `S=../../engine/tools/slot.sh`, one `look` or `render` slot for every line.
```
bash $S look   node tools/render.mjs still 0 28.5b --scale .5 --spp 48      # out/still/
bash $S look   node tools/render.mjs sheet 0 25.75 48 --scale .25 --spp 16  # out/sheet.png
bash $S look   node audio/score.mjs out/music-novoice.wav                   # the voice-free mix
bash $S look   node audio/score.mjs out/music.wav --voice                   # the same score with the voice on it
bash $S look   node tools/audio-check.mjs out/music.wav
bash $S look   node tools/render.mjs boxes --scale .25                      # text boxes for the safe zone check
bash $S render node tools/render.mjs film --spp 72                          # out/film.mp4, picture only
bash $S render node tools/finish.mjs                                        # master and web copy with the voice, voice-free web copy, cover
bash $S look   node tools/qa.mjs out/cheating-keyboard.mp4
```

## Files
- `js/timeline.mjs` one timeline for picture and sound. `js/copy.mjs` every word on screen.
- `audio/score.mjs` the music and hits. Each letter has a note: ا ح ب climb, «ك» answers them, «ط» is the wrong note. The groove runs from the first frame.
- `audio/vo/fahad2.*` the voice in the film (Fahad, picked by the owner on 2026-12-23), `text-fahad.txt` its text. `a.*` is the old, rejected voice and
  `fahad1.*` a slower take; neither is used.
- `audio/synth/` is the Mort1d engine (MIT, see `LICENSE-engine-Mort1d-MIT.txt`).
- `out/` is not in git.
