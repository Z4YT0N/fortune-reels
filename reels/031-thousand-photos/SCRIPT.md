# 031 · «١٠٠٠ صورة أقصر من هالفيديو»

**Idea.** A phone photo holds about 1/50 of a second. A thousand of them, end to end, hold about 20 seconds. This film
is 26 seconds long, so the photos run out while the viewer is still watching. The rest was lived.

**First line on screen:** «١٠٠٠ صورة أقصر من هالفيديو»

**Signature move.** Time is the material. A person's movement is pulled out along its own time into one white body. The
phone is the plane of "now", its screen shows the slice, and a photo is a card exactly 1/50 s thick. The stack of a
thousand cards then becomes the film's own progress bar, and the phone travels along it at real speed.

## Candidates

Scores from 1 to 10: thumb (stops the thumb in 1 s), mute (understood without sound), send (a reason to send it),
again (a reason to watch it again), new (new to the eye), code (can be made beautifully in code).

| | Idea | thumb | mute | send | again | new | code | total |
|---|---|---|---|---|---|---|---|---|
| A | A screen is drawn line by line, so its top is older than its bottom (slit-scan) | 7 | 5 | 6 | 7 | 7 | 9 | 41 |
| B | The "now" you see is 80 milliseconds old | 7 | 5 | 7 | 6 | 6 | 7 | 38 |
| C | «لا ترمش»: one blink is a billion ticks of a processor; one tick a second would be about 31 years | 8 | 6 | 7 | 6 | 6 | 7 | 40 |
| D | The phone knows one number only, the seconds since 1970, and it runs out in 2038 | 6 | 7 | 7 | 5 | 5 | 7 | 37 |
| E | How much of a life one scroll takes | 7 | 6 | 6 | 5 | 4 | 7 | 35 |
| **F** | **A thousand photos are shorter than this video** | **8** | **8** | **9** | **8** | **9** | **8** | **50** |

F was chosen. The claim sounds false, the viewer can check it with a phone in the hand, and the film's own running time
is the proof. A and B are close to reels 019 to 021 (a screen explained from the inside).

The owner allowed a remake of a proven viral video while this film was in progress, and allowed keeping a stronger idea.
This film is not a remake. Its two patterns do come from TRENDS.md: the sentence that breaks a belief ("are you actually
touching your phone") and the test the viewer runs on themselves. The thought has a famous relative, Robert Doisneau's
line about a life's best photos adding up to a few seconds (see SOURCES.md). The picture, the numbers and the use of the
film's own clock are ours.

## The arithmetic, twice

1. Mean exposure of 344,681 phone photos dated 2019 or later: between 0.0203 and 0.0237 s. 1/50 s = 0.020 s.
   1,000 x 0.020 = **20.0 s**. With the measured range: 20.3 to 23.7 s. Said as «حوالي ٢٠ ثانية».
2. The other way round: 20 s / 1,000 = 0.020 s = 1/50 s. And 23.7 s, the highest estimate, is still below the film's
   26.0 s, so the first line holds for the whole range.
3. In the picture: one second = 1.8 units. One card = 1.8 / 50 = 0.036 units. 1,000 cards = 36 units = 20 s. The phone
   moves along the stack at 1.8 units a second and leaves it at second 20.0 of the film (frame 600).

The median photo is shorter (1/100 s). A sum depends on the mean, not on the median, so the mean is used.

## Sound: no voice

The film had a voice until 2026-12-23. The owner rejected it, and the picture and the words on screen already carry the
argument. The score is written for the film without it (`audio/score.mjs`): two-step garage at 132 BPM, B flat minor to
D flat major, marimba and clav. Every visible move has one hit on its frame. Seconds 17, 18 and 19 are struck on the real
second and climb the chord (D flat, F, A flat). The next step is due at second 20.0, and there is silence instead. The
chord closes on the name at the end.

## Beat by beat (132 BPM, 11 beats = 5.0 s)

| Time | Beat | Picture | On screen | Sound |
|---|---|---|---|---|
| 0.00 | 0 | The phone moves through time; behind it a person's movement stands as a white body, cut by green photos | ١٠٠٠ صورة / أقصر من هالفيديو | The full groove from the first frame |
| 3.18 | 7 | Click. Time stops, the phone lifts off and leaves the photo standing | | A breath, the shutter; the band stops like a tape. A slow soft kick and a kalimba stay |
| 5.11 | 11.25 | The camera is at the side: the photo is only a line. The words slide out of it | الصورة حوالي / ١⁄٥٠ ثانية | One hit for each word, then a build |
| 6.82 | 15 | The phone lands, time runs again | المسافات للتوضيح | The band drops back in |
| 7.73, 8.64, 9.55 | 17, 19, 21 | Three more photos | قهوة / سفرة / وقهوة بعد | A shutter for each, higher every time |
| 10.23 | 22.5 | The phone stops | خل الصور بس | A switch; the marimba alone |
| 11.14 | 24.5 | It runs back through life and keeps only the slices | the count, to ١٠٠٠ | Cards clack faster and faster, the band at its fullest |
| 14.09 | 31 | The thousandth | | A slam, then 0.4 s of nothing |
| 14.50, 15.00 | 31.9, 33 | The number lands on the stack at second 15 | كلها حوالي ٢٠ ثانية | A short pick-up, then the biggest hit |
| 16.82 | 37 | The phone is at second 16.8 of the stack and moves at real speed | إحنا الحين هنا | A lock, and the groove again |
| 17, 18, 19 | | Real seconds | the phone's clock | Three strikes that climb the chord |
| 20.00 | 44 | The last photo passes. The film goes on | خلصت صورك (20.57) | Silence for half a second, then a piano alone |
| 21.82 | 48 | An empty screen | والباقي؟ | The piano asks, upwards |
| 22.50 | 49.5 | Life runs out of the phone, whole and green, pushes the photos away, and night becomes day | عشته. | The band returns in the major |
| 23.98 | 52.75 | The figure on the screen becomes the mark | FortuneCode | The chord closes on the name |

The surprise comes in two steps: the sum at second 15 (58 %) and the empty screen at second 20 (77 %). The end asks for a
second watch, because now the viewer knows what the green stack was.
