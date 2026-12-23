// ONE clock for picture and score. 132 BPM: 11 beats are exactly 5 seconds, so beat 44 is second 20 of the film,
// the second at which a thousand photos run out. A second of the film is a real second everywhere in it.
export const W = 1080;
export const H = 1920;
export const WIDTH = W;
export const HEIGHT = H;
export const FPS = 30;
export const BPM = 132;
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
export const b = (n) => n * BEAT;
export const DURATION = 26; // 780 frames

export const S = { hook: [0, b(7)], slice: [b(7), b(15)], life: [b(15), b(22.5)], gather: [b(22.5), b(31)], sum: [b(31), b(35.5)], now: [b(35.5), b(44)], over: [b(44), b(49.5)], lived: [b(49.5), DURATION] };
export const ENERGY = { hook: 'mid', slice: 'mid', life: 'mid', gather: 'high', sum: 'high', now: 'mid', over: 'low', lived: 'high' };

export const CUE = {
  click: b(7), //        the phone takes a photo: time stops
  lift: b(7.5), //       the phone goes up and leaves the slice standing
  slit: b(11.25), //     "about 1/50 second" comes out of the slice, on the word
  drop: b(15), //        the phone falls back in, time runs again
  shots: [b(17), b(19), b(21)], // coffee, a trip, and coffee again
  keep: b(22.5), //      "take the days away"
  sweep: b(24.5), //     the phone runs back through life and keeps only the slices
  full: b(31), //        the thousandth card: silence
  sum: b(33), //         second 15: "about 20 seconds"
  zip: b(35.5), //       the phone runs to where the film is now
  now: b(37), //         ...and from here it moves at real time along the stack
  secs: [18, 19, 20], // real seconds: two are counted aloud, the third is silence
  over: b(44), //        second 20.0: the photos are finished, the film is not
  overWord: b(45.25),
  rest: b(48), //        "and the rest?"
  live: b(49.5), //     life runs on
  lived: b(50.25),
  mark: b(52.75), //     the figure becomes the mark
  word: b(53.5),
};
// Where each sentence of the voice starts (audio/vo/line-*.wav, cut by audio/cut-voice.mjs).
export const VOICE = { hook: 0.05, photo: 3.40, between: 6.98, strip: 10.33, total: 14.22, twenty: b(33) - 0.02, here: 16.72, n18: 17.98, n19: 18.98, over: b(45.25) + 0.02, rest: b(48) + 0.01, lived: b(50.25) - 0.02 };
export const COVERS = [b(13), b(33.8), b(41)];
export const LOOP = false;
