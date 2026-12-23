# Review log

## Round 0, the first complete sheet (40 frames)
The film ran end to end on the first render. What was wrong:
1. Everything was the same mid grey. A night city has to be dark with small lights. The roofs went from albedo 0.20-0.37 to 0.085-0.185, the key light up, the sky light down by half, the windows twice as bright, the streets nearly black.
2. The roof of the followed house stayed bright green from beat 32 to 36: the flash of the clap was never switched off in the real city. Fixed.
3. The first and last lines touched each other, and towers behind them cut into the letters. More space between the lines, the letters float higher, and no building near them is taller than 0.6 of a block.
4. The chip was grey on grey. The carrier and the board are now the brand's deep green, so the press reads as "circuit" in one frame.
5. «وكلها بحجم ظفرك.» was in two lines and ran into the ruler. Now one line, and in plainer Gulf: «وكلها قد ظفرك.»
6. The threads of the rug looked like bricks behind the phone. They are now 1.6 x 3.2 mm.

## Round 1, 12-frame strips of the six fast moments
1. One white frame when the screen shuts (the lamp mirrored in the glass). The mirror is now nine times weaker.
2. The die was salt and pepper. The wires of each block now run one way and catch the light together, so the blocks light up in turn while the camera turns.
3. «مو» was still a blur on the first frame, because it landed exactly on the seam. It now lands one frame earlier, so the first frame is a clean still.
4. Score: −15.2 LUFS because the folded tail pushed the peaks up. A limiter that runs round the seam was added, the claps and the music box came up, the drums went down.

## Round 2, half-size draft of the whole film, 12 strips and 21 full-size stills
1. A piece of another letter hung over «هذي» on the first frame: two lines of the text atlas were too close. The atlas is now wider and its lines are further apart.
2. The two dots of «هذي» sat on «مدينة» and could be read as a letter of it. The lines are now 46 px further apart.
3. The old lines were half buried when new towers grew through them. Now each clap takes the old words with it, and the press takes the last number.
4. Still too grey for a night. A grade pulls the middle greys down and leaves the lights; the words are brighter than before, so they carry the frame.
5. The dark band behind the ruler had a visible upper edge on the phone and the roof. It now eases in over 160 px.
6. The shadows of the letters were in three steps. They are now drawn from nine layers.
7. «FortuneCode» stood too close to the ruler. It moved up under the mark.
8. After item 2, «هذي» in the last scene started above y 230. The last line now floats with the camera instead of sticking to the houses, and stays inside the safe frame from the moment it lands.

## Round 3, notes on the half-size draft from the lead, then a first full render
1. «FortuneCode» on the phone was typed in the body font. It is now the wordmark itself, cut from `assets/logo/logo-white.svg` by its viewBox.
2. «١٦٬٧٧٧٬٢١٦» was white on light roofs. The roofs of the fourth clap are now at 42 % until the city shows its edge, their flash is three times weaker, and the number is 11 % larger.
3. A failed render could hang and keep its slot, because an open ffmpeg kept the tool alive. The tool now leaves at once.
4. QA on the first full render: everything passes except one line, the loop. See below.

## Final render, checked from the encoded files
- 12 frames of the web file, the 24-frame sheet, the first and the last frame at full size, and three more strips (the last clap, the phone, «هذي مدينة.») were looked at. Nothing left to fix that is worth another render.
- `tools/audio-check.mjs`: no failures. −14.0 LUFS, −1.5 dBTP. One warning, "ending": the sound does not fade at the end. That is right for a loop.
- `tools/qa.mjs`: everything passes except **loop: first and last frame differ by 3.9 of 255** (its limit is 2). The rule expects the last frame to repeat the first one. Here the camera and the cars move on every frame, so a repeated frame would be a stutter. Measured at full size, mean difference between neighbours: frames 656 to 659 step by 7.8 to 8.2, the seam 659 to 0 steps by 8.3, frames 0 to 2 by 9.8 and 12.8. The seam is one ordinary step. The tool was not changed.

## Weak points
1. In the middle (beats 28 to 35, rug and roof) the picture is mostly grey and says nothing new in words. It is the calmest part of the film.
2. «١٦٬٧٧٧٬٢١٦» is on screen for about one second. It reads as "a lot", not as a number.
3. The sound was measured, never heard by the maker.
