// The letters the sun writes on the floor. One page covers the whole bright patch: 2.5 m wide, 2.86 m deep, 500 px to a metre.
// The camera looks down on it at an angle, so every line is drawn taller than it is, like the letters painted on a road.
import { COPY } from './copy.mjs';
export const TX = COPY.ar; export const KEYS = Object.keys(TX.pages); export const PW = 1250, PH = 1428;
const V0 = 0.055, V1 = 0.8; // the part of the patch above the app's buttons
/** Where each line of a page ends, 0..1 along the patch: the sun writes up to there. */
export const ends = (key) => { const n = TX.pages[key][0].length; if (TX.pages[key][1]) return [V0 + (V1 - V0) * 0.2, V1 + 0.04]; return Array.from({ length: n }, (_, i) => V0 + (V1 - V0) * (i + 1) / n + 0.03); };
export async function pages() {
  await Promise.all(['900 200px Hero', '700 60px Label', '500 60px Label'].map((f) => document.fonts.load(f, 'الزجاج ٢٧٪ +9'))); await document.fonts.ready;
  return KEYS.map((key) => {
    const [lines, side] = TX.pages[key]; const c = document.createElement('canvas'); c.width = PW; c.height = PH; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, PW, PH); g.fillStyle = '#fff'; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const cx = PW / 2 + side * PW / 4; const wide = side ? PW / 2 - 110 : PW - 130; const n = lines.length; const band = (V1 - V0) * PH / n; const num = side !== 0;
    lines.forEach((s, i) => {
      g.font = '900 200px Hero'; const m = g.measureText(s); const up = m.actualBoundingBoxAscent, dn = m.actualBoundingBoxDescent; const h = up + dn; const big = num && i === 1;
      const room = num ? (i ? band * 1.2 : band * 0.4) : band * 0.86; let sx = Math.min(wide / m.width, num ? (big ? 9 : 0.95) : 2.2); let sy = Math.min(sx * (num ? 1.62 : 1.75), room / h); sx = Math.min(sx, sy / 1.05);
      const top = num ? (i ? V0 * PH + band * 0.42 : V0 * PH) : V0 * PH + band * i; const y = top + (room - h * sy) / 2 + up * sy + (num ? 0 : band * 0.05);
      g.save(); g.translate(cx, y); g.scale(sx, sy); g.fillText(s, 0, 0); g.restore();
    });
    return c;
  });
}
