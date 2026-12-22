// One clock for the picture and the score. 118 BPM: one beat is 15.254 frames at 30 fps.
export const W = 1080, H = 1920, WIDTH = W, HEIGHT = H;
export const FPS = 30;
export const BPM = 118;
export const BEAT = 60 / BPM;
export const b = (n) => n * BEAT;
export const BEATS = 54;
export const DURATION = Math.round(b(BEATS) * FPS) / FPS;
export const S = (n) => Math.round(n * BEAT * FPS) / FPS;

// Film time -> traffic time. [beat, second of the simulation, speed (simulation seconds per film second)]
export const RUN = [
  [0, 76, 2.2], [4, 80.6, 2.4], [7, 84, 0], [7.25, 84, 0], [11, 19.45, 0], [11.4, 19.6, 0.8], [12, 20, 1.4], [14, 21.9, 2.4],
  [15, 24.98, 16.67], [19.6, 63.98, 16.67], [21.5, 73.9, 6], // even traffic crosses the sounding line six times a beat, until the jam breaks the count
  [22.5, 76.6, 1.4], [26, 78.6, 1.2], [28.5, 86.36, 9], [30.6, 99, 10], [33.25, 110.5, 1.2], [34, 111.1, 1.2], [34.15, 111.6, 9], [36.5, 120.4, 6], [38, 131, 16],
  [42, 164.77, 11.68], [45.5, 185.55, 11.68], // cured: a car on every sixteenth note
  [48, 197, 3], [49.5, 198.6, 0], [54, 198.6, 0],
];
export function tau(t) {
  const x = t / BEAT; const K = RUN; if (x <= K[0][0]) return K[0][1] + (t - b(K[0][0])) * K[0][2]; const n = K.length - 1; if (x >= K[n][0]) return K[n][1];
  let i = 0; while (x > K[i + 1][0]) i++; const [b0, y0, m0] = K[i]; const [b1, y1, m1] = K[i + 1]; const d = (b1 - b0) * BEAT; const u = (x - b0) / (b1 - b0); const u2 = u * u, u3 = u2 * u;
  return y0 * (2 * u3 - 3 * u2 + 1) + m0 * d * (u3 - 2 * u2 + u) + y1 * (3 * u2 - 2 * u3) + m1 * d * (u3 - u2);
}
/** When the film shows a given moment of the traffic, searched from beat `from` on. */
export function when(sec, from = 11) { let lo = b(from), hi = DURATION; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (tau(m) < sec) lo = m; else hi = m; } return (lo + hi) / 2; }

export const CUE = {
  pass: b(4), nothing: b(5), stop: b(7), rewind: b(7.25), found: b(11), tap: b(12), grow: b(14.5), jam: b(20.5), bet: b(22), power: b(23), ask: b(24.5),
  go: b(26), merge: b(28.5), stuck: b(29.5), open: b(31), hit: b(34), saved: b(36.5), cure: b(38), groove: b(42), rise: b(45.5), fold: b(46), land: b(48), flood: b(48), logo: b(50), line: b(50.5), last: b(51.5),
};
export const COVERS = [b(2)];
export const WHIPS = [];
export const LOOP = false;
