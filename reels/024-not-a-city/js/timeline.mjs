// ONE clock for picture and sound. 120 BPM at 30 fps: a beat is exactly 15 frames, a bar 60. The film is a loop.
export const W = 1080; // @param width
export const H = 1920; // @param height
export const WIDTH = W; export const HEIGHT = H;
export const FPS = 30; // @param fps
export const BPM = 120; // @param bpm
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
/** Beats to seconds. */
export const b = (n) => n * BEAT;
export const BEATS = 44; // 11 bars
export const DURATION = b(BEATS); // 22 s
export const LOOP = true;

export const CUE = {
  mo: b(44) - 1 / 30, //       «مو» lands exactly on the seam: last frame «هذي مدينة.», first frame «هذي مو مدينة.»
  back1: b(3.5), //   the camera leaves: the second line comes in from outside the frame
  every: b(5), //     «كل بناية ترانزستور.» has settled
  fuse: [0, b(8), b(10), b(12), b(13.5)], // 64 buildings clap together into one, four times (index = the level that is born)
  hole: b(15), //     the music stops, the edge of the city appears
  stomp: b(16), //    the whole city is pressed flat: it was a chip
  bn: b(16.5), //     «١٩ مليار» rises out of the chip
  nail: b(19), //     «وكلها بحجم ظفرك.»
  parts: b(22.25), // the inside of the phone drops into place
  lid: [b(22.75), b(24)], // the screen swings over and shuts
  on: b(24), //       light: the mark
  screen: b(24.75), // «ومثلها بجوالك الحين.»
  tray: b(30), rug: b(32), roof: b(34), // the same drop, three sizes up
  city: b(35.25), //  the neighbours grow
  end: b(38), //      «هذي مدينة.»
  gap: b(43.25), //   the word makes room
};
export const S = {
  city: [0, b(8)], fuse: [b(8), b(15)], hole: [b(15), b(16)], chip: [b(16), b(21.75)], phone: [b(21.75), b(28.5)], home: [b(28.5), b(35)], real: [b(35), DURATION],
};
export const ENERGY = { city: 'mid', fuse: 'high', hole: 'low', chip: 'mid', phone: 'high', home: 'mid', real: 'high' };

/** The width of the frame, log10 of nanometres: a slow drift that never stops plus one eased step per move. Ends exactly 9 decades up. */
const DRIFT = 0.02; // per beat
const STEPS = [[3.5, 1.4, 0.4], [7.4, 1.5, 0.42], [9.35, 1.5, 0.9], [11.35, 1.5, 0.92], [12.95, 1.3, 0.92], [14.5, 1.4, 0.8], [21.7, 1.9, 0.74], [28.5, 1.7, 0.76], [30.6, 1.6, 0.82], [32.6, 1.6, 0.78]];
const used = STEPS.reduce((s, x) => s + x[2], 0) + DRIFT * BEATS;
STEPS.push([34.6, 2.1, 9 - used]);
const io = (x) => { x = Math.min(1, Math.max(0, x)); return x < 0.42 ? 0.5 * (x / 0.42) ** 2.6 : 1 - 0.5 * ((1 - x) / 0.58) ** 3.2; };
export const V0 = Math.log10(270); // the ruler (800 of 1080 px) then reads exactly 200 nm
export const logV = (t) => { const n = t / BEAT; let v = V0 + DRIFT * n; for (const [c, d, a] of STEPS) v += a * io((n - c) / d); return v; };

/** Fast moves (kept for tools/capture.mjs review): */
export const WHIPS = [[b(3.4), b(5)], [b(7.3), b(8.9)], [b(9.3), b(10.9)], [b(11.3), b(12.9)], [b(12.9), b(14.3)], [b(14.5), b(16.5)], [b(21.6), b(24.4)], [b(28.4), b(30.3)], [b(30.5), b(32.3)], [b(32.5), b(34.3)], [b(34.5), b(38.3)], [b(43), b(44)]];
export const COVERS = [0];
