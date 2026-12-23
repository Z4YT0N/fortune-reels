// What is where at time t. Pure functions only: the renderer asks for state(t) as often as it likes, in any order.
// World: the phone lies on its back, glass at z = 0, x to its right, y to its top, z to the camera. One unit is one pixel of
// the base camera. The dust lies on top of it. In the first seconds the camera is rolled by a quarter turn, so the drawing
// that is really "2 3" is seen as ٢ ٣.
import { CUE, b, W, DURATION } from './timeline.mjs';
import { COPY } from './copy.mjs';
import { TWO, THREE, NINE, MARKLINE, lengths, along } from './shapes.mjs';

export const clamp = (x, a = 0, z = 1) => Math.max(a, Math.min(z, x));
export const lerp = (a, z, k) => a + (z - a) * k;
export const P = (t, a, z, e = (x) => x) => e(clamp((t - a) / (z - a)));
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2); const sine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x); const outC = (x) => 1 - (1 - x) ** 3;
/** Step response of a damped spring: 0 before, 1 at rest. f in Hz, d is the damping ratio. */
export const spring = (t, f, d) => { if (t <= 0) return 0; const w = 2 * Math.PI * f; const k = Math.sqrt(1 - d * d); return 1 - Math.exp(-d * w * t) * (Math.cos(w * k * t) + (d / k) * Math.sin(w * k * t)); };

// ---- places ------------------------------------------------------------------------------------------------------------------------------------------
const RIGHT = 30; // the picture sits 30 px left of the centre, clear of the app's buttons
const sy = (y) => 960 - y; // a height on the screen, upright camera
export const TWO_AT = [-233, -30]; export const THREE_AT = [218, -30]; const BIG = 0.9; const big = (p) => p.map((l) => l.map(([x, y]) => [x * BIG, y * BIG]));
export const COLS = [-270, 0, 270]; export const ROWS = [180, -60, -300, -540];
export const CALL = [0, -790]; export const PHONE = { x: 0, y: -20, hx: 505, hy: 1075, r: 118 };
const HOME = [-60, -300]; const LOW = [0, -478]; const cell = (i) => [COLS[i % 3], ROWS[Math.floor(i / 3)]]; const beside = cell;
export const LOGO = { x: 0, y: -1800, k: 860 / 512, m: 0.21428 }; // the horizontal logo, 860 wide; m: mark.svg units to logo units
const mk = ([x, y]) => [LOGO.x + (x * LOGO.m - 256) * LOGO.k, LOGO.y - (y * LOGO.m - 51.95) * LOGO.k];
export const markLine = MARKLINE.map(mk); const markLen = lengths(markLine);
const two = big(TWO); const three = big(THREE)[0]; const threeLen = lengths(three); const at3 = (s) => { const p = along(three, threeLen, s); return [p[0] + THREE_AT[0], p[1] + THREE_AT[1]]; };
const headThree = (t) => lerp(0.735, 1, P(t, -0.02, CUE.stem, (x) => Math.sin((x * Math.PI) / 2)));
const headMark = (t) => P(t, CUE.mark, CUE.markEnd, sine);

// ---- the ball: strokes, hops and two sweeps as a roller ----------------------------------------------------------------------------------------------------
const R = 40; const RB = 86; const RM = 18;
const HOPS = [ // take-off, landing, place, height, radius on landing
  [CUE.stem + b(0.2), CUE.nudge, HOME, 300], [CUE.turn - b(0.86), CUE.turn, HOME, 340], [CUE.same - b(0.5), CUE.same, HOME, 170],
  [CUE.back - b(0.5), CUE.back, HOME, 240], [CUE.forth - b(0.5), CUE.forth, HOME, 240], [CUE.yours - b(0.48), CUE.yours, HOME, 170], [CUE.point[0] - b(0.5), CUE.point[0], [-235, -300], 150], [CUE.point[1] - b(0.5), CUE.point[1], [205, -300], 190], [CUE.not - b(0.6), CUE.not, HOME, 240],
  [CUE.smooth - b(0.6), CUE.smooth, [0, -850], 220],
  ...CUE.nine.map((t, i) => [Math.max(t - b(0.56), i ? CUE.nine[i - 1] + b(0.06) : 0), t, beside(i), i ? (i % 3 ? 130 : 260) : 260]),
  [CUE.named - b(0.62), CUE.named, LOW, 260], [CUE.dust - b(0.46), CUE.dust, LOW, 200], [CUE.wipeYour - b(0.5), CUE.wipeYour, LOW, 200], [CUE.phone - b(0.44), CUE.phone, LOW, 170],
  [CUE.leave, CUE.wipe, [0, 1140], 420], [CUE.wipeEnd + b(0.24), CUE.call, CALL, 420, RB], [CUE.jump, CUE.land, markLine[0], 620, RM],
];
export const LANDINGS = HOPS.map(([, t, p, h], i) => ({ t, p, h, i })).filter((x) => x.t !== CUE.wipe);
const sweep1 = (t) => lerp(-850, 1080, P(t, CUE.smooth + b(0.1), CUE.smoothEnd, (x) => x * x * (3 - 2 * x)));
const sweep2 = (t) => lerp(1140, -1172, P(t, CUE.wipe, CUE.wipeEnd, (x) => lerp(x, sine(x), 0.75)));
export function ball(t) {
  let from = [...at3(1), R]; let i = -1; for (let k = 0; k < HOPS.length; k++) if (t >= HOPS[k][0]) i = k;
  for (let k = 0; k < Math.max(0, i); k++) from = [...HOPS[k][2], HOPS[k][4] || R];
  if (i >= 0 && Math.abs(HOPS[i][1] - CUE.nine[0]) < 1e-6) from = [0, 1080, R]; // it comes back in from the top, after the first sweep
  if (i >= 0 && Math.abs(HOPS[i][1] - CUE.call) < 1e-6) from = [0, -1172, R];
  let x; let y; let r = R; let up = 0; let L = 0; let sq = 1;
  if (i < 0) { [x, y] = at3(headThree(t)); } else {
    const [a, z, p, h, rr = R] = HOPS[i]; const k = clamp((t - a) / (z - a)); x = lerp(from[0], p[0], k); y = lerp(from[1], p[1], k); r = lerp(from[2], rr, sine(k)); up = 4 * h * k * (1 - k);
    const q = t - z; if (q > 0) sq = 1 - 0.34 * Math.exp(-q * 9) * Math.cos(q * 34); else if (k > 0 && k < 1) sq = 1 + 0.10 * Math.abs(1 - 2 * k); else sq = 1;
    if (t < a) sq = 1;
  }
  const pre = HOPS.find((h) => t < h[0] && h[0] - t < 0.12); if (pre && i >= 0) sq *= 1 - 0.2 * Math.sin((Math.PI * (1 - (pre[0] - t) / 0.12)) / 2);
  if (t >= CUE.smooth && t < CUE.nine[0] - b(0.56)) { y = sweep1(t); x = 0; L = 560 * (spring(t - CUE.smooth, 3.2, 0.72) - P(t, CUE.smoothEnd - b(0.06), CUE.smoothEnd + b(0.08))); up = 0; sq = 1; }
  if (t >= CUE.wipe && t < CUE.wipeEnd + b(0.24)) { y = sweep2(t); x = 0; L = 520 * (P(t, CUE.wipe - 0.01, CUE.wipe + 0.02) - spring(t - CUE.wipeEnd, 3.4, 0.8)); up = 0; r = lerp(56, R, P(t, CUE.wipeEnd, CUE.wipeEnd + b(0.24))); sq = 1; }
  if (t >= CUE.land) { const p = along(markLine, markLen, headMark(t)); x = p[0]; y = p[1]; up = 0; r = RM * (1 - P(t, CUE.markEnd - 0.02, CUE.markEnd + 0.22, sine)); }
  for (const d of CUE.dial) { const q = t - d; if (q > 0 && q < 0.4) sq *= 1 - 0.12 * Math.exp(-q * 14) * Math.cos(q * 40); }
  return { x, y, r, L: Math.max(0, L), sq, z: r * sq + up, up };
}

// ---- the drawings in the dust: each one is a layer with its own way in and out ------------------------------------------------------------------------------
const A = Math.PI / 2; // text for the rolled camera
const T = (id, text, x, y, size, tIn, tOut, o = {}) => ({ id, kind: 'text', text, x, y, size, rot: 0, max: 880, tIn, tOut, from: HOME, ...o });
export const LAYERS = [
  T('tilt', COPY.tilt, -548, 36, 168, -9, CUE.turn, { rot: A, max: 760 }),
  { id: 'two', kind: 'stroke', path: two, r: 30, x: TWO_AT[0], y: TWO_AT[1], half: 270, tIn: -9, tOut: 99, sweep: 1 },
  { id: 'three', kind: 'stroke', path: [three], r: 30, x: THREE_AT[0], y: THREE_AT[1], half: 270, tIn: -9, tOut: 99, sweep: 1, head: headThree },
  T('same', COPY.same, 0, sy(500), 210, CUE.same, CUE.back, {}),
  T('turned', COPY.turned, 0, sy(500), 210, CUE.forth, CUE.yours, {}),
  T('yours', COPY.yours, 0, sy(395), 190, CUE.yours, 99, { sweep: 1 }),
  T('not', COPY.not, 0, sy(600), 190, CUE.not, 99, { sweep: 1 }),
  T('india', COPY.india, 0, sy(470), 205, CUE.india, CUE.arabs, { from: beside(0) }),
  T('arabs', COPY.arabs, 0, sy(365), 170, CUE.arabs, CUE.named, { from: beside(3) }),
  T('board', COPY.board, 0, sy(552), 170, CUE.board, CUE.named, { from: beside(6) }),
  T('named', COPY.named, 0, sy(355), 155, CUE.named, CUE.wipeYour, { from: LOW }),
  T('dust', COPY.dust, 0, sy(545), 200, CUE.dust, CUE.wipeYour, { from: LOW }),
  T('wipe', COPY.wipe, 0, sy(365), 180, CUE.wipeYour, 99, { from: LOW }),
  T('phone', COPY.phone, 0, sy(552), 180, CUE.phone, 99, { from: LOW }),
  ...NINE.map((path, i) => ({ id: `n${i + 1}`, kind: 'stroke', path, r: 15.5, x: cell(i)[0], y: cell(i)[1], half: 125, tIn: CUE.nine[i], tOut: 99, from: beside(i) })),
  { id: 'mark', kind: 'logo', part: 'mark', x: markLine.reduce((s, p) => s + p[0], 0) / markLine.length, y: LOGO.y, half: 116, tIn: -9, tOut: 99, head: headMark, green: 1, near: 1 },
  { id: 'word', kind: 'logo', part: 'word', x: LOGO.x + 60 * LOGO.k, y: LOGO.y, half: 350, tIn: CUE.word, tOut: 99, from: markLine[markLine.length - 1], near: 1 },
];

// ---- the camera ------------------------------------------------------------------------------------------------------------------------------------------
const deg = Math.PI / 180;
export function camera(t) {
  // roll: 90 shows ٢ ٣, 0 shows 2 3
  let roll = 90 - 7.5 * (spring(t - CUE.nudge, 1.25, 0.34) - 0.3 * P(t, CUE.nudge + b(0.6), CUE.turn - b(0.1), sine)) - 1.2 * P(t, 0, CUE.nudge);
  roll = lerp(roll, 0, spring(t - CUE.turn, 1.15, 0.62)); roll = lerp(roll, 90, spring(t - CUE.back, 2.1, 0.66)); roll = lerp(roll, 0, spring(t - CUE.forth, 1.9, 0.56));
  roll += 1.6 * Math.sin((t - b(12)) * 0.5) * P(t, b(11), b(13)) * (1 - P(t, CUE.markEnd, CUE.word + b(0.5)));
  const hit = LANDINGS.reduce((s, l) => { const q = t - l.t; return q > 0 && q < 0.7 ? s + Math.min(1, l.h / 500) * Math.exp(-q * 8) * Math.sin(q * 46) : s; }, 0);
  const pull = P(t, CUE.wipe + b(0.75), CUE.wipeEnd + b(0.75), io); const dive = P(t, CUE.jump - b(0.05), CUE.land + b(0.1), io); const back = P(t, CUE.markEnd - b(0.12), CUE.word + b(0.55), io);
  let vw = 1125 - 40 * P(t, 0, CUE.turn) - 20 * P(t, CUE.turn, CUE.smooth) + 40 * P(t, CUE.smooth, CUE.nine[0], sine) - 34 * P(t, CUE.nine[0], CUE.leave) + 20 * P(t, CUE.leave, CUE.wipe, sine);
  const mix = (a, z, k) => Math.exp(lerp(Math.log(a), Math.log(z), k)); vw *= 1 - 0.152 * Math.sin(roll * deg) ** 2; vw = mix(vw, 1540 - 60 * P(t, CUE.call, CUE.jump), pull); vw = mix(vw, 430, dive); vw = mix(vw, 1085 - 22 * P(t, CUE.word, DURATION), back);
  const mx = markLine.reduce((s, p) => s + p[0], 0) / markLine.length;
  const tx = lerp(lerp(0, mx, dive), 0, back); let ty = lerp(0, -20, pull); ty = lerp(ty, LOGO.y - 4, dive); ty = lerp(ty, LOGO.y - 70, back);
  let pitch = 17 + 3 * Math.sin(t * 0.55); pitch = lerp(pitch, 27, P(t, CUE.leave, CUE.wipe + b(0.4), sine)); pitch = lerp(pitch, 15, pull); pitch = lerp(pitch, 36, dive); pitch = lerp(pitch, 13, back); pitch += hit * 0.7;
  roll *= deg; pitch *= deg; const RR = [Math.cos(roll), Math.sin(roll), 0]; const U = [-Math.sin(roll), Math.cos(roll), 0];
  const f = [U[0] * Math.sin(pitch), U[1] * Math.sin(pitch), -Math.cos(pitch)]; const u = [U[0] * Math.cos(pitch), U[1] * Math.cos(pitch), Math.sin(pitch)];
  const D = vw * 2.6; const off = (RIGHT * vw) / W; const c = [tx + RR[0] * off, ty + RR[1] * off - hit * 5 * (vw / W), 0];
  return { pos: c.map((v, i) => v - f[i] * D), right: RR, up: u, fwd: f, foc: D / vw, vw, c, roll };
}

// ---- everything else the shaders need ----------------------------------------------------------------------------------------------------------------------
export function state(t) {
  const waves = LANDINGS.filter((l) => t >= l.t && t - l.t < 1.1).slice(-6).map((l) => [l.p[0], l.p[1], l.t, l.t === CUE.call ? 0 : l.t === CUE.land ? 0.25 : 0.55 + Math.min(1, l.h / 600)]);
  const dents = LANDINGS.filter((l) => t >= l.t && l.t !== CUE.call && !CUE.nine.includes(l.t) && !(l.t <= CUE.smooth && t > CUE.smooth && l.p[1] < sweep1(t))).filter((l, i, all) => all.findIndex((o) => o.p[0] === l.p[0] && o.p[1] === l.p[1]) === i).slice(-10).map((l) => [l.p[0], l.p[1], l.t, l.t === CUE.land ? 0.4 : 1]);
  const keys = Array(12).fill(0); CUE.dial.forEach((d, i) => { const k = [0, 10, 10, 10][i]; keys[k] = Math.max(keys[k], t < d ? 0 : Math.exp(-(t - d) * 5.5)); });
  const on = 1 - P(t, CUE.jump + b(0.1), CUE.land, sine);
  return {
    t, ball: ball(t), cam: camera(t), waves, dents, keys,
    sw1: [t < CUE.smooth ? -3000 : t > CUE.smoothEnd ? 3000 : sweep1(t), t < CUE.smooth ? 0 : 1 - P(t, CUE.smoothEnd, CUE.smoothEnd + b(1.4), sine)],
    sw2: [t < CUE.wipe ? 3000 : sweep2(t), P(t, CUE.wipe, CUE.wipeEnd, outC)],
    ui: [on, t >= CUE.wipe && t < CUE.age ? 1 : 0, CUE.dial.filter((d) => t >= d).length, t >= CUE.dial[3] ? 1 : 0],
    glow: P(t, CUE.land - 0.05, CUE.land),
  };
}
