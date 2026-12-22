#!/usr/bin/env node
// Hangs the dots on the cat, once, before any frame is drawn: node tools/bake.mjs
// Every frame is one even field of dots. The ground never moves. A dot on the cat is pinned to her skin and moves with it.
// Where she covers the ground, ground dots go; where dots crowd, one goes; where a gap opens, one is born. The same rules
// "age" the ground before frame 0, so a still picture has the same texture everywhere and nothing in it gives her away.
// Output: assets/data/cat.dots (see js/dots.js for the layout) and out/bake.json (counts, for the still-frame test).
import fs from 'node:fs';
import { W, H, FPS, CUE } from '../js/timeline.mjs';
import { matrices, makeSolid, ray, look, normal, project, apply, FACE, HEAD } from '../js/cat.mjs';

const S0 = 15.2; const S1 = 10.4; // spacing: in the crowd, and once she is alone
const T0 = Date.now(); const F_RAIN = Math.round(CUE.rain * FPS); const F_END = Math.round(CUE.catch * FPS) + 1;
let seed = 96022; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

// ---- the pool -------------------------------------------------------------------------------------------------------------------
const MAX = 14000; const X = new Float64Array(MAX); const Y = new Float64Array(MAX); const R = new Uint8Array(MAX); const kind = new Int8Array(MAX).fill(-1); // -1 free, 0 ground, 1 cat
const bone = new Uint8Array(MAX); const L = new Float64Array(MAX * 3); const Nn = new Float64Array(MAX * 3); const uid = new Uint32Array(MAX); const born = new Int32Array(MAX); const shade = new Uint8Array(MAX); const feat = new Uint8Array(MAX);
const free = Array.from({ length: MAX }, (_, i) => MAX - 1 - i); let ids = 0; const M0 = 12; // margin outside the frame
const G = 16; const gw = Math.ceil((W + 80) / G); const gh = Math.ceil((H + 80) / G); const head = new Int32Array(gw * gh); const next = new Int32Array(MAX);
const cell = (x, y) => Math.min(gh - 1, Math.max(0, ((y + 40) / G) | 0)) * gw + Math.min(gw - 1, Math.max(0, ((x + 40) / G) | 0));
const link = (i) => { const c = cell(X[i], Y[i]); next[i] = head[c]; head[c] = i; };
const rebuild = () => { head.fill(-1); for (let i = 0; i < MAX; i++) if (kind[i] >= 0) link(i); };
const near = (x, y, d, skip = -1) => { const cx = ((x + 40) / G) | 0; const cy = ((y + 40) / G) | 0; const d2 = d * d; for (let j = Math.max(0, cy - 1); j <= Math.min(gh - 1, cy + 1); j++) for (let i = Math.max(0, cx - 1); i <= Math.min(gw - 1, cx + 1); i++) for (let k = head[j * gw + i]; k >= 0; k = next[k]) if (k !== skip && kind[k] >= 0 && (X[k] - x) ** 2 + (Y[k] - y) ** 2 < d2) return k; return -1; };
const ground = []; const kill = (i, f) => { if (kind[i] === 0 && f >= 0) ground.push([X[i], Y[i], R[i], born[i], f]); kind[i] = -1; free.push(i); };
const add = (x, y, f) => { const i = free.pop(); X[i] = x; Y[i] = y; R[i] = (rnd() * 256) | 0; uid[i] = ids++; born[i] = f; kind[i] = 0; feat[i] = 0; link(i); return i; };

const crowd = (f, s) => { // two dots too close: one of them goes
  for (let i = 0; i < MAX; i++) { if (kind[i] < 0) continue; let k; while (kind[i] >= 0 && (k = near(X[i], Y[i], 0.74 * s, i)) >= 0) kill(kind[i] === kind[k] ? (uid[i] > uid[k] ? i : k) : rnd() < 0.5 ? i : k, f); }
};
function fill(f, s, box, make) { // gaps: darts on a jittered grid until nothing fits
  const g = s * 0.62; const db = 0.86 * s;
  for (let pass = 0; pass < 5; pass++) for (let y = box[1]; y < box[3]; y += g) for (let x = box[0]; x < box[2]; x += g) { const u = x + rnd() * g; const v = y + rnd() * g; if (u < -M0 || v < -M0 || u > W + M0 || v > H + M0) continue; if (near(u, v, db) < 0) make(u, v); }
}

// ---- the ground, aged by random streams so that it has the texture of a place where things have moved --------------------------------
head.fill(-1); const ALL = [-M0, -M0, W + M0, H + M0]; fill(0, S0, ALL, (x, y) => add(x, y, 0));
for (let k = 0; k < 46; k++) {
  const a = [0, 1, 2, 3].map(() => rnd() * 6.283); const q = [0, 1, 2, 3].map(() => 0.004 + rnd() * 0.012);
  for (let i = 0; i < MAX; i++) if (kind[i] >= 0) { const x = X[i]; const y = Y[i]; X[i] += 3.4 * Math.sin(y * q[0] + a[0]) + 2.4 * Math.sin(x * q[1] + a[1]); Y[i] += 3.4 * Math.sin(x * q[2] + a[2]) + 2.4 * Math.sin(y * q[3] + a[3]); if (X[i] < -M0 || Y[i] < -M0 || X[i] > W + M0 || Y[i] > H + M0) kill(i, -1); }
  rebuild(); crowd(-1, S0); rebuild(); fill(0, S0, ALL, (x, y) => add(x, y, 0));
}
console.log(`ground ${MAX - free.length} dots, ${((Date.now() - T0) / 1000).toFixed(1)} s`);

// ---- the film --------------------------------------------------------------------------------------------------------------------------------
const LIGHT = [-0.5, 0.62, 0.6]; let last = [1e9, 1e9, -1e9, -1e9]; const frames = []; const report = [];
// a tabby coat, seen only once she is alone: rings on the tail and the legs, bars on the sides, lines on the forehead
const coat = (j, p) => { const [x, y, z] = p; if (j > 6) return (j - 7) % 3 === 2 && x > 6 && x < 44; if (j === 3 || j === 4) return y > 90 && y < 300 && Math.sin(y * 0.105) > 0.62; if (j === 2) return (y > 52 && Math.abs(x) < 74 && Math.cos(x * 0.17) > 0.5) || (Math.abs(x) > 96 && y > -52 && y < 34 && Math.sin(y * 0.16 + 1) > 0.55); if (j < 2) return Math.abs(x) > 74 - (z < 0 ? 40 : 0) && Math.sin(y * 0.072 + Math.abs(x) * 0.016) > 0.6; return false; };
const inEye = (p) => { let k = 0; for (const s of [-1, 1]) { const dx = p[0] - s * FACE.eye[0]; const dy = p[1] - FACE.eye[1] - dx * s * 0.22; if (p[2] > 40 && (dx / (FACE.ew + 7)) ** 2 + (dy / (FACE.eh + 7)) ** 2 < 1) k = s < 0 ? 1 : 2; } if (p[2] > 90 && Math.abs(p[0]) < 19 && Math.abs(p[1] - FACE.nose[1]) < 14) k = 3; return k; };
for (let f = 0; f < F_END; f++) {
  const t = f / FPS; const M = matrices(t); const D = makeSolid(M); const alone = f >= F_RAIN; const s = alone ? S0 + (S1 - S0) * Math.min(1, (f - F_RAIN) / 26) : S0;
  if (f === F_RAIN) for (let i = 0; i < MAX; i++) if (kind[i] === 0) kill(i, 1e6); // the ground is let go: js/dots.js drops it from here
  // her box on the screen
  const box = [1e9, 1e9, -1e9, -1e9]; for (const p of D.balls) { const q = project(p); const r = p[3] * q[2] + 26; box[0] = Math.min(box[0], q[0] - r); box[1] = Math.min(box[1], q[1] - r); box[2] = Math.max(box[2], q[0] + r); box[3] = Math.max(box[3], q[1] + r); }
  let cats = 0;
  for (let i = 0; i < MAX; i++) {
    if (kind[i] < 0) continue;
    if (kind[i] === 0) { if (X[i] > box[0] && X[i] < box[2] && Y[i] > box[1] && Y[i] < box[3] && look(D, X[i], Y[i]) > 0) kill(i, f); continue; }
    const m = M[bone[i]]; const p = apply(m, [L[i * 3], L[i * 3 + 1], L[i * 3 + 2]]); const n0 = [Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2]]; const nz = [m[0] * n0[0] + m[1] * n0[1] + m[2] * n0[2], m[3] * n0[0] + m[4] * n0[1] + m[5] * n0[2], m[6] * n0[0] + m[7] * n0[1] + m[8] * n0[2]];
    const q = project(p); const v = ray(q[0], q[1]); let ok = -(nz[0] * v[3] + nz[1] * v[4] + nz[2] * v[5]) > 0.07;
    if (ok) { // can the viewer see it?
      const o = [p[0] + nz[0] * 7, p[1] + nz[1] * 7, p[2] + nz[2] * 7]; const tk = D.tile(q[0], q[1]); const list = tk < 0 ? undefined : D.tiles[tk].list; if (D(p[0], p[1], p[2], list) < -11) ok = false; let d = 3;
      for (let k = 0; ok && k < 26 && d < 520; k++) { const e = D(o[0] - v[3] * d, o[1] - v[4] * d, o[2] - v[5] * d, list); if (e < -0.5) ok = false; d += Math.max(4, e); }
    }
    if (!ok) { kill(i, f); continue; }
    X[i] = q[0]; Y[i] = q[1]; const l = Math.max(0, nz[0] * LIGHT[0] + nz[1] * LIGHT[1] + nz[2] * LIGHT[2]); const ao = Math.min(1, Math.max(0.25, 0.35 + D(p[0] + nz[0] * 34, p[1] + nz[1] * 34, p[2] + nz[2] * 34) / 44)); shade[i] = Math.round(255 * Math.min(1, (0.1 + 0.95 * l) * ao)); cats++;
  }
  rebuild(); crowd(f, s); rebuild();
  const both = [Math.min(box[0], last[0]), Math.min(box[1], last[1]), Math.max(box[2], last[2]), Math.max(box[3], last[3])]; last = box; // where she was a moment ago fills up too
  fill(f, s, both, (x, y) => {
    const r = ray(x, y); const d = look(D, x, y, r); if (d < 0) { if (!alone) add(x, y, f); return; }
    const p = [0, 1, 2].map((k) => r[k] + r[k + 3] * d); const n = normal(D, ...p); D(...p); const j = D.info.bone; const m = M[j]; const i = add(x, y, f); kind[i] = 1; bone[i] = j; const e = [p[0] - m[9], p[1] - m[10], p[2] - m[11]];
    for (let k = 0; k < 3; k++) { L[i * 3 + k] = m[k] * e[0] + m[3 + k] * e[1] + m[6 + k] * e[2]; Nn[i * 3 + k] = m[k] * n[0] + m[3 + k] * n[1] + m[6 + k] * n[2]; }
    const q = [L[i * 3], L[i * 3 + 1], L[i * 3 + 2]]; feat[i] = (j === 2 ? inEye(q) : 0) || (coat(j, q) ? 4 : 0); const l = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]); shade[i] = Math.round(255 * (0.1 + 0.85 * l));
  });
  const list = []; for (let i = 0; i < MAX; i++) if (kind[i] === 1) list.push(i); frames.push(list.map((i) => [X[i], Y[i], shade[i], R[i], feat[i], bone[i], uid[i] & 0xffff]));
  if (f % 100 === 0) report.push([f, MAX - free.length, list.length]);
}
for (let i = 0; i < MAX; i++) if (kind[i] === 0) kill(i, 1e6);

// ---- write: header, ground list, per-frame index, cat dots ------------------------------------------------------------------------------------
const g = ground.filter((q) => q[4] > q[3]); const total = frames.reduce((a, l) => a + l.length, 0); const HEADN = 4; const buf = Buffer.alloc(16 + g.length * 10 + (frames.length + 1) * 4 + total * 10); let o = 0;
[g.length, frames.length, total, F_RAIN].forEach((v) => { buf.writeInt32LE(v, o); o += 4; }); void HEADN; void HEAD;
for (const q of g) { buf.writeInt16LE(Math.round(q[0] * 16), o); buf.writeInt16LE(Math.round(q[1] * 16), o + 2); buf.writeInt16LE(q[3], o + 4); buf.writeInt16LE(Math.min(32000, q[4]), o + 6); buf.writeUInt8(q[2], o + 8); o += 10; }
let a = 0; for (const l of frames) { buf.writeInt32LE(a, o); o += 4; a += l.length; } buf.writeInt32LE(a, o); o += 4;
for (const l of frames) for (const q of l) { buf.writeInt16LE(Math.round(q[0] * 16), o); buf.writeInt16LE(Math.round(q[1] * 16), o + 2); buf[o + 4] = q[2]; buf[o + 5] = q[3]; buf[o + 6] = q[4]; buf[o + 7] = q[5]; buf.writeUInt16LE(q[6], o + 8); o += 10; }
fs.mkdirSync('assets/data', { recursive: true }); fs.writeFileSync('assets/data/cat.dots', buf); fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/bake.json', JSON.stringify(report));
console.log(`baked ${frames.length} frames, ground ${g.length}, cat dots ${total}, ${(buf.length / 1e6).toFixed(1)} MB, ${((Date.now() - T0) / 1000).toFixed(1)} s`); console.log(report.map((r) => r.join('/')).join('  '));
