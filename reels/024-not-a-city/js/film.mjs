// The world of the film, as data. Everything on screen is a pure function of time.
//
// Units. A chip cell is one transistor; 64 of them (8 x 8) make a block, 64 blocks the next one, four times over. The top
// level is a grid of 27 x 42 blocks: 27 * 42 * 64^4 = 19.03 billion, the count of the chip we took the sizes from, on its
// measured 8.59 mm width. That puts the pitch of one cell at 48 nm, and 48 m is an ordinary city block: at exactly one
// billion times, both pictures are the same geometry, drawn by the same function (levelCells(0)).
import { CUE, b, DURATION, logV } from './timeline.mjs';

export const G = 0.1134; //                street share of a block
export const A = 1 - G;
export const R = 8 / A; //                 one level up, in cells of the level below: 9.023
export const P4 = 8.59e6 / 27; //          top blocks, nm
export const PITCH = [0, 1, 2, 3, 4].map((j) => P4 / R ** (4 - j)); // 48 nm, 433 nm, 3.9 um, 35 um, 318 um
export const H0 = 0.28; //                 height of the building everything converges on (in cells)
export const CLAP = 0.2; //                seconds the 64 need to meet
export const YAW0 = -45; export const YAW_TURN = 75; // the phone lies at 75 degrees to the house: the camera turns by that much and is home
const [AX, AY] = [4, 3]; //                 the followed cell inside its 8 x 8
const DIE = { cols: 27, rows: 42, cx: 13, cy: 22 };

export const clamp = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x));
export const lerp = (a, z, p) => a + (z - a) * p;
export const P = (t, a, z) => clamp((t - a) / (z - a));
export const sm = (x) => x * x * (3 - 2 * x);
export const outC = (x) => 1 - (1 - x) ** 3;
export const inC = (x) => x ** 3;
export const spring = (t, f = 2.4, z = 0.5) => {
  if (t <= 0) return 0;
  const w = 2 * Math.PI * f; const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
export const hash = (a, c, d = 0) => { let h = Math.imul(a + 7919, 374761393) ^ Math.imul(c + 104729, 668265263) ^ Math.imul(d + 13, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;

// ---- where the cells of a level are: the avenues of every level above are already in there -------------------------------------------
const axis = (j, i, slot0) => { // centre of cell i of level j, in cells, from the centre of cell 0
  if (j === 4) return i;
  const s = i + slot0; const bl = Math.floor(s / 8);
  return R * axis(j + 1, bl, slot0) + (s - 8 * bl - slot0);
};

const OX = [0]; const OY = [0];
for (let j = 0; j < 4; j++) { OX.push((OX[j] - (AX - 3.5)) / R); OY.push((OY[j] - (AY - 3.5)) / R); }
export const OFFSET = OX.map((x, i) => [x, OY[i]]);
const blockOf = (i, s0) => Math.floor((i + s0) / 8);
const blockCentre = (j, bl, s0) => R * axis(j + 1, bl, s0) + (3.5 - s0);
const wave = (d) => Math.min(0.3, d * 0.04); // seconds: the clap runs outwards, block by block

export function cellHeight(j, i, k) {
  if (i === 0 && k === 0) return j === 0 ? H0 : 0.5;
  const d = Math.hypot(i, k); const u = hash(i, k, j * 31 + 5); const v = hash(i, k, j * 31 + 6);
  const h = u < 0.6 ? 0.17 + 0.2 * v : u < 0.86 ? 0.4 + 0.35 * v : 0.85 + 0.75 * v;
  return d < 2.3 ? Math.min(h, 0.2 + 0.24 * v) : d < 5.4 ? Math.min(h, 0.5 + 0.1 * v) : h;
}

/**
 * Boxes of one level. 16 floats each: ox oy hx hy | z0 z1 shade kind | px py bx by | seed dOwn dBlock hBlock
 * kind: 0 plain, 1 building with windows, 2 plot, 3 ground, 4 lane paint, +8 the followed cell
 */
export function levelCells(j, radius) {
  const out = []; const cells = [];
  const push = (d, a) => cells.push([d, a]);
  const [loX, hiX, loY, hiY] = j === 4 ? [-13, 13, -19, 22] : [-radius, radius, -radius, radius];
  for (let i = loX; i <= hiX; i++) for (let k = loY; k <= hiY; k++) {
    const x = axis(j, i, AX); const y = axis(j, k, AY); const d = Math.hypot(x, y); if (j < 4 && d > radius) continue;
    const bi = blockOf(i, AX); const bk = blockOf(k, AY); const bx = j < 4 ? blockCentre(j, bi, AX) : x; const by = j < 4 ? blockCentre(j, bk, AY) : y;
    const dB = j < 4 ? wave(Math.hypot(bx, by) / R) : 0; const dO = wave(d); const hB = j < 4 ? 0.34 + 0.3 * hash(bi, bk, j + 77) : 0;
    const me = i === 0 && k === 0; const h = cellHeight(j, i, k); const s = hash(i, k, j * 31 + 9); const q = (n) => hash(i, k, j * 31 + 20 + n);
    const cell = [x + OX[j], y + OY[j], bx + OX[j], by + OY[j]]; const tail = [s, dO, dB, hB]; const box = (ox, oy, hx, hy, z0, z1, shade, kind) => push(d, [ox, oy, hx, hy, z0, z1, shade, kind + (me ? 8 : 0), ...cell, ...tail]);
    box(0, 0, A / 2, A / 2, -0.02, 0.012, 0.034 + 0.012 * q(1), 2);
    const tone = 0.085 + 0.1 * q(2) + (q(12) > 0.86 ? 0.12 : 0); const w = 0.395;
    if (me) { box(0, 0, w, w, 0, h, 0.13, 1); continue; }
    if (h > 0.8) { box(0, 0, w, w, 0, 0.22, tone * 0.8, 1); const tw = 0.2 + 0.09 * q(3); const tx = (q(4) - 0.5) * 0.16; const ty = (q(5) - 0.5) * 0.16; box(tx, ty, tw, tw * (0.8 + 0.4 * q(6)), 0.2, h, tone, 1); box(tx, ty, tw * 0.55, tw * 0.5, h - 0.01, h + 0.05, tone * 0.9, 0); if (d < 34) box(tx + tw * 0.3, ty - tw * 0.3, tw * 0.12, tw * 0.12, h, h + 0.12, tone * 1.1, 0); continue; }
    const shape = q(7);
    if (shape < 0.3) { const g = 0.11 + 0.1 * q(8); box(-w / 2 - g / 4, 0, w / 2 - g / 4, w, 0, h, tone, 1); box(w / 2 + g / 4, 0, w / 2 - g / 4, w, 0, h * (0.62 + 0.3 * q(9)), tone * 0.88, 1); box(0, w * 0.62, g / 2 + 0.03, w * 0.3, 0, h * 0.5, tone * 0.8, 1); } else if (shape < 0.55) { box(0, w * 0.52, w, w * 0.48, 0, h, tone, 1); box(-w * 0.5, -w * 0.45, w * 0.5, w * 0.55, 0, h * 0.7, tone * 0.9, 1); } else box(0, 0, w, w * (0.86 + 0.14 * q(8)), 0, h, tone, 1);
    if (d < 40) for (let n = 0; n < (d < 14 ? 5 : 2); n++) { const sx = (q(30 + n) - 0.5) * 0.52; const sy = 0.1 + q(40 + n) * 0.22; const a = 0.018 + 0.035 * q(50 + n); box(shape < 0.3 ? -w / 2 + sx * 0.3 : sx, sy, a, a * (0.6 + 0.9 * q(60 + n)), h - 0.005, h + 0.025 + 0.035 * q(70 + n), 0.2 + 0.2 * q(80 + n), 0); }
    if (d < 40 && shape >= 0.3) box(0.12, 0.2, 0.09, 0.07, h - 0.005, h + 0.07, tone * 1.05, 0);
    if (j === 0 && d < 16) for (const [ax, sg] of [[0, 1], [1, 1]]) if (mod((ax ? k : i) + (ax ? AY : AX), 8) !== 7) for (let n = -3; n <= 3; n++) { const c = 0.5; const l = 0.03; const u = n * 0.14; if (Math.abs(u) > 0.4) continue; if (ax) box(u, c, l, 0.0035, -0.01, 0.003, 0.5, 4); else box(c, u, 0.0035, l, -0.01, 0.003, 0.5, 4); }
  }
  cells.sort((p, q) => p[0] - q[0]);
  if (j < 4) out.push(0, 0, 900, 900, -0.5, 0, 0.05, 3, 0, 0, 0, 0, 0, 0, 0, 0);
  const upTo = []; cells.forEach(([d, a], n) => { out.push(...a); const r = Math.ceil(d); for (let q = upTo.length; q < r; q++) upTo.push(n + 1); });
  const total = out.length / 16;
  return { data: new Float32Array(out), total, count: (r) => (j === 4 ? total : r >= upTo.length ? total : upTo[Math.max(0, Math.floor(r))] + 1) };
}

/** Lights that run along the streets of a level: street offset, start, direction, bright | axis, lane, length, avenue. The pattern repeats every 24 cells. */
export const RUN = 24;
export function traffic(j, reach) {
  const out = []; const cars = [];
  for (const ax of [0, 1]) for (let i = -reach; i <= reach; i++) {
    const s0 = ax ? AY : AX; const o = ax ? OY[j] : OX[j];
    if (j === 4) { if (ax ? (i < -19 || i >= 22) : (i < -13 || i >= 13)) continue; }
    const a = axis(j, i, s0); const z = axis(j, i + 1, s0); const mid = (a + z) / 2 + o; const wide = j < 4 && mod(i + s0, 8) === 7; const lanes = wide ? [-0.4, -0.26, -0.12, 0.12, 0.26, 0.4] : [-0.026, 0.026];
    lanes.forEach((ln, q) => { const n = wide ? 9 : 8; for (let c = 0; c < n; c++) { const u = (c + 0.8 * hash(i * 9 + q, c, ax + 90 + j)) * (RUN / n); cars.push([Math.abs(mid), [mid, u, ln < 0 ? 1 : -1, ln < 0 ? 1 : 0.42, ax, ln, 1, wide ? 1 : 0]]); } });
  }
  cars.sort((p, q) => p[0] - q[0]); cars.forEach((c) => out.push(...c[1]));
  return { data: new Float32Array(out), total: out.length / 8 };
}

// ---- the chip laid flat: which of the 27 x 42 blocks belong together -------------------------------------------------------------------
const PLAN = [[0, 0, 9, 3, 0.16], [9, 0, 9, 3, 0.2], [18, 0, 9, 3, 0.15], [0, 3, 2, 18, 0.2], [0, 21, 2, 18, 0.16], [25, 3, 2, 18, 0.17], [25, 21, 2, 18, 0.21],
  [2, 3, 8, 6, 0.33], [10, 3, 7, 6, 0.29], [17, 3, 8, 6, 0.34], [2, 9, 8, 6, 0.3], [10, 9, 7, 6, 0.34], [17, 9, 8, 6, 0.28], [2, 15, 11, 4, 0.42], [13, 15, 12, 4, 0.45],
  [2, 19, 8, 7, 0.25], [17, 19, 8, 7, 0.27], [10, 19, 7, 7, 0.4], [2, 26, 5, 5, 0.31], [7, 26, 5, 5, 0.26], [12, 26, 5, 5, 0.31], [17, 26, 8, 5, 0.22],
  [2, 31, 12, 8, 0.36], [14, 31, 6, 8, 0.24], [20, 31, 5, 8, 0.3], [0, 39, 13, 3, 0.18], [13, 39, 14, 3, 0.15]];
/** Per cell of level 4: the rectangle it fills once flat (cells, from the still point) and its shade. */
export function planOf(i, k) {
  const c = i + DIE.cx; const r = DIE.cy - k; const n = PLAN.findIndex(([x, y, w, h]) => c >= x && c < x + w && r >= y && r < y + h);
  if (n < 0) throw new Error(`floor plan hole at ${c},${r}`);
  const [x, y, w, h, s] = PLAN[n]; const g = 0.1;
  return { l: c === x ? g : 0, r: c === x + w - 1 ? g : 0, t: r === y ? g : 0, b: r === y + h - 1 ? g : 0, s, n };
}
export const DIE_MM = { x: -13.5 * P4 / 1e6, z: 13.5 * P4 / 1e6, top: 22.5 * P4 / 1e6, bottom: -19.5 * P4 / 1e6 };

// ---- props: rounded boxes and cylinders. 16 floats: cx cy hx hy | z0 z1 r bevel | shade emission kind rot | cue drop ring tint ----------
// kinds: 0 matt, 1 satin, 2 glass, 3 fan, 4 cells (solar panel, array), 5 tiles, 6 metal
const prop = (list, x, y, hx, hy, z0, z1, o = {}) => list.push(x, y, hx, hy, z0, z1, Math.min(o.r ?? 0, hx, hy), o.b ?? 0, o.s ?? 0.3, o.e ?? 0, o.k ?? 0, (o.rot ?? 0) * Math.PI / 180, o.cue ?? -99, o.drop ?? 0, o.ring ?? 0, o.tint ?? 0);
const cyl = (list, x, y, r, z0, z1, o = {}) => prop(list, x, y, r, r, z0, z1, { ...o, r });

/** The chip's carrier and the inside of the phone, millimetres. */
export function board() {
  const solid = []; const ring = []; const cue = (x, y) => CUE.parts + 0.0052 * Math.max(0, Math.hypot(x, y) - 9);
  prop(solid, 0, (DIE_MM.top + DIE_MM.bottom) / 2, DIE_MM.z, (DIE_MM.top - DIE_MM.bottom) / 2, -0.55, -0.005, { s: 0.1, k: 1, b: 0.05 });
  prop(solid, 0, 0.1, 7.7, 9.6, -1.35, -0.5, { s: 0.05, tint: 1, r: 0.5, b: 0.08, k: 1 });
  for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) { const y = -6.6 + i * 1.75; if (hash(i, sx, 3) < 0.2) continue; prop(solid, sx * (5.35 + (i % 2) * 0.75), y, 0.24, 0.42, -0.5, -0.24, { s: 0.42, b: 0.05, k: 1 }); prop(solid, sx * (5.35 + (i % 2) * 0.75), y + 0.3, 0.25, 0.13, -0.5, -0.22, { s: 0.7, b: 0.04, k: 6 }); prop(solid, sx * (5.35 + (i % 2) * 0.75), y - 0.3, 0.25, 0.13, -0.5, -0.22, { s: 0.7, b: 0.04, k: 6 }); }
  // the board
  prop(solid, 2, 14, 31.5, 36, -2.2, -1.36, { s: 0.05, tint: 1, r: 3, b: 0.1, k: 1 });
  const taken = [[0, 0.1, 8.6, 10.6]]; const free = (x, y, w, h) => taken.every(([a, c, p, q]) => Math.abs(a - x) > p + w || Math.abs(c - y) > q + h);
  const part = (x, y, w, h, z, o = {}) => { taken.push([x, y, w + 0.7, h + 0.7]); prop(solid, x, y, w, h, -1.36, z, { r: 0.5, b: 0.18, k: 1, drop: 26, cue: cue(x, y), ...o }); };
  part(-19.5, 2, 7.6, 7.8, 0.1, { s: 0.2 }); part(20.5, 3, 7.2, 6.6, -0.1, { s: 0.42, k: 6 }); part(0, 22.5, 10.5, 7.2, 0, { s: 0.36, k: 6 }); part(21.5, 21, 7, 8, 0.05, { s: 0.17 });
  part(-20.5, 20, 6, 6, -0.2, { s: 0.24 }); part(20.5, -12, 6, 4.6, -0.2, { s: 0.28 }); part(-19.5, -13, 6.4, 4.4, -0.15, { s: 0.33, k: 6 }); part(1, -15.6, 9, 3, -0.4, { s: 0.2 }); part(3, 37, 9, 4.4, -0.1, { s: 0.26 }); part(22.5, 38, 6, 6, -0.2, { s: 0.4, k: 6 });
  for (let n = 0, m = 0; n < 900 && m < 190; n++) { const x = 2 + (hash(n, 1, 7) - 0.5) * 60; const y = 14 + (hash(n, 2, 7) - 0.5) * 68; const t = hash(n, 3, 7) < 0.5; const w = t ? 0.9 : 0.5; const h = t ? 0.5 : 0.9; if (!free(x, y, w, h)) continue; m++; taken.push([x, y, w + 0.35, h + 0.35]); prop(solid, x, y, w, h, -1.36, -0.8, { s: 0.35 + 0.35 * hash(n, 4, 7), b: 0.08, k: 6, cue: cue(x, y) + 0.05, drop: 14 }); }
  // cameras, battery, speaker, motor
  prop(solid, -20.5, 51, 12.5, 14, -4, -1.6, { s: 0.09, r: 4, b: 0.4, k: 1, cue: cue(-20, 51), drop: 30 });
  for (const [x, y] of [[-26, 56.5], [-26, 45.5], [-14.5, 51]]) { cyl(solid, x, y, 4.6, -3, -0.4, { s: 0.3, b: 0.4, k: 6, cue: cue(x, y) + 0.05, drop: 30 }); cyl(solid, x, y, 3.3, -1, -0.3, { s: 0.03, b: 0.2, k: 2, cue: cue(x, y) + 0.05, drop: 30 }); }
  prop(solid, 12, 57, 17, 8.5, -4, -1.2, { s: 0.14, r: 2, b: 0.4, k: 1, cue: cue(12, 57), drop: 30 });
  prop(solid, 0, -42, 31.5, 18.5, -5, -0.9, { s: 0.19, r: 2.5, b: 0.6, k: 1, cue: cue(0, -40), drop: 34 }); prop(solid, 0, -42, 22, 8.5, -1, -0.86, { s: 0.25, r: 1, cue: cue(0, -40), drop: 34 });
  prop(solid, -17.5, -66, 14, 4, -4.6, -1, { s: 0.32, r: 1.4, b: 0.4, k: 6, cue: cue(-18, -66), drop: 30 }); prop(solid, 17.5, -66, 14, 4, -4.6, -1.3, { s: 0.15, r: 1.4, b: 0.4, k: 1, cue: cue(18, -66), drop: 30 });
  // the case
  prop(solid, 0, 0, 34.8, 72.8, -6.4, -5.2, { s: 0.09, r: 10.4, b: 0.5, k: 1, cue: CUE.parts, drop: 0 });
  prop(ring, 0, 0, 35.5, 73.5, -6.4, 0.75, { s: 0.52, r: 11, b: 0.7, k: 6, ring: 1.7, cue: CUE.parts + 0.42, drop: 60 });
  for (const [x, y, h] of [[-35.8, 38, 4], [-35.8, 27, 4], [35.8, 30, 8]]) prop(solid, x, y, 0.55, h, -3.6, -1.6, { s: 0.5, r: 0.3, b: 0.2, k: 6, cue: CUE.parts + 0.42, drop: 60 });
  const lid = []; prop(lid, 0, 0, 33.7, 71.7, 0.05, 1, { s: 0.012, r: 9.4, b: 0.45, k: 2 });
  return { solid, ring, lid };
}

/** The roof where the phone lies, metres; the axes are the house's. */
const HOME = -69 * Math.PI / 180; // the turn of the house on screen while these are read
const at = (sx, sy) => [sx * Math.cos(-HOME) - sy * Math.sin(-HOME), sx * Math.sin(-HOME) + sy * Math.cos(-HOME)];
export const RUG = { x: 0.32, y: 0.12, w: 1.95, h: 1.3, z: -0.0075 };
export function roofTop() {
  const L = []; const cue = (c, x, y, k) => c - 0.02 + k * Math.hypot(x, y); const F = -0.022;
  prop(L, RUG.x, RUG.y, RUG.w, RUG.h, F, RUG.z - 0.001, { s: 0.3, r: 0.02, b: 0.004, k: 7 });
  // the tray: a coffee pot, three cups, dates
  const [tx, ty] = at(0.13, 0.42); const c0 = CUE.tray;
  cyl(L, tx, ty, 0.225, RUG.z, 0.006, { s: 0.62, b: 0.004, k: 6, cue: c0, drop: 0.7 }); cyl(L, tx, ty, 0.207, 0.0055, 0.0075, { s: 0.34, b: 0.001, k: 6, cue: c0, drop: 0.7 });
  const on = (sx, sy) => { const [x, y] = at(sx, sy); return [tx + x, ty + y]; };
  { const [x, y] = on(0.055, 0.045); const o = { k: 6, cue: c0 + 0.09, drop: 0.8 }; cyl(L, x, y, 0.062, 0.007, 0.07, { s: 0.5, b: 0.02, ...o }); cyl(L, x, y, 0.045, 0.06, 0.12, { s: 0.56, b: 0.02, ...o }); cyl(L, x, y, 0.036, 0.11, 0.165, { s: 0.62, b: 0.012, ...o }); cyl(L, x, y, 0.013, 0.16, 0.195, { s: 0.7, b: 0.006, ...o });
    const [sx, sy] = on(-0.005, 0.105); prop(L, (x + sx) / 2, (y + sy) / 2, 0.046, 0.01, 0.1, 0.13, { s: 0.6, r: 0.01, b: 0.005, rot: 69 + 135, ...o }); const [hx, hy] = on(0.125, -0.02); prop(L, (x + hx) / 2 + 0.004, (y + hy) / 2, 0.052, 0.008, 0.08, 0.15, { s: 0.42, r: 0.008, b: 0.004, rot: 69 - 43, ...o }); }
  [[-0.1, -0.085], [-0.005, -0.13], [-0.145, 0.02]].forEach(([a, z], n) => { const [x, y] = on(a, z); const o = { cue: c0 + 0.16 + n * 0.055, drop: 0.7 }; cyl(L, x, y, 0.033, 0.007, 0.05, { s: 0.86, b: 0.004, k: 1, ...o }); cyl(L, x, y, 0.028, 0.045, 0.0505, { s: 0.2, b: 0.001, k: 1, ...o }); });
  { const [x, y] = on(0.12, -0.1); const o = { cue: c0 + 0.34, drop: 0.7 }; cyl(L, x, y, 0.055, 0.007, 0.024, { s: 0.72, b: 0.004, k: 1, ...o }); for (let n = 0; n < 9; n++) { const a = n * 2.4; const r = 0.012 * Math.sqrt(n); prop(L, x + r * Math.cos(a), y + r * Math.sin(a), 0.014, 0.008, 0.024, 0.04, { s: 0.13, r: 0.008, b: 0.006, rot: n * 67, k: 1, ...o }); } }
  { const [x, y] = at(-0.4, 0.2); prop(L, x, y, 0.1, 0.07, RUG.z, 0.02, { s: 0.7, r: 0.006, b: 0.004, rot: 80, cue: c0 + 0.24, drop: 0.6 }); prop(L, x, y, 0.094, 0.064, 0.019, 0.022, { s: 0.16, r: 0.004, rot: 80, cue: c0 + 0.24, drop: 0.6 }); } // a book
  { const [x, y] = at(-0.36, -0.42); prop(L, x, y, 0.21, 0.13, RUG.z, 0.12, { s: 0.36, r: 0.06, b: 0.05, rot: 62, cue: c0 + 0.3, drop: 0.9 }); } // a cushion
  // the sitting: low seats and back cushions around the rug, a lantern, pots
  const c1 = CUE.rug; const seat = (x, y, hx, hy, z, o) => prop(L, x, y, hx, hy, F, z, { r: 0.07, b: 0.05, cue: cue(c1, x, y, 0.045), drop: 3.4, ...o });
  for (const [x, y, hx, hy] of [[-0.95, 1.95, 0.95, 0.36], [1.05, 1.95, 0.95, 0.36], [-0.95, -1.72, 0.95, 0.36], [1.05, -1.72, 0.95, 0.36], [2.85, 0.98, 0.36, 0.92], [2.85, -0.92, 0.36, 0.92]]) {
    seat(x, y, hx, hy, 0.13, { s: 0.31 }); const long = hx > hy;
    for (const q of [-0.62, 0, 0.62]) { const px = long ? x + q : x + 0.24; const py = long ? y + Math.sign(y) * 0.24 : y + q; seat(px, py, long ? 0.28 : 0.11, long ? 0.11 : 0.28, 0.46, { s: q ? 0.52 : 0.2, r: 0.09, b: 0.08, cue: cue(c1, px, py, 0.045) + 0.07 }); }
  }
  for (const [x, y, r] of [[-2.35, 2.1, 0.24], [-2.5, 1.35, 0.17], [3.1, 2.4, 0.26], [3, -2.3, 0.2]]) { cyl(L, x, y, r, F, 0.4, { s: 0.55, b: 0.03, cue: cue(c1, x, y, 0.045), drop: 3.4 }); for (let n = 0; n < 9; n++) { const a = n * 2.4; const q = r * 0.42 * Math.sqrt(n); cyl(L, x + q * Math.cos(a), y + q * Math.sin(a), r * 0.42, 0.3, 0.55 + 0.2 * hash(n, 5, 1), { s: 0.14 + 0.1 * hash(n, 6, 1), b: r * 0.2, cue: cue(c1, x, y, 0.045), drop: 3.4 }); } }
  for (const [x, y] of [[-2.2, -1.5], [2.2, 1.35]]) { prop(L, x, y, 0.1, 0.1, F, 0.3, { s: 0.2, r: 0.02, b: 0.02, cue: cue(c1, x, y, 0.045), drop: 3.4 }); prop(L, x, y, 0.07, 0.07, 0.29, 0.33, { s: 0.8, e: 5, r: 0.02, cue: cue(c1, x, y, 0.045), drop: 3.4 }); }
  // the roof itself: wall, cooling units, water tanks, dishes, stairs, solar panels
  const c2 = CUE.roof; const E = 18.7; const big = (x, y, hx, hy, z, o = {}) => prop(L, x, y, hx, hy, F, z, { b: 0.06, r: 0.1, cue: cue(c2, x, y, 0.009), drop: 24, ...o });
  for (const s of [-1, 1]) { prop(L, 0, s * E, E + 0.2, 0.2, F, 1, { s: 0.44, b: 0.04 }); prop(L, s * E, 0, 0.2, E + 0.2, F, 1, { s: 0.44, b: 0.04 }); }
  for (const [x, y] of [[-12.5, 12.5], [-12.5, 8.2], [-12.5, 3.9], [-7.4, 12.5], [-7.4, 8.2], [13, -13], [8.4, -13], [13, -8.8]]) { big(x, y, 1.7, 1.5, 1.7, { s: 0.52 }); cyl(L, x, y, 1.12, 1.66, 1.78, { s: 0.12, k: 3, cue: cue(c2, x, y, 0.009), drop: 24 }); }
  for (const [x, y, r] of [[13.3, 12.6, 2], [8.4, 12.8, 2], [13.3, 7.8, 1.6]]) { big(x, y, r * 1.1, r * 1.1, 0.5, { s: 0.25 }); cyl(L, x, y, r, 0.5, 3.6, { s: 0.7, b: 0.3, cue: cue(c2, x, y, 0.009) + 0.04, drop: 24 }); cyl(L, x, y, r * 0.3, 3.55, 3.85, { s: 0.4, b: 0.1, cue: cue(c2, x, y, 0.009) + 0.04, drop: 24 }); }
  big(-12.6, -11.8, 3.4, 4.2, 3.2, { s: 0.36, b: 0.1 }); big(-12.6, -11.8, 2.9, 3.7, 3.4, { s: 0.24 });
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) big(-4.6 + i * 2.5, -14.4 + k * 4, 1.12, 1.8, 0.7, { s: 0.09, k: 4, r: 0.02, b: 0.03 });
  for (const [x, y] of [[3, 14.4], [0.2, 15], [15.6, 0.6]]) { big(x, y, 0.16, 0.16, 1.2, { s: 0.4 }); cyl(L, x, y, 0.95, 1.2, 1.36, { s: 0.74, b: 0.06, cue: cue(c2, x, y, 0.009), drop: 24 }); cyl(L, x, y, 0.14, 1.3, 1.8, { s: 0.3, cue: cue(c2, x, y, 0.009), drop: 24 }); }
  for (const [x, y, hx, hy] of [[-9.9, 0.6, 0.09, 9], [2, 10.6, 8, 0.09], [10.6, -1, 0.09, 8], [-4, -10.2, 7, 0.09]]) big(x, y, hx, hy, 0.3, { s: 0.5, r: 0.05 });
  return L;
}

// ---- words: each one lives at its own size in the world and is left behind there --------------------------------------------------------
// x y: place in frame widths while it is read; z: height; h: font size; tex: index in the word atlas; ref: when its size is right
const WORDS = [];
export const TEXTS = [];
const word = (text, o) => { TEXTS.push({ text, green: o.green }); WORDS.push({ tex: TEXTS.length - 1, ...o }); };
import { COPY } from './copy.mjs';
{ // the hook, at both ends. o.real: it stands over the real city, a billion times bigger
  const L1 = 0.80; const L2 = 0.385; const F = 0.205;
  for (const real of [false, true]) { const off = real ? 0 : CUE.fuse[1] + 0.02;
    word(COPY.this, { x: 0.155, y: L1, z: 0.17, h: F, ref: real ? DURATION : 0, on: real ? CUE.end : -9, kind: 'drop', real, off, slide: -0.155 });
    word(COPY.city, { x: 0, y: L2, z: 0.17, h: F, ref: real ? DURATION : 0, on: real ? CUE.end + 0.12 : -9, kind: 'drop', real, off });
    word(COPY.not, { x: -0.175, y: L1, z: 0.17, h: F, ref: real ? DURATION : 0, on: real ? CUE.mo : -1e-6, kind: 'drop', real, off, green: true });
  }
}
COPY.every.forEach((w, i) => word(w, { x: 0, y: [0.6, 0.39][i], z: 0.1, h: 0.155, ref: b(6.2), on: b(3.4) + i * 0.1, off: CUE.fuse[1] + 0.02, kind: 'come' }));
COPY.counts.forEach((w, i) => word(w, { x: 0, y: 0.4, z: 0.2, h: [0.3, 0.24, 0.17, 0.15][i], ref: CUE.fuse[i + 1] + b(i < 3 ? 1.3 : 0.9), on: CUE.fuse[i + 1] + 0.02, off: i < 3 ? CUE.fuse[i + 2] + 0.02 : CUE.stomp + 0.02, kind: 'pop' }));
word(COPY.billion[0], { x: 0, y: 0.375, z: 0.035, h: 0.27, ref: b(18.5), on: CUE.bn, kind: 'rise' });
word(COPY.billion[1], { x: 0, y: 0.175, z: 0.035, h: 0.165, ref: b(18.5), on: CUE.bn + 0.1, kind: 'rise' });
word(COPY.nail, { x: 0, y: -0.155, z: 0.035, h: 0.108, ref: b(20), on: CUE.nail, kind: 'rise' });
word(COPY.note, { mm: true, x: 0, y: 8.35, z: -0.49, h: 0.62, ref: b(18), on: b(14.6), kind: 'print' });

export const YAW = (t) => YAW0 + (YAW_TURN * t) / DURATION;
const TILT = [[0, 38], [b(7), 37], [b(12.5), 30], [b(16), 13], [b(21), 10], [b(24), 8], [b(28), 9], [b(31), 27], [b(34.5), 35], [b(37.5), 38], [DURATION, 38]];
const tilt = (t) => { let i = 0; while (i < TILT.length - 2 && t >= TILT[i + 1][0]) i++; const [a, z] = [TILT[i], TILT[i + 1]]; return lerp(a[1], z[1], sm(P(t, a[0], z[0]))); };
const kick = (t, at0, a, f = 13, tau = 0.09) => (t < at0 ? 0 : a * Math.exp(-(t - at0) / tau) * Math.sin((t - at0) * f * 2 * Math.PI));

export function state(t0) {
  const t = ((t0 % DURATION) + DURATION) % DURATION; const lv = logV(t); const V = 10 ** lv; // nm
  const seam = t0 >= DURATION ? t0 - DURATION : t0; // blur samples around the seam wrap like everything else
  const yaw = YAW(t); const late = t >= b(26);
  const words = [];
  for (const w of WORDS) {
    const tt = !w.real && w.on === -1e-6 ? t : t; const d = tt - w.on; if (d < -0.5) continue;
    if (w.real ? t < b(36) : t > b(34)) continue;
    const k = 10 ** ((logV(w.ref) - lv) * (w.real ? 0.15 : 1)); // the last line floats with the camera, so it stays inside the safe frame
    if (!w.mm && (k < 0.012 || k > 60)) continue;
    const turn = YAW(t) - YAW(w.ref); let { x, y, z, h } = w; let scale = 1; let rx = 0; let clip = 0;
    if (w.kind === 'drop') { if (w.real && w.green) { const p = P(t, w.on - 0.26, w.on); if (p <= 0) continue; z += 1.1 * (1 - p * p); rx = (1 - p) * 50; } else if (d < 0.9 && w.on > 0) { const p = P(d, -0.24, 0); if (p <= 0) continue; z += 1.15 * (1 - p * p); rx = (1 - p) * 40; z += -0.05 * Math.exp(-d / 0.07) * (d > 0 ? Math.sin(d * 40) : 0); } if (w.slide !== undefined && w.real) x = lerp(x + w.slide, x, sm(P(t, CUE.gap, CUE.mo - 0.05))); if (!w.real) z += -0.05 * Math.exp(-t / 0.07) * Math.sin(t * 40) * (w.green ? 1 : 0.35); } else if (w.kind === 'pop') { const s = spring(d, 3.4, 0.52); if (d <= 0) continue; scale = s; z = lerp(0.02, z, s); y = lerp(0.03, y, s); } else if (w.kind === 'print') { if (V < 2e6 || V > 6e7) continue; const m = 1e6 / V; words.push({ tex: w.tex, x: w.x, y: w.y, z: w.z, h: w.h, k: m, turn: YAW(t), rx: 0, lie: true, flat: true, ink: 0.8 }); continue; } else if (w.kind === 'rise') { const s = spring(d, 2.6, 0.6); if (d <= 0) continue; z = lerp(-0.11, z, s); }
    if (w.off) { if (t > w.off) continue; const p = P(t, w.off - 0.2, w.off) ** 2.2; x *= 1 - p; y = lerp(y, 0.02, p); z *= 1 - 0.7 * p; scale *= 1 - 0.8 * p; } // the closing block takes the old words with it
    words.push({ tex: w.tex, x, y, z, h: h * scale, k, turn, rx, green: !!w.green, clip });
  }
  const shake = kick(t, CUE.stomp + 0.1, 0.016) + kick(t, CUE.lid[1], 0.013) + kick(t, CUE.end, 0.007) + kick(t, 0, 0.006) + CUE.fuse.slice(1).reduce((s, c) => s + kick(t, c, 0.008), 0) + kick(t, CUE.tray, 0.004) + kick(t, CUE.rug, 0.005) + kick(t, CUE.roof, 0.006);
  const lidP = P(t, CUE.lid[0], CUE.lid[1]); const lid = lidP >= 1 ? -Math.exp(-(t - CUE.lid[1]) / 0.05) * Math.abs(Math.sin((t - CUE.lid[1]) * 30)) * 2.2 : 0; const lidA = lidP < 1 ? 165 * (1 - lidP ** 2.1) : -lid;
  // the green light everything converges on: a lit roof, the die's heart, then the phone itself
  const pulse = CUE.fuse.slice(1).reduce((s, c) => Math.max(s, t < c ? 0 : Math.exp(-(t - c) / 0.22)), 0);
  const glow = (t < b(22) ? 1 : 1 - P(t, b(22), b(23))) + sm(P(t, b(29.4), b(31)));
  return {
    t, V, lv, yaw, late, tilt: tilt(t), shake, words, lidA, lidOn: t > b(21.6), pulse, glow,
    screen: outC(P(t, CUE.on, CUE.on + 0.5)), line: [outC(P(t, CUE.screen, CUE.screen + 0.3)), outC(P(t, CUE.screen + 0.14, CUE.screen + 0.44))], fuseT: CUE.fuse, key: 1,
  };
}
