// Everything that is drawn once: the words as distance fields, the cards, the giant's two faces and the picture the
// falling field uncovers. All of it from our own fonts and our own logo file.
import { COPY } from './copy.mjs';
import { FIELD, DOM, layout } from './world.mjs';
import { ROWS_OF_FIELD } from './rows.mjs';

const INK = '#121416'; const PAPER = '#f0f1f2'; const GREEN = '#00db33';
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

// ---- distance fields (Felzenszwalb) ------------------------------------------------------------------------------------
function edt1(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1);
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = (q - r) * (q - r) + f[r]; }
}
function edt(g, w, h) {
  const n = Math.max(w, h); const f = new Float64Array(n); const d = new Float64Array(n); const v = new Int32Array(n); const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; edt1(f, h, d, v, z); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = g[y * w + x]; edt1(f, w, d, v, z); for (let x = 0; x < w; x++) g[y * w + x] = d[x]; }
}
/** Signed distance in pixels, positive inside. */
function sdf(c) {
  const w = c.width; const h = c.height; const a = c.getContext('2d').getImageData(0, 0, w, h).data; const O = new Float64Array(w * h); const I = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) { const v = a[i * 4 + 3] / 255; if (v >= 1) { O[i] = 0; I[i] = 1e20; } else if (v <= 0) { O[i] = 1e20; I[i] = 0; } else { O[i] = Math.max(0, 0.5 - v) ** 2; I[i] = Math.max(0, v - 0.5) ** 2; } }
  edt(O, w, h); edt(I, w, h); const r = new Float32Array(w * h); for (let i = 0; i < w * h; i++) r[i] = Math.sqrt(I[i]) - Math.sqrt(O[i]); return r;
}

const PPU = 520; // texture pixels per world unit for the standing words (the screen shows about 430)
const PAD = 14;
/** One word → { w, h: ink box in world units, sdf } at a font size given in world units. */
function word(text, size, weight = 700) {
  const px = size * PPU; const g0 = cv(8, 8).getContext('2d'); const font = `${weight} ${px}px Plex`; g0.font = font; g0.direction = 'rtl'; const m = g0.measureText(text);
  const L = m.actualBoundingBoxLeft; const R = m.actualBoundingBoxRight; const A = m.actualBoundingBoxAscent; const D = m.actualBoundingBoxDescent;
  const c = cv(L + R + PAD * 2, A + D + PAD * 2); const g = c.getContext('2d', { willReadFrequently: true }); g.font = font; g.direction = 'rtl'; g.fillStyle = '#fff'; g.fillText(text, L + PAD, A + PAD);
  return { text, w: (L + R) / PPU, h: (A + D) / PPU, asc: A / PPU, desc: D / PPU, c, adv: m.width / PPU };
}
/** Lines of words → every word with its place. Lines stand on each other; the lowest ink sits on y0. */
function stack(lines, wide, cx, y0, gap) { // every line is set to the same width, so the block is a block
  const sizes = lines.map((l) => { const q = l.map((t) => word(t, 0.4)); return Math.min(0.56, (0.4 * wide) / (q.reduce((s, k) => s + k.w, 0) + 0.4 * 0.24 * (l.length - 1))); }); const out = []; let y = y0;
  for (let i = lines.length - 1; i >= 0; i--) {
    const ws = lines[i].map((t) => word(t, sizes[i])); const sp = sizes[i] * 0.24; const W = ws.reduce((s, q) => s + q.w, 0) + sp * (ws.length - 1); const desc = Math.max(...ws.map((q) => q.desc)); const asc = Math.max(...ws.map((q) => q.asc));
    let x = cx + W / 2; ws.forEach((q, k) => { x -= q.w; out.push({ ...q, line: i, k, n: ws.length, x: x + q.w / 2, y: y + desc - q.desc + q.h / 2, foot: y }); x -= sp; });
    y += desc + asc + gap;
  }
  return out;
}

async function logo() {
  const src = await (await fetch('assets/logo/logo-white.svg')).text(); const doc = new DOMParser().parseFromString(src, 'image/svg+xml'); const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.style.cssText = 'position:absolute;visibility:hidden'; document.body.appendChild(svg);
  const parts = []; doc.querySelectorAll('path, polygon, rect').forEach((p) => { const q = document.importNode(p, true); svg.appendChild(q); const bb = q.getBBox(); parts.push({ mark: p.getAttribute('class') === 'cls-2', d: q.getAttribute('d'), tag: q.tagName, pts: q.getAttribute('points'), rect: ['x', 'y', 'width', 'height'].map((k) => Number(q.getAttribute(k) || 0)), bb }); }); svg.remove();
  const path = (p) => { if (p.d) return new Path2D(p.d); const r = new Path2D(); if (p.pts) { const n = p.pts.trim().split(/[\s,]+/).map(Number); for (let i = 0; i < n.length; i += 2) (i ? r.lineTo(n[i], n[i + 1]) : r.moveTo(n[i], n[i + 1])); r.closePath(); } else r.rect(...p.rect); return r; };
  const LW = 2.06; const k = LW / 512; // the lockup's width in world units
  const make = (ps) => { const x0 = Math.min(...ps.map((p) => p.bb.x)); const x1 = Math.max(...ps.map((p) => p.bb.x + p.bb.width)); const y0 = Math.min(...ps.map((p) => p.bb.y)); const y1 = Math.max(...ps.map((p) => p.bb.y + p.bb.height)); const s = k * PPU * 1.6; const c = cv((x1 - x0) * s + PAD * 2, (y1 - y0) * s + PAD * 2); const g = c.getContext('2d', { willReadFrequently: true }); g.translate(PAD - x0 * s, PAD - y0 * s); g.scale(s, s); g.fillStyle = '#fff'; ps.forEach((p) => g.fill(path(p))); return { c, w: (x1 - x0) * k, h: (y1 - y0) * k, x: ((x0 + x1) / 2 - 256) * k, y: (51.95 - (y0 + y1) / 2) * k, ppu: PPU * 1.6, bb: [x0, y0, x1, y1] }; };
  const mark = make(parts.filter((p) => p.mark)); const letters = parts.filter((p) => !p.mark).sort((a, z) => a.bb.x - z.bb.x).map((p) => make([p]));
  return { mark, letters, k };
}

function cards() {
  const T = [256, 512]; const c = cv(T[0] * 4, T[1] * 4); const g = c.getContext('2d'); g.fillStyle = '#24292c'; g.fillRect(0, 0, c.width, c.height); g.direction = 'rtl'; g.textBaseline = 'alphabetic';
  COPY.cards.forEach((t, i) => {
    g.save(); g.translate((i % 4) * T[0], Math.floor(i / 4) * T[1]); g.fillStyle = '#24292c'; g.fillRect(0, 0, ...T);
    let fs = 74; g.font = `700 ${fs}px Plex`; const w = g.measureText(t).width; const sw = fs * 0.36; fs *= Math.min(1, 196 / (w + sw)); g.font = `700 ${fs}px Plex`; const ww = g.measureText(t).width;
    g.fillStyle = PAPER; g.textAlign = 'right'; g.fillText(t, 230, 168); // an address: the slash comes last, on the left
    g.strokeStyle = GREEN; g.lineWidth = fs * 0.13; const x = 230 - ww - fs * 0.36; g.beginPath(); g.moveTo(x, 176); g.lineTo(x + fs * 0.26, 176 - fs * 0.88); g.stroke();
    g.fillStyle = '#5a6367'; for (const [y, l] of [[236, 200], [272, 170], [308, 188]]) { g.beginPath(); g.roundRect(230 - l, y, l, 13, 6); g.fill(); } g.restore();
  });
  // tile 8: the back of a card once it lies down
  g.save(); g.translate(0, 2 * T[1]); g.fillStyle = '#ffffff'; g.fillRect(0, 0, ...T); g.fillStyle = '#000000'; g.textAlign = 'center'; g.font = '700 104px Plex'; g.fillText(COPY.flag, 128, 372); g.restore();
  return c;
}

function giant() {
  const w = 1152; const h = 1800; const f = cv(w, h); let g = f.getContext('2d'); g.fillStyle = '#2b3135'; g.fillRect(0, 0, w, h);
  g.direction = 'ltr'; g.textAlign = 'left'; g.font = '700 168px Plex'; const t = COPY.giant; const tw = g.measureText(t).width; const x = (w - tw - 84) / 2; const y = 760; g.fillStyle = PAPER; g.fillText(t, x, y);
  g.strokeStyle = GREEN; g.lineWidth = 25; g.beginPath(); g.moveTo(x + tw + 26, y + 20); g.lineTo(x + tw + 78, y - 134); g.stroke();
  g.fillStyle = '#667075'; for (const [yy, l] of [[880, 1], [950, 0.84], [1020, 0.93]]) { g.beginPath(); g.roundRect(x, yy, (tw + 84) * l, 26, 13); g.fill(); }
  const k = cv(w, h); g = k.getContext('2d'); g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.direction = 'rtl'; g.textAlign = 'center'; const [l1, l2] = COPY.even; let fs = 250; g.font = `700 ${fs}px Plex`; fs *= Math.min(1, 960 / g.measureText(l1).width); g.font = `700 ${fs}px Plex`; g.fillText(l1, w / 2, 960); g.font = `700 ${fs * 1.12}px Plex`; g.fillText(l2, w / 2, 960 + fs * 1.45);
  return { front: f, back: k, aspect: w / h };
}

/** The picture under the field. World units: 54 across is the safe width of the frame. */
function field() {
  const wide = FIELD.cols * DOM.across; const g0 = cv(8, 8).getContext('2d'); g0.direction = 'rtl'; const YS = 1.2; // the camera looks down at about 53 degrees
  const items = []; let y = FIELD.first * DOM.pitch;
  const line = (t, W, cap) => { g0.font = '700 100px Plex'; const m = g0.measureText(t); const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; const fs = Math.min(cap, (W / w) * 100); const s = fs / 100; return { t, fs, asc: m.actualBoundingBoxAscent * s * YS, desc: m.actualBoundingBoxDescent * s * YS, off: ((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2) * s }; };
  for (const B of COPY.field) {
    B.lines.forEach((t, i) => { const L = line(t, wide, 21); if (i) y += L.fs * 0.2; y += L.asc; items.push({ ...L, y }); y += L.desc; });
    if (B.slash) { y += 3.5; const h = 25; items.push({ slash: true, y0: y, y1: y + h }); y += h; }
    y += FIELD.gap * DOM.pitch;
  }
  const rows = Math.ceil(y / DOM.pitch) + FIELD.narrow; const info = layout(rows); if (rows !== ROWS_OF_FIELD) console.warn(`[art] the field has ${rows} rows: write that in js/rows.mjs`);
  const X = DOM.across / 4; const Y = DOM.pitch / 4; const half = 56; const c = cv((half * 2) / X, (rows + 4) * 4); const g = c.getContext('2d', { willReadFrequently: true }); g.scale(1 / X, 1 / Y); g.translate(half, 0);
  for (const q of items) {
    if (q.slash) { const h = q.y1 - q.y0; g.fillStyle = '#00f'; const w = 3.7; const l = 5.1; g.beginPath(); g.moveTo(-l - w, q.y1); g.lineTo(-l + w, q.y1); g.lineTo(l + w, q.y0); g.lineTo(l - w, q.y0); g.fill(); continue; }
    g.save(); g.translate(0, q.y); g.scale(1, YS); g.font = `700 ${q.fs}px Plex`; g.direction = 'rtl'; g.textAlign = 'right'; g.fillStyle = '#f00'; const m = g.measureText(q.t); g.fillText(q.t, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, 0); g.restore();
  }
  const im = g.getImageData(0, 0, c.width, c.height); const D = im.data;
  const at = (s, x) => { const px = Math.round((s + half) / X); const py = Math.round(x / Y); let t = 0; let gr = 0; let n = 0; for (let j = -2; j < 2; j++) for (let i = -2; i < 2; i++) { const a = px + i; const e = py + j; if (a < 0 || e < 0 || a >= c.width || e >= c.height) { n++; continue; } const o = (e * c.width + a) * 4; const al = D[o + 3] / 255; t += al; gr += al * (D[o + 2] > D[o] ? 1 : 0); n++; } return [t / n, t > 0 ? gr / t : 0]; };
  return { rows, at, info, items };
}

export async function art() {
  const F = field(); // sets the chain's length first: everything else hangs on it
  const y0 = 1.012; const hook = stack(COPY.hook, 2.02, 0.588, y0, 0.075); const back = stack(COPY.back, 2.02, 0.588, y0, 0.075);
  const L = await logo(); const all = [...hook, ...back, L.mark, ...L.letters];
  // one atlas, rows of tiles
  const AW = 4096; let x = 0; let y = 0; let rh = 0; for (const q of all) { if (x + q.c.width > AW) { x = 0; y += rh; rh = 0; } q.ax = x; q.ay = y; x += q.c.width; rh = Math.max(rh, q.c.height); } const AH = y + rh; const atlas = new Float32Array(AW * AH).fill(-PAD);
  for (const q of all) { const s = sdf(q.c); const w = q.c.width; for (let j = 0; j < q.c.height; j++) atlas.set(s.subarray(j * w, (j + 1) * w), (q.ay + j) * AW + q.ax); q.uv = [q.ax / AW, q.ay / AH, q.c.width / AW, q.c.height / AH]; q.size = [q.c.width / (q.ppu || PPU), q.c.height / (q.ppu || PPU)]; q.px = 1 / (q.ppu || PPU); delete q.c; }
  return { F, hook, back, logo: L, atlas, AW, AH, cards: cards(), giant: giant() };
}
