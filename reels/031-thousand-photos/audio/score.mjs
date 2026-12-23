// Score for «١٠٠٠ صورة أقصر من هالفيديو», written on the same clock as the picture (js/timeline.mjs). No voice: music,
// designed hits and the words on screen carry the film.
// Sound brief: two-step garage at 132 BPM, B flat minor, swung, with a marimba that skips and a clav behind it. The
// groove runs from the first second. A photo stops time, so the band stops with it: a slow soft kick and a glass line
// stay, and build back into the drop. The camera shutter is the snare of the life part. The phone runs back through life
// and the cards clack faster than can be counted; the thousandth is followed by a hole. Second 15 is the hit. Seconds
// 17, 18 and 19 are struck on the real second, off the beat, up the chord of D flat; the next step of that chord is due
// at second 20.0 and never comes, because the photos are over. Then life runs on, in D flat major, and the chord closes.
//   node audio/score.mjs [out/music.wav] [--report]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, S, b } from '../js/timeline.mjs';
import { cardTimes } from '../js/film.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const LIB = '../../assets/sfx-library/';
const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8')); const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on `t`. */
const hit = (t, name, vel = 1, pan = 0, o = {}) => {
  const s = ALL.find((x) => x.id === `sfx-kit/${name}`); if (!s) throw new Error(`no sound ${name}`);
  const t0 = t - s.sync / (o.rate || 1); A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.06, ...o });
};

A.init({ duration: DURATION, bpm: BPM, seed: 31 });
A.bus('drums', { gain: -3 });
A.bus('bass', { gain: -11, duck: 0.4, drive: 1.6 });
A.bus('music', { gain: 2, duck: 0.22, verb: 0.16 });
A.bus('lead', { gain: -7, verb: 0.22, delay: 0.16 });
A.bus('fx', { gain: -7, verb: 0.2 });
A.bus('sfx', { gain: 9, hp: 45 });

// ---- harmony ------------------------------------------------------------------------------------------------------------------
const H = A.harmony([[0, 'A#m9'], [4, 'F#maj9'], [7, 'A#m9'], [11, 'F#maj9'], [15, 'A#m9'], [17, 'F#maj9'], [19, 'D#m9'], [21, 'Fm7'], [22.5, 'A#m9'], [24.5, 'F#maj9'], [27, 'D#m9'], [29, 'Fm7'], [31, 'A#m9'], [33, 'F#maj9'], [37, 'A#m9'], [41, 'F#maj9'], [44, 'D#m9'], [48, 'G#7sus4'], [49.5, 'C#add9'], [51, 'F#maj9'], [52.75, 'G#7sus4'], [53.5, 'C#add9']], { oct: 4 });
const root = { 'A#m9': 'A#1', 'F#maj9': 'F#1', 'D#m9': 'D#2', Fm7: 'F1', 'G#7sus4': 'G#1', 'C#add9': 'C#2' }; const rootAt = (q) => { let r = H.rows[0]; for (const x of H.rows) if (x[0] <= q + 1e-6) r = x; return root[r[2]]; };
const SW = 0.24; const g16 = (pat, p, q) => A.steps(pat, { from: b(p), to: b(q), swing: SW });
const mar = (t, n, vel, pan = 0, o = {}) => A.pluck(t, n, { type: 'marimba', dur: 1.3, vel, pan, bus: 'lead', verb: 0.22, ...o });
const kal = (t, n, vel, pan = 0, o = {}) => A.pluck(t, n, { type: 'kalimba', dur: 1.8, vel, pan, bus: 'lead', verb: 0.35, ...o });

// ---- the two-step ----------------------------------------------------------------------------------------------------------------
const groove = (p, q, o = {}) => {
  const v = o.vel ?? 1;
  for (const h of g16(o.kick || 'X.........x.....', p, q)) A.kick(h.t, { type: 'punch', vel: 0.9 * v * h.vel });
  for (const h of g16('....X.......X..o', p, q)) { A.snare(h.t, { type: 'tight', vel: 0.55 * v * h.vel }); if (h.vel > 0.9) A.clap(h.t, { vel: 0.35 * v }); }
  for (const h of g16('..x.o.x...x.o.xo', p, q)) A.shaker(h.t, { vel: 0.5 * v * h.vel, pan: 0.2 });
  for (const h of g16('......X.......X.', p, q)) A.hat(h.t, { open: true, vel: 0.16 * v, decay: 0.08, metal: 0.4, pan: -0.15 });
  for (const h of g16('.o.....o.o.....o', p, q)) A.rim(h.t, { vel: 0.34 * v, pan: 0.3 });
  for (const h of g16('...x......x..x..', p, q)) A.conga(h.t, h.i % 2 ? 'F4' : 'A#3', { vel: 0.3 * v, pan: -0.3 });
};
const low = (p, q, v = 1) => { for (const h of g16('X..x..X...x..x..', p, q)) { const beat = h.t / b(1); A.fmBass(h.t, b(h.vel > 0.9 ? 0.6 : 0.3), rootAt(beat), { vel: 0.8 * v * h.vel }); A.sub(h.t, b(h.vel > 0.9 ? 0.55 : 0.3), rootAt(beat), { vel: 0.5 * v * h.vel }); } };
const clav = (p, q, v = 1) => { for (const h of g16('...x..X....x..X.', p, q)) A.keys(h.t, b(0.2), H.at(h.t / b(1)), { type: 'clav', vel: 0.8 * v * h.vel, release: 0.04, verb: 0.12, pan: 0.22 }); };
const TUNE = [4, 2, 3, 1, 4, 3, 2]; // the marimba tune, as steps of the chord that is sounding
const marimba = (p, q, v = 1, up = 12) => { let k = 0; for (const h of g16('X..x..X.x..X..x.', p, q)) { const c = H.at(h.t / b(1)); const n = c[TUNE[k++ % 7] % c.length] + (up - 12); mar(h.t, n + (n < 66 ? 12 : 0), 0.95 * v * h.vel, k % 2 ? -0.22 : 0.12); mar(h.t, n + (n < 66 ? 0 : -12), 0.5 * v * h.vel, -0.05); } };
const band = (p, q, o = {}) => { groove(p, q, o); low(p, q, o.low ?? 1); clav(p, q, o.clav ?? 1); marimba(p, q, o.tune ?? 1, o.up); };
band(0, 7);
band(15, 22.45);
band(24.5, 31, { kick: 'X.....x.X.x.....', vel: 1.15, low: 1.25, clav: 1.2, tune: 1.25 });
band(33, 35.5, { vel: 1.05 });
band(37, 43.9);
band(49.5, 53.4, { kick: 'X.....x...X.....', vel: 1.0, low: 1.0, tune: 0.85, up: 24 });
const voiced = A.voiceLead(H.spans(0, 57.2).map((x) => x[2]), 63);
H.spans(0, 57.2).forEach(([p, q], i) => { const still = p >= 7 && p < 15; const light = p >= 49; if (p === 31 || p === 44) return; A.pad(b(p), b(q - p) + 0.1, voiced[i], { type: still ? 'glass' : light ? 'air' : 'strings', attack: light ? 0.05 : 0.1, release: light ? 1.2 : 0.3, vel: still ? 0.55 : light ? 0.7 : 0.3 }); });
A.automate('music', 'lp', [[0, 9000], [b(6.9), 9000], [b(7.05), 3000], [b(11), 3600], [b(14.9), 9000], [b(24.5), 5000], [b(30.9), 14000], [b(39), 12000], [b(43.8), 2600], [b(49.2), 6000], [b(49.5), 15000]]);

// ---- the first frame -------------------------------------------------------------------------------------------------------------
hit(0.02, 'impact-medium-firm', 0.9); hit(0.02, 'pop-large-in', 0.8); A.crash(0.01, { vel: 0.18, dur: 1.2 });
A.gap(CUE.click - 0.07, CUE.click - 0.004, { buses: ['drums', 'bass', 'music', 'lead'], fade: 0.02 }); // a breath, then the shutter
// ---- the photo: time stops ------------------------------------------------------------------------------------------------------
A.tapeStop(b(6.8), b(0.35), { buses: ['music', 'bass'], until: b(7.2) });
hit(CUE.click, 'mechanical-shutter-heavy', 2.4); hit(CUE.click, 'impact-medium-hard', 1.5); A.kick(CUE.click, { type: 'punch', vel: 0.9 }); hit(CUE.click + 0.02, 'impact-deep-soft', 0.9); A.shutter(CUE.click, { vel: 1.1, bus: 'fx' });
hit(CUE.lift + 0.12, 'whoosh-medium-soft', 1.1); hit(CUE.lift + 0.02, 'pop-large-out', 0.7);
// time stands still, and something is still alive in it: a slow soft kick, a long low note, a kalimba line that climbs
A.sub(b(7.1), b(3.9), 'A#1', { vel: 0.3, attack: 0.3, release: 0.2 }); A.sub(b(11), b(3.9), 'F#1', { vel: 0.34, attack: 0.05, release: 0.1 });
[[8, 0.6], [9, 0.45], [10, 0.6], [11, 0.75], [12, 0.6], [13, 0.75], [13.5, 0.6], [14, 0.8], [14.5, 0.8]].forEach(([p, v]) => A.kick(b(p), { type: 'soft', vel: v }));
[[7.75, 'A#4'], [8.5, 'C#5'], [9, 'F5'], [9.75, 'C5'], [10.5, 'G#5'], [12, 'A#5'], [12.5, 'F5'], [13, 'C#6'], [13.5, 'A#5'], [14, 'F6']].forEach(([p, n], i) => kal(b(p), n, 0.46 + i * 0.02, i % 2 ? 0.3 : -0.3));
for (const h of g16('x.o.x.o.x.o.x.oo', 11, 14.9)) A.shaker(h.t, { vel: (0.1 + 0.1 * (h.t / b(1) - 11)) * h.vel, pan: 0.2 });
hit(CUE.slit - 0.3, 'swipe-medium-soft', 1, 0.2); hit(CUE.slit - 0.26, 'impact-light-firm', 1.4, 0.15); // «حوالي» leaves the slice
hit(CUE.slit + 0.06, 'foley-card-slide', 1.9, -0.1); hit(CUE.slit + 0.02, 'impact-medium-firm', 1.4, -0.1); // the fraction leaves it
A.bell(CUE.slit, 'C6', { ratio: 3.01, index: 1.1, dur: 2.2, vel: 0.36, bus: 'lead' }); A.bell(CUE.slit + b(0.5), 'F6', { ratio: 3.01, index: 1.1, dur: 2, vel: 0.28, bus: 'lead' });
A.roll(b(13), CUE.drop - 0.05, (t, v) => A.snare(t, { type: 'tight', vel: v * 0.34 }), { from: 1 / 2, to: 1 / 8 });
hit(CUE.drop - 0.3, 'swipe-fast-firm', 1, -0.2); hit(CUE.drop - 0.02, 'reverse-whoosh-short-strong', 1); // the words go back in, the phone falls
hit(CUE.drop, 'impact-deep-firm', 1.2); hit(CUE.drop, 'foley-plastic-touch', 1.2); hit(CUE.drop, 'mechanical-latch-heavy', 0.8); A.crash(CUE.drop, { vel: 0.22, dur: 1.4 });
// ---- life: every shutter is a photo ---------------------------------------------------------------------------------------------------
hit(CUE.drop + 0.42, 'pop-small-in', 0.8, 0.25); // the note «المسافات للتوضيح»
CUE.shots.forEach((t, i) => {
  hit(t, 'mechanical-shutter-heavy', 1.6, 0, { rate: 1 + i * 0.04 }); hit(t, 'impact-medium-soft', 0.8); hit(t + 0.05, 'pop-medium-out', 1, 0.15, { rate: 1 + i * 0.07 });
  ['C#6', 'D#6', 'F6'].slice(i, i + 1).forEach((n) => { A.bell(t, n, { ratio: 3.01, index: 1, dur: 1.3, vel: 0.34, bus: 'lead' }); kal(t + b(0.25), n, 0.5, 0.25); });
  hit(i < 2 ? CUE.shots[i + 1] - 0.14 : CUE.keep - 0.06, 'swish-soft', 1.1, -0.25, { rate: 1 + i * 0.05 }); // its word goes
});
// ---- the days are taken away -----------------------------------------------------------------------------------------------------------------
A.gap(CUE.keep - 0.02, CUE.keep + 0.1, { buses: ['drums', 'bass', 'music'], fade: 0.02 });
hit(CUE.keep + 0.02, 'mechanical-switch-heavy', 1.3); hit(CUE.keep + 0.02, 'impact-medium-firm', 0.9); hit(CUE.keep + 0.16, 'pop-medium-in', 0.9);
// the phone stops and turns: the bass holds, the tune answers alone, a fill turns it round
A.sub(CUE.keep + 0.12, b(1.7), 'A#1', { vel: 0.5, attack: 0.01, release: 0.08 }); marimba(22.75, 24.5, 1.05); clav(22.75, 24.5, 0.9);
[23.5, 23.75, 24, 24.17, 24.33].forEach((p, i) => A.snare(b(p), { type: 'tight', vel: 0.32 + i * 0.07 })); A.kick(b(23), { type: 'punch', vel: 0.75 });
hit(CUE.sweep - 0.02, 'reverse-whoosh-medium-strong', 0.9); hit(b(25) + 0.04, 'swish-medium', 1, -0.25);
let last = -1; let k = 0; const cards = cardTimes(); const T0 = CUE.sweep; const T1 = CUE.full;
for (const [t] of cards) { const p = (t - T0) / (T1 - T0); const gap = p < 0.3 ? 0 : 0.034; if (t - last < gap) continue; last = t; k++; hit(t, k % 3 ? 'foley-card-touch' : 'click-clip-firm', 0.5 + 0.32 * p, (k % 2 ? 0.35 : -0.35) * (1 - p * 0.5), { rate: 0.9 + 0.35 * p }); }
hit(T0 + 0.35, 'whoosh-slow-medium', 0.9); hit(b(26.6) + 0.06, 'pop-large-in', 1.5); hit(b(26.6) + 0.02, 'impact-medium-firm', 1.2); // the counter rises
A.riser(b(27), CUE.full - 0.02, { vel: 0.5 }); hit(CUE.full - 0.02, 'riser-2s-strong', 0.7);
A.toneSweep(T0, T1 - T0, { from: 'A#3', to: 'A#6', wave: 'tri', env: 'swell', vel: 0.16, verb: 0.3 });
A.roll(b(29), CUE.full - 0.03, (t, v) => A.snare(t, { type: 'tight', vel: v * 0.45 }), { from: 1 / 2, to: 1 / 8 });
A.gap(CUE.full - 0.06, CUE.full - 0.004, { buses: ['drums', 'bass', 'music', 'lead', 'fx'], fade: 0.015 });
hit(CUE.full, 'props-book-close', 2.4); hit(CUE.full, 'impact-medium-hard', 1.8); hit(CUE.full, 'impact-deep-firm', 1.2); hit(CUE.full + 0.01, 'foley-wood-touch', 1.2);
// the hole after the thousandth card; its second half counts in «كلها حوالي» and the number that falls
A.gap(CUE.full + 0.03, b(31.9) - 0.004, { buses: ['drums', 'bass', 'music'], fade: 0.02 });
hit(b(31.9) + 0.02, 'swipe-medium-firm', 1.1, 0.2); hit(b(31.9) + 0.04, 'pop-medium-in', 1); mar(b(31.9) + 0.02, 'F4', 0.9); mar(b(31.9) + 0.02, 'C5', 0.7);
[32.25, 32.5, 32.75].forEach((p, i) => { A.tom(b(p), ['A#2', 'G#2', 'F#2'][i], { vel: 0.55 + i * 0.12 }); mar(b(p), ['A#4', 'C5', 'C#5'][i], 0.8 + i * 0.08); });
A.gap(CUE.sum - 0.07, CUE.sum - 0.004, { buses: ['drums', 'bass', 'music', 'lead'], fade: 0.02 });
// ---- second 15 -----------------------------------------------------------------------------------------------------------------------------------
hit(CUE.sum, 'cinematic-slam-big', 1.0); hit(CUE.sum, 'impact-deep-hard', 1.2); hit(CUE.sum, 'boom-hit-medium', 0.8); A.kick(CUE.sum, { type: 'punch', vel: 1 }); A.crash(CUE.sum, { vel: 0.3, dur: 1.8 });
A.stab(CUE.sum, H.at(33), { vel: 0.6, dur: 0.3 });
hit(b(35.2) + 0.03, 'swish-medium', 1.1, -0.2); hit(CUE.zip - 0.2, 'transform-morph', 0.8, 0.2); // the words go, the stack darkens
// ---- the phone runs to where the film is now --------------------------------------------------------------------------------------------------
A.roll(CUE.zip, CUE.now - 0.04, (t, v) => A.snare(t, { type: 'tight', vel: v * 0.32 }), { from: 1 / 4, to: 1 / 8 });
hit((CUE.zip + CUE.now) / 2, 'whoosh-medium-hard', 1.1); hit(CUE.now - 0.19, 'pop-medium-in', 1.5, 0.15); hit(CUE.now, 'mechanical-lock-light', 1.4); hit(CUE.now, 'impact-medium-soft', 1); A.crash(CUE.now, { vel: 0.16, dur: 1.2 });
// ---- the real seconds: 17, 18, 19 climb the chord, and the step due at 20 is silence ---------------------------------------------------------
[17, 18, 19].forEach((t, i) => {
  const v = [0.55, 1, 1.15][i]; const n = [['C#4', 'C#5'], ['F4', 'F5'], ['G#4', 'G#5']][i];
  A.gap(t - 0.05, t - 0.004, { buses: ['drums', 'bass', 'music'], fade: 0.012 }); // a breath, so the second is heard as a second
  hit(t, 'impact-deep-firm', v); hit(t, 'foley-wood-touch', 1.6 * v, 0, { rate: 0.9 + i * 0.08 }); hit(t, 'impact-medium-hard', 0.75 * v);
  mar(t, n[0], 1.5 * v, 0); A.bell(t, n[1], { ratio: 1.41, index: 1.3, dur: 1.0, vel: 0.5 * v, bus: 'lead' }); kal(t, n[1], 0.8 * v, 0);
});
A.riser(19.05, 19.97, { vel: 0.45 }); hit(19.98, 'reverse-whoosh-long-strong', 1.0); hit(b(42.9) + 0.04, 'swish-medium', 1, -0.2);
A.roll(b(42.5), CUE.over - 0.03, (t, v) => A.snare(t, { type: 'tight', vel: v * 0.36 }), { from: 1 / 4, to: 1 / 8 });
hit(CUE.over, 'mechanical-switch-heavy', 1.3); // the last sound before the hole
A.gap(CUE.over + 0.02, CUE.overWord - 0.02, { buses: ['drums', 'bass', 'music', 'lead', 'fx'], fade: 0.015 });
// ---- the photos are over: a piano, alone, asks ------------------------------------------------------------------------------------------------
hit(CUE.overWord, 'impact-medium-soft', 1.1); hit(CUE.overWord + 0.03, 'pop-medium-out', 0.8); A.sub(CUE.overWord, b(2.6), 'D#2', { vel: 0.34, attack: 0.02, release: 0.4 }); A.keys(CUE.overWord, b(2.6), H.at(44), { type: 'piano', vel: 0.7, release: 0.8 });
[[45.75, 'F5'], [46.25, 'D#5'], [46.75, 'C#5'], [47.25, 'A#4']].forEach(([p, n], i) => A.keys(b(p), b(0.6), [A.note(n)], { type: 'piano', vel: 0.55, release: 0.5, pan: i % 2 ? 0.15 : -0.15, bus: 'lead' }));
[46.25, 47.25].forEach((p) => A.kick(b(p), { type: 'soft', vel: 0.5 })); hit(b(47.6) + 0.04, 'swish-soft', 1, -0.2);
hit(CUE.rest, 'pop-medium-in', 1.1); hit(CUE.rest, 'impact-light-firm', 0.8); A.keys(CUE.rest, b(1.4), H.at(48), { type: 'piano', vel: 0.75, release: 0.6 }); A.sub(CUE.rest, b(1.3), 'G#1', { vel: 0.4, attack: 0.02, release: 0.1 });
[[48.33, 'G#4'], [48.67, 'C#5'], [49, 'D#5'], [49.25, 'F#5']].forEach(([p, n]) => A.keys(b(p), b(0.4), [A.note(n)], { type: 'piano', vel: 0.6, release: 0.4, bus: 'lead' })); // a question goes up
hit(CUE.live - 0.02, 'reverse-whoosh-medium-strong', 1); A.riser(b(48.5), CUE.live, { vel: 0.4 }); A.roll(b(48.5), CUE.live - 0.05, (t, v) => A.snare(t, { type: 'tight', vel: v * 0.36 }), { from: 1 / 4, to: 1 / 8 });
// ---- life runs on -----------------------------------------------------------------------------------------------------------------------------------
hit(CUE.live, 'cinematic-drum-big', 1); hit(CUE.live, 'impact-deep-firm', 1.1); hit(CUE.live + 0.1, 'whoosh-slow-hard', 1.1, 0.3); hit(CUE.live + 0.05, 'shimmer-long-bright', 0.8); A.crash(CUE.live, { vel: 0.42, dur: 2.4 });
['C#5', 'F5', 'G#5', 'C#6', 'D#6', 'F6', 'G#6'].forEach((n, i) => kal(CUE.live + b(0.25) * i, n, 0.7, i % 2 ? 0.3 : -0.3));
hit(CUE.lived, 'impact-medium-firm', 1.2); hit(CUE.lived, 'pop-large-in', 1); hit(CUE.lived + 0.01, 'impact-deep-soft', 0.8);
hit(CUE.mark - 0.1, 'whoosh-medium-medium', 0.9); hit(CUE.mark + 0.02, 'impact-medium-firm', 1.2); hit(CUE.mark + 0.2, 'transform-morph', 1.2); hit(CUE.mark + 0.4, 'pop-medium-bubble', 0.9);
A.gap(CUE.word - 0.1, CUE.word - 0.004, { buses: ['drums', 'bass'], fade: 0.02 });
A.kick(CUE.word, { type: 'soft', vel: 1 }); hit(CUE.word, 'impact-deep-firm', 1.1); hit(CUE.word + 0.03, 'swipe-medium-firm', 0.8, 0.2); hit(CUE.word + 0.02, 'shimmer-medium-soft', 0.8); A.sub(CUE.word, 0.9, 'C#2', { vel: 0.6, attack: 0.004, release: 0.9 });
['C#5', 'G#5', 'C#6', 'F6'].forEach((n, i) => { kal(CUE.word + i * b(0.25), n, 0.8, 0, { verb: 0.45 }); mar(CUE.word + i * b(0.25), A.note(n) - 12, 0.7); }); // the step that was missing at 20

A.render(out, { lufs: -14, reverb: 'plate', delay: { beats: 0.75, feedback: 0.22 }, fadeOut: 0.35, sections: S, cutTails: [[CUE.over + 0.02, CUE.overWord - 0.01]] });
