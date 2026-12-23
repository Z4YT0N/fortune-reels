// ONE timeline for the Blender picture (exported to blender/timeline.json) and the score. 104 BPM, 30 fps.
import { pathToFileURL } from 'node:url';
export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const BPM = 104;
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
export const b = (n) => n * BEAT;
export const DURATION = Math.round(b(46.5) * FPS) / FPS; // 26.83 s

export const S = {
  hook: [0, b(8)], hang: [b(8), b(16)], why: [b(16), b(24)], still: [b(24), b(33)], light: [b(33), b(38.5)], logo: [b(38.5), DURATION],
};
export const ENERGY = { hook: 'high', hang: 'mid', why: 'high', still: 'mid', light: 'mid', logo: 'mid' };

// ---- the knocks: beat, strength. The lens hits a wall at each one, left and right in turn. --------------------------------
const run = (p, q, step, v) => { const o = []; for (let x = p; x <= q + 1e-6; x += step) o.push([x, v]); return o; };
export const KNOCKS = [
  ...run(0, 2.75, 0.25, 1), [3, 1], [3.5, 0.45], [4, 0.3],
  ...run(4.25, 6.75, 0.25, 1), [7, 1], [7.5, 0.5],
  ...run(8, 10.25, 0.25, 0.95), [10.55, 0.95], [11, 1], [12, 1], [13, 1], [14, 1], [15, 1], [15.7, 1], [16.2, 1],
  ...run(16.5, 18.75, 0.25, 1), [19, 1], [19.5, 0.5], [20, 0.35],
  ...run(20.25, 22.75, 0.25, 1), [23, 1.1], [23.4, 0.8],
].map(([x, v], i) => ({ b: x, t: b(x), v, side: i % 2 ? -1 : 1 }));

// ---- the voice, NOT in the film since 2026-12-23. The cues below were timed on take `a`: t = when it played, from / to = where in the take. ----------
export const VO = [
  { t: 0.1, from: 0, to: 1.4 }, { t: b(3.1), from: 1.44, to: 2.46 }, //           "shake your phone by your ear" / "hear a knock?" (in the rest of the rattle)
  { t: b(6.5), from: 2.56, to: 3.29 }, //                                         "it is not broken"
  { t: b(8.7), from: 3.3, to: 4.72 }, { t: b(11.1), from: 4.74, to: 6.52 }, //    "this is the camera's lens" / "hanging, not fixed"
  { t: b(16.5), from: 6.54, to: 8.06 }, { t: b(20), from: 8.1, to: 10.26 }, //    "so why did they not fix it?" / "open the camera and shake it again"
  { t: b(24.9), from: 10.38, to: 11.1 }, //                                       "it went quiet"
  { t: b(26.4), from: 11.15, to: 12.52 }, { t: b(28.7), from: 12.53, to: 15.28 }, // "the magnet caught it" / "now the whole phone shakes, and it stands still"
  { t: b(33.7), from: 15.38, to: 18.48 }, //                                      "that is why your hand trembles and your picture comes out steady"
];

export const CUE = {
  word1: 0, //            the question is on screen in frame one
  slice1: b(0), //        the plane is already in the glass
  out1: b(5.3),
  dive: b(5.4), //        the camera goes in
  ok: b(6.4), okOut: b(8.6), //            "it is not broken"
  lens: b(9.1), hang: b(11), lensOut: b(15.7), // "your camera's lens / hangs"
  slice2: b(9.75), slice2z: b(11.6), //     the plane comes back out: the four wires
  note: b(10.5), noteOut: b(16),
  slice3: b(15.8), slice3z: b(17.25), //    and goes in again
  why: b(17), why2: b(17.75), whyOut: b(19.7), //       "why did they not fix it?"
  open: b(20), open2: b(21.4), openOut: b(23.4), // "open the camera / and shake it"
  hole: b(23.45), //      everything holds its breath
  lock: b(24), //         the current comes on: the lens stands still
  quiet: b(24.75), quietOut: b(26.2), magnet: b(26.5), magnetOut: b(28.7), //    "it went quiet"
  all: b(29.2), but: b(31.7), allOut: b(33.1), // "everything shakes / except her"
  rays: b(33.2), focus: b(34.2), //             light falls through her onto one point
  hand: b(34.5), photo: b(36.4), handOut: b(38.8), // "so your hand shakes / and your picture does not"
  rise: b(38.5), riseZ: b(41.5), //       the camera climbs, the cut closes
  blur: b(40.3), sharp: b(42.3), //         the picture comes into focus: our mark
  word: b(42.8), final: b(43.8),
};
export const COVERS = [0];
export const LOOP = false;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fs = await import('node:fs');
  fs.writeFileSync(new URL('../blender/timeline.json', import.meta.url), JSON.stringify({ W, H, FPS, BPM, BEAT, DURATION, KNOCKS, CUE, VO, S }, null, 1));
  console.log(`timeline.json  ${DURATION} s, ${Math.round(DURATION * FPS)} frames, ${KNOCKS.length} knocks`);
}
