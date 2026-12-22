# 020 «النقطة»

26.4 s, 1080x1920, 30 fps, a seamless loop. No selling: no logo, phone, link or call to action.

**Idea.** Take the dots off بيت, بنت, نبت and ثبت and the same line is left. IBM Plex Sans Arabic draws all four with one
outline (checked against the font file). In the film the line never changes; only the green dots move, and each word
becomes the thing it names: a house, a girl, a plant, a line that takes a blow and stands. It ends on «الفرق نقطة.»,
where the full stop is the dot itself. Then the dot leaves, the question comes back, and the film starts again.

| File | What it holds |
|---|---|
| `js/timeline.mjs` | Every beat (100 BPM). Picture and sound both read it. |
| `js/film.mjs` | The line's poses, the dots, camera, light and words. `state(t)` is a pure function of time. |
| `js/gl.js` | The renderer: a path tracer in WebGL2, with soft shadows, reflections, motion blur and depth of field. |
| `audio/score.mjs` | The score. One dot plays one note, two dots play two, three play three. |
| `audio/synth/` | Mort1d's synth (MIT, licence inside). Recorded hits come from `assets/sfx-library` (sfx-kit, CC0). |

```
node tools/render.mjs still 9.2b 36b --scale 1 --spp 96     # full-size frames; b = beats
node tools/render.mjs sheet 0b 44b 44 --scale .25           # contact sheet
node tools/render.mjs film --scale .4 --spp 16 --out out/prev.mp4   # preview, about a minute
node audio/score.mjs out/music.wav --report
node tools/render.mjs film --spp 96 --slices 24             # final picture, about 25 minutes on an RTX 3060
```

Keep the film scale such that both sides are even numbers (.4 works, .36 does not). Do not edit `js/` during a render.
