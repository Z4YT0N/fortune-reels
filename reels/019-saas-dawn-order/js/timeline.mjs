// ONE timeline for picture and sound. 112.5 BPM at 30 fps: a beat is exactly 16 frames, a bar 64.
export const W = 1080; // @param width
export const H = 1920; // @param height
export const FPS = 30; // @param fps
export const BPM = 112.5; // @param bpm
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
/** Beats to seconds. */
export const b = (n) => n * BEAT;

export const DURATION = b(45); // 24.0 s

export const S = {
  night: [0, b(8)],
  steps: [b(8), b(24)],
  zero: [b(24), b(28)],
  morning: [b(28), b(36)],
  lockup: [b(36), DURATION],
};
export const ENERGY = { night: 'mid', steps: 'high', zero: 'mid', morning: 'high', lockup: 'high' };

export const CUE = {
  tick: b(1), //      2:59 rolls to 3:00
  dawn: b(1.5), //    the word under the clock
  lit: b(2.25), //    the last zero turns green
  drop: b(2.5), //    ...lets go
  land: b(3.25), //   ...hits the floor
  pill: b(3.75), //   ...opens into the notification
  order: b(4.25), //  "an order came"
  asleep: b(6), //    "and you are asleep"
  card: b(8), //      pill to order card
  accept: b(10), //   status flips
  invoice: b(12), //  card to receipt
  qr: b(14), //       QR assembles
  stock: b(16), //    receipt to shelf
  pick: b(18), //     one box leaves
  map: b(20), //      shelf to map
  arrive: b(22), //   the route reaches the door
  recap: b(23), //    map to the four ticks
  hop: [b(23.5), b(24), b(24.5), b(25)], // the dot lands on each row
  zero: b(25.5), //   ...and becomes the zero of "0 clicks"
  hole: b(27), //     everything holds its breath
  flood: b(28), //    the zero opens: morning
  eight: b(29.5), //  8:00 lands
  morning: b(30), //  "good morning"
  drop2: b(31.5), //  the zero falls again
  pill2: b(32.25), // "the order is ready"
  done: b(32.75), //  "all done"
  fold: b(35.5), //   back to one dot
  logo: b(36), //     the mark
  word: b(36.75), //  the wordmark
  tag: b(37.5),
  tag2: b(38.5),
  print: [b(12.5), b(12.75), b(13), b(13.25), b(13.5)], // the paper steps out line by line
  url: b(39.5),
  phone: b(40),
  final: b(41),
};

/** Fast moves: 16 motion-blur samples instead of 8. */
export const WHIPS = [
  [b(0.8), b(1.4)], [b(2.4), b(4.6)], [b(7.9), b(8.9)], [b(11.9), b(12.9)], [b(13.8), b(14.8)], [b(15.9), b(16.9)], [b(18), b(19.2)],
  [b(19.9), b(22)], [b(22.9), b(26.4)], [b(27.7), b(29.8)], [b(31.4), b(33)], [b(35.4), b(37.3)],
];
export const COVERS = [b(2.2), b(26.8), b(41)];
export const LOOP = false;
