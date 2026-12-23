// The film as a pure function of time. The rubber is simulated once, from t = 0 with a fixed step, and then only read.
import { W, H, FPS, DURATION, CUE, b } from './timeline.mjs';
import { ROWS, NEXT, TYPED } from './copy.mjs';

export const PY = 1.35; // row pitch; a key is 1 wide
export const KEYS = ROWS.flatMap((r, k) => [...r].map((ch, i) => ({ ch, x: i - (r.length - 1) / 2, y: (1 - k) * PY })));
export const NK = KEYS.length; const at = (ch) => KEYS.findIndex((k) => k.ch === ch); const KAF = at('ك'); const TAH = at('ط');
export const TOUCH = [4.84, -0.02]; // the same spot every time: inside the drawn ط key, left of its letter

const cl = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x)); const mix = (a, z, p) => a + (z - a) * p;
const ss = (a, z, x) => { const p = cl((x - a) / (z - a)); return p * p * (3 - 2 * p); };
const io = (p) => { p = cl(p); return p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; };
const out = (p) => 1 - (1 - cl(p)) ** 4;
/** A spring from 0 to 1 that starts at 0 s. */
export const spr = (t, w = 14, z = 0.55) => { if (t <= 0) return 0; const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + (z * w / d) * Math.sin(d * t)); };

// ---- the rubber: every key is a cushion with a reach r, a height h and a share of green g -----------------------------------------
const share = (pre) => { const p = NEXT[pre]; const m = Math.max(...Object.values(p)); return KEYS.map((k) => (p[k.ch] || 0) / m); };
const guess = (pre, k = 1) => { const s = share(pre); return { r: s.map((v) => 0.14 + 0.98 * k * Math.sqrt(v)), h: s.map((v) => 0.27 + 0.27 * Math.sqrt(v)), g: s.map((v) => v ** 1.1) }; };
const EVEN = { r: KEYS.map(() => 0.5), h: KEYS.map(() => 0.36), g: KEYS.map(() => 0) };
const ALL = { r: KEYS.map((_, i) => (i === KAF ? 14 : 0)), h: KEYS.map((_, i) => (i === KAF ? 0.8 : 0.1)), g: KEYS.map((_, i) => (i === KAF ? 1 : 0)) };
const PLAN = [[-1, guess('احب'), 200], [CUE.level, EVEN, 170], [CUE.a + 0.06, guess('ا'), 150], [CUE.h + 0.06, guess('اح'), 150], [CUE.bb + 0.06, guess('احب', 0.5), 150],
  [CUE.swell, guess('احب'), 34], [CUE.deflate, EVEN, 60], [CUE.back, guess('احب'), 190], [CUE.eat, ALL, 26]];
const BUMP = [CUE.wrote + 0.2, CUE.show + 0.1]; // ك jumps when it is named
export const PRESS = [[CUE.press1, KAF, TOUCH, 0.62], [CUE.a, at('ا'), [0.05, -0.05], 0.3], [CUE.h, at('ح'), [4.08, PY - 0.08], 0.3], [CUE.bb, at('ب'), [-1.95, -0.06], 0.3], [CUE.press2, KAF, TOUCH, 0.7], [CUE.press3, TAH, TOUCH, 0.75]];
const HZ = 240; const STEPS = Math.ceil((DURATION + 0.2) * HZ); const PRE = HZ; // one second of warm-up
const R = new Float32Array(STEPS * NK); const G = new Float32Array(STEPS * NK); const HH = new Float32Array(STEPS * NK);
{
  const near = KEYS.map((a, i) => KEYS.map((q, j) => [j, Math.hypot(a.x - q.x, (a.y - q.y) / PY)]).filter(([j, d]) => j !== i && d < 1.3));
  const r = Float64Array.from(PLAN[0][1].r); const h = Float64Array.from(PLAN[0][1].h); const g = Float64Array.from(PLAN[0][1].g); const vr = new Float64Array(NK); const vh = new Float64Array(NK); const vg = new Float64Array(NK); const dt = 1 / HZ;
  for (let n = -PRE; n < STEPS; n++) {
    const t = n * dt; let p = PLAN[0]; for (const q of PLAN) if (t >= q[0]) p = q; const [t0, goal, kk] = p;
    for (const [tp, key] of PRESS) if (Math.abs(t - tp) < dt / 2) { for (let i = 0; i < NK; i++) { const d = Math.hypot(KEYS[i].x - KEYS[key].x, (KEYS[i].y - KEYS[key].y) / PY); vh[i] += i === key ? -3.2 : 2.6 * Math.exp(-d * 0.8); vr[i] += i === key ? 1.6 : 0; } }
    for (const tb of BUMP) if (Math.abs(t - tb) < dt / 2) { vh[KAF] += 3.4; vr[KAF] += 1.8; } const nh = h.slice(); const src = t0 < 0 ? [KEYS[KAF].x, 0] : t0 >= CUE.swell ? [KEYS[KAF].x, 0] : null;
    for (let i = 0; i < NK; i++) {
      // the change travels outwards from the key that was touched
      const c = src || (t0 < CUE.a ? [1, 0] : t0 < CUE.h ? [0, 0] : t0 < CUE.bb ? [4, PY] : [-2, 0]); const lag = Math.hypot(KEYS[i].x - c[0], (KEYS[i].y - c[1]) / PY) * (p[2] < 40 ? 0 : 0.022); const on = t - t0 >= lag; if (!on) { h[i] += vh[i] * dt; vh[i] *= 1 - 9 * dt; r[i] += vr[i] * dt; vr[i] *= 1 - 9 * dt; continue; }
      let lap = 0; for (const [j] of near[i]) lap += nh[j] - nh[i];
      const z = kk < 80 ? 0.62 : 0.42; const cd = 2 * z * Math.sqrt(kk);
      vr[i] += (kk * (goal.r[i] - r[i]) - cd * vr[i]) * dt; r[i] += vr[i] * dt;
      vh[i] += (kk * 1.3 * (goal.h[i] - h[i]) - cd * vh[i] + 26 * lap) * dt; h[i] += vh[i] * dt;
      vg[i] += (kk * (goal.g[i] - g[i]) - 2 * 0.9 * Math.sqrt(kk) * vg[i]) * dt; g[i] += vg[i] * dt;
    }
    if (n >= 0) for (let i = 0; i < NK; i++) { R[n * NK + i] = r[i]; HH[n * NK + i] = Math.max(0.02, h[i]); G[n * NK + i] = cl(g[i]); }
  }
}
const read = (A, t, o, k) => { const x = cl(t * HZ, 0, STEPS - 1.001); const n = Math.floor(x); const f = x - n; for (let i = 0; i < NK; i++) o[i * 4 + k] = mix(A[n * NK + i], A[(n + 1) * NK + i], f); };

// ---- the thumb: a path of touches with arcs between them ---------------------------------------------------------------------------
const TH = [ // [time, x, y, lift, turn]
  [-0.7, 5.6, -1.0, 1.9, 0.42], [CUE.press1 - 0.03, ...TOUCH, 0, 0.36], [CUE.lift1 - 0.1, ...TOUCH, 0, 0.36], [CUE.lift1 + 0.42, 7.6, -1.5, 2.1, 0.5], [CUE.erase[0], 7.6, -1.5, 2.0, 0.5],
  [CUE.a - 0.3, 0.5, -0.6, 1.3, 0.34], [CUE.a - 0.02, 0.05, -0.05, 0, 0.32], [CUE.a + 0.14, 0.05, -0.05, 0, 0.32], [CUE.h - 0.35, 3.7, 0.8, 1.35, 0.36], [CUE.h - 0.02, 4.08, PY - 0.08, 0, 0.36], [CUE.h + 0.1, 4.08, PY - 0.08, 0, 0.36],
  [CUE.bb - 0.17, -1.7, -0.45, 1.15, 0.3], [CUE.bb - 0.02, -1.95, -0.06, 0, 0.3], [CUE.bb + 0.14, -1.95, -0.06, 0, 0.3], [CUE.bb + 1.0, 7.5, -1.5, 1.9, 0.44], [CUE.press2 - 1.0, 7.5, -1.5, 1.8, 0.46], [CUE.press2 - 0.35, 5.1, -0.5, 1.4, 0.4], [CUE.press2 - 0.02, ...TOUCH, 0, 0.36], [CUE.lift2, ...TOUCH, 0, 0.36],
  [CUE.lift2 + 0.5, 7.6, -1.5, 1.9, 0.48], [CUE.deflate + 0.5, 7.5, -1.4, 1.8, 0.46], [CUE.press3 - 0.8, 5.0, -0.25, 0.95, 0.38], [CUE.press3 - 0.3, 4.95, -0.2, 0.85, 0.38], [CUE.press3 - 0.02, ...TOUCH, 0, 0.36], [CUE.press3 + 0.55, ...TOUCH, 0, 0.36],
  [CUE.press3 + 1.15, 6.6, -3.2, 3.2, 0.6], [99, 7.6, -5.5, 4, 0.7]];
const thumb = (t) => {
  let i = 0; while (i < TH.length - 2 && t >= TH[i + 1][0]) i++; const A = TH[i]; const Z = TH[i + 1]; const p = cl((t - A[0]) / (Z[0] - A[0]));
  const down = Z[3] === 0 && A[3] > 0; const e = down ? p * p * (2.2 - 1.2 * p) : io(p); const o = [1, 2, 3, 4].map((k) => mix(A[k], Z[k], k === 3 && down ? p ** 2.2 : e));
  let press = 0; for (const [tp, , , d] of PRESS) if (t >= tp - 0.03) { const L = TH.find((q) => q[0] > tp && q[3] === 0); const end = L ? L[0] : tp + 0.2; if (t < end + 0.25) press = d * spr(t - tp + 0.03, 34, 0.42) * (1 - ss(end, end + 0.12, t)); }
  return { x: o[0], y: o[1], z: o[2] - press, turn: o[3], press };
};

// ---- the camera: a target on the sheet, pixels per key, tilt, lean ---------------------------------------------------------------
const CAM = [ // [time, x, y, px per key, pitch, roll]
  [-1, 4.5, 1.2, 206, 34, -2.2], [CUE.press1, 4.4, 1.24, 218, 33, -1.2], [CUE.did, 4.4, 1.2, 208, 31, 0.6], [CUE.wrote + 0.3, 4.15, 1.2, 212, 32, 1.2], [CUE.erase[0] - 0.05, 4.2, 1.2, 204, 30, 1.0],
  [CUE.each + 0.25, 1.3, 1.24, 144, 27, 1.6], [CUE.a, 0.8, 1.24, 146, 27, 1.0], [CUE.h, 1.7, 1.25, 148, 27, -1.0], [CUE.bb, 1.0, 1.24, 148, 28, 0.8], [CUE.swell - 0.1, 3.95, 1.2, 202, 33, -1.6], [CUE.veil + 0.1, 4.05, 1.22, 200, 31, -0.4], [CUE.press2, 4.3, 1.24, 216, 34, -1.0], [CUE.show + 0.2, 4.15, 1.22, 208, 32, 0.4],
  [CUE.ask, 4.3, 1.22, 206, 31, 0.6], [CUE.press3, 4.45, 1.24, 222, 35, 1.4], [CUE.oops + 0.45, 4.3, 1.36, 206, 26, 0], [CUE.back - 0.1, 4.3, 1.4, 200, 24, -0.8], [CUE.back + 0.5, 4.2, 1.2, 202, 31, 1.2], [CUE.eat - 0.15, 4.0, 1.18, 198, 30, -0.8],
  [CUE.mark, 0, 1.5, 84, 20, 0], [DURATION + 1, 0, 1.5, 88, 15, 0]];
const cam = (t) => {
  let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++; const p = cl((t - CAM[i][0]) / (CAM[i + 1][0] - CAM[i][0])); // Catmull-Rom with limited tangents: it never stops dead
  const P = [CAM[Math.max(0, i - 1)], CAM[i], CAM[i + 1], CAM[Math.min(CAM.length - 1, i + 2)]]; const d = P[2][0] - P[1][0];
  const v = [1, 2, 3, 4, 5].map((k) => { const m = (a, c, e) => { const s0 = (c[k] - a[k]) / Math.max(1e-3, c[0] - a[0]); const s1 = (e[k] - c[k]) / Math.max(1e-3, e[0] - c[0]); return a === c || c === e ? 0 : s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1); }; const m0 = m(P[0], P[1], P[2]); const m1 = m(P[1], P[2], P[3]); const q = p * p; const c = q * p; return (2 * c - 3 * q + 1) * P[1][k] + (c - 2 * q + p) * d * m0 + (-2 * c + 3 * q) * P[2][k] + (c - q) * d * m1; });
  let shake = 0; for (const [tp, , , dd] of PRESS) if (t >= tp) shake += dd * Math.exp(-(t - tp) * 9) * Math.sin((t - tp) * 62) * 0.05; if (t >= CUE.oops) shake += Math.exp(-(t - CUE.oops) * 6) * Math.sin((t - CUE.oops) * 48) * 0.06;
  const foc = 3.4; const px = v[2]; const D = (foc * (W / 2)) / px; const a = (v[3] * Math.PI) / 180; const ro = (v[4] * Math.PI) / 180;
  const T = [v[0], v[1] + shake, 0.2]; const fwd = [0, Math.sin(a), -Math.cos(a)]; const up0 = [0, Math.cos(a), Math.sin(a)]; const r0 = [1, 0, 0]; const c = Math.cos(ro); const s = Math.sin(ro);
  const r = r0.map((q, k) => q * c + up0[k] * s); const up = up0.map((q, k) => q * c - r0[k] * s); return { pos: T.map((q, k) => q - fwd[k] * D), fwd, r, up, foc, D, px, T };
};
/** The point of the sheet (z = 0) under a screen pixel, and how many keys one pixel is there. */
export const under = (c, sx, sy) => { const qx = (sx - W / 2) / (W / 2); const qy = -(sy - H / 2) / (W / 2); const d = c.fwd.map((f, k) => f * c.foc + c.r[k] * qx + c.up[k] * qy); const k = -c.pos[2] / d[2]; return { x: c.pos[0] + d[0] * k, y: c.pos[1] + d[1] * k, u: k / (W / 2) }; };
export const project = (c, p) => { const v = p.map((q, k) => q - c.pos[k]); const d = (a) => v.reduce((s, q, k) => s + q * a[k], 0); const z = d(c.fwd); return [W / 2 + (d(c.r) / z) * c.foc * (W / 2), H / 2 - (d(c.up) / z) * c.foc * (W / 2)]; };

// ---- the message -------------------------------------------------------------------------------------------------------------------------
const MSG = [[-9, 3], [CUE.press1 + 0.02, 4], [CUE.erase[0], 3], [CUE.erase[1], 2], [CUE.erase[2], 1], [CUE.erase[3], 0], [CUE.a, 1], [CUE.h, 2], [CUE.bb, 3], [CUE.press2 + 0.02, 4], [CUE.ask + 0.3, 3], [CUE.oops, 5], [CUE.back, 4]];
export const MAXW = 6; const blink = (t, a) => ss(a - 0.05, a + 0.05, t) * (1 - ss(a + 0.55, a + 0.95, t)); // the outline of a key lights up when it is named
export function state(t) {
  const keys = new Float32Array(NK * 4); read(R, t, keys, 0); read(HH, t, keys, 1); read(G, t, keys, 2);
  const c = cam(t); const th = thumb(t); let m = 0; while (m < MSG.length - 1 && t >= MSG[m + 1][0]) m++;
  const end = CUE.eat; const bad = ss(CUE.oops, CUE.oops + 0.12, t) * (1 - ss(CUE.back - 0.02, CUE.back + 0.1, t));
  const msg = { i: MSG[m][1], prev: MSG[Math.max(0, m - 1)][1], since: t - MSG[m][0], bad, big: spr(t - CUE.oops, 11, 0.5) - spr(t - CUE.back, 13, 0.55), gone: ss(end - 0.1, end + 0.35, t) };
  // words: they come up through the rubber from right to left
  const w = []; const add = (id, a, z, sx, sy, o = {}) => { if (t > a && t < z + 0.45) w.push({ id, in: t - a, out: t - z, sx, sy, ...o }); };
  add('hook', CUE.hook, CUE.did - 0.2, 510, 380, { em: 176 });
  add('did', CUE.did, CUE.erase[0] - 0.05, 510, 300, { em: 140 }); add('wrote', CUE.wrote, CUE.erase[0], 510, 458, { em: 140, green: 1 });
  add('note', CUE.each + 0.3, CUE.grow - 0.2, 510, 262, { em: 52, dim: 1, h: 0.05 }); add('each', CUE.each, CUE.guess - 0.12, 510, 412, { em: 160 }); add('guess', CUE.guess, CUE.grow - 0.2, 510, 412, { em: 160 }); add('grow', CUE.grow, CUE.press2 - 0.2, 510, 372, { em: 165, green: 1 }); add('same', CUE.press2, CUE.lift2, 510, 372, { em: 165 });
  add('ask', CUE.ask, CUE.press3 + 0.05, 510, 372, { em: 176 }); add('read', CUE.read, CUE.back - 0.05, 510, 0, { em: 74, dim: 1 });
  add('cheat', CUE.cheat, end - 0.1, 510, 324, { em: 132 }); add('sake', CUE.sake, end, 510, 474, { em: 168, green: 1 });
  const on = end + 0.34; const morph = cl((t - on) / (CUE.mark + 0.06 - on));
  return { t, keys, cam: c, thumb: th, msg, words: w, end: { on: t >= on ? 1 : 0, m: morph, pop: spr(t - CUE.mark, 12, 0.45), word: t - CUE.word }, film: { z: 0.68 - 0.95 * io((t - end + 0.05) / 0.4), print: 1 - ss(CUE.press1 - 0.02, CUE.press1 + 0.05, -1) , mark: ss(CUE.press1, CUE.press1 + 0.08, t) * (1 - ss(CUE.erase[2], CUE.erase[3], t)) + ss(CUE.press2, CUE.press2 + 0.08, t) * (1 - ss(end - 0.3, end, t)) }, hot: [Math.max(blink(t, CUE.did + 0.18), blink(t, CUE.press3)), Math.max(blink(t, CUE.wrote + 0.2), blink(t, CUE.show + 0.1), blink(t, CUE.back))], veil: io((t - CUE.veil) / 0.55) - 1.0001 * io((t - CUE.show) / 0.6), veilOut: t > CUE.show - 0.3 ? 1 : 0 };
}
export { W, H, FPS, DURATION, KAF, TAH, cl, mix, ss, io, out, TYPED };
