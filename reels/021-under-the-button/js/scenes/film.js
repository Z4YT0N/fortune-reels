// «تحت الزر» — one continuous film, no cuts. A dot hits a button and time stops. The button opens into the four sheets
// that live under it; the dot falls through them (lock, identity, code, data), comes back up, and the light returns.
// Then the same trip runs once more at its real speed, 0.80 s. The dot draws the mark and writes the last line.
// Two worlds share one camera: the light one you see, the dark one under it, seen through a circle.
import { el, set, svgEl, clamp, lerp, ease, spring, wobble, hash } from '../engine.js';
import { W, H, b, CUE, DURATION } from '../timeline.mjs';
import { COPY, DEFAULT_LANG } from '../copy.mjs';
import { camera, rrect, disc, extrude, pool, runner, trace, mix, css } from '../space.js';

const TX = COPY[new URLSearchParams(location.search).get('lang')] || COPY[DEFAULT_LANG];
const GREEN = '#00db33'; const DAY = '#f0f1f2'; const INK = '#121416'; const GREY = '#6d7478';
const CX = 540;
const P = (t, a, z, e = ease.linear) => e(clamp((t - a) / (z - a)));
const px = (v) => `${Math.round(v * 100) / 100}px`;
/** Values handed from one to the next: [start, length, value, ease]. */
const chain = (t, v, ks) => { for (const [a, d, x, e = ease.inOutCubic] of ks) { if (t <= a) break; v = lerp(v, x, e(clamp((t - a) / d))); } return v; };
const showIf = (e, on) => { const d = on ? '' : 'none'; if (e.style.display !== d) e.style.display = d; return on; };
const AR = '٠١٢٣٤٥٦٧٨٩';

// ---- sizes ------------------------------------------------------------------------------------------------------------------------
const BTN = { w: 860, h: 230, r: 66, th: 58 };
const SL = 780; const TH = 32; const BALL = 46;
const KEY = [0, 92]; const LOCKH = 66; // the keyhole, on top of the lock
const CORE = [0, -10]; //              the middle of the fingerprint
const PITCH = 104; const KEYH = 30; const CHAR = 25.8; const K0 = -352;
const keyW = TX.code.map((c) => 28 + c.length * CHAR + 24 + 96);
const keyEnd = keyW.map((w, i) => [K0 + w - 52, (i - 2.5) * PITCH]);
const OUT = [190, 2.5 * PITCH]; //     the way out of the code
const CELL = 116; const cellAt = (i, j) => [(i - 2.5) * CELL, (j - 2.5) * CELL]; const MINE = [3, 3]; const HOME = cellAt(...MINE);
const BADGE = [148, 0];
const QG = 300; const REAL = CUE.back2 - CUE.press2; // 0.80 s

// ---- time: it stops on the press and starts again when the button opens -------------------------------------------------------------
const frozen = (t) => { // seconds since the press, as the splash sees them
  const d = t - CUE.press; if (d <= 0) return 0;
  const hold = d < 0.12 ? d : 0.12 + 0.045 * (1 - Math.exp(-(d - 0.12) / 0.12)) + 0.006 * (d - 0.12);
  return hold + Math.max(0, t - CUE.open) * 0.9;
};
/** 0..1: how open the button is during the trip at its real speed. */
const quick = (t) => P(t, CUE.press2 + 0.02, CUE.press2 + 0.27, ease.outCubic) * (1 - P(t, CUE.back2 - 0.27, CUE.back2 - 0.02, ease.inCubic));
const gap = (t) => (t > CUE.reset ? QG : chain(t, 330, [[CUE.drop1 - 0.12, 0.7, 1180], [CUE.rise - 0.32, 0.62, 405, ease.inOutCubic]]));
function sheet(t, k) { // k = 1..4 → where the sheet is and how far it has unfolded
  let o;
  if (t < CUE.done + 0.2) { const c = CUE.clap[k - 1]; o = spring(t - CUE.open - 0.02 - k * 0.045, 2.1, 0.78) * (1 - P(t, c - 0.2, c, ease.inCubic)); }
  else o = quick(t - (k - 1) * 0.012);
  const u = clamp(o, 0, 1.12); const q = clamp(o);
  return { k, o, z: lerp(-BTN.th - 1 - 11 * (k - 1), -BTN.th - k * gap(t) + 60, u), th: lerp(9, TH, q), w: lerp(832, SL, q), h: lerp(206, SL, ease.outQuad(q)), r: lerp(58, 64, q) };
}
const claps = (t) => CUE.clap.reduce((a, c, i) => a + wobble(t - c, 5.5, 0.32) * (i === 3 ? 1.5 : 0.8), 0);
function buttonZ(t) {
  const down = P(t, CUE.press, CUE.press + 0.05, ease.outQuad) - spring(t - CUE.open, 3.4, 0.34);
  const down2 = P(t, CUE.press2, CUE.press2 + 0.05, ease.outQuad) - spring(t - CUE.back2 + 0.07, 4, 0.32);
  return -30 * down - 30 * down2 + 44 * wobble(t - CUE.pass[3], 3.2, 0.3) + 13 * claps(t) - 16 * wobble(t - CUE.done, 5, 0.3) - 10 * wobble(t - CUE.reset + 0.3, 5, 0.3);
}

// ---- the camera: straight at the button, around it while time stands still, then down through the sheets --------------------------------
function lens(t, Z) {
  const g = gap(t); const c3 = ease.outCubic; const sw = ease.swift;
  const L1 = CUE.drop1 - 0.08; const L2 = CUE.drop2 - 0.06; const L3 = CUE.drop3 - 0.06; const L4 = CUE.drop4 - 0.1; const UP = CUE.rise - 0.3; const TOP = CUE.pass[3] - 0.12;
  const q = quick(t); const day = t > CUE.reset;
  const th = chain(t, 17 - 3 * P(t, 0, CUE.press), [[CUE.press + 0.03, 1.5, 53, c3], [CUE.open - 0.05, 0.9, 55], [L1, 0.72, 46], [L2, 0.7, 50], [L3, 0.7, 37], [L4, 0.7, 52], [UP, 0.6, 73], [TOP, 0.7, 13, sw], [CUE.fold, 0.35, 0]]) + (day ? 57 * q : 0);
  const ph = chain(t, -5 + 3 * P(t, 0, CUE.press), [[CUE.press + 0.03, 1.55, -37, c3], [CUE.press + 1.1, CUE.open - CUE.press - 0.9, -46], [CUE.open - 0.05, 0.9, -36], [CUE.open + 0.45, 1.1, -12, ease.inOutSine], [L1, 0.72, -22], [L2, 0.7, 22], [L3, 0.7, -11], [L4, 0.7, 26], [UP, 0.55, -30], [UP + 0.2, 1.75, 34, ease.inOutSine], [TOP, 0.75, 2, sw], [CUE.fold, 0.35, 0]]) + (day ? lerp(-38, 34, P(t, CUE.press2, CUE.back2)) * q : 0);
  const s = chain(t, 1, [[0, CUE.press, 1.05, ease.linear], [CUE.press + 0.03, 1.4, 1.08, c3], [CUE.open - 0.05, 0.75, 0.68], [L1, 0.75, 0.86], [L2, 0.7, 0.87], [L3, 0.7, 0.95], [L4, 0.7, 0.88], [UP, 0.6, 0.57], [TOP, 0.7, 1, sw]]) * (day ? 1 - 0.36 * q : 1);
  const tz = chain(t, 0, [[CUE.press + 0.03, 1.2, 10], [CUE.open - 0.02, 0.75, -1.85 * g], [L1, 0.62, Z[1].z], [L2, 0.62, Z[2].z], [L3, 0.62, Z[3].z], [L4, 0.66, Z[4].z], [UP, 0.6, -2 * g], [TOP - 0.1, 0.62, 0]]) - (day ? 1.85 * QG * q : 0);
  const cy = chain(t, 925, [[CUE.press + 0.03, 1.2, 1000], [CUE.open, 0.8, 900], [L1, 0.7, 1010], [L3, 0.7, 1030], [L4, 0.7, 1000], [UP, 0.6, 925], [TOP, 0.7, 960], [CUE.big - 0.1, 0.5, 1130, sw]]);
  const kick = -10 * wobble(t - CUE.press, 6, 0.3) + 6 * claps(t) + 9 * [CUE.land1, CUE.land2, CUE.land3, CUE.land4].reduce((a, k) => a + wobble(t - k, 6, 0.32), 0) + 9 * wobble(t - CUE.press2, 6, 0.3) + 9 * wobble(t - CUE.back2, 6, 0.3);
  // it never quite stands still
  const calm = P(t, CUE.open, CUE.open + 1) * (1 - P(t, CUE.fold - 0.2, CUE.fold));
  return camera({ th: th + 1.6 * Math.sin(t * 1.1) * calm, ph: ph + 2.4 * Math.sin(t * 0.83 + 1) * calm, s: s * (1 + 0.012 * Math.sin(t * 0.9)), tz, cy: cy + kick });
}

// ---- the dot in space ---------------------------------------------------------------------------------------------------------------------
const hop = (p, h) => 4 * h * p * (1 - p);
const land = [CUE.press, CUE.land2, ...CUE.keys, CUE.done, CUE.press2, CUE.back2];
function dotAt(t, Z) {
  const zb = buttonZ(t); const top = zb + BALL; const at = (x, y, z, o = 1, r = BALL) => ({ x, y, z, o, r });
  const go = (a, z, A, B, e = ease.inQuad) => { const p = P(t, a, z); return at(lerp(A[0], B[0], p), lerp(A[1], B[1], p), lerp(A[2], B[2], e(p))); };
  const keyTop = (i) => Z[3].z + KEYH + BALL - 20 * P(t, CUE.keys[i], CUE.keys[i] + 0.05);
  if (t < CUE.press) { // it floats near the lens, then goes for the button
    const p = P(t, CUE.swoop, CUE.press, ease.inCubic); const up = P(t, CUE.swoop - 0.25, CUE.swoop + 0.1, ease.inOutSine) * (1 - p);
    return at(lerp(118 + 12 * Math.sin(t * 2.2), 0, p), lerp(560 + 16 * Math.cos(t * 1.9) + 50 * up, 0, p), lerp(930 + 60 * up - 40 * Math.exp(-t * 3), top, p));
  }
  if (t < CUE.drop1) return at(0, 0, zb, 0);
  if (t < CUE.land1) return go(CUE.drop1, CUE.land1, [0, 0, zb - BTN.th - BALL], [...KEY, Z[1].z + LOCKH + 8]);
  if (t < CUE.drop2) return at(...KEY, Z[1].z + LOCKH, 0);
  if (t < CUE.land2) return go(CUE.drop2, CUE.land2, [...KEY, Z[1].z + LOCKH - 20], [...CORE, Z[2].z + BALL]);
  if (t < CUE.drop3) return at(...CORE, Z[2].z + BALL);
  if (t < CUE.land3) return go(CUE.drop3, CUE.land3, [...CORE, Z[2].z + BALL], [...keyEnd[0], keyTop(0)]);
  if (t < CUE.keys[5]) { let i = 0; while (t >= CUE.keys[i + 1]) i++; const p = P(t, CUE.keys[i], CUE.keys[i + 1]); return at(lerp(keyEnd[i][0], keyEnd[i + 1][0], p), lerp(keyEnd[i][1], keyEnd[i + 1][1], p), lerp(keyTop(i), keyTop(i + 1), p) + hop(p, 120)); }
  if (t < CUE.drop4) { const p = P(t, CUE.keys[5], CUE.drop4); return at(lerp(keyEnd[5][0], OUT[0], p), lerp(keyEnd[5][1], OUT[1], p), lerp(keyTop(5), Z[3].z, p) + hop(p, 190)); }
  if (t < CUE.land4) return go(CUE.drop4, CUE.land4, [...OUT, Z[3].z], [...HOME, Z[4].z + BALL], (p) => 0.4 * p + 0.6 * p * p);
  if (t < CUE.rise) return at(...HOME, Z[4].z + BALL, 1 - P(t, CUE.land4, CUE.land4 + 0.05));
  const T = [CUE.rise, ...CUE.pass];
  if (t < CUE.pass[3]) {
    const zs = [Z[4].z + 60, Z[3].z, Z[2].z, Z[1].z, zb]; let i = 0; while (t >= T[i + 1]) i++;
    const p = P(t, T[i], T[i + 1]); const q = P(t, CUE.rise, CUE.pass[1], ease.inOutSine);
    return at(HOME[0] * (1 - q), HOME[1] * (1 - q), lerp(zs[i], zs[i + 1], i ? p : p * p * (2 - p)), P(t, CUE.rise, CUE.rise + 0.06), BALL * (0.7 + 0.3 * P(t, CUE.rise, CUE.rise + 0.2)));
  }
  if (t < CUE.done) { const p = P(t, CUE.pass[3], CUE.done); return at(BADGE[0] * p, 0, lerp(zb, zb + 8, p) + hop(p, 460)); }
  if (t < CUE.reset) return at(...BADGE, zb + 8);
  if (t < CUE.press2) { const p = P(t, CUE.reset, CUE.press2); const q = P(p, 0.12, 1); return at(lerp(BADGE[0], 0, ease.inOutSine(q)), 0, lerp(zb + 8, top, q) + hop(q, 520)); }
  if (t < CUE.back2) {
    const u = (t - CUE.press2) / REAL; const deep = Z[4].z + BALL;
    if (u < 0.04) return at(0, 0, zb, 0);
    if (u < 0.78) return at(HOME[0] * Math.sin(Math.PI * P(u, 0.04, 0.78)), HOME[1] * Math.sin(Math.PI * P(u, 0.04, 0.78)), lerp(zb - BTN.th, deep, Math.sin(Math.PI * P(u, 0.04, 0.78))));
    const p = P(u, 0.78, 1); return at(BADGE[0] * p, 0, lerp(zb, zb + 8, p) + hop(p, 250));
  }
  return at(...BADGE, zb + 8);
}

// ---- what lies on the sheets --------------------------------------------------------------------------------------------------------------
const LETTERS = [...TX.letters];
const FIELD = []; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 90; const y = (j - 3.5) * 90; if (Math.abs(x) < 195 && y > -240 && y < 250) continue; FIELD.push({ x, y, c: LETTERS[(i * 5 + j * 11) % LETTERS.length], d: Math.hypot(x - KEY[0], y - KEY[1]) }); }

function drawLock(g, cam, S, t) {
  const z = S.z;
  for (const f of FIELD) {
    const k = spring(t - CUE.shut - 0.02 - f.d / 1500, 3.2, 0.62); const a = Math.PI * k; const c = Math.cos(a);
    const lift = 46 * Math.sin(Math.PI * clamp(k)); const m = cam.local(f.x, f.y, z + lift);
    g.save(); g.transform(...m); g.scale(1, Math.max(0.04, Math.abs(c)));
    if (c > 0) { g.fillStyle = INK; g.fillText(f.c, 0, 4); } else { g.fillStyle = k > 0.985 ? INK : css(mix(GREEN, INK, P(k, 0.9, 1))); g.beginPath(); g.arc(0, 0, 12, 0, 6.2832); g.fill(); }
    g.restore();
  }
  const open = 1 - spring(t - CUE.shut + 0.035, 4.4, 0.5); const hop1 = 10 * wobble(t - CUE.shut, 5, 0.35);
  pool(g, cam, KEY[0] + 10, KEY[1] + 18, z, 270, '#0b0d0e', 0.26);
  // the shackle: a thick arc, stacked up from the sheet
  const pts = []; const r = 88; const y0 = KEY[1] - 118; const ys = y0 - 34 - 66 * open;
  pts.push([-r, y0 + 30 - (open > 0.02 ? 0 : 0)]); for (let i = 0; i <= 22; i++) { const a = Math.PI + (Math.PI * i) / 22; pts.push([r * Math.cos(a), ys + r * Math.sin(a)]); } pts.push([r, open > 0.05 ? ys + 40 : y0 + 30]);
  const sh = 44; const n = Math.max(3, Math.ceil((sh * cam.n * cam.s) / 2)); g.lineCap = 'butt'; g.lineJoin = 'round';
  for (let i = 0; i <= n; i++) {
    const zz = z + 6 + hop1 + (sh * i) / n; g.beginPath(); pts.forEach(([x, y], j) => { const q = cam.p(x, y, zz); if (j) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); });
    g.lineWidth = 46 * cam.p(0, ys, zz)[2]; g.strokeStyle = i === n ? '#8d979c' : css(mix('#4a5256', '#666f74', i / n)); g.stroke();
  }
  const hole = t >= CUE.drop2 - 0.02 ? BALL * 1.12 * P(t, CUE.drop2 - 0.02, CUE.drop2 + 0.05) : 0;
  const body = rrect(330, 262, 58, KEY[0], KEY[1]); const zt = z + LOCKH + hop1;
  extrude(g, cam, body, z, zt, '#1d2124', ['#040505', '#30363a'], hole ? [disc(...KEY, hole)] : []);
  g.save(); g.beginPath(); trace(g, cam, body, zt); g.clip(); pool(g, cam, -110, -40, zt, 260, '#ffffff', 0.1); g.restore();
  if (!hole) {
    const wait = P(t, CUE.drop1, CUE.land1); const hit = wobble(t - CUE.land1, 4.4, 0.34);
    g.fillStyle = '#3c4448'; g.beginPath(); trace(g, cam, disc(...KEY, 56), zt); g.fill();
    if (t >= CUE.land1) { g.fillStyle = GREEN; g.beginPath(); trace(g, cam, disc(...KEY, BALL * (1 + 0.5 * hit + 0.3 * wobble(t - CUE.shut, 4, 0.35))), zt + 1); g.fill(); } else pool(g, cam, ...KEY, zt, 60 + 60 * wait, GREEN, 0.5 * wait * wait);
  }
}

// a fingertip: arches around one core, cut to an oval, with a few breaks
const RIDGES = Array.from({ length: 10 }, (_, i) => {
  const R = 30 + i * 32.5; const line = []; const amax = 118;
  for (let a = -amax; a <= amax; a += 3.2) { const q = (a * Math.PI) / 180; line.push([R * 0.93 * Math.sin(q), CORE[1] - R * 1.06 * Math.cos(q)]); }
  const [xl, yl] = line[0]; for (let y = yl + 12; y < 380; y += 12) line.unshift([xl + (y - yl) * 0.1 * Math.min(1, R / 200), y]);
  const [xr, yr] = line[line.length - 1]; for (let y = yr + 12; y < 380; y += 12) line.push([xr - (y - yr) * 0.1 * Math.min(1, R / 200), y]);
  const g1 = Math.floor(line.length * (0.18 + 0.64 * hash(i * 13.7 + 2))); const g2 = Math.floor(line.length * (0.1 + 0.8 * hash(i * 5.1 + 9)));
  const segs = []; let cur = [];
  line.forEach((q, j) => { const inside = (q[0] / 292) ** 2 + ((q[1] - 6) / 344) ** 2 < 1; const brk = Math.abs(j - g1) < 3 || (i > 2 && Math.abs(j - g2) < 3); if (inside && !brk) cur.push(q); else { if (cur.length > 3) segs.push(cur); cur = []; } });
  if (cur.length > 3) segs.push(cur); return segs;
}).flat();
function drawPrint(g, cam, S, t) {
  const w = (t - CUE.scan) * 720; const okay = CUE.scan + 0.62; g.lineCap = 'round'; g.lineJoin = 'round';
  const fore = 0.4 * P(t, CUE.land2, CUE.land2 + 0.1) * (1 - P(t, CUE.land2 + 0.1, CUE.land2 + 0.5)); const fr = (t - CUE.land2) * 900;
  for (const seg of RIDGES) for (let i = 0; i < seg.length - 1; i += 3) {
    const part = seg.slice(i, i + 4); const [mx, my] = part[Math.floor(part.length / 2)]; const d = Math.hypot(mx - CORE[0], my - CORE[1]);
    const v = d - w; const hot = t > CUE.scan ? Math.exp(-((v / 62) ** 2)) : 0; const past = t > CUE.scan ? clamp((-v - 20) / 90) : 0; const all = wobble(t - okay - d / 3000, 4, 0.36);
    const h = 9 + 40 * hot + 16 * past + 22 * all + 40 * fore * Math.exp(-(((d - fr) / 80) ** 2)); const col = mix(mix('#c2c9cc', INK, past), GREEN, clamp(hot * 1.5));
    const n = Math.max(1, Math.ceil((h * cam.n * cam.s) / 3)); const low = mix(col, past > 0.5 ? '#000000' : '#6d777c', 0.45);
    for (let k = 0; k <= n; k++) { const z = S.z + (h * k) / n; g.beginPath(); part.forEach(([x, y], j) => { const q = cam.p(x, y, z); if (j) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.lineWidth = 17 * cam.p(mx, my, z)[2]; g.strokeStyle = css(k === n ? col : low); g.stroke(); }
  }
}

const keyZ = (t, i) => { const k = CUE.keys[i]; return KEYH - 20 * P(t, k, k + 0.05) + 14 * spring(t - k - 0.07, 3.6, 0.4); };
function drawKeys(g, cam, S, t) {
  keyW.forEach((w, i) => {
    const h = Math.max(6, keyZ(t, i)); const pts = rrect(w, 84, 24, K0 + w / 2, (i - 2.5) * PITCH, 5); const f = P(t, CUE.keys[i], CUE.keys[i] + 0.03) * (1 - P(t, CUE.keys[i] + 0.12, CUE.keys[i] + 0.55, ease.inOutSine));
    pool(g, cam, K0 + w - 60, (i - 2.5) * PITCH + 26, S.z, 90, '#0b0d0e', 0.12);
    extrude(g, cam, pts, S.z, S.z + h, css(mix('#ffffff', GREEN, f)), [css(mix('#8f999e', '#006a39', f)), css(mix('#c5ccd0', '#00a82a', f))].map((c) => c.match(/\d+/g).slice(0, 3).map(Number)));
    if (f < 0.98) { const on = t >= CUE.keys[i]; g.fillStyle = on ? css(GREEN, 1 - f) : '#d5dbde'; g.beginPath(); trace(g, cam, disc(keyEnd[i][0], keyEnd[i][1], on ? 15 : 13, 16), S.z + h + 0.5); g.fill(); }
  });
}

const CELLS = []; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const [x, y] = cellAt(i, j); CELLS.push({ x, y, mine: i === MINE[0] && j === MINE[1], n: hash(i * 7.3 + j * 3.1 + 4), d: Math.hypot(x - HOME[0], y - HOME[1]) }); }
function drawData(g, cam, S, t) {
  const base = 34; g.fillStyle = '#c9cfd2'; g.beginPath(); trace(g, cam, rrect(712, 712, 40), S.z + 0.5); g.fill();
  const list = [...CELLS].sort((a, e) => cam.near(a.x, a.y) - cam.near(e.x, e.y));
  for (const c of list) {
    const t0 = CUE.save + c.d / 1500; const t1 = CUE.flush + c.d / 1800; let h;
    if (c.mine) { h = 168 * spring(t - CUE.save + 0.06, 2.8, 0.5) * (1 - spring(t - t1, 3.4, 0.6)) + (base + 26) * spring(t - t1, 3.4, 0.6); h = Math.max(h, 14 * P(t, CUE.land4, CUE.land4 + 0.06)) * (1 - P(t, CUE.rise - 0.05, CUE.rise + 0.05)); if (h < 1.5) continue; }
    else h = base + (20 + 150 * c.n * Math.exp(-c.d / 900)) * spring(t - t0, 2.4, 0.42) * (1 - spring(t - t1, 3.4, 0.62)) + 26 * spring(t - t1, 3.4, 0.62) + 18 * wobble(t - CUE.land4 - c.d / 1500, 4, 0.35);
    const f = c.mine ? 1 : 0.85 * Math.exp(-(((t - t0 - 0.09) / 0.07) ** 2)) + 0.7 * Math.exp(-(((t - t1 - 0.07) / 0.06) ** 2));
    extrude(g, cam, rrect(100, 100, 20, c.x, c.y, 3), S.z, S.z + Math.max(4, h), css(mix('#ffffff', GREEN, f)), [mix('#949ea3', '#00602a', f), mix('#ccd3d6', '#00a82a', f)]);
  }
}
const CONTENT = [null, drawLock, drawPrint, drawKeys, drawData];
const LANDS = [0, CUE.land1, CUE.land2, CUE.land3, CUE.land4];

function drawBody(g, cam, S, z, th, pal, holes, t, runs) {
  const pts = rrect(S.w, S.h, S.r); const c = [[-S.w / 2, -S.h / 2], [S.w / 2, S.h / 2]].map(([x, y]) => cam.p(x, y, z));
  const gr = g.createLinearGradient(c[0][0], c[0][1], c[1][0], c[1][1]); const o = 0.36 + cam.ph / 150; // a window that slides over the sheet as it turns
  const st = (q, k) => gr.addColorStop(clamp(q), css(mix(pal.top, pal.hi, k)));
  st(0, 0); st(clamp(o - 0.16), 0); st(clamp(o - 0.03), 1); st(clamp(o + 0.05), 1); st(clamp(o + 0.1), 0); st(1, 0);
  extrude(g, cam, pts, z - th, z, gr, pal.wall, holes);
  let last = -9; for (const r of runs) if (t >= r) last = r;
  const d = t - last; if (d < 0.9) runner(g, cam, pts, z, ease.outCubic(d / 0.9) * 1.15 + 0.1, Math.sin(Math.PI * clamp(d / 0.9)), GREEN);
}
const PAL = { night: { top: '#eceff0', hi: '#ffffff', wall: ['#7f898e', '#cdd4d7'] }, day: { top: '#121416', hi: '#2a2f33', wall: ['#000000', '#3b4247'] } };

// ---- ground: 019's dot grid; every hit sends a wave through it, the fall makes it run ----------------------------------------------------
function makeGround(parent, ink, hits) {
  const c = el('canvas', '', parent); c.width = W; c.height = H; const g = c.getContext('2d'); const pts = [];
  for (let y = -40; y < H + 100; y += 56) for (let x = 14; x < W + 40; x += 56) pts.push([x, y, hash(x * 3.1 + y * 7.7)]);
  return (t, scroll, glow) => {
    g.clearRect(0, 0, W, H);
    if (glow) { const r = g.createRadialGradient(CX, glow[0], 40, CX, glow[0], 820); r.addColorStop(0, `rgba(240,241,242,${(0.1 * glow[1]).toFixed(3)})`); r.addColorStop(1, 'rgba(240,241,242,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); }
    const live = hits.map(([t0, x, y, a, f]) => [f ? f(t) : t - t0, x, y, a]).filter((k) => k[0] > 0 && k[0] < 1.3);
    const drift = (((t * 15 + scroll) % 56) + 56) % 56; const step = Math.floor((t * 15 + scroll) / 56);
    for (const [x0, yy, n0] of pts) {
      const y0 = yy - drift; let x = x0; let y = y0; let e = 0; const n = (n0 + step * 0.137) % 1;
      for (const [d, hx, hy, amp] of live) { const dx = x0 - hx; const dy = y0 - hy; const D = Math.hypot(dx, dy) || 1; const k = Math.exp(-(((D - 1750 * d) / 150) ** 2)) * amp * (1 - d / 1.3); x += (dx / D) * 34 * k; y += (dy / D) * 34 * k; e += k; }
      const a = clamp(0.115 + 0.04 * Math.sin(t * (0.8 + n0 * 1.6) + n0 * 40) + 0.62 * e, 0.02, 0.85); const r = 2.3 + 3.6 * clamp(e, 0, 1.2);
      g.fillStyle = `rgba(${ink},${a.toFixed(3)})`; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
    }
  };
}

// ---- headlines: words that rise from behind a sheet, a green light runs through them ------------------------------------------------------
function makeHead(parent, words, { size, a, z, base, lift = 26, zi = 0 }) {
  const box = el('div', 'head', parent); const h = Math.round(size * 1.4); box.style.height = px(h); box.style.zIndex = zi;
  const list = words.map((w) => { const s = el('span', '', box, w); s.style.fontSize = px(size); s.style.backgroundImage = `linear-gradient(90deg, ${base} 0%, ${base} 40%, ${GREEN} 50%, ${GREEN} 56%, transparent 66%)`; s.style.backgroundSize = '320% 100%'; return s; });
  return (t, roof) => {
    if (!showIf(box, t >= a && t < z)) return;
    box.style.transform = `translate(0px,${px(roof - lift - h)})`;
    list.forEach((s, i) => {
      const t0 = a + i * b(0.25); const p = spring(t - t0, 2.5, 0.8); const q = P(t, z - 0.17 + i * 0.02, z - 0.02 + i * 0.01, ease.inCubic);
      s.style.backgroundPosition = `${100 - lerp(0, 100, P(t, t0 + 0.02, t0 + 0.55, ease.outQuad))}% 0`;
      set(s, { y: (h * 1.15 + lift) * (1 - p) - 60 * q, sy: 1 + 0.25 * Math.max(0, 1 - p), o: clamp((t - t0) / 0.07) * (1 - q), blur: 9 * clamp(1 - p) + 10 * q });
    });
  };
}

export async function build(ctx) {
  // ---- the light world -------------------------------------------------------------------------------------------------------------------
  const day = el('div', 'world day', ctx.stage);
  const ground2 = makeGround(day, '18,20,22', [[CUE.press, CX, 925, 1], [CUE.done, CX + 140, 960, 1.1], [CUE.press2, CX, 960, 0.9], [CUE.back2, CX + 140, 960, 1], [CUE.big, CX, 560, 0.7], [CUE.word, CX, 700, 0.8], [CUE.final, 250, 1090, 0.9]]);
  const heads = [makeHead(day, TX.lines.what, { size: 146, a: CUE.what, z: CUE.press + 0.4, base: INK, zi: 1, lift: 34 }), makeHead(day, TX.lines.speed, { size: 142, a: CUE.speed, z: CUE.press2 + 0.06, base: INK, zi: 1, lift: 30 })];
  const cvs = (parent, zi) => { const c = el('canvas', '', parent); c.width = W; c.height = H; c.style.zIndex = zi; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 56px Plex'; return { c, g }; };
  const label = (parent, zi, color) => ['b', 'b2', 'd', 'd2'].map((k) => { const e = el('div', 'on label', parent, k[0] === 'b' ? TX.button : TX.done); e.style.zIndex = zi; e.style.color = color; if (k[1]) { e.style.filter = 'blur(7px)'; e.style.color = '#000'; } return { e, w: e.offsetWidth }; });
  const btnD = cvs(day, 2); const labD = label(day, 3, DAY);

  // ---- the world under it -------------------------------------------------------------------------------------------------------------------
  const night = el('div', 'world night', ctx.stage);
  const ground = makeGround(night, '240,241,242', [[CUE.press, CX, 925, 1.2, (t) => 0.02 + frozen(t) * (t < CUE.open ? 2 : 1.4)], [CUE.open, CX, 980, 0.8], ...[CUE.land1, CUE.shut, CUE.land2, CUE.land3, CUE.land4, CUE.save, CUE.flush].map((k, i) => [k, CX, 980, [0.9, 0.7, 0.8, 0.6, 0.9, 0.8, 0.6][i]]), ...CUE.keys.slice(1).map((k, i) => [k, CX + keyEnd[i + 1][0] * 0.9, 1030 + keyEnd[i + 1][1] * 0.7, 0.35]), ...CUE.pass.map((k, i) => [k, CX, 1200 - i * 130, 0.5]), ...CUE.clap.slice(0, 3).map((k) => [k, CX, 960, 0.5])]);
  const sheets = [4, 3, 2, 1].map((k) => ({ k, ...cvs(night, 10 * (5 - k)) })).reduce((o, s) => { o[s.k] = s; return o; }, []);
  const code = TX.code.map((c) => ['#a4adb1', INK].map((col) => { const e = el('div', 'on code', night, c); e.style.color = col; e.style.zIndex = 21; return e; }));
  const btnN = cvs(night, 50); const labN = label(night, 51, INK);
  const nh = (w, a, z, k) => { heads.push(makeHead(night, w, { size: 139, a, z, base: DAY, zi: 10 * (5 - k) - 3 })); return k; };
  const HK = [0, 0, nh(TX.lines.stop, CUE.stop, CUE.open + 0.02, 0), nh(TX.lines.lock, CUE.shut + 0.05, CUE.drop2 + 0.12, 1), nh(TX.lines.you, CUE.scan + 0.1, CUE.drop3 + 0.12, 2), nh(TX.lines.code, CUE.keys[1], CUE.drop4 + 0.14, 3), nh(TX.lines.saved, CUE.save + 0.12, CUE.rise - 0.12, 4)];
  const ballN = cvs(night, 5);

  // ---- above both ----------------------------------------------------------------------------------------------------------------------------
  const over = cvs(ctx.stage, 0);
  const CWD = [150, 160, 238, 196]; const cwT = CWD.reduce((a, v) => a + v, 0); const cwX = CWD.map((_, i) => CWD.slice(0, i).reduce((a, v) => a + v, 0) - cwT / 2);
  const counters = [[night, DAY, 1], [day, INK, 1]].map(([parent, color, zi]) => {
    const root = el('div', 'count', parent); root.style.color = color; root.style.zIndex = zi;
    const cell = CWD.map((w, i) => { const e = el('div', '', root, ['٠', '٫', '٠', '٠'][i]); Object.assign(e.style, { left: px(cwX[i]), width: px(w) }); return e; });
    const sec = el('div', 'w', root, TX.second); return { root, cell, sec, secW: sec.offsetWidth };
  });


  // lockup: the real logo file, split into mark and letters; the mark is uncovered along its own middle line
  const top = el('div', 'abs', ctx.stage);
  const src = await (await fetch('assets/logo/logo-black.svg')).text(); const doc = new DOMParser().parseFromString(src, 'image/svg+xml');
  const LW = 800; const LK = LW / 512; const LOGO_Y = 770;
  const logo = svgEl(`<svg width="${LW}" height="${103.9 * LK}" viewBox="0 0 512 103.9" style="position:absolute;left:0;top:0"><mask id="ink" maskUnits="userSpaceOnUse" x="-20" y="-20" width="180" height="150"><g class="k" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"></g></mask><g class="m"><g mask="url(#ink)"></g></g><g class="w"></g></svg>`, top);
  const gM = logo.querySelector('.m'); const gI = gM.firstChild; const gW = logo.querySelector('.w'); const letters = [];
  doc.querySelectorAll('path, polygon, rect').forEach((p) => { const q = document.importNode(p, true); const mark = q.getAttribute('class') === 'cls-1'; q.removeAttribute('class'); q.setAttribute('fill', mark ? GREEN : INK); (mark ? gI : gW).appendChild(q); if (!mark) letters.push(q); });
  const mb = gI.getBBox(); letters.forEach((q) => { q._x = q.getBBox().x; }); letters.sort((p, q) => p._x - q._x);
  const map = ([x, y]) => [mb.x + (x / 512) * mb.width, mb.y + (y / 484.86) * mb.height];
  const line = [[255, 217], [318, 122], [329, 48], [272, 19], [193, 41], [180, 85], [185, 127], [179, 193], [126, 189], [78, 177], [30, 212], [19, 264], [61, 331], [96, 334], [170, 295], [236, 238], [282, 236], [327, 285], [392, 330], [469, 317], [492, 239], [459, 184], [408, 181], [355, 202], [282, 272], [236, 350], [231, 408], [257, 478]].map(map);
  let dstr = `M${line[0]}`; for (let i = 0; i < line.length - 1; i++) { const p = [line[Math.max(0, i - 1)], line[i], line[i + 1], line[Math.min(line.length - 1, i + 2)]]; dstr += `C${p[1].map((v, k) => v + (p[2][k] - p[0][k]) / 6)} ${p[2].map((v, k) => v - (p[3][k] - p[1][k]) / 6)} ${p[2]}`; }
  const trail = document.createElementNS('http://www.w3.org/2000/svg', 'path'); trail.setAttribute('d', dstr); trail.setAttribute('stroke-width', ((62 / 512) * mb.width).toFixed(2)); logo.querySelector('.k').appendChild(trail);
  const tL = trail.getTotalLength(); trail.style.strokeDasharray = `${tL} ${tL + 60}`;
  const tags = TX.tagline.map((w, i) => { const e = el('div', 'end', top, w); Object.assign(e.style, { font: '700 100px/1.36 var(--ui)', direction: 'rtl' }); return { e, w: e.offsetWidth, y: 935 + i * 132 }; });
  const pen = cvs(ctx.stage, 0);

  // ---- the splash: dots in space around the press --------------------------------------------------------------------------------------------
  const SPLASH = Array.from({ length: 120 }, (_, i) => { const a = hash(i * 3.7) * 6.2832; const u = 0.05 + 0.95 * hash(i * 9.1 + 1); const e = Math.acos(1 - (0.25 + 0.75 * u) * 0.98); const v = 1700 + 3300 * hash(i * 5.3 + 2); return { x: Math.sin(e) * Math.cos(a) * v, y: Math.sin(e) * Math.sin(a) * v * 0.7, z: Math.cos(e) * v * 0.42 + 160, r: 4 + 13 * hash(i * 2.9 + 3) ** 2, g: hash(i * 7.7) < 0.72 }; });
  function splash(g, cam, tau, fade, z0) {
    if (tau <= 0 || fade <= 0) return;
    const f = (1 - Math.exp(-7 * tau)) / 7;
    for (const [k, w, a] of [[1, 12, 0.95], [0.66, 6, 0.55]]) { g.strokeStyle = css(GREEN, a * fade * clamp(1.5 - tau * 3)); g.beginPath(); trace(g, cam, disc(0, 0, 60 + 3600 * f * k, 60), z0 + 1); g.lineWidth = w * cam.p(0, 0, z0)[2]; g.stroke(); }
    const list = SPLASH.map((q) => ({ q, s: cam.p(q.x * f, q.y * f, z0 + q.z * f - 1100 * tau * tau) })).sort((a, e) => e.s[3] - a.s[3]);
    for (const { q, s } of list) { if (s[3] < 0.1) continue; const m = cam.p(q.x * f, q.y * f, z0); if (q.r > 8 && Math.abs(q.x * f) < 420 && Math.abs(q.y * f) < 105) { g.fillStyle = `rgba(10,12,13,${0.09 * fade})`; g.beginPath(); g.ellipse(m[0], m[1], q.r * m[2], q.r * m[2] * cam.c, 0, 0, 6.2832); g.fill(); } }
    for (const { q, s } of list) { if (s[3] < 0.1) continue; g.fillStyle = css(q.g ? GREEN : '#ffffff', fade); g.beginPath(); g.arc(s[0], s[1], q.r * s[2], 0, 6.2832); g.fill(); }
  }
  /** The dot as a small ball: flat green with a hint of volume, stretched along its way. */
  function ball(g, x, y, r, vx, vy, t, a = 1, tick = 0) {
    if (a <= 0 || r < 0.5) return; const v = Math.hypot(vx, vy); const st = Math.min(0.4, v / 7600);
    g.save(); g.globalAlpha = a; g.translate(x, y); if (st > 0.01) { const q = Math.atan2(vy, vx); g.rotate(q); g.scale(1 + st, 1 - st * 0.5); g.rotate(-q); }
    let w = 0; for (const k of land) { const d = t - k; if (d > -0.001 && d < 0.5) w += wobble(d + 0.012, 5.2, 0.34) * 0.3; } g.translate(0, r * w); g.scale(1 + w, 1 - w);
    const c = g.createRadialGradient(-r * 0.35, -r * 0.42, r * 0.05, 0, 0, r); c.addColorStop(0, '#5cf07c'); c.addColorStop(0.45, GREEN); c.addColorStop(0.86, GREEN); c.addColorStop(1, '#00b52b');
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.fill();
    if (tick > 0) { g.strokeStyle = INK; g.lineWidth = r * 0.24; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([r * 1.7 * tick, 99]); g.beginPath(); g.moveTo(-r * 0.4, r * 0.03); g.lineTo(-r * 0.1, r * 0.32); g.lineTo(r * 0.42, -r * 0.28); g.stroke(); }
    g.restore();
  }

  function putLabel([A, A2, D, D2], cam, zt, t) {
    const lift = 52 * (P(t, CUE.press, CUE.press + 0.09, ease.outCubic) - spring(t - CUE.open - 0.02, 4, 0.7)) + (t > CUE.reset ? 60 * wobble(t - CUE.press2, 3.4, 0.3) : 0);
    const flip = spring(t - CUE.clap[2], 3, 0.66) - spring(t - CUE.reset - 0.03, 3, 0.7) + spring(t - CUE.back2 + 0.12, 3.6, 0.66);
    const tip = 9 * clamp(lift / 52); const ang = Math.PI * flip + (tip * Math.PI) / 180; const c = Math.cos(ang); const n = Math.sin(ang); const up = lift + 74 * Math.abs(Math.sin(Math.PI * clamp(flip)));
    for (const [on, o, sh, s, x] of [[c > 0, A, A2, 1, 0], [c <= 0, D, D2, -1, -58]]) {
      showIf(o.e, on); showIf(sh.e, on && up > 3); if (!on) continue;
      o.e.style.transform = cam.css([x - o.w / 2, -115 * c * s, zt + 1 + up - 115 * n * s], [1, 0, 0], [0, c * s, n * s]);
      if (up > 3) { sh.e.style.transform = cam.css([x - o.w / 2 + up * 0.18, -115 * c * s + up * 0.22, zt + 1], [1, 0, 0], [0, c * s, 0]); sh.e.style.opacity = (0.34 * clamp(up / 40)).toFixed(3); }
    }
  }

  const clock = (t) => { // what the counter shows, in seconds
    if (t >= CUE.reset + 0.1) return clamp(t - CUE.press2, 0, REAL);
    const K = [[CUE.open, 0], [CUE.land1, 0.03], [CUE.drop2, 0.08], [CUE.land2, 0.1], [CUE.drop3, 0.19], [CUE.land3, 0.22], [CUE.drop4, 0.41], [CUE.land4, 0.44], [CUE.rise, 0.62], [CUE.done, REAL]];
    let i = 0; if (t <= K[0][0]) return 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; return lerp(K[i][1], K[i + 1][1], P(t, K[i][0], K[i + 1][0]));
  };

  // the dot after the button folds: it draws the mark, leaves by the stem, writes two lines and stays as the full stop
  const bigS = 3.5; const mcx = mb.x + mb.width / 2; const mcy = mb.y + mb.height / 2;
  const markT = (t) => { const mv = P(t, CUE.word - 0.06, CUE.word + 0.42, ease.swift); return { s: lerp(bigS, 1, mv), x: lerp(256, mcx, mv), y: mcy + lerp(95, 0, mv) / LK }; };
  const toScreen = (q, m) => [CX - LW / 2 + (m.x + (q[0] - mcx) * m.s) * LK, LOGO_Y - (103.9 * LK) / 2 + (m.y + (q[1] - mcy) * m.s) * LK];
  const drawP = (t) => P(t, CUE.draw, CUE.word - 0.04, ease.inOutSine);
  const bez = (p, A, B, C, D) => { const q = 1 - p; return [0, 1].map((k) => q * q * q * A[k] + 3 * q * q * p * B[k] + 3 * q * p * p * C[k] + p * p * p * D[k]); };
  const mid = (i) => tags[i].y + 74; const right = (i) => CX + tags[i].w / 2 + 34; const STOP = [CX - tags[1].w / 2 - 30, tags[1].y + 92]; const endL1 = [CX - tags[0].w / 2 - 34, mid(0)];
  const L1END = CUE.tag + b(0.72);
  function penAt(t, from) {
    const p0 = toScreen(line[0], markT(CUE.draw)); const pe = toScreen(line[line.length - 1], markT(CUE.word - 0.04));
    if (t < CUE.draw) { const p = P(t, CUE.fold + 0.12, CUE.draw, ease.inOutCubic); const q = bez(p, from, [from[0] + 120, from[1] - 240], [p0[0] - 160, p0[1] + 200], p0); return [...q, lerp(BALL * 1.08, 33, p)]; }
    if (t < CUE.word - 0.04) { const q = trail.getPointAtLength(tL * drawP(t)); return [...toScreen([q.x, q.y], markT(t)), 33]; }
    if (t < CUE.tag) { const p = P(t, CUE.word - 0.04, CUE.tag, ease.inOutSine); return [...bez(p, pe, [pe[0] - 60, pe[1] + 330], [1080, 1250], [right(0), mid(0)]), lerp(33, 22, p)]; }
    if (t < L1END) { const p = P(t, CUE.tag, L1END, ease.inOutSine); return [lerp(right(0), endL1[0], p), mid(0), 22]; }
    if (t < CUE.tag2) { const p = P(t, L1END, CUE.tag2, ease.inOutSine); return [...bez(p, endL1, [endL1[0] - 170, mid(1) + 150], [right(1) + 190, mid(1) + 230], [right(1), mid(1)]), 22]; }
    const p = P(t, CUE.tag2, CUE.final, ease.inOutSine); return [lerp(right(1), STOP[0], p), lerp(mid(1), STOP[1], P(p, 0.7, 1, ease.inQuad)), lerp(22, 16, P(p, 0.7, 1))];
  }

  return (t) => {
    const zb = buttonZ(t); const Z = [{ z: zb }, 1, 2, 3, 4].map((k, i) => (i ? sheet(t, k) : k)); const cam = lens(t, Z);
    const btn = { ...BTN }; const fo = P(t, CUE.fold, CUE.fold + 0.24, ease.inCubic); const last = t < CUE.fold + 0.26;
    const D = dotAt(t, Z); const dp = cam.p(D.x, D.y, D.z); const home = cam.p(0, 0, zb);

    // how much of the dark world is uncovered: opens from the press, gives way to the light from the landing dot, blinks once at real speed
    const inR = 2500 * P(t, CUE.press - 0.01, CUE.press + 0.36, ease.inOutCubic) + 330 * P(t, CUE.press - 0.01, CUE.press + 0.1, ease.outCubic);
    const outR = 2500 * P(t, CUE.done - 0.01, CUE.done + 0.4, ease.inOutCubic) + 260 * P(t, CUE.done - 0.01, CUE.done + 0.08, ease.outCubic);
    const blinkR = 602 * P(t, CUE.press2, CUE.press2 + 0.2, ease.outCubic) * (1 - P(t, CUE.back2 - 0.2, CUE.back2, ease.inCubic)); const bc = [CX, 975];
    const nOn = (t >= CUE.press && t < CUE.done + 0.42) || blinkR > 1; const dOn = t < CUE.press + 0.4 || t >= CUE.done;
    const badge = cam.p(...BADGE, zb);

    if (showIf(day, dOn)) {
      ground2(t, 0);
      const roof = cam.p(0, -BTN.h / 2, zb)[1]; heads[0](t, roof); heads[1](t, roof);
      const g = btnD.g; g.clearRect(0, 0, W, H);
      if (last) {
        pool(g, cam, 0, 70, zb - 190, 560, '#0b0d0e', 0.2 * (1 - fo));
        if (fo > 0) { btn.w = lerp(BTN.w, 100, fo); btn.h = lerp(BTN.h, 100, fo); btn.r = lerp(BTN.r, 50, fo); btn.x = BADGE[0] * fo; }
        const th = BTN.th * (1 - fo); const pal = fo > 0 ? { top: mix('#121416', GREEN, P(fo, 0.4, 1)), hi: mix('#2a2f33', GREEN, P(fo, 0.4, 1)), wall: PAL.day.wall } : PAL.day;
        g.save(); if (fo > 0) { const o = cam.p(0, 0, zb); const n = cam.p(btn.x, 0, zb); g.translate(n[0] - o[0], n[1] - o[1]); } g.globalAlpha = 1 - P(t, CUE.fold + 0.18, CUE.fold + 0.26);
        drawBody(g, cam, btn, zb, th, pal, [], t, [0.02, CUE.done, CUE.back2]);
        if (D.o && D.z > zb && !fo) pool(g, cam, D.x, D.y, zb + 0.5, 60 + D.z * 0.3, GREEN, 0.5 * Math.exp(-(D.z - zb) / 240));
        g.restore();
      }
      labD.forEach((l) => showIf(l.e, last)); if (last) { putLabel(labD, cam, zb, t); labD.forEach((l) => { l.e.style.opacity = fo ? (1 - P(fo, 0, 0.4)).toFixed(3) : l.e.style.filter ? l.e.style.opacity : 1; }); }
    }

    if (showIf(night, nOn)) {
      night.style.clipPath = t >= CUE.press2 ? `circle(${px(blinkR)} at ${bc[0]}px ${bc[1]}px)` : t < CUE.press + 0.4 ? `circle(${px(inR)} at ${px(home[0])} ${px(home[1])})` : t >= CUE.done ? `path(evenodd, "M0 0H${W}V${H}H0Z M${badge[0] - outR} ${badge[1]}a${outR} ${outR} 0 1 0 ${2 * outR} 0a${outR} ${outR} 0 1 0 ${-2 * outR} 0Z")` : 'none';
      const cz = (home[1] - 960) * 0.62; // the fall, as the ground sees it
      ground(t, -cz, [980, P(t, CUE.press, CUE.open)]);
      const roofs = [cam.p(0, 0, zb)[1]];
      for (const k of [4, 3, 2, 1]) {
        const S = Z[k]; const { c, g } = sheets[k]; const cor = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => cam.p((x * S.w) / 2, (y * S.h) / 2, S.z));
        roofs[k] = Math.min(...cor.map((q) => q[1]));
        const seen = S.o > 0.004 && cor.every((q) => q[3] > 0.12) && Math.max(...cor.map((q) => q[1])) > -60 && roofs[k] < H + 200;
        if (k === 3) code.forEach((e) => e.forEach((x) => showIf(x, seen && S.o > 0.5)));
        if (!showIf(c, seen)) continue;
        g.clearRect(0, 0, W, H); const q = clamp(S.o);
        const holes = [];
        // the way through: opens for the dot, going down and coming back
        const cut = (t0, x, y, len = 0.3) => { const r = BALL * 1.16 * P(t, t0 - 0.09, t0, ease.outCubic) * (1 - P(t, t0 + len, t0 + len + 0.18, ease.inOutSine)); if (r > 1) holes.push(disc(x, y, r)); };
        if (k === 1) { if (t < CUE.drop2 + 1) cut(CUE.drop2 + 0.05, ...KEY, 0.6); cut(CUE.pass[2], 0, 0, 0.12); }
        if (k === 2) { if (t < CUE.drop3 + 1) cut(CUE.drop3 + 0.05, ...CORE, 0.5); const s = 1 - P(CUE.pass[1], CUE.rise, CUE.pass[1], ease.inOutSine); cut(CUE.pass[1], HOME[0] * s, HOME[1] * s, 0.12); }
        if (k === 3) { cut(CUE.drop4, ...OUT, 0.24); const s = 1 - P(CUE.pass[0], CUE.rise, CUE.pass[1], ease.inOutSine); cut(CUE.pass[0], HOME[0] * s, HOME[1] * s, 0.12); }
        drawBody(g, cam, S, S.z, S.th, PAL.night, holes, t, [CUE.open + 0.04 * k, LANDS[k], ...(k < 4 ? [CUE.pass[3 - k]] : []), CUE.press2 + 0.04 * k]);
        g.save(); g.beginPath(); trace(g, cam, rrect(S.w, S.h, S.r), S.z); holes.forEach((h) => trace(g, cam, h, S.z)); g.clip('evenodd');
        // the sheet above darkens it, the dot lights it
        const above = k === 1 ? zb - BTN.th : Z[k - 1].z - Z[k - 1].th; const dist = above - S.z; pool(g, cam, 24, 30, S.z, k === 1 ? 430 : 560, '#0b0d0e', 0.42 * Math.exp(-dist / 330));
        if (D.o && D.z > S.z && t < CUE.done) pool(g, cam, D.x, D.y, S.z + 0.5, 120 + (D.z - S.z) * 0.5, GREEN, 0.62 * Math.exp(-(D.z - S.z) / 330));
        g.restore();
        if (q > 0.35) { g.save(); g.globalAlpha = P(q, 0.35, 0.85); if (q < 0.97) { g.beginPath(); trace(g, cam, rrect(S.w * 1.02, S.h * 1.02, S.r), S.z + 20); } CONTENT[k](g, cam, S, t); g.restore(); }
        if (k === 3) code.forEach(([a, e], i) => { const m = cam.css([K0 + 28, (i - 2.5) * PITCH - 42, S.z + Math.max(6, keyZ(t, i)) + 0.6]); a.style.transform = m; e.style.transform = m; const on = P(t, CUE.keys[i], CUE.keys[i] + 0.04); a.style.opacity = (P(q, 0.5, 0.9) * (1 - on)).toFixed(3); e.style.opacity = (P(q, 0.5, 0.9) * on).toFixed(3); });
        // the way back up: a thin line of light from sheet to sheet, behind the dot
        const trip = t > CUE.press2 + 0.03 && t < CUE.back2; if ((t > CUE.rise && t < CUE.done) || trip) { const lo = trip ? Math.max(S.z, D.z) : S.z; const hi = trip ? above : Math.min(above, D.z); if (hi > lo) { const a0 = cam.p(D.x, D.y, lo); const a1 = cam.p(D.x, D.y, hi); g.strokeStyle = css(GREEN, trip ? 1 : 1 - P(t, CUE.pass[3] + 0.02, CUE.pass[3] + 0.2)); g.lineCap = 'butt'; g.lineWidth = 13 * a0[2]; g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.stroke(); } }
        // depth: sheets further down sit in the dark
        const wide = 1 - P(t, CUE.drop1, CUE.drop1 + 0.45) + P(t, CUE.rise - 0.3, CUE.rise + 0.15); const wait = k > 1 ? 0.35 * (1 - wide) * (1 - P(t, LANDS[k] - 0.42, LANDS[k] - 0.05)) : 0;
        const deep = t > CUE.reset ? 0.05 * (k - 1) : wide * 0.1 * (k - 1) * (1 - P(t, CUE.pass[2], CUE.done)) + wait;
        if (deep > 0.01) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = css('#121416', deep); g.fillRect(0, 0, W, H); g.restore(); }
      }
      const g = btnN.g; g.clearRect(0, 0, W, H); const bc4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => cam.p((x * BTN.w) / 2, (y * BTN.h) / 2, zb));
      const bOn = bc4.every((q) => q[3] > 0.12) && Math.max(...bc4.map((q) => q[1])) > -200; roofs[0] = Math.min(...bc4.map((q) => q[1]));
      labN.forEach((l) => showIf(l.e, bOn));
      if (showIf(btnN.c, bOn)) {
        const hole = BALL * 1.1 * P(t, CUE.pass[3] - 0.09, CUE.pass[3], ease.outCubic) * (1 - P(t, CUE.pass[3] + 0.09, CUE.pass[3] + 0.24)); drawBody(g, cam, BTN, zb, BTN.th, PAL.night, hole > 1 ? [disc(0, 0, hole)] : [], t, [CUE.press, CUE.open, CUE.pass[3]]);
        if (D.o && D.z > zb) pool(g, cam, D.x, D.y, zb + 0.5, 70 + (D.z - zb) * 0.3, GREEN, 0.5 * Math.exp(-(D.z - zb) / 240));
        putLabel(labN, cam, zb, t); labN.forEach((l) => { if (!l.e.style.filter) l.e.style.opacity = (1 - clamp(hole / 30)).toFixed(3); });
      }
      for (let i = 2; i < heads.length; i++) heads[i](t, roofs[HK[i]]);
    }

    // ---- the dot -------------------------------------------------------------------------------------------------------------------------------
    const D0 = dotAt(t - 1 / 240, Z); const p0 = lens(t - 1 / 240, Z).p(D0.x, D0.y, D0.z); const jump = Math.hypot(dp[0] - p0[0], dp[1] - p0[1]) > 90;
    const vx = jump ? 0 : (dp[0] - p0[0]) * 240; const vy = jump ? 0 : (dp[1] - p0[1]) * 240; const og = over.g; og.clearRect(0, 0, W, H); ballN.g.clearRect(0, 0, W, H);
    const above = D.z >= zb; const R = D.r * dp[2] * (t >= CUE.done && t < CUE.reset || t >= CUE.back2 ? 1.08 : 1);
    const tick = P(t, CUE.done + 0.06, CUE.done + 0.26) * (1 - P(t, CUE.reset, CUE.reset + 0.12)) + P(t, CUE.back2 + 0.04, CUE.back2 + 0.22) * (1 - P(t, CUE.fold - 0.02, CUE.fold + 0.1)) + P(t, CUE.scan + 0.62, CUE.scan + 0.8) * (1 - P(t, CUE.drop3 - 0.12, CUE.drop3 - 0.02));
    if (D.o && t < CUE.fold + 0.12) {
      if (above) { // the splash and the light ring belong to both worlds
        ball(og, dp[0], dp[1], R, vx, vy, t, D.o, tick);
      } else { let k = 4; while (k > 0 && D.z > Z[k].z - (k === 1 && t > CUE.drop2 && t < CUE.land2 ? -LOCKH : 0)) k--; ballN.c.style.zIndex = 10 * (5 - (k + 1)) + 2 + (k === 4 ? -10 : 0); ball(ballN.g, dp[0], dp[1], R, vx, vy, t, D.o, tick); }
    }
    splash(og, cam, frozen(t), t < CUE.open ? P(t, CUE.press, CUE.press + 0.02) : 1 - P(t, CUE.open + 0.05, CUE.open + 0.5), zb + 2);
    if (t > CUE.done && t < CUE.done + 0.7) splash(og, cam, t - CUE.done, 1 - P(t, CUE.done + 0.1, CUE.done + 0.6), zb + 2);
    if (t > CUE.press2 && t < CUE.press2 + 0.6) splash(og, cam, t - CUE.press2, 1 - P(t, CUE.press2 + 0.08, CUE.press2 + 0.45), zb + 2);
    for (const [r, c, a] of [[inR, home, 1 - P(t, CUE.press + 0.2, CUE.press + 0.36)], [outR, badge, t >= CUE.done ? 1 - P(t, CUE.done + 0.22, CUE.done + 0.4) : 0], [blinkR, bc, 1]]) if (r > 2 && a > 0) { og.strokeStyle = css(GREEN, a); og.lineWidth = 9; og.beginPath(); og.arc(c[0], c[1], r, 0, 6.2832); og.stroke(); }

    // ---- the counter ------------------------------------------------------------------------------------------------------------------------------
    for (const { root, cell, sec, secW } of counters) {
      if (!showIf(root, t >= CUE.stop - b(0.5) && t < CUE.fold + 0.24)) continue;
      const s2 = String(Math.round(clock(t) * 100)).padStart(3, '0'); [s2[0], null, s2[1], s2[2]].forEach((d, i) => { if (d !== null && cell[i].dataset.v !== d) { cell[i].dataset.v = d; cell[i].textContent = AR[d]; } });
      const k = P(t, CUE.big - 0.1, CUE.big + 0.36, ease.swift); const i0 = spring(t - CUE.stop + b(0.5), 3, 0.6); const out = P(t, CUE.fold - 0.02, CUE.fold + 0.2, ease.inCubic);
      const s = Math.exp(lerp(Math.log(0.235), Math.log(0.97), k)) * (0.4 + 0.6 * i0) * (1 + 0.05 * wobble(t - CUE.back2, 4, 0.3)) * (1 + 0.03 * P(t, CUE.big + 0.3, CUE.fold)); root.style.transform = `translate(${px(lerp(620, CX, k))},${px(lerp(300, 545, k) + 260 * out)}) scale(${(s * (1 - 0.5 * out)).toFixed(4)})`; root.style.opacity = (clamp(i0 * 3) * (1 - out)).toFixed(3);
      const ws = lerp(1.42, 1.08, k); set(sec, { x: lerp(cwX[0] - 70 - (secW * (1 + ws)) / 2, -secW / 2, k), y: lerp(-104, 170, k), s: ws, o: clamp(Math.abs(1 - 2 * k) * 1.6 - 0.4), blur: 12 * (1 - Math.abs(1 - 2 * k)) });
    }

    // ---- the mark, the name, the line ------------------------------------------------------------------------------------------------------------
    pen.g.clearRect(0, 0, W, H);
    if (showIf(top, t >= CUE.draw - 0.02)) {
      const m = markT(t); trail.style.strokeDashoffset = tL * (1 - drawP(t)); trail.style.opacity = t > CUE.draw ? 1 : 0;
      logo.style.transform = `translate(${px(CX - LW / 2)},${px(LOGO_Y - (103.9 * LK) / 2)})`;
      gM.setAttribute('transform', `translate(${m.x.toFixed(3)} ${m.y.toFixed(3)}) scale(${(m.s * (1 + 0.05 * wobble(t - CUE.word + 0.04, 3, 0.4))).toFixed(4)}) translate(${-mcx} ${-mcy})`);
      if (t > CUE.word) gI.removeAttribute('mask'); else gI.setAttribute('mask', 'url(#ink)');
      letters.forEach((q, i) => { const k = spring(t - CUE.word - 0.12 - i * 0.026, 2.9, 0.82); q.setAttribute('transform', `translate(${(-60 * (1 - k)).toFixed(3)} 0)`); q.setAttribute('opacity', clamp(k * 1.6).toFixed(3)); });
      tags.forEach(({ e, w, y }, i) => { const q = penAt(t, [0, 0]); const x0 = CX - w / 2; const going = i ? t < CUE.final : t < L1END; const cut = t < [CUE.tag, CUE.tag2][i] ? 1 : going ? clamp((q[0] - x0) / w) : 0; showIf(e, cut < 0.999); e.style.clipPath = cut > 0 ? `inset(-20px -20px -20px ${(cut * 100).toFixed(2)}%)` : 'none'; set(e, { x: x0, y }); });
    }
    if (t >= CUE.fold + 0.12) {
      const q = penAt(t, [dp[0], dp[1]]); const q0 = penAt(t - 1 / 240, [dp[0], dp[1]]); const w = t >= CUE.final ? 0.36 * wobble(t - CUE.final + 0.012, 5.2, 0.3) : 0;
      if (t >= CUE.final) { pen.g.fillStyle = GREEN; pen.g.beginPath(); pen.g.ellipse(STOP[0], STOP[1] + 16 * w, 16 * (1 + w), 16 * (1 - w), 0, 0, 6.2832); pen.g.fill(); } else ball(pen.g, q[0], q[1], q[2], (q[0] - q0[0]) * 240, (q[1] - q0[1]) * 240, t, 1, 0);
    }
  };
}
