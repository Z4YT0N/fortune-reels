// The scene as a pure function of film time: where every car is, how hard it brakes, how high the plane of "now" stands,
// where the camera is, which words exist. No drawing here; the score reads this file too.
import { tau, b, CUE } from './timeline.mjs';
import { clamp, lerp } from './engine.js';
export const HS = 0.8; // metres of height per second of traffic: time is woven upward
export const NC = 22; export const GREEN = 21;
const S5 = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const ramp = (t, a, z) => S5((t - a) / (z - a));

export function makeWorld(road, sim) {
  const L = road.L, NA = road.car.length, mod = (a) => ((a % L) + L) % L;
  /** A place on the closed road: metres along it -> [x, z]. */
  const onA = (s) => { const u = (mod(s) / L) * NA; const i = Math.floor(u) % NA, j = (i + 1) % NA, f = u - Math.floor(u); const p = road.car[i], q = road.car[j]; return [lerp(p[0], q[0], f), lerp(p[1], q[1], f)]; };
  // the ramp: from the stem, over a plank, onto the closed road where the simulation lets the car in
  const J = mod(sim.x[Math.round(sim.join.t / sim.step)]?.[GREEN] ?? 111); const jx = 111; const B = road.B; const i0 = 150, i1 = 214;
  const slip = []; for (let i = i0; i <= i1; i++) slip.push(B[i]); { const p = B[i1], q = onA(jx); const tb = [B[i1 + 2][0] - B[i1 - 2][0], B[i1 + 2][1] - B[i1 - 2][1]]; const nb = Math.hypot(...tb); const qa = onA(jx - 0.5), qb = onA(jx + 0.5); const ta = [qb[0] - qa[0], qb[1] - qa[1]]; const na = Math.hypot(...ta); const m = Math.hypot(q[0] - p[0], q[1] - p[1]) * 1.05;
    for (let k = 1; k <= 90; k++) { const u = k / 90, u2 = u * u, u3 = u2 * u; const h = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, 3 * u2 - 2 * u3, u3 - u2]; slip.push([0, 1].map((a) => h[0] * p[a] + h[1] * (tb[a] / nb) * m + h[2] * q[a] + h[3] * (ta[a] / na) * m)); } }
  const sl = [0]; for (let i = 1; i < slip.length; i++) sl.push(sl[i - 1] + Math.hypot(slip[i][0] - slip[i - 1][0], slip[i][1] - slip[i - 1][1])); const SL = sl[sl.length - 1];
  /** A place on the ramp, metres before (negative) the point where it meets the road; past it, the road itself. */
  const onSlip = (d) => { if (d >= 0) return onA(jx + d); const u = Math.max(0, SL + d); let lo = 0, hi = sl.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (sl[m] <= u) lo = m; else hi = m; } const f = (u - sl[lo]) / (sl[hi] - sl[lo] || 1); const p = slip[lo], q = slip[hi]; if (SL + d < 0) { const dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy); return [p[0] + (dx / n) * (SL + d), p[1] + (dy / n) * (SL + d)]; } return [lerp(p[0], q[0], f), lerp(p[1], q[1], f)]; };
  const tj = sim.join.t, vj = sim.join.v, PARK = -(SL - 1); const go0 = 2 * -PARK / vj; // even acceleration from standstill to the speed of the gap
  const greenAt = (sec) => { const u = sec - (tj - go0); if (u <= 0) return PARK; return PARK + (0.5 * vj * u * u) / go0; };
  // per car and step: position (unwrapped), speed, braking light, "slow and uneven" (the jam), "even" (cured)
  const T = sim.x.length, st = sim.step; const X = [], VV = [], HEAT = [], CALM = [], LAMP = [];
  for (let c = 0; c < NC; c++) {
    const x = new Float64Array(T), v = new Float32Array(T), heat = new Float32Array(T), calm = new Float32Array(T), lamp = new Float32Array(T);
    for (let k = 0; k < T; k++) { const raw = sim.x[k][c]; if (raw === null) { x[k] = jx + greenAt(k * st); v[k] = Math.max(0, (k * st - (tj - go0)) * vj / go0); } else { x[k] = raw; v[k] = sim.v[k][c]; } }
    if (c === GREEN) { const kj = Math.ceil(tj / st); const off = Math.round((x[kj] - jx) / L) * L; for (let k = kj; k < T; k++) x[k] -= off; }
    const W = 70; for (let k = 0; k < T; k++) { let lo = 99, hi = 0; for (let q = Math.max(0, k - W); q <= Math.min(T - 1, k + W); q += 2) { lo = Math.min(lo, v[q]); hi = Math.max(hi, v[q]); } const rough = clamp((hi - lo - 0.5) / 2.2); heat[k] = clamp((8 - v[k]) / 5.2) * rough; calm[k] = c === GREEN ? 1 : clamp((k * st - tj - 4) / 6) * (1 - clamp((hi - lo - 0.7) / 1.6)); }
    for (let k = 0; k < T; k++) { const a = (v[Math.min(T - 1, k + 1)] - v[Math.max(0, k - 1)]) / (2 * st); const hot = Math.max(clamp((-a - 0.35) / 0.9), clamp((4.6 - v[k]) / 1.6)); lamp[k] = hot; }
    const sm = lamp.slice(); for (let k = 0; k < T; k++) { let s = 0, n = 0; for (let q = -2; q <= 2; q++) if (lamp[k + q] !== undefined) { s += lamp[k + q]; n++; } sm[k] = s / n; }
    if (c === GREEN) for (let k = 0; k < T; k++) { if (k * st < tj) { heat[k] = 0; sm[k] = 0; } }
    X.push(x); VV.push(v); HEAT.push(heat); CALM.push(calm); LAMP.push(sm);
  }
  const at = (A, c, sec) => { const u = clamp(sec / st, 0, T - 1.001); const k = Math.floor(u); return lerp(A[c][k], A[c][k + 1], u - k); };
  const place = (c, x) => (c === GREEN ? onSlip(x - jx) : onA(x));
  /** One car: position on the plane, heading, speed, brake light. */
  const car = (c, sec) => { const x = at(X, c, sec); const f = place(c, x + 1.42), r = place(c, x - 1.44); const dx = f[0] - r[0], dz = f[1] - r[1], n = Math.hypot(dx, dz); const v = at(VV, c, sec); const acc = (at(VV, c, sec + 0.15) - at(VV, c, sec - 0.15)) / 0.3; return { s: x, x: (f[0] + r[0]) / 2, z: (f[1] + r[1]) / 2, c: dx / n, d: dz / n, v, acc, lamp: at(LAMP, c, sec), heat: at(HEAT, c, sec), calm: at(CALM, c, sec) }; };
  /** Moments (traffic seconds) when a car passes a place on the closed road. */
  const passes = (s, a, z) => { const out = []; for (let c = 0; c < NC; c++) for (let k = Math.max(0, Math.floor(a / st)); k < Math.min(T - 1, Math.ceil(z / st)); k++) { if (c === GREEN && k * st < tj) continue; const p = (X[c][k] - s) / L, q = (X[c][k + 1] - s) / L; if (Math.floor(q) > Math.floor(p)) { const f = (Math.ceil(p + 1e-9) - p) / (q - p); out.push({ sec: (k + f) * st, c, v: VV[c][k], heat: HEAT[c][k] }); } } return out.sort((m, n) => m.sec - n.sec); };
  /** The jam: the slowest place on the closed road. */
  const jam = (sec) => { let m = 0; for (let c = 1; c < 21; c++) if (at(VV, c, sec) < at(VV, m, sec)) m = c; return mod(at(X, m, sec)); };
  return { L, mod, onA, onSlip, slip, SL, jx, X, VV, HEAT, CALM, LAMP, T, st, at, car, passes, jam, tj, PARK };
}
