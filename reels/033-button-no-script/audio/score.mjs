// Score for the film without a script, on the same beats as the picture (js/timeline.mjs). 120 BPM.
// One tune of seven notes, played again in every world by the instrument of that year; the kit is made of recorded button clicks.
// The film is a loop, so the score is written for two rounds, and the second one is cut out: its first moment carries the tail of
// the round before it.   node audio/score.mjs   writes out/two-rounds.wav and out/music.wav
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, BEATS, HITS, b } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/two-rounds.wav';
const LIB = '../../assets/sfx-library/'; const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8')); const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on t (seconds). */
const hit = (t, name, vel = 1, pan = 0, o = {}) => {
  const s = ALL.find((x) => x.id === (name.includes('/') ? name : `sfx-kit/${name}`)); if (!s) throw new Error(`no sound ${name}`);
  const t0 = t - s.sync / (o.rate || 1); A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.06, ...o });
};
A.init({ duration: 2 * DURATION, bpm: BPM, seed: 32 });
A.bus('drums', { gain: -5, eq: [{ type: 'high', f: 6000, g: 4 }] }); A.bus('bass', { gain: -11, duck: 0.45, drive: 1.8 }); A.bus('music', { gain: 0, eq: [{ type: 'high', f: 5000, g: 4 }], duck: 0.3, verb: 0.28 });
A.bus('lead', { gain: 2, eq: [{ type: 'high', f: 5000, g: 4 }], verb: 0.22, delay: 0.1 }); A.bus('fx', { gain: -2, verb: 0.2 }); A.bus('kit', { gain: 19, hp: 300, eq: [{ type: 'high', f: 5000, g: 5 }], verb: 0.05 }); A.bus('sfx', { gain: 11, hp: 40, eq: [{ type: 'high', f: 6000, g: 4 }] });

const CH = [[0, 'Em7'], [3, 'Cmaj7'], [6, 'G6'], [9, 'D6'], [11, 'Em7'], [13, 'Cmaj9'], [17, 'Gadd9'], [21, 'Em7']];
const H = A.harmony([0, 1].flatMap((n) => CH.map(([p, c]) => [p + n * BEATS, c])), { oct: 4 });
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
// ---- the kit: buttons. A kick that hops 3+3+2 like the ball, and where a hat would be, switches, keys and mice --------------------
const KIT = ['click-mouse-soft', 'click-toggle-soft', 'keyboard-letter-soft', 'click-latch-soft', 'click-mouse-soft', 'click-rocker-soft', 'keyboard-letter-soft', 'click-tap-soft'];
const hop = (p, q, v, full = 1) => {
  for (const h of A.steps('X..x..X.', grid(p, q))) A.kick(h.t, { type: h.vel > 0.9 ? 'punch' : 'tight', vel: 0.95 * v * h.vel });
  for (const h of A.steps('....X.......X.x.', grid(p, q))) { A.snap(h.t, { vel: 0.95 * v * h.vel, pan: 0.12 }); A.clap(h.t, { vel: 0.42 * v * h.vel * full }); }
  for (const h of A.steps('x.xx.xx.x.xx.xxx', { ...grid(p, q), swing: 0.12 })) hit(h.t, KIT[h.i % 8], (h.i % 4 === 2 ? 1.5 : 1.0) * v * h.vel, h.i % 2 ? 0.42 : -0.36, { rate: 1.15 + 0.06 * (h.i % 3), bus: 'kit' });
  if (full) for (const h of A.steps('...o..x....o.x..', grid(p, q))) A.conga(h.t, h.i % 2 ? 'B3' : 'E4', { vel: 0.4 * v * h.vel, pan: -0.4 });
};
const CLICK = [
  (t, x) => { hit(t, 'keyboard-space-medium', 1.8, x); A.blip(t, 'E6', { vel: 0.5, dur: 0.05, pan: x }); A.blip(t + 0.06, 'B6', { vel: 0.5, dur: 0.07, pan: x }); },
  (t, x) => { hit(t, 'click-rocker-firm', 2.4, x); hit(t, 'keyboard-return-firm', 1.7, x); hit(t + 0.09, 'click-latch-medium', 1.4, x); },
  (t, x) => { hit(t, 'click-mouse-firm', 2.3, x); hit(t + 0.02, 'pop-large-bubble', 1.2, x); },
  (t, x) => { hit(t, 'click-latch-firm', 2.4, x); hit(t, 'impact-light-firm', 1.1, x, { rate: 0.8 }); hit(t + 0.01, 'foley-glass-touch', 0.8, x, { rate: 0.7 }); },
  (t, x) => { hit(t, 'click-tap-medium', 2.6, x); hit(t, 'pop-small-in', 1.7, x); },
  (t, x) => { hit(t, 'foley-glass-touch', 1.9, x); A.bell(t, 'E6', { ratio: 3.01, index: 1.1, dur: 1.6, vel: 0.3, pan: x, bus: 'fx', verb: 0.6 }); },
];

const pad = (p, q, type, vel, at = 0.05) => A.pad(b(p), b(q - p) + 0.06, A.voiceLead([H.at(p)], 62)[0], { type, attack: at, release: 0.3, vel });
const chip = (p, q) => { // 1985 has three voices and a noise
  for (const h of A.steps('X..x..X...x.', grid(p, q))) { A.kick(h.t + (h.t < 0.01 ? 0.012 : 0), { type: 'tight', vel: 0.8 * h.vel }); A.chipBass?.(h.t + 0.012, 0.12, H.at(p).root - 12, { vel: 0.4 * h.vel }); }
  for (const h of A.steps('....x...x.x.', grid(p, q))) A.noiseHit(h.t, 0.07, { hp: 3500, decay: 40, vel: 0.5 * h.vel, bus: 'drums' });
};
for (const n of [0, 1]) { const o = n * BEATS; const at = (p) => p + o;
  if (!n) { chip(0, 3); tune(0, 3, 0); }
  [[3, 6, 1], [6, 9, 2], [9, 11, 3], [11, 13, 4], [13, 17, 5]].forEach(([p, q, i]) => { tune(at(p), at(q), i); for (const h of A.steps('X..x..X...x.x...', grid(at(p), at(q)))) low(h.t / b(1), h.vel > 0.9 ? 0.6 : 0.24, 0.85 * h.vel); });
  hop(at(3), at(17), 1); pad(at(6), at(9), 'glass', 0.7); pad(at(9), at(11), 'warm', 0.8); pad(at(11), at(13), 'air', 0.5); pad(at(13), at(17), 'glass', 1.0, 0.1);
  HITS.slice(0, 5).forEach(([q, side], i) => { const t = b(at(q)), x = side * 0.25; CLICK[i](t, x); hit(t, 'impact-medium-soft', 1.0); hit(t, 'impact-deep-soft', 0.6); hit(t + 0.1, i % 2 ? 'whoosh-medium-soft' : 'whoosh-medium-medium', 0.75, -x); hit(t - 0.09, 'whoosh-fast-soft', 0.5, x); });
  // the mark: the glass button is pressed in the middle, the tune once more through the years
  const m = b(at(17)); CLICK[5](m, 0); A.gap(b(at(16.86)), b(at(16.99)), { buses: ['drums', 'music', 'bass', 'lead'], fade: 0.02 }); hit(m, 'click-button-firm', 2.0); hit(m, 'impact-deep-firm', 1.3); hit(m + 0.1, 'shimmer-medium-soft', 0.8); hit(m + 0.1, 'whoosh-medium-medium', 0.8); A.kick(m, { type: 'deep', vel: 1 });
  low(at(17), 1.4, 0.9); low(at(19), 1.4, 0.7); pad(at(17), at(21), 'warm', 1.4, 0.01); pad(at(17), at(21), 'glass', 0.8, 0.05); hop(at(18), at(21), 0.75, 0);
  TUNE.forEach(([d, k], j) => { const c = H.at(at(17)); PLAY[[0, 1, 2, 2, 3, 3, 4, 5, 5][j]](b(at(17 + d)) + (d ? 0 : 0.012), c[k % c.length] + (k >= c.length ? 12 : 0), 0.95, j % 2 ? 0.3 : -0.3); });
  hit(b(at(19.5)), 'pop-medium-out', 1.5); hit(b(at(19.5)) + 0.1, 'whoosh-fast-soft', 0.7);
  // back to 1985
  const z = b(at(21)); CLICK[0](z, 0); hit(z, 'impact-medium-soft', 1.0); hit(z, 'impact-deep-soft', 0.6); hit(z + 0.1, 'whoosh-medium-soft', 0.75);
  if (n) { chip(at(21), at(23)); tune(at(21), at(23), 0); } else { chip(at(21), at(26)); tune(at(21), at(23), 0); tune(at(23), at(26), 0); }
}

const r = A.render(out, { lufs: -14, truePeak: -1.2, fadeIn: 0.002, fadeOut: 0 }); if (process.argv.includes('--report')) console.log(r);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-af', `atrim=start=${DURATION}:end=${2 * DURATION},asetpts=PTS-STARTPTS`, '-c:a', 'pcm_s24le', 'out/music.wav']);
