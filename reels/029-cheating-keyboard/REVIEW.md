# Review log · 029 Cheating keyboard

Every round: render, look at full-size stills and 12 to 24-frame strips of the fast moments, write down what is wrong, fix, render again.

## Round 1 · first stills and the first sheet (20.4 s version, no voice)

| Seen | Fixed |
|---|---|
| The message sat too high in its pillow and the dot of «ب» was cut off | The ink is laid on the top plane of the pillow, baseline .2 em, size 124 |
| Words looked crumpled and grey, with ridges | Lower relief (.24 to .125), a dome profile mixed in, brighter rubber |
| Grainy lamp reflection on the ground | The ground is matte |
| A glare lay on the ink of the message | The pillow is less glossy |
| Letters on the green were half white, half black at the wrong place | The ink looks at the colour the eye really sees behind the glass |
| The keyboard ran into the message | Camera moved up, message at y 640 |
| The drop made a spiky bow on its way to the mark | Two stages: it pulls together first, then it becomes the line |
| «FortuneCode» rose from right to left | Latin words run the other way |

## Round 2 · retimed on the locked voice (25.8 s)

| Seen or measured | Fixed |
|---|---|
| A lamp streak on the dark keys looked like a vowel mark over the letters | Dark keys have a softer shine; only green keys are glossy |
| The tall green cushion was flat with a hard rim | The profile gets rounder as a cushion grows |
| Safe zone check: «يغشّك…» started at y 194, the limit is 230 | Both closing lines are smaller and lower: they now start at y 235 |
| Voice only 1 to 5 dB above the music (measured per phrase, `score.mjs --report --voice`) | Every phrase has its own level, the room steps back 8 to 10 dB |
| The music climbed back during a phrase when the next one came quickly | Fault in the ducking curve; the room now stays down between two close phrases |

## Round 3 · full-size stills

| Seen | Fixed |
|---|---|
| A fast thumb was a row of 8 ghosts, not a blur | Every pixel sees the thumb at its own moment |
| White scratches round the tip of the pressing thumb | The film was found with a guess that failed on steep folds. Rays now march to it |
| «ط» disappeared under the thumb at the moment it is pressed | Not fixed by the change above; see round 4 |
| Letters and the mark had a fine comb on their lower edges | Walls start at a finite slope |
| A hairline between «ب» and «ط» in «احبط» | The ink of the two parts is added up before it is mixed with the white |
| The message vanished in one frame at the end | It shrinks into the green cushion |
| The drop shrank to a dot and the mark appeared everywhere at once | The drop runs out along the line from its centre |

## Round 4 · the draft of the whole film (half size, 774 frames)

| Seen or measured | Fixed |
|---|---|
| Between two presses a grey slice of the waiting thumb stood at the right edge | It waits outside the frame |
| «ط» was still missing under a deep press | The film could sink below the ground, where nothing is drawn. It now stops on the ground, and the letter can be read through the glass thumb |
| The rim of the message looked like a coin | Rounder profile |
| The last act was no louder than the first | The music opens by 2 dB from the honest press on |
| Single-frame pops | None found (every frame compared with both neighbours) |

## Round 5 · the voice is out (owner, 2026-12-23)

Only one line was added to the picture (round 7). The score was opened up again and filled where the voice had carried the film.

| Measured | Fixed |
|---|---|
| The hook had only clicks and a sub under the first sentence | The whole groove starts at 0.0 s |
| Bars were counted from each section, half a beat off after the letters go back | One bar grid up to the second press; ا and ح now land on the kick pattern |
| 10.4–12.1 s fell to -21 LUFS momentary behind the plain keyboard | Kick, bass and clicks play on through a softer filter: about -18 |
| 17.5–20.1 s was empty after the voice went | The notes spell the wrong word (ا ح ب ط) over a pulse; snaps and a riser lead back to «ك» |
| Pads covered the hits, and there was little above 3 kHz | Pads down 5 dB, hits up 3 dB, brighter snaps, shaker and top end |
| The hits on `show`, `eat`, the mark and the name did not stand out | Louder or doubled. The band above 500 Hz rises at every cue but two (`each`, `eat`), where it stays level |

Result: -14.1 LUFS, true peak -1.2 dBTP, limiter 1.6 dB at most, no failure and no warning in the audio check. The quiet scene is now quieter
than the rest and the last act is the loudest. The sound was measured, not heard.

## Round 6 · a new voice on the finished score (Fahad)

| Heard by speech-to-text or measured | Fixed |
|---|---|
| Take 1 was 25.3 s with long stops at every comma, and «وقراها» came out as «واقراها» ("and read it") | Fewer commas, one line per sentence, «وشافها» in its place. Take 2: 20.1 s, no difference that changes a meaning |
| First mix: the voice 3 dB under to 4 dB over the bed | Voice up, even level per phrase, bed 9 to 13 dB down while it speaks and back within 0.3 s |
| Sharp s sounds from the brighter master | A shelf of -3 dB on the voice |

Result of the voiced mix: -14.1 LUFS, true peak -1.2 dBTP, limiter 3.2 dB at most, no failure in the audio check. On its spoken parts the voice is
9 to 13 dB above the music (18 dB in the quiet scene). The cuts are in silence (-50 dB or lower, the last one -45). Measured, not heard: the accent and the
mix are not verified until the owner listens.

## Round 7 · one line for the second press (approved before the final render)

| Seen | Fixed |
|---|---|
| Without a voice nothing said that the second press is the same touch: «ويكبّره بالخفا» stayed up through it | «نفس اللمسة…» comes in on the press (12.15 s) and leaves when the cover is off (13.5 s). Same place and size as the line before and after |
| The voice said «نفس الضغطة» over the written «نفس اللمسة…» | The voice leaves it out and only answers «وطلعت صح» |

Looked at: 27 frames from 11.8 to 14.8 s and four half-size stills. The green line is gone on the left before the white one gets there, no jump. Safe zone
check on 462 boxes: nothing outside x 60–960 and y 230–1440, no overlap.

## Final render

774 frames, 1080×1920, 64 samples a pixel, in four parts joined without a new encode. An earlier queued job was stopped by its two-hour limit while it
was still waiting; it had not drawn a frame.

| File | Size | Loudness | True peak | QA |
|---|---|---|---|---|
| `cheating-keyboard.mp4` (voice, master) | 41.7 MB | -14.1 LUFS | -1.3 dBTP | no failures |
| `cheating-keyboard-web.mp4` (voice) | 6.9 MB | -14.2 LUFS | -1.2 dBTP | no failures |
| `cheating-keyboard-novoice-web.mp4` | 6.9 MB | -14.7 LUFS | -1.3 dBTP | no failures |

Both web files carry the same video stream (same checksum). Looked at in the finished web file: two frames a second over the whole film, eight larger
frames with the first and the last one, and the cover at full size. No single-frame pops, no still stretch, no text outside the safe zone.

Left as it is: the dot of «ب» in the message is stretched into a tall oval by the curve of the pillow.
