// The world as a pure function of time: where every domino stands, how far it has fallen, where the camera is.
// x: the way the chain runs. y: up. z: across. u is film time in beats; after CUE.rewind it runs backwards.
import { CUE } from './timeline.mjs';

export const clamp = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x));
export const lerp = (a, z, p) => a + (z - a) * p;
export const P = (t, a, z) => clamp((t - a) / (z - a));
export const smooth = (p) => p * p * (3 - 2 * p);
export const smoother = (p) => p * p * p * (p * (6 * p - 15) + 10);
export const outCubic = (p) => 1 - (1 - p) ** 3;
export const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

// ---- the pieces ------------------------------------------------------------------------------------------------------
export const DOM = { d: 0.13, h: 1, w: 0.5, pitch: 0.5, across: 0.54 };
export const FIELD = { first: 44, cols: 100, max: 196, gap: 14.4, narrow: 54 };
export let ROWS = 440; // set by layout()
export const E = []; // every link of the chain in order: slash, rows, growing ones, the giant
export const A = []; // the beat at which each link is struck
const THC = []; // angle at which a link touches the next one
export let G0 = 0; // index of the first growing one
export const SPEED = 33; // rows a beat at full speed

export function layout(rows) {
  ROWS = rows; E.length = A.length = THC.length = 0;
  E.push({ ...DOM, x: 0 });
  for (let r = 1; r <= rows; r++) E.push({ ...DOM, x: r * DOM.pitch });
  G0 = E.length; let x = rows * DOM.pitch; let h = 1; const n = 7;
  for (let k = 0; k < n; k++) { const nh = h * 1.34; x += h * 0.56 + 0.02; h = nh; E.push({ h, d: 0.13 * h, w: 0.56 * h, x }); }
  x += h * 0.62; E.push({ h: 15, d: 1.5, w: 9.6, x: x + 0.4, giant: true });
  // when is each one struck
  A.push(0, 3, 4, 4.7, 5.2, 5.6, 5.9); let dt = 0.3;
  while (A.length <= rows) { dt = Math.max(1 / SPEED, dt * 0.85); A.push(A[A.length - 1] + dt); }
  const end = A[rows]; // the last field row; the growing ones land on a rhythm that gets slower
  const beats = [0, 0.25, 0.5, 0.75, 1.125, 1.5, 2]; const k0 = CUE.grow; for (const q of beats) A.push(k0 + q);
  A.push(CUE.giant);
  if (end > CUE.grow - 0.05) console.warn(`[world] the field ends at beat ${end.toFixed(2)}, after the growing chain starts (${CUE.grow})`);
  for (let i = 0; i < E.length - 1; i++) THC.push(Math.asin(clamp((E[i + 1].x - E[i].x - E[i + 1].d) / E[i].h, 0, 0.98)));
  return { end };
}

const TH0 = 0.2; // the slash leans from the first frame
const push = (q) => 0.45 * q + 0.55 * q ** 2.6;
export const giantAngle = (u) => {
  if (u <= CUE.giant) return 0;
  const k = u - CUE.giant; const hold = 0.022 * (1 - Math.exp(-k * 9) * Math.cos(k * 15)); // struck, rocks, stands
  if (u < CUE.tip) return hold;
  const p = P(u, CUE.tip, CUE.slam); const fall = 0.022 + (Math.PI / 2 - 0.022) * (0.1 * p + 0.9 * p ** 3.4);
  if (u < CUE.slam) return fall;
  const j = u - CUE.slam; return Math.PI / 2 - 0.035 * Math.exp(-j * 5) * Math.abs(Math.sin(j * 9));
};
/** Angle from upright of every link at beat u. Each one leans on the next, so it is solved from the front to the back. */
export function angles(u, out) {
  const n = E.length;
  for (let i = n - 1; i >= 0; i--) {
    const e = E[i];
    if (i === n - 1) { out[i] = giantAngle(u); continue; }
    if (u <= A[i] && i > 0) { out[i] = 0; continue; }
    if (u < A[i + 1]) { const q = (u - A[i]) / (A[i + 1] - A[i]); out[i] = i === 0 ? lerp(TH0, THC[0], q ** 2.1) : THC[i] * push(q); continue; }
    const m = E[i + 1]; const t = out[i + 1];
    out[i] = Math.min(1.52, t + Math.asin(clamp(((m.x - e.x) * Math.cos(t) - m.d) / e.h, -0.95, 0.98)));
  }
  return out;
}
/** Where the front of the wave is at beat u. */
export function front(u) {
  if (u <= A[1]) return 0; const n = A.length; if (u >= A[n - 1]) return E[n - 1].x;
  let lo = 1; let hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m] <= u) lo = m; else hi = m; }
  return lerp(E[lo].x, E[hi].x, (u - A[lo]) / (A[hi] - A[lo]));
}
export const frontSoft = (u) => { let s = 0; for (let i = -5; i <= 5; i++) s += front(u + i * 0.11); return s / 11; };

/** How many stand in row r: 1, 2, 3, ... then a wide field, then back to one. */
export function count(r) {
  let n = r <= 5 ? r : 5 + (r - 5) * 6; n = Math.min(n, FIELD.max, 1 + (ROWS - r) * 4.4);
  n = Math.max(1, Math.floor(n)); if (r > 5 && n > 1 && (n - r) % 2) n -= 1; return Math.max(1, n);
}
/** The wave does not run as a ruler: the right side goes first (the way Arabic is read), with small waves in it. */
export function ahead(r, c) {
  const k = smooth(P(r, 14, 48)) * (1 - smooth(P(r, ROWS - 50, ROWS - 16)));
  return k * (0.12 * c + 1.5 * Math.sin(c * 0.11 + r * 0.05) + 0.8 * Math.sin(c * 0.31 - r * 0.09)) + smooth(P(r, 6, 20)) * (hash(r * 311 + c * 17) - 0.5) * 0.7 - (1 - smooth(P(r, 14, 60))) * smooth(P(r, 8, 20)) * Math.abs(c) * 0.12;
}

// ---- time ------------------------------------------------------------------------------------------------------------
/** Film beat → beat of the story. Forward, then the whole thing backwards, then the first picture stays. */
export function story(q) {
  if (q <= CUE.rewind) return q;
  const p = P(q, CUE.rewind, CUE.home); const a = 0.5; // two thirds of the way at speed, then it brakes
  const far = CUE.rewind; const mid = 7.2; const home = 2.2;
  if (p < a) { const k = p / a; return lerp(far, mid, k * k * (1.9 - 0.9 * k)); }
  const k = (p - a) / (1 - a); return lerp(mid, home, 1 - (1 - k) ** 2.1);
}
export const rewound = (q) => q > CUE.rewind;

// ---- the camera --------------------------------------------------------------------------------------------------------
// beat, target height, turn (0 = from the side, 90 = from ahead), tilt, height of the picture in world units, lens
const K = [
  [0, 1.32, 0, 0, 4.6, 2.5],
  [3, 1.32, 0, 0, 4.5, 2.5],
  [4.2, 1.28, 1, 0.4, 4.5, 3],
  [5.3, 0.9, 24, 10, 7.4, 12],
  [6.3, 0.4, 58, 27, 26, 26],
  [7.3, 0, 84, 45, 80, 32],
  [8.6, 0, 90, 52, 112, 34],
  [17.6, 0, 90, 53, 118, 34],
  [19.6, 0, 90, 62, 262, 34],
  [20.4, 0, 88, 54, 190, 34],
  [21.5, 2.2, 44, 17, 36, 34],
  [22.5, 5, 33, 9, 30, 34],
  [23.5, 6.4, 40, 6, 28.5, 34],
  [25.2, 6.9, 88, 4, 25.5, 34],
  [25.9, 6, 90, 24, 27, 34],
  [26.5, 0.8, 90, 66, 27, 34],
  [29, 0.8, 90, 70, 24.5, 34],
];
const OFF = [[0, 0], [5.3, 1.5], [6.3, 10], [7.3, 10], [8.6, -8], [12, -18], [17.6, -18], [19.6, -92], [20.4, -60], [21.4, -6]]; // target, measured from the front
function mono(xs, ys, x) { // monotone cubic: smooth, and never past a key
  const n = xs.length; if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
  let i = 0; while (x > xs[i + 1]) i++;
  const s = (j) => (ys[j + 1] - ys[j]) / (xs[j + 1] - xs[j]);
  const m = (j) => { if (j === 0 || j === n - 1) return 0; const a = s(j - 1); const z = s(j); if (a * z <= 0) return 0; const h0 = xs[j] - xs[j - 1]; const h1 = xs[j + 1] - xs[j]; return (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / z); };
  const h = xs[i + 1] - xs[i]; const t = (x - xs[i]) / h; const t2 = t * t; const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m(i + 1);
}
const KX = K.map((k) => k[0]); const col = (i) => K.map((k) => k[i]); const C = [0, 1, 2, 3, 4, 5].map(col); const LS = C[4].map(Math.log); const LF = C[5].map(Math.log);
const OX = OFF.map((k) => k[0]); const OY = OFF.map((k) => k[1]);
export const FLATX = 0.66;
export function camera(u) {
  const g = E[E.length - 1];
  const run = frontSoft(u) + mono(OX, OY, u); let tx = lerp(FLATX, run, smoother(P(u, 4.2, 8.2)));
  const gx = g.x - 5.5 + 4.6 * smoother(P(u, 23.3, 25)) + 8.7 * smoother(P(u, 25.5, 26.5)); tx = lerp(tx, gx, smoother(P(u, 20.1, 22)));
  let ty = mono(KX, C[1], u); let sh = 0;
  for (const [a, k, f] of [[CUE.giant, 0.1, 21], [CUE.slam, 0.42, 17]]) if (u > a) sh += k * Math.exp(-(u - a) * 5) * Math.sin((u - a) * f);
  ty += sh;
  const tz = -1 * smoother(P(u, 20.7, 22.2)) * (1 - smoother(P(u, 23.6, 25.2)));
  return { t: [tx, ty, tz], turn: (mono(KX, C[2], u) * Math.PI) / 180, tilt: (mono(KX, C[3], u) * Math.PI) / 180, span: Math.exp(mono(KX, LS, u)), fov: (Math.exp(mono(KX, LF, u)) * Math.PI) / 180, flat: 1 - smoother(P(u, 3.6, 5)), roll: 0 };
}
