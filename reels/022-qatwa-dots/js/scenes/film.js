// «القطوة» — one continuous film on one canvas, no cuts. A field of still dots; some of them hang on a cat, so she is there only
// while she moves. The film photographs itself (nothing), stops (nothing), her tail moves (a tail), and when the green dot lands
// the ground lets go: she sat there all along. She catches the dot, bursts, and her dots are the FortuneCode mark.
// The dots are drawn from the frame number and never blurred. Solid things are drawn from t and blurred here (see `solids`).
import { el, clamp, lerp, ease, spring, wobble, hash, smooth, P } from '../engine.js';
import { W, H, FPS, b, BEAT, CUE, DURATION } from '../timeline.mjs';
import { COPY, DEFAULT_LANG } from '../copy.mjs';
import { loadDots } from '../dots.js';
import { word } from '../type.js';
import { green, matrices, project, apply, faceZ, FACE, VIEW } from '../cat.mjs';

const TX = COPY[DEFAULT_LANG]; const NIGHT = [18, 20, 22]; const DAY = [240, 241, 242]; const GRN = [0, 219, 51]; const DEEP = [0, 106, 57];
const mix = (a, z, p) => [0, 1, 2].map((i) => a[i] + (z[i] - a[i]) * p); const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(v)).join(',')},${a})`;
const T = 6.2832; const GR = 27; // the green dot
const SNAP = Math.round(CUE.snap * FPS); const RAIN = Math.round(CUE.rain * FPS); const CATCH = Math.round(CUE.catch * FPS);
const CARD = { x: 742, y: 1000, s: 0.385, rot: 0.075, r: 66, edge: 26 };
const MARK = { x: 510, y: 800, s: 4.7 }; const LK = 800 / 512; const LOGO = { x: 510 - 400, y: 760 }; // the big mark, and the lockup

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const disc = (k, x, y, r) => { k.moveTo(x + r, y); k.arc(x, y, r, 0, T); };

/** Batches dots by colour: v = brightness 0–1, g = how green 0–1. */
function brush() {
  const NB = 14; const NG = 6; const bins = Array.from({ length: NB * NG }, () => []); const col = bins.map((_, i) => css(mix(mix(NIGHT, DAY, Math.floor(i / NG) / (NB - 1)), mix(NIGHT, GRN, Math.min(1, 0.35 + 0.75 * (Math.floor(i / NG) / (NB - 1)))), (i % NG) / (NG - 1))));
  return { put(x, y, r, v, g = 0) { if (r > 0.25) bins[Math.round(clamp(v) * (NB - 1)) * NG + Math.round(clamp(g) * (NG - 1))].push(x, y, r); },
    paint(k) { bins.forEach((q, i) => { if (!q.length) return; k.fillStyle = col[i]; k.beginPath(); for (let j = 0; j < q.length; j += 3) disc(k, q[j], q[j + 1], q[j + 2]); k.fill(); q.length = 0; }); } };
}

export async function build({ stage }) {
  const cv = canvas(W, H); stage.appendChild(cv); const k = cv.getContext('2d', { alpha: false }); const DOTS = await loadDots(); const g = DOTS.g; const B = brush();
  const aliveAt = (f) => { const o = []; for (let i = 0; i < g.n; i++) if (g.born[i] <= f && g.dies[i] > f) o.push(i); return o; };
  const at = (t) => () => aliveAt(Math.round(t * FPS)).map((i) => [g.x[i], g.y[i], g.r[i]]);

  // ---- the words -------------------------------------------------------------------------------------------------------------------------
  const big = 128; const two = 108; const Y = 345;
  const front = word(TX.front, { size: two, lead: 126, cy: Y, inn: CUE.rain + 0.3, out: b(27.7), dots: at(CUE.rain), fall: true, dur: 0.34 });
  const words = [
    word(TX.hook, { size: two, lead: 126, cy: Y, inn: -9, out: CUE.hookOut, dots: at(CUE.hookOut) }),
    word(TX.ask, { size: big, cy: Y, inn: CUE.ask, out: b(8.45), dots: at(CUE.ask) }),
    word(TX.none, { size: two, lead: 126, cy: Y, inn: CUE.none, out: b(12.3), dots: at(CUE.none) }),
    word(TX.where, { size: 150, cy: Y, inn: CUE.where, out: b(18.3), dots: at(CUE.where) }),
    word(TX.tail, { size: big, cy: Y, inn: CUE.tail, out: b(21.95), dots: at(CUE.tail) }), front,
    word(TX.dots, { size: 124, cy: 330, inn: CUE.dots, out: b(29.9), sp: 8.8, led: true, wave: 0.2, dur: 0.16 }),
    word(TX.brain, { size: big, cy: 330, inn: CUE.brain + 0.06, out: b(31.75), sp: 12, own: true, fall: true }),
  ];
  const tags = TX.tag.map((l, i) => word([l], { size: 80, cy: 990 + i * 118, inn: [CUE.tag, CUE.tag2][i], sp: 8, own: true, dur: 0.22, wave: 0.3, color: i ? css(GRN) : css(DAY) }));

  // ---- the logo, from its own file --------------------------------------------------------------------------------------------------------
  const doc = new DOMParser().parseFromString(await (await fetch('assets/logo/logo-white.svg')).text(), 'image/svg+xml');
  const markP = new Path2D(); const letters = []; doc.querySelectorAll('path').forEach((p) => { const q = new Path2D(p.getAttribute('d')); if (p.getAttribute('class') === 'cls-2') markP.addPath(q); else letters.push(q); });
  doc.querySelectorAll('polygon, rect').forEach((p) => { throw new Error(`logo: ${p.tagName} is not handled`); });
  const probe = canvas(8, 8).getContext('2d'); const spots = (test, x0, y0, x1, y1, sp) => { const o = []; for (let n = 0, m = ((x1 - x0) * (y1 - y0) / (sp * sp)) * 26; n < m; n++) { const x = lerp(x0, x1, hash(n * 1.37 + 5)); const y = lerp(y0, y1, hash(n * 2.71 + 9)); if (!test(x, y)) continue; let ok = true; for (const q of o) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < (0.8 * sp) ** 2) { ok = false; break; } if (ok) o.push([x, y]); } return o; };
  const markC = [54.9, 52]; const inMark = spots((x, y) => probe.isPointInPath(markP, x, y), 0, 0, 110, 104, 2.75);
  const inWord = spots((x, y) => letters.some((q) => probe.isPointInPath(q, x, y)), 120, 26, 512, 77, 2.9).sort((a, z) => a[0] - z[0]);

  // ---- the last frame of the cat, and where each of her dots goes -------------------------------------------------------------------------
  const lastCat = DOTS.cat(CATCH); const hub = green(CUE.catch - 0.001); const flight = [];
  for (let i = 0; i < lastCat.n; i++) { const a = hash(i * 1.31); const m = inMark[Math.floor((i * inMark.length) / lastCat.n) % inMark.length]; const dx = lastCat.x[i] - hub[0]; const dy = lastCat.y[i] - hub[1]; const d = Math.hypot(dx, dy) || 1; const v = 900 + 1500 * a; flight.push({ x: lastCat.x[i], y: lastCat.y[i], vx: (dx / d) * v * (0.6 + 0.8 * hash(i * 7.7)), vy: (dy / d) * v * 0.55 - 380 * hash(i * 3.3), tx: MARK.x + (m[0] - markC[0]) * MARK.s, ty: MARK.y + (m[1] - markC[1]) * MARK.s, d: 0.3 * hash(i * 5.9), s: lastCat.s[i], r: lastCat.r[i] }); }

  // ---- the ground when it lets go ---------------------------------------------------------------------------------------------------------
  const land = green(CUE.rain); const FL = VIEW.floor;
  const sand = aliveAt(RAIN).map((i) => { const x = g.x[i]; const y = g.y[i]; const h1 = hash(i * 1.17); const h2 = hash(i * 2.39); const stays = front.dist(x, y) < 6; const wide = Math.max(0, 1 - ((x - 500) / 425) ** 2); const settles = !stays && wide > 0 && h1 < 0.5 * wide ** 1.3; const fy = FL - 10 + (h2 < 0.3 ? -46 * (h2 / 0.3) : 118 * ((h2 - 0.3) / 0.7) ** 1.6) * Math.sqrt(wide); const d = Math.hypot(x - land[0], y - land[1]);
    return { x, y, r: g.r[i], t0: d / 2500 + 0.07 * h1, vx: ((x - land[0]) / (d + 60)) * 190 + (h2 - 0.5) * 60, vy: -240 * Math.exp(-d / 420) - 30, a: 3100 * (0.85 + 0.35 * h2), stays, settles: settles && y < fy, fy }; });
  function sandAt(s, u) { // seconds since the landing → where the dot is, or null
    const w = u - s.t0; if (w <= 0) return [s.x, s.y]; let y = s.y + s.vy * w + 0.5 * s.a * w * w; let x = s.x + s.vx * w;
    if (!s.settles) return y > H + 20 ? null : [x, y];
    const tf = (-s.vy + Math.sqrt(s.vy * s.vy + 2 * s.a * (s.fy - s.y))) / s.a; if (w < tf) return [x, y]; const e = w - tf; const hop = 0.24 * Math.min(1, (s.fy - s.y) / 500); x = s.x + s.vx * tf + s.vx * 0.5 * Math.min(e, hop); y = s.fy - (e < hop ? 4 * 34 * (e / hop) * (1 - e / hop) : 0); return [x, y];
  }

  // ---- the camera: it goes up to her face when the film says what a screen is --------------------------------------------------------------
  const lens = (t) => { const p = P(t, b(27.85), b(28.65), ease.inOutCubic) * (1 - P(t, b(29.9), b(30.7), ease.inOutCubic)); const s = Math.exp(Math.log(2.15) * p); return { s, x: 500, y: 735, tx: lerp(500, 510, p), ty: lerp(735, 990, p) }; };
  const enter = (t) => { const c = lens(t); k.setTransform(c.s, 0, 0, c.s, c.tx - c.x * c.s, c.ty - c.y * c.s); };

  const glow = (x, y, G) => clamp(1 - Math.hypot(x - G[0], y - G[1]) / 175) ** 1.3;
  const lamp = (t) => (t < CUE.catch ? 1 + 0.07 * Math.exp(-((t / BEAT) % 1) * 5) : 0);
  /** The field while she hides: every dot alike. */
  function field(t, f, G, live) {
    for (let i = 0; i < g.n; i++) if (g.born[i] <= f && g.dies[i] > f) { let r = 3.7 + 2.1 * g.r[i]; for (const w of live) r *= w.keep(g.x[i], g.y[i], t); B.put(g.x[i], g.y[i], r, 0.86, glow(g.x[i], g.y[i], G)); }
    const c = DOTS.cat(f); for (let i = 0; i < c.n; i++) { let r = 3.7 + 2.1 * c.r[i]; for (const w of live) r *= w.keep(c.x[i], c.y[i], t); B.put(c.x[i], c.y[i], r, 0.86, glow(c.x[i], c.y[i], G)); }
  }

  // the picture the film takes of itself: exactly what was on the screen at that frame
  const shot = canvas(W, H); { const q = shot.getContext('2d'); q.fillStyle = css(NIGHT); q.fillRect(0, 0, W, H); const G = green(SNAP / FPS); field(SNAP / FPS, SNAP, G, []); B.paint(q); q.fillStyle = css(GRN); q.beginPath(); disc(q, G[0], G[1], GR); q.fill(); }
  const small = canvas(W * 0.5, H * 0.5); { const q = small.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(shot, 0, 0, W / 2, H / 2); }

  // ---- solid things ------------------------------------------------------------------------------------------------------------------------
  function card(q, t) {
    if (t < CUE.snap || t > CUE.swat + 1.1) return; const p = ease.inOutCubic(clamp((t - CUE.snap - 0.05) / (CUE.card - CUE.snap - 0.05))); const u = Math.max(0, t - CUE.swat - 0.01);
    const s = Math.exp(lerp(0, Math.log(CARD.s), p)); const x = lerp(W / 2, CARD.x, p) + 1750 * u; const y = lerp(H / 2, CARD.y, p) - 520 * u + 1500 * u * u + 5 * Math.sin(t * 2.2) * p; const a = CARD.rot * (p + 0.5 * wobble(t - CUE.card, 1.8, 0.3)) + 4.6 * u + 0.02 * Math.sin(t * 1.7) * p;
    q.save(); q.translate(x, y); q.rotate(a); q.scale(s, s); const e = CARD.edge * p; const r = CARD.r * p; q.shadowColor = 'rgba(0,0,0,.75)'; q.shadowBlur = 60 * p; q.shadowOffsetY = 26 * p; q.fillStyle = css(DAY); q.beginPath(); q.roundRect(-W / 2 - e, -H / 2 - e, W + 2 * e, H + 2 * e, r + e); q.fill(); q.shadowColor = 'transparent';
    q.beginPath(); q.roundRect(-W / 2, -H / 2, W, H, r); q.clip(); q.imageSmoothingQuality = 'high'; if (s > 0.7) q.drawImage(shot, -W / 2, -H / 2); else q.drawImage(small, -W / 2, -H / 2, W, H); q.restore();
  }
  function dot(q, t) {
    if (t >= CUE.catch) return; const c = lens(t); const G = green(t); let sx = 1; let sy = 1; const hitp = wobble(t - CUE.rain, 4.2, 0.28); sx += 0.42 * hitp; sy -= 0.42 * hitp;
    const r = GR * lamp(t); const S = (P0, up = 0) => [c.tx + (P0[0] - c.x) * c.s, c.ty + (P0[1] + up - c.y) * c.s]; const h = 0.22 / FPS; const p0 = S(green(t - h)); const p1 = S(green(Math.min(t + h, t < CUE.rain ? CUE.rain : CUE.catch - 0.001))); q.fillStyle = q.strokeStyle = css(GRN); q.beginPath();
    // in flight it is a solid capsule along its path: a mean of moments turned it into a dark smear
    if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 5 && Math.abs(hitp) < 0.04) { q.lineCap = 'round'; q.lineWidth = 2 * r * c.s * 0.94; q.moveTo(p0[0], p0[1]); q.lineTo(p1[0], p1[1]); q.stroke(); } else { const m = S(G, r * (1 - sy)); q.ellipse(m[0], m[1], r * sx * c.s, r * sy * c.s, 0, 0, T); q.fill(); }
  }
  const N = 8; const soft = canvas(W, H); const sq = soft.getContext('2d'); const one = canvas(W, H); const oq = one.getContext('2d');
  /** Draws a solid thing as a shutter sees it: the mean of N moments over half a frame. */
  function blurred(draw, t, moving) {
    if (!moving) { draw(k, t); return; }
    sq.globalCompositeOperation = 'source-over'; sq.clearRect(0, 0, W, H); sq.globalCompositeOperation = 'lighter'; sq.globalAlpha = 1 / N;
    for (let i = 0; i < N; i++) { oq.clearRect(0, 0, W, H); draw(oq, t + ((i + 0.5) / N - 0.5) * (0.5 / FPS)); sq.drawImage(one, 0, 0); } sq.globalAlpha = 1; k.drawImage(soft, 0, 0);
  }

  // ---- her face, once she lets you see it ----------------------------------------------------------------------------------------------------
  const ring = (n, fx) => Array.from({ length: n }, (_, i) => fx((i / n) * T));
  const zAt = new Map(); const surf = (x, y) => { const key = `${Math.round(x)},${Math.round(y)}`; if (!zAt.has(key)) zAt.set(key, faceZ(Math.round(x), Math.round(y))); return zAt.get(key); };
  const poly = (q, M, pts, lift = 2) => { pts.forEach(([x, y], i) => { const s = project(apply(M, [x, y, surf(x, y) + lift])); if (i) q.lineTo(s[0], s[1]); else q.moveTo(s[0], s[1]); }); };
  /** While the film says that a screen is only dots, her face is only dots: the lines go, and come back with «your brain». */
  const bare = (t) => 1 - P(t, b(27.95), b(28.35), ease.inOutCubic) + spring(t - CUE.brain - 0.12, 4.2, 0.62) * (t > CUE.brain ? 1 : 0);
  function face(t) {
    const o = t < CUE.eyes ? 0 : spring(t - CUE.eyes, 4.6, 0.62) * (1 - 0.92 * Math.max(0, 1 - Math.abs(t - b(31.15)) / 0.085)) * bare(t); const lines = bare(t); if (o < 0.02) return; const M = matrices(t)[2]; const G = green(t); const hunt = P(t, CUE.crouch - 0.2, CUE.crouch + 0.1, ease.outCubic);
    for (const s of [-1, 1]) {
      const [cx, cy] = FACE.eye; const ew = FACE.ew; const eh = FACE.eh * clamp(o, 0, 1.2) * lerp(1, 1.16, hunt); const eye = (sx, sy, dx = 0, dy = 0) => ring(28, (a) => { const u = Math.cos(a) * sx; return [s * (cx + u) + dx, cy + Math.sin(a) * sy * (1 - 0.34 * Math.cos(a) ** 2) + u * 0.2 + dy]; });
      k.fillStyle = css(NIGHT); k.beginPath(); poly(k, M, eye(ew + 6, eh + 6)); k.closePath(); k.fill();
      const c = project(apply(M, [s * cx, cy, surf(s * cx, cy)])); const gr = k.createRadialGradient(c[0], c[1] + 6, 4, c[0], c[1], ew * 1.15); gr.addColorStop(0, css(mix(GRN, DAY, 0.25))); gr.addColorStop(0.45, css(GRN)); gr.addColorStop(1, css(DEEP)); k.save(); k.fillStyle = gr; k.beginPath(); poly(k, M, eye(ew, eh), 3); k.closePath(); k.fill(); k.clip();
      const lx = lerp(0, clamp((G[0] - c[0]) / 9, -11, 11), hunt); const ly = lerp(0, clamp((c[1] - G[1]) / 12, -9, 9), hunt); /* each eye looks at the dot, so on her nose they cross */ k.fillStyle = '#0a0c0d'; k.beginPath(); ring(24, (a) => [s * cx + lx + Math.cos(a) * lerp(6.5, 15, hunt), cy + ly + Math.sin(a) * lerp(23, 21, hunt)]).forEach(([x, y], i) => { const w = project(apply(M, [x, y, surf(s * cx, cy) + 4])); if (i) k.lineTo(w[0], w[1]); else k.moveTo(w[0], w[1]); }); k.fill();
      const w = project(apply(M, [s * cx + 9, cy + 11, surf(s * cx, cy) + 6])); k.fillStyle = css(DAY); k.beginPath(); disc(k, w[0], w[1], 5.2 * clamp(o)); k.fill(); k.restore();
    }
    const n = clamp(spring(t - CUE.eyes - 0.1, 4, 0.6), 0, 1.3) * lines; if (n > 0.02) { const [nx, ny] = FACE.nose; k.fillStyle = css(DEEP); k.strokeStyle = css(DEEP); k.lineJoin = 'round'; k.lineWidth = 7; k.beginPath(); poly(k, M, [[nx - 13 * n, ny + 7 * n], [nx + 13 * n, ny + 7 * n], [nx, ny - 8 * n]], 5); k.closePath(); k.fill(); k.stroke();
      k.lineWidth = 4.5; k.lineCap = 'round'; for (const s of [-1, 1]) { k.beginPath(); poly(k, M, Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [s * (13 - 13 * Math.cos(a)) * n, ny - 17 - 10 * Math.sin(a) * n]; }), 5); k.stroke(); } }
    k.strokeStyle = css(DAY, 0.95); k.lineCap = 'round'; // whiskers
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = spring(t - CUE.eyes - 0.16 - i * 0.05 - (s > 0 ? 0.03 : 0), 5.2, 0.3) * lines; if (q <= 0.03) continue; const z = surf(s * 34, -46); const tw = 0.1 * wobble(t - CUE.brain - 0.3 - i * 0.03, 5, 0.2); const A = [s * 34, -40 - i * 9, z + 2]; const C = [s * (34 + 72 * q), -30 - i * 16 + 60 * tw, z + 8]; const E = [s * (34 + 142 * q), -22 - i * 26 + 170 * tw - (1 - q) * 60, z - 26]; const p = [A, C, E].map((v) => project(apply(M, v))); k.lineWidth = 3.4; k.beginPath(); k.moveTo(p[0][0], p[0][1]); k.quadraticCurveTo(p[1][0], p[1][1], p[2][0], p[2][1]); k.stroke(); }
  }

  // ---- the cat once she is alone -------------------------------------------------------------------------------------------------------------
  function sandDraw(t, G) { const u = t - CUE.rain; for (const s of sand) { if (s.stays) { const q = front.keep(s.x, s.y, t); if (t < CUE.rain + 0.7) B.put(s.x, s.y, (3.7 + 2.1 * s.r) * q, 0.86, 0); continue; } const p = sandAt(s, u); if (!p) continue; let [x, y] = p; let v = s.settles && u - s.t0 > 0.3 ? lerp(0.86, 0.46, clamp((u - s.t0 - 0.3) * 1.4)) : 0.86; let r = 3.7 + 2.1 * s.r; if (t > CUE.catch) { const e = t - CUE.catch; y -= 900 * e * (0.3 + 0.7 * s.r) - 1400 * e * e; x += (x - 500) * 1.5 * e; r *= 1 - clamp(e / 0.5); } B.put(x, y, r, v, glow(x, y, G) * 0.9); } }
  function catDraw(t, f, G) {
    const c = DOTS.cat(f); const m = smooth(clamp((t - CUE.rain) / 0.6)); const back = 12.5; k.fillStyle = css(NIGHT); k.beginPath(); for (let i = 0; i < c.n; i++) disc(k, c.x[i], c.y[i], back); k.fill();
    for (let i = 0; i < c.n; i++) { let s = c.s[i]; if (c.feat[i] === 4) s *= 0.36; else s = Math.min(1, s * 1.12 + 0.05); const r = lerp(3.7 + 2.1 * c.r[i], 1.9 + 3.35 * s ** 0.75, m); const gl = glow(c.x[i], c.y[i], G); B.put(c.x[i], c.y[i], r, lerp(0.86, 0.2 + 0.8 * s, m), gl * 0.95); }
    B.paint(k);
  }

  // ---- the end: her dots are the mark, the mark writes the name --------------------------------------------------------------------------------
  const settle = (t) => { const p = spring(t - CUE.word + 0.12, 2.1, 0.86); return { s: Math.exp(lerp(Math.log(MARK.s), Math.log(LK), p)), x: lerp(MARK.x, LOGO.x + markC[0] * LK, p), y: lerp(MARK.y, LOGO.y, p), p }; };
  const tmp = canvas(W, H); const tq = tmp.getContext('2d');
  function filled(path, M, pts, q, color) { // dots that grow until they fill a shape
    tq.setTransform(1, 0, 0, 1, 0, 0); tq.globalCompositeOperation = 'source-over'; tq.clearRect(0, 0, W, H); tq.setTransform(M.s, 0, 0, M.s, M.x, M.y); tq.fillStyle = color; tq.beginPath(); pts.forEach((p, i) => { const r = q(p, i); if (r > 0.05) disc(tq, p[0], p[1], r); }); tq.fill(); tq.globalCompositeOperation = 'destination-in'; tq.fillStyle = '#fff'; tq.fill(path); k.drawImage(tmp, 0, 0);
  }
  const allLetters = new Path2D(); letters.forEach((q) => allLetters.addPath(q));
  function finale(t) {
    if (t < CUE.catch) return; const e = t - CUE.catch; const hitT = CUE.mark - CUE.catch;
    if (t < CUE.mark + 0.12) { for (const p of flight) { const a = clamp((e - 0.1 - p.d) / (hitT - 0.1 - 0.3)); const q = ease.inOutCubic(a); const drag = (1 - Math.exp(-3.4 * e)) / 3.4; const x = lerp(p.x + p.vx * drag, p.tx, q); const y = lerp(p.y + p.vy * drag + 420 * e * e, p.ty, q); const sw = Math.sin(q * Math.PI) * 70; const an = Math.atan2(p.ty - p.y, p.tx - p.x) + 1.57; B.put(x + Math.cos(an) * sw, y + Math.sin(an) * sw, lerp(2.4 + 3 * p.s, 5.6, q), lerp(0.35 + 0.65 * p.s, 1, q), Math.max(q ** 0.7, 0.9 * Math.exp(-e * 7))); } B.paint(k); }
    // the ring of the catch
    if (e < 0.45) { const q = ease.outCubic(e / 0.45); k.strokeStyle = css(GRN, 1 - q); k.lineWidth = 26 * (1 - q) + 1; k.beginPath(); disc(k, hub[0], hub[1], 30 + 420 * q); k.stroke(); }
    const L = settle(t); const kick = 1 + 0.07 * wobble(t - CUE.mark, 3.4, 0.3); const M = { s: L.s * kick, x: L.x - markC[0] * L.s * kick, y: L.y - markC[1] * L.s * kick };
    if (t > CUE.wink - 0.1) wink(t, L);
    if (t > CUE.mark - 0.06) { const q = P(t, CUE.mark - 0.06, CUE.mark + 0.12, ease.inQuad); if (q < 1) filled(markP, M, inMark, () => lerp(1.0, 2.7, q), css(GRN)); else blurred((c, u) => { const l = settle(u); const s = l.s * (1 + 0.07 * wobble(u - CUE.mark, 3.4, 0.3)); c.save(); c.translate(l.x - markC[0] * s, l.y - markC[1] * s); c.scale(s, s); c.fillStyle = css(GRN); c.fill(markP); c.restore(); }, t, t > CUE.word - 0.15 && t < CUE.word + 0.5); }
    if (t > CUE.word - 0.12) { // the name: dots thrown off by the mark as it moves over
      const Z = { s: LK, x: LOGO.x, y: LOGO.y - markC[1] * LK }; const n = inWord.length; let done = true;
      const from = (i) => CUE.word - 0.06 + 0.28 * (i / n) + 0.14 * (hash(i * 4.9) - 0.3); const took = (i) => 0.26 + 0.24 * hash(i * 6.1); const arr = (i) => clamp((t - from(i)) / took(i)); // each dot has its own start and speed: no wall of dots
      inWord.forEach((p, i) => { const a = arr(i); if (a < 1) done = false; if (a <= 0 || a >= 1) return; const q = ease.outCubic(a); const l = settle(from(i)); const x1 = Z.x + p[0] * LK; const y1 = Z.y + p[1] * LK; const x0 = l.x + (hash(i * 3.7) - 0.3) * 60 * l.s * 0.6; const y0 = l.y + (hash(i * 9.1) - 0.5) * 80 * l.s * 0.6; B.put(lerp(x0, x1, q), lerp(y0, y1, q) - 90 * Math.sin(q * Math.PI) * (hash(i * 1.9) - 0.2), 4.4, 1, 1 - q); }); B.paint(k);
      if (t > CUE.word + 1.05 || done && t > CUE.word + 0.98) { k.save(); k.translate(Z.x, Z.y); k.scale(LK, LK); k.fillStyle = css(DAY); k.fill(allLetters); k.restore(); }
      else filled(allLetters, Z, inWord, (p, i) => { const a = clamp((t - from(i) - took(i) * 0.94) / 0.2); return a <= 0 ? 0 : lerp(1.4, 3.6, a); }, css(DAY));
    }
    for (const w of tags) w.draw(k, t);
  }
  const TAIL = { len: 414, r: 37 }; const tailPts = spots(() => true, 0, -TAIL.r, TAIL.len, TAIL.r, 11.2);
  function wink(t, L) { // her tail, behind the mark: she is still here
    const up = spring(t - CUE.wink, 2.1, 0.66); if (up <= 0) return; const n = 44; const st = 9.4 * clamp(up, 0, 1.15); const flick = 0.036 * Math.sin((t - CUE.wink) * 9.2) * P(t, CUE.wink + 0.12, CUE.wink + 0.4) * (1 - P(t, b(39.35), b(39.85))); let x = L.x; let y = L.y - 74; let a = -2.08;
    const bone = [[x, y, a]]; for (let i = 1; i < n; i++) { const u = i / n; a += 0.122 * Math.cos(u * 7.2 - 0.9) + flick * (0.3 + u); x += Math.cos(a) * st; y += Math.sin(a) * st; bone.push([x, y, a]); }
    k.fillStyle = css(NIGHT); k.beginPath(); bone.forEach(([bx, by], i) => disc(k, bx, by, lerp(14, 40, clamp(i / 7)))); k.fill();
    for (const [px, py] of tailPts) { const u = px / TAIL.len * (n - 1); const i = Math.min(n - 2, Math.floor(u)); const w = u - i; const [ax, ay, aa] = bone[i]; const [zx, zy, za] = bone[i + 1]; const ba = lerp(aa, za, w); const v = py / TAIL.r; const o = v * lerp(16, TAIL.r, smooth(clamp(u / 7))) * clamp((n - u) / 4) ** 0.5;
      let q = clamp(0.16 + 0.9 * (Math.sqrt(1 - v * v * 0.92) * 0.78 + v * 0.42)); if (Math.floor(u / 5.2) % 2) q *= 0.36; B.put(lerp(ax, zx, w) - Math.sin(ba) * o, lerp(ay, zy, w) + Math.cos(ba) * o, (1.9 + 3.35 * q ** 0.75) * clamp(up * 1.6), 0.2 + 0.8 * q, 0); }
    B.paint(k);
  }

  // ---- a frame -----------------------------------------------------------------------------------------------------------------------------------
  return (time) => {
    const f = clamp(Math.round(time * FPS), 0, Math.round(DURATION * FPS)); const t = f / FPS; const G = green(t);
    k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; k.fillStyle = css(NIGHT); k.fillRect(0, 0, W, H);
    const live = words.filter((w) => w.live(t));
    if (f < RAIN) {
      field(t, f, G, live); B.paint(k); for (const w of live) w.draw(k, t);
      if (t >= CUE.snap && t < CUE.swat + 1.1) blurred(card, t, t < CUE.card + 0.2 || t > CUE.swat - 0.05);
    } else if (t < CUE.catch) {
      enter(t); sandDraw(t, G); B.paint(k); catDraw(t, f, G); face(t); k.setTransform(1, 0, 0, 1, 0, 0); for (const w of live) w.draw(k, t);
    } else { sandDraw(t, [-999, -999]); B.paint(k); finale(t); }
    dot(k, t);
    if (t >= CUE.snap && t < CUE.snap + 0.3) { k.fillStyle = css(DAY, 0.8 * (1 - ease.outCubic((t - CUE.snap) / 0.3))); k.fillRect(0, 0, W, H); } // the shutter: one soft flash
    if (t >= CUE.rain && t < CUE.rain + 0.7) { const q = (t - CUE.rain) / 0.7; k.strokeStyle = css(GRN, 0.9 * (1 - q)); k.lineWidth = 20 * (1 - q) + 1; k.beginPath(); disc(k, land[0], land[1], 30 + 1750 * q); k.stroke(); }
  };
}
