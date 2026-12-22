import { E, G0, DOM, FIELD, camera, story, layout } from "../js/world.mjs"; import { BEAT, FPS, H } from "../js/timeline.mjs"; layout(458); const RW=1080,RH=1920; const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=(a)=>{const l=Math.hypot(...a)||1;return a.map((x)=>x/l)},mad=(a,b,k)=>a.map((x,i)=>x+b[i]*k);
  // How far a thin row is moved in a drawing: h1 rows along and h2 dominoes across in one shutter, folded back into one pitch. The camera moves the rows
  // too, so h1 and h2 are chosen for each frame from its real speed over the picture: every overtone of the row pattern must run through at least two
  // whole turns, and then the soft shutter leaves nothing of it.
  const hits = (t) => { const c = camera(story(t / BEAT)); const d = c.span / (2 * Math.tan(c.fov / 2)); const cT = Math.cos(c.tilt); const e = [c.t[0] + d * Math.sin(c.turn) * cT, c.t[1] + d * Math.sin(c.tilt), c.t[2] + d * Math.cos(c.turn) * cT]; const f = norm(sub(c.t, e)); const r = norm(cross(f, [0, 1, 0])); const u = cross(r, f); const F = 1 / Math.tan(c.fov / 2); return (X, Y) => { const v = mad(mad(f, r, (X * RW) / RH / F), u, Y / F); if (v[1] > -1e-3) return null; const k = (0.5 - e[1]) / v[1]; return [e[0] + v[0] * k, e[2] + v[2] * k]; }; };
  const WAVES = []; for (let i = 0; i <= 40; i++) for (let j = -3; j <= 3; j++) if (i + Math.abs(j) > 0 && (i > 0 || j > 0) && i * Math.abs(j) <= 12) WAVES.push([i, j, 1 / (Math.max(1, i) ** 0.7 * Math.max(1, 2 * Math.abs(j)))]);
  function lattice(t, N, shutter) {
    const a = hits(Math.max(0.2, t - (0.25 * shutter) / FPS)); const b = hits(Math.max(0.2, t - (0.25 * shutter) / FPS) + (0.5 * shutter) / FPS); const xs = [E[1].x, E[G0].x]; const sp = [];
    for (let i = -7; i <= 7; i++) for (const X of [-0.6, 0, 0.6]) { const p = a(X, i / 7.4); const q = b(X, i / 7.4); const p2 = a(X, i / 7.4 + 0.002); if (!p || !q || !p2 || p[0] < xs[0] || p[0] > xs[1] || Math.abs(p[1]) > FIELD.max * DOM.across * 0.5) continue; if ((DOM.pitch * 0.002 * (H / 2)) / Math.max(1e-6, Math.hypot(p2[0] - p[0], 0)) > 26) continue; sp.push([(2 * (q[0] - p[0])) / DOM.pitch, (2 * (q[1] - p[1])) / DOM.across]); }
    if (!sp.length) return [7, 29];
    const leak = (x) => { let c = 0; let s = 0; for (let T = 0; T < N; T++) { const w = 1 - Math.cos((2 * Math.PI * (T + 0.5)) / N); c += w * Math.cos((2 * Math.PI * x * T) / N); s += w * Math.sin((2 * Math.PI * x * T) / N); } return Math.hypot(c, s) / N; };
    const tab = Array.from({ length: N * 16 + 1 }, (_, i) => leak(i / 16)); const L = (x) => tab[Math.round((((x % N) + N) % N) * 16)];
    const cost = (h1, h2, all) => { let sum = 0; for (const [vx, vz] of sp) for (const [i, j, k] of WAVES) if (all || j === 0) sum += (k * L(i * (vx - h1) + j * (vz - h2))) ** 2; return sum + 1e-4 * sp.length * (Math.abs(h1) + 0.2 * Math.abs(h2)); };
    let best = [1e9, 7, 29]; for (let h = -24; h <= 24; h += 0.0625) { const c = cost(h, 0, false); if (c < best[0]) best = [c, h, 0]; }
    best[0] = 1e9; for (let h = -N / 2; h <= N / 2; h += 0.5) { const c = cost(best[1], h, true); if (c < best[0]) best = [c, best[1], h]; }
    return [best[1], best[2], best[0]/sp.length, sp.length, Math.min(...sp.map(p=>p[0])), Math.max(...sp.map(p=>p[0]))];
  }

for (const [t,N] of Array.from({length:36},(_,i)=>[+(18.8+i/30).toFixed(4),96])) { const t0=performance.now(); console.log(t,N,lattice(t,N,.62).map(x=>+(+x).toFixed(4)).join("  "), (performance.now()-t0).toFixed(0)+"ms"); }