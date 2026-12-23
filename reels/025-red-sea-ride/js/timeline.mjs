// ONE timeline for picture and sound. 128 BPM at 30 fps: a beat is 14.0625 frames.
export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const BPM = 128;
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
/** Beats to seconds. */
export const b = (n) => n * BEAT;
export const DURATION = 774 / FPS; // 55 beats, 25.8 s

export const S = {
  orbit: [0, b(3.5)],
  drop: [b(3.5), b(7)],
  under: [b(7), b(11)],
  cable: [b(11), b(20)],
  ride: [b(20), b(29.5)],
  anchor: [b(29.5), b(33.75)],
  race: [b(33.75), b(39)],
  light: [b(39), b(45.5)],
  blink: [b(45.5), b(49)],
  lockup: [b(49), DURATION],
};
export const ENERGY = { orbit: 'mid', drop: 'high', under: 'mid', cable: 'mid', ride: 'high', anchor: 'high', race: 'high', light: 'mid', blink: 'mid', lockup: 'mid' };

export const CUE = {
  crest: b(3), //      the top of the coaster: the sound holds its breath
  drop: b(3.5), //     we fall, 35 786 km
  down: b(4), //       the word "goes down" overtakes us
  splash: b(7), //     through the surface of the Red Sea, off Jeddah
  under: b(7.5), //    "under the sea" stands on the sea bed
  rings: [b(11), b(12), b(13), b(14)], // plastic, copper, steel, glass
  out: b(14.4), //     we step out of the fibre and see it from the side
  hair: b(15), //      "this is a hair"
  road: b(17), //      "and this is its road"
  back: b(19), //      back into the glass
  gate: b(20), //      through a repeater, into the open Red Sea
  who: b(22), //       "and who cuts it?"
  shark: b(25), //     the shark comes over us
  innocent: b(27), //  "innocent."
  hush: b(29), //      a hole before the hit
  anchor: b(29.5), //  the anchor lands on the road
  this: b(30.25), //   "this is what cuts it"
  net: b(32.5), //     a fishing net drags over it
  hop: b(33.75), //    over Egypt by land
  dive: b(35), //      into the Mediterranean
  light: b(39), //     out of the water: day
  arrived: b(39.5),
  howlong: b(41.7),
  blinkWord: b(43.9), // "blink."
  blink: b(45.5), //   the lids meet
  went: b(46.25), //   "it went"
  came: b(47.25), //   "and came back"
  reel: b(49), //      the cable leaves the map
  mark: b(51.25), //   ...and has drawn the mark
  word: b(51.5),
};
/** The voice (Layan, chosen by the owner on 2026-12-23), cut between sentences: [film time, take, from, to, level in dB]. The race has none: the signs on the road count. */
export const VO = [
  [0.00, 'layan-a', 0.00, 1.82, -1.1], // you think your message goes up to space?
  [1.94, 'layan-e', 1.92, 3.15, -1.1], // it goes down to the Red Sea.
  [3.75, 'layan-f', 4.75, 5.34, -1.6], // from Jeddah.
  [4.59, 'layan-d', 5.50, 7.35, -1.0], // in a cable the size of a garden hose.
  [7.11, 'layan-f', 7.98, 8.96, 1.2], // it walks in glass.
  [8.07, 'layan-f', 9.52, 10.62, 2.4], // thinner than your hair.
  [10.39, 'layan-f', 11.31, 12.87, -1.3], // they say the shark cuts it.
  [12.95, 'layan-f', 13.32, 13.94, 0.4], // wronged.
  [14.29, 'layan-f', 14.41, 15.49, -0.4], // a ship's anchor.
  [15.39, 'layan-f', 15.75, 16.71, 1.2], // or a fishing net.
  [18.65, 'layan-f', 19.61, 20.77, -2.0], // and it reached France.
  [20.70, 'layan-f', 21.44, 22.00, -3.0], // blink.
  [22.31, 'layan-f', 22.38, 23.58, -2.2], // before you open your eye.
];
export const COVERS = [b(1)];
export const LOOP = false;
