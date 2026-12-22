// A small real 3D space for sheets of paper-thick interface: one camera, extruded shapes on canvas, and DOM text laid
// on the same planes. World: x right, y towards the viewer on a sheet, z up. Everything is a pure function of its input.
const DEG = Math.PI / 180;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const f4 = (v) => (Math.abs(v) < 1e-7 ? 0 : +v.toFixed(7));

/** th: pitch (0 = looking straight at the sheet), ph: yaw, s: zoom, tx/ty/tz: the point that sits at cx/cy. */
export function camera({ th = 0, ph = 0, s = 1, tx = 0, ty = 0, tz = 0, cx = 540, cy = 960, D = 1750 }) {
  const c = Math.cos(th * DEG); const n = Math.sin(th * DEG); const C = Math.cos(ph * DEG); const N = Math.sin(ph * DEG);
  const dir = (x, y, z) => { const a = x * C - y * N; const e = x * N + y * C; return [a * s, (e * c - z * n) * s, (e * n + z * c) * s]; };
  const p = (x, y, z) => { const [X, Y, Z] = dir(x - tx, y - ty, z - tz); const w = Math.max(0.06, 1 - Z / D); return [cx + X / w, cy + Y / w, s / w, 1 - Z / D]; };
  const col = (v, w0) => { const w = w0 - v[2] / D; return [v[0] + cx * w, v[1] + cy * w, 0, w]; };
  return {
    th, ph, s, N, C, n, c, p,
    /** depth order of a point on a sheet: bigger is nearer */
    near: (x, y) => x * N + y * C,
    /** CSS matrix for an element whose x axis is U, y axis V and top left corner o. */
    css(o, U = [1, 0, 0], V = [0, 1, 0]) {
      const O = col(dir(o[0] - tx, o[1] - ty, o[2] - tz), 1); const u = col(dir(...U), 0); const v = col(dir(...V), 0);
      return `matrix3d(${[...u, ...v, 0, 0, 1, 0, ...O].map(f4).join(',')})`;
    },
    /** 2D affine that matches the space around one point: for glyphs and soft lights on canvas. */
    local(x, y, z) { const o = p(x, y, z); const u = p(x + 4, y, z); const v = p(x, y + 4, z); return [(u[0] - o[0]) / 4, (u[1] - o[1]) / 4, (v[0] - o[0]) / 4, (v[1] - o[1]) / 4, o[0], o[1]]; },
  };
}

/** Rounded rectangle as a clockwise polygon around x, y. */
export function rrect(w, h, r, x = 0, y = 0, n = 7) {
  r = Math.min(r, w / 2, h / 2);
  const out = [];
  [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].forEach(([a, e, d]) => {
    for (let i = 0; i <= n; i++) { const q = (d + (90 * i) / n) * DEG; out.push([x + a * (w / 2 - r) + r * Math.cos(q), y + e * (h / 2 - r) + r * Math.sin(q)]); }
  });
  return out;
}
export const disc = (x, y, r, n = 28) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });

const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const cache = new Map();
const rgb = (h) => { let v = cache.get(h); if (!v) cache.set(h, (v = hex(h))); return v; };
export const mix = (a, z, q) => { const A = Array.isArray(a) ? a : rgb(a); const Z = Array.isArray(z) ? z : rgb(z); return A.map((v, i) => v + (Z[i] - v) * q); };
export const css = (c, a = 1) => (typeof c === 'string' && a === 1 ? c : `rgba(${(Array.isArray(c) ? c : rgb(c)).map((v) => Math.round(v)).join(',')},${a.toFixed(3)})`);

export function trace(g, cam, pts, z) { pts.forEach(([x, y], i) => { const q = cam.p(x, y, z); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); }

/** Extrude a clockwise polygon from z0 to z1. walls: [dark, light]; holes are polygons that go right through. */
export function extrude(g, cam, pts, z0, z1, top, walls, holes = []) {
  const side = (poly, inner) => {
    const T = poly.map(([x, y]) => cam.p(x, y, z1)); const B = poly.map(([x, y]) => cam.p(x, y, z0));
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length;
      const [a, e, h, k] = [T[i], T[j], B[j], B[i]];
      const area = a[0] * e[1] - e[0] * a[1] + e[0] * h[1] - h[0] * e[1] + h[0] * k[1] - k[0] * h[1] + k[0] * a[1] - a[0] * k[1];
      if (inner ? area <= 0 : area >= 0) continue;
      const dx = poly[j][0] - poly[i][0]; const dy = poly[j][1] - poly[i][1]; const L = Math.hypot(dx, dy) || 1;
      const nx = (dy / L) * cam.C + (dx / L) * cam.N; // the wall's normal, seen from the camera: light comes from the left
      const q = 0.5 - 0.5 * (inner ? -nx : nx);
      const c = css(mix(walls[0], walls[1], inner ? q * 0.7 : q));
      g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(e[0], e[1]); g.lineTo(h[0], h[1]); g.lineTo(k[0], k[1]); g.closePath(); g.fill(); g.stroke();
    }
  };
  holes.forEach((q) => side(q, true));
  side(pts, false);
  g.fillStyle = top; g.beginPath(); trace(g, cam, pts, z1); holes.forEach((q) => trace(g, cam, q, z1)); g.fill('evenodd');
}

/** Soft light or shadow that lies on a sheet. */
export function pool(g, cam, x, y, z, r, color, a) {
  if (a <= 0.004) return;
  g.save(); g.transform(...cam.local(x, y, z));
  const s = g.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [q, k] of [[0, 1], [0.25, 0.8], [0.5, 0.42], [0.75, 0.12], [1, 0]]) s.addColorStop(q, css(color, a * k));
  g.fillStyle = s; g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.fill(); g.restore();
}

/** A light that runs once around the edge of a polygon: p 0..1 along the way, o its strength. */
export function runner(g, cam, pts, z, p, o, color, width = 7) {
  if (o <= 0.01) return;
  const n = pts.length; const len = pts.map((q, i) => Math.hypot(pts[(i + 1) % n][0] - q[0], pts[(i + 1) % n][1] - q[1])); const L = len.reduce((a, v) => a + v, 0);
  const at = (d) => { d = ((d % L) + L) % L; let i = 0; while (d > len[i] && i < n - 1) { d -= len[i]; i++; } const q = pts[i]; const e = pts[(i + 1) % n]; const k = len[i] ? d / len[i] : 0; return cam.p(q[0] + (e[0] - q[0]) * k, q[1] + (e[1] - q[1]) * k, z); };
  const N = 60; g.lineCap = 'butt';
  let a = at((p - 0.34) * L);
  for (let i = 1; i <= N; i++) { const e = at((p - 0.34 + (0.34 * i) / N) * L); const k = i / N; g.strokeStyle = css(mix(color, '#ffffff', clamp01((k - 0.85) / 0.15)), o * k * k); g.lineWidth = width * e[2] * (0.5 + 0.5 * k); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(e[0] + (e[0] - a[0]) * 0.12, e[1] + (e[1] - a[1]) * 0.12); g.stroke(); a = e; }
}
