// The worlds: one 1080x1920 picture each, with the button always in the same rectangle. mode 'flow' takes the picture from
// Google Flow (assets/flow/*.jpg), mode 'code' draws it here. Words, label, year and layout are the same code in both, so
// the only difference between the two cuts is the material.
import { W, H } from './timeline.mjs';
import { rng } from './engine.js';
import { TX } from './i18n.js';

export const BTN = { x: 540, y: 900, w: 320, h: 125 }; // centre and half size
export const PAPER = 9;
export const N = 10;
const F = '"Plex"';
const load = (src) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error(`no picture ${src}`)); i.src = src; });
const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const rr = (g, r, dx = 0, dy = 0, grow = 0) => { g.beginPath(); g.roundRect(BTN.x - BTN.w - grow + dx, BTN.y - BTN.h - grow + dy, 2 * (BTN.w + grow), 2 * (BTN.h + grow), Math.max(0, r + (r > 0 ? grow : 0))); };
const lin = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, c]) => q.addColorStop(p, c)); return q; };

/** Corner radius of the button in each world. */
export const RADIUS = [70, 6, 125, 62, 62, 125, 125, 125, 125, 0];
const FLOW_RADIUS = [70, 14, 125, 62, 62, 92, 92]; // the corners the pictures came with

// ---- the worlds, drawn by code ------------------------------------------------------------------------------------------
const pixelRect = (g, c, grow, s = 16) => { g.fillStyle = c; const x0 = BTN.x - BTN.w - grow, y0 = BTN.y - BTN.h - grow, w = 2 * (BTN.w + grow), h = 2 * (BTN.h + grow); for (const [ix, iy] of [[0, 3], [1, 2], [2, 1], [3, 0]]) g.fillRect(x0 + ix * s, y0 + iy * s, w - 2 * ix * s, h - 2 * iy * s); };
const CODE = [
  (g) => { g.fillStyle = '#0b0d0e'; g.fillRect(0, 0, W, H); pixelRect(g, '#f0f1f2', 0); for (let y = 0; y < H; y += 6) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, W, 2); } const q = g.createRadialGradient(540, 900, 300, 540, 960, 1150); q.addColorStop(0, 'rgba(255,255,255,.05)'); q.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  (g) => {
    g.fillStyle = '#a9adb0'; g.fillRect(0, 0, W, H); const x0 = 220, y0 = 775, x1 = 860, y1 = 1025, s = 12;
    g.fillStyle = '#121416'; g.fillRect(x0 - 5, y0 - 5, 650, 260); g.fillStyle = '#c9cccf'; g.fillRect(x0, y0, 640, 250);
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1 - s, y0 + s); g.lineTo(x0 + s, y0 + s); g.lineTo(x0 + s, y1 - s); g.fill();
    g.fillStyle = '#6b7074'; g.beginPath(); g.moveTo(x1, y0); g.lineTo(x1, y1); g.lineTo(x0, y1); g.lineTo(x0 + s, y1 - s); g.lineTo(x1 - s, y1 - s); g.lineTo(x1 - s, y0 + s); g.fill();
  },
  (g) => {
    g.fillStyle = '#eef0f1'; g.fillRect(0, 0, W, H); g.fillStyle = '#e2e5e7'; for (let y = 0; y < H; y += 12) g.fillRect(0, y, W, 5);
    g.save(); g.shadowColor = 'rgba(0,70,25,.45)'; g.shadowBlur = 46; g.shadowOffsetY = 26; g.fillStyle = '#00a82a'; rr(g, 125); g.fill(); g.restore();
    g.save(); rr(g, 125); g.clip(); g.fillStyle = lin(g, 0, 775, 0, 1025, [[0, '#007a25'], [0.45, '#00b32f'], [1, '#5bff8a']]); g.fillRect(200, 770, 680, 260); g.restore();
    g.fillStyle = lin(g, 0, 785, 0, 890, [[0, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,.12)']]); g.beginPath(); g.roundRect(256, 784, 568, 106, 53); g.fill();
  },
  (g) => {
    g.fillStyle = '#1b1e20'; g.fillRect(0, 0, W, H); const R = rng(4); for (let i = 0; i < 26000; i++) { g.fillStyle = R() > 0.5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.22)'; const x = R() * W, y = R() * H; g.beginPath(); g.ellipse(x, y, 2 + R() * 6, 2 + R() * 4, R() * 3, 0, 7); g.fill(); }
    g.setLineDash([26, 14]); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.6)'; rr(g, 62, 2, 4, 44); g.stroke(); g.strokeStyle = '#8b9196'; rr(g, 62, 0, 0, 44); g.stroke(); g.setLineDash([]);
    g.fillStyle = lin(g, 0, 765, 0, 1035, [[0, '#f4f6f7'], [0.5, '#7b8186'], [1, '#d5d8da']]); rr(g, 62, 0, 0, 8); g.fill(); g.fillStyle = '#0c0e0f'; rr(g, 62); g.fill();
    g.save(); rr(g, 62); g.clip(); g.fillStyle = lin(g, 0, 775, 0, 905, [[0, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,.1)']]); g.beginPath(); g.ellipse(540, 745, 520, 165, 0, 0, 7); g.fill(); g.restore();
  },
  (g) => { g.fillStyle = '#f7f8f8'; g.fillRect(0, 0, W, H); g.fillStyle = '#00DB33'; rr(g, 62); g.fill(); },
  (g) => {
    g.fillStyle = '#121416'; g.fillRect(0, 0, W, H); const q = g.createRadialGradient(700, 860, 20, 700, 860, 620); q.addColorStop(0, 'rgba(0,219,51,.62)'); q.addColorStop(0.4, 'rgba(0,106,57,.34)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    const [c, k] = canvas(); k.drawImage(g.canvas, 0, 0); g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 60; g.shadowOffsetY = 34; g.fillStyle = '#1a1d1f'; rr(g, 125); g.fill(); g.restore();
    g.save(); rr(g, 125); g.clip(); g.filter = 'blur(10px)'; g.translate(540, 900); g.scale(-1.3, 1.3); g.drawImage(c, -540, -900); g.restore(); g.fillStyle = 'rgba(255,255,255,.10)'; rr(g, 125); g.fill();
    g.lineWidth = 5; g.strokeStyle = lin(g, 220, 775, 860, 1025, [[0, 'rgba(255,255,255,.95)'], [0.4, 'rgba(255,255,255,.12)'], [0.7, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,.8)']]); rr(g, 125, 0, 0, -3); g.stroke();
  },
];
// ---- the words ---------------------------------------------------------------------------------------------------------------
function text(g, s, x, y, size, weight, fill, o = {}) { g.save(); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `${weight} ${size}px ${F}`; g.fillStyle = fill; if (o.under) { g.save(); g.fillStyle = o.under[0]; g.fillText(s, x + o.under[1], y + o.under[2]); g.restore(); } if (o.shadow) [g.shadowColor, g.shadowBlur, g.shadowOffsetY] = o.shadow; g.fillText(s, x, y); g.restore(); }
/** One-bit type: drawn small, cut to black and white, blown up in square pixels. */
function pixels(g, s, x, y, size, color, px = 6) { const [c, k] = canvas(180, 90); text(k, s, 90, 60, size / px, 700, color); const d = k.getImageData(0, 0, 180, 90); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; k.putImageData(d, 0, 0); g.save(); g.imageSmoothingEnabled = false; g.drawImage(c, x - 90 * px, y - 60 * px, 180 * px, 90 * px); g.restore(); }
const STYLE = [ // [headline, label, year] of each world
  [(g, s, y, z) => pixels(g, s, 540, y, z, '#f0f1f2'), (g, s) => pixels(g, s, 540, 934, 118, '#0b0d0e'), (g, s) => pixels(g, s, 540, 1250, 104, '#f0f1f2')],
  [(g, s, y, z) => text(g, s, 540, y, z, 700, '#1b1e20', { under: ['rgba(255,255,255,.75)', 3, 4] }), (g, s) => text(g, s, 540, 938, 112, 700, '#121416'), (g, s) => text(g, s, 540, 1250, 96, 700, '#1b1e20', { under: ['rgba(255,255,255,.75)', 3, 4] })],
  [(g, s, y, z) => text(g, s, 540, y, z, 700, '#121416'), (g, s) => text(g, s, 540, 940, 112, 700, '#ffffff', { shadow: ['rgba(0,60,20,.75)', 8, 4] }), (g, s) => text(g, s, 540, 1270, 96, 600, '#121416')],
  [(g, s, y, z) => text(g, s, 540, y, z, 700, '#eef0f1', { under: ['rgba(0,0,0,.9)', -2, -4] }), (g, s) => text(g, s, 540, 938, 112, 700, '#ffffff', { shadow: ['rgba(0,0,0,.9)', 4, -3] }), (g, s) => text(g, s, 540, 1270, 96, 700, '#d3d7da', { under: ['rgba(0,0,0,.9)', -2, -4] })],
  [(g, s, y, z) => text(g, s, 540, y, z, 500, '#121416'), (g, s) => text(g, s, 540, 938, 112, 500, '#ffffff'), (g, s) => text(g, s, 540, 1250, 96, 400, '#121416')],
  [(g, s, y, z) => text(g, s, 540, y, z, 600, '#ffffff'), (g, s) => text(g, s, 540, 938, 112, 600, '#ffffff', { shadow: ['rgba(0,0,0,.55)', 14, 2] }), (g, s) => text(g, s, 540, 1270, 96, 500, 'rgba(255,255,255,.86)')],
];
STYLE[6] = STYLE[5];

/** «العشاء عليك» has no full stop in the picture: the ball lies down as one. Where the line stands and where the ball does. */
export function stop() { const [, g] = canvas(8, 8); g.direction = 'rtl'; g.font = `700 152px ${F}`; const w = g.measureText(TX.agreed[1]).width, r = 26, gap = 20; const x = 540 + (gap + 2 * r) / 2; return { x, dot: [x - w / 2 - gap - r, 1050, r] }; }

/** All pictures, in the order of the texture array, and what the shader needs to know about each. */
export async function plates(mode) {
  const flow = mode === 'flow'; const out = []; if (flow) FLOW_RADIUS.forEach((r, i) => { RADIUS[i] = r; });
  const pic = flow ? await Promise.all(['w0', 'w1', 'w2', 'w3', 'w4', 'w5'].map((n) => load(`assets/flow/${n}.jpg`))) : [];
  const [mark, word] = await Promise.all([load('assets/logo/mark.svg'), load('assets/logo/logo-white.svg')]);
  for (let i = 0; i < 7; i++) {
    const [c, g] = canvas(); const k = Math.min(i, 5); if (flow) g.drawImage(pic[k], 0, 0, W, H); else CODE[k](g);
    const [head, label, year] = STYLE[i]; const [lines, y] = TX.worlds[i]; const size = lines.length > 1 ? 168 : 216;
    if (lines.length > 1) { head(g, lines[0], 440, size); head(g, lines[1], 640, size); } else head(g, lines[0], 600, size);
    label(g, TX.ok); year(g, y); out.push(c);
  }
  { const [c, g] = canvas(); g.fillStyle = '#121416'; g.fillRect(0, 0, W, H); text(g, TX.agreed[0], 540, 800, 210, 700, '#ffffff'); text(g, TX.agreed[1], stop().x, 1050, 152, 700, '#00DB33'); out.push(c); }
  { const [c, g] = canvas(); g.fillStyle = '#121416'; g.fillRect(0, 0, W, H); g.drawImage(mark, 540 - 150, 640, 300, 300 * 484.86 / 512); const s = 1.72; const x0 = 540 - (124 + 388 / 2) * s; g.save(); g.beginPath(); g.rect(x0 + 120 * s, 960, 420 * s, 300); g.clip(); g.drawImage(word, x0, 1010, 512 * s, 103.9 * s); g.restore(); out.push(c); }
  { const [c, g] = canvas(); g.fillStyle = '#f0f1f2'; g.fillRect(0, 0, W, H); if (flow) g.drawImage(await load('assets/flow/paper.jpg'), 0, 0, W, H); out.push(c); }
  return out;
}

/** The strip of fine print, two pixels to a unit. Returns the canvas and where clause 47 stands (in units). */
export const INK = { w: 1080, h: 3072, k: 3, line: 58, size: 30 };
export function print() {
  const { w, h, k, line, size } = INK; const [c, g] = canvas(w * k, h * k); g.scale(k, k); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.direction = 'rtl'; g.textAlign = 'right'; g.font = `400 ${size}px ${F}`;
  const R = rng(9); const words = []; while (words.length < 1500) words.push(...TX.print[Math.floor(R() * TX.print.length)].split(' '));
  const y47 = 1508; const rows = TX.clause.length; let i = 0; let n = 0;
  for (let y = line; y < h; y += line, n++) {
    if (y > y47 - line * 1.6 && y < y47 + line * (rows + 0.6)) continue; // room around clause 47
    let s = ''; const max = n % 6 === 5 ? 420 + 380 * R() : 900; while (g.measureText(`${s} ${words[i % words.length]}`).width < max) s += ` ${words[i++ % words.length]}`; s = s.trim();
    const gap = n % 6 === 5 ? 0 : (900 - g.measureText(s).width) / Math.max(1, s.split(' ').length - 1); g.wordSpacing = `${gap}px`; g.fillText(s, 990, y); g.wordSpacing = '0px';
  }
  const at = []; TX.clause.forEach((s, j) => { g.font = `${j ? 600 : 700} ${size}px ${F}`; const y = y47 + j * line; g.fillText(s, 990, y); at.push({ x: 990, y, w: g.measureText(s).width }); });
  return { canvas: c, at };
}
