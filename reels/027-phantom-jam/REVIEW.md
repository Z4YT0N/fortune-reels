# 027 — review log

All checks below were done on frames and numbers. Nobody has listened to the film yet: the sound is judged by measurement only.

## Cold-eye test

- **Frame one:** a queue of cars creeping on a looping road that stands on a deep woven tower, with «وش فيه قدام؟» standing in the hole of the loop. It reads in one look and asks the question everyone in a jam asks. Pass.
- **First second:** the queue moves, the word is readable from frame 0, nothing has to be explained. Pass.

## Round 1: first ten stills

| Problem | Change |
|---|---|
| Every white and every green was grey: the averaging pass clamped the sum of the samples, not the average | Clamp moved after the average. Whites and the brand green #00DB33 are now exact |
| The road was as light as the cars, so the queue did not stand out | Darker road, less gloss, brighter ropes for the jam |
| Words floated over the cars | Words stand in the holes of the road or lie on it |
| Nothing said that time runs faster than real | «محاكاة مسرّعة» added on the wall |
| The side road stood on a heavy block that covered the tower | The block is gone |

## Round 2: whole-film sheet (54 frames) and strips

| Problem | Change |
|---|---|
| The sentence knitted out of the ropes could not be read | The words are now printed on the wall, bent with it, with a dark halo; the rising road uncovers them |
| The side road hid the wall text and gave away the logo early | It lies on the ground, comes up like a lift for the bet, and goes back down |
| «تخف؟» and «تزيد؟» overlapped a car | Moved apart, one on each side |
| The hard edge of the headlight pool | Softer falloff, fades with distance |

## Round 3: 15 motion strips, camera speed measured on every frame

| Problem | Change |
|---|---|
| The camera turned 28° in one frame at beat 30, 12° at beat 15, and flipped at beat 39 | All cameras are orbits joined along arcs. The fastest turn is now 7.3° a frame |
| The biggest moment (the car in front stops dead) passed too fast to be felt | Slow motion before the hit, and the word between the two cars takes the blow: it is squeezed, turns green, and holds |
| The hole in the sound before the hit was filled by leftovers of the effects | The effects are silent there too; the hit follows 0.4 s of near silence |
| The fall of the tower landed softly | It speeds up into the ground, and the sound lands on the same frame |

## Round 4: last look before the final render

| Problem | Change |
|---|---|
| «لمسة وقّفت الكل.» and «ومشى الكل.» wrapped around the left corner of the tower and were small | Moved to the middle of the wall and made about 18 % larger |

## Round 5: fix asked for after the first finished film

| Problem | Change |
|---|---|
| «تزيد؟» began at x = 33 and «تخف؟» ended at x = 1012 while they stood still, outside 60..960 | Size 6.4 → 4.6 and both moved inward (`js/film.mjs`, `words()`). Nothing else changed |

Measured on the ink in the finished files, every frame from 12.80 to 13.50 s: «تزيد؟» 124..344 while still, «تخف؟» right edge 895..900.
The camera starts to move at 13.2 s and the words start to leave at 13.53 s; in the last frame before that (13.50 s) they stand at 78 and 925.
The sentence before them, «يسوقها كود.», ends at x = 954.

Only frames 366–425 were rendered again (scale 1, 64 samples). Frames 370–419 were spliced in. Old and new are the same on both sides of the
cuts: frames 366–373 and 416–425 differ by 0.6 of 255 on average, which is compression noise, with no shift in position or time. 824 frames before and after.

## Final checks, on the delivered files

- Picture: h264 1080×1920, 30 fps, 27.47 s, no single-frame pops, no flashes, no frame-to-frame jump over the whole film.
- Sound: −14.1 LUFS, true peak −1.3 dBTP (web: −14.2 / −1.3), last 50 ms at −43.9 dBFS, nearest other reel 019 at 0.72 (limit 0.75).
- `tools/qa.mjs`: no failures and no warnings on both files. Frames from the web file looked at: 0, 100, 180, 200, 290, 360, 374–412, 450, 522, 640, 712, 740, 823 (last).

## What is still weak

1. **Beats 29–32 (about 15–16 s):** the camera swings fast around the tower to find the green car. Smooth, but the busiest second of the film.
2. **The sound has not been heard by anyone.** Level, peak, timing and likeness to other reels are measured; whether it feels good is not known.
