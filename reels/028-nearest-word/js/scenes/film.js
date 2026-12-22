// One continuous film, one sculpture. Every big word is a cross-section of the same bundle of light fibres: the plane of
// the words moves forward, the fibres it leaves behind are the memory of every word before. Seen from the front it is type
// that melts from word to word; from the side it is one body. The green caret is the only colour: it asks, waits, strikes,
// types, and ends as the mark. Everything is a function of t.
import { clamp, lerp, ease, spring, rng, smooth } from '../engine.js';
import { W, H, FPS, b, CUE, WHIPS, DURATION } from '../timeline.mjs';
import { TX } from '../i18n.js';
import { wordFace, scatter, comb } from '../type.js';
import { Light } from '../gl.js';

const N = 7000; //          fibres in the bundle
const D = 1500; //          the camera's distance from the word plane: one world unit is one pixel there
const PX = 560, VY = 1330, WY = 770; // vanishing point and the height of the word on screen
const CY = WY - VY; //      the camera looks along the axis from below the word (world y of the camera)
const P = (t, a, z, e = ease.linear) => e(clamp((t - a) / Math.max(1e-6, z - a)));
const win = (t, a, z, i = 0.12, o = 0.12) => smooth(clamp((t - a) / i)) * (1 - smooth(clamp((t - z) / o)));

/** Monotone cubic through [t, v] keys: a camera move with no corner in it. */
function glide(keys) {
  const n = keys.length; const d = []; const m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]);
  for (let i = 0; i < n; i++) m[i] = i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0]; const u = (t - keys[i][0]) / h; const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * keys[i + 1][1] + (u3 - u2) * h * m[i + 1];
  };
}

const load = (src) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; });

export async function build({ stage, params }) {
  const light = new Light(stage);

  // ---- the words -------------------------------------------------------------------------------------------------------
  const F = {
    q1: wordFace({ lines: TX.q1, size: 196, maxW: 800 }), q2: wordFace({ lines: TX.q2, size: 196, maxW: 800 }), q3: wordFace({ lines: TX.q3, size: 196, maxW: 800 }),
    white: wordFace({ lines: TX.white, size: 330 }), q4: wordFace({ lines: TX.q4, size: 236, maxW: 800, lh: 1.24 }), milk: wordFace({ lines: TX.milk, size: 440, maxW: 770 }),
    water: wordFace({ lines: TX.water, size: 330 }), comp: wordFace({ lines: TX.completes, size: 400, maxW: 780 }),
  };
  const logo = document.createElement('canvas'); logo.width = F.q1.canvas.width; logo.height = F.q1.canvas.height;
  {
    const [mark, word] = await Promise.all([load('assets/logo/mark.svg'), load('assets/logo/logo-white.svg')]);
    const g = logo.getContext('2d', { willReadFrequently: true }); g.scale(1.5, 1.5);
    g.drawImage(mark, 500 - 165, 30, 330, 330 * 484.86 / 512);
    const k = 1.86; const x0 = 500 - (124 + 388 / 2) * k; g.save(); g.beginPath(); g.rect(x0 + 120 * k, 380, 420 * k, 260); g.clip(); g.drawImage(word, x0, 415, 512 * k, 103.9 * k); g.restore();
  }
  F.logo = { canvas: logo, box: [720, 560] };
  const NAMES = ['q1', 'white', 'q2', 'q3', 'q4', 'milk', 'water', 'comp', 'logo']; const LAYER = Object.fromEntries(NAMES.map((n, i) => [n, i]));
  light.faces(NAMES.map((n) => F[n].canvas));
  const pts = {}; NAMES.forEach((n, i) => { if (n !== 'water') pts[n] = comb(scatter(F[n].canvas, N, 40 + i)); });
  { // the colour of every fibre of the logo
    const d = logo.getContext('2d').getImageData(0, 0, logo.width, logo.height).data;
    pts.logo = pts.logo.map(([x, y]) => { const i = ((Math.round((320 - y) * 1.5) * logo.width) + Math.round((x + 500) * 1.5)) * 4; return [x, y, 1, d[i] < 128 ? 1 : 0]; });
  }

  // ---- the place the words come from: curtains of light around an empty nave ---------------------------------------------
  const R0 = rng(7); const hall = Array.from({ length: N }, () => [R0() * Math.PI * 2, R0(), R0()]);
  const ring = (j, R, sx = 0.8, sy = 1.25) => hall.map(([a, v, q]) => {
    const th = a + 0.12 * Math.sin(j * 1.3 + a * 2); const r = R * (1 + 0.20 * Math.sin(5 * th + j * 1.1) + 0.11 * Math.sin(11 * th - j * 1.9)) + (v * v * 2.2 - 0.3) * 260;
    return [Math.cos(th) * r * sx, Math.sin(th) * r * sy, 0.25 + 1.1 * q * q];
  });
  const R1 = rng(11); const disc = (r) => comb(Array.from({ length: N }, () => { const a = R1() * 6.2832, q = r * Math.sqrt(R1()); return [Math.cos(a) * q, Math.sin(a) * q, 1]; }));
  const order = (list) => { const o = comb(list.map((p, i) => [p[0], p[1], i])).map((p) => p[2]); return (l) => o.map((i) => l[i]); };
  const toWord = order(ring(4, 900)); //  the fibre that is at the left of the nave ends at the left of the word

  const Z = { q1: 0, w1: 760, q2: 1520, w2: 2280, q3: 3040, w3: 3800, q4: 4560, milk: 5320 };
  const word = [0.2, 0.26, 0.5, 14];
  const A = light.bundle([
    { z: -17500, pts: toWord(ring(0, 1250)).map((p) => [p[0], p[1], 0]), gap: [0, 0, 0, 40] }, { z: -11800, pts: toWord(ring(1, 1050)), gap: [0, 0, 0, 40] }, { z: -8800, pts: toWord(ring(2, 1150)), gap: [0, 0, 0, 40] },
    { z: -6000, pts: toWord(ring(3, 950)), gap: [0, 0, 0, 30] }, { z: -3600, pts: toWord(ring(4, 900)), gap: [0, 0, 0, 20] }, { z: -1300, pts: disc(150), gap: [0.05, 0, 0.6, 10] },
    { z: Z.q1, pts: pts.q1, gap: word }, { z: Z.w1, pts: pts.white, gap: word }, { z: Z.q2, pts: pts.q2, gap: word }, { z: Z.w2, pts: pts.white, gap: word },
    { z: Z.q3, pts: pts.q3, gap: word }, { z: Z.w3, pts: pts.white, gap: word }, { z: Z.q4, pts: pts.q4, gap: [0.2, 0.2, 0.4, 10] }, { z: Z.milk, pts: pts.milk },
  ]);
  const zA = (s) => { const k = clamp(Math.floor(s), 0, A.k - 2); return lerp(A.zs[k], A.zs[k + 1], s - k); };
  const sA = (z) => { let k = 0; while (k < A.k - 2 && z > A.zs[k + 1]) k++; return clamp(k + (z - A.zs[k]) / (A.zs[k + 1] - A.zs[k]), 0, A.k - 1); };
  // the other answer: a thin branch that leaves «البقرة» and ends far from the river
  const NW = 900; const WC = JSON.parse(params.get('wc') || '[-2250, 190, 3300]');
  const cow = pts.q4.filter((p) => p[1] < -20); const R2 = rng(5);
  const M = light.bundle([{ z: Z.q4, pts: comb(Array.from({ length: NW }, () => cow[(R2() * cow.length) | 0]), 30).map((p) => [p[0], p[1], 0.12]), c: [0, 0], gap: [0.02, 0.55, 0.8, 16] }, { z: WC[2], pts: comb(scatter(F.water.canvas, NW, 77), 30), c: [WC[0], WC[1]] }]);
  // the light that runs ahead of the camera and becomes the last word, then the mark
  const toComp = order(ring(4, 900));
  const LAST = -13400, MARK = -14700;
  const B = light.bundle([{ z: -3500, pts: toComp(ring(6, 760)), gap: [0, 0, 0, 30] }, { z: -6500, pts: toComp(ring(7, 700)), gap: [0, 0, 0, 30] }, { z: -9500, pts: toComp(ring(8, 640)), gap: [0, 0, 0, 20] },
    { z: -11900, pts: toComp(ring(4, 560)), gap: [0, 0, 0.5, 6] }, { z: LAST, pts: pts.comp, gap: [0.2, 0.3, 0.5, 14] }, { z: MARK, pts: pts.logo }]);
  const zB = (s) => { const k = clamp(Math.floor(s), 0, B.k - 2); return lerp(B.zs[k], B.zs[k + 1], s - k); };

  // ---- where the front of the light is -------------------------------------------------------------------------------------
  const ARR = [[6, -b(1)], [7, CUE.a1], [8, CUE.q2], [9, CUE.a2], [10, CUE.q3], [11, CUE.a3], [12, CUE.q4], [13, CUE.milk]];
  const DUR = { 7: b(0.8), 8: b(0.8), 9: b(0.75), 10: b(0.7), 11: b(0.7), 12: b(0.85), 13: b(0.5) };
  const front = (t) => {
    let i = 0; while (i < ARR.length - 1 && t >= ARR[i + 1][1]) i++;
    const [k, tk] = ARR[i];
    if (i === ARR.length - 1) return k;
    const [k1, t1] = ARR[i + 1]; const m0 = t1 - DUR[k1]; const a0 = k - 0.02, a1 = k + 0.1, c1 = k1 === 13 ? 13 : k1 - 0.02;
    return t < m0 ? lerp(a0, a1, clamp((t - tk) / (m0 - tk))) : lerp(a1, c1, (k1 === 13 ? ease.inCubic : ease.swift)((t - m0) / (t1 - m0)));
  };
  const frontB = (t) => {
    if (t < CUE.comp) return lerp(0.6, 4, ease.inCubic(P(t, b(35.5), CUE.comp)));
    if (t < CUE.logo - b(0.8)) return 4 + 0.09 * P(t, CUE.comp, CUE.logo - b(0.8));
    return lerp(4.09, 5, ease.swift(P(t, CUE.logo - b(0.8), CUE.logo)));
  };

  // ---- the camera: a point it looks at, two angles, a distance, a lens shift ----------------------------------------------
  const dive = glide([[CUE.hush2, Z.milk + D], [CUE.dive - b(0.1), Z.milk + D + 260], [b(27.05), Z.milk + 500], [b(28.1), -2300], [b(31), -5000], [b(36.1), -9200], [CUE.comp, LAST + D]]);
  const SIDE = { tx: -330, ty: 60, tz: 4600, yaw: 0.52, pitch: 0.6, dist: 3950, px: 540, py: 1070, ...JSON.parse(params.get('side') || '{}') };
  const camera = (t) => {
    const punch = (at, k) => -k * Math.exp(-Math.max(0, t - at) * 9) * (t >= at ? 1 : 0);
    const zt = zA(front(t));
    const c = { tx: 0, ty: CY, tz: zt, yaw: 0, pitch: 0, dist: D + punch(CUE.milk, 260) + 40 * P(t, CUE.hush, CUE.milk - b(0.45), ease.inOutSine) * (t < CUE.milk ? 1 : 0), px: PX, py: VY };
    c.dist += 150 * Math.exp(-t * 5); // frame one is already moving: the word comes closer and settles
    c.dist -= 60 * P(t, CUE.milk, CUE.turn, ease.outCubic);
    const p = P(t, CUE.turn - b(0.15), b(22), ease.inOutCubic);
    if (p > 0) {
      const d = P(t, b(20), CUE.hush2 + b(0.5), ease.inOutSine);
      const s = { ...SIDE, yaw: SIDE.yaw + 0.16 * d, pitch: SIDE.pitch - 0.03 * d, dist: SIDE.dist - 160 * d };
      for (const k in c) c[k] = lerp(c[k], s[k], p);
    }
    const q = P(t, CUE.hush2 - b(0.1), b(26.9), ease.inOutCubic);
    if (q > 0) {
      const z = dive(t); const n = { tx: 0, ty: 0, tz: z - D, yaw: 0, pitch: 0, dist: D, px: 540, py: 835 };
      for (const k in c) c[k] = lerp(c[k], n[k], q);
      if (t > CUE.comp) { c.tz = lerp(LAST, MARK, P(t, CUE.logo - b(0.8), CUE.logo, ease.swift)); c.dist = D + punch(CUE.comp, 240) + punch(CUE.logo, 110) + 30 * P(t, CUE.logo, DURATION); }
    }
    const [sy, cy, sp, cp] = [Math.sin(c.yaw), Math.cos(c.yaw), Math.sin(c.pitch), Math.cos(c.pitch)];
    const Fw = [-sy * cp, -sp, -cy * cp], R = [cy, 0, -sy], U = [-sy * sp, cp, -cy * sp];
    return { pos: [c.tx - Fw[0] * c.dist, c.ty - Fw[1] * c.dist, c.tz - Fw[2] * c.dist], F: Fw, R, U, f: D, px: c.px, py: c.py, focus: c.dist };
  };

  // ---- typed lines: the caret writes them on a flat layer -------------------------------------------------------------------
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g2 = cv.getContext('2d', { willReadFrequently: true }); // drawn on the CPU: the same pixels in any order
  const line = (text, y, size, t0, out, { steps = null, weight = 700, span = null, cx = 540, tone = '#f0f1f2' } = {}) => {
    const font = `${weight} ${size}px Plex`; g2.font = font; g2.direction = 'rtl';
    const cuts = steps || Array.from({ length: text.length }, (_, i) => text.slice(0, i + 1)); const wide = cuts.map((s) => g2.measureText(s).width);
    const dur = span ?? cuts.length * 0.036; const right = cx + wide.at(-1) / 2;
    const n = (t) => { if (t < t0) return 0; if (t >= out) return Math.max(0, Math.ceil(cuts.length * (1 - (t - out) / 0.17))); return Math.min(cuts.length, 1 + Math.floor(((t - t0) / dur) * cuts.length)); };
    return { font, y, size, tone, right, cuts, n, t0, out, at: (t) => { const k = n(t); return right - (k ? wide[k - 1] : 0) - size * 0.16; }, h: size * 0.98 };
  };
  const END = DURATION + 1;
  const LN = {
    head: line(TX.head, 420, 96, -2, END, { weight: 600, cx: PX }),
    why: line(TX.why, 400, 118, CUE.why, b(21.7)),
    near: line(TX.near, 400, 118, CUE.near, CUE.hush2), notTrue: line(TX.notTrue, 545, 118, CUE.nott + b(0.1), CUE.hush2 - 0.05),
    ai1: line(TX.ai[0], 740, 118, CUE.ai, b(31.6)), ai2: line(TX.ai[1], 925, 210, CUE.ai2, b(31.5), { steps: ['ا', 'ال', 'الـ', 'الـ\u200aAI', 'الـ\u200aAI.'], span: 0.2 }),
    lie1: line(TX.lie[0], 760, 150, CUE.err, b(35.15)), lie2: line(TX.lie[1], 950, 150, CUE.lie, b(35.05)),
    just: line(TX.just, 835, 190, CUE.just, CUE.comp - b(0.55), { span: 0.3 }),
    note: line(TX.note, 1385, 42, b(21.6), CUE.hush2, { weight: 500, tone: '#a4abb0', cx: 800 }),
    tag: line(TX.tag, 1190, 74, CUE.tag, END, { weight: 600 }),
  };
  let drawn = '';
  const headGone = CUE.q4 - b(0.75);
  const typeset = (t) => {
    const on = []; const nn = LN.note.n(t); if (nn && t > b(21.5) && t < CUE.hush2 + b(0.4)) on.push(['note', nn]); for (const [k, l] of Object.entries(LN)) { if (k === 'note') continue; if (k === 'head' ? t < b(12) : t > headGone + b(1.5)) { const n = l.n(t); if (n) on.push([k, n]); } }
    const key = JSON.stringify(on);
    if (key !== drawn) { g2.clearRect(0, 0, W, H); g2.direction = 'rtl'; g2.textAlign = 'right'; g2.textBaseline = 'middle'; for (const [k, n] of on) { const l = LN[k]; g2.font = l.font; g2.fillStyle = l.tone; g2.fillText(l.cuts[n - 1], l.right, l.y); } light.setLayer(cv); drawn = key; }
    if (!on.length) return null;
    if (on[0][0] === 'head') { const dz = Math.max(0, zA(front(t)) - zA(front(headGone))); return { x: PX, y: VY, s: D / (D + dz), a: Math.exp(-dz / 260) * 0.92 }; }
    return { x: 0, y: 0, s: 1, a: 1 };
  };

  // ---- the caret -----------------------------------------------------------------------------------------------------------
  const by = (f, gap = 30, h = 1) => { const x = PX - f.box[0] / 2 - gap; return [x, WY, 15, Math.min(230, f.box[1] * h + 40), 0]; };
  const q4x = PX - 330; // after the last word of the long question
  let now = 0; //          the frame that is being drawn: a typed letter arrives between frames, never inside the shutter
  const typ = (l, w = 13) => () => [l.at(now), l.y, w, l.h, 0];
  const hold = (v) => () => v;
  const TRACK = [
    [-9, hold([...by(F.q1).slice(0, 2), 15, 190, 0])], [CUE.a1 - b(0.35), hold([...by(F.white).slice(0, 2), 15, 230, 0])], [CUE.q2 - b(0.35), hold([...by(F.q2).slice(0, 2), 15, 190, 0])],
    [CUE.a2 - b(0.35), hold([...by(F.white).slice(0, 2), 15, 230, 0])], [CUE.q3 - b(0.35), hold([...by(F.q3).slice(0, 2), 15, 190, 0])], [CUE.a3 - b(0.35), hold([...by(F.white).slice(0, 2), 15, 230, 0])],
    [CUE.q4 - b(0.35), hold([q4x, WY + 145, 15, 210, 0])], [CUE.milk - b(0.12), hold([...by(F.milk, 34).slice(0, 2), 17, 300, 0])],
    [CUE.strike - b(0.3), hold([PX, WY, 22, 860, Math.PI / 2 - 0.12])],
    [CUE.water - b(0.35), (t) => [waterX(t), 400, 14, 210, 0]], [CUE.why - b(0.35), typ(LN.why)], [CUE.near - b(0.2), typ(LN.near)], [CUE.nott - b(0.3), typ(LN.notTrue)],
    [CUE.ai - b(0.5), typ(LN.ai1)], [CUE.ai2 - b(0.25), typ(LN.ai2)], [CUE.err - b(0.3), typ(LN.lie1)], [CUE.lie - b(0.3), typ(LN.lie2)], [CUE.just - b(0.3), typ(LN.just)], [CUE.comp - b(0.15), hold([540 - F.comp.box[0] / 2 - 40, 835, 17, 280, 0])],
    [CUE.logo - b(0.3), hold([540, 835 - 125, 16, 260, 0])], [CUE.tag - b(0.35), typ(LN.tag, 9)],
  ];
  // the right answer: written by the caret above the wrong one, then carried to its place far from the river
  const WS = 0.66, ww = F.water.box[0] * WS;
  const waterW = (t) => P(t, CUE.water, CUE.water + b(0.75), ease.inOutSine);
  const waterX = (t) => lerp(540 + ww / 2 + 10, 540 - ww / 2 - 26, waterW(t));
  const waterAt = (t) => { const p = P(t, CUE.turn, b(21.6), ease.inOutCubic); const q = Math.sin(Math.PI * p); return { p, x: lerp(540 - PX, WC[0], p) + 220 * q, y: lerp(WY - 400, WC[1], p) + 380 * q, z: lerp(Z.milk, WC[2], p), s: lerp(WS, 1, p) }; };
  const caret = (t) => {
    let v = TRACK[0][1](t);
    for (let i = 1; i < TRACK.length && t > TRACK[i][0]; i++) { const p = spring(t - TRACK[i][0], 3.6, 0.82); const q = TRACK[i][1](t); v = v.map((x, j) => lerp(x, q[j], p)); }
    if (t < b(3)) { const k = D / (D + 150 * Math.exp(-t * 5)); v = [PX + (v[0] - PX) * k, VY + (v[1] - VY) * k, v[2] * k, v[3] * k, v[4]]; } // it comes closer with the word
    return v;
  };
  const blink = (t) => { // it waits: on, off, on, off, one beat each way round
    const w = (a, z) => (t > a && t < z ? 1 : 0); const f = (t / b(1)) % 1; const off = smooth(clamp((f - 0.5) / 0.08)) * (1 - smooth(clamp((f - 0.92) / 0.08)));
    const on = w(b(0.4), CUE.a1 - b(0.6)) + w(CUE.q4 + b(0.4), CUE.hush + b(0.3)) + w(b(18.4), CUE.turn) + w(b(24.9), CUE.hush2) + w(b(30.4), b(31.4)) + w(b(36.4), b(36.96)) + w(b(43.4), DURATION + 1);
    return 1 - on * off;
  };

  // ---- the green thread the caret leaves through the sculpture -----------------------------------------------------------------
  const wx = (v) => [v[0] - PX, WY - v[1]]; const cw = (f) => wx(by(f));
  const strandC = [[0, -300], cw(F.q1), cw(F.white), cw(F.q2), cw(F.white), cw(F.q3), cw(F.white), [q4x - PX, -145], wx(by(F.milk, 34))];
  const G = light.bundle(strandC.map((c, i) => ({ z: [-1300, Z.q1, Z.w1, Z.q2, Z.w2, Z.q3, Z.w3, Z.q4, Z.milk][i], c, gap: [0.02, 0, 0, 0], pts: [[0, 0, 1.0], [2.5, 1.5, 0.8], [-2, 2, 0.8], [0.6, -3, 0.8]] })));
  const sG = (s) => clamp(s - 5, 0, G.k - 1);

  // ---- a frame -------------------------------------------------------------------------------------------------------------
  const WHITE = [0.92, 0.95, 1.0], GREEN = [0.0, 0.78, 0.045];
  const state = (t) => {
    const cam = camera(t); const s = front(t); const tip = zA(s); const fibres = [], faces = [], rects = [];
    const side = P(t, CUE.turn, b(21.4), ease.inOutSine) * (1 - P(t, b(27.1), b(28)));
    const inside = (t > b(26) ? P(-cam.pos[2], 300, 2400, ease.inOutSine) : 0) * (1 - P(t, b(36.2), CUE.comp + b(0.3), ease.inOutSine));
    const hush = P(t, CUE.hush, CUE.milk - b(0.5), ease.outCubic) * (t < CUE.milk ? 1 : 0); const hush2 = P(t, CUE.hush2 - b(0.1), CUE.dive - b(0.2), ease.outCubic) * (1 - P(t, CUE.dive, b(27)));
    if (t < CUE.comp + b(0.6)) {
      const camS = t > b(26) ? sA(cam.pos[2] + 100) : 13; const s1 = Math.min(s, camS); const s0 = side + inside > 0.001 ? (t < b(26) ? 4.6 : Math.max(0, camS - 9)) : Math.max(4, s - 3.4);
      const flash = t >= CUE.milk ? Math.exp(-(t - CUE.milk) * 5) : 0;
      fibres.push({ b: A, s0, s1, tip, lam: lerp(620, 900, side) * (1 - 0.55 * hush) * (1 + 1.2 * flash), amb: Math.max(0.62 * side * (1 - 0.6 * hush2), inside), gain: lerp(lerp(0.075, 0.04, side), 0.24, inside) * (1 - 0.5 * hush) * (1 + 1.4 * flash) * (1 - P(t, b(36.6), CUE.comp + b(0.5))), rad: 0.85, lens: lerp(6, 16, Math.max(side * 0.6, inside)), time: t, pack: 1.4 + 1.6 * side + 2 * inside, col: WHITE, fog: inside > 0 ? lerp(1e5, 3600, inside) : 1e7, col2: GREEN, con: inside, grn: 0.035 * inside, dot: (0.28 + 1.2 * flash) * (1 - side) * (1 - 0.8 * P(Math.abs(s - Math.round(s)), 0.12, 0.05)) * (1 - inside), run: t < b(3) ? [lerp(-1500, 260, P(t, 0, b(1.1), ease.outCubic)), 3 * (1 - P(t, b(0.9), b(1.6))), 300, 0] : [lerp(Z.q4 - 250, Z.milk + 260, P(t, CUE.pulse + b(0.2), CUE.pulse + b(1.2), ease.inOutSine)), 3.4 * win(t, CUE.pulse + b(0.2), CUE.pulse + b(1.15), 0.1, 0.25), 200, 0], res: inside > 0.01 ? 22 : 28 });
      fibres.push({ b: G, s0: Math.max(0, sG(s0)), s1: sG(s1), tip, lam: 900, amb: side * 0.9, gain: 1.5 * (1 - inside), rad: 2.2, lens: 5, time: t, col: GREEN });
      // the far answer
      const wa = waterAt(t); const far = P(t, b(20), b(21.4), ease.inOutSine) * (1 - P(t, b(26.6), b(27.2))); const lit = P(t, CUE.wet - b(0.2), CUE.wet + b(0.1), ease.outCubic); const go = P(t, CUE.nott, CUE.wet + b(0.15), ease.inOutSine);
      if (far > 0) { fibres.push({ b: M, s0: 0, s1: P(t, b(20), b(21.9), ease.inOutSine), tip: 9e9, lam: 1, amb: 1, gain: far * (0.13 + 0.09 * lit) * (1 - 0.6 * hush2), rad: 0.8, lens: 6, time: t, pack: 1 + lit, col: WHITE, run: [lerp(Z.q4 + 150, WC[2] - 100, go), 5 * win(t, CUE.nott, CUE.wet + b(0.1), 0.1, 0.3), 190, 0], dot: far * (0.3 + 1.2 * lit), res: 70 }); }
      if (t > CUE.water && t < b(27.3)) faces.push({ i: LAYER.water, x: wa.x, y: wa.y, z: wa.z, sx: wa.s, sy: wa.s, wipe: t < CUE.turn ? (waterX(t) - 540 + 14) / (1000 * WS) + 0.5 : -1, a: lerp(1, lerp(0.34, 1, lit), smooth(wa.p)) * (1 - P(t, b(26.6), b(27.2))) });
    }
    // the crisp face of each word: light condenses into type at the front, and every past word keeps a face in the sculpture
    const ST = [[6, 'q1'], [7, 'white'], [8, 'q2'], [9, 'white'], [10, 'q3'], [11, 'white'], [12, 'q4'], [13, 'milk']];
    if (t < b(29)) for (const [k, n] of ST) {
      const here = k === 13 ? P(s, 12.93, 13) : P(s, k - 0.1, k - 0.03) * (1 - P(s, k + 0.1, k + 0.17)); const past = s > k + 0.17 ? side * 0.85 : 0;
      const dz = cam.pos[2] - zA(k); const near = clamp((dz - 120) / 700) * (t > CUE.dive ? 1 - 0.8 * clamp((dz - 1700) / 1500) : 1);
      const a = (k === 13 ? here * lerp(1, 0.94, side) : Math.max(here, past)) * (side > 0 || inside > 0 ? near : 1) * (1 - 0.35 * hush * (k === 12 ? 1 : 0)) * (1 - 0.55 * hush2);
      if (a > 0.003) faces.push({ i: LAYER[n], x: 0, y: 0, z: k === 13 || past ? zA(k) : tip, a });
    }
    if (t > b(35.4)) {
      const sb = frontB(t); const fl = t >= CUE.comp ? Math.exp(-(t - CUE.comp) * 5) : 0; const fl2 = t >= CUE.logo ? Math.exp(-(t - CUE.logo) * 5) : 0; const zt = zB(sb);
      const rest = P(t, CUE.logo + b(0.2), CUE.logo + b(2.2), ease.inOutSine);
      fibres.push({ b: B, s0: t < CUE.comp ? Math.max(0, sb - 2.2) : Math.max(2.2, sb - 1.8), s1: sb, tip: zt, lam: lerp(2600, 520, P(t, CUE.comp - b(0.2), CUE.comp + b(0.8))) * (1 + fl) * lerp(1, 0.42, rest), amb: 0, gain: P(t, b(35.4), b(36.4)) * (0.062 + 0.13 * fl + 0.12 * fl2) * lerp(1, 0.16, rest), rad: 0.85, lens: 7, time: -t, pack: 1.2, dir: -1, col: WHITE, col2: GREEN, con: 1 - P(t, CUE.logo - b(0.6), CUE.logo), grn: 0.035 * (1 - P(t, CUE.logo - b(0.8), CUE.logo - b(0.3))), dot: 0.3 + 1.2 * fl + fl2 - 0.25 * rest, res: 30 });
      const a4 = P(sb, 3.95, 4) * (1 - P(sb, 4.1, 4.17)), a5 = P(sb, 4.95, 5);
      if (a4 > 0) faces.push({ i: LAYER.comp, x: 0, y: 0, z: zt, a: a4 }); if (a5 > 0) faces.push({ i: LAYER.logo, x: 0, y: 0, z: zt, a: a5 });
    }
    const [x, y, w, h, rot] = caret(t); const gone = win(t, CUE.logo - b(0.2), CUE.tag - b(0.35), 0.1, 0.12);
    const thin = t > b(25) && t < CUE.ai ? 1 - win(t, CUE.hush2 + b(0.2), CUE.ai - b(0.35), 0.1, 0.1) : 1;
    // the stroke the caret leaves through the wrong word, until the camera moves
    if (t > CUE.strike + b(0.25) && t < CUE.turn + b(0.2)) { const k = 1 - P(t, CUE.turn - b(0.6), CUE.turn, ease.inOutCubic); const L = 860 * k; const a = 0.12; const o = (860 - L) / 2; rects.push({ x: PX - Math.cos(a) * o, y: WY - Math.sin(a) * o, w: L, h: 18, rot: a, r: 9, a: k > 0.01 ? 1 : 0 }); }
    rects.push({ x, y, w, h, rot: -rot, r: Math.min(w, h) / 2.4, a: blink(t) * (1 - gone) * thin });
    const deep = Math.max(smooth(clamp(inside * 2.2)), P(t, b(35), b(36)) * (1 - P(t, CUE.logo - b(0.6), CUE.logo + b(0.4))));
    return { cam, fibres, faces, rects, side, inside, deep, shade: lerp(0.55, 0.82, Math.max(inside, P(t, b(35), b(36)) * (1 - P(t, CUE.logo, CUE.logo + b(1))))) };
  };

  const KQ = Number(params.get('k') || (params.has('debug') ? 4 : 0));
  return (t, f) => {
    now = t; const c0 = caret(t - 0.25 / FPS), c1 = caret(t + 0.25 / FPS); // enough moments that a fast caret is a smear, never a fence
    const K = KQ || Math.max(t > b(26.55) && t < b(28) ? 32 : WHIPS.some(([a, z]) => t >= a && t <= z) ? 16 : 8, Math.min(32, Math.ceil(Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) / 9)));
    const layer = typeset(t); light.begin();
    let mid = null;
    for (let k = 0; k < K; k++) {
      const tk = clamp(t + ((k + 0.5) / K - 0.5) * (0.5 / FPS), 0, DURATION); const st = state(tk); st.layer = layer; if (k === K >> 1) mid = st;
      light.moment(st, 1 / K, [((k * 0.7548777) % 1) - 0.5, ((k * 0.5698403 + 0.25) % 1) - 0.5]);
    }
    light.finish({ exposure: 1.5, bloom: 0.10 + 0.05 * mid.deep, gamma: 0.85 * mid.deep, shade: mid.shade, room: 1, spot: [540, lerp(1040, 900, mid.side), 760, 900], frame: f });
  };
}
