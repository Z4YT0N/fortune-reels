// «طلب الفجر» — one continuous film, no cuts. In Arabic the zero is a dot: the last zero of 3:00 turns green, falls,
// opens into an order, and that same dot runs every step until it is the zero of "0 clicks", then the morning, then the
// logo. Two worlds share one state: night, and day seen through a circle that opens from the zero.
import { el, set, svgEl, clamp, lerp, ease, spring, wobble, hash } from '../engine.js';
import { W, H, b, CUE, DURATION } from '../timeline.mjs';
import { COPY, DEFAULT_LANG } from '../copy.mjs';
import { QR } from '../qr.mjs';

const TX = COPY[new URLSearchParams(location.search).get('lang')] || COPY[DEFAULT_LANG];
const GREEN = '#00db33';
const DAY = '#f0f1f2';
const INK = '#121416';
const CX = 540;
const P = (t, a, z, e = ease.linear) => e(clamp((t - a) / (z - a)));
const px = (v) => `${Math.round(v * 100) / 100}px`;

/** Springs through keys [[t, value, [freq, damping]?], ...]; every change keeps the momentum of the last one. */
function trk(t, ks, feel) {
  let v = ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) break;
    const [f, d] = ks[i][2] || feel;
    v += (ks[i][1] - ks[i - 1][1]) * spring(t - ks[i][0], f, d);
  }
  return v;
}
/** Visible window with a soft in and a fast out → { o, i (0..1 in), x (0..1 out) }. */
function win(t, a, z, din = 0.24, dout = 0.13) {
  const i = P(t, a, a + din, ease.outCubic);
  const x = P(t, z - dout, z, ease.inQuad);
  return { i, x, o: i * (1 - x) };
}
const mixHex = (a, z, p) => {
  const h = (s) => [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16));
  const A = h(a); const Z = h(z);
  return `rgb(${A.map((v, k) => Math.round(lerp(v, Z[k], p))).join(',')})`;
};

// ---- geometry of the shape: edges on their own springs, so it stretches like something soft ----------------------------------
const TILE = { x: 846, y: 860 };
const ZERO = { x: 806, y: 922, d: 104 };
const NIGHT_GEO = [ // t, left, right, top, bottom, radius
  [0, 796, 896, 810, 910, 34],
  [CUE.pill, 140, 940, 766, 954, 58],
  [CUE.asleep, 140, 940, 690, 878, 58],
  [CUE.card, 140, 940, 610, 1290, 62],
  [CUE.invoice, 228, 852, 420, 610, 20],
  [CUE.print[0], 228, 852, 420, 676, 20],
  [CUE.print[1], 228, 852, 420, 742, 20],
  [CUE.print[2], 228, 852, 420, 806, 20],
  [CUE.print[3], 228, 852, 420, 868, 20],
  [CUE.print[4], 228, 852, 420, 950, 20],
  [CUE.qr, 228, 852, 420, 1176, 20],
  [CUE.stock, 140, 940, 620, 1310, 62],
  [CUE.map, 130, 950, 420, 1150, 62],
  [CUE.recap, 140, 940, 640, 1210, 62],
  [CUE.zero, ZERO.x - 52, ZERO.x + 52, ZERO.y - 52, ZERO.y + 52, 52],
];
const DAY_GEO = [
  [0, 796, 896, 810, 910, 34],
  [CUE.pill2, 140, 940, 766, 954, 58],
];
function edges(geo) {
  const col = (k, feel, fast) => geo.map((g) => [g[0], g[k], CUE.print.includes(g[0]) ? [7, 0.8] : g[0] === CUE.zero || g[0] === CUE.fold ? [3.6, 1] : fast || feel]);
  const L = col(1, [3.5, 0.74]); const R = col(2, [3.5, 0.74]); const T = col(3, [2.7, 0.78]); const B = col(4, [2.7, 0.78]); const Q = col(5, [4, 1]);
  return (t) => {
    const l = trk(t, L, [3, 0.8]); const r = trk(t, R, [3, 0.8]); const u = trk(t, T, [3, 0.8]); const d = trk(t, B, [3, 0.8]);
    const w = Math.max(2, r - l); const h = Math.max(2, d - u);
    return { l, r, t: u, b: d, w, h, cx: (l + r) / 2, cy: (u + d) / 2, q: Math.min(trk(t, Q, [4, 1]), w / 2, h / 2) };
  };
}
const nightShape = edges(NIGHT_GEO);
const dayOpen = edges(DAY_GEO);
let foldTo = null; // the dot's path, set in build(): on the fold the card closes around it
function dayShape(t) {
  const S = dayOpen(t);
  if (t <= CUE.fold || !foldTo) return S;
  const k = P(t, CUE.fold, CUE.fold + 0.2, ease.inOutQuad); const d = foldTo(t);
  const l = lerp(S.l, d.x - d.w / 2, k); const r = lerp(S.r, d.x + d.w / 2, k); const u = lerp(S.t, d.y - d.h / 2, k); const z = lerp(S.b, d.y + d.h / 2, k);
  return { l, r, t: u, b: z, w: r - l, h: z - u, cx: (l + r) / 2, cy: (u + z) / 2, q: lerp(S.q, d.r, k) };
}

// ---- the clock ------------------------------------------------------------------------------------------------------------------
const SLOT_W = [262, 116, 232, 232]; // hour, colon, tens, units
const CLOCK_W = SLOT_W.reduce((a, v) => a + v, 0);
const SLOT_X = SLOT_W.map((_, i) => SLOT_W.slice(0, i).reduce((a, v) => a + v, 0) - CLOCK_W / 2);
const SLOT_H = 470;
const HOUR = [[0, '٢'], [CUE.tick, '٣'], [CUE.flood + 0.18, '٤'], [CUE.flood + 0.3, '٥'], [CUE.flood + 0.42, '٦'], [CUE.flood + 0.56, '٧'], [CUE.eight, '٨']];
const TENS = [[0, '٥'], [CUE.tick + 0.03, '٠'], [CUE.flood + 0.2, '٣'], [CUE.flood + 0.34, '٥'], [CUE.flood + 0.48, '٢'], [CUE.eight + 0.03, '٠']];
const UNIT = [[0, '٩'], [CUE.tick + 0.06, '٠'], [CUE.drop, ''], [CUE.land, '٠'], [CUE.invoice, '١'], [CUE.map, '٢'],
  [CUE.flood + 0.16, '٦'], [CUE.flood + 0.3, '٤'], [CUE.flood + 0.44, '٧'], [CUE.eight + 0.06, '٠'], [CUE.drop2, ''], [CUE.pill2 + 0.1, '٠']];

/** Clock placement: huge, then a small status line that keeps counting, then huge again in the morning, then gone. */
function clockAt(t) {
  const small = P(t, CUE.land - 0.1, CUE.land + 0.5, ease.swift) - P(t, CUE.flood - 0.02, CUE.flood + 0.62, ease.swift);
  const up2 = P(t, CUE.pill2 - 0.2, CUE.pill2 + 0.4, ease.swift);
  const k = small + up2;
  const intro = 1 + 0.3 * Math.exp(-t * 6); // already moving on the first frame
  return { x: lerp(CX, 594, k), y: lerp(720, 300, k) + 10 * Math.sin(t * 0.9) * (1 - k), s: Math.exp(lerp(0, Math.log(0.235), k)) * intro * (1 + 0.045 * Math.min(t, CUE.land) * (1 - k)), k };
}
const zeroAt = (t) => { const c = clockAt(t); return { x: c.x + (SLOT_X[3] + SLOT_W[3] / 2) * c.s, y: c.y, d: 92 * c.s }; };

function makeClock(parent) {
  const root = el('div', 'clock', parent);
  const slot = (i) => {
    const m = el('div', 'slot', root);
    Object.assign(m.style, { left: px(SLOT_X[i]), top: px(-SLOT_H / 2), width: px(SLOT_W[i]), height: px(SLOT_H) });
    return [el('div', 'dg', m), el('div', 'dg', m)];
  };
  const cols = [[slot(0), HOUR], [slot(2), TENS], [slot(3), UNIT]];
  const dots = [-62, 62].map((y) => { const e = el('div', 'colon', root); e.style.left = px(SLOT_X[1] + SLOT_W[1] / 2 - 23); e.style.top = px(y - 23); return e; });
  const dawn = el('div', 'dawn', root, TX.dawn);
  const dawnW = dawn.offsetWidth;
  const face = (e, v) => { if (e.dataset.v !== v) { e.dataset.v = v; e.innerHTML = v === '٠' ? '<i></i>' : v; } };
  return (t, hideUnit) => {
    const c = clockAt(t);
    root.style.transform = `translate(${px(c.x)},${px(c.y)}) scale(${c.s.toFixed(4)})`;
    for (const [[A, B], seq] of cols) {
      let i = seq.length - 1;
      while (i > 0 && t < seq[i][0]) i--;
      const d = t - seq[i][0];
      const gap = i + 1 < seq.length ? seq[i + 1][0] - seq[i][0] : 9;
      const p = i === 0 ? 1 : gap < 0.2 ? P(d, 0, gap) : spring(d, 3.6, 0.72);
      face(A, i > 0 ? seq[i - 1][1] : '');
      face(B, seq[i][1]);
      const mine = seq === UNIT && hideUnit;
      set(A, { y: SLOT_H * p, o: p < 0.999 && !mine ? 1 - clamp(p) * 0.6 : 0 });
      set(B, { y: SLOT_H * (p - 1), o: mine ? 0 : 1 });
    }
    // the colon breathes once a second and jumps on every roll
    const beat = 1 - 0.28 * Math.pow(Math.abs(Math.sin(Math.PI * (t / b(2)))), 6);
    const jump = wobble(t - CUE.tick, 4, 0.4) + wobble(t - CUE.eight, 4, 0.4);
    dots.forEach((e, i) => set(e, { y: (i ? 1 : -1) * 30 * jump, s: beat }));
    // the word: rises from under the digits, then stays beside the small clock
    const inn = P(t, CUE.dawn, CUE.dawn + 0.34, ease.snap);
    const out = P(t, CUE.flood - 0.06, CUE.flood + 0.1);
    const k = clamp(c.k);
    const s = lerp(1, 1.42, k);
    set(dawn, { x: lerp(-dawnW / 2, SLOT_X[0] - 60 - (dawnW * (1 + s)) / 2, k), y: lerp(250 + 90 * (1 - inn), -98, k), s, o: inn * (1 - out) * clamp(Math.abs(1 - 2 * k) * 1.5 - 0.4), blur: 18 * (1 - inn) + 14 * (1 - Math.abs(1 - 2 * k)) });
  };
}

// ---- headlines: a mask line clipped at an edge of the shape; words slide out from behind it, a green light runs through -----------
function makeHead(parent, words, { size, a, z, edge, side = 'top', base, gap = 26, dx = 0 }) {
  const box = el('div', 'head', parent);
  const h = Math.round(size * 1.4);
  box.style.height = px(h);
  const list = words.map((w, i) => {
    const s = el('span', '', box, w);
    s.style.fontSize = px(size);
    s.style.backgroundImage = `linear-gradient(90deg, ${base} 0%, ${base} 40%, ${GREEN} 50%, ${GREEN} 56%, transparent 66%)`;
    s.style.backgroundSize = '320% 100%';
    return [s, i];
  });
  return (t) => {
    const on = t >= a && t < z;
    if (!on) { if (box.style.display !== 'none') box.style.display = 'none'; return; }
    if (box.style.display === 'none') box.style.display = '';
    const g = edge(t);
    const y = side === 'top' ? g - gap - h : g + gap;
    box.style.transform = `translate(${px(dx)},${px(y)})`;
    // the clip reaches exactly to the shape's edge
    box.style.clipPath = side === 'top' ? `inset(-40px 0 ${-gap}px 0)` : `inset(${-gap}px 0 -60px 0)`;
    for (const [s, i] of list) {
      const t0 = a + i * b(0.25);
      const p = spring(t - t0, 2.7, 0.8);
      const q = P(t, z - 0.17 + i * 0.02, z - 0.02 + i * 0.01, ease.inCubic);
      const dir = side === 'top' ? 1 : -1;
      s.style.backgroundPosition = `${lerp(0, 100, P(t, t0 + 0.02, t0 + 0.55, ease.outQuad)) * -1 + 100}% 0`;
      set(s, { y: dir * (h + gap) * (1 - p + q), sy: 1 + 0.25 * Math.max(0, 1 - p) + 0.2 * q, o: t < t0 ? 0 : 1, blur: 7 * q });
    }
  };
}

// ---- dot-grid ground: every hit sends a wave through it; the lit card spills light on it --------------------------------------------
function makeGround(parent, ink, hits) {
  const c = el('canvas', '', parent);
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const pts = [];
  for (let y = 24; y < H + 40; y += 56) for (let x = 14; x < W + 40; x += 56) pts.push([x + 0, y, hash(x * 3.1 + y * 7.7)]);
  return (t, S, lit) => {
    g.clearRect(0, 0, W, H);
    if (lit > 0) {
      const r = g.createRadialGradient(S.cx, S.cy, 40, S.cx, S.cy, 760);
      r.addColorStop(0, `rgba(240,241,242,${(0.085 * lit).toFixed(3)})`); r.addColorStop(1, 'rgba(240,241,242,0)');
      g.fillStyle = r; g.fillRect(0, 0, W, H);
    }
    const live = hits.filter((k) => t > k[0] && t - k[0] < 1.3);
    const drift = (t * 15) % 56;
    for (const [x0, yy, n] of pts) {
      const y0 = yy - drift;
      let x = x0; let y = y0; let e = 0;
      for (const [t0, hx, hy, amp] of live) {
        const d = t - t0; const dx = x0 - hx; const dy = y0 - hy; const D = Math.hypot(dx, dy) || 1;
        const k = Math.exp(-(((D - 1750 * d) / 150) ** 2)) * amp * (1 - d / 1.3);
        x += (dx / D) * 34 * k; y += (dy / D) * 34 * k; e += k;
      }
      const ex = Math.max(S.l - x0, 0, x0 - S.r); const ey = Math.max(S.t - y0, 0, y0 - S.b);
      const spill = lit * 0.34 * Math.exp(-(ex * ex + ey * ey) / 26000);
      const tw = 0.05 * Math.sin(t * (0.8 + n * 1.6) + n * 40);
      const a = clamp(0.115 + tw + spill + 0.62 * e, 0.02, 0.85);
      const r = 2.3 + 3.6 * clamp(e, 0, 1.2);
      g.fillStyle = `rgba(${ink},${a.toFixed(3)})`;
      g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
    }
  };
}

const ICON = {
  bag: '<path d="M14 20h28l3 28a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5z"/><path d="M20 26v-8a8 8 0 0 1 16 0v8"/>',
  check: '<path d="M13 30l11 11 21-24"/>',
};
const icon = (parent, name, size, color, sw = 5) => svgEl(`<svg width="${size}" height="${size}" viewBox="0 0 56 56" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`, parent);

export async function build(ctx) {
  // ---- night ----------------------------------------------------------------------------------------------------------------------
  const night = el('div', 'world night', ctx.stage);
  const hits = [[CUE.tick, CX, 720, 0.55], [CUE.land, TILE.x, 1040, 1], [CUE.pill, CX, 860, 0.7], [CUE.card, CX, 940, 0.6], [CUE.accept, 290, 690, 0.45],
    [CUE.invoice, CX, 520, 0.6], [CUE.qr, CX, 1060, 0.6], [CUE.stock, CX, 960, 0.6], [CUE.pick, CX, 1100, 0.5], [CUE.pick + b(0.5), CX, 1100, 0.5], [CUE.map, CX, 780, 0.6], [CUE.arrive, 330, 940, 0.8],
    ...CUE.hop.map((h, i) => [h, 852, 745 + i * 130, 0.5]), [CUE.zero, ZERO.x, ZERO.y, 0.9]];
  const ground = makeGround(night, '240,241,242', hits);
  const cam = el('div', 'cam', night);
  const clock = makeClock(cam);
  const L = TX.lines;
  const tilt = el('div', 'abs', cam);
  Object.assign(tilt.style, { width: px(W), height: px(H), transformOrigin: '540px 860px' });
  const heads = [
    makeHead(tilt, L.order, { size: 158, a: CUE.order, z: CUE.card + 0.02, edge: (t) => nightShape(t).t, base: DAY }),
    makeHead(tilt, L.asleep, { size: 158, a: CUE.asleep, z: CUE.card + 0.06, edge: (t) => nightShape(t).b, side: 'bottom', base: DAY, gap: 14 }),
    makeHead(tilt, L.accept, { size: 140, a: CUE.accept, z: CUE.invoice + 0.02, edge: (t) => nightShape(t).t, base: DAY, gap: 18 }),
    makeHead(tilt, L.invoice, { size: 138, a: CUE.print[0], z: CUE.stock + 0.04, edge: (t) => nightShape(t).b, side: 'bottom', base: DAY, gap: 24 }),
    makeHead(tilt, L.stock, { size: 106, a: CUE.stock + b(0.75), z: CUE.map + 0.02, edge: (t) => nightShape(t).t, base: DAY, gap: 18 }),
    makeHead(tilt, L.courier, { size: 138, a: CUE.map + b(0.75), z: CUE.recap + 0.04, edge: (t) => nightShape(t).b, side: 'bottom', base: DAY, gap: 12 }),
  ];

  // "4 steps" rides on the list, then settles above "0 clicks"
  const four = el('div', 'head', tilt); const steps = el('div', 'head', tilt); const clicks = el('div', 'head', tilt);
  for (const [e, w, s] of [[four, TX.count.four, 230], [steps, TX.count.steps, 170], [clicks, TX.count.clicks, 170]]) {
    const sp = el('span', '', e, w); sp.style.fontSize = px(s); sp.style.color = DAY; sp.style.background = 'none'; sp.style.padding = '0';
    e.style.width = 'auto'; e.style.overflow = 'visible';
  }
  const wF = four.offsetWidth; const wS = steps.offsetWidth; const wC = clicks.offsetWidth;

  const shadow = el('div', 'shadow', tilt);
  const teeth = svgEl(`<svg class="teeth" width="624" height="24" viewBox="0 0 624 24"><path fill="${DAY}" d="M0 0H624V2${Array.from({ length: 24 }, (_, i) => `L${624 - i * 26 - 13} 22L${624 - i * 26 - 26} 2`).join('')}Z"/></svg>`, tilt);
  const shape = el('div', 'shape', tilt);
  const edge = el('div', 'edge', tilt);
  const sheen = el('div', 'sheen', shape);

  // notification
  const pill = el('div', 'pane', shape);
  const pT = el('div', '', pill, TX.pill.title); Object.assign(pT.style, { right: '176px', top: '34px', font: '700 54px/1.3 var(--ui)' });
  const pN = el('div', '', pill, TX.pill.time); Object.assign(pN.style, { left: '52px', top: '46px', font: '500 36px/1.3 var(--ui)', color: 'var(--grey)' });
  pill.style.width = '800px'; pill.style.height = '188px';

  // what survives from the notification to the card to the receipt: number, two lines, total
  const id = el('div', 'sh', shape, TX.order.no); id.style.fontWeight = '700'; id.style.direction = 'ltr'; id.style.transformOrigin = '100% 0';
  const idTag = el('div', 'sh', shape, TX.order.title); Object.assign(idTag.style, { font: '700 56px/1.3 var(--ui)', right: '54px', top: '50px' });
  const rows = TX.order.rows.map(([n, q], i) => el('div', 'row', shape, `<span>${n}<em>${q}</em></span><span>${TX.invoice.rows[i][1]}</span>`));
  const total = el('div', 'row', shape, `<span>${TX.order.total}</span><span>${TX.invoice.total[1]}</span>`); total.style.fontWeight = '700';
  const cardLine = el('div', 'sh', shape); Object.assign(cardLine.style, { height: '2px', background: 'var(--hair)', left: '54px', right: '54px', top: '500px' });
  const thumbs = [
    '<svg width="52" height="58" viewBox="0 0 52 58" fill="none"><path d="M9 10h34l5 42a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#121416"/><path d="M9 2h34v10H9z" fill="#6d7478"/><circle cx="26" cy="35" r="9" fill="#00db33"/></svg>',
    '<svg width="60" height="54" viewBox="0 0 60 54" fill="none"><path d="M6 6h36v28a14 14 0 0 1-14 14h-8A14 14 0 0 1 6 34z" fill="#121416"/><path d="M42 14h5a8 8 0 0 1 0 16h-5" stroke="#121416" stroke-width="6"/></svg>',
  ].map((s) => el('div', 'thumb', shape, s));

  // receipt
  const inv = el('div', 'pane', shape); inv.style.width = '624px'; inv.style.height = '780px';
  const iT = el('div', '', inv, TX.invoice.title); Object.assign(iT.style, { right: '48px', top: '40px', font: '700 46px/1.3 var(--ui)' });
  const dashes = [172, 326].map((y) => { const d = el('div', 'dash', inv); Object.assign(d.style, { top: px(y), left: '48px', right: '48px' }); return d; });
  const sums = TX.invoice.sums.map(([k, v], i) => { const r = el('div', 'row', inv, `<span>${k}</span><span>${v}</span>`); Object.assign(r.style, { right: '48px', width: '528px', top: px(346 + i * 52), fontSize: '30px', fontWeight: '500', color: 'var(--grey)' }); return r; });
  const qc = el('canvas', '', inv); const QS = 198; const qn = QR.length; const qm = QS / qn;
  qc.width = 400; qc.height = 400; Object.assign(qc.style, { left: px((624 - 400) / 2), top: px(546 + QS / 2 - 200) });
  const qg = qc.getContext('2d');
  const mods = [];
  QR.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') { const dx = x - (qn - 1) / 2; const dy = y - (qn - 1) / 2; if (Math.abs(dx) > 3.6 || Math.abs(dy) > 3.6) mods.push([dx * qm, dy * qm, Math.hypot(dx, dy) / qn, hash(x * 9 + y * 57)]); } }));

  // shelf
  const stock = el('div', 'pane', shape); stock.style.width = '800px'; stock.style.height = '690px';
  const sT = el('div', '', stock, TX.stock.title); Object.assign(sT.style, { right: '56px', top: '52px', font: '700 56px/1.3 var(--ui)' });
  const sS = el('div', '', stock, TX.order.rows[0][0]); Object.assign(sS.style, { right: '56px', top: '126px', font: '500 38px/1.3 var(--ui)', color: 'var(--grey)' });
  const cnt = el('div', '', stock); Object.assign(cnt.style, { left: '56px', top: '44px', width: '190px', height: '136px', overflow: 'hidden', direction: 'ltr' });
  const cntD = ['١٢', '١١', '١٠'].map((v) => { const e = el('div', '', cnt, v); Object.assign(e.style, { position: 'absolute', left: '0', top: '0', font: '700 118px/136px var(--ui)' }); return e; });
  const bc = el('canvas', '', stock); bc.width = 800; bc.height = 690; bc.style.right = '0'; bc.style.top = '0';
  const bg = bc.getContext('2d');
  const cubes = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) cubes.push({ i, j, x: 400 + (i - j) * 80 - 40, y: 318 + (i + j) * 46, d: (i + j) * 0.035 + hash(i * 7 + j) * 0.03 });
  cubes.sort((p, q) => p.i + p.j - q.i - q.j);
  const picked = [cubes.find((c) => c.i === 3 && c.j === 2), cubes.find((c) => c.i === 3 && c.j === 1)];

  // map
  const map = el('div', 'pane', shape); map.style.width = '820px'; map.style.height = '730px'; map.style.background = '#dfe3e5';
  const roads = ['M-40 178H860', 'M-40 404H860', 'M-40 610H860', 'M160 -40V780', 'M404 -40V780', 'M660 -40V780', 'M404 404L860 80', 'M-40 520L160 404'];
  const ROUTE = 'M660 178V376Q660 404 632 404H432Q404 404 404 432V582Q404 610 376 610H200';
  const msvg = svgEl(`<svg width="820" height="730" viewBox="0 0 820 730" style="position:absolute;left:0;top:0"><g>
    <rect x="196" y="214" width="172" height="154" rx="18" fill="#cfd5d8"/><rect x="440" y="214" width="184" height="90" rx="18" fill="#d5dadd"/><rect x="-20" y="214" width="144" height="150" rx="18" fill="#d5dadd"/>
    <rect x="440" y="440" width="184" height="134" rx="18" fill="#bfe8cb"/><rect x="696" y="440" width="150" height="134" rx="18" fill="#d5dadd"/><rect x="196" y="440" width="172" height="134" rx="18" fill="#d5dadd"/><rect x="196" y="20" width="172" height="122" rx="18" fill="#d5dadd"/><rect x="440" y="20" width="184" height="122" rx="18" fill="#cfd5d8"/><rect x="696" y="212" width="150" height="156" rx="18" fill="#cfd5d8"/>
    <g stroke="#fff" stroke-width="34" fill="none" stroke-linecap="round">${roads.map((d) => `<path d="${d}"/>`).join('')}</g>
    <path d="${ROUTE}" stroke="${GREEN}" stroke-width="18" fill="none" stroke-linecap="round" class="rt"/></g></svg>`, map);
  const rt = msvg.querySelector('.rt'); const rLen = rt.getTotalLength(); rt.style.strokeDasharray = `${rLen} ${rLen + 60}`;
  const route = (p) => rt.getPointAtLength(rLen * clamp(p));
  const shop = el('div', '', map); Object.assign(shop.style, { left: '606px', top: '124px', width: '108px', height: '108px', borderRadius: '34px', background: INK, display: 'grid', placeItems: 'center' });
  icon(shop, 'bag', 58, DAY, 4.5);
  const pin = svgEl(`<svg width="120" height="150" viewBox="0 0 120 150" style="position:absolute;left:140px;top:460px"><path d="M60 148C60 148 112 96 112 58A52 52 0 0 0 8 58C8 96 60 148 60 148Z" fill="${INK}"/><circle cx="60" cy="58" r="22" fill="${DAY}"/></svg>`, map);
  const chip = el('div', 'chip', map, TX.map.chip); Object.assign(chip.style, { left: '205px', top: '34px', width: '410px', height: '84px' });

  // the four rows
  const rec = el('div', 'pane', shape); rec.style.width = '800px'; rec.style.height = '570px';
  const recRows = TX.recap.map(([n, v], i) => {
    const r = el('div', 'row', rec, `<span>${n}</span><span style="color:var(--grey);font-weight:500">${v}</span>`);
    Object.assign(r.style, { right: '142px', width: '600px', top: px(105 + i * 122 - 36), fontSize: '52px' });
    const ring = el('div', '', rec); Object.assign(ring.style, { right: '60px', top: px(105 + i * 122 - 28), width: '56px', height: '56px', borderRadius: '50%', boxShadow: 'inset 0 0 0 5px #c9ced1' });
    const ok = el('div', '', rec); Object.assign(ok.style, { right: '60px', top: px(105 + i * 122 - 28), width: '56px', height: '56px', borderRadius: '50%', background: GREEN, display: 'grid', placeItems: 'center' });
    icon(ok, 'check', 40, INK, 7);
    return { r, ring, ok, y: 640 + 105 + i * 122 };
  });

  // the dot, above everything at night
  const dot = el('div', 'dot', tilt);
  const dBag = icon(dot, 'bag', 66, INK, 4.6);
  const dNew = el('div', '', dot, TX.order.wait); const dOk = el('div', '', dot, TX.order.ok); const dCheck = icon(dot, 'check', 40, INK, 7);
  for (const e of [dNew, dOk]) Object.assign(e.style, { font: '700 38px/1 var(--ui)', whiteSpace: 'nowrap', width: '200px', marginLeft: '-100px', marginTop: '-22px', textAlign: 'center' });
  for (const [e, s] of [[dBag, 66], [dCheck, 40]]) Object.assign(e.style, { marginLeft: px(-s / 2), marginTop: px(-s / 2) });

  // ---- light: rings that lead the morning ---------------------------------------------------------------------------------------------
  const flood = el('canvas', 'abs', ctx.stage); flood.width = W; flood.height = H;
  const fg = flood.getContext('2d');

  // ---- day ---------------------------------------------------------------------------------------------------------------------------
  const day = el('div', 'world day', ctx.stage);
  const ground2 = makeGround(day, '18,20,22', [[CUE.eight, CX, 720, 0.9], [CUE.morning, CX, 1040, 0.5], [CUE.drop2 + b(0.42), TILE.x, 1010, 1], [CUE.pill2, CX, 860, 0.8], [CUE.done, CX, 800, 0.5], [CUE.logo, CX, 800, 1.2], [CUE.final, 250, 1020, 0.9]]);
  const cam2 = el('div', 'cam', day);
  const clock2 = makeClock(cam2);
  const morn = L.morning.map((w) => { const e = el('div', 'end', cam2, w); Object.assign(e.style, { font: '700 160px/1.36 var(--ui)', color: INK, direction: 'rtl' }); return e; });
  const mw = morn.map((e) => e.offsetWidth); const mGap = 44; const mTot = mw[0] + mw[1] + mGap;
  const tilt2 = el('div', 'abs', cam2);
  Object.assign(tilt2.style, { width: px(W), height: px(H), transformOrigin: '540px 800px' });
  const headDone = makeHead(tilt2, L.done, { size: 136, a: CUE.done, z: CUE.fold + 0.12, edge: (t) => dayShape(t).t, base: INK, gap: 46 });
  const shadow2 = el('div', 'shadow', tilt2);
  const shape2 = el('div', 'shape', tilt2);
  const edge2 = el('div', 'edge', tilt2);
  const sheen2 = el('div', 'sheen', shape2);
  const pill2 = el('div', 'pane', shape2); pill2.style.width = '800px'; pill2.style.height = '188px';
  const qT = el('div', '', pill2, TX.ready.title); Object.assign(qT.style, { right: '176px', top: '30px', font: '700 54px/1.3 var(--ui)' });
  const qS = el('div', '', pill2, TX.ready.sub); Object.assign(qS.style, { direction: 'ltr', right: '176px', top: '104px', font: '500 36px/1.3 var(--ui)', color: 'var(--grey)' });
  const qN = el('div', '', pill2, TX.pill.time); Object.assign(qN.style, { left: '52px', top: '46px', font: '500 36px/1.3 var(--ui)', color: 'var(--grey)' });
  const dot2 = el('div', 'dot', tilt2);
  const d2Check = icon(dot2, 'check', 66, INK, 6); Object.assign(d2Check.style, { marginLeft: '-33px', marginTop: '-33px' });

  // lockup: the real logo file, split into mark and letters
  const src = await (await fetch('assets/logo/logo-black.svg')).text();
  const doc = new DOMParser().parseFromString(src, 'image/svg+xml');
  const paths = [...doc.querySelectorAll('path, polygon, rect')];
  const LW = 800; const LK = LW / 512;
  const logo = svgEl(`<svg width="${LW}" height="${103.9 * LK}" viewBox="0 0 512 103.9" style="position:absolute;left:0;top:0"><g class="m"></g><g class="w"></g></svg>`, tilt2);
  const gM = logo.querySelector('.m'); const gW = logo.querySelector('.w');
  const letters = [];
  paths.forEach((p) => {
    const q = document.importNode(p, true); const mark = q.getAttribute('class') === 'cls-1';
    q.removeAttribute('class'); q.setAttribute('fill', mark ? GREEN : INK);
    (mark ? gM : gW).appendChild(q); if (!mark) letters.push(q);
  });
  const mb = gM.getBBox(); const lb = letters.map((q) => q.getBBox());
  letters.forEach((q, i) => { q._x = lb[i].x; });
  letters.sort((p, q) => p._x - q._x);
  const LOGO_Y = 640; const mcxPx = (mb.x + mb.width / 2) * LK;
  const tags = TX.tagline.map((raw, i) => { const w = i ? raw.replace(/\.$/, '') : raw; const e = el('div', 'end', tilt2, w); Object.assign(e.style, { font: '700 100px/1.36 var(--ui)', direction: 'rtl' }); return { e, w: e.offsetWidth, y: 800 + i * 128, t: [CUE.tag, CUE.tag2][i] }; });
  const stop = el('div', 'dot', tilt2);
  const stopX = CX - tags[1].w / 2 - 32; const stopY = tags[1].y + 92;
  const url = el('div', 'end', tilt2, TX.url); Object.assign(url.style, { font: '600 50px/1.3 var(--ui)', direction: 'ltr' });
  const phone = el('div', 'end', tilt2, TX.phone); Object.assign(phone.style, { font: '600 50px/1.3 var(--ui)', direction: 'ltr' });
  const uw = url.offsetWidth; const pw = phone.offsetWidth;

  // ---- the dot's path ------------------------------------------------------------------------------------------------------------------
  const FLOOR = 1040;
  const mapO = [130, 420];
  const DX = [[0, TILE.x], [CUE.card, 291], [CUE.invoice, 304], [CUE.qr, CX], [CUE.stock, 436], [CUE.map, mapO[0] + 660]];
  const DY = [[0, TILE.y], [CUE.asleep, 784], [CUE.card, 694], [CUE.invoice, 498], [CUE.qr, 420 + 546 + QS / 2], [CUE.stock, 734], [CUE.map, mapO[1] + 178]];
  const DW = [[0, 92], [CUE.pill, 116], [CUE.card, 196], [CUE.invoice, 60], [CUE.qr, 40], [CUE.stock, 34], [CUE.pick + 0.33, 46], [CUE.pick + b(0.5) + 0.33, 58], [CUE.map, 60]];
  const DH = [[0, 92], [CUE.pill, 116], [CUE.card, 76], [CUE.invoice, 60], [CUE.qr, 40], [CUE.stock, 34], [CUE.pick + 0.33, 46], [CUE.pick + b(0.5) + 0.33, 58], [CUE.map, 60]];
  const DR = [[0, 46], [CUE.pill, 36], [CUE.card, 38], [CUE.invoice, 30], [CUE.qr, 10], [CUE.stock, 30], [CUE.map, 30]];
  const ARC = [[CUE.card, 0.4, 0], [CUE.invoice, 0.36, 60], [CUE.qr, 0.4, -120], [CUE.stock, 0.4, 170], [CUE.map, 0.4, 90]];
  const GO = CUE.map + b(0.5);
  const hopTo = recRows.map((r) => ({ x: 852, y: r.y }));
  const fall = (t, t0, tl, tp, from, floor, top) => {
    if (t < tl) { const p = P(t, t0, tl, ease.inQuad); return lerp(from, floor, p); }
    return lerp(floor, top, P(t, tl, tp, ease.outQuad));
  };
  function dotPos(t) {
    if (t < CUE.drop) { const z = zeroAt(t); return { x: z.x, y: z.y - 26 * P(t, CUE.lit, CUE.drop, ease.outCubic), w: z.d, h: z.d, r: z.d / 2, ball: 1 }; }
    if (t < CUE.pill) {
      const z = zeroAt(CUE.drop);
      return { x: lerp(z.x, TILE.x, P(t, CUE.drop, CUE.pill)), y: fall(t, CUE.drop, CUE.land, CUE.pill, z.y - 26, FLOOR, TILE.y), w: 92, h: 92, r: 46, ball: 1 };
    }
    if (t < CUE.recap) {
      let y = trk(t, DY, [3.1, 0.84]); const x = trk(t, DX, [3.1, 0.84]);
      for (const [t0, d, a] of ARC) y -= a * Math.sin(Math.PI * P(t, t0, t0 + d, ease.outQuad));
      const o = { x, y, w: trk(t, DW, [4, 0.7]), h: trk(t, DH, [4, 0.7]), r: trk(t, DR, [4, 1]), ball: 0 };
      if (t > GO) { const p = route(P(t, GO, CUE.arrive, ease.inOutCubic)); o.x = mapO[0] + p.x; o.y = mapO[1] + p.y; }
      return o;
    }
    const pts = [{ x: mapO[0] + 200, y: mapO[1] + 610, d: 60 }, ...hopTo.map((h) => ({ ...h, d: 56 })), { x: ZERO.x, y: ZERO.y, d: ZERO.d }];
    const ts = [CUE.recap, ...CUE.hop, CUE.zero];
    let i = 0;
    while (i < 4 && t >= ts[i + 1]) i++;
    const p = P(t, ts[i], ts[i + 1]);
    const A = pts[i]; const Z = pts[i + 1];
    const hgt = i === 0 ? 210 : i === 4 ? 330 : 54;
    const side = i > 0 && i < 4 ? 46 * Math.sin(Math.PI * p) : 0;
    const d = lerp(A.d, Z.d, P(p, 0.4, 1, ease.outCubic));
    return { x: lerp(A.x, Z.x, i === 0 ? ease.outSine(p) : p) + side, y: lerp(A.y, Z.y, p) - 4 * hgt * p * (1 - p), w: d, h: d, r: d / 2, ball: 1 };
  }
  const T_DROP2 = CUE.drop2 + b(0.42);
  function dot2Pos(t) {
    if (t < CUE.drop2) { const z = zeroAt(t); return { x: z.x, y: z.y - 26 * P(t, CUE.drop2 - b(0.25), CUE.drop2, ease.outCubic), w: z.d, h: z.d, r: z.d / 2, ball: 1 }; }
    if (t < CUE.pill2) { const z = zeroAt(CUE.drop2); return { x: lerp(z.x, TILE.x, P(t, CUE.drop2, CUE.pill2)), y: fall(t, CUE.drop2, T_DROP2, CUE.pill2, z.y - 26, 1010, TILE.y), w: 92, h: 92, r: 46, ball: 1 }; }
    const f = P(t, CUE.fold, CUE.logo, ease.inOutCubic);
    const s = trk(t, [[0, 92], [CUE.pill2, 116], [CUE.fold, 100]], [4, 0.7]);
    return { x: lerp(TILE.x, CX, f), y: lerp(TILE.y, LOGO_Y, f) - 60 * Math.sin(Math.PI * f), w: s, h: s, r: trk(t, [[0, 46], [CUE.pill2, 36], [CUE.fold, 50]], [4, 1]), ball: 0 };
  }
  foldTo = dot2Pos;
  const LANDS = [[CUE.land, 0.34], [CUE.hop[0], 0.26], [CUE.hop[1], 0.26], [CUE.hop[2], 0.26], [CUE.hop[3], 0.26], [CUE.zero, 0.34], [T_DROP2, 0.34]];
  function putDot(e, pos, t, extra = 1, o = 1) {
    const p = pos(t); const q = pos(t - 1 / 240);
    const vx = (p.x - q.x) * 240; const vy = (p.y - q.y) * 240; const v = Math.hypot(vx, vy);
    let st = p.ball ? Math.min(0.42, v / 7200) : Math.min(0.16, v / 16000);
    let sx = 1; let sy = 1; let rot = 0;
    if (p.ball && v > 60) { rot = (Math.atan2(vy, vx) * 180) / Math.PI - 90; sy = 1 + st; sx = 1 - st * 0.55; } else { sx = 1 + (Math.abs(vx) > Math.abs(vy) ? st : -st * 0.4); sy = 1 + (Math.abs(vx) > Math.abs(vy) ? -st * 0.4 : st); }
    let dy = 0;
    for (const [t0, a] of LANDS) { const d = t - t0; if (d > -0.001 && d < 0.5) { const w = wobble(d + 0.012, 5.2, 0.34) * a; if (p.ball && d < 0.09) rot *= clamp(d / 0.09); sx *= 1 + w; sy *= 1 - w; dy += (p.h / 2) * w; } }
    e.style.width = px(p.w); e.style.height = px(p.h); e.style.borderRadius = px(p.r);
    set(e, { x: p.x - p.w / 2, y: p.y - p.h / 2 + dy, r: rot, sx: sx * extra, sy: sy * extra, o });
    return p;
  }
  function putShape(S, e, sh, ed, t, morphs, bgc, shadowCss, light) {
    e.style.width = px(S.w); e.style.height = px(S.h); e.style.borderRadius = px(S.q); e.style.background = bgc;
    e.style.transform = `translate(${px(S.l)},${px(S.t)})`;
    sh.style.width = px(S.w); sh.style.height = px(S.h); sh.style.borderRadius = px(S.q); sh.style.boxShadow = shadowCss;
    sh.style.transform = `translate(${px(S.l)},${px(S.t)})`;
    // a light runs once around the border on every change
    let last = -9; for (const m of morphs) if (t >= m) last = m;
    const p = P(t, last, last + 0.75, ease.outCubic); const o = Math.sin(Math.PI * clamp(P(t, last, last + 0.75))) * light;
    ed.style.width = px(S.w - 8); ed.style.height = px(S.h - 8); ed.style.borderRadius = px(S.q);
    ed.style.transform = `translate(${px(S.l)},${px(S.t)})`;
    const a = 20 + 380 * p;
    ed.style.background = `conic-gradient(from ${a.toFixed(1)}deg at 50% 50%, transparent 0deg 210deg, ${GREEN}00 220deg, ${GREEN} 320deg, #ffffff 345deg, transparent 352deg)`;
    ed.style.opacity = o.toFixed(3);
  }
  const inUp = (e, t, a, z, i = 0, extra = {}) => { const w = win(t, a + i * 0.035, z); const s = spring(t - a - i * 0.035, 3.2, 0.8); set(e, { y: 46 * (1 - s) - 14 * w.x, s: 1 - 0.04 * w.x, o: w.o, blur: 10 * (1 - w.i) + 9 * w.x, ...extra }); };
  /** The side of the slab the viewer sees, from the lean: stacked hard shadows. */
  const slab = (rx, ry, depth, c) => { let o = ''; for (let i = 1; i <= 7; i++) { const k = (i / 7) * depth; o += `${(-ry * 0.16 * k).toFixed(2)}px ${(2.2 * k * 0.55 + rx * 0.1 * k).toFixed(2)}px 0 ${c},`; } return o; };
  /** A soft window reflection that slides as the card leans. */
  const gloss = (e, S, ry, rx, off) => { const x = 50 + ry * 9 + rx * 4; e.style.background = `linear-gradient(112deg, rgba(255,255,255,0) ${(x - 24).toFixed(1)}%, rgba(255,255,255,.85) ${(x - 7).toFixed(1)}%, rgba(255,255,255,.85) ${(x + 3).toFixed(1)}%, rgba(255,255,255,0) ${(x + 9).toFixed(1)}%)`; e.style.opacity = (1 - off).toFixed(3); };
  /** Slow push inside every step, released by the next change. */
  const breathe = (t, ms, end, z) => {
    let i = -1; while (i + 1 < ms.length && t >= ms[i + 1]) i++;
    if (i < 0) return 1;
    const q = clamp((t - ms[i]) / ((ms[i + 1] ?? end) - ms[i])); const from = i ? 1 + z : 1;
    return from + (1 + z * q - from) * spring(t - ms[i], 2.2, 0.9);
  };
  const showIf = (e, on) => { const d = on ? '' : 'none'; if (e.style.display !== d) e.style.display = d; return on; };

  const cubeFace = (x, y, s, g) => {
    const w = 72 * s; const h = 42 * s; const k = 74 * s;
    const c = g ? ['#00db33', '#00a82a', '#00702f'] : ['#ffffff', '#dbdfe1', '#c0c6c9'];
    const quad = (f, ...q) => { bg.fillStyle = f; bg.beginPath(); q.forEach(([a, d], i) => (i ? bg.lineTo(a, d) : bg.moveTo(a, d))); bg.closePath(); bg.fill(); };
    quad(c[1], [x - w, y], [x, y + h], [x, y + h + k], [x - w, y + k]);
    quad(c[2], [x + w, y], [x, y + h], [x, y + h + k], [x + w, y + k]);
    quad(c[0], [x, y - h], [x + w, y], [x, y + h], [x - w, y]);
const N = [x, y - h]; const E = [x + w, y]; const So = [x, y + h]; const We = [x - w, y];
    const at = (A, B, q) => [lerp(A[0], B[0], q), lerp(A[1], B[1], q)];
    const p0 = at(So, E, 0.41); const p1 = at(So, E, 0.59); // the tape: over the top and down the side
    quad(g ? '#7dfb98' : '#e3e6e8', at(We, N, 0.41), at(We, N, 0.59), p1, p0);
    quad(g ? '#00a344' : '#adb4b8', p0, p1, [p1[0], p1[1] + k * 0.34], [p0[0], p0[1] + k * 0.34]);
  };
  const MORPH = [CUE.pill, CUE.card, CUE.invoice, CUE.qr, CUE.stock, CUE.map, CUE.recap];
  const OPEN_X = ZERO.x; const OPEN_Y = ZERO.y;

  return (t) => {
    const full = t > CUE.flood + 0.75;
    // ---- night ------------------------------------------------------------------------------------------------------------------
    if (showIf(night, !full)) {
      const S = nightShape(t);
      const on = t >= CUE.pill && t < CUE.zero + 0.34;
      const lit = P(t, CUE.pill, CUE.pill + 0.3) * (1 - P(t, CUE.zero, CUE.zero + 0.3));
      ground(t, on ? S : { l: 5e3, r: 5e3, t: 5e3, b: 5e3, cx: CX, cy: 800 }, lit);
      const push = breathe(t, [...MORPH, CUE.zero], CUE.flood, 0.045) + 0.05 * P(t, CUE.hole, CUE.flood, ease.inCubic);
      let kick = 0; for (const h of [CUE.land, CUE.accept, CUE.zero]) kick += wobble(t - h, 6, 0.3);
      set(cam, { s: push, y: 9 * kick, r: 0.25 * Math.sin(t * 0.7) });
      clock(t, t >= CUE.lit && t < CUE.land);
      heads.forEach((h) => h(t));

      // four steps / zero clicks
      const fOn = t >= CUE.recap + b(0.25) && !full;
      if (showIf(four, fOn)) {
        const g = P(t, CUE.zero - 0.06, CUE.zero + 0.34, ease.swift);
        const baseY = S.t - 250; const y4 = lerp(baseY, 560, g);
        const i4 = spring(t - CUE.recap - b(0.25), 2.8, 0.8); const iS = spring(t - CUE.recap - b(0.5), 2.8, 0.8);
        showIf(steps, true);
        set(four, { x: 806 - wF / 2, y: y4 - 22 + 260 * (1 - i4), o: clamp(i4 * 3), blur: 12 * clamp(1 - i4) });
        set(steps, { x: 700 - wS, y: y4 + 30 + 260 * (1 - iS), o: clamp(iS * 3), blur: 12 * clamp(1 - iS) });
      } else showIf(steps, false);
      if (showIf(clicks, t >= CUE.zero)) {
        const k = spring(t - CUE.zero - 0.02, 3, 0.7);
        set(clicks, { x: 700 - wC - 150 * (1 - k), y: ZERO.y - 126, o: clamp(k * 2.5), blur: 14 * clamp(1 - k), skx: 9 * (1 - k) });
      }

      // the card leans into every change and never sits still
      let ry = 0; let rx = 0;
      MORPH.forEach((m, i) => { const w = wobble(t - m, 1.9, 0.42); ry += (i % 2 ? 1 : -1) * 9 * w; rx += 6 * w; });
      const flat = P(t, CUE.pill, CUE.pill + 0.5, ease.inOutSine) * (1 - P(t, CUE.zero + 0.2, CUE.hole + 0.1, ease.inOutSine));
      ry = (ry + 5.2 * Math.sin(t * 1.25)) * flat; rx = (rx + 3.2 * Math.cos(t * 1.05)) * flat;
      tilt.style.transform = `perspective(1700px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;

      for (const e of [shape, shadow, edge]) showIf(e, on);
      if (on) {
        const toZ = P(t, CUE.zero, CUE.zero + 0.24, ease.inOutQuad);
        const c0 = P(t, CUE.pill, CUE.pill + 0.1);
        putShape(S, shape, shadow, edge, t, MORPH, toZ > 0 ? mixHex(DAY, GREEN, toZ) : mixHex(GREEN, DAY, c0), `${slab(rx, ry, lerp(9, 1.5, P(t, CUE.invoice, CUE.invoice + 0.2) * (1 - P(t, CUE.stock, CUE.stock + 0.2))) * (1 - toZ), '#aab2b6')}${(-ry * 3).toFixed(1)}px ${(46 + rx * 4).toFixed(1)}px 110px rgba(0,0,0,${(0.6 * lit).toFixed(3)})`, 1);
        gloss(sheen, S, ry, rx, toZ);
        shape.style.opacity = (1 - P(t, CUE.zero + 0.2, CUE.zero + 0.33)).toFixed(3);

        // notification
        if (showIf(pill, t < CUE.card + 0.2)) { inUp(pT, t, CUE.pill + 0.06, CUE.card + 0.1); inUp(pN, t, CUE.pill + 0.12, CUE.card + 0.08); }
        // number, rows, total: one set of words for three states
        const c1 = spring(t - CUE.card, 3, 0.86); const v1 = spring(t - CUE.invoice, 3, 0.86);
        const gone = P(t, CUE.stock - 0.02, CUE.stock + 0.12);
        if (showIf(id, t < CUE.stock + 0.15)) {
          const wI = win(t, CUE.pill + 0.14, 99);
          id.style.right = px(lerp(lerp(176, 214, c1), 48, v1)); id.style.top = px(lerp(lerp(110, 50, c1), 104, v1)); id.style.fontSize = px(lerp(lerp(36, 56, c1), 34, v1));
          id.style.color = mixHex(mixHex('#6d7478', INK, clamp(c1)), '#6d7478', clamp(v1));
          set(id, { y: 30 * (1 - spring(t - CUE.pill - 0.14, 3.2, 0.8)), o: wI.o * (1 - gone), blur: 9 * (1 - wI.i) + 9 * gone });
        }
        if (showIf(idTag, t >= CUE.card && t < CUE.invoice + 0.2)) inUp(idTag, t, CUE.card + 0.04, CUE.invoice + 0.1);
        rows.forEach((r, i) => {
          if (!showIf(r, t >= CUE.card && t < CUE.stock + 0.15)) return;
          const s = spring(t - CUE.card - 0.12 - i * 0.07, 2.9, 0.8); const w = win(t, CUE.card + 0.1 + i * 0.07, 99);
          r.style.right = px(lerp(174, 48, v1)); r.style.width = px(lerp(572, 528, v1)); r.style.top = px(lerp(196 + i * 140, 196 + i * 58, v1)); r.style.fontSize = px(lerp(44, 32, v1));
          set(r, { y: 80 * (1 - s), o: w.o * (1 - gone), blur: 10 * (1 - w.i) + 9 * gone });
        });
        thumbs.forEach((e, i) => {
          if (!showIf(e, t >= CUE.card && t < CUE.invoice + 0.3)) return;
          e.style.right = '54px'; e.style.top = px(180 + i * 140);
          const s = spring(t - CUE.card - 0.1 - i * 0.08, 3.6, 0.6); const x = P(t, CUE.invoice, CUE.invoice + 0.16, ease.inCubic);
          set(e, { s: Math.max(0.001, s * (1 - x)), r: -14 * (1 - s) + 30 * x, o: clamp(s * 4) * (1 - x) });
        });
        if (showIf(total, t >= CUE.card && t < CUE.stock + 0.15)) {
          const w = win(t, CUE.card + 0.26, 99); const s = spring(t - CUE.card - 0.26, 2.9, 0.8);
          total.style.right = px(lerp(54, 48, v1)); total.style.width = px(lerp(692, 528, v1)); total.style.top = px(lerp(538, 456, v1)); total.style.fontSize = px(lerp(66, 48, v1));
          set(total, { y: 80 * (1 - s), o: w.o * (1 - gone), blur: 10 * (1 - w.i) + 9 * gone });
        }
        if (showIf(cardLine, t >= CUE.card && t < CUE.invoice + 0.2)) set(cardLine, { sx: spring(t - CUE.card - 0.2, 2.6, 1) * (1 - P(t, CUE.invoice, CUE.invoice + 0.14)), origin: '100% 50%' });

        // receipt
        const tOn = t >= CUE.invoice && t < CUE.stock + 0.2;
        showIf(teeth, tOn);
        if (tOn) { const k = spring(t - CUE.invoice - 0.12, 4, 0.9) * (1 - P(t, CUE.stock, CUE.stock + 0.14)); set(teeth, { x: S.l, y: S.b - 1, sx: S.w / 624, sy: Math.max(0.001, k), origin: '0 0' }); }
        if (showIf(inv, tOn)) {
          inUp(iT, t, CUE.invoice + 0.06, CUE.stock + 0.1);
          dashes.forEach((d, i) => set(d, { sx: spring(t - [CUE.print[0], CUE.print[2]][i], 3, 1), o: 1 - gone, origin: '100% 50%' }));
          sums.forEach((r, i) => inUp(r, t, CUE.print[2 + i] - 0.03, CUE.stock + 0.1));
          qg.clearRect(0, 0, 400, 400); qg.fillStyle = INK; qg.globalAlpha = 1 - gone;
          for (const [mx, my, d, n] of mods) {
            const k = spring(t - CUE.qr - 0.03 - d * 0.34 - n * 0.05, 3.4, 0.62); if (k <= 0) continue;
            const s = qm * 1.02 * clamp(k, 0, 1.25); qg.fillRect(200 + mx * (0.1 + 0.9 * k) - s / 2, 200 + my * (0.1 + 0.9 * k) - s / 2, s, s);
          }
        }

        // shelf
        if (showIf(stock, t >= CUE.stock && t < CUE.map + 0.25)) {
          inUp(sT, t, CUE.stock + 0.08, CUE.map + 0.1); inUp(sS, t, CUE.stock + 0.14, CUE.map + 0.1); inUp(cnt, t, CUE.stock + 0.12, CUE.map + 0.1);
          const ks = [1, spring(t - CUE.pick - 0.05, 3.6, 0.7), spring(t - CUE.pick - b(0.5) - 0.05, 3.6, 0.7)];
          const pos = ks[1] + ks[2];
          cntD.forEach((e, i) => set(e, { y: 150 * (pos - i) * (i ? 1 : 1), o: Math.abs(pos - i) < 0.98 ? 1 : 0 }));
          bg.clearRect(0, 0, 800, 690);
          const out = P(t, CUE.map, CUE.map + 0.16, ease.inQuad);
          bg.globalAlpha = 1 - out;
          for (const c of cubes) {
            const s = spring(t - CUE.stock - 0.16 - c.d, 2.6, 0.62); if (s <= 0) continue;
            const pi = picked.indexOf(c);
            let x = c.x; let y = c.y - 190 * (1 - s); let k = 1; let gr = false;
            if (pi >= 0) {
              const t0 = CUE.pick + pi * b(0.5); gr = t >= t0 - b(0.5);
              const u = P(t, t0 - 0.1, t0 + 0.36, ease.inOutCubic);
              x = lerp(c.x, 436 - 140, u); y = lerp(c.y, 734 - 620, u) - 150 * Math.sin(Math.PI * u) * (1 - u * 0.4); k = lerp(1, 0.12, ease.inQuad(u));
              if (gr && t < t0) y -= 12 * wobble(t - t0 + b(0.5), 4, 0.3);
              if (u >= 1) continue;
            }
            bg.globalAlpha = clamp(s * 2.2) * (1 - out);
            cubeFace(x, y, k * clamp(0.6 + 0.4 * s, 0, 1.05), gr);
          }
          bg.globalAlpha = 1;
        }

        // map
        if (showIf(map, t >= CUE.map && t < CUE.recap + 0.22)) {
          const k = spring(t - CUE.map, 2.4, 0.95); const w = win(t, CUE.map, CUE.recap + 0.16, 0.16, 0.14);
          set(map, { o: w.o }); set(msvg, { s: 1.5 - 0.5 * k, origin: '80% 25%' });
          rt.style.strokeDashoffset = rLen * (1 - P(t, GO, CUE.arrive, ease.inOutCubic)); rt.style.opacity = t > GO + 0.02 ? 1 : 0;
          set(shop, { s: Math.max(0.001, spring(t - CUE.map - 0.1, 3.6, 0.6)) });
          const a = spring(t - CUE.arrive + 0.06, 3.6, 0.5); set(pin, { s: Math.max(0.001, a), y: -40 * (1 - a), origin: '50% 100%', o: a > 0 ? 1 : 0 });
          const c = spring(t - CUE.arrive, 3, 0.75); set(chip, { y: -150 * (1 - c), sx: 0.6 + 0.4 * c, o: c > 0 ? 1 : 0 });
        }

        // the four rows
        if (showIf(rec, t >= CUE.recap && t < CUE.zero + 0.2)) {
          const x = P(t, CUE.zero - 0.02, CUE.zero + 0.12, ease.inQuad);
          recRows.forEach(({ r, ring, ok }, i) => {
            const s = spring(t - CUE.recap - 0.06 - i * 0.05, 3, 0.8); const w = win(t, CUE.recap + 0.06 + i * 0.05, 99, 0.18);
            const h = CUE.hop[i]; const k = spring(t - h, 4.4, 0.5); const bump = wobble(t - h, 4, 0.4);
            set(r, { x: -10 * bump, y: 60 * (1 - s), o: w.o * (1 - x), blur: 9 * (1 - w.i) + 8 * x });
            set(ring, { s: s, o: w.o * (1 - x) });
            set(ok, { s: Math.max(0.001, k), o: (t >= h ? 1 : 0) * (1 - x) });
          });
        }
      } else { showIf(teeth, false); }

      // the dot
      const g0 = P(t, CUE.lit, CUE.lit + 0.12);
      const dOn = t >= CUE.lit;
      if (showIf(dot, dOn)) {
        const life = t > CUE.zero + 0.3 ? 1 + 0.05 * Math.sin((t - CUE.zero) * 7) - 0.32 * P(t, CUE.hole + 0.1, CUE.flood - 0.08, ease.inOutCubic) + 3 * P(t, CUE.flood - 0.08, CUE.flood + 0.06, ease.inCubic) : 1 + 0.55 * wobble(t - CUE.lit, 4.2, 0.35);
        const pulse = 1 + 0.5 * wobble(t - CUE.pick - 0.33, 4, 0.35) + 0.5 * wobble(t - CUE.pick - b(0.5) - 0.33, 4, 0.35) + 0.35 * wobble(t - CUE.accept, 4, 0.35) + 0.4 * wobble(t - CUE.arrive, 4, 0.3);
        dot.style.background = g0 < 1 ? mixHex(DAY, GREEN, g0) : GREEN;
        putDot(dot, dotPos, t, life * pulse);
        const w1 = win(t, CUE.pill + 0.04, CUE.card + 0.1, 0.14, 0.1); set(dBag, { s: Math.max(0.001, spring(t - CUE.pill - 0.04, 3.6, 0.55)), o: w1.o });
        const fl = spring(t - CUE.accept, 3.4, 0.8);
        set(dNew, { y: -70 * fl, o: win(t, CUE.card + 0.1, 99).o * (t < CUE.invoice ? 1 : 0) * (fl < 0.98 ? 1 : 0) });
        set(dOk, { y: 70 * (1 - fl), o: (t >= CUE.accept ? 1 : 0) * (1 - P(t, CUE.invoice, CUE.invoice + 0.08)) });
        set(dCheck, { s: Math.max(0.001, spring(t - CUE.invoice - 0.12, 3.6, 0.55) * (1 - P(t, CUE.qr, CUE.qr + 0.1))), o: t >= CUE.invoice + 0.12 && t < CUE.qr + 0.1 ? 1 : 0 });
      }
    }

    // ---- the morning opens from the zero -------------------------------------------------------------------------------------------
    const R = (d) => 2300 * P(t, CUE.flood - 0.02 + d, CUE.flood + 0.56 + d, ease.inOutCubic) + 260 * P(t, CUE.flood - 0.02 + d, CUE.flood + 0.1 + d, ease.outCubic);
    if (showIf(flood, t > CUE.flood - 0.05 && !full)) {
      fg.clearRect(0, 0, W, H);
      const disc = (r, c) => { if (r > 0) { fg.fillStyle = c; fg.beginPath(); fg.arc(OPEN_X, OPEN_Y, r, 0, 6.2832); fg.fill(); } };
      disc(R(0), GREEN); disc(R(0.05), '#5cf07c'); disc(R(0.085), '#c9f9d3');
    }
    const dOnDay = t > CUE.flood + 0.09;
    if (showIf(day, dOnDay)) {
      day.style.clipPath = full ? 'none' : `circle(${px(R(0.11))} at ${px(OPEN_X)} ${px(OPEN_Y)})`;
      const S = dayShape(t);
      const on = t >= CUE.pill2 && t < CUE.fold + 0.22;
      ground2(t, { l: 5e3, r: 5e3, t: 5e3, b: 5e3, cx: CX, cy: 800 }, 0);
      const kick = wobble(t - T_DROP2, 6, 0.3) + wobble(t - CUE.logo, 5, 0.3);
      set(cam2, { s: breathe(t, [CUE.flood, CUE.pill2], CUE.fold, 0.04) * (1 - 0.04 * P(t, CUE.fold, CUE.logo, ease.inOutSine)) + 0.045 * P(t, CUE.word, DURATION), y: 9 * kick });
      const sway = P(t, CUE.pill2, CUE.pill2 + 0.5, ease.inOutSine);
      const ry = sway * (4.6 * Math.sin((t - CUE.pill2) * 1.2) + 9 * wobble(t - CUE.pill2, 1.9, 0.42)); const rx = sway * (2.8 * Math.cos(t * 1.05) + 6 * wobble(t - CUE.pill2, 1.9, 0.42));
      tilt2.style.transform = `perspective(1700px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
      const lk = P(t, CUE.fold, CUE.fold + 0.24, ease.inCubic);
      clock2(t, t >= CUE.drop2 - b(0.25) && t < CUE.pill2 + 0.1);
      showIf(cam2.firstChild, t < CUE.fold + 0.25);
      cam2.firstChild.style.opacity = (1 - lk).toFixed(3);

      // good morning: rises, then the falling zero knocks it down
      morn.forEach((e, i) => {
        const t0 = CUE.morning + i * b(0.5); const s = spring(t - t0, 2.6, 0.78);
        const x = i === 0 ? CX + mTot / 2 - mw[0] : CX - mTot / 2;
        const d = Math.max(0, t - T_DROP2 - i * 0.05);
        const o = clamp(s * 4) * (1 - P(d, 0.2, 0.42));
        set(e, { x: x - (i ? 160 : 60) * d, y: 960 + 190 * (1 - s) + 5200 * d * d - 500 * d, r: (i ? 26 : -34) * d * 2, o: t < t0 ? 0 : o, blur: 16 * clamp(1 - s) });
      });
      headDone(t);
      for (const e of [shape2, shadow2, edge2]) showIf(e, on);
      if (on) {
        const c0 = P(t, CUE.pill2, CUE.pill2 + 0.1); const z = P(t, CUE.fold + 0.02, CUE.fold + 0.14);
        putShape(S, shape2, shadow2, edge2, t, [CUE.pill2], z > 0 ? mixHex('#ffffff', GREEN, z) : mixHex(GREEN, '#ffffff', c0), `${slab(rx, ry, 9 * (1 - z), '#c3cacd')}${(-ry * 3).toFixed(1)}px ${(34 + rx * 4).toFixed(1)}px 90px rgba(18,20,22,${(0.17 * (1 - z)).toFixed(3)})`, 1);
        gloss(sheen2, S, ry, rx, 1);
        shape2.style.opacity = (1 - P(t, CUE.fold + 0.12, CUE.fold + 0.22)).toFixed(3);
        inUp(qT, t, CUE.pill2 + 0.06, CUE.fold + 0.14); inUp(qS, t, CUE.pill2 + 0.1, CUE.fold + 0.12); inUp(qN, t, CUE.pill2 + 0.12, CUE.fold + 0.12);
      }
      const burst = P(t, CUE.logo - 0.02, CUE.logo + 0.1, ease.outCubic);
      if (showIf(dot2, t >= CUE.drop2 - b(0.25) && burst < 1)) {
        dot2.style.background = mixHex(INK, GREEN, P(t, CUE.drop2 - b(0.25), CUE.drop2 - b(0.05)));
        putDot(dot2, dot2Pos, t, (1 + 0.5 * wobble(t - CUE.drop2 + b(0.25), 4.2, 0.35)) * (1 + 0.9 * burst), 1 - burst);
        set(d2Check, { s: Math.max(0.001, spring(t - CUE.pill2 - 0.06, 3.6, 0.5) * (1 - P(t, CUE.fold, CUE.fold + 0.12))), o: t > CUE.pill2 + 0.06 ? 1 : 0 });
      }

      // lockup
      if (showIf(logo, t >= CUE.logo)) {
        const pop = spring(t - CUE.logo, 2.7, 0.55); const mv = P(t, CUE.word - 0.12, CUE.word + 0.36, ease.swift);
        const mcx = mb.x + mb.width / 2; const mcy = mb.y + mb.height / 2;
        const s = lerp(2.5, 1, mv) * Math.max(0.05, pop);
        const x0 = 256; const tx = lerp(x0, mcx, mv);
        logo.style.transform = `translate(${px(CX - LW / 2)},${px(LOGO_Y - (103.9 * LK) / 2)})`;
        gM.setAttribute('transform', `translate(${tx.toFixed(3)} ${mcy.toFixed(3)}) rotate(${(-90 * (1 - pop)).toFixed(2)}) scale(${s.toFixed(4)}) translate(${-mcx} ${-mcy})`);
        letters.forEach((q, i) => {
          const k = spring(t - CUE.word - 0.06 - i * 0.026, 2.9, 0.82);
          q.setAttribute('transform', `translate(${(-60 * (1 - k)).toFixed(3)} 0)`); q.setAttribute('opacity', clamp(k * 1.6).toFixed(3));
        });
      }
      tags.forEach(({ e, w, y, t: t0 }) => { const s = spring(t - t0, 2.6, 0.8); set(e, { x: CX - w / 2, y: y + 120 * (1 - s), o: t < t0 ? 0 : clamp(s * 2.4), blur: 16 * clamp(1 - s) }); });
      // it falls out of the mark and lands as the full stop
      if (showIf(stop, t >= CUE.final - b(1))) {
        const u = P(t, CUE.final - b(1), CUE.final); const fx = CX - LW / 2 + mcxPx; const d = 30;
        const w = t >= CUE.final ? wobble(t - CUE.final + 0.012, 5.2, 0.3) * 0.36 : 0;
        const x = lerp(fx, stopX, ease.outSine(u)); const y = lerp(LOGO_Y, stopY, u) - 4 * 190 * u * (1 - u);
        Object.assign(stop.style, { width: px(d), height: px(d), borderRadius: '50%' });
        set(stop, { x: x - d / 2, y: y - d / 2 + (d / 2) * w, sx: (1 + w) * P(u, 0, 0.12), sy: (1 - w) * P(u, 0, 0.12) });
      }
      const cu = spring(t - CUE.url, 2.8, 0.8); const cp = spring(t - CUE.phone, 2.8, 0.8);
      set(url, { x: CX - uw / 2, y: 1130 + 70 * (1 - cu), o: clamp(cu * 2) * (t < CUE.url ? 0 : 1), blur: 10 * clamp(1 - cu) });
      set(phone, { x: CX - pw / 2, y: 1206 + 70 * (1 - cp), o: clamp(cp * 2) * (t < CUE.phone ? 0 : 1), blur: 10 * clamp(1 - cp) });
    }

  };
}
