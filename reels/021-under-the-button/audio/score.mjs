// Score for «تحت الزر», written on the same CUEs as the picture (js/timeline.mjs).
// Sound brief: the machine is heard from the inside. A light question, one hit, and the music stops with the clock:
// only a low drone and glass stay in the air. Every sheet the dot falls to adds one part of the groove (kick and sub,
// then hats, then the code played as a melody, then chords). The way back is one climb, the sheets clap shut on the
// beat, and the light opens in G major. The same trip at its real speed is all of those sounds inside 0.80 s.
// The dot's voice is a kalimba. Every visible move has one recorded hit (sfx-kit, CC0) on its sync point.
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

A.init({ duration: DURATION, bpm: BPM, seed: 21 });
A.bus('drums', { gain: -5 });
A.bus('bass', { gain: -17, duck: 0.6, drive: 2.2 });
A.bus('pick', { gain: -9, duck: 0.35 });
A.bus('music', { gain: -5, duck: 0.3, verb: 0.25 });
A.bus('lead', { gain: -8, verb: 0.24, delay: 0.16 });
A.bus('fx', { gain: -8, verb: 0.2 });
A.bus('sfx', { gain: 9, hp: 45 });

const H = A.harmony([[0, 'Em9'], [2, 'Em9'], [8, 'Em9'], [12, 'Cmaj7'], [16, 'Am9'], [20, 'D7sus4'], [24, 'Em9'], [25, 'Cmaj7'], [26, 'D7sus4'],
  [27, 'Gmaj9'], [29, 'D7sus4'], [30, 'Em9'], [31.5, 'Cmaj7'], [33, 'Am7'], [34, 'D7sus4'], [35.5, 'Cmaj7'], [37.25, 'Gmaj9'], [38.25, 'Cmaj7'], [39.4, 'D7sus4'], [40.25, 'Gadd9']], { oct: 4 });

// ---- pads -----------------------------------------------------------------------------------------------------------------------
const spans = H.spans(0, 44);
const voiced = A.voiceLead(spans.map(([, , c]) => c), 60);
spans.forEach(([p, q], i) => A.pad(b(p), b(q - p) + 0.12, voiced[i], { type: p < 27 ? 'dark' : 'air', attack: p === 27 || p === 37.25 ? 0.02 : 0.25, release: 0.5, vel: p < 2 ? 0.6 : p < 8 ? 0.4 : p < 20 ? 0.5 : p < 27 ? 0.7 : 0.85 }));
A.automate('music', 'lp', [[0, 2600], [b(1.95), 5200], [b(2.05), 320], [b(4.9), 420], [b(5.3), 900], [b(12), 1500], [b(20), 3400], [b(24), 2400], [b(26.9), 9000], [b(27), 14000]]);

// ---- groove: it is built one sheet at a time -----------------------------------------------------------------------------------------
const kicks = (p, q, v = 1) => { for (const h of A.steps('X..x......X..x..', { from: b(p), to: b(q) })) A.kick(h.t, { type: 'soft', vel: 0.95 * v * h.vel }); };
const lows = (p, q, bright) => {
  for (const h of A.steps('X..x......X..x..', { from: b(p), to: b(q) })) {
    const r = H.at(h.t / b(1)).root;
    A.sub(h.t, b(h.vel > 0.9 ? 0.85 : 0.4), r - 12 < 26 ? r : r - 12, { vel: 0.8 * h.vel, drive: 2, attack: 0.004, release: 0.12 });
    A.houseBass(h.t, b(0.3), r, { vel: 0.6 * h.vel, bright: bright ? 0.8 : 0.5, bus: 'pick' });
  }
};
const hats = (p, q, bright) => {
  for (const h of A.steps('x.oxo.xox.oxo.xo', { from: b(p), to: b(q), swing: 0.12, humanize: 0.004 })) A.hat(h.t, { vel: (bright ? 0.2 : 0.14) * h.vel, tone: bright ? 1.1 : 0.85, pan: h.i % 2 ? 0.3 : -0.3 });
  for (const h of A.steps('..o...o...o...o.', { from: b(p), to: b(q) })) A.shaker(h.t, { vel: 0.2, pan: 0.15 });
};
const backs = (p, q, bright) => { for (const h of A.steps('....X.......X...', { from: b(p), to: b(q) })) { A.snare(h.t, { type: 'tight', vel: 0.4 }); if (bright) A.clap(h.t, { vel: 0.3 }); else A.rim(h.t, { vel: 0.4 }); } };
const fig = (p, q, oct, vel) => { for (const h of A.steps('x..x..x...x..x..', { from: b(p), to: b(q), swing: 0.12 })) { const c = H.at(h.t / b(1)); const n = c[[1, 2, 3, 0, 2][(h.i * 7 + h.bar * 3) % 5] % c.length]; A.pluck(h.t, n + 12 * oct, { type: 'marimba', vel: vel * h.vel, pan: h.i % 2 ? 0.35 : -0.35, bus: 'lead' }); } };
// the question: a small light figure that is cut off
for (const h of A.steps('x..x..x.x..x....', { from: 0, to: b(1.9) })) A.pluck(h.t, H.at(0)[h.i % 4] + 12, { type: 'marimba', vel: 0.42 * h.vel, pan: h.i % 2 ? 0.3 : -0.3, bus: 'lead' });
A.kick(0, { type: 'soft', vel: 0.8 }); A.kick(b(1), { type: 'soft', vel: 0.6 }); for (const h of A.steps('..o.x.o.', { from: 0, to: b(1.9), swing: 0.12 })) A.hat(h.t, { vel: 0.13 * h.vel, tone: 0.9 });
kicks(8, 24); lows(8, 24, false); // sheet 1
hats(12, 24, false); fig(12, 16, 0, 0.36); // sheet 2
backs(16, 24, false); // sheet 3
fig(20, 24, 0, 0.42); for (const h of A.steps('x...x...', { from: b(20), to: b(24) })) A.keys(h.t + b(0.5), b(0.35), H.at(h.t / b(1)), { type: 'ep', vel: 0.3 }); // sheet 4
for (let i = 0; i < 9; i++) A.snare(b(24 + i * 0.25), { type: 'tight', vel: 0.12 + 0.03 * i }); // the climb
kicks(27, 30); lows(27, 30, true); hats(27, 29.75, true); backs(27, 29.75, true); fig(27, 29.5, 1, 0.42);
kicks(32, 35); lows(32, 35, true); hats(32, 35, true); backs(32, 35, true); fig(32, 35, 1, 0.4);
kicks(37.25, 40.25, 0.9); lows(37.25, 40.25, true); hats(37.25, 40.25, true); fig(37.25, 40.25, 1, 0.36);
for (const [p, q] of [[27, 29.5], [32, 35], [37.25, 40.25]]) for (const h of A.steps('x...x...', { from: b(p), to: b(q) })) A.keys(h.t + b(0.5), b(0.35), H.at(h.t / b(1)), { type: 'ep', vel: 0.32 });

// ---- the dot's voice ----------------------------------------------------------------------------------------------------------------
const dot = (t, n, vel = 0.8, pan = 0) => { A.pluck(t, n, { type: 'kalimba', vel, pan, bus: 'lead', verb: 0.35 }); A.pluck(t, A.note(n) + 12, { type: 'kalimba', vel: vel * 0.25, pan, bus: 'lead', verb: 0.4 }); };
const fall = (t, z, from, to, vel = 0.2, pan = 0) => A.toneSweep(t, z - t, { from, to, wave: 'sine', env: 'swell', vel, pan, verb: 0.3 });

// ---- the press: everything stops ------------------------------------------------------------------------------------------------------------
hit(0.02, 'swish-soft', 0.7, 0); hit(CUE.swoop, 'pop-small-out', 0.8, 0.4);
fall(CUE.swoop, CUE.press, 'E5', 'B5', 0.16, 0.3); hit(CUE.press - 0.02, 'whoosh-fast-medium', 1, 0.2);
A.gap(CUE.press + 0.04, CUE.open - 0.02, { buses: ['drums', 'bass', 'pick'], fade: 0.03 });
hit(CUE.press, 'click-button-firm', 1.2); hit(CUE.press, 'impact-deep-hard', 1.1); hit(CUE.press, 'boom-hit-strong', 0.9); hit(CUE.press + 0.01, 'appear-burst', 0.8);
dot(CUE.press, 'B5', 0.9); dot(CUE.press + 0.012, 'E5', 0.7);
hit(CUE.press + 0.1, 'digital-power-down', 0.9); fall(CUE.press + 0.06, CUE.press + 0.75, 'E4', 'E2', 0.34); // the tape stops
hit(CUE.press + 0.34, 'shimmer-long-soft', 0.7, 0.2, { rate: 0.7 }); hit(CUE.press + 0.9, 'foley-glass-touch', 0.6, -0.4, { rate: 0.8 }); hit(CUE.press + 1.3, 'foley-glass-touch', 0.5, 0.45, { rate: 0.7 });
A.sub(CUE.press + 0.2, b(2.6), 'E1', { vel: 0.5, attack: 0.3, release: 0.4 });
[b(2.5), b(3.25), b(4.25)].forEach((t, i) => hit(t, 'time-clock', [0.9, 0.7, 0.5][i], 0.25 - i * 0.2, { rate: 0.8 - i * 0.12, dur: 0.12 }));
hit(CUE.stop + 0.05, 'swish-soft', 0.9, 0.1); hit(CUE.stop + b(0.25) + 0.04, 'impact-deep-soft', 0.8, -0.1);

// ---- the button opens -------------------------------------------------------------------------------------------------------------------------
hit(CUE.open, 'reverse-whoosh-medium-strong', 0.9); hit(CUE.open + 0.01, 'mechanical-latch-heavy', 1.2); hit(CUE.open + 0.02, 'whoosh-slow-medium', 0.9); hit(CUE.open, 'impact-heavy-soft', 1);
[1, 2, 3, 4].forEach((k) => { hit(CUE.open + 0.09 + k * 0.075, 'foley-card-slide', 1.1, 0.5 - k * 0.2, { rate: 1.15 - k * 0.09 }); hit(CUE.open + 0.16 + k * 0.075, 'impact-light-soft', 0.6, 0.5 - k * 0.2, { rate: 1.2 - k * 0.1 }); dot(CUE.open + 0.16 + k * 0.075, ['B5', 'G5', 'E5', 'B4'][k - 1], 0.5, 0.5 - k * 0.2); });
A.pad(CUE.open, b(3), H.at(8), { type: 'dark', attack: 0.4, release: 0.3, vel: 0.5 });

// ---- 1: the lock ----------------------------------------------------------------------------------------------------------------------------------
hit(CUE.drop1, 'pop-medium-out', 1); hit(CUE.drop1 + 0.12, 'whoosh-medium-medium', 0.9); fall(CUE.drop1, CUE.land1, 'B5', 'E4', 0.22);
hit(CUE.land1, 'impact-medium-soft', 1.1); hit(CUE.land1, 'pop-large-in', 0.9); dot(CUE.land1, 'E5', 0.9);
hit(CUE.shut, 'mechanical-lock-heavy', 1.4); hit(CUE.shut, 'impact-medium-firm', 0.8); hit(CUE.shut + 0.1, 'digital-scramble', 0.7, 0.1);
[0.12, 0.17, 0.22, 0.27, 0.32, 0.37].forEach((d, i) => hit(CUE.shut + d, 'click-tap-medium', 0.6, (i % 2 ? 0.5 : -0.5) * (0.5 + i * 0.1), { rate: 1.1 + i * 0.05 }));
hit(CUE.shut + 0.1, 'swipe-medium-soft', 0.8, 0.2); dot(CUE.shut + b(0.25), 'B5', 0.6, 0.2);
// ---- 2: who you are -------------------------------------------------------------------------------------------------------------------------------
hit(CUE.drop2, 'pop-medium-in', 1); hit(CUE.drop2 + 0.12, 'whoosh-medium-medium', 0.9); fall(CUE.drop2, CUE.land2, 'G5', 'C4', 0.22);
hit(CUE.land2, 'impact-medium-soft', 1.1); hit(CUE.land2, 'foley-plastic-touch', 0.9); dot(CUE.land2, 'G5', 0.9);
hit(CUE.scan + 0.12, 'digital-scan-clear', 1.1); hit(CUE.scan + 0.14, 'swipe-medium-soft', 0.8, 0.2); hit(CUE.scan + 0.62, 'notification-success-soft', 0.8); dot(CUE.scan + 0.62, 'B5', 0.7); dot(CUE.scan + 0.62 + b(0.25), 'E6', 0.6);
// ---- 3: the code is played ---------------------------------------------------------------------------------------------------------------------------
hit(CUE.drop3, 'pop-medium-in', 1); hit(CUE.drop3 + 0.12, 'whoosh-medium-medium', 0.9); fall(CUE.drop3, CUE.land3, 'E5', 'A3', 0.22);
hit(CUE.land3, 'impact-medium-soft', 0.9);
CUE.keys.forEach((t, i) => { hit(t, i === 5 ? 'keyboard-return-firm' : 'keyboard-space-firm', 1.3, 0.25 - (i % 3) * 0.2); hit(t, 'click-snap-firm', 0.5, 0.2, { rate: 1 + i * 0.04 }); dot(t, ['A4', 'C5', 'E5', 'G5', 'B5', 'E6'][i], 0.95, 0.2); });
hit(CUE.keys[1] + 0.05, 'swipe-medium-soft', 0.7, 0.2);
// ---- 4: all of it is kept -----------------------------------------------------------------------------------------------------------------------------
hit(CUE.drop4, 'pop-medium-in', 1); hit(CUE.drop4 + 0.12, 'whoosh-medium-medium', 0.9); fall(CUE.drop4, CUE.land4, 'E6', 'D4', 0.22);
hit(CUE.land4, 'impact-heavy-soft', 1.1); hit(CUE.land4, 'foley-wood-touch', 1); dot(CUE.land4, 'D5', 0.9);
hit(CUE.save + 0.1, 'data-chart-reveal', 1); hit(CUE.save + 0.02, 'transform-grow', 0.8); [0.08, 0.15, 0.22, 0.29, 0.36, 0.43].forEach((d, i) => hit(CUE.save + d, 'foley-wood-touch', 0.75 - i * 0.06, (i % 2 ? 1 : -1) * (0.15 + i * 0.1), { rate: 0.9 + i * 0.07 }));
hit(CUE.save + 0.16, 'swipe-medium-soft', 0.8, 0.2); dot(CUE.save, 'A5', 0.7);
hit(CUE.flush, 'mechanical-latch-heavy', 1.2); hit(CUE.flush + 0.02, 'impact-medium-soft', 1); [0.07, 0.13, 0.19, 0.25].forEach((d, i) => hit(CUE.flush + d, 'click-snap-medium', 0.7 - i * 0.08, (i % 2 ? 0.5 : -0.5), { rate: 1 + i * 0.06 })); dot(CUE.flush, 'D6', 0.7);

// ---- the way back ------------------------------------------------------------------------------------------------------------------------------------------
hit(CUE.rise - 0.1, 'whoosh-slow-medium', 0.9); hit(CUE.rise, 'pop-large-out', 1.1); hit(CUE.pass[3], 'riser-1s-strong', 0.8);
A.toneSweep(CUE.rise, CUE.pass[3] - CUE.rise, { from: 'E3', to: 'E6', wave: 'sine', env: 'swell', vel: 0.2, verb: 0.3 });
CUE.pass.forEach((t, i) => { hit(t, 'pop-medium-bubble', 1.1, 0.1, { rate: 1 + i * 0.12 }); hit(t, 'click-snap-firm', 0.7); dot(t, ['E5', 'G5', 'B5', 'D6'][i], 0.95); });
hit(CUE.pass[3], 'impact-medium-firm', 0.9);
CUE.clap.slice(0, 3).forEach((t, i) => { hit(t, 'foley-wood-touch', 1.4, 0.2 - i * 0.2, { rate: 0.95 + i * 0.1 }); hit(t, 'impact-medium-hard', 0.75 + i * 0.1, 0, { rate: 0.95 + i * 0.08 }); hit(t, 'props-book-close', 0.7, 0, { rate: 1.05 + i * 0.1 }); });

// ---- light -------------------------------------------------------------------------------------------------------------------------------------------------------
A.gap(CUE.clap[2] + 0.06, CUE.done - 0.005, { buses: ['drums', 'bass', 'music'], fade: 0.03 });
hit(CUE.done, 'boom-hit-medium', 1.1); hit(CUE.done, 'impact-deep-firm', 1); hit(CUE.done, 'props-book-close', 0.8); hit(CUE.done + 0.02, 'appear-burst', 0.8); hit(CUE.done + 0.06, 'notification-success-warm', 0.9);
A.crash(CUE.done, { vel: 0.32, dur: 2 }); A.bell(CUE.done, 'G5', { ratio: 3.01, index: 1.4, dur: 2.2, vel: 0.35, bus: 'lead', verb: 0.5 }); dot(CUE.done, 'G5', 0.9, 0.2); dot(CUE.done + b(0.25), 'D6', 0.7, 0.2);
hit(CUE.speed + 0.05, 'swipe-medium-firm', 0.8, 0.2); hit(CUE.speed + b(0.25) + 0.05, 'swipe-medium-firm', 0.8, -0.1);
hit(CUE.reset, 'pop-small-out', 1, 0.2); hit(CUE.reset + 0.06, 'mechanical-switch-heavy', 1.1); fall(CUE.reset + 0.1, CUE.press2, 'G5', 'D6', 0.12);

// ---- real speed: the whole trip in 0.80 s ---------------------------------------------------------------------------------------------------------------------------
A.gap(CUE.press2 - 0.12, CUE.press2 - 0.005, { buses: ['drums', 'bass', 'music'], fade: 0.04 });
hit(CUE.press2, 'click-button-firm', 1.2); hit(CUE.press2, 'impact-deep-hard', 0.9); hit(CUE.press2 + 0.1, 'whoosh-fast-hard', 1); A.kick(CUE.press2, { type: 'soft', vel: 1 });
['B5', 'G5', 'E5', 'B4', 'D5', 'E5', 'G5', 'B5', 'D6'].forEach((n, i) => { const t = CUE.press2 + 0.09 + i * 0.075; dot(t, n, 0.75, (i % 2 ? 0.3 : -0.3)); hit(t, i < 4 ? 'foley-card-touch' : 'click-snap-medium', 0.8, i % 2 ? 0.3 : -0.3, { rate: 1 + i * 0.03 }); });
hit(CUE.press2 + 0.4, 'digital-process-subtle', 0.7); hit(CUE.back2 - 0.06, 'zip-in-hard', 0.9);
hit(CUE.back2, 'impact-medium-hard', 1); hit(CUE.back2, 'props-book-close', 0.9); hit(CUE.back2 + 0.03, 'notification-success-clear', 0.9); dot(CUE.back2, 'G6', 0.8, 0.2); A.kick(CUE.back2, { type: 'soft', vel: 1 }); A.sub(CUE.back2, b(0.4), 'C2', { vel: 0.7 });
hit(CUE.big + 0.02, 'whoosh-medium-medium', 0.9); hit(CUE.big + 0.16, 'data-number-land', 1.1); hit(CUE.big + 0.16, 'impact-deep-firm', 0.9);

// ---- the dot draws the mark and writes the line ------------------------------------------------------------------------------------------------------------------------
hit(CUE.fold + 0.2, 'zip-in-medium', 1); A.gap(CUE.fold + 0.18, CUE.draw, { buses: ['drums', 'bass'], fade: 0.05 });
hit(CUE.draw, 'pop-small-out', 1); hit(CUE.draw + 0.05, 'writing-marker-draw', 0.9, 0, { rate: 0.9 });
const D = CUE.word - CUE.draw; ['G4', 'B4', 'D5', 'G5', 'B5', 'D6'].forEach((n, i) => { const t = CUE.draw + (D * (i + 0.4)) / 6; dot(t, n, 0.6 + i * 0.05, [-0.1, 0.1, -0.2, -0.3, 0.2, 0.1][i]); });
A.toneSweep(CUE.draw, D, { from: 'G4', to: 'G5', wave: 'sine', env: 'swell', vel: 0.14, verb: 0.35 }); hit(CUE.word, 'reverse-whoosh-short-strong', 0.8);
hit(CUE.word, 'impact-deep-firm', 1); hit(CUE.word + 0.02, 'shimmer-medium-soft', 0.9); hit(CUE.word + 0.16, 'whoosh-medium-soft', 0.9, 0.2);
['G5', 'B5', 'D6', 'G6'].forEach((n, i) => A.bell(CUE.word + i * b(0.25), n, { ratio: 3.01, index: 1.1, dur: 1.8, vel: 0.24, bus: 'lead', verb: 0.45 }));
hit(CUE.tag + 0.1, 'writing-highlighter', 0.9, 0.1); hit(CUE.tag2 + 0.1, 'writing-highlighter', 0.9, 0.1); hit(CUE.tag2 - b(0.2), 'swish-soft', 0.8, 0);
dot(CUE.tag, 'E5', 0.7, 0.3); dot(CUE.tag2, 'A5', 0.7, 0.3);
A.kick(CUE.final, { type: 'soft', vel: 0.9 }); hit(CUE.final, 'impact-medium-soft', 1.1, -0.3); hit(CUE.final, 'boom-hit-soft', 0.9); hit(CUE.final, 'pop-small-in', 0.9, -0.3);
dot(CUE.final, 'G5', 1, -0.3); dot(CUE.final + 0.012, 'D6', 0.6, 0.2); A.sub(CUE.final, 0.8, 'G1', { vel: 0.7, attack: 0.004, release: 0.9 });
A.bell(CUE.final, 'G4', { ratio: 3.01, index: 1.2, dur: 2.2, vel: 0.35, bus: 'lead', verb: 0.5 });

A.render(out, { lufs: -14, reverb: 'plate', delay: { beats: 0.75, feedback: 0.28 }, sections: S });
