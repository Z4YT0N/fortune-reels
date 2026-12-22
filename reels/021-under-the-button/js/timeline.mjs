// ONE timeline for picture and sound. 112.5 BPM at 30 fps: a beat is exactly 16 frames, a bar 64.
export const W = 1080; // @param width
export const H = 1920; // @param height
export const FPS = 30; // @param fps
export const BPM = 112.5; // @param bpm
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
/** Beats to seconds. */
export const b = (n) => n * BEAT;

export const DURATION = b(44); // 23.5 s

export const S = {
  tap: [0, b(2)],
  frozen: [b(2), b(5)],
  open: [b(5), b(7)],
  layers: [b(7), b(24)],
  back: [b(24), b(27)],
  speed: [b(27), b(35)],
  lockup: [b(35), DURATION],
};
export const ENERGY = { tap: 'mid', frozen: 'low', open: 'high', layers: 'mid', back: 'high', speed: 'high', lockup: 'high' };

export const CUE = {
  what: -0.42, //     the question can be read on the first frame
  swoop: b(1.1), //   the dot leaves the lens
  press: b(2), //     ...and hits the button: time stops, the light goes out
  stop: b(3), //      "stop the time"
  open: b(5), //      the button opens: four sheets drop out of it
  drop1: b(7), land1: b(8), //   into the keyhole
  shut: b(9), //      the lock closes, every letter turns into a dot
  drop2: b(11.25), land2: b(12), //  onto the fingerprint
  scan: b(12.75), //  the light runs through the ridges
  drop3: b(15.25), land3: b(16), //  onto the first line of code
  keys: [b(16), b(16.5), b(17), b(17.5), b(18), b(18.5)],
  drop4: b(19.25), land4: b(20), // into the empty cell
  save: b(20.5), //   the wave of saved cells
  flush: b(22.5), //  all of them click flat
  rise: b(23.75), //  the answer goes back up
  pass: [b(24.5), b(25), b(25.5), b(26)], // through code, fingerprint, lock, button
  clap: [b(26.25), b(26.5), b(26.75), b(27)], // the sheets close again
  done: b(27), //     the dot lands: light
  speed: b(27.5), //  "and this is its speed"
  reset: b(29), //    the button is ready again
  press2: b(30), //   the same trip, at its real speed: 0.80 s
  back2: b(31.5),
  big: b(32), //      the counter fills the frame
  fold: b(35), //     back to one dot
  draw: b(35.75), //  the dot draws the mark
  word: b(37.25), //  the wordmark
  tag: b(38.25),
  tag2: b(39.4),
  final: b(40.25), // the full stop
};

/** Fast moves: 16 motion-blur samples instead of 8. */
export const WHIPS = [
  [b(1), b(2.6)], [b(4.9), b(6.2)], [b(6.9), b(8.4)], [b(11.1), b(12.4)], [b(15.1), b(16.4)], [b(18.4), b(20.8)], [b(23.2), b(27.8)],
  [b(29), b(31.9)], [b(34.9), b(38)], [b(39.2), b(40.6)],
];
export const COVERS = [b(6.6), b(9.6), b(41.5)];
export const LOOP = false;
