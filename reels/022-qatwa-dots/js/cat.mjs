// The cat: a signed-distance model on a small skeleton, and its performance. Shared by tools/bake.mjs (which hangs the
// dots on it) and the page (which draws eyes and whiskers on the same pose). Pure functions of time, no imports from the
// page. World: x right, y up from the floor, z towards the viewer, in screen pixels at z = 0.
import { b, CUE, BEAT } from './timeline.mjs';

const clamp = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x));
const lerp = (a, z, p) => a + (z - a) * p;
const sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const P = (t, a, z) => clamp((t - a) / (z - a));
export const wob = (d, f, k) => (d <= 0 ? 0 : Math.exp(-k * 2 * Math.PI * f * d) * Math.sin(2 * Math.PI * f * d));

export const VIEW = { D: 2700, cx: 500, floor: 1436, k: 1.06 };

// ---- the green dot: everything in the film happens because of it -------------------------------------------------------------
export const REST = [820, 1120]; // where it stops
export function green(t) {
  const B = t / BEAT;
  if (t < CUE.snap) { const a = (Math.PI * (B + 0.35)) / 2; return [540 + 330 * Math.sin(a), 1010 + 92 * Math.sin(2 * a + 0.5)]; }
  const seg = [[9, 0, 0], [10.1, 290, 1200], [11.1, 235, 1010], [11.8, 330, 930], [12.5, 548, 1020], [13.15, 400, 770], [14, 250, 930], [14.8, 500, 1010], [15.5, ...REST]];
  if (t < CUE.halt) {
    const g0 = green(CUE.snap - 1e-4); seg[0][1] = g0[0]; seg[0][2] = g0[1];
    let i = 0; while (i < seg.length - 2 && B >= seg[i + 1][0]) i++;
    const q = [seg[Math.max(0, i - 1)], seg[i], seg[i + 1], seg[Math.min(seg.length - 1, i + 2)]]; let u = (B - q[1][0]) / (q[2][0] - q[1][0]);
    if (i === seg.length - 2) u = u * (1.35 - 0.35 * u); // it arrives with speed and stops dead
    return [1, 2].map((k) => { const m1 = (q[2][k] - q[0][k]) / 2; const m2 = (q[3][k] - q[1][k]) / 2; const u2 = u * u; const u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * q[1][k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * q[2][k] + (u3 - u2) * m2; });
  }
  if (t < CUE.fall) { const s = P(t, CUE.fall - 0.4, CUE.fall); return [REST[0] + 3.5 * s * Math.sin(t * 95), REST[1]]; }
  const FL = VIEW.floor - 6; const x1 = 742;
  if (t < CUE.rain) { const p = P(t, CUE.fall, CUE.rain); return [lerp(REST[0], x1, p), lerp(REST[1], FL, p * p)]; }
  if (t < CUE.crouch) { // two small bounces, then it lies there
    const d = t - CUE.rain; const h = d < 0.5 ? 620 * d * (0.5 - d) * 4 * 0.42 : d < 0.8 ? 90 * (d - 0.5) * (0.8 - d) * 44 * 0.3 : 0;
    return [x1 + 60 * sm(d / 1.1), FL - h];
  }
  const p = sm(P(t, CUE.crouch, CUE.leap)); const c = [500, 404];
  const x0 = x1 + 60; return [lerp(x0, c[0], p) + 205 * Math.sin(Math.PI * p), lerp(FL, c[1], p) + 10 * Math.sin((t - CUE.leap) * 9) * P(t, CUE.leap - 0.1, CUE.leap)];
}
/** The dot as the cat sees it: late, and smoothed. */
function seen(t, lag, len) { let x = 0; let y = 0; const n = 9; for (let i = 0; i < n; i++) { const g = green(Math.max(-1, t - lag - (len * i) / (n - 1))); x += g[0]; y += g[1]; } return [x / n, y / n]; }

// ---- small matrices: [r00..r22 (rows), tx, ty, tz] -------------------------------------------------------------------------------
const rot = (ax, ay, az) => { // Rz * Ry * Rx
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay), Math.cos(az), Math.sin(az)];
  return [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx, sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx, -sy, cy * sx, cy * cx];
};
export const apply = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[9], m[3] * p[0] + m[4] * p[1] + m[5] * p[2] + m[10], m[6] * p[0] + m[7] * p[1] + m[8] * p[2] + m[11]];
const mul = (a, z) => { const o = new Array(12); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * z[j] + a[i * 3 + 1] * z[3 + j] + a[i * 3 + 2] * z[6 + j]; } const t = apply(a, [z[9], z[10], z[11]]); o[9] = t[0]; o[10] = t[1]; o[11] = t[2]; return o; };
/** Rotation about a pivot (given in the parent's space), plus an offset. */
const joint = (r, pivot, off = [0, 0, 0]) => { const m = [...r, 0, 0, 0]; const q = apply(m, pivot); m[9] = pivot[0] - q[0] + off[0]; m[10] = pivot[1] - q[1] + off[1]; m[11] = pivot[2] - q[2] + off[2]; return m; };

// ---- the skeleton --------------------------------------------------------------------------------------------------------------------
export const TAIL = 10; const TL = 51;
export const BONES = ['hips', 'torso', 'head', 'armL', 'armR', 'earL', 'earR', ...Array.from({ length: TAIL }, (_, i) => `tail${i}`)];
const NECK = [0, 545, 20]; const WAIST = [0, 150, -30];
export const SHOULDER = [[-64, 372, 62], [64, 372, 62]];

/** Cat time stands still between the halt and the light: then only what is asked for moves. */
function clock(t) { const f = CUE.halt; return t < f ? t : f + 0.03 * (1 - Math.exp(-(t - f) / 0.03)); }

export function pose(t) {
  const c = clock(t); const B = c / BEAT; const wake = sm(P(t, CUE.eyes - 0.1, CUE.eyes + 0.5));
  const near = seen(c, 0.03, 0.16); const far = seen(c, 0.12, 0.4);
  let yaw = ((near[0] - VIEW.cx) / 330) * 0.62; let pitch = ((near[1] - 860) / 330) * 0.3; let roll = -((far[0] - VIEW.cx) / 330) * 0.14 + 0.07 * Math.sin(B * 1.9);
  let lean = -((far[0] - VIEW.cx) / 330) * 0.1; let twist = ((far[0] - VIEW.cx) / 330) * 0.3; let bend = 0.03 * Math.sin(B * Math.PI * 0.5 + 1);
  let sway = ((far[0] - VIEW.cx) / 330) * 14; let breath = 7 * Math.sin(B * Math.PI * 0.75); let up = 0; let reach = 0;
  let aL = [0.05 * Math.sin(B * 2.1), 0, 0.04 * Math.sin(B * 1.7)]; let aR = [0.05 * Math.sin(B * 2.1 + 2), 0, 0.04 * Math.sin(B * 1.7 + 1)];
  // the swat: the paw on the viewer's left goes up, waits, and hits
  const s0 = CUE.swat; const lift = sm(P(t, s0 - 0.62, s0 - 0.2)) * (1 - sm(P(t, s0 + 0.3, s0 + 0.85))); const hitp = sm(P(t, s0 - 0.13, s0 + 0.04)) * (1 - sm(P(t, s0 + 0.24, s0 + 0.8)));
  const wind = lift * (1 - hitp);
  aL = [aL[0] - 0.55 * wind - 1.3 * hitp, 0.95 * hitp, aL[2] - 2.15 * wind + 0.05 * hitp]; const aside = sm(P(t, CUE.snap + 0.25, CUE.card + 0.15)) * (1 - sm(P(t, s0 + 0.2, s0 + 1))); // she leans out from behind the picture
  lean += 0.13 * aside - 0.1 * hitp + 0.05 * wind; roll += 0.09 * aside - 0.12 * hitp; twist += 0.35 * hitp - 0.15 * wind;
  // she wakes up: a tilt of the head, a look at you, then at the dot
  if (t > CUE.rain) {
    const g = green(t); const look = sm(P(t, CUE.crouch - 0.35, CUE.crouch)); const you = wake * (1 - look);
    const hold = 1 - wake; const gy = ((g[0] - VIEW.cx) / 330) * 0.6; const gp = ((g[1] - 860) / 330) * 0.42;
    yaw = yaw * hold + 0.02 * you + gy * look; pitch = pitch * hold + 0.03 * you + clamp(gp, -0.62, 0.5) * look;
    roll = roll * hold + you * (0.2 * sm(P(t, CUE.dots - 0.2, CUE.dots + 0.25)) - 0.3 * sm(P(t, CUE.brain - 0.2, CUE.brain + 0.25))) + 0.05 * wob(t - CUE.eyes, 2, 0.3);
    lean *= hold; twist *= hold; sway *= hold; bend *= hold; breath = breath * hold + wake * 6 * Math.sin((t - CUE.eyes) * 3.2);
    const cr = sm(P(t, CUE.crouch, CUE.leap - 0.16)) * (1 - sm(P(t, CUE.leap - 0.12, CUE.leap + 0.1))); const jp = sm(P(t, CUE.leap - 0.1, CUE.catch - 0.04));
    const jh = sm(P(t, CUE.leap + 0.02, CUE.catch + 0.02)); up = -46 * cr + 215 * jh; reach = 215 * (jp - jh) + 90 * jp; breath += -34 * cr; bend += 0.1 * cr; pitch = lerp(pitch, -0.22, jp); const close = sm(P(t, CUE.catch - 0.14, CUE.catch - 0.02));
    aL = [aL[0] * hold - 2.62 * jp, 0, aL[2] * hold + (0.62 - 0.5 * close) * jp]; aR = [aR[0] * hold - 2.62 * jp, 0, aR[2] * hold - (0.62 - 0.5 * close) * jp];
  }
  // the camera walks around her once the dots have fallen
  const o1 = sm(P(t, CUE.rain + 0.35, CUE.front + 1.0)); const o2 = sm(P(t, CUE.eyes + 0.2, CUE.brain + 0.3)); const o3 = sm(P(t, CUE.brain + 0.4, CUE.crouch + 0.2));
  const orbit = -0.62 * o1 + 1.12 * o2 - 0.5 * o3; const tilt = 0.1 * o1 - 0.1 * o3;
  yaw -= 0.8 * orbit * wake * (1 - sm(P(t, CUE.crouch - 0.35, CUE.crouch)));
  const root = joint(rot(tilt, orbit, 0), [0, 380, 0], [0, up, 0]);
  const hips = mul(root, joint(rot(0, twist * 0.35, lean * 0.3), [0, 0, 0], [sway * 0.3, 0, 0]));
  const torso = mul(hips, joint(rot(bend, twist * 0.65, lean), WAIST, [sway * 0.7, breath * 0.5 + reach, 0]));
  const head = mul(torso, joint(rot(pitch, yaw - twist * 0.4, roll), NECK, [yaw * 26, breath * 0.6 - 10 * Math.abs(yaw), 0]));
  const arm = (i, a) => { const free = Math.max(lift * (i ? 0 : 1), t > CUE.leap - 0.1 ? 1 : 0); const base = free ? torso : hips; const m = mul(base, joint(rot(...a), SHOULDER[i])); return m; };
  const tw = (k) => 0.34 * wob(t - k, 2.2, 0.42); const ear = (i) => rot(0, 0, (i ? -1 : 1) * (0.05 * Math.sin(B * 3 + i * 2) + tw(CUE.eyes + 0.55 + i * 0.16) + tw(CUE.brain + 0.35 - i * 0.12)));
  const out = [hips, torso, head, arm(0, aL), arm(1, aR), mul(head, joint(ear(0), [-88, 78, -8])), mul(head, joint(ear(1), [88, 78, -8]))];
  // the tail: a chain that starts behind her and stands up on the right. It keeps a will of its own
  let m = mul(hips, [...rot(0, 0.3, Math.PI - 0.22), -112, 58, -96]);
  let alive = 0; for (const k of CUE.flicks) alive += wob(t - k, 1.55, 0.2) * (1 - sm(P(t, CUE.tailEnd - 0.3, CUE.tailEnd)));
  for (let i = 0; i < TAIL; i++) {
    const u = i / (TAIL - 1); const curl = [0.14, 0.4, 0.42, 0.34, 0.2, 0.02, -0.16, -0.3, -0.36, -0.34][i];
    const w = (0.07 + 0.1 * u) * Math.sin(B * Math.PI * 0.75 - i * 0.6) + (0.1 + 0.2 * u) * alive + wake * (0.04 + 0.1 * u) * Math.sin((t - CUE.eyes) * 3.4 - i * 0.5);
    m = mul(m, [...rot(0, 0, -curl - w), 0, 0, 0]); out.push(m); m = mul(m, [1, 0, 0, 0, 1, 0, 0, 0, 1, TL, 0, 0]);
  }
  return out;
}

// ---- the shape: [bone, group, kind, numbers…]. 'e' ellipsoid: centre, radii · 'c' round cone: a, b, ra, rb, flatten z -----------
const eLR = (bone, g, x, y, z, a, e, c) => [[bone[0], g, 'e', -x, y, z, a, e, c], [bone[1], g, 'e', x, y, z, a, e, c]];
export const SHAPE = [
  [0, 0, 'e', 0, 150, -62, 196, 160, 176], ...eLR([0, 0], 0, 132, 112, 34, 86, 108, 116), ...eLR([0, 0], 0, 150, 27, 140, 50, 28, 74),
  [1, 0, 'e', 0, 318, -14, 134, 212, 124], [1, 0, 'e', 0, 372, 52, 108, 128, 86], [1, 0, 'e', 0, 505, 8, 92, 92, 82],
  [3, 1, 'c', -62, 352, 74, -56, 46, 118, 50, 35, 1], [3, 1, 'e', -56, 28, 138, 45, 29, 58], [4, 1, 'c', 62, 352, 74, 56, 46, 118, 50, 35, 1], [4, 1, 'e', 56, 28, 138, 45, 29, 58],
  [2, 2, 'e', 0, 0, 0, 152, 122, 126], ...eLR([2, 2], 2, 78, -34, 46, 74, 66, 72), ...eLR([2, 2], 2, 29, -44, 116, 38, 29, 30), [2, 2, 'e', 0, -74, 98, 32, 22, 28], [2, 2, 'c', 0, 24, 104, 0, -22, 138, 30, 15, 1],
  [5, 3, 'c', -88, 70, -6, -124, 194, -20, 68, 9, 2.3], [6, 3, 'c', 88, 70, -6, 124, 194, -20, 68, 9, 2.3],
  ...Array.from({ length: TAIL }, (_, i) => [7 + i, 4, 'c', 0, 0, 0, TL, 0, 0, 33 - i * 0.5, 32.5 - i * 0.5 - (i === TAIL - 1 ? 4 : 0), 1]),
];
// the head is modelled around its own centre, the rest around the floor: this is where the head's centre sits
export const HEAD = [0, 648, 44];
export const FACE = { eye: [57, 6, 106], ew: 34, eh: 26, nose: [0, -26, 146] };
/** Per bone: the point its local coordinates start from. */
export const ORIGIN = BONES.map((_, i) => (i === 2 || i === 5 || i === 6 ? HEAD : [0, 0, 0]));
/** Pose with the origins folded in: local model point → world. The ear joints are given in the head's space. */
export function matrices(t) {
  const M = pose(t); const h = mul(M[2], [1, 0, 0, 0, 1, 0, 0, 0, 1, ...HEAD]);
  const inv = [1, 0, 0, 0, 1, 0, 0, 0, 1, -0, -0, -0]; void inv;
  const rel = (m) => { // ears were chained to the head before its origin moved: rebuild them on the moved head
    const r = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = M[2][i] * m[j] + M[2][3 + i] * m[3 + j] + M[2][6 + i] * m[6 + j]; return r;
  };
  const ears = [5, 6].map((i) => mul(h, joint(rel(M[i]), [i === 5 ? -88 : 88, 78, -8])));
  return M.map((m, i) => (i === 2 ? h : i === 5 ? ears[0] : i === 6 ? ears[1] : m));
}

// ---- the eye that looks at the world ---------------------------------------------------------------------------------------------------
export const project = (p) => { const w = VIEW.D / (VIEW.D - p[2] * VIEW.k); return [VIEW.cx + p[0] * VIEW.k * w, VIEW.floor - p[1] * VIEW.k * w - 520 * (w - 1) * 0, w]; };
/** Screen point → ray in world units: start on the lens plane and direction. */
export const ray = (x, y) => { const D = VIEW.D / VIEW.k; const X = (x - VIEW.cx) / VIEW.k; const Y = (VIEW.floor - y) / VIEW.k; const n = Math.hypot(X, Y, D); return [0, 0, D, X / n, Y / n, -D / n]; };

// ---- distance ------------------------------------------------------------------------------------------------------------------------------
const GK = new Float64Array([58, 34, 44, 26, 46]); const n = SHAPE.length; const ALL = Array.from({ length: n }, (_, i) => i);
const NUM = new Float64Array(n * 12); SHAPE.forEach((s, i) => { NUM[i * 12] = s[2] === 'e' ? 0 : 1; for (let k = 3; k < s.length; k++) NUM[i * 12 + k - 2] = s[k]; }); // kind, then the numbers
const BONE = new Uint8Array(SHAPE.map((s) => s[0])); const GROUP = new Uint8Array(SHAPE.map((s) => s[1]));
const TILE = 36; const TX = Math.ceil(1240 / TILE); const TY = Math.ceil(2080 / TILE); // screen tiles, 80 px beyond each edge
export function makeSolid(M) {
  // inverse transforms, rows ready for use
  const inv = new Float64Array(M.length * 12); M.forEach((m, i) => inv.set([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8], m[9], m[10], m[11]], i * 12));
  // a bounding ball per primitive, in the world
  const ball = SHAPE.map((s) => { const c = s[2] === 'e' ? [s[3], s[4], s[5]] : [(s[3] + s[6]) / 2, (s[4] + s[7]) / 2, (s[5] + s[8]) / 2]; const r = s[2] === 'e' ? Math.max(s[6], s[7], s[8]) : Math.hypot(s[6] - s[3], s[7] - s[4], s[8] - s[5]) / 2 + Math.max(s[9], s[10]); return [...apply(M[s[0]], c), r]; });
  const BL = new Float64Array(n * 4); ball.forEach((q, i) => BL.set(q, i * 4));
  // which pieces can matter for a ray through each tile, and where the first of them begins
  const tiles = new Array(TX * TY).fill(null); const front = new Float64Array(TX * TY).fill(1e9); const CD = VIEW.D / VIEW.k;
  ball.forEach((q, i) => { const c = project(q); const r = q[3] * VIEW.k * c[2] * 1.03 + 4; const soft = r + 34; const hit = (TILE * Math.SQRT2) / 2;
    for (let ty = Math.max(0, ((c[1] + 80 - soft) / TILE) | 0); ty <= Math.min(TY - 1, ((c[1] + 80 + soft) / TILE) | 0); ty++) for (let tx = Math.max(0, ((c[0] + 80 - soft) / TILE) | 0); tx <= Math.min(TX - 1, ((c[0] + 80 + soft) / TILE) | 0); tx++) {
      const d = Math.hypot((tx + 0.5) * TILE - 80 - c[0], (ty + 0.5) * TILE - 80 - c[1]); if (d > soft + hit) continue; const k = ty * TX + tx; const T = (tiles[k] ??= { list: [], hit: false }); T.list.push(i); if (d < r + hit) { T.hit = true; front[k] = Math.min(front[k], CD - q[2] - q[3] - 12); }
    } });
  const tile = (x, y) => { const tx = ((x + 80) / TILE) | 0; const ty = ((y + 80) / TILE) | 0; if (tx < 0 || ty < 0 || tx >= TX || ty >= TY) return -1; const k = ty * TX + tx; return tiles[k] && tiles[k].hit ? k : -1; };
  const o = { bone: 0, d: 0 }; const g = new Float64Array(5);
  const one = (i, x, y, z) => {
    const j = BONE[i] * 12; const X = x - inv[j + 9]; const Y = y - inv[j + 10]; const Z = z - inv[j + 11]; const s = i * 12;
    const a = inv[j] * X + inv[j + 1] * Y + inv[j + 2] * Z; const e = inv[j + 3] * X + inv[j + 4] * Y + inv[j + 5] * Z; const c = inv[j + 6] * X + inv[j + 7] * Y + inv[j + 8] * Z;
    if (NUM[s] === 0) { const A = NUM[s + 4]; const B = NUM[s + 5]; const C = NUM[s + 6]; const kx = (a - NUM[s + 1]) / A; const ky = (e - NUM[s + 2]) / B; const kz = (c - NUM[s + 3]) / C; const k0 = Math.sqrt(kx * kx + ky * ky + kz * kz); if (k0 < 1e-6) return -Math.min(A, B, C); const qx = kx / A; const qy = ky / B; const qz = kz / C; return (k0 * (k0 - 1)) / Math.sqrt(qx * qx + qy * qy + qz * qz); }
    const f = NUM[s + 9]; const bx = NUM[s + 4] - NUM[s + 1]; const by = NUM[s + 5] - NUM[s + 2]; const bz = (NUM[s + 6] - NUM[s + 3]) * f; const px = a - NUM[s + 1]; const py = e - NUM[s + 2]; const pz = (c - NUM[s + 3]) * f; let h = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz); h = h < 0 ? 0 : h > 1 ? 1 : h; const dx = px - bx * h; const dy = py - by * h; const dz = pz - bz * h;
    let d = Math.sqrt(dx * dx + dy * dy + dz * dz) - (NUM[s + 7] + (NUM[s + 8] - NUM[s + 7]) * h); if (f > 1) d /= f * 0.62 + 0.38; return d;
  };
  /** Distance to the cat, and (in o.bone) the bone that owns the nearest piece. `list` limits it to some pieces. */
  return Object.assign((x, y, z, list = ALL) => {
    let near = 1e9; let bone = 0; g[0] = g[1] = g[2] = g[3] = g[4] = 1e9;
    for (let u = 0; u < list.length; u++) {
      const i = list[u]; const q4 = i * 4; const ex = x - BL[q4]; const ey = y - BL[q4 + 1]; const ez = z - BL[q4 + 2]; const bd = Math.sqrt(ex * ex + ey * ey + ez * ez) - BL[q4 + 3]; if (bd > 90 && bd > near) continue;
      const d = bd > 160 ? bd : one(i, x, y, z); if (d < near) { near = d; bone = BONE[i]; }
      const k = GROUP[i]; const K = GK[k]; const q = g[k]; if (q > 1e8) g[k] = d; else { const h = Math.max(K - Math.abs(q - d), 0) / K; g[k] = Math.min(q, d) - h * h * K * 0.25; }
    }
    o.bone = bone; let r = g[0]; let h = Math.max(30 - Math.abs(r - g[1]), 0) / 30; r = Math.min(r, g[1]) - h * h * 7.5; // legs, head, ears and tail join the body with their own softness
    h = Math.max(16 - Math.abs(r - g[4]), 0) / 16; r = Math.min(r, g[4]) - h * h * 4;
    let hd = g[2]; h = Math.max(22 - Math.abs(hd - g[3]), 0) / 22; hd = Math.min(hd, g[3]) - h * h * 5.5;
    h = Math.max(36 - Math.abs(r - hd), 0) / 36; return Math.min(r, hd) - h * h * 9;
  }, { info: o, balls: ball, tile, tiles, front });
}
/** March the ray through a screen point. Returns the distance along it, or -1. */
export function look(f, x, y, r = ray(x, y)) {
  const k = f.tile(x, y); if (k < 0) return -1; const list = f.tiles[k].list; let t = Math.max(1800, f.front[k]); const far = t + 1500;
  for (let i = 0; i < 64; i++) { const d = f(r[0] + r[3] * t, r[1] + r[4] * t, r[2] + r[5] * t, list); if (d < 0.6) return t; if (d > 1e8) return -1; t += d * 0.94; if (t > far) return -1; } return t;
}
export function normal(f, x, y, z, e = 2.5) { const a = f(x + e, y - e, z - e); const q = f(x - e, y - e, z + e); const c = f(x - e, y + e, z - e); const d = f(x + e, y + e, z + e); const v = [a - q - c + d, -a - q + c + d, -a + q - c + d]; const l = Math.hypot(...v) || 1; return v.map((k) => k / l); }

/** The surface of the face at a point given in the head's own space: its z. For eyes, nose and mouth. */
const still = makeSolid(BONES.map((_, i) => (i === 2 || i > 4 && i < 7 ? [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 4000, 0] : [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, -9000, 0])));
export function faceZ(x, y) { let z = 320; for (let i = 0; i < 60; i++) { const d = still(x, y + 4000, z); if (d < 0.3) break; z -= d * 0.9; if (z < -50) break; } return z; }
/** Where the camera is not turned to: does the face show this side? */
export const facing = (m, nx, nz) => m[6] * nx + m[8] * nz;
