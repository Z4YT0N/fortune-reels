import { ed } from './_ed.mjs';
ed('js/gl.js', [
  ['still = thin.yx * step(', 'still = smoothstep(.7, 1., thin.yx) * step('],
  ['  // How far a thin row is moved in a drawing: 7 rows along and 29 across in one shutter, each place used once (a lattice). With the soft shutter below,\n  // what is left of the row pattern is under 1 %, for any camera speed between 5 rows back and 13 rows forward in one shutter.\n',
   `  // How far a thin row is moved in a drawing: every place in one row pitch is used once, in the order of a lattice (h1 along, h2 across).
  // The camera also moves the rows inside the shutter, so h1 and h2 are chosen for each frame from its real speed over the picture.
  const hits = (t) => { const c = camera(story(t / BEAT)); const d = c.span / (2 * Math.tan(c.fov / 2)); const cT = Math.cos(c.tilt); const e = [c.t[0] + d * Math.sin(c.turn) * cT, c.t[1] + d * Math.sin(c.tilt), c.t[2] + d * Math.cos(c.turn) * cT]; const f = norm(sub(c.t, e)); const r = norm(cross(f, [0, 1, 0])); const u = cross(r, f); const F = 1 / Math.tan(c.fov / 2); return (X, Y) => { const v = mad(mad(f, r, (X * RW) / RH / F), u, Y / F); if (v[1] > -1e-3) return null; const k = (0.5 - e[1]) / v[1]; return [e[0] + v[0] * k, e[2] + v[2] * k]; }; };
  const WAVES = [[1, 0, 1], [2, 0, 0.7], [3, 0, 0.5], [4, 0, 0.3], [0, 1, 1], [0, 2, 0.5], [0, 3, 0.3], [1, 1, 0.5], [1, -1, 0.5], [2, 1, 0.25], [2, -1, 0.25], [1, 2, 0.25], [1, -2, 0.25]];
  function lattice(t, N, shutter) {
    const a = hits(Math.max(0.2, t - (0.25 * shutter) / FPS)); const b = hits(Math.max(0.2, t - (0.25 * shutter) / FPS) + (0.5 * shutter) / FPS); const xs = [E[1].x, E[G0].x]; const sp = [];
    for (let i = -7; i <= 7; i++) for (const X of [-0.6, 0, 0.6]) { const p = a(X, i / 7.4); const q = b(X, i / 7.4); const p2 = a(X, i / 7.4 + 0.002); if (!p || !q || !p2 || p[0] < xs[0] || p[0] > xs[1] || Math.abs(p[1]) > FIELD.max * DOM.across * 0.5) continue; if ((DOM.pitch * 0.002 * (H / 2)) / Math.max(1e-6, Math.hypot(p2[0] - p[0], 0)) > 26) continue; sp.push([(2 * (q[0] - p[0])) / DOM.pitch, (2 * (q[1] - p[1])) / DOM.across]); }
    if (!sp.length) return [7, 29];
    const leak = (x) => { let c = 0; let s = 0; for (let T = 0; T < N; T++) { const w = 1 - Math.cos((2 * Math.PI * (T + 0.5)) / N); c += w * Math.cos((2 * Math.PI * x * T) / N); s += w * Math.sin((2 * Math.PI * x * T) / N); } return Math.hypot(c, s) / N; };
    const tab = Array.from({ length: N * 8 + 1 }, (_, i) => leak(i / 8)); const L = (x) => tab[Math.round((((x % N) + N) % N) * 8)]; const g = (p, q) => (q ? g(q, p % q) : p); let best = [1e9, 7, 29];
    for (let h1 = 1; h1 < N; h1 += 2) if (g(h1, N) === 1) for (let h2 = 1; h2 < N; h2 += 2) if (h2 !== h1 && g(h2, N) === 1) { let s = 0; for (const [vx, vz] of sp) { let m = 0; for (const [i, j, k] of WAVES) m = Math.max(m, k * L(i * (h1 + vx) + j * (h2 + vz))); s += m * m; } if (s < best[0] - 1e-9) best = [s, h1, h2]; }
    return [best[1], best[2]];
  }
`],
  ['function sample(q, k, N, slot, weight) {', 'function sample(q, k, N, slot, weight, h12) {'],
  ['shift(slot, N, 7) * sm, shift(slot, N, 29) * sm', 'shift(slot, N, h12[0]) * sm, shift(slot, N, h12[1]) * sm'],
  ['step++; // each drawing has its own slice of the shutter', 'step++; const h12 = lattice(t, N, shutter); frame.h12 = h12; // each drawing has its own slice of the shutter'],
  ['1 - Math.cos(2 * Math.PI * j)); if', '1 - Math.cos(2 * Math.PI * j), h12); if'],
]);
