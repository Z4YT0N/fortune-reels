// One clock for picture and score. 84 BPM at 30 fps: a beat is 21.43 frames, so every cue is a time, never a frame count.
export const W = 1080;
export const H = 1920;
export const WIDTH = W;
export const HEIGHT = H;
export const FPS = 30;
export const BPM = 84;
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
/** Beats to seconds. */
export const b = (n) => n * BEAT;
export const BEATS = 39;
export const DURATION = Math.round(b(BEATS) * FPS) / FPS; // 27.87 s

export const S = { tilt: [0, b(4.5)], turn: [b(4.5), b(9.5)], belief: [b(9.5), b(15)], board: [b(15), b(22.5)], name: [b(22.5), b(28)], wipe: [b(28), b(34)], lockup: [b(34), DURATION] };
export const ENERGY = { tilt: 'low', turn: 'mid', belief: 'mid', board: 'high', name: 'low', wipe: 'high', lockup: 'mid' };

export const CUE = {
  stem: b(1.5), //     the ball finishes the stem of ٣
  nudge: b(2.5), //    it lands on the edge: the board leans, and shows which way to tilt
  turn: b(4.5), //     it lands harder: a quarter turn
  same: b(5.5), //     "the same digit"
  back: b(7), //       the board swings back to ٢ ٣ ...
  forth: b(8), //      ...and again to 2 3: "they only turned it"
  yours: b(9.5), point: [b(10.5), b(11.5)], not: b(13.5), // "the digits on your phone" (it taps under 2, under 3) "are not English"
  smooth: b(15), smoothEnd: b(15.85), // the ball becomes a roller and levels the dust
  nine: [b(16.5), b(17), b(17.5), b(18.5), b(19), b(19.5), b(20.5), b(21), b(21.5)], // nine taps, nine digits
  india: b(16.5), arabs: b(18.5), board: b(20.5),
  named: b(22.5), dust: b(23.5), //   "and they called them / dust digits"
  wipeYour: b(26.2), phone: b(26.75), // "wipe the dust / off your phone"
  leave: b(27.35), //  the ball leaves through the top: a hole in the sound
  wipe: b(28), wipeEnd: b(29.9), // the roller comes down and uncovers a phone
  under: b(28.7), //   the roller passes over the display: "and you will find them under it"
  call: b(30.75), //   the ball becomes the green call button
  age: b(31.75), //    "a thousand years old"
  dial: [b(31.75), b(32), b(32.25), b(32.5)], // 1 0 0 0
  jump: b(33.75), land: b(34.6), // off the phone, into the dust
  mark: b(34.7), markEnd: b(36.1), word: b(36.35),
};
export const COVERS = [1]; // upright, before the lean, the first line inside the safe area
export const LOOP = false;
