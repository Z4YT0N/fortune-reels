# Review

What was looked at, what was wrong, what changed. "Seen" means a still or a strip that was opened at full size. Nobody has heard the sound or watched the film play: loudness and timing are measured, the feel of the motion and of the mix is not judged.

## The effect, measured

The film stands on one claim: in a single frame she is not there. Two tests.

**1. The dots themselves** (`tools/still_test.py`, 61,258 ground dots against 12,531 cat dots, from the bake). AUC: 0.50 means a dot of the cat cannot be told from a dot of the ground.

| | Ground | Cat | AUC |
|---|---|---|---|
| Nearest neighbour, px | 13.65 | 13.69 | 0.518 |
| Neighbours 2–4, px | 16.38 | 16.41 | 0.502 |
| Sixth neighbour, px | 22.16 | 22.30 | 0.523 |
| Dot size (code 0–255) | 128.0 | 127.1 | 0.494 |

**2. Frames cut from the encoded file** (`tools/effect_test.py`). It uses the baked cat as the key. "Still" asks whether one frame gives her away, "motion" asks whether the change between two frames does.

Half-size draft, 540×960, 3.0 Mbps:

| | Mean AUC | A cat-shaped mask laid beside her, 5–95 % |
|---|---|---|
| Brightness | 0.49 | 0.41–0.61 |
| Contrast | 0.46 | 0.33–0.68 |
| Sharpness | 0.66 | 0.29–0.60 |
| Motion, while she moves | 0.97 | |

- Sharpness is just outside chance: the codec leaves her 4.5 % sharper than the ground on average (8.3 % at worst). Brightness differs by 0.3 % on average (3.0 % at worst). In encoded frames 40, 110 and 280 no cat could be seen by eye.
- The difference between two encoded frames draws a clean cat, ears, tail and paw included.

The numbers for the master, the web file and a harsh copy are in "Final file" below.

## Cold-eye test

- **Frame one, still:** the words «وقّف الفيديو تختفي القطوة», a field of dots, one green dot. No cat. The words promise one, which is the reason to stay.
- **First second:** the change between frames already draws her (motion AUC 0.99 at frame 6). The words can be read from frame 0.
- **Risk:** somebody who sees only the thumbnail sees noise and a sentence. The cover shows the cat for that reason.

## Round 1 — after the first complete version (sheet of 40 frames, then 13 stills)

| Seen | Changed |
|---|---|
| Two-line sentences too big, touching the ears | Smaller type, moved up |
| The fallen sand was a flat line | It settles as an oval pool, so she sits on a floor |
| «الشاشة نقاط بس» was said while her drawn eyes were still there, so it was not true | Eyes, nose and whiskers fade before the line and open again with «ومخك رسمها» |
| Pupils too big in the hunt | Smaller |
| No last beat after the logo | A dotted tail comes up behind the mark |
| A hole in the ground where the paw had swung | The ground is refilled over the old and the new outline of the cat |

## Round 2 — 12 stills, then strips of every fast moment

| Seen | Changed |
|---|---|
| The big mark was cut on its right side | Its real width measured (110 units, not 76); centre and dots recomputed |
| The dots that write the name piled up in a vertical wall | Every dot has its own start and speed |
| The green dot in flight was a dark smear | A solid capsule along its path in place of an averaged blur |
| The eyes had lost their pupils: a comment on the same line had switched them off | Restored; seen in the stills after it |
| The tail behind the logo was thin, straight, and its root showed inside the leaf | Same dot density as the cat, an S-curve, and it starts on the edge of the leaf |
| Ears close to «طول الوقت» | Type down to 108 px, tighter lines |
| Then: the tail swung past the left safe line and was still moving on the last frame | Smaller swing, at rest before the end |
| The sound was cut on the last sample (−39 dBFS) | The last note fades: −53.7 dBFS |
| Score close to 020 (0.83) | Ride cymbal and hand drum in place of brushes: 0.73, under the 0.75 limit |

## Technical faults found on the way

- **Colour.** The chunks are written in BT.601 and were not tagged. Phones read HD video as BT.709, and the brand green (0, 219, 51) then shows as (0, 187, 47). `tools/render.mjs` in this folder now converts and tags BT.709; measured after it: (0, 217, 49). The other reels use the same code and probably have the same shift; they were not touched.
- **The render that died at 5–6 s.** Not the picture: one DevTools message over 4 MB closes Node's socket.

## Final file

To be filled from the master.
