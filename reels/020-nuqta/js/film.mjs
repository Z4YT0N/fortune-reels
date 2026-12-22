// «النقطة»: one dotless stroke and a handful of dots. Everything on screen is a pure function of time.
// The stroke never changes between the four words: Plex draws بيت, بنت, نبت and ثبت with the same outline.
import { CUE, b, DURATION } from './timeline.mjs';

export const N = 256; // segments of the stroke
export const MAXD = 9;
const PI = Math.PI;
export const clamp = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x));
export const lerp = (a, z, p) => a + (z - a) * p;
const mix3 = (a, z, p) => [lerp(a[0], z[0], p), lerp(a[1], z[1], p), lerp(a[2], z[2], p)];
export const P = (t, a, z) => clamp((t - a) / (z - a));
const io = (p) => p * p * p * (p * (p * 6 - 15) + 10);
const outC = (p) => 1 - (1 - p) ** 3;
const inC = (p) => p * p * p;
const outE = (p) => (p >= 1 ? 1 : 1 - 2 ** (-10 * p));
/** Unit step answered by a damped spring. f in Hz, z damping ratio. */
export const spring = (t, f = 2.4, z = 0.5) => {
  if (t <= 0) return 0;
  const w = 2 * PI * f; const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
const ring = (t, f, tau) => (t < 0 ? 0 : Math.exp(-t / tau) * Math.sin(2 * PI * f * t));

// ---- the stroke: poses as chains of chords, so a morph bends the line like wire ------------------------------------------------
function dense(cmds) {
  const out = []; let p = null;
  const push = (q) => { if (!out.length || Math.hypot(q[0] - out.at(-1)[0], q[1] - out.at(-1)[1]) > 1e-5) out.push(q); };
  for (const c of cmds) {
    if (c.length === 2) { if (p) for (let i = 1; i <= 80; i++) push([lerp(p[0], c[0], i / 80), lerp(p[1], c[1], i / 80)]); else push(c); p = c; } else {
      const [x1, y1, x2, y2, x, y] = c;
      for (let i = 1; i <= 160; i++) { const t = i / 160; const u = 1 - t; push([u ** 3 * p[0] + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x, u ** 3 * p[1] + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y]); }
      p = [x, y];
    }
  }
  return out;
}
function spline(pts) { // centripetal-ish Catmull-Rom
  const out = []; const g = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 60; k++) {
    const t = k / 60; const [a, p, q, z] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    out.push([0, 1].map((d) => 0.5 * (2 * p[d] + (q[d] - a[d]) * t + (2 * a[d] - 5 * p[d] + 4 * q[d] - z[d]) * t * t + (3 * p[d] - a[d] - 3 * q[d] + z[d]) * t ** 3)));
  }
  out.push(pts.at(-1)); return out;
}
function pose(d) {
  const cum = [0]; const ang = [];
  for (let i = 1; i < d.length; i++) {
    const dx = d[i][0] - d[i - 1][0]; const dy = d[i][1] - d[i - 1][1]; cum.push(cum[i - 1] + Math.hypot(dx, dy));
    let a = Math.atan2(dy, dx); if (ang.length) { while (a - ang.at(-1) > PI) a -= 2 * PI; while (a - ang.at(-1) < -PI) a += 2 * PI; } ang.push(a);
  }
  const L = cum.at(-1); const pts = []; const mid = []; let j = 0;
  for (let i = 0; i <= N; i++) { const s = (L * i) / N; while (j < cum.length - 2 && cum[j + 1] < s) j++; const k = (s - cum[j]) / (cum[j + 1] - cum[j]); pts.push([lerp(d[j][0], d[j + 1][0], k), lerp(d[j][1], d[j + 1][1], k)]); }
  j = 0; for (let i = 0; i < N; i++) { const s = (L * (i + 0.5)) / N; while (j < cum.length - 2 && cum[j + 1] < s) j++; mid.push(ang[j]); }
  const th = new Float64Array(N); const len = new Float64Array(N); let cx = 0; let cy = 0;
  for (let i = 0; i < N; i++) {
    const dx = pts[i + 1][0] - pts[i][0]; const dy = pts[i + 1][1] - pts[i][1]; let a = Math.atan2(dy, dx);
    while (a - mid[i] > PI) a -= 2 * PI; while (a - mid[i] < -PI) a += 2 * PI; th[i] = a; len[i] = Math.hypot(dx, dy);
    cx += (pts[i][0] + pts[i + 1][0]) / 2 / N; cy += (pts[i][1] + pts[i + 1][1]) / 2 / N;
  }
  return { th, len, cx, cy, L, pts };
}
const tooth = (x, y) => [[x + 0.012, y], [x + 0.012, y + 0.006, x + 0.006, y + 0.012, x, y + 0.012], [x - 0.006, y + 0.012, x - 0.012, y + 0.006, x - 0.012, y]];
const RASM = pose(dense([[2.31, 0.98], [2.42, 0.5, 2.44, 0, 1.86, 0], [1.5, 0], [1.25, 0, 1.158, 0.1, 1.158, 0.35], ...tooth(1.146, 0.8), [1.134, 0.35], [1.134, 0.1, 1.04, 0, 0.8, 0],
  [0.37, 0], [0.12, 0, 0.029, 0.1, 0.029, 0.35], ...tooth(0.017, 0.8), [0.005, 0.35], [0.005, 0.04, -0.2, -0.03, -0.62, -0.04], [-1.1, -0.05, -1.45, -0.05, -1.72, 0], [-2.25, 0.08, -2.44, 0.36, -2.37, 0.66], [-2.34, 0.78, -2.3, 0.88, -2.26, 0.97]]));
const HOUSE = pose(dense([[2.9, -0.78], [1.85, -0.78], [1.68, -0.78, 1.65, -0.74, 1.65, -0.58], [1.65, 1.62], [2.28, 1.12], [2.31, 1.1, 2.33, 1.12, 2.31, 1.15], [0.12, 2.98], [0.04, 3.04, -0.04, 3.04, -0.12, 2.98],
  [-2.31, 1.15], [-2.33, 1.12, -2.31, 1.1, -2.28, 1.12], [-1.65, 1.62], [-1.65, -0.58], [-1.65, -0.74, -1.68, -0.78, -1.85, -0.78], [-2.9, -0.78]]));
const GIRL = pose(spline([[2.35, -0.1], [2.05, 0.35], [1.98, 1.3], [1.62, 2.38], [0.88, 3.0], [0, 3.18], [-0.88, 3.0], [-1.62, 2.38], [-1.9, 1.35], [-1.7, 0.42], [-1.0, -0.4], [0, -0.68], [0.92, -0.45], [1.42, 0.2], [1.42, 0.78], [1.14, 0.98], [0.86, 0.72], [0.46, 0.3], [0, 0.17], [-0.46, 0.3], [-0.84, 0.72]]));
const PLANT = pose(spline([[0.1, -0.86], [0.02, -0.2], [0.1, 0.6], [0.3, 1.15], [1.1, 1.5], [1.75, 2.15], [1.9, 2.72], [1.25, 2.55], [0.6, 2.0], [0.3, 1.45], [0.12, 2.1], [0.0, 2.75], [-0.2, 3.1], [-1.0, 3.35], [-1.72, 3.95], [-1.95, 4.6], [-1.28, 4.45], [-0.6, 3.95], [-0.2, 3.4], [-0.05, 4.1], [0.06, 4.9], [0.0, 5.55]]));
const TAU = 2 * PI;
function shiftTo(A, B) { let d = 0; for (let i = 0; i < N; i++) d += (A.th[i] - B.th[i]) / N; const k = Math.round(d / TAU) * TAU; if (k) for (let i = 0; i < N; i++) B.th[i] += k; }
[HOUSE, GIRL, PLANT].forEach((p) => shiftTo(RASM, p));

const buf = new Float32Array((N + 1) * 4);
/** Blend of the rasm and another pose with a wave that runs along the line. `cut` = [from, to] keeps part of the line. */
function chain(Q, prog, { cut = [0, 1], shake = 0, t = 0, grow = 1 } = {}) {
  let x = 0; let y = 0; let cx = 0; let cy = 0; let pm = 0; let L = 0; const xs = [0]; const ys = [0];
  for (let i = 0; i < N; i++) {
    const p = Q ? prog(i / (N - 1)) : 0; pm += p / N;
    const th = (Q ? lerp(RASM.th[i], Q.th[i], p) : RASM.th[i]) + shake * Math.sin(i * 0.2 - t * 90) * 0.12;
    const l = (Q ? lerp(RASM.len[i], Q.len[i], p) : RASM.len[i]) * grow; L += l;
    const nx = x + Math.cos(th) * l; const ny = y + Math.sin(th) * l; cx += (x + nx) / 2 / N; cy += (y + ny) / 2 / N; x = nx; y = ny; xs.push(x); ys.push(y);
  }
  const ox = (Q ? lerp(RASM.cx, Q.cx, pm) : RASM.cx) - cx; const oy = (Q ? lerp(RASM.cy, Q.cy, pm) : RASM.cy) - cy;
  const at = (s) => { const u = clamp(s) * N; const i = Math.min(N - 1, Math.floor(u)); const k = u - i; return [lerp(xs[i], xs[i + 1], k) + ox, lerp(ys[i], ys[i + 1], k) + oy]; };
  for (let i = 0; i <= N; i++) { const s = lerp(cut[0], cut[1], i / N); const [px, py] = at(s); buf[i * 4] = px; buf[i * 4 + 1] = py; buf[i * 4 + 2] = s; buf[i * 4 + 3] = 0; }
  return { pts: buf, r: clamp(0.212 * Math.sqrt(RASM.L / Math.max(L, 0.1)), 0.135, 0.212) };
}
/** Progress of a morph in and out; the wave starts at the first tooth. */
const morph = (t, a, z, { f = 1.9, d = 0.62, lag = 0.28, back = 0.42 } = {}) => (s) => {
  const inn = spring(t - a - s * lag, f, d); const out = io(P(t, z + (1 - s) * 0.12, z + (1 - s) * 0.12 + back));
  return inn * (1 - out);
};

// ---- the dots ----------------------------------------------------------------------------------------------------------------------
// widths of the six words in Plex Bold at 1 em (HarfBuzz); one size for every line
const EM = [1.627, 3.225, 2.01, 3.076, 2.141, 2.031]; const FS = 1.03; const WS = FS / 1.42; const WY = 3.5; const WZ = -0.7;
const place = (i, j, stop = 0) => { const a = EM[i] * FS; const z = EM[j] * FS; const g = 0.27 * FS; const w = a + z + g + stop; return [w / 2 - a / 2, w / 2 - a - g - z / 2, -w / 2]; };
const DOT = 0.17; export const STOP = [place(4, 5, 0.42)[2] + DOT, WY - 0.124 + DOT, WZ];
const R0 = 0.24; const LOW = -0.765;
const SPOT = {
  b: [2.243, LOW, 0], n: [2.267, 1.69, 0], th: [[2.55, 1.66, 0], [1.99, 1.66, 0], [2.27, 2.14, 0]],
  y: [[1.43, LOW, 0], [0.862, LOW, 0]], y1: [1.146, LOW, 0], n2: [1.146, 1.5, 0], t: [[-0.94, 1.19, 0], [-1.51, 1.19, 0]],
};
/** A list of moves [t0, dur, to, opts]; the dot stays where the last one left it. */
function track(t, from, moves) {
  let p = from;
  for (const [t0, dur, to, o = {}] of moves) {
    if (t < t0) break;
    const u = P(t, t0, t0 + dur); const e = (o.ease || io)(u);
    const q = mix3(p, to, o.spring ? spring(t - t0, o.spring[0], o.spring[1]) : e);
    if (o.arc) { q[1] += o.arc * 4 * u * (1 - u); } if (o.depth) q[2] += o.depth * 4 * u * (1 - u); if (o.side) q[0] += o.side * 4 * u * (1 - u);
    p = q;
  }
  return p;
}
/** A real drop: free fall, then bounces that lose energy. Returns [height above rest, squash]. */
function drop(t, land, h = 9, e = 0.24) {
  const g = 46; const T = Math.sqrt((2 * h) / g); const s = t - land;
  if (s < 0) { const f = t - (land - T); return f < 0 ? [h, 1] : [h - 0.5 * g * f * f, 1 + 0.35 * (f / T) ** 2]; }
  let v = Math.sqrt(2 * g * h) * e; let u = s; let y = 0;
  for (let i = 0; i < 4; i++) { const d = (2 * v) / g; if (u < d) { y = v * u - 0.5 * g * u * u; break; } u -= d; v *= e; if (i === 3) y = 0; }
  return [y, 1 - 0.42 * Math.exp(-s / 0.055) * Math.cos(s * 38)];
}
/** Falls to its place in the air and stops on a spring. */
const catchFall = (t, land, h = 7) => { const s = t - land; const T = 0.42; if (s < -T) return [h, 1]; if (s < 0) { const u = (s + T) / T; return [h * (1 - u * u), 1 + 0.3 * u * u]; } return [-0.42 * ring(s, 2.3, 0.2), 1 - 0.3 * Math.exp(-s / 0.07) * Math.cos(s * 30)]; };

const pulse = (t, at, w = 0.16) => (t < at ? 0 : Math.exp(-(t - at) / w));

export function dotsAt(t) {
  const D = Array.from({ length: MAXD }, () => ({ p: [0, -9, 0], r: 0, sy: 1, box: 0, e: 0, k: 0.02 }));
  const [A, B, C, U, V, F, G] = D;
  const back = CUE.unhouse; const hs = CUE.house;
  const gi = CUE.girl; const go = CUE.ungirl; const alive = t < CUE.leave + 0.9;
  if (!alive) return { D, k: 0.02 };
  const rc = CUE.recap; const inRecap = t >= rc[0] - 0.12;
  let uK = 0.02;
  if (!inRecap) {
    // A: the dot of ب. Moon of the house, bun of the girl, then climbs to become ن and the wrecking ball.
    const dA = drop(t, CUE.dA);
    A.p = track(t, SPOT.b, [[hs + 0.05, 1.25, [1.5, 4.75, -1.2], { ease: outC, side: 1.1 }], [back, 0.5, SPOT.b, { side: 0.8 }],
      [gi, 0.6, [1.56, 3.2, -0.1], { spring: [1.8, 0.55] }], [go, 0.45, SPOT.b, { side: 1.3 }],
      [CUE.swap, 0.36, SPOT.n, { spring: [2.5, 0.52] }],
      [CUE.slurp, 0.5, [0.1, 0.5, 0]], [CUE.burst, 1.15, [0.0, 5.67, 0], { ease: outE }], [CUE.fall, 0.6, SPOT.n]]);
    if (t < hs) A.p = [A.p[0], A.p[1] + dA[0], 0];
    const thru = (y) => (t < hs ? 0.26 * Math.exp(-(((y - 0.05) / 0.42) ** 2)) : 0);
    A.r = R0 * (1 + 1.35 * io(P(t, hs + 0.3, hs + 1.2)) * (1 - io(P(t, back, back + 0.4))) + 1.35 * clamp(spring(t - gi - 0.1, 1.9, 0.5), 0, 1.3) * (1 - io(P(t, go, go + 0.4))));
    A.sy = t < hs ? dA[1] : 1;
    A.k = 0.02 + thru(A.p[1]) + 0.3 * P(t, CUE.swap, CUE.swap + 0.06) * (1 - P(t, CUE.swapped + 0.1, CUE.swapped + 0.3));
    // B and C: the two dots of ي. Two panes; they melt into one and climb through the tooth.
    const pane = [[0.36, 0.86, 0], [-0.36, 0.86, 0], [0.36, 0.14, 0], [-0.36, 0.14, 0]];
    const dB = drop(t, CUE.dB); const dC = drop(t, CUE.dC);
    const one = CUE.up; const slow = { spring: [2.2, 0.5] };
    B.p = track(t, SPOT.y[0], [[hs + 0.02, 0.6, pane[2], { depth: 1 }], [back, 0.45, SPOT.y[0], { depth: 1 }], [CUE.merge, 0.26, SPOT.y1, { ease: inC }], [one, 0.4, SPOT.n2, slow],
      [gi, 0.6, [-1.56, 3.2, -0.1], { spring: [1.8, 0.55] }], [go, 0.45, SPOT.n2, { depth: 1 }], [CUE.swap, 0.36, SPOT.y1, { spring: [2.6, 0.62] }],
      [CUE.slurp, 0.5, [0.1, LOW, 0]], [CUE.fall, 0.6, SPOT.y1]]);
    C.p = track(t, SPOT.y[1], [[hs + 0.06, 0.6, pane[3], { depth: 1 }], [back, 0.45, SPOT.y[1], { depth: 1 }], [CUE.merge, 0.26, SPOT.y1, { ease: inC }], [one, 0.4, SPOT.n2, slow]]);
    if (t < hs) { B.p = [B.p[0], B.p[1] + dB[0], 0]; C.p = [C.p[0], C.p[1] + dC[0], 0]; B.sy = dB[1]; C.sy = dC[1]; }
    const mg = P(t, CUE.merge + 0.2, CUE.merge + 0.3);
    B.r = R0 * (1 + 0.26 * mg * (1 - io(P(t, one + 0.05, one + 0.5))) + 1.35 * clamp(spring(t - gi - 0.16, 1.9, 0.5), 0, 1.3) * (1 - io(P(t, go, go + 0.4))));
    C.r = R0 * (1 - mg);
    B.k = 0.02 + thru(B.p[1]) + thru(C.p[1]) + 0.3 * P(t, one - 0.04, one + 0.04) * (1 - P(t, one + 0.32, one + 0.5)) + 0.3 * P(t, CUE.swap, CUE.swap + 0.06) * (1 - P(t, CUE.swapped + 0.1, CUE.swapped + 0.3));
    if (t > CUE.merge - 0.02 && t < one + 0.2) { uK = 0.3 * P(t, CUE.merge, CUE.merge + 0.1); C.goo = true; }
    const seed = P(t, CUE.slurp + 0.1, CUE.slurp + 0.3) * (1 - P(t, CUE.burst, CUE.burst + 0.2)); B.r *= 1 + 0.35 * seed + 0.14 * seed * Math.sin((t - CUE.hush) * 21);
    // U and V: the two dots of ت. Two panes, two eyes, two fruits.
    const cU = catchFall(t, CUE.dD); const cV = catchFall(t, CUE.dE);
    const eye = [[0.6, 1.5, 0.1], [-0.6, 1.5, 0.1]];
    U.p = track(t, SPOT.t[0], [[hs + 0.1, 0.6, pane[0], { depth: 1 }], [back, 0.45, SPOT.t[0], { depth: 1 }], [gi + 0.05, 0.6, eye[0], { spring: [2, 0.55] }], [go, 0.45, SPOT.t[0], { depth: 0.8 }], [CUE.slurp, 0.5, [0.1, 0.1, 0]], [CUE.burst + 0.2, 0.9, [1.98, 3.1, 0], { ease: outE }], [CUE.fall, 0.6, SPOT.t[0]]]);
    V.p = track(t, SPOT.t[1], [[hs + 0.14, 0.6, pane[1], { depth: 1 }], [back, 0.45, SPOT.t[1], { depth: 1 }], [gi + 0.1, 0.6, eye[1], { spring: [2, 0.55] }], [go, 0.45, SPOT.t[1], { depth: 0.8 }], [CUE.slurp, 0.5, [0.1, 0.1, 0]], [CUE.burst + 0.4, 0.9, [-2.02, 4.98, 0], { ease: outE }], [CUE.fall, 0.6, SPOT.t[1]]]);
    if (t < hs) { U.p = [U.p[0], U.p[1] + cU[0], 0]; V.p = [V.p[0], V.p[1] + cV[0], 0]; U.sy = cU[1]; V.sy = cV[1]; }
    U.r = R0; V.r = R0;
    const shut = (a) => 1 - 0.74 * Math.exp(-(((t - a - 0.07) / 0.055) ** 2));
    const girlOn = P(t, gi + 0.3, gi + 0.5) * (1 - P(t, go, go + 0.1));
    if (girlOn > 0) { U.sy = lerp(1, 1.18 * shut(CUE.blink) * shut(CUE.blink + 0.3), girlOn); V.sy = lerp(1, 1.18 * shut(CUE.blink) * shut(CUE.blink + 0.3) * (1 - 0.74 * P(t, CUE.wink, CUE.wink + 0.08) * (1 - P(t, CUE.wink + 0.42, CUE.wink + 0.52))), girlOn); }
    // inside the seed everything is one drop
    const inside = P(t, CUE.slurp + 0.3, CUE.slurp + 0.45) * (1 - P(t, CUE.burst + 0.02, CUE.burst + 0.3));
    U.r *= 1 - inside; V.r *= 1 - inside; A.r *= 1 - inside;
    if (t > CUE.burst - 0.1 && t < CUE.fall + 0.4) { const bl = spring(t - CUE.bloom, 2.2, 0.38) * (1 - io(P(t, CUE.fall, CUE.fall + 0.4))); A.r *= 1 + 1.7 * bl; A.p = [A.p[0], A.p[1] + 0.36 * bl, A.p[2]]; U.r *= 1 + 0.45 * bl; V.r *= 1 + 0.45 * bl; }
    // the four panes light up one after another
    const box = io(P(t, hs + 0.2, hs + 0.6)) * (1 - io(P(t, back, back + 0.3)));
    [U, V, B, C].forEach((d) => { d.box = box; d.r = lerp(d.r, 0.3, box * (d.r > 0 ? 1 : 0)); });
    // the blow
    if (t > CUE.inflate) {
      const inf = io(P(t, CUE.inflate, CUE.inflate + 0.5)); const T1 = CUE.hit;
      const far = [1.9, 6.7 + 0.05 * Math.sin(t * 5), 0.4]; const touch = [2.34, 2.21, 0];
      const up = track(t, SPOT.n, [[CUE.inflate, 0.5, [2.3, 3.0, 0]], [CUE.pull, b(1.6), far, { ease: io }]]);
      const sw = P(t, T1 - 0.34, T1); A.p = sw > 0 ? mix3(far, touch, sw ** 3) : up;
      A.r = R0 * (1 + 3.4 * inf); A.sy = 1 + 0.09 * Math.sin(t * 9) * inf * (1 - sw) + 0.35 * sw * sw; A.k = 0.02;
      if (t >= T1) {
        // a few frames of slow motion: the ball flattens on the letter, then breaks into three
        const s = t - T1; const hold = 0.2; const flat = Math.sin(PI * clamp(s / hold) * 0.5);
        if (s < hold) { A.p = [2.34, 2.21 - 0.3 * flat, 0]; A.sy = 1 - 0.36 * flat; A.k = 0.16; } else {
          const q = s - hold;
          [A, F, G].forEach((d, i) => {
            const land = CUE.settle[i] - T1 - hold; const u = clamp(q / land); const st = [2.34, 1.95, 0]; const e = 1 - (1 - u) ** 2.2;
            d.p = mix3(st, SPOT.th[[0, 1, 2][i]], e); d.p[1] += [1.9, 2.9, 3.8][i] * 4 * u * (1 - u) * 0.8; d.p[0] += [0.3, -2.3, -0.9][i] * 4 * u * (1 - u) * 0.8; d.p[2] += [1.6, 0.6, -1.2][i] * 4 * u * (1 - u);
            const o = q - land; if (o > 0) { d.p[1] -= 0.24 * ring(o, 2.6, 0.17); d.sy = 1 - 0.28 * Math.exp(-o / 0.07) * Math.cos(o * 30); }
            d.r = lerp(0.72, R0, io(clamp(q / 0.45))); d.k = 0.02;
          });
          uK = 0.55 * (1 - P(q, 0.08, 0.34)) + 0.02; F.goo = G.goo = true;
        }
      }
    }
  } else {
    // the same line, only the dots jump
    const SETS = [
      [SPOT.b, SPOT.y[0], SPOT.y[1], ...SPOT.t, null, null], [SPOT.b, SPOT.n2, null, ...SPOT.t, null, null],
      [SPOT.n, SPOT.y1, null, ...SPOT.t, null, null], [SPOT.th[0], SPOT.y1, null, ...SPOT.t, SPOT.th[1], SPOT.th[2]],
    ];
    const order = [3, 0, 1, 2, 3, 0, 1, 2, 3];
    let i = 0; while (i < rc.length && t >= rc[i] - 0.1) i++;
    const from = SETS[order[Math.max(0, i - 1)]]; const to = SETS[order[i]]; const t0 = rc[Math.max(0, i - 1)] - 0.1; const p = clamp(spring(t - t0, 5.2, 0.6), 0, 1.4); const near = P(t, t0, t0 + 0.12);
    for (let d = 0; d < 7; d++) {
      const f = from[d]; const g = to[d]; const o = D[d]; const anchor = d === 2 ? 1 : d > 4 ? 0 : d;
      const a = f || from[anchor]; const z = g || to[anchor];
      o.p = mix3(a, z, p); o.r = R0 * (f && g ? 1 : g ? near : 1 - near); if (a !== z) o.p[2] += 0.9 * 4 * near * (1 - near) * (d % 2 ? 1 : -1);
      o.r *= 1 + 0.16 * pulse(t, rc[Math.max(0, i - 1)], 0.08);
    }
    // one dot stays, leaves the word and lands as the full stop of the sentence
    if (t >= CUE.one) {
      const gone = P(t, CUE.one, CUE.one + 0.16); for (let d = 1; d < 7; d++) D[d].r = R0 * (1 - outC(gone));
      A.p = track(t, SPOT.th[0], [[CUE.one, CUE.stop - CUE.one, STOP, { ease: io, arc: 1.6, depth: 1.6 }], [CUE.leave, 0.5, [STOP[0] - 0.3, 9.5, 1], { ease: inC }]]);
      A.r = lerp(R0, DOT, P(t, CUE.one, CUE.stop)); const s = t - CUE.stop; A.sy = s > 0 ? 1 - 0.35 * Math.exp(-s / 0.07) * Math.cos(s * 32) : 1 + 0.15 * P(t, CUE.one, CUE.one + 0.2);
      if (t > CUE.leave) A.sy = 1 + 0.4 * P(t, CUE.leave + 0.1, CUE.leave + 0.5);
    }
  }
  // light: the dots are lamps. Brighter in the dark, almost paint in daylight.
  const dayness = dayAt(t);
  D.forEach((d, i) => {
    let e = lerp(1.7, 0.5, dayness);
    if (t > CUE.house + 0.2 && t < CUE.unhouse + 0.2) { const k = [null, 2, 3, 0, 1][i]; if (k != null) { const on = CUE.panes[k]; e = lerp(e, t < on ? 0.05 : 3.4 + 5 * pulse(t, on, 0.14), P(t, CUE.house + 0.2, CUE.house + 0.45) * (1 - P(t, CUE.unhouse, CUE.unhouse + 0.2))); } else e = lerp(e, 2.6 + 2 * pulse(t, CUE.moon, 0.3), 1); }
    e += 7 * pulse(t, CUE.hit, 0.22) * (i === 0 || i > 4 ? 1 : 0.15) + 3 * pulse(t, CUE.bloom, 0.2) + (i === 0 ? 3 * pulse(t, CUE.dA, 0.1) + 3 * pulse(t, CUE.stop, 0.12) : 0) + (i === 1 ? 3 * pulse(t, CUE.dB, 0.1) + 5 * pulse(t, CUE.burst, 0.25) : 0) + (i === 2 ? 3 * pulse(t, CUE.dC, 0.1) : 0) + (i === 3 ? 3 * pulse(t, CUE.dD, 0.1) : 0) + (i === 4 ? 3 * pulse(t, CUE.dE, 0.1) : 0);
    if (i < 5) e += 1.6 * pulse(t, CUE.read1, 0.18);
    if (i === 0) [b(40), b(41), b(42)].forEach((c) => { e += 2.2 * pulse(t, c, 0.16); d.r *= 1 + 0.22 * pulse(t, c, 0.12); });
    d.e = e;
  });
  return { D, k: uK };
}

// ---- day and night: the new ground spreads from the dot -------------------------------------------------------------------------------
const dayAt = (t) => io(P(t, CUE.day, CUE.day + 0.7)) * (1 - io(P(t, CUE.night, CUE.night + 0.6)));

// ---- camera --------------------------------------------------------------------------------------------------------------------------------
// [time, targetX, targetY, distance, yaw, pitch]
const CAM = [
  [0, 0, 1.55, 17.4, -0.1, 0.12], [b(2.6), 0, 1.45, 16.6, 0.05, 0.115], [b(5.6), 0, 1.3, 15.8, 0.13, 0.11],
  [b(7), 0, 1.75, 16.6, -0.12, 0.08], [b(9.4), -0.12, 1.95, 16.5, -0.3, 0.06],
  [b(10.6), 0.1, 0.95, 15.3, 0.0, 0.1], [b(12.2), 0, 1.0, 15.7, 0.1, 0.1],
  [b(13.5), 0, 1.65, 15.8, 0.16, 0.05], [b(16.4), 0, 1.6, 14.8, -0.14, 0.04],
  [b(17.6), 0.05, 1.0, 15.7, -0.05, 0.09], [b(19.3), 0, 1.0, 15.3, 0.07, 0.1],
  [b(20.2), 0.1, -0.2, 9.4, 0.1, 0.16], [b(20.9), 0.1, -0.28, 8.7, 0.13, 0.17], [b(22.5), 0, 2.7, 17.4, -0.16, 0.0], [b(24.7), 0, 2.85, 16.2, -0.36, -0.02],
  [b(26), 0, 1.35, 16.2, 0.0, 0.11], [b(27.5), 0.2, 2.1, 17.0, 0.06, 0.08], [b(29.3), 0.4, 2.7, 18.4, 0.14, 0.03], [b(30), 0.5, 2.25, 18.6, 0.12, 0.05], [b(30.7), 0.45, 2.0, 17.6, 0.12, 0.07], [b(32), 0.1, 1.5, 16.3, 0.0, 0.1],
  [b(33.7), 0, 1.4, 16.0, -0.06, 0.11], [b(34.3), 0, 1.6, 16.9, 0, 0.11], [b(38), 0, 1.6, 16.5, 0, 0.11], [b(41.5), 0, 1.7, 16.2, 0.08, 0.1], [b(44), 0, 1.55, 17.4, -0.1, 0.12],
];
function camAt(t) {
  let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++;
  // monotone cubic through the keys: no stop at each one
  const v = (j, d) => CAM[clamp(j, 0, CAM.length - 1)][d]; const [t1, t2] = [v(i, 0), v(i + 1, 0)]; const h = t2 - t1; const u = clamp((t - t1) / h); const out = [];
  const slope = (j, d) => { if (j <= 0 || j >= CAM.length - 1) return 0; const a = (v(j, d) - v(j - 1, d)) / (v(j, 0) - v(j - 1, 0)); const z = (v(j + 1, d) - v(j, d)) / (v(j + 1, 0) - v(j, 0)); return a * z <= 0 ? 0 : (2 * a * z) / (a + z); };
  for (let d = 1; d <= 5; d++) { const p = v(i, d); const q = v(i + 1, d); const m1 = slope(i, d) * h; const m2 = slope(i + 1, d) * h; const u2 = u * u; const u3 = u2 * u; out.push((2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * q + (u3 - u2) * m2); }
  let [x, y, dist, yaw, pitch] = out; const lens = lerp(0.05, 0.16, clamp((15.5 - dist) / 6)); dist *= 1.07; x += 0.15; // room for the app buttons on the right
  const s = t - CUE.hit; const q = s > 0 ? Math.exp(-s / 0.22) : 0; x += 0.12 * q * Math.sin(s * 71); y += 0.1 * q * Math.sin(s * 83 + 1); let roll = 0.014 * q * Math.sin(s * 61);
  const g = t - CUE.burst; const q2 = g > 0 ? Math.exp(-g / 0.18) : 0; x += 0.06 * q2 * Math.sin(g * 77); y += 0.08 * q2 * Math.sin(g * 69);
  [CUE.dA, CUE.dB, CUE.dC].forEach((c) => { y -= 0.035 * ring(t - c, 7, 0.09); });
  const w = (TAU * t) / DURATION; yaw += 0.012 * Math.sin(3 * w); pitch += 0.006 * Math.sin(4 * w); roll += 0.003 * Math.sin(2 * w);
  const fwd = [-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  const pos = [x - fwd[0] * dist, y - fwd[1] * dist, -fwd[2] * dist];
  let r = [Math.cos(yaw), 0, -Math.sin(yaw)]; let up = [r[1] * fwd[2] - r[2] * fwd[1], r[2] * fwd[0] - r[0] * fwd[2], r[0] * fwd[1] - r[1] * fwd[0]];
  const c = Math.cos(roll); const n = Math.sin(roll); [r, up] = [[0, 1, 2].map((k) => r[k] * c + up[k] * n), [0, 1, 2].map((k) => up[k] * c - r[k] * n)];
  return { pos, r, up, fwd, foc: 1 / Math.tan((21.5 * PI) / 360), focus: dist, lens };
}

// ---- words made of the same ceramic, standing behind the letter --------------------------------------------------------------------------------
export const WORDS = ['وش', 'مكتوب؟', 'نفس', 'الرسمة.', 'الفرق', 'نقطة'];
const LINES = [ // [first word, second word, in, out]
  [0, 1, -9, CUE.dD + 0.05, place(0, 1)], [2, 3, CUE.recap[0], CUE.one - 0.1, place(2, 3)], [4, 5, CUE.one + 0.12, CUE.leave, place(4, 5, 0.42)], [0, 1, CUE.hook2, 99, place(0, 1)],
];
function wordsAt(t) {
  const out = [];
  for (const [w0, w1, a, z, xs] of LINES) {
    if (t < a - 0.01 || t > z + 0.5) continue;
    [w0, w1].forEach((w, i) => {
      const inn = spring(t - a - i * 0.09, 2.5, 0.62); const ex = inC(P(t, z + i * 0.05, z + 0.32 + i * 0.05));
      if (inn <= 0.001 || ex >= 1) return;
      out.push({ w, x: xs[i], y: WY + 1.1 * ex, z: WZ, rx: (1 - inn) * -1.5 + ex * 1.5, s: WS });
    });
  }
  return out.slice(0, 2);
}

export function state(t0) {
  const t = clamp(t0, 0, DURATION);
  const { D, k } = dotsAt(t);
  let st;
  const wob = 0.02 * Math.sin((TAU * 3 * t) / DURATION);
  if (t >= CUE.house && t < CUE.merge) st = chain(HOUSE, morph(t, CUE.house, CUE.unhouse), {});
  else if (t >= CUE.girl && t < CUE.swap) st = chain(GIRL, morph(t, CUE.girl, CUE.ungirl, { f: 1.7, d: 0.6, lag: 0.34 }), { grow: 1 });
  else if (t >= CUE.slurp && t < CUE.burst) { // the line is drunk by the seed, from both ends
    const p = inC(P(t, CUE.slurp, CUE.slurp + 0.34)); const c = 0.3; st = chain(null, null, { cut: [lerp(0, c, p), lerp(1, c + 0.001, p)] });
    const m = io(P(t, CUE.slurp, CUE.slurp + 0.36)); for (let i = 0; i <= N; i++) { buf[i * 4] = lerp(buf[i * 4], 0.1, m); buf[i * 4 + 1] = lerp(buf[i * 4 + 1], LOW, m); }
    if (m >= 1) st.r = 0.02;
  } else if (t >= CUE.burst && t < CUE.fall + 0.75) {
    const g = outE(P(t, CUE.burst, CUE.burst + 1.35)); const f = io(P(t, CUE.fall, CUE.fall + 0.62));
    const sway = 0.05 * Math.sin((t - CUE.burst) * 3.1) + 0.16 * ring(t - CUE.burst - 0.55, 1.5, 0.5);
    st = chain(PLANT, (s) => 1 - io(clamp(f * 1.5 - (1 - s) * 0.5)), { cut: [0, Math.max(0.004, g)] });
    for (let i = 0; i <= N; i++) { const h = Math.max(0, buf[i * 4 + 1] + 0.86); buf[i * 4] += sway * (1 - f) * (h / 6) ** 1.6 * 2.2; }
    st.r = lerp(0.17, st.r, f);
    D[0].p[0] += sway * (1 - f) * 2.4; D[3].p[0] += sway * (1 - f) * 0.9; D[4].p[0] += sway * (1 - f) * 1.7;
    if (g < 0.995 && f === 0) { D[0].p = [buf[N * 4], buf[N * 4 + 1] + 0.12, 0]; }
  } else { const s = t - CUE.hit; st = chain(null, null, { shake: s > 0 ? Math.exp(-s / 0.28) : 0, t: s }); }
  let dip = wob; [CUE.dA, CUE.dB, CUE.dC].forEach((c) => { dip -= 0.1 * ring(t - c + 0.05, 2.6, 0.2); }); [CUE.dD, CUE.dE].forEach((c) => { dip -= 0.05 * ring(t - c, 2.6, 0.2); });
  if (t > CUE.hit) dip -= 0.16 * Math.exp(-(t - CUE.hit) / 0.16) * Math.cos((t - CUE.hit) * 26);
  const hint = t < b(2) ? 1 : t > CUE.hook2 ? P(t, CUE.hook2, CUE.hook2 + 0.3) : 0;
  for (let i = 0; i <= N; i++) { const s = i / N; const d = (t + (t > b(40) ? -DURATION : 0)) / b(1); buf[i * 4 + 1] += dip + hint * 0.13 * Math.exp(-(((s - (d * 1.1 - 0.15)) / 0.07) ** 2)); }
  const gOn = io(P(t, CUE.girl + 0.4, CUE.girl + 0.8)) * (1 - io(P(t, CUE.ungirl - 0.2, CUE.ungirl + 0.1)));
  if (gOn > 0) { // she tilts her head on the beat
    const a = gOn * 0.085 * Math.sin((PI * (t - CUE.girl)) / b(1)); const c = Math.cos(a); const n = Math.sin(a); const hop = gOn * 0.13 * Math.abs(Math.sin((PI * (t - CUE.girl)) / b(1)));
    const turn = (x, y) => [x * c - (y - 0.2) * n, x * n + (y - 0.2) * c + 0.2 + hop];
    for (let i = 0; i <= N; i++) [buf[i * 4], buf[i * 4 + 1]] = turn(buf[i * 4], buf[i * 4 + 1]); D.forEach((d) => { [d.p[0], d.p[1]] = turn(d.p[0], d.p[1]); });
  }
  // colour runs along the line: ceramic at night, ink by day, green while it grows
  const wipe = (a, d = 0.55) => P(t, a, a + d) * 1.3 - 0.15;
  let from = 0; let to = 0; let w = -1;
  if (t >= CUE.day) { from = 0; to = 1; w = wipe(CUE.day + 0.05); }
  if (t >= CUE.hush) { from = 2; to = 2; w = 2; }
  if (t >= CUE.night) { from = 2; to = 0; w = wipe(CUE.night, 0.6); }
  const day = t >= CUE.day && t < CUE.night ? 1 : 0; const wave = day ? P(t, CUE.day, CUE.day + 0.75) : P(t, CUE.night, CUE.night + 0.7);
  const waveOn = t >= CUE.day && t < CUE.night + 1.2;
  const swing = Math.sin((TAU * t) / DURATION - 0.6);
  return {
    t, stroke: st, dots: D, k, cam: camAt(t), words: wordsAt(t),
    col: { from, to, w }, world: { from: day ? 0 : waveOn ? 1 : 0, to: day ? 1 : 0, r: waveOn ? 26 * wave * wave + 5 * wave : 99, c: day ? [1.146, -0.76, 0] : [0, -1, 0] },
    light: { key: lerp(0.95, 1.22, dayAt(t)) * (1 - 0.72 * P(t, CUE.house + 0.1, CUE.house + 0.7) * (1 - P(t, CUE.unhouse, CUE.unhouse + 0.5))) * (1 - 0.6 * P(t, CUE.pull, CUE.pull + 0.8) * (1 - P(t, CUE.hit + 0.6, CUE.hit + 1.4))), rim: lerp(1, 0.55, dayAt(t)) * (1 - 0.45 * P(t, CUE.house + 0.1, CUE.house + 0.7) * (1 - P(t, CUE.unhouse, CUE.unhouse + 0.5))), swing, env: lerp(1, 9, dayAt(t)) },
  };
}
