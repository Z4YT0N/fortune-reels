// One button, never cut. A green ball lands on it; every landing sends out a wave, and behind the wave the same button is
// made of the next forty years. Then the button comes off, and under it is what nobody reads. ?art=code|flow picks the
// material of the worlds; everything here is the same in both.
import { clamp, lerp, ease, smooth } from '../engine.js';
import { b, CUE, HITS, DURATION, FPS } from '../timeline.mjs';
import { plates, print, stop } from '../plates.js';
import { Stage } from '../gl.js';

const P = (t, a, z, e = ease.linear) => e(clamp((t - a) / Math.max(1e-6, z - a)));
const CX = 540, CY = 900, R = 62;
const ring = (x, w, k) => (x < 0 ? 0 : Math.exp(-k * x) * Math.sin(w * x)); // what a knock leaves behind

export async function build({ stage, params }) {
  const art = params.get('art') || 'flow'; const { canvas, at } = print(); const S = new Stage(stage, await plates(art), canvas);
  const FX = [0.55, 0.8, 0.7, 1, 0.45, 0.8, 0.8, 0, 0, 0];
  const END = stop().dot; const hits = HITS.map(([q, side, to], i) => ({ t: b(q), x: CX + side * 212, y: CY, to, from: i }));

  // ---- the ball: [t, x, y, height] of every landing, and how high it flies to the next one ------------------------------
  const Z = 2.62; const rows = at.slice(1); const mid = { x: 990 - Math.max(...at.map((r) => r.w)) / 2, y: (at[0].y + at[3].y) / 2 - 8 };
  const onScreen = (x, y) => [540 + (x - mid.x) * Z, 960 + (y - mid.y) * Z];
  const LAND = [
    { t: b(-3), x: CX - 212, y: CY, up: 1250, dip: 300 }, ...hits.map((h, i) => ({ t: h.t, x: h.x, y: h.y, up: [1250, 1250, 620, 620, 1500, 420][i], dip: [300, 300, 260, 260, 420, 60][i] })),
    { t: b(18.7), x: 850, y: 1240, up: 70, dip: 0 }, { t: b(19.4), x: 862, y: 1246, up: 620, dip: -60, to: -520 },
  ];
  const lineT = (i) => [lerp(CUE.mark, CUE.marked, i / 3), lerp(CUE.mark, CUE.marked, (i + 0.8) / 3)];
  const mark = (i, t) => (i ? P(t, ...lineT(i - 1), ease.inOutSine) : 0);
  function ball(t) {
    const inHole = b(21); const [sx, sy] = onScreen(990 + 26, rows[0].y - 9);
    if (t < inHole) { let i = 0; while (i < LAND.length - 2 && t >= LAND[i + 1].t) i++; const a = LAND[i], z = LAND[i + 1] || a;
      if (i >= LAND.length - 2 && t >= LAND[LAND.length - 1].t) { const c = LAND[LAND.length - 1]; const u = P(t, c.t, inHole); return [lerp(c.x, 540, smooth(u)), lerp(c.y, 960, smooth(u)) + c.dip * 4 * u * (1 - u), c.up * 4 * u * (1 - u) + c.to * u * u, R]; }
      const u = P(t, a.t, z.t); return [lerp(a.x, z.x, u), lerp(a.y, z.y, u) + a.dip * 4 * u * (1 - u), a.up * 4 * u * (1 - u), R]; }
    if (t < CUE.read) { // it rolls ahead of the print, then goes to the first line
      const u = P(t, b(25.4), CUE.read, ease.inOutCubic); const k = P(t, inHole, b(23), ease.outCubic); const x = 540 + 150 * Math.sin((t - inHole) * 2.3) * k; const y = lerp(960, 1290, k); return [lerp(x, sx, u), lerp(y, sy, u), lerp(-520, 0, k) + 90 * 4 * u * (1 - u), lerp(R, 44, u)]; }
    if (t < CUE.jump) {
      for (let i = 0; i < 3; i++) { const [a, z] = lineT(i); const r = rows[i]; const [x1, y1] = onScreen(r.x + 9, r.y - 9); const [x0] = onScreen(r.x - r.w - 9, r.y); const next = i < 2 ? lineT(i + 1)[0] : CUE.jump;
        if (t < a) { const u = P(t, CUE.read, a, ease.inOutSine); return [lerp(sx, x1, u), y1, 0, 44]; } if (t <= z) return [lerp(x1, x0, P(t, a, z, ease.inOutSine)), y1, 0, 44];
        if (t < next) { if (i === 2) return [x0, y1, 0, 44]; const [n1, m1] = onScreen(rows[i + 1].x + 9, rows[i + 1].y - 9); const u = P(t, z, next); return [lerp(x0, n1, smooth(u)), lerp(y1, m1, smooth(u)), 260 * 4 * u * (1 - u), 44]; } } }
    const [ex, ey] = [onScreen(rows[2].x - rows[2].w - 9, 0)[0], onScreen(0, rows[2].y - 9)[1]]; const DOT = END;
    if (t < CUE.agreed) { const u = P(t, CUE.jump, CUE.agreed); return [lerp(ex, 540, u), lerp(ey, 900, u) + 160 * 4 * u * (1 - u), 1150 * 4 * u * (1 - u), lerp(44, R, u)]; }
    if (t < b(36.5)) { const u = P(t, CUE.agreed, b(36.5)); return [lerp(540, DOT[0], u), lerp(900, DOT[1] - DOT[2], u), 620 * 4 * u * (1 - u), lerp(R, DOT[2], u)]; } // and lies down as the full stop
    if (t < CUE.leap) { const x = t - b(36.5); return [DOT[0], DOT[1] - DOT[2], 46 * Math.abs(Math.sin(x * 9)) * Math.exp(-x * 5), DOT[2]]; }
    const u = P(t, CUE.leap, CUE.logo); return [lerp(DOT[0], 540, u), lerp(DOT[1] - DOT[2], 782, u) + 200 * 4 * u * (1 - u), 1250 * 4 * u * (1 - u), lerp(DOT[2], R, u) * (1 - P(t, CUE.logo, CUE.logo + 0.1, ease.inQuad))];
  }

  // ---- waves ----------------------------------------------------------------------------------------------------------------
  const WAVES = [...hits.map((h) => ({ t: h.t, x: h.x, y: h.y, from: h.from, to: h.to })), { t: CUE.agreed, x: 540, y: 900, from: 100, to: 7 }, { t: CUE.logo, x: 540, y: 782, from: 7, to: 8 }];
  const knock = (t) => { let x = 0, y = 0, z = 0; for (const h of WAVES) { const s = t - h.t; if (s < 0 || s > 2.5) continue; const k = h.t === CUE.agreed || h.t === CUE.logo ? 0.6 : 1; y += k * (h.x === 540 ? 0.25 : Math.sign(h.x - 540)) * 0.052 * ring(s, 9, 3.2); x += k * 0.03 * ring(s, 8, 3.2); z -= k * 0.03 * ring(s, 11, 4.5); } return [x, y, z]; };

  // the print runs under the camera, then stops at clause 47 with no jump in its speed
  const V = 2300, T0 = CUE.brake, T1 = CUE.read; const runY = (t) => mid.y - (t < T0 ? V * (T1 - T0) / 3 + V * (T0 - t) : (V * (T1 - T0) / 3) * Math.pow(1 - P(t, T0, T1), 3));

  function state(t) {
    let w = null; for (const v of WAVES) if (t >= v.t) w = v;
    const s = w ? t - w.t : 0; const grow = w ? 2300 * ease.outQuad(clamp(s / 0.72)) : 0; const live = w ? clamp(1 - s / 0.62) : 0;
    const [kx, ky, kz] = knock(t); const calm = 1 - P(t, CUE.lift, CUE.in, ease.inOutSine); const end = P(t, CUE.agreed, CUE.agreed + 0.4);
    const rx = (0.05 * Math.sin(t * 0.9 + 0.6) + kx) * calm + 0.02 * Math.sin(t * 1.1) * end; const ry = (0.075 * Math.sin(t * 0.7 + 2.2) + ky) * calm + 0.03 * Math.sin(t * 0.8 + 1) * end;
    const dive = t < CUE.agreed ? P(t, CUE.dive, CUE.in, ease.inCubic) : 0; const zoom = (1.0 + 0.012 * Math.sin(t * 0.8) + kz) * Math.exp(Math.log(10) * dive);
    // the button gives way under the ball, leans to that side, and springs back
    let press = 0, bx = 0, by = 0; for (const h of hits) { const q = t - h.t; if (q < -0.02 || q > 1.2) continue; const k = q < 0 ? 0 : Math.exp(-q * 7) * Math.cos(q * 17); press += k; by += Math.sign(h.x - 540) * 0.085 * k; }
    const up = P(t, CUE.lift, CUE.lift + b(1.7), ease.inCubic); const shake = t > b(18.2) && t < CUE.lift ? P(t, b(18.2), CUE.lift) : 0; const jig = shake * Math.sin(t * 95) * 5;
    const top = 26 - 20 * press + shake * 14 + up * 2700; const hole = t >= CUE.lift - b(0.6) ? 1 : 0;
    let ids = w ? [w.from, w.to] : [0, 0]; let r = grow; let wave = live * 46; let x = w ? w.x : 0, y = w ? w.y : 0; if (t >= CUE.in && t < CUE.agreed) { ids = [100, 100]; wave = 0; }
    const pitch = lerp(0.98, 0, P(t, b(24.4), b(27.2), ease.inOutCubic)); const near = P(t, b(24.6), CUE.read, ease.inOutCubic); const rest = t > CUE.read ? 0.02 * (t - CUE.read) : 0;
    const B = ball(t); const flat = t > CUE.in && t < CUE.read ? 1 - P(t, b(25.4), b(27.2)) : 0;
    return {
      uCam: [rx, ry, zoom, 2600], uBtn: [top, bx - up * 0.95, by + jig * 0.0016, 26], uOff: [jig, -up * 380, hole, live * live * 0.9], uWave: [x, y, r, wave], uId: ids, uBall: B,
      uSh: [lerp(0.34, 0.05, flat), lerp(0.46, 0.1, flat) , lerp(1, 0.45, flat), 0.78 * (B[2] < -1 ? 0 : 1)],
      uPap: [lerp(540, mid.x, near), runY(t), lerp(0.92, Z, near) * (1 + rest * 0), pitch], uMk: at.map((q, i) => [q.x, q.y, q.w, mark(i, t)]),
    };
  }

  const KQ = Number(params.get('k') || (params.has('debug') ? 4 : 0));
  return (t) => {
    const a = ball(t - 0.25 / FPS), z = ball(t + 0.25 / FPS); const px = (q) => { const s = 2600 / Math.max(200, 2600 - q[2]); return [CX + (q[0] - CX) * s, CY + (q[1] - CY) * s]; }; const [p, q] = [px(a), px(z)];
    const fast = t > CUE.lift && t < CUE.read || WAVES.some((w) => t > w.t - 0.02 && t < w.t + 0.4); const K = KQ || Math.min(32, Math.max(t > CUE.lift && t < CUE.in + 0.1 ? 32 : fast ? 20 : 10, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 5)));
    S.draw(Array.from({ length: K }, (_, k) => state(clamp(t + ((k + 0.5) / K - 0.5) * (0.5 / FPS), 0, DURATION))), FX);
  };
}
