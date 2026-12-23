# Review log, 026 "One slash"

I look at pictures and at measurements. I cannot hear the sound.

## Round 0: first complete version

First contact sheet of the whole film, 40 frames. The mechanism worked on the first run: the falling field writes readable Arabic. Problems found:

| Problem | Fix |
|---|---|
| The hook ran out of the frame on both sides, and its second line was small | Three lines, all set to the same width, inside x 60 to 960 |
| Frame one looked like grey 3D blocks with dirty edges, so nothing was left to reveal | The first 4.3 beats have no light and an almost flat lens. The bars read as typed characters. Light arrives with the camera |
| The floor was a light grey fog once the camera moved | Floor darkened to the brand's dark; fog and mirror light reduced |
| Beats 5 to 7: the camera looked at an empty floor, and the field was behind it | The field widens after row 5 instead of row 12. The camera pulls out faster and looks ahead of the wave |
| The giant was a black shape, and its address was hard to read | The key light walks round to the front before the giant is struck |
| The last domino was filmed from the front, so nobody saw it being hit | The growing chain is filmed from the side, then the camera walks to the front while the giant holds its balance |
| The logo stood on leftover bars | Bars and words go down through the floor. One slash is left alone on the screen, then becomes the mark |

## Round 1: the voice

The owner allowed a voice after the first version. I wrote seven short sentences, made one take and rebuilt the timing on its word times.

- The field now says fewer words than the voice, so the screen does not repeat the voice.
- The date came in: «٢٠٠٩» is written while the voice says it.
- «وحتى موقعه…» is cut from «ما سلم» at a real silence in the take (11.45 s, -52 dB). The giant falls between the two halves.
- The slash is alone on the screen when the voice says «من علامه وحده».

## Round 2: first full draft with motion

Looked at 16 frames and three strips of 12.

| Problem | Fix |
|---|---|
| The hook's top line hung in the air for more than a second after its support had gone | All words start to fall sooner and closer together |
| The growing dominoes were dark grey on dark grey | They are white, like the first bars. The slab is a lighter grey and the light is stronger |
| The writing sat low in the frame | Camera target moved ahead of the wave, so finished lines sit in the upper half |
| The curl was a green blob for four frames | The bar thins out in the first half of the curl, and the camera films the curl from close by before it pulls back to the logo |

## Round 3: the sound, and the ending

First full mix, measured with `tools/voice-level.mjs` (new: it splits the mix into voice and everything else and compares them line by line).

| Problem | Fix |
|---|---|
| The voice stood only -2 to +4 LU above the rest during the lines | Voice up 4 dB, every other part ducks 8 to 13 dB under it |
| The field was 3 LU quieter than the giant, against the plan | Heartbeat and drums of the giant down, the groove of the field up between the lines |
| The domino clicks could not be heard under the groove (-36 dB) | Their level is up 11 dB between the lines |
| The slam was as loud as the voice, so the biggest moment was not the biggest | All slam sounds go through one saturated channel; the final chord was lowered, because it had become the loudest moment of the film |
| The falling words touched the bars in flat grey, hard to tell apart | The light arrives at beat 3.6, so the words have sides and shadows while they fall |
| The last letters were cut by the edge for some frames | The camera pulls back earlier, and the letters start with the pull |
| The slash was still drifting when the voice says it is alone | It stands still in the middle for half a beat before it curls |
| The curl was half done after four frames | Slower start: the slash bends first, then rolls up |

## Round 4: rings and crawling lines on the field

Note from the review of the draft: moire rings and crawling lines on the field, most of all at 4 to 6 s and 13 to 14 s. Checked at full size, at 360 px wide, and with the contrast raised three times.

Cause: the far rows are 3 to 9 pixels apart, so the pixels sample them like a comb on a comb. More drawings alone did not remove it.

| Try | Result |
|---|---|
| Each drawing moves the far rows by a part of one row, so rows too thin for the screen average out | Better at 4 to 6 s, rings still there at 13 s |
| 32-bit sum instead of 16-bit | No change. Kept, because it is free |
| Measured the leftover of the row pattern on paper: the sub-pixel jitter of the anti-aliasing fought the new shift, and 12 to 40 % of the pattern came back | The far rows now get only the shift, no second jitter |
| The shutter opens and closes softly, and the size of the shift is chosen for each frame from the real speed of the camera over the ground | Under 2 % of the pattern is left on average. Rings gone at 5.4 s and 13.4 s |
| 2 to 3 times more drawings where the camera is high or fast (3 to 4 s, 5 to 14.4 s, 15.9 to 17.5 s, 19.4 to 20.6 s) | No steps in the blur |
| Faint level bands at 7 s, found in the first chunks of the full render (17th overtone of the rows) | Finer choice of the shift and 96 drawings a frame while the story is written. All chunks rendered again |
| Bright single dots at 4.4 s came from bevels thinner than a pixel | Bevels are drawn only where they are wider than about 2 pixels |
| Faint bands in the dark background | A still grain of half a level |

## Final file

Checked on the delivered files, first and last frame included.

- `out/fc-one-slash.mp4`: 1080x1920, 30 fps, 820 frames, 27.33 s, 153 MB. `out/fc-one-slash-web.mp4`: 12.5 MB.
- QA: no failures, 2 warnings. Sound check on the web copy: no failures, 1 warning. -14.2 LUFS, true peak -1.3 dBTP.
- Warning "dynamics": the voice runs over most scenes and levels them. Accepted.
- Warning "pops" at 19.80 s: the fast rewind. The camera crosses the whole field in a few frames, so neighbours differ. Looked at the strip: no stray frame. Accepted.
- Rings: web copy looked at from 4 to 6 s and 13 to 14.2 s at 300 to 360 px wide, and single frames at full size. No rings or crawling lines at phone size. At full size a very faint weave is left at 13.5 s.
- The first full renders stopped. Cause: Node's WebSocket drops a compressed message over 4 MB, and the rewind frames are larger. The socket in `tools/capture.mjs` was replaced. The last run finished without a failed chunk.

Known weak points: the bottoms of the bars in the hook end at y 1512, below the safe line at 1440 (all words are inside). The accent is not verified until the owner listens.

## Round 5: the voice is out (23 December 2026)

The owner praised the picture and rejected the voice. Only the sound changed. This round replaces the sound notes of the rounds above, the "dynamics" and "accent" notes under "Final file" included.

| Before | Now |
|---|---|
| Every part ducked 8 to 13 dB under seven sentences | No ducking for a voice. All parts play at their full level |
| The first 2.7 beats were a voice over an almost empty room | A low kick and 808 pulse, a ticking line, a shaker and the creaking wood run from the first frame |
| Beats 4 to 8 were thin | The groove builds there, and each of the three hook lines lands with its own hit |
| The strings were filtered dark while the voice told the story | The filter is open |
| Hits followed the words of the voice | One hit for each line the field writes, on the half beat its last row lies down (read from a strip of the film): beats 9, 10, 11, 12.5 (the slash), 14, 15.5, 17, 18.5 («خطير»). Measured attacks are within 10 ms |
| The giant stood in near silence under a sentence | Heart, creaks, one note that doubles its speed, a cluster that opens |
| The slam was let go early for «ما سلم» | It rings to the rewind |
| Home and the lone mark were almost empty | A light D major groove, then a single line of notes with the heart |

Kept: the holes that belong to the picture, before the first touch, before the slam and before the rewind. In the first version of this round the hole before the slam was full (-10.7 dBFS), because the slam's own run-up played inside it. The run-up is now cut, and the hole sits at -30 dBFS.

Measured on the delivered files: web -14.2 LUFS and -1.4 dBTP, master -14.1 LUFS and -1.4 dBTP. The slam is 3 LU louder than any other beat, its own tail aside. Sound check: no failures and no warnings. The video streams are bit for bit the ones that were there (same MD5, 820 frames, web copy BT.709).

Read again without a voice, on stills every half beat:

- Clear from the picture and the words: one mark, it frightened Google, 2009, on the black list by mistake, it is in every link, so the whole net became dangerous, even Google itself, everything came back after about 40 minutes.
- Lost: why it came back. Only the voice said that the mark was taken out. Smallest fix: the first line of the home card changes from «رجع كل شي» to «شالوها ورجع كل شي». The card is on screen for about 100 frames (beats 30.5 to 35.6), so it needs a render longer than 60 frames and was not done.
- Weaker: whose list it was. The hook names Google, and the caption says it in full.

I cannot hear the mix. Levels, timing and holes are measured; the taste is not.

## Round 6: a new voice, Fahad (23 December 2026)

The voice-free mix of round 5 is the bed. It is unchanged, bit for bit, and stays as `out/fc-one-slash-novoice-web.mp4`. The two lost facts of round 5 are back, because the voice says them.

| Found | Fixed |
|---|---|
| The voice stood only 2 to 5 LU above the bed, and a deeper dip hardly helped | The reverb and delay sends of each sound ignored the gain automation of their bus, so the echo stayed at full level under the voice. Fixed in this reel's `audio/synth/mix.mjs`. The same lines are in the `mix.mjs` of reels 019 to 025 and 027 to 031 |
| He says «ما سلم», «وخلصت السالفة» and «من علامة وحدة» more quietly | Lifted 6, 4.5 and 3 dB one by one |
| «في ألفين وتسعة» came after the number was written | Moved to 4.7 s: he says it while the field writes «٢٠٠٩» |
| The first copy of the master lost its last frame while the sound was put in | Copied again without the cut. 820 frames |

Measured: the voice is 7.9 to 10.4 LU above the bed in ten of eleven pieces, and 7.1 LU in «ما سلم», which sits on the tail of the slam. Sentences closer than 0.4 s share one dip; the music is back 0.32 s after the last word. The hits under a sentence are 13 dB lower; the first touch, the giant, the slam and the logo fall between sentences and are at full level. The slam is still the loudest moment (-8.9 LUFS momentary, the next ones are -10.9).

Delivered files: web -14.1 LUFS and -1.2 dBTP, master -14.1 LUFS and -1.4 dBTP, voice-free web -14.2 LUFS and -1.4 dBTP. No failures. One warning on the voiced files, "dynamics": the voice levels the scenes. Accepted. The picture is copied, same MD5 as before.

The accent and the sound are not verified until the owner listens.
