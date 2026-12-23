# Review log

## Round 1: first moving picture (sheet of 12 moments, then 18)

| Seen | Fixed |
|---|---|
| The figure on the screen flickered between two greens: the body ended in the same plane as the glass | The plane of now moved inside the phone |
| «حوالي» was hidden behind the photo, and the fraction crashed into the falling phone | «حوالي» became its own word above; both go back into the photo before the phone lands |
| «قهوة، سفرة» stood behind the phone | They rise from the top edge of the phone and ride back with their photo |
| «خل الصور بس» and «خلصت صورك» were cut by the left edge | Smaller, shorter on screen, camera shifted |
| The phone's clock was a row of dots (Arabic zeros) | It became «١٧ ثانية» (changed again in round 4) |
| The counter was a blur of two numbers | One number per frame |
| The wordmark was cropped to "Fortun" | Placed from the full logo |
| The words were grey | Brighter material |

## Round 2: the ending and the voice

| Seen | Fixed |
|---|---|
| Voice-over allowed | One take locked, the whole film retimed to its word times, 25 s became 26 s |
| «عشته.» was dark ink on a dark sky for half a second | The day arrives in 0.4 s, before the word |
| White life on a white day had no contrast; then green life next to green photos was one mass | Life turns brand green, the photos behind it turn deep green |
| The life body ran out so fast that its shape was smeared | 32 units a second instead of 78, camera closer |
| The silence at second 20 was 0.34 s | 0.57 s; the voice waits |
| The chords were 22 dB under the voice, so the film sounded like speech with drums | Music up, deeper ducking only while the voice speaks |
| Half way from figure to mark there were loose fragments | The shape swells while it changes |

## Round 3: the draft (780 frames at half size) and 13 full-size stills

| Seen | Fixed |
|---|---|
| «إحنا الحين هنا» grew and drifted to the left edge at second 19.4 | It keeps one size on screen while the camera moves in |
| The green life glowed flat, without shape | Its own light cut to a third, so the form shows |
| Limbs that move fast showed terraces on the white body, and a comb of ghosts in the fast run at the end | See the last line; 20 moments per frame of blur instead of 10 |
| Measured line by line, the voice was only 2.5 to 6 dB above the rest in three lines («وبين صورة وصورة», «شيل الأيام», «عشته إنت») | The music steps back further under those three |
| The terraces were the ray jumping over limbs that move faster than the light step | The baked block now stores a safe distance in space and time; the surface is smooth |

## Round 4: the owner's side looked at the draft

| Seen | Fixed |
|---|---|
| The clock said «٣ ثانية» to «١٠ ثانية»; three to ten take the plural in Arabic | It says «الثانية ٣»: right for every number from 0 to 25. The word stands still and only the number changes. Checked at 0, 1, 3, 8, 10, 17, 19, 21 and 23 |

## Final render (one, in two ranges) and the checks

- 780 frames at 1080 x 1920, 80 samples a pixel, 20 moments a frame. Looked at: 30 frames across the whole film, eight
  strips of 12 frames at the fast moments, and frames 0, 449, 706 and 779 large, all from the finished files.
- `tools/qa.mjs` on the master: no failures, no warnings. 26.00 s, -14.1 LUFS, true peak -1.1 dBTP.
- `tools/audio-check.mjs`: no failures, no warnings. The voice is about 7 to 14 dB above the rest in every line that has
  music under it, measured above 150 Hz.
- Sound print: nearest is 025 at 0.73, under the limit of 0.75. The groove is different (0.26); the key at the end and
  the tempo are close.
- Speech-to-text heard every word of the voice. Nobody has listened to the accent or the mix yet.

## Left as it is

- For one frame at 14.9 s the leaving «١٠٠٠» crosses the arriving «كلها حوالي».
- «المسافات للتوضيح» is small and on screen for three seconds.
