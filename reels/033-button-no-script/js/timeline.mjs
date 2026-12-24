// ONE timeline for picture and score. 120 BPM at 30 fps: a beat is exactly 15 frames. The film is a loop.
export const W = 1080; // @param width
export const H = 1920; // @param height
export const FPS = 30; // @param fps
export const BPM = 120; // @param bpm
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
/** Beats to seconds. */
export const b = (n) => n * BEAT;
export const BEATS = 23;
export const DURATION = b(BEATS); // 345 frames

// The ball lands: [beat, side (1 right, -1 left, 0 middle), the world the wave leaves behind]
export const HITS = [[3, 1, 1], [6, -1, 2], [9, 1, 3], [11, -1, 4], [13, 1, 5], [17, 0, 8], [21, 0, 0]];
export const CUE = { h1: b(3), h2: b(6), h3: b(9), h4: b(11), h5: b(13), logo: b(17), out: b(19.5), again: b(21) };
export const S = { years: [0, CUE.h5], glass: [CUE.h5, CUE.logo], mark: [CUE.logo, CUE.again], again: [CUE.again, DURATION] };
export const ENERGY = { years: 'high', glass: 'mid', mark: 'mid', again: 'mid' };
export const WHIPS = [];
export const COVERS = [b(14.6)];
export const LOOP = true;
