// One room, one window, never cut. The sun comes through the glass and writes the script on the floor; the slats flick shut to turn
// the page; a heat camera sweeps over the same floor and shows what the eye does not see.
import { clamp, lerp, ease } from '../engine.js';
import { W, H, CUE, DURATION, FPS, said } from '../timeline.mjs';
import { pages, ends, KEYS, TX } from '../pages.js';
import { Stage, WIN } from '../gl.js';

const P = (t, a, z, e = ease.linear) => e(clamp((t - a) / Math.max(1e-6, z - a)));
const CLEAR = [0.80, 0.82, 0.815, 0.70], HD = [0.150, 0.182, 0.196, 0.27], DS = [0.268, 0.302, 0.315, 0.22]; // tint, heat (HD Grey T 18 / 27, DS Grey T 30 / 22)
const inQ = ease.inOutCubic;

// ---- pages: [time, side (0 both, 1 right, -1 left), page, times of the lines] -----------------------------------------------------------
const C = CUE; const FLIP = [
  [-1, 0, 'hook', [-1, said('hook', 1.1), said('hook', 1.6)]], [C.light - 0.06, 0, 'light', [C.light - 0.1, said('light', 3.2)]], [C.heat - 0.22, 0, 'heat', [C.heat - 0.3, C.number - 0.04]],
  [C.bar - 0.06, 1, 'l18', [C.dark, said('dark', 8.0)]], [C.dark27 - 0.14, 1, 'h27', [C.dark27 - 0.2, C.dark27 - 0.1]],
  [C.bar - 0.06, -1, '', []], [C.paler, -1, 'l30', [C.paler, C.paler30]], [C.paler22 - 0.14, -1, 'h22', [C.paler22 - 0.2, C.paler22 - 0.1]],
  [C.so - 0.12, 0, 'so', [C.dim - 0.1, C.more - 0.12]], [C.line - 0.12, 0, 'line', [C.line - 0.1, C.line2 - 0.04]], [C.ask - 0.12, 0, 'ask', [said('ask', 23.2), C.ask2 - 0.1]],
  [C.apart - 0.18, 0, 'factory', [C.apart - 0.1, said('made', 29.1)]], [C.glass - 0.12, 0, 'glass', [C.glass - 0.1, said('made', 31.1)]], [C.write - 0.32, 0, 'write', [C.write - 0.24, C.word - 0.06, C.word + 0.22]],
];
const of = (t, i) => { let r = FLIP[0]; for (const f of FLIP) if (t >= f[0] && (f[1] === 0 || f[1] === (i ? -1 : 1))) r = f; return r; };
function slat(t, i) {
  let o = 1; for (const f of FLIP) { if (f[0] < 0 || (f[1] !== 0 && f[1] !== (i ? -1 : 1))) continue; const q = t - f[0]; if (f[2] === '' ? q > 0 && t < C.paler : false) o = 0; o = Math.min(o, q < -0.15 ? 1 : q < 0 ? 1 - ease.inQuad((q + 0.15) / 0.15) : q < 0.03 ? 0 : P(q, 0.03, 0.36, ease.outCubic)); } return o;
}
const row = (t, i) => { const [, , key, at] = of(t, i); if (!key) return 0; const e = ends(key); let v = 0; at.forEach((a, k) => { v = lerp(v, e[k], P(t, a, a + 0.22, ease.outQuad)); }); return v; };

// ---- the glass: [time, side, below, above, start of the run, end of the run] -------------------------------------------------------------
const FILM = [[-1, 0, CLEAR, HD, C.tint, C.tint + 0.62], [C.light - 0.06, 0, CLEAR, HD, C.lightDark, C.lightDark + 0.6], [C.bar - 0.06, 1, HD, HD, 0, 1], [C.bar - 0.06, -1, DS, DS, 0, 1], [C.so - 0.12, 0, HD, HD, 0, 1], [C.line - 0.12, 0, CLEAR, CLEAR, 0, 1], [C.ask - 0.12, 0, DS, DS, 0, 1]];
function pane(t, i) { let r = FILM[0]; for (const f of FILM) if (t >= f[0] && (f[1] === 0 || f[1] === (i ? -1 : 1))) r = f; return [r[2], r[3], lerp(WIN.y1 + 0.05, WIN.y0 - 0.05, P(t, r[4], r[5], ease.inOutQuad))]; }

// ---- the heat camera: [on, off, sides, centre] ---------------------------------------------------------------------------------------------
const FAR = 40; const HEAT = [[C.cooler - 0.04, C.light - 0.34, 0, [0, 0, 1.7]], [C.heat, C.bar - 0.36, 0, [0, 0, 1.7]], [C.dark27 - 0.1, C.so - 0.42, 1, [0.62, 0, 1.6]], [C.paler22 - 0.1, C.so - 0.42, -1, [-0.62, 0, 1.6]], [C.more, C.line - 0.42, 0, [0, 0, 2.0]], [C.line2 - 0.1, C.ask - 0.42, 0, [0, 0, FAR]]];
function heat(t, i) {
  for (const [a, z, s, c] of HEAT) if (t >= a && t < z + 0.75 && (s === 0 || s === (i ? -1 : 1))) {
    const r = c[2] === FAR ? FAR - lerp(4.6, 1.56, P(t, a, a + 0.45, ease.outCubic)) : 9.5 * P(t, a, a + 0.95, ease.inOutQuad) + 0.02; const e = t > z ? 9.6 * P(t, z, z + 0.6, ease.inOutQuad) + 0.02 : 0;
    return e > 9.4 ? [[0, 0, 0, 0], [0, 0, 0, 0]] : [[...c, r], [c[0], 0, Math.min(c[2], 2), e]];
  } return [[0, 0, 0, 0], [0, 0, 0, 0]];
}

// ---- the camera: [arrive at, travel time, position, looks at, lens] ---------------------------------------------------------------------------
const VIEW = [
  [0, 0, [0, 3.05, 5.35], [0, 0.42, 1.42], 3.15], [C.light + 0.5, 0.9, [-0.42, 2.98, 5.3], [0.09, 0.42, 1.45], 2.85], [C.heat + 0.7, 0.9, [0.4, 3.0, 5.3], [-0.05, 0.4, 1.45], 2.95],
  [C.dark + 0.45, 0.8, [1.05, 2.9, 5.0], [0.60, 0.50, 1.3], 4.1], [C.paler + 0.5, 0.8, [-1.05, 2.9, 5.0], [-0.60, 0.50, 1.3], 4.1], [C.paler22 + 1.0, 0.95, [0, 3.1, 5.7], [0, 0.5, 1.35], 3.25],
  [C.so + 0.9, 1.1, [0, 2.95, 6.35], [0, 0.66, 1.05], 2.95], [C.line + 0.4, 0.85, [0, 3.05, 5.3], [0, 0.36, 1.5], 2.9], [C.ask + 0.6, 0.9, [0.45, 3.0, 5.25], [0, 0.4, 1.45], 3.15],
  [C.out + 1.2, 1.3, [-0.35, 2.85, 7.5], [0.02, 1.5, 1.2], 3.75], [C.snap, 3.6, [0.35, 2.8, 7.3], [0.02, 1.5, 1.2], 3.75], [C.write, 1.15, [0, 3.05, 5.35], [0, 0.42, 1.42], 3.15], [C.card + 0.45, 1.15, [0, 1.75, 1.9], [0, 1.55, -1], 3.0],
];
function camera(t) {
  let p = VIEW[0]; let q = p; let u = 1; for (let i = 1; i < VIEW.length; i++) { const v = VIEW[i]; if (t >= v[0] - v[1]) { p = VIEW[i - 1]; q = v; u = inQ(clamp((t - v[0] + v[1]) / v[1])); } }
  const mix = (a, b) => a.map((x, i) => lerp(x, b[i], u)); const e = mix(p[2], q[2]); const l = mix(p[3], q[3]); const foc = lerp(p[4], q[4], u) * (1 + 0.012 * Math.sin(t * 0.7));
  e[0] += 0.10 * Math.sin(t * 0.55 + 0.4); e[1] += 0.05 * Math.sin(t * 0.47 + 1); e[2] -= 0.10 * Math.sin(t * 0.4);
  const n = (v) => { const k = 1 / Math.hypot(...v); return v.map((x) => x * k); }; const x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = n([l[0] - e[0], l[1] - e[1], l[2] - e[2]]); const r = n(x(f, [0, 1, 0])); return { p: e, f, r, u: x(r, f), foc };
}

// ---- the window as a thing: it leaves the wall, opens into its layers, and clicks shut ----------------------------------------------------------
const spring = (t, a, w = 16, k = 7) => (t < a ? 0 : 1 - Math.exp(-k * (t - a)) * Math.cos(w * (t - a)));
function unit(t) {
  const go = P(t, C.out - 0.05, C.out + 1.15, inQ), back = P(t, C.home + 0.05, C.home + 0.9, inQ); const u = go * (1 - back);
  const open = P(t, C.apart, C.apart + 0.8, ease.outCubic); const half = P(t, C.double, C.double + 0.35, inQ); const shut = clamp(spring(t, C.snap, 20, 9), 0, 1.08); const apart = Math.max(0, open * (1 - 0.4 * half) * (1 - shut)) * 0.52;
  const yaw = u * (0.86 - 0.22 * P(t, C.apart, C.snap, ease.inOutSine)); const pitch = u * -0.05; const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const bar = t < C.bar ? 2.45 * (1 - P(t, C.bar - 0.22, C.bar, ease.inCubic)) : t < C.so - 0.3 ? 0.05 * Math.abs(Math.sin((t - C.bar) * 16)) * Math.exp(-(t - C.bar) * 9) : 2.45 * P(t, C.so - 0.3, C.so - 0.08, ease.inCubic);
  return { p: [0, lerp(1.55, 2.24, u), lerp(-0.12, 2.0, u)], m: [cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp], k: [apart, bar, u < 0.02 ? 1 : 0, 0] };
}

export async function build({ stage, params }) {
  const R = Number(params.get('res') || 1); const S = await Stage.open(stage, Math.round(W * R), Math.round(H * R), await pages()); const logo = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'assets/brand/logo-on-dark.png'; });
  const lum = (t) => { let a = 0; for (const i of [0, 1]) { const [lo, up, cut] = pane(t, i); const k = clamp((WIN.y1 - cut) / (WIN.y1 - WIN.y0)); a += 0.5 * lerp(lo[1], up[1], k) * lerp(0.35, 1, slat(t, i)); } return a; };
  const exposure = (t) => { let a = 0; for (let k = 0; k < 6; k++) a += lum(Math.max(0, t - k * 0.09)) / 6; return 0.345 * Math.pow(0.8 / Math.max(a, 0.05), 0.47) * lerp(1, 0.40, P(t, C.out + 0.05, C.out + 0.9) * (1 - P(t, C.home + 0.2, C.home + 0.85))); }; // an eye that takes half a second

  const state = (t) => {
    const g = [pane(t, 0), pane(t, 1)]; const h = [heat(t, 0), heat(t, 1)]; const card = P(t, C.card - 0.25, C.card + 0.25, ease.inOutQuad);
    return { cam: camera(t), unit: unit(t), ta: [g[0][0], g[1][0]], tb: [g[0][1], g[1][1]], cut: [g[0][2], g[1][2]], slat: [slat(t, 0), slat(t, 1)], page: [0, 1].map((i) => KEYS.indexOf(of(t, i)[2])), row: [row(t, 0), row(t, 1)], th: [h[0][0], h[1][0]], eye: [h[0][1], h[1][1]], exp: exposure(t), fade: [29 / 255, 29 / 255, 29 / 255, card] };
  };
  const line = (x, s, px, y, w, col, a) => { if (a <= 0) return; x.save(); x.globalAlpha = a; x.direction = 'rtl'; x.textAlign = 'center'; x.font = `${w} ${px}px Label`; x.fillStyle = col; x.fillText(s, W / 2, y); x.restore(); };
  const paint = (t) => (x) => {
    const on = HEAT.reduce((m, [a, z]) => Math.max(m, P(t, a + 0.2, a + 0.5) * (1 - P(t, z, z + 0.3))), 0); if (on > 0) { x.save(); x.globalAlpha = on; x.fillStyle = 'rgba(12,16,17,.62)'; x.beginPath(); x.roundRect(W / 2 - 112, 320, 224, 54, 27); x.fill(); x.restore(); line(x, TX.sketch, 30, 357, 500, '#f0f1f2', on); }
    const src = P(t, C.dark + 0.3, C.dark + 0.6) * (1 - P(t, C.so - 0.5, C.so - 0.25)); if (src > 0) { x.save(); x.globalAlpha = src; x.fillStyle = 'rgba(12,16,17,.62)'; x.beginPath(); x.roundRect(80, 252, W - 160, 56, 28); x.fill(); x.restore(); line(x, TX.source, 27, 289, 500, '#f0f1f2', src); }
    const c = (k) => P(t, C.card + 0.05 + k * 0.12, C.card + 0.45 + k * 0.12, ease.outCubic); if (c(0) > 0) { const w = 760, h = w * 356 / 1053; x.save(); x.globalAlpha = c(0); x.drawImage(logo, W / 2 - w / 2, 640 + 26 * (1 - c(0)), w, h); x.restore();
      if (c(1) > 0) { x.save(); x.globalAlpha = c(1); x.fillStyle = '#0199a2'; x.beginPath(); x.roundRect(W / 2 - 240, 1000 + 26 * (1 - c(1)), 480, 116, 58); x.fill(); x.restore(); line(x, TX.card[0], 54, 1076 + 26 * (1 - c(1)), 700, '#ffffff', c(1)); }
      line(x, TX.card[1], 42, 1206 + 20 * (1 - c(2)), 500, '#f0f1f2', c(2)); line(x, TX.card[2], 42, 1272 + 20 * (1 - c(3)), 500, '#f0f1f2', c(3)); }
  };
  const KQ = Number(params.get('k') || (params.has('debug') ? 4 : 0)), SP = Number(params.get('spp') || 0);
  return (t) => { const fast = t > C.out && t < C.write || t > C.card - 0.8; const K = KQ || (fast ? 16 : 10); const per = SP || (fast ? 5 : 8); const f = Math.round(t * FPS); S.draw(Array.from({ length: K }, (_, k) => state(clamp(t + ((k + 0.5) / K - 0.5) * (0.5 / FPS), 0, DURATION))), per, f, paint(t)); };
}
