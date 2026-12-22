// Words made of the dots that are already there. Dots inside a letter grow until they fill it (clipped by the letter), dots
// around it shrink away; to leave, the letter breaks back into dots, which stay in the ground or fall.
import { clamp, smooth, hash, rng } from './engine.js';
import { W } from './timeline.mjs';

const G = 4; // the distance grid, px
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** o: { size, cy (centre of the block), lead, inn, out (seconds), sp (dot spacing), dots: () => [[x, y, r]] or null for its own, led, fall, stay, cx, color } */
export function word(lines, o) {
  const { size, cy, inn, out = 1e9, sp = 15.2, cx = 510, lead = size * 1.24, color = '#f0f1f2', dur = 0.26, wave = 0.24 } = o;
  const h = Math.ceil(lines.length * lead + size * 0.9); const y0 = Math.round(cy - h / 2); const mask = canvas(W, h); const m = mask.getContext('2d', { willReadFrequently: true });
  m.fillStyle = color; m.font = `700 ${size}px Plex`; m.direction = 'rtl'; m.textAlign = 'center'; m.textBaseline = 'alphabetic';
  let wide = 0; lines.forEach((l, i) => { m.fillText(l, cx, h / 2 + (i - (lines.length - 1) / 2) * lead + size * 0.31); wide = Math.max(wide, m.measureText(l).width); });
  // distance to the nearest letter, on a coarse grid (two-pass chamfer)
  const px = m.getImageData(0, 0, W, h).data; const gw = Math.ceil(W / G); const gh = Math.ceil(h / G); const D = new Float32Array(gw * gh).fill(1e6); let left = W; let right = 0;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = Math.min(W - 1, i * G + 2); const y = Math.min(h - 1, j * G + 2); if (px[(y * W + x) * 4 + 3] > 90) { D[j * gw + i] = 0; left = Math.min(left, x); right = Math.max(right, x); } }
  const relax = (i, j, a, q, w) => { if (a >= 0 && q >= 0 && a < gw && q < gh) D[j * gw + i] = Math.min(D[j * gw + i], D[q * gw + a] + w * G); };
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { relax(i, j, i - 1, j, 1); relax(i, j, i, j - 1, 1); relax(i, j, i - 1, j - 1, 1.41); relax(i, j, i + 1, j - 1, 1.41); }
  for (let j = gh - 1; j >= 0; j--) for (let i = gw - 1; i >= 0; i--) { relax(i, j, i + 1, j, 1); relax(i, j, i, j + 1, 1); relax(i, j, i + 1, j + 1, 1.41); relax(i, j, i - 1, j + 1, 1.41); }
  const dist = (x, y) => { const i = Math.floor(x / G); const j = Math.floor((y - y0) / G); return i < 0 || j < 0 || i >= gw || j >= gh ? 1e6 : D[j * gw + i]; };

  let list = o.dots ? o.dots().filter((d) => dist(d[0], d[1]) < sp) : null;
  if (!list) { // its own even dots
    list = []; const R = rng(Math.round(size * 7 + cy)); const cell = new Map(); const key = (x, y) => `${Math.floor(x / sp)},${Math.floor(y / sp)}`; const lim = o.led ? 0.1 : sp;
    for (let n = 0; n < (((right - left + 2 * sp) * h) / (sp * sp)) * 24; n++) { const x = left - sp + R() * (right - left + 2 * sp); const y = y0 + R() * h; if (dist(x, y) >= lim) continue; const a = Math.floor(x / sp); const b = Math.floor(y / sp); let ok = true; for (let i = a - 1; ok && i <= a + 1; i++) for (let j = b - 1; ok && j <= b + 1; j++) for (const q of cell.get(`${i},${j}`) ?? []) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < (0.82 * sp) ** 2) { ok = false; break; } if (!ok) continue; const d = [x, y, R()]; list.push(d); const k = key(x, y); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(d); }
  }
  const lag = (x) => wave * clamp((right - x) / Math.max(1, right - left)); // the eye reads from the right
  const grown = (x, y, t) => { const j = 0.07 * hash(Math.round(x) * 1.7 + Math.round(y) * 0.31); const a = smooth(clamp((t - inn - lag(x) - j) / dur)); return a * (1 - smooth(clamp((t - out - 0.6 * lag(x) - j) / dur))); };
  const tmp = canvas(W, h); const c = tmp.getContext('2d'); const full = o.led ? sp * 0.44 : sp * 1.02; const r0 = o.r0 ?? sp * 0.32;
  const live = (t) => t > inn - 0.05 && t < out + (o.fall ? 1.3 : wave + dur + 0.1);

  return {
    live, dist, right, left, y0, h, list,
    /** How much of a ground dot is left near the letters. */
    keep(x, y, t) { if (y < y0 || y > y0 + h || !live(t)) return 1; const d = dist(x, y); const halo = o.halo ?? 26; return d > halo + 10 ? 1 : 1 - grown(x, y, t) * clamp((halo + 10 - d) / 10); },
    draw(k, t) {
      if (!live(t)) return; const q = list.map((d) => grown(d[0], d[1], t));
      if (o.led) { k.fillStyle = color; k.beginPath(); list.forEach((d, i) => { const r = full * (0.86 + 0.28 * d[2]) * q[i]; if (r > 0.2) { k.moveTo(d[0] + r, d[1]); k.arc(d[0], d[1], r, 0, 7); } }); k.fill(); }
      else if (t > inn + wave + dur + 0.1 && t < out) k.drawImage(mask, 0, y0);
      else {
        c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, h); c.fillStyle = color; c.beginPath();
        list.forEach((d, i) => { const r = q[i] <= 0 ? 0 : (o.own ? 0 : r0) + (full - (o.own ? 0 : r0)) * q[i]; if (r > 0.2) { c.moveTo(d[0] + r, d[1] - y0); c.arc(d[0], d[1] - y0, r, 0, 7); } }); c.fill();
        c.globalCompositeOperation = 'destination-in'; c.drawImage(mask, 0, 0); k.drawImage(tmp, 0, y0);
      }
      if (o.fall && t > out) { // sand
        k.fillStyle = color; k.beginPath(); list.forEach((d) => { if (dist(d[0], d[1]) > 3) return; const j = 0.07 * hash(Math.round(d[0]) * 1.7 + Math.round(d[1]) * 0.31); const u = t - out - 0.6 * lag(d[0]) - j - dur * 0.45; if (u <= 0) return; const y = d[1] + 0.5 * 3400 * u * u; const r = r0 * (1 - clamp((y - d[1]) / 620)); if (r > 0.3) { const x = d[0] + (hash(d[0] * 3.1) - 0.5) * 160 * u; k.moveTo(x + r, y); k.arc(x, y, r, 0, 7); } }); k.fill();
      }
    },
  };
}
