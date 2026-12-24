// Score for «نفس الزر», on the same CUEs as the picture (js/timeline.mjs). 120 BPM, E minor to G major.
// Sound brief: one tune of seven notes, played again in every world by the instrument of that year: a square wave, a sound
// card's FM, a gel of round plucks, a grand piano under glass, a dry flat pluck, glass and air. Every landing is the click of that
// year's button. When the button is about to come off the music steps back. Under it: paper that runs past, faster than a
// person can read. The paper stops, and the marker is the only one speaking. Then the ball falls on the page: G major.
//   node audio/score.mjs [out/music.wav] [--report]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, HITS, b } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const LIB = '../../assets/sfx-library/'; const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8')); const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on t (seconds). */
const hit = (t, name, vel = 1, pan = 0, o = {}) => {
  const s = ALL.find((x) => x.id === (name.includes('/') ? name : `sfx-kit/${name}`)); if (!s) throw new Error(`no sound ${name}`);
  const t0 = t - s.sync / (o.rate || 1); A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.06, ...o });
};
A.init({ duration: DURATION, bpm: BPM, seed: 32 });
A.bus('drums', { gain: -5, eq: [{ type: 'high', f: 6000, g: 4 }] }); A.bus('bass', { gain: -11, duck: 0.45, drive: 1.8 }); A.bus('music', { gain: 0, eq: [{ type: 'high', f: 5000, g: 4 }], duck: 0.3, verb: 0.28 });
A.bus('lead', { gain: 2, eq: [{ type: 'high', f: 5000, g: 4 }], verb: 0.22, delay: 0.1 }); A.bus('fx', { gain: -2, verb: 0.2 }); A.bus('kit', { gain: 19, hp: 300, eq: [{ type: 'high', f: 5000, g: 5 }], verb: 0.05 }); A.bus('sfx', { gain: 11, hp: 40, eq: [{ type: 'high', f: 6000, g: 4 }] });

const H = A.harmony([[0, 'Em7'], [3, 'Cmaj7'], [6, 'G6'], [9, 'D6'], [11, 'Em7'], [13, 'Cmaj9'], [17, 'Am9'], [21.2, 'Em9'], [25, 'Cmaj7'], [28, 'Am7'], [33.4, 'D7sus4'], [35, 'Gmaj7'], [37, 'Cmaj7'], [38.6, 'D6'], [40, 'Gadd9']], { oct: 4 });
const grid = (p, q, s = 0.25) => ({ from: b(p), to: b(q), step: b(s) });
const low = (p, len, v = 0.8, n = null) => { const r = n ?? H.at(p).root; const m = r - 12 < 26 ? r : r - 12; A.sub(b(p), b(len), m, { vel: v, drive: 2, attack: 0.006, release: 0.1 }); };

// ---- the tune: seven notes over the chord of the moment, one player for every year -------------------------------------------
const TUNE = [[0, 0], [0.5, 2], [0.75, 1], [1.25, 3], [1.5, 2], [2, 4], [2.5, 3], [3, 1], [3.5, 2]];
const PLAY = [
  (t, n, v, pan) => { A.chip(t, 0.13, n + 12, { vel: 0.34 * v, pan, duty: 0.5 }); A.chip(t, 0.1, n + 24, { vel: 0.1 * v, pan: -pan, duty: 0.25 }); },
  (t, n, v, pan) => { A.pluck(t, n + 12, { type: 'fm', vel: 0.95 * v, dur: 0.35, pan, bus: 'lead', verb: 0.1 }); A.chip(t, 0.06, n, { vel: 0.1 * v, pan: -pan, duty: 0.25 }); },
  (t, n, v, pan) => { A.pluck(t, n + 12, { type: 'synth', bright: 0.55, dur: 0.24, vel: 0.75 * v, pan, bus: 'lead', verb: 0.25 }); A.bell(t, n + 24, { ratio: 2, index: 0.6, dur: 0.6, vel: 0.12 * v, pan: -pan, bus: 'lead', verb: 0.4 }); },
  (t, n, v, pan) => { A.keys(t, 0.45, [n, n + 12], { type: 'piano', vel: 0.95 * v, pan, bus: 'lead', verb: 0.3 }); },
  (t, n, v, pan) => { A.pluck(t, n + 12, { type: 'synth', bright: 0.8, dur: 0.11, vel: 0.85 * v, pan, bus: 'lead', verb: 0.04 }); A.pluck(t, n + 24, { type: 'ks', dur: 0.15, bright: 0.6, vel: 0.4 * v, pan: -pan, bus: 'lead' }); },
  (t, n, v, pan) => { A.bell(t, n + 12, { ratio: 3.01, index: 0.9, dur: 1.3, vel: 0.34 * v, pan, bus: 'lead', verb: 0.5 }); A.pluck(t, n + 12, { type: 'fm', vel: 0.4 * v, dur: 0.6, pan: -pan, bus: 'lead', verb: 0.4 }); },
];
const tune = (p, q, i, v = 1, from = 0) => TUNE.forEach(([d, k], j) => { if (p + d >= q - 0.2) return; const c = H.at(p); const n = c[k % c.length] + (k >= c.length ? 12 : 0); PLAY[i](b(p + d) + (p + d === 0 ? 0.012 : 0), n, v * (j % 3 ? 0.82 : 1), j % 2 ? 0.28 : -0.22); });
[[0, 3, 0], [3, 6, 1], [6, 9, 2], [9, 11, 3], [11, 13, 4], [13, 17, 5]].forEach(([p, q, i]) => tune(p, q, i));

// ---- the kit: buttons. A kick that hops 3+3+2 like the ball, and where a hat would be, switches, keys and mice --------------------
const KIT = ['click-mouse-soft', 'click-toggle-soft', 'keyboard-letter-soft', 'click-latch-soft', 'click-mouse-soft', 'click-rocker-soft', 'keyboard-letter-soft', 'click-tap-soft'];
const hop = (p, q, v, full = 1) => {
  for (const h of A.steps('X..x..X.', grid(p, q))) A.kick(h.t, { type: h.vel > 0.9 ? 'punch' : 'tight', vel: 0.95 * v * h.vel });
  for (const h of A.steps('....X.......X.x.', grid(p, q))) { A.snap(h.t, { vel: 0.95 * v * h.vel, pan: 0.12 }); A.clap(h.t, { vel: 0.42 * v * h.vel * full }); }
  for (const h of A.steps('x.xx.xx.x.xx.xxx', { ...grid(p, q), swing: 0.12 })) hit(h.t, KIT[h.i % 8], (h.i % 4 === 2 ? 1.5 : 1.0) * v * h.vel, h.i % 2 ? 0.42 : -0.36, { rate: 1.15 + 0.06 * (h.i % 3), bus: 'kit' });
  if (full) for (const h of A.steps('...o..x....o.x..', grid(p, q))) A.conga(h.t, h.i % 2 ? 'B3' : 'E4', { vel: 0.4 * v * h.vel, pan: -0.4 });
};
for (const h of A.steps('X..x..X...x.', grid(0, 3))) { A.kick(h.t + (h.t < 0.01 ? 0.012 : 0), { type: 'tight', vel: 0.8 * h.vel }); A.chipBass?.(h.t + 0.012, 0.12, H.at(0).root - 12, { vel: 0.4 * h.vel }); } // 1985 has three voices and a noise
for (const h of A.steps('....x...x.x.', grid(0, 3))) A.noiseHit(h.t, 0.07, { hp: 3500, decay: 40, vel: 0.5 * h.vel, bus: 'drums' });
hop(3, 13, 1); hop(13, 17, 0.8, 0);
for (const [p, q] of [[3, 6], [6, 9], [9, 11], [11, 13], [13, 17]]) for (const h of A.steps('X..x..X...x.x...', grid(p, q))) low(h.t / b(1), h.vel > 0.9 ? 0.6 : 0.24, 0.85 * h.vel);
const pad = (p, q, type, vel, at = 0.05) => A.pad(b(p), b(q - p) + 0.06, A.voiceLead([H.at(p)], 62)[0], { type, attack: at, release: 0.3, vel });
pad(6, 9, 'glass', 0.7); pad(9, 11, 'warm', 0.8); pad(11, 13, 'air', 0.5); pad(13, 17, 'glass', 1.0, 0.1);

// ---- every landing: the click of that year, the knock on the plate, the wave that runs out ------------------------------------------
const CLICK = [
  (t, x) => { hit(t, 'keyboard-space-medium', 1.8, x); A.blip(t, 'E6', { vel: 0.5, dur: 0.05, pan: x }); A.blip(t + 0.06, 'B6', { vel: 0.5, dur: 0.07, pan: x }); },
  (t, x) => { hit(t, 'click-rocker-firm', 2.4, x); hit(t, 'keyboard-return-firm', 1.7, x); hit(t + 0.09, 'click-latch-medium', 1.4, x); },
  (t, x) => { hit(t, 'click-mouse-firm', 2.3, x); hit(t + 0.02, 'pop-large-bubble', 1.2, x); },
  (t, x) => { hit(t, 'click-latch-firm', 2.4, x); hit(t, 'impact-light-firm', 1.1, x, { rate: 0.8 }); hit(t + 0.01, 'foley-glass-touch', 0.8, x, { rate: 0.7 }); },
  (t, x) => { hit(t, 'click-tap-medium', 2.6, x); hit(t, 'pop-small-in', 1.7, x); },
  (t, x) => { hit(t, 'foley-glass-touch', 1.9, x); A.bell(t, 'E6', { ratio: 3.01, index: 1.1, dur: 1.6, vel: 0.3, pan: x, bus: 'fx', verb: 0.6 }); },
];
HITS.forEach(([q, side], i) => { const t = b(q), x = side * 0.25; CLICK[i](t, x); hit(t, 'impact-medium-soft', 1.0); hit(t, 'impact-deep-soft', i === 5 ? 1.3 : 0.6); hit(t + 0.1, i % 2 ? 'whoosh-medium-soft' : 'whoosh-medium-medium', 0.75, -x); hit(t - 0.09, 'whoosh-fast-soft', 0.5, x); });

// ---- «ولا مرة.»: the music steps back, the ball hops off, the button trembles ----------------------------------------------------------
A.gap(b(16.86), b(16.995), { buses: ['drums', 'bass', 'music', 'lead'], fade: 0.03 });
low(17, 1.6, 0.9); pad(17, 19.4, 'air', 1.3, 0.02); [['A4', 0], ['E5', 0.5], ['B5', 1]].forEach(([n, d]) => PLAY[5](b(17 + d), A.note(n) - 12, 1.1, 0.2 - d * 0.3)); A.kick(b(17), { type: 'deep', vel: 0.9 });
hit(b(18.7), 'click-tap-medium', 1.4, 0.35); hit(b(18.7), 'pop-small-out', 0.9, 0.35); hit(b(19.4), 'click-tap-soft', 1.5, 0.35); hit(b(19.4), 'pop-small-in', 0.9, 0.35);
for (let i = 0; i < 9; i++) hit(b(18.2 + i * 0.09), 'click-latch-soft', 0.7 + i * 0.12, i % 2 ? 0.2 : -0.2, { rate: 1.2 + i * 0.03 }); // it shakes in its frame
hit(CUE.lift, 'click-latch-firm', 2.4); hit(CUE.lift + 0.02, 'pop-large-out', 2); hit(CUE.lift + 0.05, 'move-spring', 1.2); hit(CUE.lift + 0.28, 'whoosh-slow-hard', 1.3, -0.1);
A.riser(CUE.lift, CUE.in, { vel: 0.3 }); hit(CUE.in, 'riser-1s-soft', 0.9);

// ---- the fine print: a pulse twice as fast, and sheets that will not stop --------------------------------------------------------------
hit(CUE.in, 'impact-deep-firm', 1.4); hit(CUE.in, 'boom-hit-medium', 0.9); A.kick(CUE.in, { type: 'deep', vel: 1 }); hit(CUE.in + 0.02, 'whoosh-fast-hard', 1.3);
const slow = (p) => (p < 25 ? 1 : 1 + 5.5 * ((p - 25) / 2.4) ** 1.6); // the lines come slower and slower
for (let p = 21.25, i = 0; p < 27.3; i++) { const v = p < 25 ? 1 : 1 - 0.55 * (p - 25) / 2.4; A.paper?.(b(p), { vel: 0.5 * v, pan: i % 2 ? 0.45 : -0.45 }); hit(b(p), i % 3 ? 'foley-card-touch' : 'foley-card-slide', 0.62 * v, i % 2 ? -0.35 : 0.35, { rate: 1.25 + 0.12 * (i % 4) }); p += 0.125 * slow(p); }
for (const h of A.steps('X.x.X.x.X.x.X.xx', grid(21.25, 25))) { A.kick(h.t, { type: h.vel > 0.9 ? 'punch' : 'tight', vel: 1.15 * h.vel }); low(h.t / b(1), 0.2, 1.05 * h.vel); }
for (const h of A.steps('..X...X...X...X.', grid(21.25, 25))) { A.snap(h.t, { vel: 1.1 }); A.clap(h.t, { vel: 0.5 }); }
for (const h of A.steps('xxxxxxxxxxxxxxxx', { ...grid(21.25, 25.2), humanize: 0.003 })) { hit(h.t, 'keyboard-letter-soft', h.i % 2 ? 0.9 : 1.4, h.i % 2 ? 0.4 : -0.4, { rate: 1.2 + 0.05 * (h.i % 4), bus: 'kit' }); const c = H.at(21.5); A.pluck(h.t, c[[0, 2, 1, 3, 2, 4, 3, 1][h.i % 8] % c.length] + 12, { type: 'ks', dur: 0.14, bright: 0.55, vel: 0.62 + 0.014 * h.i, pan: h.i % 2 ? 0.35 : -0.35, bus: 'lead' }); }
pad(21.2, 25, 'strings', 1.0, 0.05);
A.downlifter(CUE.brake, b(2.2), { vel: 0.3 }); pad(25, 27.8, 'air', 1.1, 0.1); low(25, 2, 0.6); hit(CUE.brake + 0.25, 'whoosh-slow-medium', 1.1, 0.2);
for (const [p, v] of [[25, 0.8], [25.75, 0.6], [26.75, 0.45]]) A.kick(b(p), { type: 'deep', vel: v });

// ---- clause 47: only the marker talks ------------------------------------------------------------------------------------------------------
hit(CUE.read, 'impact-light-soft', 1.3); hit(CUE.read, 'click-tap-soft', 1.2);
const line = (i) => [CUE.mark + (CUE.marked - CUE.mark) * i / 3, CUE.mark + (CUE.marked - CUE.mark) * (i + 0.8) / 3];
for (let i = 0; i < 3; i++) { const [a, z] = line(i); const s = ALL.find((x) => x.id === 'sfx-kit/writing-marker-draw');
  A.sample(a, LIB + s.path, { align: 'start', from: 0.12, dur: (z - a) * 1.25, rate: 1.25, vel: 2.6, pan: 0.3 - i * 0.1, fade: 0.05, bus: 'sfx', verb: 0.05 });
  A.toneSweep(a, z - a, { from: ['E4', 'G4', 'A4'][i], to: ['B4', 'D5', 'E5'][i], wave: 'sine', env: 'swell', vel: 0.12, verb: 0.3 });
  hit(z, 'click-tap-medium', 1.5, -0.3); if (i < 2) { hit(line(i + 1)[0], 'pop-small-in', 1.3, 0.3); hit((z + line(i + 1)[0]) / 2, 'whoosh-fast-soft', 0.6); } PLAY[5](z, A.note(['B4', 'D5', 'E5'][i]) - 12, 1.1, 0); }
pad(28, 33.4, 'air', 0.75, 0.6); for (const p of [28, 29.5, 31]) low(p, 0.5, 0.55); for (let p = 28.5; p < 33; p += 1) { A.snap(b(p), { vel: 0.35 }); hit(b(p + 0.5), 'click-latch-soft', 0.8, 0.3, { bus: 'kit' }); }

// ---- you agreed ------------------------------------------------------------------------------------------------------------------------------
hit(CUE.jump, 'pop-medium-out', 1.4); hit(CUE.jump + 0.12, 'whoosh-medium-medium', 1); A.toneSweep(CUE.jump, CUE.agreed - CUE.jump - 0.05, { from: 'D4', to: 'D6', wave: 'sine', env: 'swell', vel: 0.2, verb: 0.3 });
A.roll(CUE.jump, CUE.agreed - 0.06, (t, v) => A.snap(t, { vel: 0.4 * v }), { from: b(0.25), to: b(0.125), vel0: 0.3, vel1: 1 }); A.gap(b(34.86), b(34.99), { buses: ['drums', 'music', 'fx', 'bass'], fade: 0.02 });
hit(CUE.agreed, 'click-button-firm', 2.6); hit(CUE.agreed, 'impact-medium-hard', 1.5); hit(CUE.agreed, 'impact-deep-firm', 1.5); hit(CUE.agreed, 'boom-hit-medium', 1); A.kick(CUE.agreed, { type: 'deep', vel: 1 }); A.crash(CUE.agreed, { vel: 0.4, dur: 1.4 }); hit(CUE.agreed + 0.12, 'whoosh-medium-hard', 0.9);
A.success(CUE.agreed, 67, { vel: 0.8 }); hop(35, 38.5, 1.05); for (const h of A.steps('X..x..X...x.x...', grid(35, 38.5))) low(h.t / b(1), h.vel > 0.9 ? 0.6 : 0.24, 0.95 * h.vel);
pad(35, 37, 'warm', 1.3, 0.01); pad(37, 38.6, 'warm', 1.2, 0.02); tune(35, 37, 2, 1.1); tune(35, 37, 5, 0.8); tune(37, 38.7, 3, 0.9); tune(37, 38.7, 2, 0.8);
// the ball lies down as the full stop: it lands, and bounces where the picture bounces (|sin 9x|)
hit(b(36.5), 'pop-medium-in', 1.7, -0.45); hit(b(36.5), 'click-tap-medium', 1.6, -0.45); for (let i = 1; i < 4; i++) hit(b(36.5) + i * Math.PI / 9, 'click-tap-soft', 1.5 * Math.exp(-i * 0.7), -0.45, { rate: 1 + i * 0.08 });

// ---- the mark ----------------------------------------------------------------------------------------------------------------------------------
hit(CUE.leap, 'pop-medium-out', 1.3, -0.4); hit(CUE.leap + 0.14, 'whoosh-medium-medium', 1); A.reverseCymbal(CUE.logo, b(1.3), { vel: 0.3 }); A.gap(b(39.86), b(39.99), { buses: ['drums', 'music', 'bass', 'lead'], fade: 0.02 });
hit(CUE.logo, 'click-button-firm', 2.2); hit(CUE.logo, 'impact-deep-firm', 1.4); hit(CUE.logo, 'pop-large-in', 1.4); hit(CUE.logo + 0.1, 'shimmer-medium-soft', 0.9); A.kick(CUE.logo, { type: 'deep', vel: 1 });
low(40, 2.6, 0.9); pad(40, 44.2, 'warm', 1.5, 0.01); pad(40, 44.2, 'glass', 0.9, 0.05); A.keys(CUE.logo, 1.6, ['G3', 'D4', 'G4', 'B4'].map(A.note), { type: 'piano', vel: 1, verb: 0.4 });
[[0, 0], [0.5, 2], [0.75, 1], [1.25, 3], [1.5, 2], [2, 4]].forEach(([d, k], j) => { const c = H.at(40); const n = c[k % c.length] + (k >= c.length ? 12 : 0); PLAY[j < 2 ? 0 : j < 4 ? 2 : 5](b(40 + d), n, 0.95 - j * 0.05, j % 2 ? 0.3 : -0.3); }); // the tune once more, through the years

const r = A.render(out, { lufs: -14, truePeak: -1.2, fadeIn: 0.002, fadeOut: 0.5 }); if (process.argv.includes('--report')) console.log(r);
