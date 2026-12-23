# Review log

All rounds were judged on rendered frames and on measurements of the sound file. Nobody on this side can hear the film.

## Before the first complete version

- The renderer averages its own sub-frames on the graphics card. That keeps the fast moves smooth without 16 browser captures for each frame.
- The voice take was locked first (`audio/vo/a.wav`). All cues were then moved to its phrases.

## Round 1: first complete contact sheet, eight strips of the fast moves, stills

| Seen | Changed |
|---|---|
| Inside the threads and behind «يكمّل.» the picture looked like grey fur | Fewer bright threads and more dark ones, stronger contrast in the last pass, 3.5 % of the threads in green, darkness behind the words. |
| «موية» and «حليب» looked equally far away, so "nearest" was not proven | «موية» is now about 510 px from the question on the screen and «حليب» about 300 px. |
| Muted, the reason was only in the words | One pulse of light takes the short way to «حليب». A second one takes the long way and reaches «موية» late. |
| The note «رسم توضيحي» was lost in the threads | It has its own dark corner now. |
| «حليب» and «يكمّل.» touched the safe zone | Both are narrower. |
| Grey threads stayed around the logo | They fade before the name is complete. |
| The dive showed separate copies of the words | 32 sub-frames in the dive, 16 in the other fast moves, 8 elsewhere. |

## Round 2: second set of strips, stills, voice balance

| Seen | Changed |
|---|---|
| "undefined" stood in the corner for a moment at 14.2 s | The note was drawn with no letters left. It is now drawn only when it has some. |
| Two carets at the same time while a line was being typed | The caret steps between frames only, never inside the blur of one frame. |
| In the first frame the caret stood apart from the question | Both now follow the same opening move. |
| The opening was too still | The camera comes in faster and a light runs through the threads. |
| «موية» left the safe zone for a moment on its way out | Its path has more of a curve. |
| **The voice was quieter than the music (−0.3 to −5.8 dB)** | The volume automation had replaced the level of each bus. The base levels are now part of it. The voice is 9.2 to 12.2 dB above the rest in every sentence. |
| The hits on the four answers were weak against the plan | Louder effects, deeper holes before «حليب», the dive and «يكمّل.». |

## Round 3: half-size draft of the whole film (750 frames)

Watched as 64 frames in order, from the MP4. The film reads without sound, no line covers another, and the last frame is a complete end card. Nothing was changed after it.

## Checks

| Check | Result |
|---|---|
| `tools/audio-check.mjs` on the score | No failures. −14.1 LUFS, true peak −1.2 dBTP, 25.00 s. Nearest film by sound: 023 at 0.64 (limit 0.75). |
| `tools/capture.mjs verify` | Reports one time (18.767 s) as "different". Measured byte by byte over 21 times, forward, backward and shuffled: at most 8 of 8.3 million values differ, each by 1 level of 255. This is rounding in the graphics card when it adds thousands of threads. It cannot be seen, so it was left. |
| QA on the master | No failures. 1080×1920, 30 fps, 750 frames, 25.00 s, −14.1 LUFS, true peak −1.2 dBTP. No single-frame pops, no text cut by the edge. |
| Web file | 11.0 MB, 750 frames, −14.6 LUFS, true peak −1.4 dBTP. |
| Looked at from the final files | 64 frames in order, eight strips of 12 frames (opening, first answer, milk, strike, turn, dive, last word, logo), first and last frame of the web file, two full-size stills inside the threads, the cover. |

One note from QA was weighed and left: "the look is dark". The brand's own black, #121416, is the background on purpose.

## Round 4, 2026-12-23: the owner loved the picture and rejected the voice

The picture is the same, frame for frame: the video streams were copied and their hashes compared before and after. Only the sound is new.

| Seen (measured, not heard) | Changed |
|---|---|
| Without the voice the old score was a row of holes | Written again. A Gulf hand-drum groove (3-3-2) from the first frame, a ticking clock under the cow question, one recorded hit on every visible move. The silences that stay belong to the picture: before «حليب», before the dive, before «يكمّل.» |
| The new groove was too close to 019 and 021 (up to 0.84, limit 0.75) | Another rhythm and other colours: 0.73. |
| Whole groups of sounds were 15 to 20 dB too quiet | A wrong filter name in the score. Fixed. |
| Milk, the peak of the plan, was quieter than the cow question once the voice was in | More under the milk hit. It is now louder than everything before it. |
| 192 kbit/s AAC overshot, so the encoder had to be turned down by up to 0.6 dB | 256 kbit/s: no loss. |

| Check | With Layan | Without a voice |
|---|---|---|
| Web file | −14.1 LUFS, −1.1 dBTP, 14.4 MB | −14.2 LUFS, −1.3 dBTP, 14.4 MB |
| Master | −14.1 LUFS, −1.2 dBTP, 106.6 MB | not made |
| `tools/audio-check.mjs` | No failures, no warnings. Nearest film by sound 0.63 | No failures, no warnings. Nearest film by sound 0.73 |
| Voice over everything else | 8.0 to 9.9 dB in every sentence | |
| Cuts in the take | All 14 in silence (−61 dB or less), fades of 15 and 20 ms. No clicks found. | |

The master file has no colour tags; the web files have BT.709. Upload the web file.

## Weak points that stay

1. The first question holds for two seconds with a small move only. The viewer needs that time to answer, but it is the quietest second of the picture.
2. During the dive (about 14.5 to 15.2 s) the words lie on top of each other and cannot be read. It is a passage, not a message, but it is busy.
3. Nobody has listened yet. The accent and the taste of the sound are for the owner; speech-to-text only confirms the words.
4. «ليش قلت حليب؟ لأنها الأقرب، مو الأصح» is three sentences in three seconds, with gaps of 0.2 to 0.4 s. It is the tightest place in the voiced version.
5. The voice-free sound is close to the limit against film 019 (0.73 of 0.75).
