// Score for «النقطة», written on the same CUEs as the picture (js/timeline.mjs).
// Sound brief: a dot is a note. One dot plays one note, two dots play two, three play three, so the four words are four
// small tunes. 100 BPM. Night is D minor with a frame drum and a plucked string; the house is a warm chord that lights up
// pane by pane; the girl skips in D major over a maqsum; the plant grows out of silence; the blow comes after a held
// breath and the line holds. No selling, no logo sting: the last note is the full stop, and it opens the loop again.
//   node audio/score.mjs [out/music.wav]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, b } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const LIB = '../../assets/sfx-library/';
const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8'));
const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on `t`. */
const hit = (t, name, vel = 1, pan = 0, o = {}) => {
  const s = ALL.find((x) => x.id === `sfx-kit/${name}`);
  if (!s) throw new Error(`no sound ${name}`);
  const t0 = t - s.sync / (o.rate || 1);
  A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.08, ...o });
};

A.init({ duration: DURATION, bpm: BPM, seed: 20 });
A.bus('drums', { gain: -5 });
A.bus('bass', { gain: -16, duck: 0.5, drive: 2.2 });
A.bus('music', { gain: -5, duck: 0.25, verb: 0.28 });
A.bus('string', { gain: 5, verb: 0.22, delay: 0.12 });
A.bus('lead', { gain: -9.5, verb: 0.3, delay: 0.14 });
A.bus('fx', { gain: -8, verb: 0.25 });
A.bus('sfx', { gain: 9, hp: 40 });

const H = A.harmony([[0, 'Dm9'], [6, 'Bbmaj7'], [8, 'Fmaj9'], [9.5, 'Gm9'], [11, 'A7sus4'], [12.5, 'Dmaj9'], [15, 'Gmaj7'], [16.5, 'A7sus4'],
  [17.5, 'Bm7'], [19.5, 'Em9'], [21, 'Gmaj9'], [23, 'Dmaj9'], [25, 'Dm9'], [27.5, 'Bbmaj7'], [30, 'Dm9'], [34, 'Dm9'], [35.5, 'Bbmaj7'], [37, 'Gm9'], [38, 'A7sus4'], [39, 'Dm9']], { oct: 4 });

// ---- pads ------------------------------------------------------------------------------------------------------------------------
const spans = H.spans(0, 44);
const voiced = A.voiceLead(spans.map(([, , c]) => c), 60);
spans.forEach(([p, q], i) => {
  const day = p >= 12.5 && p < 25;
  A.pad(b(p), b(q - p) + 0.12, voiced[i], { type: day ? 'air' : 'dark', attack: p === 21 ? 0.02 : p === 0 ? 0.08 : 0.22, release: 0.5, vel: p === 0 ? 1.1 : p === 6 || p === 8 ? 0.95 : p >= 21 && p < 25 ? 1.25 : p === 27.5 ? 0.45 : day ? 0.7 : 0.62 });
});
A.automate('music', 'lp', [[0, 900], [b(5.9), 1300], [b(6.6), 3800], [b(9.5), 2200], [b(12.4), 1600], [b(13), 9000], [b(19.4), 9000], [b(20), 500], [b(20.98), 400], [b(21), 15000], [b(24.8), 9000], [b(25.5), 1600], [b(29.4), 500], [b(30.1), 3000], [b(33.9), 2200], [b(34.2), 6000], [b(38), 2500], [b(44), 900]]);

// ---- drums: a maqsum (dum tek - tek dum - tek -), on a frame drum and a dry rim ---------------------------------------------------------
const dum = (t, v = 1) => { A.kick(t, { type: 'soft', vel: 0.85 * v }); A.tom(t, 'D2', { vel: 0.5 * v, decay: 0.3 }); };
const tek = (t, v = 1, pan = 0.12) => { A.conga(t, 'A4', { vel: 0.42 * v, pan }); A.rim(t, { vel: 0.3 * v, pan }); };
const maqsum = (p, q, v = 1, bright = false) => {
  const o = { from: b(p), to: b(q), step: b(0.5) };
  for (const h of A.steps('X...x...', o)) dum(h.t, v * h.vel);
  for (const h of A.steps('.x.x..x.', o)) tek(h.t, v * (0.8 + 0.4 * h.vel), h.i % 2 ? 0.2 : -0.15);
  for (const h of A.steps('..o...o...oo..oo', { from: b(p), to: b(q), step: b(0.25), humanize: 0.004 })) A.conga(h.t, 'E5', { vel: 0.2 * v, pan: -0.3 });
  for (const h of A.steps('x.o.x.oox.o.x.oo', { from: b(p), to: b(q), step: b(0.25), humanize: 0.004 })) A.shaker(h.t, { vel: (bright ? 0.3 : 0.2) * v * h.vel, pan: 0.25 });
  if (bright) for (const h of A.steps('..x...x.', o)) A.clap(h.t, { vel: 0.24 * v });
};
dum(b(6), 0.9); tek(b(7), 0.5); tek(b(7.5), 0.5); dum(b(8), 0.8); tek(b(8.5), 0.5); tek(b(9), 0.6);
dum(b(9.5), 0.8); tek(b(10), 0.7); tek(b(10.25), 0.5); dum(b(11), 1); tek(b(11.5), 0.6); tek(b(12), 0.7); tek(b(12.25), 0.6);
maqsum(12.5, 19.5, 0.9, true);
dum(b(23), 1); tek(b(23.5), 0.7); tek(b(24), 0.7); dum(b(24.25), 0.8);
for (const [t, v] of [[25.5, 0.6], [26.5, 0.7], [27.5, 0.8], [28, 0.9], [28.5, 1], [28.75, 0.9], [29, 1.1], [29.125, 0.8], [29.25, 1.1]]) A.tom(b(t), 'D2', { vel: 0.3 * v, decay: 0.2 });
A.tom(b(32), 'D2', { vel: 0.45, decay: 0.25 }); A.tom(b(32.25), 'D2', { vel: 0.3, decay: 0.2 }); A.tom(b(33), 'D2', { vel: 0.45, decay: 0.25 }); tek(b(33.5), 0.6); tek(b(33.75), 0.8);
maqsum(34, 38, 1.35, true);

// ---- bass --------------------------------------------------------------------------------------------------------------------------------
const low = (p, len, v = 0.8) => { const r = H.at(p).root; A.sub(b(p), b(len), r - 12 < 26 ? r : r - 12, { vel: v, drive: 2, attack: 0.006, release: 0.15 }); A.houseBass(b(p), b(Math.min(len, 0.5)), r, { vel: 0.4 * v, bright: 0.45 }); };
[[6, 1.8], [8, 1.3], [9.5, 1.3], [11, 1.3], [23, 1.6], [25, 1.8]].forEach(([p, l]) => low(p, l, 0.75));
for (const [p, q] of [[12.5, 19.5], [34, 38]]) for (const h of A.steps('X...x.x.', { from: b(p), to: b(q), step: b(0.5) })) low(h.t / b(1), h.vel > 0.9 ? 1.2 : 0.45, 0.8 * h.vel);
A.sub(b(30.4), b(3.4), 'D1', { vel: 0.55, attack: 0.05, release: 0.6 });

// ---- the plucked string: it answers the dots --------------------------------------------------------------------------------------------------
const oud = (p, n, v = 0.7, pan = -0.2) => { A.pluck(b(p), n, { type: 'ks', vel: v, pan, bus: 'string', dur: 1.1 }); A.pluck(b(p) + 0.004, A.note(n) - 12, { type: 'ks', vel: v * 0.5, pan: pan + 0.1, bus: 'string', dur: 1.1 }); };
[[0, 'D4', 0.75], [0.5, 'Eb4', 0.5], [0.75, 'D4', 0.5], [1, 'A3', 0.6], [1.5, 'Bb3', 0.45], [1.75, 'A3', 0.45]].forEach(([p, n, v]) => oud(p, n, v));
[[6, 'D4'], [6.5, 'F4'], [8, 'C4'], [8.5, 'A4'], [9, 'G4'], [9.5, 'G4'], [10, 'F4'], [11, 'E4'], [11.5, 'D4'], [12, 'C#4']].forEach(([p, n]) => oud(p, n, 0.5));
[[13, 'F#4'], [13.5, 'A4'], [13.75, 'B4'], [14.25, 'A4'], [14.75, 'F#4'], [15, 'G4'], [15.5, 'B4'], [15.75, 'D5'], [16.25, 'B4'], [16.5, 'A4'], [17, 'E4'], [17.5, 'D4'], [18, 'F#4'], [18.5, 'B4'], [19, 'A4']].forEach(([p, n], i) => { oud(p, n, 0.5, i % 2 ? 0.25 : -0.25); A.pluck(b(p), A.note(n) + 12, { type: 'marimba', vel: 0.3, pan: i % 2 ? 0.3 : -0.3, bus: 'lead' }); });
[[32, 'D4', 0.7], [32.5, 'Eb4', 0.5], [32.75, 'D4', 0.5], [33.25, 'C4', 0.5], [33.5, 'Bb3', 0.5], [33.75, 'A3', 0.6]].forEach(([p, n, v]) => oud(p, n, v));
[[34, 'D4'], [34.5, 'A4'], [35, 'G4'], [35.5, 'F4'], [36, 'Bb4'], [36.5, 'A4'], [37, 'G4'], [37.5, 'Eb4']].forEach(([p, n], i) => oud(p, n, 0.55, i % 2 ? 0.25 : -0.25));

// ---- the dots: one voice each. Below the line is low, above is high -----------------------------------------------------------------------------
const dot = (t, n, vel = 0.8, pan = 0) => { A.pluck(t, n, { type: 'kalimba', vel, pan, bus: 'lead', verb: 0.35 }); A.bell(t, A.note(n) + 12, { ratio: 3.01, index: 0.8, dur: 1.1, vel: vel * 0.16, pan, bus: 'lead', verb: 0.4 }); };
const V = { b: 'D5', y0: 'F5', y1: 'G5', t0: 'A5', t1: 'C6', n2: 'G5', n: 'D6', th: ['D6', 'F6', 'A6'] };
// بيت: one, two, two
dot(CUE.dA, V.b, 1, 0.45); dot(CUE.dB, V.y0, 0.95, 0.2); dot(CUE.dC, V.y1, 0.95, 0.1); dot(CUE.dD, V.t0, 0.95, -0.3); dot(CUE.dE, V.t1, 0.95, -0.4);
[V.b, V.y0, V.t0, V.t1].forEach((n, i) => dot(CUE.read1 + i * 0.012, n, 0.6, 0.3 - i * 0.2));
hit(CUE.dA, 'impact-deep-soft', 1.1, 0.4); hit(CUE.dA, 'pop-large-bubble', 1.1, 0.4); hit(CUE.dA + 0.11, 'foley-glass-touch', 0.4, 0.4);
hit(CUE.dB, 'impact-medium-soft', 1, 0.2); hit(CUE.dB, 'pop-medium-bubble', 1.1, 0.2); hit(CUE.dC, 'impact-medium-soft', 0.9, 0.1); hit(CUE.dC, 'pop-medium-bubble', 1.1, 0.1, { rate: 1.12 });
hit(CUE.dD, 'pop-small-bubble', 1.2, -0.3); hit(CUE.dD, 'impact-light-soft', 0.9, -0.3); hit(CUE.dE, 'pop-small-bubble', 1.2, -0.4, { rate: 1.15 }); hit(CUE.dE, 'impact-light-soft', 0.9, -0.4);
hit(CUE.dA - 0.02, 'whoosh-fast-soft', 0.7, 0.4); hit(CUE.dD + 0.14, 'swish-soft', 0.7); // the question folds away
hit(CUE.read1, 'shimmer-short-soft', 0.8);

// the hint: a finger along the line in the first two beats
hit(b(0.15), 'foley-glass-slide', 1.4, 0.2); A.toneSweep(b(0.1), b(1.5), { from: 'A4', to: 'D5', wave: 'sine', env: 'swell', vel: 0.2, pan: 0, verb: 0.4 });
hit(0.03, 'impact-deep-soft', 1.1);

// ---- the house --------------------------------------------------------------------------------------------------------------------------------------
hit(CUE.house + 0.06, 'whoosh-medium-medium', 1); hit(CUE.house + 0.05, 'transform-stretch', 0.8); hit(CUE.house + 0.5, 'foley-wood-touch', 1, 0); hit(CUE.house + 0.52, 'impact-medium-soft', 0.7);
CUE.panes.forEach((t, i) => { hit(t, 'click-rocker-firm', 1.1, [0.2, -0.2, 0.2, -0.2][i]); hit(t + 0.01, 'tone-step-' + (i + 1), 0.35, 0); dot(t, ['D5', 'F5', 'A5', 'C6'][i], 0.75, [0.2, -0.2, 0.2, -0.2][i]); A.keys(t, b(8.2) - t + 0.3, [['Bb3'], ['D4'], ['F4'], ['A4']][i], { type: 'ep', vel: 0.4 }); });
hit(CUE.moon, 'shimmer-medium-soft', 1, 0.4); dot(CUE.moon, 'E6', 0.6, 0.4); A.keys(CUE.moon, b(1.2), ['F3', 'A3', 'E4', 'G4'], { type: 'ep', vel: 0.36 });
hit(CUE.unhouse + 0.05, 'whoosh-medium-soft', 1); hit(CUE.unhouse + 0.12, 'transform-shrink', 0.7); hit(CUE.unhouse + 0.42, 'impact-light-soft', 0.9);

// two dots melt into one and squeeze up through the tooth = بنت
A.goo(CUE.merge, 0.26, { vel: 0.5 }); hit(CUE.merge + 0.26, 'pop-large-in', 1.1, 0.1); dot(CUE.merge + 0.26, 'E5', 0.7, 0.1);
hit(CUE.up + 0.04, 'transform-stretch', 0.9, 0.1); A.toneSweep(CUE.up, 0.24, { from: 'E5', to: 'A5', wave: 'sine', env: 'swell', vel: 0.24, verb: 0.3 }); hit(CUE.up + 0.22, 'pop-large-out', 1.2, 0.1); dot(CUE.up + 0.22, 'A5', 0.9, 0.1);

// ---- day ----------------------------------------------------------------------------------------------------------------------------------------------
hit(CUE.day - 0.02, 'click-rocker-firm', 1); hit(CUE.day + 0.3, 'whoosh-slow-medium', 1); hit(CUE.day + 0.04, 'boom-hit-soft', 0.9); hit(CUE.day + 0.1, 'shimmer-medium-bright', 0.7);
hit(CUE.girl + 0.08, 'whoosh-fast-medium', 1); hit(CUE.girl + 0.05, 'move-spring', 0.8);
hit(CUE.girl + 0.3, 'pop-medium-out', 1.1, 0.4); dot(CUE.girl + 0.3, 'F#5', 0.8, 0.4); hit(CUE.girl + 0.36, 'pop-medium-out', 1.1, -0.4, { rate: 1.12 }); dot(CUE.girl + 0.36, 'A5', 0.8, -0.4);
[0.03, 0.33].forEach((d) => { hit(CUE.blink + d + 0.04, 'click-snap-soft', 1, 0); A.pop(CUE.blink + d + 0.04, 'A6', { vel: 0.18 }); });
hit(CUE.wink + 0.05, 'notification-success-ding-ding', 0.55, 0.1); hit(CUE.wink + 0.05, 'click-snap-firm', 0.8, -0.2);
hit(CUE.ungirl + 0.08, 'whoosh-medium-medium', 1); hit(CUE.ungirl + 0.45, 'impact-light-soft', 1);
// the two dots pass each other through the line = نبت
hit(CUE.swap + 0.05, 'swish-medium', 1.1, 0.4); hit(CUE.swap + 0.09, 'swish-medium', 1, 0.1, { rate: 1.12 }); hit(CUE.swap + 0.16, 'pop-large-out', 1.1, 0.4); dot(CUE.swap + 0.16, 'D6', 0.9, 0.4); hit(CUE.swap + 0.24, 'pop-large-in', 1.1, 0.1); dot(CUE.swap + 0.24, 'F#5', 0.9, 0.1);
[['D5', 0.4], ['F#5', 0.1], ['A5', -0.3], ['B5', -0.4]].forEach(([n, p], i) => dot(b(18.5) + i * 0.012, n, 0.55, p));

// ---- the seed, silence, the sprout ---------------------------------------------------------------------------------------------------------------------
hit(CUE.slurp + 0.3, 'reverse-whoosh-short-strong', 1.1); A.goo(CUE.slurp + 0.04, 0.3, { vel: 0.5 }); hit(CUE.slurp + 0.4, 'props-drip', 1.3, 0.05);
A.gap(CUE.hush, CUE.burst - 0.01, { buses: ['drums', 'bass', 'music', 'string', 'lead', 'fx'], fade: 0.12 });
[b(20.2), b(20.45)].forEach((t, i) => hit(t, 'impact-deep-soft', 0.4 - i * 0.12)); // the seed beats once, like a heart
hit(CUE.burst, 'riser-1s-soft', 0.1);
hit(CUE.burst, 'appear-burst', 1.7); hit(CUE.burst, 'boom-hit-medium', 2); hit(CUE.burst, 'impact-medium-firm', 1.2); A.kick(CUE.burst, { type: 'soft', vel: 1 }); A.sub(CUE.burst, b(1.7), 'G1', { vel: 0.8, attack: 0.004, release: 0.3 }); hit(CUE.burst + 0.02, 'foley-wood-touch', 1); hit(CUE.burst + 0.3, 'whoosh-slow-medium', 1.1); hit(CUE.burst + 0.6, 'transform-grow', 1);
A.crash(CUE.burst, { vel: 0.4, dur: 2.4 });
['D4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6'].forEach((n, i) => { const t = CUE.burst + 0.06 + i * b(0.1875); A.pluck(t, n, { type: 'harp', vel: 0.5 + i * 0.03, pan: Math.sin(i * 1.3) * 0.4, bus: 'lead', verb: 0.4 }); });
hit(CUE.burst + 0.52, 'pop-medium-bubble', 1.1, 0.35); dot(CUE.burst + 0.52, 'A5', 0.8, 0.35); hit(CUE.burst + 0.76, 'pop-medium-bubble', 1.1, -0.35, { rate: 1.12 }); dot(CUE.burst + 0.76, 'B5', 0.8, -0.35);
hit(CUE.bloom, 'appear-materialise', 1); hit(CUE.bloom, 'pop-large-out', 1.2); hit(CUE.bloom + 0.05, 'shimmer-medium-sparkle', 0.9); hit(CUE.bloom, 'boom-hit-soft', 1); [['D5', 0], ['F#5', 0.02], ['A5', 0.04], ['D6', 0.06]].forEach(([n, d]) => dot(CUE.bloom + d, n, 0.8, d * 8 - 0.25));

// ---- night again: ن swells into a wrecking ball ---------------------------------------------------------------------------------------------------------------
hit(CUE.fall + 0.2, 'faller-1s-soft', 0.9); hit(CUE.fall + 0.1, 'whoosh-medium-soft', 1); hit(CUE.night + 0.02, 'digital-power-down', 0.45); hit(CUE.fall + 0.6, 'impact-medium-soft', 1); dot(CUE.fall + 0.6, 'D6', 0.8, 0.4);
hit(CUE.inflate + 0.2, 'transform-inflate', 1.2, 0.3); hit(CUE.inflate + 0.02, 'bass-rumble-medium', 0.8);
A.toneSweep(CUE.inflate, 0.6, { from: 'D3', to: 'A2', wave: 'sine', env: 'swell', vel: 0.35, pan: 0.2 });
hit(CUE.pull + 0.1, 'whoosh-slow-medium', 0.9, 0.3); A.riser(b(27.75), b(29.4), { vel: 0.35 }); hit(b(29.42), 'riser-2s-strong', 0.5);
A.gap(b(29.42), CUE.hit - 0.004, { buses: ['drums', 'bass', 'music', 'string', 'fx'], fade: 0.03 });
hit(CUE.hit - 0.12, 'whoosh-fast-hard', 1, 0.4);
// the blow, and the line holds
hit(CUE.hit, 'cinematic-slam-massive', 1.9, 0.1); hit(CUE.hit, 'impact-heavy-hard', 2, 0.2); hit(CUE.hit, 'boom-drop-strong', 1.8); hit(CUE.hit + 0.01, 'foley-glass-touch', 0.9, 0.4);
A.kick(CUE.hit, { type: 'soft', vel: 1 }); A.tom(CUE.hit, 'A1', { vel: 0.9, decay: 0.4 }); A.bell(CUE.hit, 'D3', { ratio: 1.41, index: 2.2, dur: 3, vel: 0.4, bus: 'lead', verb: 0.6 });
hit(CUE.hit + 0.2, 'pop-large-out', 1.2, 0.3); hit(CUE.hit + 0.24, 'swish-hard', 0.9, 0.2);
CUE.settle.forEach((t, i) => { dot(t, V.th[i], 1, [0.5, 0.3, 0.4][i]); hit(t, 'pop-medium-bubble', 1.2, [0.5, 0.3, 0.4][i], { rate: 1 + i * 0.12 }); hit(t, 'impact-light-soft', 1, 0.4); });
hit(b(32), 'impact-deep-soft', 0.8); [['D5', 0.1], ['A5', -0.3], ['C6', -0.4], ['D6', 0.4], ['F6', 0.3], ['A6', 0.4]].forEach(([n, p], i) => dot(b(32) + i * 0.014, n, 0.45, p));

// ---- the same line, only the dots jump ----------------------------------------------------------------------------------------------------------------------------
const TUNE = [['D5', 'F5', 'G5'], ['D5', 'G5'], ['D6', 'F5'], ['D6', 'F6', 'A6', 'F5']];
hit(CUE.recap[0] - 0.02, 'swish-medium', 0.9); hit(CUE.recap[0] + 0.12, 'swish-soft', 0.8);
CUE.recap.forEach((t, i) => {
  const fast = i > 3; TUNE[i % 4].forEach((n, k) => dot(t + k * (fast ? 0.03 : 0.075), n, fast ? 0.5 : 0.62, 0.4 - k * 0.2));
  hit(t, 'click-snap-firm', 1.1, 0.2); hit(t, 'pop-small-bubble', 1.2, 0.2, { rate: 1 + (i % 4) * 0.1 }); hit(t - 0.03, 'swish-soft', 0.6, i % 2 ? 0.3 : -0.3);
});

// ---- the full stop ---------------------------------------------------------------------------------------------------------------------------------------------------
A.gap(CUE.one + 0.02, CUE.stop - 0.004, { buses: ['drums', 'bass', 'string'], fade: 0.05 });
hit(CUE.one + 0.05, 'whoosh-medium-soft', 1); A.toneSweep(CUE.one, b(1), { from: 'A5', to: 'D5', wave: 'sine', env: 'swell', vel: 0.2, pan: -0.3, verb: 0.3 }); hit(CUE.one + 0.2, 'swish-soft', 0.8); hit(CUE.one + 0.3, 'swish-soft', 0.8, -0.2);
dum(CUE.stop, 1); hit(CUE.stop, 'impact-heavy-soft', 1.1, -0.4); hit(CUE.stop, 'pop-large-bubble', 1.1, -0.4); dot(CUE.stop, 'D5', 1, -0.4); dot(CUE.stop + 0.012, 'A5', 0.5, -0.2); A.sub(CUE.stop, 0.9, 'D1', { vel: 0.7, attack: 0.004, release: 0.9 });
A.bell(CUE.stop, 'D4', { ratio: 3.01, index: 1.2, dur: 2.6, vel: 0.3, bus: 'lead', verb: 0.5 });
[[40, 'D5'], [41, 'D5'], [42, 'D5']].forEach(([p, n], i) => { dot(b(p), n, 0.6 - i * 0.08, -0.4); hit(b(p), 'pop-small-bubble', 0.7, -0.4); A.tom(b(p), 'D2', { vel: 0.4, decay: 0.35 }); });
[[39.5, 'A4'], [39.75, 'Bb4'], [40.25, 'A4'], [40.5, 'G4'], [40.75, 'F4'], [41.25, 'Eb4'], [41.5, 'F4'], [41.75, 'Eb4'], [42.5, 'D4'], [43, 'A3'], [43.5, 'Bb3'], [43.75, 'C#4']].forEach(([p, n], i) => oud(p, n, 0.5, i % 2 ? 0.2 : -0.2));
hit(CUE.leave + 0.3, 'whoosh-fast-medium', 1, -0.2); A.toneSweep(CUE.leave, 0.5, { from: 'D5', to: 'D6', wave: 'sine', env: 'swell', vel: 0.16, pan: -0.3, verb: 0.3 }); hit(CUE.hook2 + 0.08, 'swish-medium', 0.9); hit(CUE.hook2 + 0.26, 'swish-soft', 0.8);

const SEC = [['question', 0], ['بيت', 2], ['house', 6], ['بنت', 10.5], ['girl', 13], ['نبت', 17.5], ['seed', 19.5], ['plant', 21], ['ball', 25], ['blow', 30], ['recap', 34], ['stop', 39]];
A.render(out, { lufs: -14, reverb: 'plate', delay: { beats: 0.75, feedback: 0.26 }, sections: Object.fromEntries(SEC.map(([name, p], i) => [name, [b(p), b(SEC[i + 1]?.[1] ?? 44)]])) });
