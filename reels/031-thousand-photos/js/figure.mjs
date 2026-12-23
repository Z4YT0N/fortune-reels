// The person: a small two-dimensional figure that dances over 8 beats. Extruded along time it becomes the white body.
// pose(p): p in beats, periodic in 8. Returns capsules [ax, ay, bx, by, r] around the figure's own centre.
export const PERIOD = 8;
const TAU = 2 * Math.PI;
// x, y: hips; lean: torso; rot: whole body; al/ar: arms from "down" outwards; el/er: elbows; ll/lr: legs; kl/kr: knees
const K = [
  { x: 0.00, y: 0.00, lean: -0.10, rot: 0, al: 0.55, ar: 2.75, el: 0.5, er: 0.25, ll: 0.16, lr: 0.20, kl: 0.05, kr: 0.05 }, // 0 a wave
  { x: 0.02, y: -0.20, lean: 0.06, rot: 0, al: 0.45, ar: 0.45, el: 0.5, er: 0.5, ll: 0.55, lr: 0.55, kl: -0.95, kr: -0.95 }, // 1 down
  { x: 0.00, y: 0.20, lean: 0.00, rot: 0, al: 2.45, ar: 2.45, el: 0.12, er: 0.12, ll: 0.68, lr: 0.68, kl: -0.1, kr: -0.1 }, // 2 the jump
  { x: -0.04, y: -0.17, lean: -0.05, rot: 0, al: 1.2, ar: 1.2, el: 0.7, er: 0.7, ll: 0.5, lr: 0.5, kl: -0.85, kr: -0.85 }, // 3 land
  { x: 0.00, y: 0.02, lean: 0.00, rot: 0.35, al: 2.6, ar: 2.6, el: 0.1, er: 0.1, ll: 0.35, lr: 0.55, kl: -0.05, kr: -0.05 }, // 4 into the wheel
  { x: 0.00, y: 0.06, lean: 0.00, rot: TAU * 0.40, al: 2.5, ar: 2.5, el: 0.05, er: 0.05, ll: 0.75, lr: 0.75, kl: 0, kr: 0 }, // 5
  { x: 0.00, y: 0.06, lean: 0.00, rot: TAU * 0.78, al: 2.4, ar: 2.4, el: 0.05, er: 0.05, ll: 0.7, lr: 0.65, kl: 0, kr: 0 }, // 6
  { x: 0.03, y: -0.06, lean: 0.08, rot: TAU, al: 2.2, ar: 1.3, el: 0.3, er: 0.8, ll: 0.35, lr: 0.3, kl: -0.35, kr: -0.3 }, // 7 out of it
];
const KEYS = Object.keys(K[0]);
export function params(p) {
  const n = Math.floor(p / PERIOD); p -= n * PERIOD; const i = Math.floor(p); const f = p - i; const at = (j, k) => K[((j % 8) + 8) % 8][k] + (k === 'rot' ? TAU * Math.floor(j / 8) : 0);
  const o = {};
  for (const k of KEYS) { const [a, c, d, e] = [at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k)]; const m0 = (d - a) / 2; const m1 = (e - c) / 2; const f2 = f * f; const f3 = f2 * f; o[k] = (2 * f3 - 3 * f2 + 1) * c + (f3 - 2 * f2 + f) * m0 + (-2 * f3 + 3 * f2) * d + (f3 - f2) * m1; }
  return o;
}
export const SCALE = 0.98;
export function pose(p) {
  const q = params(p); const C = [0, 0.02]; const c = Math.cos(q.rot); const s = Math.sin(q.rot);
  const out = (x, y) => { const X = x - C[0]; const Y = y - C[1]; return [(X * c + Y * s) * SCALE, (-X * s + Y * c) * SCALE]; };
  const hip = [q.x, q.y - 0.12]; const up = [Math.sin(q.lean), Math.cos(q.lean)]; const side = [up[1], -up[0]];
  const chest = [hip[0] + up[0] * 0.5, hip[1] + up[1] * 0.5]; const head = [chest[0] + up[0] * 0.4, chest[1] + up[1] * 0.4];
  const caps = []; const cap = (a, z, r) => { const A = out(...a); const Z = out(...z); caps.push([...A, ...Z, r * SCALE]); };
  cap([hip[0] + up[0] * 0.05, hip[1] + up[1] * 0.05], [chest[0] - up[0] * 0.05, chest[1] - up[1] * 0.05], 0.165);
  cap(head, [head[0] + up[0] * 0.02, head[1] + up[1] * 0.02], 0.185);
  const limb = (o, sg, a, bend, l1, l2, r1, r2) => { const d = (ang) => [-up[0] * Math.cos(ang) + sg * side[0] * Math.sin(ang), -up[1] * Math.cos(ang) + sg * side[1] * Math.sin(ang)]; const m = [o[0] + d(a)[0] * l1, o[1] + d(a)[1] * l1]; const e = [m[0] + d(a + bend)[0] * l2, m[1] + d(a + bend)[1] * l2]; cap(o, m, r1); cap(m, e, r2); };
  const sh = (sg) => [chest[0] + side[0] * 0.15 * sg, chest[1] + side[1] * 0.15 * sg]; const hp = (sg) => [hip[0] + side[0] * 0.075 * sg, hip[1] + side[1] * 0.075 * sg];
  limb(sh(-1), -1, q.al, q.el, 0.32, 0.31, 0.085, 0.08); limb(sh(1), 1, q.ar, q.er, 0.32, 0.31, 0.085, 0.08);
  limb(hp(-1), -1, q.ll, q.kl, 0.37, 0.37, 0.1, 0.09); limb(hp(1), 1, q.lr, q.kr, 0.37, 0.37, 0.1, 0.09);
  return caps; // 10 capsules
}
