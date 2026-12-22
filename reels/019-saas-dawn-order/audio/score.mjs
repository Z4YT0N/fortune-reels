// Score for «طلب الفجر», written on the same CUEs as the picture (js/timeline.mjs).
// Sound brief: a quiet minimal broken beat at 112.5 BPM, never four-on-the-floor. Night is D minor: a clock, a sub, a
// kalimba. The green dot has its own voice, a kalimba note that falls with it, climbs the four ticks and lands on the
// tonic as the zero. One held breath, then the morning opens in F major with the same groove, brighter. The logo is the
// dot's four notes. Every visible move has one recorded hit (sfx-kit, CC0), placed on its sync point.
//   node audio/score.mjs [out/music.wav] [--report]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, S, b } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const LIB = '../../assets/sfx-library/';
const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8'));
const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on `t`. */
const hit = (t, name, vel = 1, pan = 0, o = {}) => {
  const s = ALL.find((x) => x.id === `sfx-kit/${name}`);
  if (!s) throw new Error(`no sound ${name}`);
  const t0 = t - s.sync / (o.rate || 1);
  A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.06, ...o });
};

A.init({ duration: DURATION, bpm: BPM, seed: 19 });
A.bus('drums', { gain: -5 });
A.bus('bass', { gain: -17, duck: 0.6, drive: 2.2 });
A.bus('pick', { gain: -9, duck: 0.35 });
A.bus('music', { gain: -5, duck: 0.3, verb: 0.25 });
A.bus('lead', { gain: -8, verb: 0.24, delay: 0.16 });
A.bus('fx', { gain: -8, verb: 0.2 });
A.bus('sfx', { gain: 9, hp: 45 });

const H = A.harmony([[0, 'Dm9'], [8, 'Dm9'], [12, 'Bbmaj7'], [16, 'Gm9'], [20, 'C7sus4'], [24, 'Dm9'], [26, 'Bbmaj7'],
  [28, 'Fmaj9'], [30, 'Am7'], [32, 'Bbmaj7'], [34, 'C7sus4'], [36, 'Fmaj9'], [38, 'Bbmaj7'], [40, 'C7sus4'], [41, 'Fadd9']], { oct: 4 });

// ---- pads -----------------------------------------------------------------------------------------------------------------------
const spans = H.spans(0, 45);
const voiced = A.voiceLead(spans.map(([, , c]) => c), 60);
spans.forEach(([p, q], i) => A.pad(b(p), b(q - p) + 0.12, voiced[i], { type: p < 28 ? 'dark' : 'air', attack: p === 28 ? 0.02 : 0.25, release: 0.5, vel: p < 8 ? 0.7 : p < 28 ? 0.55 : 0.85 }));
A.automate('music', 'lp', [[0, 500], [b(7.5), 1100], [b(8), 2200], [b(26.5), 3200], [b(27.9), 700], [b(28), 14000]]);

// ---- groove: kick on 1, the "a" of 2, the "and" of 3; a dry rim answers on 2 and 4 ------------------------------------------
const groove = (p, q, bright) => {
  const from = b(p); const to = b(q);
  for (const h of A.steps('X......x..X.....', { from, to })) A.kick(h.t, { type: 'soft', vel: 0.95 * h.vel });
  for (const h of A.steps('....X.......X...', { from, to })) { A.snare(h.t, { type: 'tight', vel: 0.4 }); if (bright) A.clap(h.t, { vel: 0.3 }); else A.rim(h.t, { vel: 0.4 }); }
  for (const h of A.steps('x.oxo.xox.oxo.xo', { from, to, swing: 0.12, humanize: 0.004 })) A.hat(h.t, { vel: (bright ? 0.2 : 0.14) * h.vel, tone: bright ? 1.1 : 0.85, pan: h.i % 2 ? 0.3 : -0.3 });
  for (const h of A.steps('..o...o...o...o.', { from, to })) A.shaker(h.t, { vel: 0.22, pan: 0.15 });
  for (const h of A.steps('X......x..X..o..', { from, to })) {
    const r = H.at(h.t / b(1)).root;
    A.sub(h.t, b(h.vel > 0.9 ? 0.85 : 0.4), r - 12 < 26 ? r : r - 12, { vel: 0.8 * h.vel, drive: 2, attack: 0.004, release: 0.12 });
    A.houseBass(h.t, b(0.3), r, { vel: 0.6 * h.vel, bright: bright ? 0.8 : 0.5, bus: 'pick' }); // the same line where a phone can hear it
  }
};
for (const h of A.steps('X.......x.......', { from: b(4), to: b(8) })) A.kick(h.t, { type: 'soft', vel: 0.7 * h.vel });
for (const h of A.steps('..o.x.o...o.x.o.', { from: b(4), to: b(8), swing: 0.12 })) A.hat(h.t, { vel: 0.12 * h.vel, tone: 0.8 });
groove(8, 27, false);
groove(28, 41, true);

// a five-note kalimba figure that leaves room for the hits; the morning plays it an octave up on a brighter key
const fig = (p, q, oct, vel) => {
  for (const h of A.steps('..x..x....x.x...', { from: b(p), to: b(q), swing: 0.12 })) {
    const c = H.at(h.t / b(1)).map((n) => n); const n = c[[1, 2, 3, 0, 2][(h.i * 7 + h.bar * 3) % 5] % c.length];
    A.pluck(h.t, n + 12 * oct, { type: 'marimba', vel: vel * h.vel, pan: h.i % 2 ? 0.35 : -0.35, bus: 'lead' });
  }
};
fig(8, 27, 0, 0.4);
fig(28, 41, 1, 0.42);
for (const h of A.steps('x...x...', { from: b(28), to: b(41) })) A.keys(h.t + b(0.5), b(0.35), H.at(h.t / b(1)), { type: 'ep', vel: 0.34 });

// ---- the dot's voice ----------------------------------------------------------------------------------------------------------------
const dot = (t, n, vel = 0.8, pan = 0) => { A.pluck(t, n, { type: 'kalimba', vel, pan, bus: 'lead', verb: 0.35 }); A.pluck(t, A.note(n) + 12, { type: 'kalimba', vel: vel * 0.25, pan, bus: 'lead', verb: 0.4 }); };
dot(CUE.lit, 'A5', 0.7, 0.4);
A.toneSweep(CUE.drop, CUE.land - CUE.drop, { from: 'A5', to: 'D4', wave: 'sine', env: 'swell', vel: 0.22, pan: 0.4, verb: 0.3 });
dot(CUE.land, 'D5', 0.9, 0.4);
dot(CUE.pill, 'A5', 0.7, 0.2); dot(CUE.pill + b(0.25), 'D6', 0.7, 0.1);
dot(CUE.accept, 'F5', 0.7, -0.3); dot(CUE.accept + b(0.25), 'A5', 0.7, -0.3);
dot(CUE.pick + 0.33, 'D6', 0.6, -0.1); dot(CUE.pick + b(0.5) + 0.33, 'C6', 0.6, -0.1);
dot(CUE.arrive, 'G5', 0.8, -0.4);
['D5', 'F5', 'A5', 'C6'].forEach((n, i) => dot(CUE.hop[i], n, 0.85, 0.3)); dot(CUE.zero, 'D6', 1, 0.2);

// ---- recorded hits, one per visible move ------------------------------------------------------------------------------------------------
hit(0.0, 'mechanical-switch-heavy', 0.9); hit(b(0.5), 'mechanical-switch-light', 0.8, 0.1);
hit(CUE.tick, 'mechanical-latch-heavy', 1.1); hit(CUE.tick, 'impact-deep-soft', 0.8); hit(CUE.tick + 0.03, 'click-toggle-on-firm', 0.8, 0.2); hit(CUE.tick + 0.06, 'click-toggle-on-firm', 0.8, 0.4);
hit(CUE.dawn + 0.05, 'swish-soft', 0.8);
hit(CUE.lit, 'pop-small-bubble', 1, 0.4);
hit(CUE.land, 'impact-light-soft', 1.2, 0.4); hit(CUE.land, 'pop-large-out', 0.8, 0.4); hit(CUE.land + 0.2, 'whoosh-medium-soft', 0.8, 0);
hit(CUE.pill, 'notification-message-in-clear', 0.9, 0.1); hit(CUE.pill, 'phone-vibrate-table', 0.9, 0.1); hit(CUE.pill + 0.05, 'transform-stretch', 0.6, -0.1);
hit(CUE.order + 0.04, 'swipe-medium-firm', 0.9, 0.2); hit(CUE.order + b(0.25) + 0.04, 'impact-medium-soft', 0.8, -0.1);
hit(CUE.asleep + 0.04, 'swipe-medium-soft', 1, 0.2); hit(CUE.asleep + b(0.25) + 0.04, 'impact-deep-soft', 0.8, -0.1);
hit(CUE.card + 0.02, 'whoosh-medium-medium', 0.9); hit(CUE.card + 0.12, 'foley-card-slide', 1, 0.1);
[0.16, 0.24, 0.32].forEach((d, i) => hit(CUE.card + d, 'foley-card-touch', 0.7, 0.3 - i * 0.3));
hit(CUE.accept, 'click-snap-firm', 0.9, -0.3); hit(CUE.accept + 0.02, 'notification-success-soft', 0.6, -0.2); hit(CUE.accept + 0.06, 'swipe-medium-firm', 0.8, 0.1);
hit(CUE.invoice + 0.02, 'whoosh-fast-medium', 1); hit(CUE.invoice + 0.05, 'foley-paper-slide', 1.2);
CUE.print.forEach((t, i) => { hit(t, 'mechanical-switch-light', 1.1, i % 2 ? 0.15 : -0.15); hit(t, 'foley-paper-touch', 0.55, 0, { rate: 1 + i * 0.05 }); });
hit(CUE.qr, 'data-chart-reveal', 0.8); hit(CUE.qr + 0.12, 'digital-process-subtle', 0.8);
hit(CUE.qr + 0.38, 'digital-blip-clear', 0.7);
hit(CUE.stock + 0.02, 'whoosh-medium-medium', 0.9); [0.24, 0.32, 0.4, 0.48].forEach((d, i) => hit(CUE.stock + d, 'foley-wood-touch', 0.7 + i * 0.06, -0.3 + i * 0.2, { rate: 1.15 - i * 0.05 }));
[0, 1].forEach((i) => { const t = CUE.pick + i * b(0.5); hit(t - b(0.5), 'click-toggle-on-firm', 0.8, 0.1); hit(t + 0.02, 'swish-medium', 0.8, -0.1); hit(t + 0.33, 'pop-medium-in', 1.1, -0.2); hit(t + 0.05, 'data-number-land', 0.6, -0.5); });
hit(CUE.map + 0.02, 'whoosh-medium-medium', 0.9); hit(CUE.map + 0.12, 'pop-medium-bubble', 0.9, 0.4);
hit(CUE.map + b(0.5), 'data-progress-short', 0.9, 0); hit(CUE.map + b(0.75) + 0.04, 'swipe-medium-firm', 0.8);
hit(CUE.arrive, 'pop-large-bubble', 1, -0.4); hit(CUE.arrive, 'impact-light-soft', 1, -0.4); hit(CUE.arrive + 0.05, 'swish-soft', 0.7, 0);
hit(CUE.recap + 0.02, 'whoosh-fast-medium', 1);
CUE.hop.forEach((t, i) => { hit(t, 'click-snap-firm', 0.8, 0.3); hit(t, 'pop-small-bubble', 1.2, 0.3, { rate: 1 + i * 0.12 }); });
hit(CUE.zero - 0.08, 'whoosh-fast-medium', 0.9, 0.2); hit(CUE.zero, 'impact-heavy-soft', 1.1, 0.1); hit(CUE.zero, 'pop-large-out', 1, 0.2);

// ---- the held breath, then morning ----------------------------------------------------------------------------------------------------------
A.gap(CUE.hole, CUE.flood - 0.01, { buses: ['drums', 'bass', 'music'], fade: 0.08 });
hit(CUE.flood, 'reverse-whoosh-medium-strong', 1);
hit(CUE.hole, 'mechanical-switch-light', 0.9, 0.2); hit(CUE.hole + b(0.5), 'mechanical-switch-light', 0.9, 0.2);
hit(CUE.flood, 'boom-hit-medium', 1.1); hit(CUE.flood, 'appear-burst', 0.9); hit(CUE.flood + 0.16, 'whoosh-slow-medium', 0.8);
A.crash(CUE.flood, { vel: 0.32, dur: 2.2 });
A.bell(CUE.flood, 'F5', { ratio: 3.01, index: 1.4, dur: 2.4, vel: 0.35, bus: 'lead', verb: 0.5 });
[0.18, 0.3, 0.42, 0.56].forEach((d, i) => hit(CUE.flood + d, 'click-rocker-firm', 0.8, -0.3 + i * 0.2));
hit(CUE.eight, 'mechanical-latch-heavy', 1.1); hit(CUE.eight, 'impact-medium-soft', 1);
hit(CUE.morning + 0.05, 'swish-soft', 0.9, 0.2); hit(CUE.morning + b(0.5) + 0.05, 'swish-soft', 0.9, -0.2); hit(CUE.morning, 'shimmer-short-soft', 0.9);
const L2 = CUE.drop2 + b(0.42);
dot(CUE.drop2 - b(0.25), 'C6', 0.7, 0.4); hit(CUE.drop2 - b(0.25), 'pop-small-bubble', 1, 0.4);
hit(L2, 'impact-heavy-soft', 1, 0.4); hit(L2, 'foley-wood-touch', 1, 0.3); dot(L2, 'F5', 0.9, 0.4); hit(L2 + 0.16, 'faller-1s-soft', 0.6, 0);
hit(CUE.pill2, 'notification-success-warm', 0.9, 0.1); hit(CUE.pill2 + 0.05, 'transform-stretch', 0.6, -0.1); dot(CUE.pill2, 'C6', 0.7, 0.2); dot(CUE.pill2 + b(0.25), 'F6', 0.6, 0.1);
[0, 1, 2].forEach((i) => hit(CUE.done + i * b(0.25) + 0.04, 'swipe-fast-firm', 0.8, 0.3 - i * 0.3));

// ---- the logo: the dot's four notes in F ---------------------------------------------------------------------------------------------------------
hit(CUE.fold + 0.14, 'zip-in-medium', 1); A.gap(CUE.fold + 0.12, CUE.logo - 0.01, { buses: ['drums', 'bass', 'music'], fade: 0.05 });
hit(CUE.logo, 'impact-deep-firm', 0.9); hit(CUE.logo, 'pop-large-out', 1); hit(CUE.logo + 0.02, 'shimmer-medium-soft', 0.9);
['F5', 'A5', 'C6', 'F6'].forEach((n, i) => { dot(CUE.logo + i * b(0.25), n, 0.95, -0.2 + i * 0.13); A.bell(CUE.logo + i * b(0.25), n, { ratio: 3.01, index: 1.1, dur: 1.8, vel: 0.22, bus: 'lead', verb: 0.45 }); });
hit(CUE.word + 0.1, 'whoosh-medium-soft', 0.9, 0.2);
hit(CUE.tag + 0.06, 'swish-soft', 0.8, 0.1); hit(CUE.tag2 + 0.06, 'swish-soft', 0.8, -0.1);
hit(CUE.url + 0.03, 'click-tap-firm', 1); hit(CUE.phone + 0.03, 'click-tap-firm', 1);
// the full stop
hit(CUE.final - b(1) + 0.03, 'pop-small-out', 1, -0.3);
A.toneSweep(CUE.final - b(0.5), b(0.5), { from: 'C6', to: 'F5', wave: 'sine', env: 'swell', vel: 0.16, pan: -0.3, verb: 0.3 });
A.kick(CUE.final, { type: 'soft', vel: 0.9 }); hit(CUE.final, 'impact-medium-soft', 1.1, -0.3); hit(CUE.final, 'boom-hit-soft', 0.9);
dot(CUE.final, 'F5', 1, -0.3); dot(CUE.final + 0.012, 'C6', 0.6, 0.2); A.sub(CUE.final, 0.7, 'F1', { vel: 0.7, attack: 0.004, release: 0.9 });
A.bell(CUE.final, 'F4', { ratio: 3.01, index: 1.2, dur: 2.2, vel: 0.35, bus: 'lead', verb: 0.5 });

A.render(out, { lufs: -14, reverb: 'plate', delay: { beats: 0.75, feedback: 0.28 }, sections: S });
