// The film's traffic, computed once: node tools/sim.mjs  ->  data/sim.json (positions, speeds, every 0.1 s)
//
// 21 cars on a closed single-lane road of 245 m, all of them driven by the same published car-following model
// ("OV-FTL": Cui, Seibold, Stern, Work, IEEE IV 2017). They start evenly spaced at the same speed. There is no noise.
// At TAP one car brakes for one second; everything that follows is the model. At ~90 s a 22nd car joins from the
// ramp. It runs FollowerStopper, the controller of the ring-road experiment (Stern et al. 2018, eq. 1-2), first a
// little slower than the others, then back up to the speed they all could have.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const road = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/road.json'), 'utf8'));
export const L = road.L, CAR = 4.5, N = 21, DT = 0.02, T = 260;
const M = { vm: 9.75, d0: 2.5, al: 0.5, be: 12 };
export const V = (g) => M.vm * (Math.tanh(g / M.d0 - 2) + Math.tanh(2)) / (1 + Math.tanh(2));
export const TAP = 20;
const mod = (a) => ((a % L) + L) % L;
export const VEQ = V(L / (N + 1) - CAR);
/** kind: 'code' (FollowerStopper), 'human' (a 22nd ordinary driver), null (nobody joins). */
export function simulate({ kind = 'code', s0 = 0, sm = 0, from = 86, minGap = 14.2, tap = true } = {}) {
  let x = [], v = [], id = []; const v0 = V(L / N - CAR);
  for (let i = 0; i < N; i++) { x.push(s0 + (i * L) / N); v.push(v0); id.push(i); }
  const rec = []; let av = -1; let join = null;
  for (let k = 0; k * DT <= T + 1e-9; k++) {
    const t = k * DT; const n = x.length;
    if (k % 5 === 0) { const r = { t, x: new Array(N + 1).fill(null), v: new Array(N + 1).fill(0) }; id.forEach((c, i) => { r.x[c] = x[i]; r.v[c] = v[i]; }); rec.push(r); }
    if (kind && av < 0 && t >= from) { // join when a wide enough gap stands at the end of the ramp
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; const g = mod(x[j] - x[i]); const at = mod(sm - x[i]); if (g >= minGap && Math.abs(at - g * 0.5) < 0.12) { x.splice(i + 1, 0, x[i] + at); v.splice(i + 1, 0, (v[i] + v[j]) / 2); id.splice(i + 1, 0, N); av = i + 1; join = { t, gap: g, behind: id[i], ahead: id[(i + 2) % (n + 1)], v: v[i + 1] }; break; } }
      if (av >= 0) { const r = rec[rec.length - 1]; if (Math.abs(r.t - t) < 1e-9) { r.x[N] = x[av]; r.v[N] = v[av]; } }
    }
    const m = x.length; const a = new Array(m);
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m; const g = mod(x[j] - x[i]) - CAR; const dv = v[j] - v[i];
      if (i === av && kind === 'code') {
        const s = t - join.t; const U = VEQ * (s < 35 ? 0.75 : 0.75 + 0.22 * Math.min(1, (s - 35) / 40));
        const c = Math.min(dv, 0) ** 2 / 2; const d1 = 4.5 + c / 1.5, d2 = 5.25 + c / 1, d3 = 6 + c / 0.5; const vl = Math.min(Math.max(v[j], 0), U);
        const cmd = g <= d1 ? 0 : g <= d2 ? (vl * (g - d1)) / (d2 - d1) : g <= d3 ? vl + ((U - vl) * (g - d2)) / (d3 - d2) : U;
        a[i] = Math.max(-3, Math.min(1.5, (cmd - v[i]) / 0.6));
      } else a[i] = Math.max(-6, Math.min(3, M.al * (V(g) - v[i]) + (M.be * dv) / (g * g)));
      if (tap && id[i] === 0 && t >= TAP && t < TAP + 1) a[i] = -2.5;
    }
    for (let i = 0; i < m; i++) { v[i] = Math.max(0, v[i] + a[i] * DT); x[i] += v[i] * DT; }
  }
  return { rec, join, v0 };
}
export const stats = (rec, a, z) => { const r = rec.filter((q) => q.t >= a && q.t <= z); const f = (g) => r.reduce((s, q) => s + g(q), 0) / r.length; const live = (q) => q.v.filter((_, i) => q.x[i] !== null); return { mean: f((q) => live(q).reduce((s, w) => s + w, 0) / live(q).length), spread: f((q) => { const w = live(q); return Math.max(...w) - Math.min(...w); }), low: Math.min(...r.map((q) => Math.min(...live(q)))) }; };
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s0 = Number(process.argv[2] ?? 0); const sm = road.slipS ?? 111;
  const R = simulate({ s0, sm }); const f = (q) => `${q.mean.toFixed(2)} m/s, spread ${q.spread.toFixed(2)}, slowest ${q.low.toFixed(2)}`;
  console.log('start speed', R.v0.toFixed(2), 'equal-spacing speed with 22', VEQ.toFixed(2), 'joined', JSON.stringify(R.join));
  console.log('jam, 21 cars, 76-88 s   ', f(stats(R.rec, 76, 88))); console.log('22 with code, 200-260 s ', f(stats(R.rec, 200, 260)));
  console.log('22 with a human, 200-260', f(stats(simulate({ s0, sm, kind: 'human' }).rec, 200, 260))); console.log('nobody joins, 200-260   ', f(stats(simulate({ s0, sm, kind: null }).rec, 200, 260))); console.log('nobody brakes, 200-260  ', f(stats(simulate({ s0, sm, kind: null, tap: false }).rec, 200, 260)));
  const line = []; for (const q of R.rec) if (Math.abs(q.t % 4) < 0.01) { let b = 0; q.v.forEach((w, i) => { if (q.x[i] !== null && w < q.v[b]) b = i; }); line.push(`${q.t.toFixed(0)}:${mod(q.x[b]).toFixed(0)}m/${q.v[b].toFixed(1)}`); } console.log('slowest car (place/speed)', line.join(' '));
  let g = 99; for (const q of R.rec) { const p = q.x.filter((w) => w !== null).map(mod).sort((a, b) => a - b); p.forEach((w, i) => { g = Math.min(g, mod(p[(i + 1) % p.length] - w)); }); } console.log('closest two cars, centre to centre', g.toFixed(2), 'm');
  fs.writeFileSync(path.join(ROOT, 'data/sim.json'), JSON.stringify({ L, N, step: 0.1, tap: TAP, join: R.join, s0, x: R.rec.map((q) => q.x.map((w) => (w === null ? null : +w.toFixed(3)))), v: R.rec.map((q) => q.v.map((w) => +w.toFixed(3))) }));
}
