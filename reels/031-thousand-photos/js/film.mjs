// The whole film as a function of time. The phone is the plane "now": it sits at local z = 0 and everything else is
// measured from it. Behind it (z < 0) lies the time that has passed. U units of length are one second, everywhere.
import { b, BEAT, FPS, CUE, DURATION } from './timeline.mjs';
import { ROW, ar } from './copy.mjs';

export const U = 1.8; //            length of one second
export const EXPO = 1 / 50; //      what one photo holds, in seconds (see SOURCES.md)
export const SLAB = U * EXPO; //    thickness of one card, to scale
export const COUNT = 1000;
export const G = U * b(2); //       distance between two clicks (2 beats)
export const YC = 2.62; //          height of the figure's centre
export const CARD = [1.15, 1.533]; // half size, 3:4 like a phone photo
export const PHONE = [1.27, 2.5, 0.09]; // half size
const DEG = Math.PI / 180;
const CUT = -0.1; //                the plane of now lies inside the phone, behind its glass

export const clamp = (v, a = 0, z = 1) => Math.min(z, Math.max(a, v));
export const lerp = (a, z, q) => a + (z - a) * q;
export const P = (t, a, z) => clamp((t - a) / (z - a));
export const sm = (x) => x * x * x * (x * (6 * x - 15) + 10);
export const out3 = (x) => 1 - (1 - x) ** 3;
/** Step response of a spring that starts at t0: 0 → 1. f in Hz, z damping. */
export const spring = (t, t0, f = 2.6, z = 0.62) => { const x = t - t0; if (x <= 0) return 0; const w = 2 * Math.PI * f; const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * x) * (Math.cos(d * x) + ((z * w) / d) * Math.sin(d * x)); };
/** A knock that dies out. */
export const knock = (t, t0, f = 5, z = 0.25) => { const x = t - t0; if (x <= 0) return 0; const w = 2 * Math.PI * f; return Math.exp(-z * w * x) * Math.sin(w * x); };

// ---- where the phone is in the person's life -----------------------------------------------------------------------------
const OLD = 2 * G; // the photos taken before the film starts, one every four beats
const TOP = U * (CUE.keep - CUE.drop) + 0.5; // where the phone stops before it turns back
const BOTTOM = -OLD * (COUNT - 4) - 0.8;
const sweepU = (t) => P(t, CUE.sweep, CUE.full);
const travel = (u) => sm(u) * 0.985 + u * u * u * 0.015;
export const lifeZ = (t) => {
  if (t < CUE.click) return U * (t - CUE.click);
  if (t < CUE.drop) return 0;
  if (t < CUE.keep) return U * (t - CUE.drop);
  const stop = U * (CUE.keep - CUE.drop) + 0.5 * out3(P(t, CUE.keep, CUE.keep + 0.8));
  return lerp(stop, BOTTOM, travel(sweepU(t)));
};
/** How many cards the phone has kept when it runs back. */
export const kept = (t) => { if (t < CUE.sweep) return 0; const z = lifeZ(t); let n = 0; for (let k = 0; k < 4; k++) if (k * G > z) n++; return z < 0 ? Math.min(COUNT, 4 + Math.floor(-z / OLD)) : n; };
/** The moments of the first and the last cards, for the score. */
export const cardTimes = () => { const o = []; let n = 0; for (let f = CUE.sweep * 480; f <= CUE.full * 480; f++) { const k = kept(f / 480); if (k > n) { o.push([f / 480, n, k]); n = k; } } return o; };
/** Which second of the stack the phone has reached (1:1 with the film from CUE.now to CUE.over). */
export const played = (t) => { if (t < CUE.zip) return 0; if (t < CUE.now) return t * sm(P(t, CUE.zip, CUE.now)); return Math.min(t, 20); };
const LIVEV = 32;
const runOn = (t) => { const x = t - CUE.live; if (x <= 0) return 0; const T = CUE.mark - CUE.live; const q = clamp(x / T); return LIVEV * T * 0.5 * sm(q) + U * x * 0.6; };

// ---- camera ------------------------------------------------------------------------------------------------------------------
// t, yaw, pitch, distance, u (0: looks at the phone, 1: at the front end of the stack), y, shift x, shift y, z offset
const CAM = [
  [0, 37, 7, 8.7, 0, 3.35, -0.19, 0.12, 0],
  [b(3), 33, 6, 8.4, 0, 3.35, -0.17, 0.12, 0],
  [b(7), 29, 5, 8.6, 0, 3.35, -0.16, 0.12, 0],
  [b(8.2), 32, 5, 7.2, 0, 2.7, 0.02, 0.10, 0],
  [b(10.6), 88, 3, 6.3, 0, 2.62, 0.35, 0.10, 0],
  [b(14.2), 94, 3, 6.1, 0, 2.62, 0.36, 0.10, 0],
  [b(16.6), 56, 8, 8.6, 0, 3.2, -0.06, 0.12, -0.3],
  [b(19.5), 49, 9, 8.5, 0, 3.2, -0.12, 0.12, -0.4],
  [b(22.5), 42, 9, 8.6, 0, 3.3, -0.12, 0.12, -0.2],
  [b(24.5), 40, 8, 8.8, 0.4, 3.3, -0.12, 0.12, 0],
  [b(26.5), 39, 10, 8.6, 1, 3.2, -0.30, 0.10, 0],
  [b(29), 35, 12, 9.2, 1, 3.2, -0.34, 0.10, 0],
  [b(31.5), 31, 12, 9.4, 1, 3.2, -0.34, 0.10, 0],
  [b(33), 30, 11, 8.8, 1, 3.2, -0.32, 0.10, 0],
  [b(37), 28, 11, 9.2, 1, 3.3, -0.32, 0.10, 0],
  [b(42), 25, 9, 9.0, 1, 3.3, -0.24, 0.12, 0],
  [b(44), 22, 7, 8.8, 1, 3.35, -0.12, 0.12, 0],
  [b(49), 17, 5, 8.4, 0, 3.35, -0.04, 0.12, 0],
  [b(51), 62, 8, 9.6, 0, 2.9, -0.26, 0.02, 0],
  [b(53.4), 15, 4, 7.6, 0, 3.3, -0.03, 0.08, 0],
  [DURATION, 9, 3, 6.7, 0, 3.3, -0.01, 0.06, 0],
];
function camKey(t) { // monotone cubic through the keys: no overshoot, no stop
  const n = CAM.length; let i = 0; while (i < n - 2 && t > CAM[i + 1][0]) i++; const h = CAM[i + 1][0] - CAM[i][0]; const f = clamp((t - CAM[i][0]) / h); const r = [];
  for (let k = 1; k < CAM[0].length; k++) {
    const sl = (j) => (j < 0 || j >= n - 1 ? 0 : (CAM[j + 1][k] - CAM[j][k]) / (CAM[j + 1][0] - CAM[j][0])); const tan = (j) => { const [a, z] = [sl(j - 1), sl(j)]; if (j === 0) return z; if (j === n - 1) return a * 0.5; if (a * z <= 0) return 0; const ha = CAM[j][0] - CAM[j - 1][0]; const hz = CAM[j + 1][0] - CAM[j][0]; const w1 = 2 * hz + ha; const w2 = hz + 2 * ha; return (w1 + w2) / (w1 / a + w2 / z); };
    const f2 = f * f; const f3 = f2 * f; r.push((2 * f3 - 3 * f2 + 1) * CAM[i][k] + (f3 - 2 * f2 + f) * h * tan(i) + (-2 * f3 + 3 * f2) * CAM[i + 1][k] + (f3 - f2) * h * tan(i + 1));
  }
  return r;
}
const FOC = 2.4;

export function state(t) {
  const lz = lifeZ(t); const s = { t };
  // ---- the phone
  const lift = t < CUE.drop ? 7.5 * sm(P(t, CUE.lift, CUE.lift + 0.5)) : 0; const fall = t >= CUE.drop - 0.3 && t < CUE.drop ? 1 - P(t, CUE.drop - 0.3, CUE.drop) ** 2 : 1;
  let py = lift * (t >= CUE.drop - 0.3 ? fall : 1); if (t >= CUE.drop && t < CUE.keep) py = 0.16 * Math.abs(knock(t, CUE.drop, 2.6, 0.3));
  const shots = [CUE.click, ...CUE.shots]; let press = 0; let blink = 0; for (const c of shots) { press = Math.max(press, P(t, c - 0.07, c) * (1 - P(t, c + 0.03, c + 0.2))); blink = Math.max(blink, t >= c - 0.005 && t < c + 0.075 ? 1 : 0); }
  s.phone = { y: PHONE[1] + 0.05 + py, press, blink };
  // ---- the body: it exists where the phone has been
  const over = t >= CUE.full - 0.02; const run = runOn(t); const n = kept(t); const pl = played(t);
  s.phase = 2 + lz / (U * BEAT); s.body = over ? [0, 0] : [Math.max(-400, Math.min(0, BOTTOM + 0.3 - lz)), 0]; // life begins just before the first photo
  if (t >= CUE.over) { s.phase = 4 + run / (U * BEAT); s.body = run > 0.2 ? [-run, 0] : [0, 0]; }
  s.body = s.body.map((z, i) => (i ? CUT - SLAB / 2 : z));
  // ---- loose cards and the stack
  s.cards = []; for (let k = 0; k < 4; k++) { const z = k * G - lz + CUT; const born = k === 0 ? CUE.click : CUE.shots[k - 1]; if (t >= born && z <= CUT + 0.001) s.cards.push(z); }
  s.lattice = over ? null : { z: -OLD * Math.max(1, Math.ceil(-lz / OLD + 1e-6)) - lz + CUT, g: OLD };
  const len = n * SLAB; const rem = len - pl * U; const end = run > 0 ? -run : 0;
  s.stack = n ? (t >= CUE.over ? [end - len + CUT, end + CUT] : [-pl * U + CUT, rem + CUT]) : null;
  const jolt = t < CUE.full ? 0 : 0.10 * knock(t, CUE.full, 3.2, 0.3) - 0.16 * knock(t, CUE.sum, 3.4, 0.22);
  s.front = t >= CUE.over ? 0 : n ? rem : 0; s.squash = 1 + 0.12 * jolt * 3; s.unplayed = t < CUE.zip - 0.35 ? 0 : t < CUE.over ? sm(P(t, CUE.zip - 0.35, CUE.zip + 0.1)) : 0;
  s.frontPhase = 0; // the first card kept: the last photo taken
  s.ruler = { o: over || t > CUE.sweep ? (t >= CUE.over ? end - len : -pl * U) : -lz, k: t < CUE.sweep ? 1 : P(t, CUE.full - 0.4, CUE.full + 0.4), n: over ? P(t, CUE.sum - 0.6, CUE.sum) * (1 - P(t, CUE.over + 0.2, CUE.over + 0.8)) : 0 };
  // ---- light: night, and once, day
  const day = P(t, CUE.live, CUE.live + 0.8); s.day = { r: day > 0 ? 300 * day * day + 3 * day : -1, k: sm(P(t, CUE.live + 0.02, CUE.live + 0.42)) };
  // ---- the screen
  s.mark = sm(P(t, CUE.mark, CUE.mark + 0.42)); s.fig = t < CUE.full ? 1 : t < CUE.over ? 1 : t < CUE.live ? 0 : 1; if (t >= CUE.lift + 0.1 && t < CUE.drop - 0.25) s.fig = 1;
  s.ui = { time: t, press, word: sm(P(t, CUE.word, CUE.word + 0.5)), cam: 1 - sm(P(t, CUE.mark - 0.1, CUE.mark + 0.35)), empty: t >= CUE.over && t < CUE.live ? 1 : 0 };
  // ---- camera
  let [yaw, pitch, dist, u, ty, sx, sy, oz] = camKey(t); const hit = 0.03 * knock(t, CUE.click, 7, 0.2) + 0.06 * knock(t, CUE.drop, 6, 0.2) + 0.07 * knock(t, CUE.sum, 6, 0.2) + 0.05 * knock(t, CUE.over, 5, 0.25);
  const tz = u * s.front + oz; ty += hit; const a = yaw * DEG; const e = pitch * DEG; const fwd = [-Math.sin(a) * Math.cos(e), -Math.sin(e), -Math.cos(a) * Math.cos(e)]; const right = [Math.cos(a), 0, -Math.sin(a)];
  const up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
  s.cam = { pos: [0 - fwd[0] * dist, ty - fwd[1] * dist, tz - fwd[2] * dist], fwd, right, up, foc: FOC, sx, sy, focus: dist, lens: 0.035, yaw };
  // ---- words. c: clip plane (nx, ny, nz, d): the word exists only where n·p > d
  const W = []; const word = (row, x, y, z, scale, ya, clip, o = {}) => { W.push({ row, x, y, z, s: scale, yaw: ya * DEG, clip, ink: 0, ...o }); };
  const top = s.phone.y + PHONE[1]; const rise = (t0, t1, h) => -h * (1 - spring(t, t0, 2.3, 0.68)) - h * sm(P(t, t1, t1 + 0.3)); const live = (a0, z0) => t >= a0 && t < z0 + 0.32;
  if (t < CUE.drop - 0.4 && t < CUE.lift + 0.6) { const kick = 0.05 * knock(t, CUE.click, 6, 0.2); word(ROW.hook1, 0, top + 1.62 + kick * 1.5, 0, 0.92, 8, [0, 1, 0, -9]); word(ROW.hook2, 0, top + 0.6 + kick, 0, 0.88, 8, [0, 1, 0, -9]); }
  if (t > CUE.slit - 0.05 && t < CUE.drop - 0.02) { // the words come out of the slice, sideways, and go back into it before the phone lands
    const back = sm(P(t, CUE.drop - 0.36, CUE.drop - 0.05)); const q = spring(t, CUE.slit, 1.7, 0.75) * (1 - back); const q2 = spring(t, CUE.slit - 0.3, 1.7, 0.75) * (1 - back);
    word(ROW.frac, 0, YC - 0.25, lerp(-1.9, 1.62, q), 0.86, 90, [0, 0, 1, CUT + 0.01]); word(ROW.approx, 0, YC + 1.12, lerp(-1.6, 0.98, q2), 0.62, 90, [0, 0, 1, CUT + 0.01]);
  }
  CUE.shots.forEach((c, i) => { const z1 = i < 2 ? CUE.shots[i + 1] - 0.2 : CUE.keep - 0.1; if (live(c, z1)) { const z = (i + 1) * G - lz; word(ROW.coffee + i, 0, top + 0.72 + rise(c, z1, 1.5), z * 0.6, i === 2 ? 0.95 : 1.05, 46, [0, 1, 0, top]); } });
  if (live(CUE.drop + 0.35, CUE.keep - 0.2)) word(ROW.note, 0.12, 0.34 + 0.7 * (spring(t, CUE.drop + 0.35, 2.3, 0.7) - 1 - sm(P(t, CUE.keep - 0.2, CUE.keep + 0.1))), 1.1, 0.40, 46, [0, 1, 0, 0.015]);
  if (live(CUE.keep + 0.12, b(25))) word(ROW.keep, 0, top + 0.62 + rise(CUE.keep + 0.12, b(25), 1.3), 0, 0.79, 36, [0, 1, 0, top]);
  const yT = YC + CARD[1]; const yS = Math.max(yT, top - 0.0);
  if (live(b(26.6), b(31.9))) word(ROW.count, 0, yS + 0.92 + rise(b(26.6), b(31.9), 2), s.front, 1.6, 30, [0, 1, 0, yS], { text: ar(kept(Math.floor(t * FPS + 1e-6) / FPS)) });
  if (live(b(31.9), b(35.2))) word(ROW.about, 0, yT + 2.06 + rise(b(31.9), b(35.2), 3), s.front - 0.3, 0.62, 28, [0, 1, 0, yT]);
  if (t >= CUE.sum - 0.16 && t < b(35.2) + 0.35) { const d = P(t, CUE.sum - 0.16, CUE.sum); const h = t < CUE.sum ? 7 * (1 - d * d) : 0.1 * Math.abs(knock(t, CUE.sum, 3, 0.35)); word(ROW.twenty, 0, yT + 0.84 + h - 1.9 * sm(P(t, b(35.2), b(35.2) + 0.32)), s.front - 0.3, 1.24, 28, [0, 1, 0, yT]); }
  if (live(CUE.now - 0.25, b(42.9))) { const k = 0.077 * (dist + s.front * Math.cos(a)); word(ROW.here, 0, top + 0.66 * k + rise(CUE.now - 0.25, b(42.9), 1.35 * k), 0, k, 24, [0, 1, 0, top]); } // the same size on screen while the phone comes closer
  if (live(CUE.overWord, b(47.6))) word(ROW.over, 0, top + 0.72 + rise(CUE.overWord, b(47.6), 1.5), 0, 0.86, 14, [0, 1, 0, top]);
  if (live(CUE.rest, b(49.55))) word(ROW.rest, 0, top + 0.72 + rise(CUE.rest, b(49.55), 1.5), 0, 1.05, 14, [0, 1, 0, top]);
  if (t >= CUE.lived) { const k = dist * 0.155; word(ROW.lived, 0, top + 0.63 * k + rise(CUE.lived, 99, 1.4 * k), 0, k, lerp(12, yaw, 0.7), [0, 1, 0, top], { ink: s.day.k }); }
  s.fog = lerp(t > CUE.sweep ? 70 : 34, 90, s.day.k);
  s.words = W;
  return s;
}
