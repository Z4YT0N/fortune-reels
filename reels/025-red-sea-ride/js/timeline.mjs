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
/** The voice: take b, cut at its own pauses and laid on the grid. [film time, from, to] in seconds of audio/vo/b.wav. */
export const VO = [
  [b(0.15), 0.0, 1.66], //    you think your message goes up to space?
  [b(4), 2.32, 4.4], //       it goes down to the Red Sea, from Jeddah.
  [b(10), 4.56, 6.4], //      it enters a cable the size of a garden hose,
  [b(14.5), 6.5, 8.84], //    and walks in glass, thinner than your hair.
  [b(23), 8.88, 10.4], //     they say the shark cuts it.
  [b(27), 10.45, 11.16], //   wronged.
  [b(29.95), 11.25, 13.64], // a ship's anchor, or a fishing net.
  [b(35), 13.68, 15.58], //   about four thousand kilometres,
  [b(39.2), 15.58, 16.6], //  and it reached France.
  [b(41.6), 16.69, 17.6], //  and how long did it take?
  [b(43.85), 17.86, 18.56], // blink.
  [b(45.95), 18.79, 20.16], // before you open your eye.
];
export const COVERS = [b(1)];
export const LOOP = false;
