# Review log

Every round was looked at as contact sheets, rows of consecutive frames and full-size stills. The sound was only measured: nobody has listened to it yet, so the accent of the voice and the taste of the mix wait for the owner.

## Round 1: first complete version

| Seen | Fixed |
|---|---|
| Frame one: the arc of light was hidden behind the words and the words left the safe area. | New arc that rises beside the words, the eye moved to the left of the road, words centred at x 446. |
| Steep walls of the sea bed drew their height lines as saw teeth. | Lines fade on steep far walls; the coast line fades when we are under water. |
| The words on the hair drifted out of the frame. | The camera's own drift along the hair was wrong by one term; rewritten. |
| «هذي اللي تقطعه.» stood in two lines on top of the anchor. | One line under the anchor. |
| Nothing said that the depths are not to scale. | «رسم توضيحي، والأعماق مكبّرة» rides with us during the shark. |

## Round 2: motion and sense of place

| Seen | Fixed |
|---|---|
| We hit the water and nothing happened. | A burst of spray and six rings on the water, on the beat of the hit. |
| The sea bed showed through the end of the hair scene. | Kept hidden until the glass has closed round us again. |
| The race north was a tunnel: nobody could tell where we were. | «عبر مصر», then 2000, 3000 and 4000 km as they pass. |
| The first frames of daylight were plain white. | The crane starts at sea level and turns with the coast in view. |
| The map was too small and had no names. | Closer camera, «جدة» and «مرسيليا» at the two ends. |
| First mix: the voice was 20 dB too loud, then too low. | A balance report in `score.mjs`; the levels of every group now sit in one table. |

## Round 3: full-size stills

| Seen | Fixed |
|---|---|
| The scales of the hair were drawn as stairs, one step per mesh cell. | Scales are now computed per pixel: smooth free edges and a shadow under each. |
| «هذي شعرة.» was cut by the right edge; «ومين يقطعه؟», «ارمش.» and «هذي اللي تقطعه.» went past the safe area. | Smaller and moved; every word now stands inside x 60 to 960 while it is still. |
| For four frames after the splash the green line left the picture. | A quarter roll during the fall, so the road runs straight up the screen when we land. |
| Near 3,500 km the line jumped out of the picture for three frames. | A wider curve south-west of Sardinia, and a camera that looks further ahead at race speed. The road is now 4,162 km. |
| The last frame before daylight looked past the end of the road. | The ride now stops 18 km before the end of the road. |

## Round 4: every second frame of the film, before the final render

The draft render waited 30 minutes for the shared render slot and was stopped. In its place, half of all frames of the film (every second one, 384 frames) and the fast parts frame by frame were looked at through the preview queue.

| Seen | Fixed |
|---|---|
| At 13.2 s the green line went under the sea bed for three frames. | A script measured the clearance along all 4,162 km and found six rocks too close to the road or above it. The road now lifts over each of them. |
| Small green ticks stood beside the clover while it was drawn. | The mark texture no longer repeats its last row outside its own box. |

## Round 5: the owner's verdict on the sound, 2026-12-23

He praised the picture and rejected the voice. The picture was not touched: the video stream was copied, and its checksum is the same before and after.

| Seen | Fixed |
|---|---|
| Without the voice the score had holes: space, the fall, the hair, the anchor and the daylight were thinned out for sentences. | One groove runs from the first frame to the logo and changes with the place. Each layer of the cable adds a layer to the beat. |
| The bass covered the hits. | Bass down, hits up, and a short bright attack on the words that land. A script measures how far the sound rises at 38 cues. |
| The long silence before the blink was made for one word. | The music now closes with the eyelids. The silences before the anchor and inside the blink stay. |
| First Layan takes were too long for their places. | Shorter text, and the race under the Mediterranean has no voice at all. |
| The old voice stood only 4 to 5 dB above the hits near 12.7, 16.4 and 21.6 s. | No word falls on those three hits: the voice comes 0.2 s after the first, and is silent at the other two. |

## Final file

- `out/fc-red-sea-ride.mp4` (voice): 1080×1920, 30 fps, 25.80 s, 85.7 MB, -14.1 LUFS, -2.2 dBTP. `out/fc-red-sea-ride-web.mp4` (voice): 14.5 MB, -14.1 LUFS, -2.2 dBTP. `out/fc-red-sea-ride-novoice-web.mp4`: 14.5 MB, -14.2 LUFS, -1.7 dBTP.
- `tools/qa.mjs` and `tools/audio-check.mjs`: no failures, no warnings, with and without the voice. Nearest sibling in sound: 031-thousand-photos at 0.60 with the voice, 0.64 without (limit 0.75).
- The voice is 8.1 to 9.9 dB above the music in every sentence, and 6.4 to 9.1 dB above music and hits together.
- The first web copy came out at 21.9 MB. It is now made in two passes at a fixed budget.
- Looked at in the finished file: first frame, last frame, 60 frames across the film, and six full-size frames in the busy parts.

Still weak:

1. The race across the Mediterranean (beats 34 to 39) is fast and dense. The kilometre marks are readable, the coastline round them is not.
2. Voice, accent and mix are measured, not heard. The sentences come from four takes, so a small change of tone between them is possible.
3. In the version without the voice, nothing says that the cut circle is a cable, how big it is, or that the grey sheet at 15.2 s is a fishing net. The smallest change would be one word on screen, «كيبل.», at 5.2 to 6.6 s.
