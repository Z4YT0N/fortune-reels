# Review log

All rounds were judged on rendered frames and on measurements of the sound file. Nobody on this side can hear the film.

## Before the first complete version

- The round holes of the camera module were square when seen from above. The outlines now have enough points on their straight sides.
- The back of the phone burned out to white when the camera went low. The strip light was cut down.
- The text stood too near the floor and mirrored in it. The words no longer show in reflections.

## Round 1: first complete preview, then the voice

| Seen | Changed |
|---|---|
| Noise in the lens window | Lamps no longer reflect in clear glass. The shine of the coating is painted and depends on the camera angle. |
| The light rays turned into black lines as they faded | They now leave from the tail end instead of fading. |
| The same framing for ten seconds | A new camera path: a wide start, slow motion close up, a slow turn, and a climb to the top view. |
| It was hard to see which wall is hit | The wall lights up on each hit, clearly in slow motion and faintly in the fast rattle. |
| Muted, "except her" was not proven | A level green line stays in the picture while the phone tilts around it. |
| The voice arrived | The voice take was locked first. All cues were then moved to its phrases. |
| The bass came out 15 dB too loud under the voice | The volume automation had replaced the level of the bus. The base levels are now part of it. |

## Round 2: second complete preview

| Seen | Changed |
|---|---|
| The cut faces of the lens glass had turned green and dull | They are white again. The coating shows from above only. |
| The opening was too far away | The camera starts closer and keeps pushing in. |
| The logo was quieter than planned and the sound stopped abruptly | The last chord is louder and has a fade of half a second. |

## Round 3: the half-size draft of the whole film (805 frames)

| Seen | Changed |
|---|---|
| While the camera pushed in, the first question grew out of the safe zone: 48 to 1053 px across, and up to 119 px from the top | The line is now sized for the end of the push. It stays inside 78 to 948 px and below 276 px. |
| «عدسة كاميرتك» reached 1003 px | Smaller. It now ends at 952 px. |
| «وصورتك» fell through the line above it | A second line now always comes from the free side. Here it rises out of the floor. |
| «معلّقة» and «إلا» jumped into the line above them | Second lines have almost no overshoot. |
| On the way out, the first line fell over the second | The line nearest to the exit leaves first. |

`tools/safe.py` was written in this round. It measures every line for as long as it is shown. All nine pass. The small note rides with the camera at a fixed height.

## Final render, first half (frames 0 to 402)

Rendered at full size with 26 samples, 1,558 seconds for 403 frames. All 403 files open and have the right size.

- Contact sheet of every 7th frame, 12-frame strips of the six fastest moments, and full-size stills of frames 0, 80, 140, 184, 240, 330 and 392: the round 3 fixes hold. No line leaves the safe zone or crosses another line while it is read.
- No single-frame jumps. The largest step in average brightness between two frames is 4.1 of 255, at frame 154.
- Cold look at frame 0: the question can be read, the phone is already tilted and already cut open. It is also the cover.

## Round 4: the voice is out (owner, 2026-12-23)

| Before | Now |
|---|---|
| The music stepped back 5 to 8 dB for each of 11 sentences | No ducking. The groove runs from the first frame to the climb of the camera. |
| Slow motion had soft knocks under two sentences | Full knocks. Each one plays the next note of the tune, over a low string in eighths. |
| No melody: the voice was in front | A five-note tune, asked in the first half and solved in the second. |
| The rattle sat under the voice | 3 dB louder, with a brighter top (hats, shaker). |
| Two groove restarts under the last sentence, 0.3 beat apart | One groove from the focus to the end of the climb. |
| After the lock, the word «سكتت» was spoken into the silence | The silence stays. The sleeve of the shaking hand is heard twice per beat, and no knock. |

In the hole before the lock the level falls to between -33 and -44 dBFS, and the lock comes back at -10.

Read with no voice, on the stills: every step is on screen in words and in the picture (shake it, not broken, the lens hangs, why, open the camera, quiet, the magnets hold it, everything shakes except it, your picture does not). What is weaker: nothing says any more that you should hold the phone to your ear. Smallest fix: one word on screen, «جنب أذنك», in the first three seconds (about 90 frames). Not done, because it needs a new render and the owner's word.

## Final films

All 805 frames rendered at full size with 26 samples: 3,177 seconds in five jobs. Both films were then built with BT.709 colour.

| | master | web |
|---|---|---|
| Size | 123.9 MB | 12.5 MB |
| Loudness | -14.1 LUFS | -14.2 LUFS |
| True peak | -1.5 dBTP | -1.3 dBTP |
| `tools/qa.mjs` | no failures, no warnings | no failures, no warnings |

- Frames 0, 15, 30, 240, 440, 480, 565, 593, 650, 686, 711 and 804 were taken from the finished web file and looked at. The green of the mark is 3, 221, 53 in the file and 4, 222, 53 in the render.
- Contact sheets of the whole film and strips of the fast moments of both halves: no jumps, no line outside the safe zone, no line crossing another while it is read.
- The first peak in the web file was exactly -1.0 dBTP. The ceiling of the mix was lowered and the sound was put back on the same picture (`tools/build.mjs --sound`; the picture streams are identical).

## Known weak points

- From 9.9 to 22.2 s the camera stays in nearly the same place in front of the cut. The changes are in the light, the plane and the words.
- The words of «عشان يدك تهتز» pass behind the open cut on their way down, so pieces of them show inside the phone for two or three frames each (frames 597 to 608).
- Nobody on this side has heard the sound. It is measured, not listened to.
