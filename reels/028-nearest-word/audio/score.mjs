// Score for «الأقرب، مو الأصح». Written on the same cues as the picture (js/timeline.mjs), around one locked voice take.
// Sound brief: a quiz show played on glass at 110 BPM, F sharp minor. The three right answers all get the SAME two notes
// and the same snap, so the ear is trained too; the fourth answer gets them once more, huge — and it is wrong. Then the
// floor drops to a drone, and every past word rings once as the camera finds it. Inside, the groove opens: a half-time
// kick, an off-beat reese and a wide choir. One hole before the milk, one before the last word (the viewer fills both).
//   node audio/score.mjs [out/music.wav] [--report]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, S, VO, b } from '../js/timeline.mjs';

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

A.init({ duration: DURATION, bpm: BPM, seed: 28 });
A.bus('vo', { gain: 6.5, hp: 85, verb: 0.03 });
A.bus('drums', { gain: -2 });
A.bus('bass', { gain: -11, duck: 0.5, drive: 1.8 });
A.bus('music', { gain: -4, duck: 0.35, verb: 0.3 });
A.bus('lead', { gain: -1.5, verb: 0.3, delay: 0.14 });
A.bus('fx', { gain: -5, verb: 0.2 });
A.bus('sfx', { gain: 10.5, hp: 40 });

// ---- the voice -------------------------------------------------------------------------------------------------------------
for (const [t, p, q] of Object.values(VO)) A.sample(t, 'audio/vo/a.wav', { align: 'start', from: p, dur: q - p, fade: 0.05, fadeIn: p ? 0.02 : 0, bus: 'vo' });
// everything musical steps back under a sentence and comes up between sentences
const LESS = { fast: 3.5, q1: 5, q2: 4, q3: 4, q4: 4, wrong: 1, water: 5, why: 4, near: 2, just: 4 }; // where the bed is thin already, it steps back less
const speech = Object.entries(VO).map(([k, [t, p, q]]) => [t + 0.06, t + (q - p) - 0.12, LESS[k] || 0]).sort((x, y) => x[0] - y[0]);
const under = (g, db) => { const k = [[0, 0]]; for (const [p, q, less] of speech) { const last = k.at(-1); if (p - 0.09 <= last[0]) { k.pop(); } else k.push([p - 0.09, 0]); k.push([p, db + less], [q, db + less], [q + 0.16, 0]); } return k.map(([t, x]) => [t, x + g]); }; // automation replaces the bus gain, so it carries it
for (const [n, d] of [['music', -8], ['lead', -11.5], ['bass', -9], ['drums', -11], ['sfx', -12], ['fx', -8]]) A.automate(n, 'gain', under(A.bus(n).opts.gain, d));

// ---- harmony ------------------------------------------------------------------------------------------------------------------
const H = A.harmony([[0, 'F#m9'], [5.25, 'Dmaj9'], [8.25, 'E6'], [11.1, 'C#7sus4'], [14, 'Dmaj9'], [15.3, 'F#m9'], [22, 'Dmaj7'], [24, 'Bm9'],
  [26.5, 'F#m9'], [30, 'Dmaj9'], [32, 'Bm9'], [34, 'E6'], [35.5, 'C#7sus4'], [37.5, 'F#m9'], [40.25, 'Amaj9']], { oct: 4 });
const pad = (p, q, type, vel, at = 0.12) => A.pad(b(p), b(q - p) + 0.1, A.voiceLead([H.at(p)], 61)[0], { type, attack: at, release: 0.45, vel });
pad(0, 5.25, 'glass', 0.5, 0.03); pad(5.25, 8.25, 'glass', 0.5); pad(8.25, 11.1, 'glass', 0.55); pad(11.1, 13.2, 'glass', 0.6);
pad(14, 15.3, 'warm', 1, 0.01); pad(15.6, 19.4, 'dark', 0.55, 0.4); pad(19.4, 22, 'air', 0.6, 0.6); pad(22, 24, 'air', 0.75); pad(24, 25.7, 'air', 0.8);
pad(26.5, 30, 'strings', 0.8, 0.02); pad(30, 32, 'strings', 0.8); pad(32, 34, 'strings', 0.75); pad(34, 36.2, 'strings', 0.75); pad(37.5, 40.25, 'warm', 1, 0.01); pad(40.25, 45.6, 'glass', 0.95, 0.02);
const choir = (p, q, v, vel) => H.at(p).slice(0, 3).forEach((n, i) => A.vox(b(p), b(q - p), n + 12, { vowel: v, attack: 0.05, release: 0.5, vel: vel * (1 - i * 0.15), pan: (i - 1) * 0.5, bus: 'music', verb: 0.5 }));
choir(14, 15.2, 'a', 0.34); choir(26.5, 30, 'o', 0.24); choir(30, 32, 'o', 0.24); choir(32, 36, 'o', 0.2); choir(37.5, 40.2, 'a', 0.32); choir(40.25, 43, 'o', 0.2);

// ---- the quiz: a small dry kit, a glass question, and the same two notes for every right answer ---------------------------------------
const grid = (p, q, s) => ({ from: b(p), to: b(q), step: b(s) });
const quiz = (p, q, v) => {
  for (const h of A.steps('X..x..x.', grid(p, q, 0.5))) A.kick(h.t, { type: 'tight', vel: 0.75 * v * h.vel });
  for (const h of A.steps('....x.......x..o', grid(p, q, 0.25))) A.snap(h.t, { vel: 0.5 * v * h.vel, pan: 0.15 });
  for (const h of A.steps('..o..xo...o..xo.', { ...grid(p, q, 0.25), humanize: 0.004 })) A.clave(h.t, 'F#5', { vel: 0.16 * v * h.vel, pan: -0.35 });
};
quiz(0, 11, 0.9);
const low = (p, len, v = 0.8, n = null) => { const r = n ?? H.at(p).root; const m = r - 12 < 26 ? r : r - 12; A.sub(b(p), b(len), m, { vel: v, drive: 2, attack: 0.006, release: 0.14 }); };
for (const [p, l] of [[0, 0.9], [1.5, 0.4], [3, 0.9], [4, 0.9], [5.25, 1.1], [7.25, 0.7], [8.25, 1.1], [10, 0.8], [11.1, 1.8]]) low(p, l, 0.7);
const glass = (t, n, vel = 0.7, pan = 0) => { A.pluck(t, n, { type: 'fm', vel, pan, bus: 'lead', dur: 0.9, verb: 0.3 }); A.bell(t, A.note(n) + 12, { ratio: 3.01, index: 0.7, dur: 0.9, vel: vel * 0.15, pan, bus: 'lead', verb: 0.4 }); };
// a question: three notes that lean up and stop
const ask = (t, r) => [['F#5', 0], ['A5', 0.25], ['G#5', 0.5]].forEach(([n, d], i) => glass(t + b(d), A.note(n) + r, 0.38 + i * 0.04, 0.3 - i * 0.2));
ask(0.02, 0); ask(CUE.q2, 0); ask(CUE.q3, 0);
const right = (t, big = 1) => { glass(t, 'C#6', 0.8 * big, -0.2); glass(t + b(0.25), 'F#6', 0.85 * big, 0.2); hit(t, 'pop-medium-out', 1.05); hit(t + b(0.25), 'tone-ding-high', 0.35 * big); hit(t, 'impact-medium-soft', 0.9); A.clap(t, { vel: 0.4 }); };
[CUE.a1, CUE.a2, CUE.a3].forEach((t) => right(t));
// the light runs from word to word: one rush that ends on the frame the word is complete
hit(0.03, 'impact-medium-soft', 1.1); hit(0.02, 'appear-materialise', 0.55);
[CUE.a1, CUE.q2, CUE.a2, CUE.q3, CUE.a3].forEach((t, i) => { hit(t - 0.1, i % 2 ? 'whoosh-fast-soft' : 'whoosh-fast-medium', 1.05, i % 2 ? 0.25 : -0.25); hit(t - 0.03, 'foley-card-slide', 0.5, i % 2 ? -0.2 : 0.2); });
[CUE.q2, CUE.q3].forEach((t) => { hit(t, 'impact-light-firm', 1); hit(t, 'click-snap-medium', 0.7, 0.1); });

// ---- the cow -------------------------------------------------------------------------------------------------------------------
hit(CUE.q4 - 0.1, 'whoosh-medium-medium', 1); hit(CUE.q4, 'impact-deep-firm', 1.1); [['C#5', 0], ['F#5', 0.02], ['G#5', 0.04], ['B5', 0.06]].forEach(([n, d], i) => glass(CUE.q4 + d, n, 0.6, 0.4 - i * 0.25));
A.heartbeat?.(b(12.2), { vel: 0.5 });
A.riser(b(12.3), CUE.hush + b(0.25), { vel: 0.22 });
A.gap(CUE.hush + b(0.2), CUE.milk - 0.02, { buses: ['drums', 'bass', 'music', 'lead', 'fx'], fade: 0.09 });
hit(CUE.milk - 0.01, 'reverse-whoosh-short-strong', 1.15);

// ---- MILK: the trained answer, enormous ------------------------------------------------------------------------------------------------
hit(CUE.milk, 'cinematic-drum-massive', 1.7); hit(CUE.milk, 'boom-hit-strong', 1.5); hit(CUE.milk, 'impact-heavy-firm', 1.5); hit(CUE.milk + 0.01, 'appear-burst', 1.1);
A.kick(CUE.milk, { type: 'deep', vel: 1.1 }); low(14, 1.2, 1, A.note('D2')); A.crash(CUE.milk, { vel: 0.34, dur: 1.6 }); right(CUE.milk, 1.2);
['D5', 'F#5', 'A5', 'C#6', 'E6'].forEach((n, i) => A.pluck(CUE.milk + b(0.5) + i * b(0.125), n, { type: 'harp', vel: 0.4, pan: -0.4 + i * 0.2, bus: 'lead', verb: 0.45 }));
// «غلط»: the blade goes through, and the music falls over
hit(CUE.strike - 0.05, 'whoosh-fast-hard', 1.15, 0.1); hit(CUE.strike + 0.03, 'props-scissors', 0.5); hit(CUE.strike + 0.05, 'impact-medium-hard', 1.2); hit(CUE.strike + 0.05, 'notification-failure-low', 0.75);
A.toneSweep(CUE.strike + 0.04, 0.7, { from: 'C#5', to: 'F#3', wave: 'sine', env: 'decay', vel: 0.3, verb: 0.3 }); low(15.35, 3.6, 0.55, A.note('F#1'));
// typing: one soft key for each letter
const typing = (t, n, dt, v = 0.8) => { for (let i = 0; i < n; i++) hit(t + i * dt, i % 5 === 4 ? 'keyboard-space-soft' : 'keyboard-letter-soft', v * (0.8 + 0.3 * ((i * 7) % 3) / 2), 0.12, { rate: 0.96 + ((i * 5) % 4) * 0.03 }); };
hit(CUE.water + 0.1, 'writing-marker-write', 0.6); glass(CUE.water + b(0.75), 'E5', 0.6, -0.2); hit(CUE.water + b(0.75), 'props-drip', 1.3, -0.1);

// ---- the turn: every past word rings once as the camera finds it ----------------------------------------------------------------------------
hit(CUE.turn + 0.45, 'whoosh-slow-hard', 1.15, -0.2); hit(CUE.turn + 0.5, 'move-zoom-out', 0.6); A.toneSweep(CUE.turn, b(2), { from: 'F#3', to: 'C#4', wave: 'sine', env: 'swell', vel: 0.22, verb: 0.4 });
typing(CUE.why, 14, 0.036, 0.7);
['F#6', 'C#6', 'A5', 'G#5', 'E5', 'C#5', 'B4', 'F#4'].forEach((n, i) => { const t = b(20) + i * b(0.25); A.bell(t, n, { ratio: 3.5, index: 0.9, dur: 1.6, vel: 0.24, pan: 0.6 - i * 0.16, bus: 'lead', verb: 0.55 }); hit(t, 'foley-glass-touch', 0.45, 0.6 - i * 0.16, { rate: 1.1 - i * 0.03 }); });
typing(CUE.near, 13, 0.036, 0.65); typing(CUE.nott + b(0.1), 9, 0.036, 0.65);
// the light runs down the river into milk
hit(CUE.pulse + b(1.05), 'riser-1s-soft', 0.7, -0.2); hit(CUE.pulse + b(1.1), 'impact-deep-soft', 1.1, -0.25); right(CUE.pulse + b(1.1), 0.6); low(22, 1.9, 0.6);
// water, far away: high, alone, with a long tail
A.bell(CUE.nott + 0.04, 'B5', { ratio: 3.01, index: 1.2, dur: 2.4, vel: 0.42, pan: -0.55, bus: 'lead', verb: 0.8 }); hit(CUE.wet, 'props-drip', 1.6, -0.55, { verb: 0.4 }); hit(CUE.wet, 'shimmer-medium-soft', 0.8, -0.5); A.bell(CUE.wet, 'E6', { ratio: 3.01, index: 1, dur: 2, vel: 0.34, pan: -0.55, bus: 'lead', verb: 0.8 }); low(24, 1.6, 0.6);
for (const h of A.steps('x...o...x...o.o.', grid(21.5, 25.6, 0.25))) A.shaker(h.t, { vel: 0.14 * h.vel, pan: 0.3 });

// ---- through the word -------------------------------------------------------------------------------------------------------------------
A.gap(CUE.hush2 + b(0.15), CUE.dive - 0.004, { buses: ['drums', 'bass', 'music', 'lead'], fade: 0.12 });
hit(CUE.dive, 'reverse-whoosh-medium-strong', 1.1);
hit(CUE.dive, 'boom-drop-medium', 1.6); hit(CUE.dive + 0.02, 'cinematic-slam-big', 1.0); hit(CUE.dive + b(0.6), 'whoosh-slow-hard', 1.2, 0.1); A.kick(CUE.dive, { type: 'deep', vel: 1 });
for (let i = 0; i < 8; i++) hit(b(26.98 + i * 0.105), 'whoosh-fast-medium', 0.75, i % 2 ? 0.7 : -0.7, { rate: 0.86 + i * 0.05 }); // eight words go past, left and right
// inside: half-time, wide
const hall = (p, q, v) => {
  for (const h of A.steps('X.....x...x.....', grid(p, q, 0.25))) A.kick(h.t, { type: 'deep', vel: 0.85 * v * h.vel });
  for (const h of A.steps('........X.......', grid(p, q, 0.25))) { A.snare(h.t, { type: 'fat', vel: 0.36 * v }); A.snap(h.t, { vel: 0.45 * v }); }
  for (const h of A.steps('x.oxo.x.oxo.xoxo', { ...grid(p, q, 0.25), humanize: 0.005 })) A.hat(h.t, { vel: 0.13 * v * h.vel, tone: 0.9, metal: 0.3, pan: 0.25 });
};
hall(26.5, 36.2, 1);
for (const [p, q] of [[26.5, 36]]) for (const h of A.steps('X.....x.x..x....', grid(p, q, 0.25))) { const at = h.t / b(1); low(at, h.vel > 0.9 ? 1.3 : 0.45, 0.75 * h.vel); A.reese(h.t, b(h.vel > 0.9 ? 1.2 : 0.4), H.at(at).root, { vel: 0.2 * h.vel, bus: 'bass' }); }
for (let i = 0; i < 17; i++) { const p = 28.2 + i * 0.5; if (p > 36) break; const c = H.at(p); A.pluck(b(p), c[(i * 2) % c.length] + 12, { type: 'harp', vel: 0.26, pan: Math.sin(i * 1.7) * 0.6, bus: 'lead', verb: 0.5 }); }
typing(CUE.ai, 11, 0.036, 0.6); hit(CUE.ai2, 'impact-medium-soft', 1.1); hit(CUE.ai2, 'pop-large-in', 0.8); typing(CUE.err, 9, 0.036, 0.6); typing(CUE.lie, 9, 0.036, 0.6);

// ---- «هو بس…»: the sentence stops, the viewer finishes it ------------------------------------------------------------------------------------
typing(CUE.just, 6, 0.05, 0.8); hit(CUE.comp - 0.02, 'riser-1s-strong', 0.8);
A.gap(b(36.25), CUE.comp - 0.004, { buses: ['drums', 'bass', 'music', 'lead', 'fx'], fade: 0.1 });
hit(CUE.comp, 'cinematic-drum-massive', 1.7); hit(CUE.comp, 'boom-hit-strong', 1.6); hit(CUE.comp, 'impact-heavy-hard', 1.3); hit(CUE.comp + 0.02, 'appear-burst', 1.1);
A.kick(CUE.comp, { type: 'deep', vel: 1.1 }); A.crash(CUE.comp, { vel: 0.36, dur: 2 }); low(37.5, 2.2, 1, A.note('F#1')); right(CUE.comp, 1.2);
['F#5', 'A5', 'C#6', 'E6', 'G#6'].forEach((n, i) => glass(CUE.comp + b(0.75) + i * b(0.25), n, 0.5, -0.4 + i * 0.2));

// ---- the mark ------------------------------------------------------------------------------------------------------------------------------------
hit(CUE.logo - 0.14, 'whoosh-medium-hard', 1.05, 0.1); hit(CUE.logo, 'impact-deep-firm', 1.4); hit(CUE.logo, 'boom-hit-medium', 1.2); hit(CUE.logo + 0.02, 'shimmer-medium-bright', 0.7); A.kick(CUE.logo, { type: 'deep', vel: 0.9 }); low(40.25, 2.4, 0.9, A.note('A1'));
['A4', 'C#5', 'E5', 'G#5', 'B5', 'E6'].forEach((n, i) => A.pluck(CUE.logo + i * b(0.125), n, { type: 'harp', vel: 0.45, pan: -0.5 + i * 0.2, bus: 'lead', verb: 0.5 }));
typing(CUE.tag, 20, 0.036, 0.75);
// the last sound: the two notes of the quiz, at home
glass(CUE.final, 'C#6', 0.75, -0.2); glass(CUE.final + b(0.25), 'A6', 0.7, 0.2); A.bell(CUE.final, 'A4', { ratio: 3.01, index: 1, dur: 2, vel: 0.3, bus: 'lead', verb: 0.5 }); hit(CUE.final, 'impact-medium-soft', 1.1); hit(CUE.final, 'pop-medium-out', 0.9); A.sub(CUE.final, 0.7, 'A1', { vel: 0.6, attack: 0.004, release: 0.7 });

A.render(out, { lufs: -14, reverb: 'hall', delay: { beats: 0.75, feedback: 0.3 }, sections: S, fadeOut: 0.5 });

// ---- is the voice on top? K-weighted loudness of the voice against everything else, in every sentence (dry buses, after gain and ducking)
if (process.argv.includes('--balance')) {
  const names = ['drums', 'bass', 'music', 'lead', 'fx', 'sfx']; const v = A.bus('vo'); const R = 48000;
  for (const [k, [t, p, q]] of Object.entries(VO)) {
    const i0 = Math.floor(t * R), i1 = Math.floor((t + q - p) * R); const cut = (f) => Float32Array.from({ length: i1 - i0 }, (_, i) => f(i0 + i));
    const pad2 = (x) => { const o = new Float32Array(Math.max(x.length, R)); for (let i = 0; i < o.length; i++) o[i] = x[i % x.length]; return o; };
    const lv = A.loudness(pad2(cut((i) => v.L[i])), pad2(cut((i) => v.R[i]))).I; const bed = names.map((n) => A.bus(n));
    const lb = A.loudness(pad2(cut((i) => bed.reduce((a, x) => a + x.L[i], 0))), pad2(cut((i) => bed.reduce((a, x) => a + x.R[i], 0)))).I;
    const each = names.map((n) => `${n} ${(lv - A.loudness(pad2(cut((i) => A.bus(n).L[i])), pad2(cut((i) => A.bus(n).R[i]))).I).toFixed(0)}`).join('  ');
    console.log(`${k.padEnd(6)} voice over the rest ${(lv - lb).toFixed(1)} dB   (${each})`);
  }
}
