# Review log, and what the test showed

Judged on rendered frames and on measurements of the sound file. Nobody on this side can hear the film.

## The question
Owner, 2026-12-24: «عاوز نجرب نعمل فيديو موشن ونستخدم فيه اسيتس وصور نعملها ب flow… نشوف هيحسن النتايج اكتر ولا لا». So one film was rendered twice. Motion, words, sound, ball, light and camera are the same code in both cuts. Only the seven surfaces change.

## The result

| | Flow | Code |
|---|---|---|
| Material (glass tube, plastic key, gel, leather, metal, clear glass) | clearly better: it reads as a photographed object | clean, but reads as a drawing of one |
| Flat design, paper, black end cards | almost no difference | almost no difference |
| Exact place and size | exact, but only with a grey layout guide attached | exact |
| Exact brand green | no: it came out dull and was corrected | exact |
| Regular patterns (pixels, pinstripes) | seams; asked again once | exact |
| Arabic text | not asked for: all text is code, on purpose | exact |
| Changing a detail afterwards | a new picture, 1 to 2 minutes, and it is a different picture | one number |
| Cost | 8 pictures, 0 credits | 0 |

**Use both:** Flow for the surface of a real thing, code for text, motion, patterns, colour and sound. A film that is only type, shapes or flat colour gains nothing from Flow.

Limit of the test: the code surfaces are good, not the best that code can do. More work would close part of the gap, but leather and thick glass took Flow one prompt each.

## Rounds

| Seen | Changed |
|---|---|
| 1985 came back with seams in its pixel pattern | Asked again for a plain dark glass tube; the pixels come from the film. |
| The 2013 green was dull (80,190,92) | Same cloth, brand hue (`gen/conv.py`). |
| The monitor's bottom bezel showed under the camera's lean | Faded to dark. |
| «العشاء عليك.» ran past x 960 | 152 px instead of 168; the ball is the full stop and stays inside the safe zone. |
| The edge of the wave showed rings, then a dot pattern | The light on the edge is widened in the shader, and the sub-frames are dithered. |
| The ball looked flat next to the photographed surfaces | Deeper shading: soft window, strip light, dark side. |
| The click percussion covered the tune | The kit was lowered; −14.2 LUFS, true peak −1.5 dBTP. |

## Known, accepted
- The film's checker warns that the fine-print scene is 2.4 LU under the loudest one (the scene is short), and that the score is close to 024's (same tempo).
- It flags 14.63 s as a possible pop. That is the marker starting on the third line, looked at frame by frame.
