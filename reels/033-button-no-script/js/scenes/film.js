// One button, never cut, and no script. A green ball lands on it; every landing sends out a wave, and behind the wave the same
// button is made of a later year. After 2025 the wave leaves our mark, the ball comes out of it, and lands in 1985 again.
import { clamp, lerp, ease } from '../engine.js';
import { b, CUE, HITS, DURATION, BEATS, FPS } from '../timeline.mjs';
import { plates, print } from '../plates.js';
import { Stage } from '../gl.js';

const P = (t, a, z, e = ease.linear) => e(clamp((t - a) / Math.max(1e-6, z - a)));
const CX = 540, CY = 900, R = 62; const TURN = 2 * Math.PI / DURATION; // every sway is a whole number of turns: the loop has no seam
const ring = (x, w, k) => (x < 0 ? 0 : Math.exp(-k * x) * Math.sin(w * x)); // what a knock leaves behind

export async function build({ stage, params }) {
  const S = new Stage(stage, await plates(params.get('art') || 'flow'), print());
  const FX = [0.55, 0.8, 0.7, 1, 0.45, 0.8, 0.8, 0, 0, 0];
  const one = HITS.map(([q, side, to], i) => ({ t: b(q), x: CX + side * 212, to, from: HITS[(i + HITS.length - 1) % HITS.length][2] }));
  const hits = [-1, 0].flatMap((c) => one.map((h) => ({ ...h, t: h.t + c * DURATION }))); // the round before this one still rings at 0

  const UP = { 3: 1250, 6: 1250, 9: 620, 11: 620, 13: 1500, 21: 1180 }, DIP = { 3: 300, 6: 300, 9: 260, 11: 260, 13: 420, 21: 300 };
  function ball(t) {
    if (t >= CUE.logo && t < CUE.out) return [CX, CY, 0, R * (1 - P(t, CUE.logo, CUE.logo + 0.1, ease.inQuad))];
    if (t >= CUE.out && t < CUE.again) { const u = P(t, CUE.out, CUE.again); return [CX, CY + 130 * 4 * u * (1 - u), 900 * 4 * u * (1 - u), R * P(t, CUE.out, CUE.out + 0.14, ease.outCubic)]; }
    let i = hits.length - 1; while (hits[i].t > t) i--; const a = hits[i], z = hits[i + 1] || { ...one[0], t: one[0].t + DURATION }; const q = Math.round((a.t % DURATION + DURATION) % DURATION / b(1));
    const u = P(t, a.t, z.t); return [lerp(a.x, z.x, u), CY + DIP[q] * 4 * u * (1 - u), UP[q] * 4 * u * (1 - u), R];
  }
  const knock = (t) => { let x = 0, y = 0, z = 0; for (const h of hits) { const s = t - h.t; if (s < 0 || s > 2.5) continue; const k = h.x === CX ? 0.6 : 1; y += k * (h.x === CX ? 0.25 : Math.sign(h.x - CX)) * 0.052 * ring(s, 9, 3.2); x += k * 0.03 * ring(s, 8, 3.2); z -= k * 0.03 * ring(s, 11, 4.5); } return [x, y, z]; };

  function state(t) {
    let w = hits[0]; for (const v of hits) if (t >= v.t) w = v;
    const s = t - w.t; const live = clamp(1 - s / 0.62); const [kx, ky, kz] = knock(t);
    let press = 0, bx = 0, by = 0; for (const h of hits) { const q = t - h.t; if (q < 0 || q > 1.2) continue; const k = Math.exp(-q * 7) * Math.cos(q * 17); press += k; by += Math.sign(h.x - CX) * 0.085 * k; bx += h.x === CX ? 0.05 * k : 0; }
    const B = ball(t);
    return {
      uCam: [0.05 * Math.sin(2 * TURN * t + 0.6) + kx, 0.075 * Math.sin(TURN * t + 2.2) + ky, 1 + 0.012 * Math.sin(TURN * t) + kz, 2600],
      uBtn: [26 - 20 * press, bx, by, 26], uOff: [0, 0, 0, live * live * 0.9], uWave: [w.x, CY, 2300 * ease.outQuad(clamp(s / 0.72)), live * 46], uId: [w.from, w.to], uBall: B,
      uSh: [0.34, 0.46, 1, 0.78], uPap: [540, 0, 1, 0], uMk: [0, 0, 0, 0].map(() => [0, 0, 0, 0]),
    };
  }

  const KQ = Number(params.get('k') || (params.has('debug') ? 4 : 0));
  return (t) => {
    const px = (q) => { const s = 2600 / Math.max(200, 2600 - q[2]); return [CX + (q[0] - CX) * s, CY + (q[1] - CY) * s]; }; const p = px(ball(t - 0.25 / FPS)), q = px(ball(t + 0.25 / FPS));
    const fast = hits.some((w) => t > w.t - 0.02 && t < w.t + 0.4); const K = KQ || Math.min(32, Math.max(fast ? 20 : 10, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 5)));
    S.draw(Array.from({ length: K }, (_, k) => state(t + ((k + 0.5) / K - 0.5) * (0.5 / FPS))), FX);
  };
}
