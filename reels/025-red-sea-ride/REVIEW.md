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

## Final file

- `out/fc-red-sea-ride.mp4`: 1080×1920, 30 fps, 25.80 s, 85.7 MB, -14.0 LUFS, true peak -2.8 dBTP. `out/fc-red-sea-ride-web.mp4`: 14.5 MB, -14.0 LUFS, -2.6 dBTP.
- `tools/qa.mjs` on both files: no failures. `tools/audio-check.mjs`: no failures, no warnings. Nearest sibling in sound: 031-thousand-photos at 0.72 (limit 0.75).
- The first web copy came out at 21.9 MB. It is now made in two passes at a fixed budget.
- Looked at in the finished file: first frame, last frame, 60 frames across the film, and six full-size frames in the busy parts.

Still weak:

1. The race across the Mediterranean (beats 34 to 39) is fast and dense. The kilometre marks are readable, the coastline round them is not.
2. The voice sits only 4 to 5 dB above the hits at beats 27, 35 and 46; elsewhere it is about 7 to 12 dB above. The accent and the mix have been measured, not heard.
