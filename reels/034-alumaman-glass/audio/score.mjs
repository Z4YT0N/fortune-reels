// Score for the glass film, on the same cues as the picture (js/timeline.mjs). 100 BPM, B minor to D major.
// Sound brief (owner, 2026-12-24: «الساوند افكتس الخفيفه»): a calm bed under Fahad, and a light sound for each thing that moves:
// slats that tick shut and open, a film sliding down the glass, a low warm wave when the heat camera looks, an aluminium bar that
// locks, glass that touches glass, a window that clicks shut. Nothing booms.
//   node audio/score.mjs [out/music.wav] [--report] [--balance]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE as C, S, SAID, b, said } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const LIB = '../../assets/sfx-library/'; const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8')); const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on t (seconds). */
const hit = (t, name, vel = 1, pan = 0, o = {}) => { const s = ALL.find((x) => x.id === `sfx-kit/${name}`); if (!s) throw new Error(`no sound ${name}`); const t0 = t - s.sync / (o.rate || 1); A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.1, ...o }); };
A.init({ duration: DURATION, bpm: BPM, seed: 34 });
A.bus('drums', { gain: -9, eq: [{ type: 'high', f: 6000, g: 4 }] }); A.bus('bass', { gain: -14, duck: 0.35, drive: 1.5 }); A.bus('music', { gain: -5, eq: [{ type: 'high', f: 5000, g: 4 }], duck: 0.2, verb: 0.32 });
A.bus('lead', { gain: -3, eq: [{ type: 'high', f: 6000, g: 5 }], verb: 0.34, delay: 0.14 }); A.bus('fx', { gain: -8, verb: 0.25 }); A.bus('sfx', { gain: 5, hp: 60, eq: [{ type: 'high', f: 6000, g: 4 }] }); A.bus('vo', { gain: 6, hp: 80, eq: [{ type: 'high', f: 7000, g: 1.5 }], verb: 0.02 });

// ---- the voice: the take cut in its own silences; the bed steps back under every sentence -------------------------------------------------
const LEVEL = { hook: -0.6, light: -0.3, heat: 1.3, dark: 0.3, paler: 2.2, so: 0.7, line: 1.8, ask: 1.2, made: 1.3, who: -0.7, write: 1.9 }; // dB, so that every sentence is equally loud
const spoken = Object.entries(SAID).map(([k, [p, q, t]]) => [k, t, p, q]);
for (const [k, t, p, q] of spoken) A.sample(t, 'audio/vo/a.wav', { align: 'start', from: p, dur: q - p, fadeIn: 0.02, fade: 0.05, vel: A.dbToGain(LEVEL[k]), bus: 'vo' });
const ramp = (x) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
const back = (t) => spoken.reduce((m, [, t0, p, q]) => Math.max(m, Math.min(ramp((t - t0 + 0.05) / 0.16), 1 - ramp((t - t0 - (q - p) + 0.12) / 0.4))), 0);
const under = (n, k) => { const g = A.bus(n).opts.gain; const pts = []; for (let t = 0; t <= DURATION; t += 0.03) { const v = g - k * back(t); if (pts.length > 1 && Math.abs(v - pts.at(-1)[1]) < 1e-6 && Math.abs(v - pts.at(-2)[1]) < 1e-6) pts.at(-1)[0] = t; else pts.push([t, v]); } A.automate(n, 'gain', pts); };
for (const [n, k] of [['music', 8.5], ['lead', 10.5], ['bass', 7.5], ['drums', 8.5], ['sfx', 7], ['fx', 7]]) under(n, k);

// ---- harmony, pads, bass -----------------------------------------------------------------------------------------------------------------------
const H = A.harmony([[0, 'Bm9'], [5, 'Gmaj9'], [8.5, 'Em9'], [11.8, 'Bm9'], [15.5, 'Gmaj9'], [19.5, 'Dadd9'], [23, 'A6'], [25.5, 'Em9'], [28.5, 'Gmaj7'], [31.5, 'Dadd9'], [33.8, 'Gmaj9'], [36.5, 'Em9'], [39, 'A7sus4'], [41, 'Dadd9'], [44, 'Bm9'], [47, 'Gmaj9'], [50, 'A6'], [52.5, 'Em9'], [55, 'A7sus4'], [57.5, 'Dmaj9']], { oct: 4 });
const marks = [0, 5, 8.5, 11.8, 15.5, 19.5, 23, 25.5, 28.5, 31.5, 33.8, 36.5, 39, 41, 44, 47, 50, 52.5, 55, 57.5, 62];
const V = [0.7, 0.8, 0.9, 0.7, 0.8, 0.8, 0.8, 0.9, 1, 1, 1, 0.75, 0.85, 1.05, 1.05, 1.1, 1.1, 0.85, 0.95, 1.25];
marks.slice(0, -1).forEach((p, i) => { const q = marks[i + 1]; const n = A.voiceLead([H.at(p + 0.01)], 62)[0]; A.pad(b(p), b(q - p) + 0.15, n, { type: i === 2 || i === 7 ? 'dark' : 'warm', attack: i ? 0.12 : 0.02, release: 0.6, vel: V[i] }); A.pad(b(p), b(q - p) + 0.15, n.map((x) => x + 12), { type: 'glass', attack: 0.2, release: 0.6, vel: 0.35 * V[i] }); });
const low = (p, len, v = 0.7) => { const r = H.at(p + 0.01).root; A.sub(b(p), b(len), r - 12 < 28 ? r : r - 12, { vel: v, drive: 1.6, attack: 0.012, release: 0.14 }); };
for (const p of [0, 5, 8.5, 25.5, 28.5, 36.5, 39, 52.5, 55]) low(p, 1.6, 0.6); low(57.5, 3.6, 0.8);

// ---- a soft wooden pluck, thinking in quavers; it opens up when the window opens -------------------------------------------------------------------
const pl = (p, k, v, pan = 0, up = 12) => { const c = H.at(p + 0.01); const n = c[k % c.length] + 12 * Math.floor(k / c.length) + up; A.pluck(b(p), n, { type: 'ks', dur: 0.9, bright: 0.42, vel: v, pan, bus: 'lead', verb: 0.32 }); A.bell(b(p), n, { ratio: 2, index: 0.35, dur: 0.5, vel: 0.09 * v, pan: -pan, bus: 'lead', verb: 0.5 }); };
const run = (p, q, seq, v, step = 0.5) => { for (let x = p, i = 0; x < q - 0.05; x += step, i++) { const k = seq[i % seq.length]; if (k >= 0) pl(x, k, v * (i % 4 === 0 ? 1 : 0.72), i % 2 ? 0.26 : -0.22); } };
run(0, 3.6, [0, -1, 2, -1, 3, -1, 1, -1], 0.55); run(5, 8.5, [0, 2, -1, 3, -1, 1, 2, -1], 0.55); run(12, 25, [0, 2, 3, -1, 1, 3, -1, 2], 0.6); run(31.5, 36, [0, 2, 4, 3, 2, 4, 1, 3], 0.62); run(36.5, 41, [0, -1, 2, -1, 3, -1, 1, -1], 0.5);
run(41, 52.5, [0, 2, 4, 1, 3, 5, 2, 4], 0.66); run(52.5, 57.5, [0, 2, -1, 3, -1, 4, -1, 2], 0.55); [[57.5, 0], [57.75, 2], [58, 3], [58.5, 4], [59, 5]].forEach(([p, k]) => pl(p, k, 0.8));

// ---- a quiet groove: a soft kick, a finger snap, a shaker --------------------------------------------------------------------------------------------
const grid = (p, q, s = 0.25) => ({ from: b(p), to: b(q), step: b(s) });
const groove = (p, q, v = 1) => { for (const h of A.steps('X.....x.x.......', grid(p, q))) A.kick(h.t, { type: 'tight', vel: 0.62 * v * h.vel }); for (const h of A.steps('....X.......X...', grid(p, q))) { A.snap(h.t, { vel: 0.6 * v * h.vel, pan: 0.15 }); A.rim(h.t, { vel: 0.18 * v, pan: 0.15 }); } for (const h of A.steps('x.x.x.xxx.x.x.x.', { ...grid(p, q), swing: 0.1 })) A.shaker(h.t, { vel: 0.3 * v * h.vel, pan: -0.3 }); for (const h of A.steps('X.....x.X...x...', grid(p, q))) low(h.t / b(1), h.vel > 0.9 ? 0.9 : 0.4, 0.62 * v * h.vel); };
groove(12, 25, 0.9); groove(31.5, 36, 1); groove(41, 52.4, 1.1);
for (const p of [5, 8.5, 25.5, 28.5]) A.kick(b(p), { type: 'deep', vel: 0.4 });

// ---- the slats: the picture turns its page. Six light aluminium ticks closing, a longer breath opening --------------------------------------------------
const TURNS = [[C.light - 0.06], [C.heat - 0.22], [C.bar - 0.06, 0.25], [C.dark27 - 0.14, 0.3], [C.paler, -0.3], [C.paler22 - 0.14, -0.3], [C.so - 0.12], [C.line - 0.12], [C.ask - 0.12], [C.apart - 0.18], [C.glass - 0.12], [C.write - 0.32]];
for (const [t, x = 0] of TURNS) { for (let i = 0; i < 4; i++) hit(t - 0.15 + i * 0.045, 'click-latch-soft', 0.42 + i * 0.1, x + (i % 2 ? 0.12 : -0.12), { rate: 1.7 + i * 0.07 }); hit(t, 'click-toggle-soft', 1.0, x, { rate: 1.1 }); hit(t + 0.12, 'swipe-medium-soft', 1.1, x); hit(t + 0.05, 'mechanical-slider-light', 0.35, x, { rate: 1.6 }); }
// the dark film runs down the glass
for (const t of [C.tint, C.lightDark]) { hit(t + 0.02, 'foley-glass-slide', 1.5, 0.1, { rate: 0.85 }); hit(t + 0.1, 'swipe-slow-soft', 1.0, -0.1); }
// the heat camera: a low warm wave out, a cool one back
const HEAT = [[C.cooler - 0.04, C.light - 0.34, 0], [C.heat, C.bar - 0.36, 0], [C.dark27 - 0.1, C.so - 0.42, 0.25], [C.paler22 - 0.1, null, -0.25], [C.more, C.line - 0.42, 0], [C.line2 - 0.1, C.ask - 0.42, 0]];
for (const [on, off, x] of HEAT) { A.toneSweep(on, 0.8, { from: 'D3', to: 'A3', wave: 'sine', env: 'swell', vel: 0.34, verb: 0.35, pan: x }); hit(on + 0.14, 'whoosh-slow-soft', 1.0, x); hit(on, 'pop-large-bubble', 0.7, x, { rate: 0.8 }); if (off) { A.toneSweep(off, 0.5, { from: 'A4', to: 'E5', wave: 'sine', env: 'swell', vel: 0.10, verb: 0.4, pan: x }); hit(off + 0.1, 'whoosh-medium-soft', 0.6, x); } }
// the bar drops into its place, and later goes up again
hit(C.bar, 'click-latch-firm', 1.4, 0); hit(C.bar, 'mechanical-latch-heavy', 0.7, 0, { rate: 1.2 }); hit(C.bar + 0.11, 'click-latch-soft', 0.7, 0); hit(C.so - 0.2, 'swipe-fast-firm', 0.8, 0);
// numbers land
for (const [t, x] of [[C.dark27, 0.25], [C.paler30, -0.3], [C.paler22, -0.25], [C.number, 0], [C.line2, 0], [C.word, 0]]) { hit(t, 'click-tap-medium', 1.3, x); A.bell(t, H.at(t / b(1))[2] + 24, { ratio: 2, index: 0.5, dur: 0.9, vel: 0.13, pan: x, bus: 'fx', verb: 0.5 }); }
// the window leaves the wall, opens into its layers, clicks shut, goes home
hit(C.out - 0.03, 'click-latch-medium', 1.1); hit(C.out + 0.25, 'whoosh-slow-medium', 1.0, -0.1); ['click-latch-soft', 'foley-glass-touch', 'click-tap-medium', 'foley-glass-touch', 'click-latch-soft'].forEach((n, i) => hit(C.apart + i * 0.085, n, n.startsWith('foley') ? 1.1 : 0.9, -0.3 + i * 0.15, { rate: 1 + 0.05 * i })); hit(C.apart + 0.05, 'whoosh-medium-soft', 0.8);
hit(C.double + 0.3, 'foley-glass-touch', 1.4, 0.1, { rate: 0.9 }); hit(C.glass + 0.05, 'foley-glass-touch', 1.0, -0.15, { rate: 1.12 }); hit(C.snap + 0.07, 'click-latch-firm', 1.7); hit(C.snap + 0.07, 'foley-glass-touch', 1.0, 0, { rate: 0.8 }); hit(C.snap + 0.16, 'click-latch-soft', 0.8); hit(C.home + 0.3, 'whoosh-medium-soft', 0.9, 0.1); hit(C.home + 0.9, 'click-latch-medium', 1.4); hit(C.home + 0.9, 'impact-light-soft', 0.9);
// the card
hit(C.card - 0.1, 'whoosh-slow-soft', 1.1); hit(C.card + 0.15, 'shimmer-medium-soft', 0.7); hit(C.card + 0.3, 'pop-small-in', 0.9); A.keys(b(57.5), 2.2, ['D3', 'A3', 'D4', 'F#4'].map(A.note), { type: 'piano', vel: 0.75, verb: 0.45, bus: 'lead' });

const r = A.render(out, { lufs: -14, truePeak: -1.2, reverb: 'hall', delay: { beats: 0.75, feedback: 0.25 }, sections: S, fadeIn: 0.002, fadeOut: 0.6 }); if (process.argv.includes('--report')) console.log(JSON.stringify(r)?.slice(0, 600));
if (process.argv.includes('--balance')) { const R = 48000; const bed = ['drums', 'bass', 'music', 'lead', 'fx', 'sfx'].map((n) => A.bus(n)); const v = A.bus('vo');
  for (const [k, t, p, q] of spoken) { const i0 = Math.floor((t + 0.06) * R), n = Math.floor((q - p - 0.2) * R); const side = (f) => Float32Array.from({ length: Math.max(n, R) }, (_, i) => f(i0 + (i % n))); const lv = A.loudness(side((i) => v.L[i]), side((i) => v.R[i])).I, lb = A.loudness(side((i) => bed.reduce((a, x) => a + x.L[i], 0)), side((i) => bed.reduce((a, x) => a + x.R[i], 0))).I; console.log(`${k.padEnd(6)} voice ${lv.toFixed(1)}  rest ${lb.toFixed(1)}  over it by ${(lv - lb).toFixed(1)} dB   ${t.toFixed(2)}–${(t + q - p).toFixed(2)} s`); } }
