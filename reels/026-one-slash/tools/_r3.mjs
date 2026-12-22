import fs from 'node:fs';
fs.appendFileSync('REVIEW.md', `
## Round 3: the sound, and the ending

First full mix, measured with \`tools/voice-level.mjs\` (new: it splits the mix into voice and everything else and compares them line by line).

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
`);
