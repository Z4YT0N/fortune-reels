// The solid things in the film, built from formulas: a satellite, a shark, an anchor with its chain, the cut cable, a hair.
// A mesh is { v: Float32Array [x y z  nx ny nz  a b], i: Uint32Array }. a and b are the two "map line" coordinates: the
// shader draws a line wherever one of them passes a whole number, so every object wears contour lines like the sea bed.
const TAU = Math.PI * 2;
const hyp = Math.hypot;
const clamp = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x));
const lerp = (a, z, p) => a + (z - a) * p;

export class Builder {
  constructor() { this.v = []; this.i = []; }
  get n() { return this.v.length / 8; }
  put(p, n, a = 0.5, b = 0.5) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], a, b); return this.n - 1; }
  /** A grid of (nu+1)x(nv+1) points from f(u, v) -> [pos, normal, a, b]. */
  grid(nu, nv, f) {
    const o = this.n;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.put(...f(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = o + j * (nu + 1) + i; this.i.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
    return this;
  }
  /** A box; lines = map line counts along each axis. m maps a point and turns a normal. */
  box(c, h, lines = [1, 1, 1], turn = (p) => p) {
    const ax = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
    for (const [d, p, q] of ax) for (const s of [-1, 1]) this.grid(1, 1, (u, v) => {
      const x = [0, 0, 0]; x[d] = s * h[d]; x[p] = (u * 2 - 1) * h[p]; x[q] = (v * 2 - 1) * h[q]; const n = [0, 0, 0]; n[d] = s; const w = turn(x); return [[c[0] + w[0], c[1] + w[1], c[2] + w[2]], turn(n), u * lines[p] + 1e-3, v * lines[q] + 1e-3];
    });
    return this;
  }
  /** A tube along +z between z0 and z1 with radius r(v). */
  tube(z0, z1, r, { nu = 48, nv = 1, la = 0, lb = 0, inside = false, at = [0, 0] } = {}) {
    const R = typeof r === 'function' ? r : () => r; const s = inside ? -1 : 1;
    return this.grid(nu, nv, (u, v) => { const t = u * TAU; const q = R(v); return [[at[0] + Math.cos(t) * q, at[1] + Math.sin(t) * q, lerp(z0, z1, v)], [Math.cos(t) * s, Math.sin(t) * s, 0], u * la + 0.5, v * lb + 0.5]; });
  }
  /** A flat ring facing -z ... +z (dir). */
  ring(z, r0, r1, { nu = 96, dir = 1, la = 0, lb = 0, at = [0, 0] } = {}) { return this.grid(nu, 1, (u, v) => { const t = u * TAU; const q = lerp(r0, r1, v); return [[at[0] + Math.cos(t) * q, at[1] + Math.sin(t) * q, z], [0, 0, dir], u * la + 0.5, v * lb + 0.5]; }); }
  done() { return { v: new Float32Array(this.v), i: new Uint32Array(this.i) }; }
}

/** Naive surface nets over a distance function. lines(p) -> [a, b]. */
export function nets(f, lo, hi, res, lines) {
  const n = [0, 1, 2].map((k) => Math.max(4, Math.ceil((hi[k] - lo[k]) / res))); const [nx, ny, nz] = n.map((x) => x + 1); const P = (i, j, k) => [lo[0] + i * res, lo[1] + j * res, lo[2] + k * res];
  const d = new Float32Array(nx * ny * nz); let o = 0; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[o++] = f(...P(i, j, k));
  const id = new Int32Array(nx * ny * nz).fill(-1); const B = new Builder(); const at = (i, j, k) => k * nx * ny + j * nx + i; const e = res * 0.35;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0; const s = [0, 0, 0]; const D = []; for (let q = 0; q < 8; q++) D.push(d[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]);
    let neg = 0; for (const x of D) if (x < 0) neg++; if (neg === 0 || neg === 8) continue;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { const z = a | bit; if (z === a || D[a] < 0 === D[z] < 0) continue; const u = D[a] / (D[a] - D[z]); for (let m = 0; m < 3; m++) { const A = (a >> m) & 1; const Z = (z >> m) & 1; s[m] += A + (Z - A) * u; } c++; }
    const p = [lo[0] + (i + s[0] / c) * res, lo[1] + (j + s[1] / c) * res, lo[2] + (k + s[2] / c) * res];
    const g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]; const l = hyp(...g) || 1;
    id[at(i, j, k)] = B.put(p, g.map((x) => x / l), ...lines(p));
  }
  const quad = (a, b, c, z) => { if (a < 0 || b < 0 || c < 0 || z < 0) return; B.i.push(a, b, c, a, c, z); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = d[at(i, j, k)] < 0;
    if (s !== d[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)]);
    if (s !== d[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i - 1, j, k)]);
    if (s !== d[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)]);
  }
  return B.done();
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
const smax = (a, b, k) => -smin(-a, -b, k);
const cap = (p, a, b, r0, r1 = r0) => { const d = [0, 1, 2].map((k) => b[k] - a[k]); const q = [0, 1, 2].map((k) => p[k] - a[k]); const h = clamp((q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return hyp(q[0] - d[0] * h, q[1] - d[1] * h, q[2] - d[2] * h) - lerp(r0, r1, h); };
const poly = (x, y, P) => { // signed distance to a polygon
  let d = 1e9; let s = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const e = [P[j][0] - P[i][0], P[j][1] - P[i][1]]; const w = [x - P[i][0], y - P[i][1]]; const h = clamp((w[0] * e[0] + w[1] * e[1]) / (e[0] ** 2 + e[1] ** 2)); d = Math.min(d, hyp(w[0] - e[0] * h, w[1] - e[1] * h));
    const c = [y >= P[i][1], y < P[j][1], e[0] * w[1] > e[1] * w[0]]; if ((c[0] && c[1] && c[2]) || (!c[0] && !c[1] && !c[2])) s = -s;
  } return s * d;
};
const slab = (d2, z, h) => { const w = [d2, Math.abs(z) - h]; return Math.min(Math.max(...w), 0) + hyp(Math.max(w[0], 0), Math.max(w[1], 0)); };

/** A shark, nose at -x, tail at +x, length about 2, back up (+y). */
export function shark() {
  const prof = [[-1, 0.012], [-0.93, 0.062], [-0.8, 0.118], [-0.6, 0.172], [-0.36, 0.205], [-0.1, 0.205], [0.18, 0.168], [0.42, 0.112], [0.62, 0.064], [0.78, 0.036], [0.88, 0.03]];
  const R = (x) => { for (let i = 1; i < prof.length; i++) if (x <= prof[i][0]) { const [a, z] = [prof[i - 1], prof[i]]; const u = clamp((x - a[0]) / (z[0] - a[0])); return lerp(a[1], z[1], u * u * (3 - 2 * u) * 0.5 + u * 0.5); } return 0.03; };
  const dorsal = [[-0.22, 0.14], [0.05, 0.47], [0.115, 0.455], [0.1, 0.3], [0.16, 0.14]]; const dorsal2 = [[0.5, 0.05], [0.6, 0.145], [0.625, 0.14], [0.62, 0.05]];
  const tail = [[0.76, 0], [0.86, 0.06], [1.1, 0.46], [1.17, 0.47], [1.03, 0.09], [1.0, 0], [1.02, -0.06], [1.1, -0.25], [1.05, -0.26], [0.86, -0.05]];
  const pec = [[-0.4, 0], [-0.3, 0.16], [0.02, 0.62], [0.08, 0.6], [-0.03, 0.3], [-0.1, 0.0]]; const pelv = [[0.3, 0], [0.42, 0.17], [0.46, 0.16], [0.44, 0]];
  const f = (x, y, z) => {
    const r = R(x); const cx = clamp(x, -1, 0.88); const yy = y > 0 ? y / 0.98 : y / 0.86; let d = (hyp(yy, z / 0.86) - r) * 0.86; d = Math.max(d, Math.abs(x - cx) > 0 ? hyp(x - cx, hyp(y, z)) - 0.03 : -1e9);
    const az = Math.abs(z);
    d = smin(d, slab(poly(x, y, dorsal), z, 0.012 + 0.022 * clamp((0.46 - y) / 0.3)), 0.05); d = smin(d, slab(poly(x, y, dorsal2), z, 0.012), 0.03); d = smin(d, slab(poly(x, y, tail), z, 0.014), 0.05);
    const c = Math.cos(0.42); const s = Math.sin(0.42); const u = (az - 0.11) * c - (y + 0.075) * s; const w = (az - 0.11) * s + (y + 0.075) * c; d = smin(d, slab(poly(x, u, pec), w, 0.012 + 0.018 * clamp((0.5 - u) / 0.5)), 0.05);
    const u2 = (az - 0.05) * 0.8 - (y + 0.07) * 0.6; const w2 = (az - 0.05) * 0.6 + (y + 0.07) * 0.8; d = smin(d, slab(poly(x, u2, pelv), w2, 0.012), 0.03);
    const mouth = slab(poly(x, y, [[-0.9, -0.05], [-0.7, -0.045], [-0.62, -0.075], [-0.7, -0.075], [-0.88, -0.072]]), 0, 1) + (az > 0.12 ? 0.2 : 0); d = smax(d, -mouth, 0.015);
    for (let g = 0; g < 5; g++) { const gx = -0.52 + g * 0.045 + y * 0.12; const q = Math.max(Math.abs(x - gx) - 0.006, Math.abs(y - 0.005) - 0.085); if (az > 0.09) d = Math.max(d, -(Math.max(q, 0.0) + (q < 0 ? q : 0))); }
    return d;
  };
  return nets(f, [-1.06, -0.42, -0.72], [1.24, 0.54, 0.72], 0.0145, (p) => [p[0] * 17, 0.5]);
}

/** An anchor hanging from y = 1 (ring) to y = -1 (crown). Arms lie in the xy plane, the stock along z. */
export function anchor() {
  const f = (x, y, z) => {
    const ax = Math.abs(x); let d = cap([x, y, z], [0, 0.72, 0], [0, -0.86, 0], 0.052, 0.082);
    d = Math.min(d, hyp(hyp(x, y - 0.88) - 0.125, z) - 0.03); // ring
    d = smin(d, cap([x, y, z], [0, 0.6, -0.52], [0, 0.6, 0.52], 0.036), 0.03); d = Math.min(d, hyp(x, y - 0.6, Math.abs(z) - 0.54) - 0.07);
    const R = 0.82; const cy = -0.86 + R; const an = Math.atan2(ax, -(y - cy)); const lim = 1.02; const q = Math.min(an, lim); const px = Math.sin(q) * R; const py = cy - Math.cos(q) * R; const th = lerp(0.088, 0.042, q / lim);
    d = smin(d, hyp(ax - px, y - py, z) - th, 0.07); d = smin(d, cap([ax, y, z], [0, -0.84, 0], [0, -0.99, 0], 0.09, 0.02), 0.06);
    // flukes: a palm at the end of each arm
    const e = [Math.sin(lim) * R, cy - Math.cos(lim) * R]; const t = [Math.cos(lim), Math.sin(lim)]; const u = (ax - e[0]) * t[0] + (y - e[1]) * t[1]; const w = -(ax - e[0]) * t[1] + (y - e[1]) * t[0];
    d = smin(d, slab(poly(z, u, [[0, 0.2], [0.05, 0.13], [0.17, -0.16], [0.1, -0.21], [0, -0.17], [-0.1, -0.21], [-0.17, -0.16], [-0.05, 0.13]]), w - 0.02, 0.022), 0.03);
    return d;
  };
  return nets(f, [-0.95, -1.06, -0.66], [0.95, 1.08, 0.66], 0.0185, (p) => [p[1] * 15, 0.5]);
}
/** One chain link, long axis y, about 1 tall. */
export function link() { const f = (x, y, z) => { const q = Math.max(Math.abs(y) - 0.26, 0); return hyp(hyp(x, q) - 0.2, z) - 0.075; }; return nets(f, [-0.34, -0.6, -0.12], [0.34, 0.6, 0.12], 0.028, (p) => [p[1] * 7, 0.5]); }

/** A communications satellite: wings along x, the dish looks to -y. */
export function satellite() {
  const B = new Builder(); B.box([0, 0, 0], [0.62, 0.78, 0.62], [3, 3, 3]); B.box([0, 0.84, 0], [0.5, 0.06, 0.5], [1, 4, 4]);
  for (const s of [-1, 1]) {
    B.tube(0, 0, 0, { nu: 3 }); B.box([s * 0.86, 0, 0], [0.26, 0.035, 0.035]);
    for (let k = 0; k < 4; k++) { const c = 1.12 + 0.62 + k * 1.3; B.box([s * c, 0, 0], [0.61, 0.018, 0.86], [1, 4, 6], (p) => [p[0], p[1] * Math.cos(0.5) - p[2] * Math.sin(0.5), p[1] * Math.sin(0.5) + p[2] * Math.cos(0.5)]); if (k) B.box([s * (c - 0.65), 0, 0], [0.05, 0.03, 0.05]); }
  }
  const dish = (cx, cy, cz, r, tx) => { const n = (x, z) => { const l = hyp(2 * x * 0.32, 1, 2 * z * 0.32); return [2 * x * 0.32 / l, -1 / l, 2 * z * 0.32 / l]; }; B.grid(48, 10, (u, v) => { const t = u * TAU; const q = v * r; const x = Math.cos(t) * q; const z = Math.sin(t) * q; const y = -0.32 * (q * q) / r; const c = Math.cos(tx); const s = Math.sin(tx); return [[cx + x * c - y * s, cy + x * s + y * c, cz + z], n(x / r, z / r), u * 12 + 0.5, v * 4]; }); };
  dish(0, -0.86, 0, 0.98, 0); B.tube(0, 0.001, 0.001); for (const a of [0, TAU / 3, (2 * TAU) / 3]) { const x = Math.cos(a) * 0.8; const z = Math.sin(a) * 0.8; for (let k = 0; k < 14; k++) { const u = k / 13; B.box([x * (1 - u), -1.1 - u * 0.62, z * (1 - u)], [0.022, 0.03, 0.022]); } } B.box([0, -1.76, 0], [0.1, 0.09, 0.1]);
  dish(-0.9, -0.5, 0.66, 0.42, -0.5); dish(0.95, -0.42, 0.62, 0.36, 0.5);
  return B.done();
}

/** The cut cable, seen from the front, as a stepped tunnel: plate k at 1 (scaled by the film), hole radius 1, rim out to 4. */
export function plates() {
  const make = (fn) => { const B = new Builder(); fn(B); return B.done(); };
  const wall = (B, l = 3) => B.tube(0, -2.6, 1, { nu: 96, nv: 1, la: 0, lb: l, inside: true });
  return [
    make((B) => { B.ring(0, 1, 1.34, { la: 0, lb: 3 }); wall(B, 5); B.tube(0, -90, 1.34, { nu: 96, nv: 1, la: 8, lb: 46 }); }), // plastic
    make((B) => { B.ring(0, 1, 4.2, { la: 72, lb: 3 }); wall(B, 8); }), // copper
    make((B) => { B.ring(-0.12, 1, 4.2, { la: 0, lb: 0 }); const rows = [[1.27, 13, 0.26], [1.86, 16, 0.34], [2.6, 17, 0.44], [3.55, 18, 0.55]]; for (const [r, n, q] of rows) for (let k = 0; k < n; k++) { const a = (k / n) * TAU + r; const c = [Math.cos(a) * r, Math.sin(a) * r]; B.ring(0.1, 0, q * 0.94, { nu: 28, lb: 3, at: c }); B.tube(0.1, -0.2, q * 0.94, { nu: 28, at: c }); } wall(B, 6); }), // steel wires
    make((B) => { B.ring(0, 1, 4.2, { la: 0, lb: 5 }); for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + 0.3; const c = [Math.cos(a) * 2.35, Math.sin(a) * 2.35]; B.ring(0.06, 0.24, 0.72, { nu: 40, lb: 2, at: c }); B.ring(0.07, 0, 0.24, { nu: 24, lb: 1, at: c }); } wall(B, 3); }), // glass fibres
  ];
}
/** A hair: radius 1 along z, with the overlapping scales every hair has. */
export function hair(len = 26) {
  const B = new Builder(); const h = (i, j) => { const s = i * 0.75487767 + j * 0.56984029; return s - Math.floor(s); }; const N = 180; // the same edges as scaleOf() in shaders.mjs
  const per = 0.62;
  const edge = (u, k) => { let q = 0; for (const [m, a] of [[5, 0.17], [9, 0.11], [17, 0.055], [31, 0.03]]) q += a * Math.sin(u * TAU * m + h(m, k) * TAU); return q; };
  B.grid(N, Math.round(len * 26), (u, v) => {
    const z = v * len; const g = (zz) => { const k0 = Math.floor(zz / per); let best = 0; let id = k0; for (let k = k0 - 1; k <= k0 + 1; k++) { const e = (k + 1) * per + edge(u, k) * per * 1.25; if (zz <= e) { best = 1 - (e - zz) / (per * 1.35); id = k; break; } } return [best, id]; };
    const [s, id] = g(z); const r = 1 + 0.032 * s; const t = u * TAU; return [[Math.cos(t) * r, Math.sin(t) * r, -z], [Math.cos(t), Math.sin(t), -0.28], id + 0.5, 0.5];
  });
  return B.done();
}
