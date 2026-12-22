// Words become geometry: every station of the sculpture is one word, drawn once to a canvas. The canvas is the crisp
// face of the word, and N points scattered inside its letters are where the N fibres pass.
import { rng } from './engine.js';

export const TW = 1000, TH = 640, TS = 1.5; // the plane of a word in world units, and its texture scale

/** Draws `lines` centred by their ink. → { canvas, box: [w, h] of the ink in world units } */
export function wordFace({ lines, size, maxW = 860, lh = 1.22, weight = 700 }) {
  const c = document.createElement('canvas');
  c.width = TW * TS; c.height = TH * TS;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `${weight} ${size}px Plex`; g.direction = 'rtl';
  const wide = Math.max(...lines.map((l) => g.measureText(l).width));
  const px = Math.min(size, (size * maxW) / wide);
  g.scale(TS, TS);
  g.font = `${weight} ${px}px Plex`; g.direction = 'rtl'; g.textAlign = 'center'; g.fillStyle = '#fff';
  const m = lines.map((l) => g.measureText(l));
  const top = -m[0].actualBoundingBoxAscent;
  const bottom = (lines.length - 1) * px * lh + m.at(-1).actualBoundingBoxDescent;
  const y0 = TH / 2 - (top + bottom) / 2;
  let l = 1e9, r = -1e9;
  lines.forEach((s, i) => { g.fillText(s, TW / 2, y0 + i * px * lh); l = Math.min(l, TW / 2 - m[i].actualBoundingBoxLeft); r = Math.max(r, TW / 2 + m[i].actualBoundingBoxRight); });
  return { canvas: c, box: [r - l, bottom - top], px };
}

/** N points spread evenly inside the drawn letters (a jittered honeycomb, like the end of a fibre bundle). */
export function scatter(canvas, n, seed) {
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const { width: w, height: h } = canvas;
  const d = g.getImageData(0, 0, w, h).data;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[((y | 0) * w + (x | 0)) * 4 + 3] > 140;
  let area = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 140) area++;
  const R = rng(seed);
  let a = Math.sqrt((area / n) * 1.1547); // honeycomb pitch for the wanted count
  let pts = [];
  for (let k = 0; k < 12; k++) {
    pts = [];
    const rr = rng(seed + 1);
    let row = 0;
    for (let y = 0; y < h; y += a * 0.866, row++) for (let x = (row & 1) * a * 0.5; x < w; x += a) {
      const jx = x + (rr() - 0.5) * a * 0.5, jy = y + (rr() - 0.5) * a * 0.5;
      if (inside(jx, jy)) pts.push([jx, jy]);
    }
    const q = pts.length / n;
    if (q > 1 && q < 1.012) break;
    a *= Math.sqrt(q) * (q < 1 ? 0.998 : 1.0);
    if (q >= 1 && q < 1.05 && k > 6) break;
  }
  while (pts.length > n) pts.splice((R() * pts.length) | 0, 1);
  while (pts.length < n) { const p = pts[(R() * pts.length) | 0]; pts.push([p[0] + R() - 0.5, p[1] + R() - 0.5]); }
  return pts.map(([x, y]) => [x / TS - TW / 2, TH / 2 - y / TS]);
}

/** One order for every cross-section (columns by x, then by y), so neighbours stay neighbours and the light flows. */
export function comb(pts, cols = 76) {
  const n = pts.length;
  const ix = pts.map((_, i) => i).sort((p, q) => pts[p][0] - pts[q][0]);
  const out = [];
  for (let c = 0; c < cols; c++) out.push(...ix.slice(Math.round((c * n) / cols), Math.round(((c + 1) * n) / cols)).sort((p, q) => pts[p][1] - pts[q][1]));
  return out.map((i) => pts[i]);
}
