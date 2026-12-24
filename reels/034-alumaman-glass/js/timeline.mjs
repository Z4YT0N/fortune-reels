// ONE timeline for picture, voice and score. 100 BPM at 30 fps: a beat is exactly 18 frames.
export const W = 1080; // @param width
export const H = 1920; // @param height
export const FPS = 30; // @param fps
export const BPM = 100; // @param bpm
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
/** Beats to seconds. */
export const b = (n) => n * BEAT;
export const DURATION = b(62); // 37.2 s, 1116 frames

// The voice (audio/vo/a.wav): [start in the take, end in the take, start in the film]. The take is cut in its silences, never stretched.
export const SAID = { hook: [0, 2.6, 0.15], light: [2.78, 4.88, b(5) - 0.11], heat: [4.9, 6.95, b(8.5) - 0.12], dark: [7.24, 11.6, b(12) - 0.12], paler: [11.95, 15.4, b(19.5) - 0.12], so: [15.6, 18.95, b(25.5) - 0.13], line: [19.24, 21.95, b(31.5) - 0.14], ask: [22.65, 25.2, b(36.5) - 0.13], made: [25.64, 32.3, b(41) - 0.13], who: [32.93, 34.25, b(52.5) - 0.13], write: [34.34, 37.36, b(54.5) - 0.14] };
/** A moment of the take, in film time. */
export const said = (k, t) => SAID[k][2] + t - SAID[k][0];
export const CUE = {
  tint: 0.3, //                              the dark film runs down the glass
  cooler: said('hook', 1.96), //             «أبرد»: the thermal wave
  light: b(5), lightDark: said('light', 3.84), heat: said('heat', 5.17), number: said('heat', 6.0),
  bar: b(11.8), //                           the aluminium bar divides the window
  dark: b(12), dark27: said('dark', 9.25), paler: b(19.5), paler30: said('paler', 12.52), paler22: said('paler', 14.03),
  so: b(25.5), dim: said('so', 16.28), more: said('so', 17.6),
  line: b(31.5), line2: said('line', 20.52),
  ask: b(36.5), ask2: said('ask', 24.16),
  out: b(41), apart: said('made', 27.64), factory: said('made', 28.72), glass: said('made', 30.04), double: said('made', 30.56), snap: said('made', 31.48), home: said('made', 32.0),
  who: b(52.5), write: b(54.5), word: said('write', 34.76), book: said('write', 35.33), card: said('write', 36.42),
};
export const S = { hook: [0, CUE.light], light: [CUE.light, CUE.dark], pair: [CUE.dark, CUE.so], so: [CUE.so, CUE.line], line: [CUE.line, CUE.ask], ask: [CUE.ask, CUE.out], made: [CUE.out, CUE.who], write: [CUE.who, CUE.card], card: [CUE.card, DURATION] };
export const ENERGY = { hook: 'mid', light: 'mid', pair: 'mid', so: 'mid', line: 'mid', ask: 'low', made: 'high', write: 'mid', card: 'mid' };
export const WHIPS = [];
export const COVERS = [1.95];
export const LOOP = false;
