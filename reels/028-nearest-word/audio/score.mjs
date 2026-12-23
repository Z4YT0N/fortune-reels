// Score for «الأقرب، مو الأصح». Written on the same cues as the picture (js/timeline.mjs).
// Sound brief: a quiz show played on glass at 110 BPM, F sharp minor. A clock ticks from the first frame, over a Gulf
// hand-drum groove (dum, dum, tak: 3-3-2, with small high drums between) and a bass that walks with it: answer fast. The three right answers all get the SAME two notes and the same snap, so the ear is trained too; the
// fourth answer gets them once more, huge — and it is wrong. The beat falls over, gets up again and carries the camera
// round; every past word rings once as it is found. Inside, the same groove opens, deep and wide, and the two notes of the quiz
// have become the melody. Two silences, both in the picture: the light holds its breath, and the light goes out.
//   node audio/score.mjs out/music-novoice.wav [--report]            no voice: the words are on screen
//   node audio/score.mjs out/music.wav --voice [--report --balance]   the same score, stepping back under Layan's sentences
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, S, b } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const VOICE = process.argv.includes('--voice');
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
// a phone has no low end to give: the hands, the clock and the glass carry the groove up high
A.bus('drums', { gain: -2, eq: [{ type: 'high', f: 6000, g: 7 }, { type: 'peak', f: 2800, g: 6, q: 0.7 }] }); // 2.8 kHz: the slap of the hand on the skin
A.bus('bass', { gain: -12.5, duck: 0.5, drive: 1.8 });
A.bus('music', { gain: -4, eq: [{ type: 'high', f: 6000, g: 6 }], duck: 0.35, verb: 0.3 });
A.bus('lead', { gain: -1.5, eq: [{ type: 'peak', f: 900, g: -3, q: 0.7 }, { type: 'high', f: 6000, g: 8 }], verb: 0.3, delay: 0.14 });
A.bus('fx', { gain: -5, verb: 0.2 });
A.bus('sfx', { gain: 8, hp: 40, eq: [{ type: 'high', f: 6000, g: 6 }] });

// ---- the voice (only with --voice): sentences cut out of two takes in their own silences, each on the moment of its picture ------
//        when it is heard, take, from, to (seconds in audio/vo/<take>.wav), dB the bed steps back, dB to level the sentence
const SAID = {
  fast: [0.04, 'l2', 0, 0.98, 9.8, 0.6], q1: [1.0, 'l2', 1.36, 2.28, 9.8, 0.2], q2: [b(5.1), 'l2', 2.54, 3.24, 10.4, -0.2], q3: [b(8.1), 'l2', 3.58, 4.2, 10.2, -1.4],
  q4: [b(10.9), 'l1', 4.9, 6.2, 8, 0.4], wrong: [b(15.2), 'l2', 7.22, 7.68, 11, 0], water: [b(16.95), 'l2', 7.98, 8.92, 9, 0], why: [b(19.75), 'l2', 9.25, 10.27, 10.4, 1],
  near: [b(21.95), 'l2', 10.92, 12.06, 10, -0.4], nott: [b(24.05), 'l2', 12.12, 12.96, 10.8, 0.2], ai: [b(27.25), 'l2', 13.79, 16.14, 12.2, 1.5],
  err: [b(31.95), 'l2', 16.3, 17.24, 12.8, 0.4], lie: [b(33.7), 'l2', 17.44, 18.46, 12.8, 1.5], just: [b(35.5), 'l2', 18.72, 19.5, 9, -1.2],
};
const spoken = VOICE ? Object.entries(SAID) : [];
if (VOICE) {
  A.bus('vo', { gain: 6, hp: 85, verb: 0.02 });
  for (const [, [t, take, p, q, , up]] of spoken) A.sample(t, `audio/vo/${take}.wav`, { align: 'start', from: p, dur: q - p, fadeIn: 0.015, fade: 0.02, vel: A.dbToGain(up), bus: 'vo' });
  // the bed is down when the first word starts and back within half a second of the last; hits step back less than music
  const ramp = (x) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
  const back = (t) => spoken.reduce((m, [, [t0, , p, q, d]]) => Math.max(m, d * Math.min(ramp((t - t0 + 0.08) / 0.12), 1 - ramp((t - t0 - (q - p) + 0.08) / 0.36))), 0);
  const under = (n, k) => { const g = A.bus(n).opts.gain; const pts = []; for (let t = 0; t <= DURATION; t += 0.03) { const v = g - k * back(t); if (pts.length > 1 && Math.abs(v - pts.at(-1)[1]) < 1e-6 && Math.abs(v - pts.at(-2)[1]) < 1e-6) pts.at(-1)[0] = t; else pts.push([t, v]); } A.automate(n, 'gain', pts); };
  for (const [n, k] of [['music', 0.8], ['lead', 1.1], ['bass', 0.8], ['drums', 1], ['sfx', 1], ['fx', 0.8]]) under(n, k); // automation replaces the bus gain, so it carries it
}

// ---- harmony ------------------------------------------------------------------------------------------------------------------
const H = A.harmony([[0, 'F#m9'], [5.25, 'Dmaj9'], [8.25, 'E6'], [11.1, 'C#7sus4'], [14, 'Dmaj9'], [15.3, 'F#m9'], [22, 'Dmaj7'], [24, 'Bm9'],
  [26.5, 'F#m9'], [30, 'Dmaj9'], [32, 'Bm9'], [34, 'E6'], [35.5, 'C#7sus4'], [37.5, 'F#m9'], [40.25, 'Amaj9']], { oct: 4 });
const pad = (p, q, type, vel, at = 0.12) => A.pad(b(p), b(q - p) + 0.1, A.voiceLead([H.at(p)], 61)[0], { type, attack: at, release: 0.45, vel });
pad(0, 5.25, 'glass', 0.5, 0.03); pad(5.25, 8.25, 'glass', 0.5); pad(8.25, 11.1, 'glass', 0.55); pad(11.1, 13.2, 'glass', 0.6);
pad(14, 15.3, 'warm', 1.9, 0.01); pad(15.6, 19.4, 'dark', 0.55, 0.4); pad(19.4, 22, 'air', 0.95, 0.3); pad(22, 24, 'air', 1.1); pad(24, 25.7, 'air', 1.2);
pad(26.5, 30, 'strings', 0.8, 0.02); pad(30, 32, 'strings', 0.8); pad(32, 34, 'strings', 0.75); pad(34, 36.2, 'strings', 0.75); pad(37.5, 40.25, 'warm', 1.7, 0.01); pad(40.25, 45.6, 'glass', 1.1, 0.02);
const high = (p, q, vel) => A.pad(b(p), b(q - p), H.at(p).slice(0, 3).map((n) => n + 12), { type: 'strings', attack: 0.03, release: 0.5, vel, verb: 0.5 });
high(14, 15.2, 0.9); high(26.5, 30, 0.42); high(30, 32, 0.45); high(32, 34, 0.45); high(34, 36.2, 0.5); high(37.5, 40.2, 0.9); high(40.25, 43, 0.3);

// ---- the quiz: a small dry kit, a glass question, and the same two notes for every right answer ---------------------------------------
const grid = (p, q, s) => ({ from: b(p), to: b(q), step: b(s) });
const low = (p, len, v = 0.8, n = null) => { const r = n ?? H.at(p).root; const m = r - 12 < 26 ? r : r - 12; A.sub(b(p), b(len), m, { vel: v, drive: 2, attack: 0.006, release: 0.14 }); };
const line = (p, q, pat, v, len = 0.34) => { for (const h of A.steps(pat, grid(p, q, 0.25))) { const at = h.t / b(1); low(at, h.vel > 0.9 ? len * 1.6 : len, v * h.vel); A.pluck(h.t, H.at(at).root + (h.vel > 0.9 ? 12 : 24), { type: 'synth', bright: 0.12, dur: 0.12, vel: 0.2 * v * h.vel, bus: 'music', verb: 0.08 }); } };
// the clock: tick, tock, on every beat
const clock = (p, q, v, step = 1) => { for (let i = 0, t = p; t < q - 1e-6; t += step, i++) hit(b(t), i % 2 ? 'click-latch-soft' : 'click-latch-firm', v * (i % 2 ? 0.75 : 1), i % 2 ? 0.3 : -0.3, { rate: i % 2 ? 0.82 : 1.06 }); };
// dum . . dum . . tak . — frame drum, rim and hands; no hats and no four-on-the-floor
const duff = (t, v, n = 'F#2') => { A.tom(t, n, { vel: 0.85 * v, pan: -0.05, slap: 0.9, decay: 0.2 }); A.kick(t, { type: 'tight', vel: 0.5 * v }); };
const tak = (t, v) => { A.conga(t, 'A4', { vel: 0.5 * v, pan: 0.2, slap: 1 }); A.snap(t, { vel: 0.7 * v, pan: 0.15 }); A.clap(t, { vel: 0.6 * v }); A.clap(t + 0.018, { vel: 0.3 * v, pan: -0.4 }); };
const quiz = (p, q, v) => {
  for (const h of A.steps('X..X....X..X...o', grid(p, q, 0.25))) duff(h.t, v * h.vel);
  for (const h of A.steps('......X.......X.', grid(p, q, 0.25))) tak(h.t, v * h.vel);
  for (const h of A.steps('.o.xo..o.o.xo..o', { ...grid(p, q, 0.25), humanize: 0.004 })) { A.conga(h.t, h.vel > 0.4 ? 'E4' : 'C#4', { vel: 0.5 * v * h.vel, pan: -0.4 }); }
  for (const h of A.steps('x..x..x.x..x..xo', { ...grid(p, q, 0.25), humanize: 0.004 })) A.shaker(h.t, { vel: 0.26 * v * h.vel, pan: 0.35, tone: 8500 });
};
quiz(0, 11, 1.1); line(0, 11, 'X..X..x.X..X..x.', 0.78); clock(0, 11, 2);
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
hit(CUE.q4 - 0.1, 'whoosh-medium-medium', 1); hit(CUE.q4, 'impact-deep-firm', 0.9); [['C#5', 0], ['F#5', 0.02], ['G#5', 0.04], ['B5', 0.06]].forEach(([n, d], i) => glass(CUE.q4 + d, n, 0.42, 0.4 - i * 0.25));
low(11.1, 1.7, 0.45); clock(11.5, 12.5, 2.4, 0.5); clock(12.5, 13.26, 2.6, 0.25);
A.riser(b(12.3), CUE.hush + b(0.25), { vel: 0.22 });
A.gap(CUE.hush + b(0.2), CUE.milk - 0.02, { buses: ['drums', 'bass', 'music', 'lead', 'fx'], fade: 0.09 });
hit(CUE.milk - 0.01, 'reverse-whoosh-short-strong', 1.15);

// ---- MILK: the trained answer, enormous ------------------------------------------------------------------------------------------------
hit(CUE.milk, 'cinematic-drum-massive', 2.3); hit(CUE.milk, 'boom-hit-strong', 1.9); hit(CUE.milk, 'impact-heavy-firm', 2); hit(CUE.milk + 0.01, 'appear-burst', 1.6);
A.kick(CUE.milk, { type: 'deep', vel: 1.1 }); low(14, 1.2, 1.25, A.note('D2')); quiz(14.25, 15.25, 1.15); A.crash(CUE.milk, { vel: 0.5, dur: 1.6 }); right(CUE.milk, 1.2);
['D5', 'F#5', 'A5', 'C#6', 'E6'].forEach((n, i) => A.pluck(CUE.milk + b(0.5) + i * b(0.125), n, { type: 'harp', vel: 0.4, pan: -0.4 + i * 0.2, bus: 'lead', verb: 0.45 }));
// «غلط»: the blade goes through, and the music falls over
hit(CUE.strike - 0.05, 'whoosh-fast-hard', 1.15, 0.1); hit(CUE.strike + 0.03, 'props-scissors', 0.5); hit(CUE.strike + 0.05, 'impact-medium-hard', 1.2); hit(CUE.strike + 0.05, 'notification-failure-low', 0.75);
A.toneSweep(CUE.strike + 0.04, 0.7, { from: 'C#5', to: 'F#3', wave: 'sine', env: 'decay', vel: 0.3, verb: 0.3 }); low(15.35, 1.3, 0.6, A.note('F#1'));
[[15.75, 0.8], [16.08, 0.5], [16.55, 0.62]].forEach(([p, v]) => { A.kick(b(p), { type: 'tight', vel: v }); hit(b(p), 'impact-light-soft', v); }); // it falls over: three steps out of time
// typing: one soft key for each letter
const typing = (t, n, dt, v = 0.8) => { for (let i = 0; i < n; i++) hit(t + i * dt, i % 5 === 4 ? 'keyboard-space-soft' : 'keyboard-letter-soft', v * (0.8 + 0.3 * ((i * 7) % 3) / 2), 0.12, { rate: 0.96 + ((i * 5) % 4) * 0.03 }); };
quiz(17, 19.3, 0.95); line(17, 19.2, 'X..X..x.', 0.7); clock(17, 19.3, 1.8);
A.riser(b(18.2), CUE.turn + b(0.1), { vel: 0.2 });
hit(CUE.water + 0.1, 'writing-marker-write', 0.9); glass(CUE.water + b(0.75), 'E5', 0.6, -0.2); hit(CUE.water + b(0.75), 'props-drip', 1.3, -0.1);

// ---- the turn: every past word rings once as the camera finds it ----------------------------------------------------------------------------
hit(CUE.turn + 0.45, 'whoosh-slow-hard', 1.15, -0.2); hit(CUE.turn + 0.5, 'move-zoom-out', 0.6); A.toneSweep(CUE.turn, b(2), { from: 'F#3', to: 'C#4', wave: 'sine', env: 'swell', vel: 0.22, verb: 0.4 });
typing(CUE.why, 14, 0.036, 0.7);
['F#6', 'C#6', 'A5', 'G#5', 'E5', 'C#5', 'B4', 'F#4'].forEach((n, i) => { const t = b(20) + i * b(0.25); A.bell(t, n, { ratio: 3.5, index: 0.9, dur: 1.6, vel: 0.24, pan: 0.6 - i * 0.16, bus: 'lead', verb: 0.55 }); hit(t, 'foley-glass-touch', 0.45, 0.6 - i * 0.16, { rate: 1.1 - i * 0.03 }); });
hit(CUE.turn + b(0.6), 'impact-deep-soft', 1.1);
for (const h of A.steps('X..X....', grid(19.5, 25.6, 0.25))) duff(h.t, 0.85 * h.vel, 'E2');
for (const h of A.steps('......x.', grid(19.5, 25.6, 0.25))) tak(h.t, 0.9 * h.vel);
line(19.5, 25.6, 'X..X..x.', 0.72);
const odd = (p) => [0, 3, 6].includes(Math.round((p % 2) / 0.25)); // the three steps of the groove
for (let i = 0; i < 15; i++) { const p = 22 + i * 0.25; if (!odd(p)) continue; const c = H.at(p); A.pluck(b(p), c[[0, 2, 1, 3][i % 4] % c.length] + 12, { type: 'synth', bright: 0.3, dur: 0.16, vel: 0.2 + i * 0.008, pan: i % 2 ? 0.35 : -0.35, bus: 'lead', verb: 0.35 }); }
const done = (t, v = 0.8) => hit(t, 'keyboard-return-medium', v, 0.1); // the last letter of a line
const wipe = (t, v = 0.7) => { for (let i = 0; i < 4; i++) hit(t + i * 0.04, 'keyboard-letter-soft', v * (1 - i * 0.15), -0.15, { rate: 1.25 + i * 0.06 }); }; // a line runs back
done(CUE.why + 14 * 0.036); wipe(b(21.7)); done(CUE.near + 13 * 0.036); hit(CUE.near + 13 * 0.036, 'impact-light-firm', 0.7); done(CUE.nott + b(0.1) + 9 * 0.036); hit(CUE.nott + b(0.1) + 9 * 0.036, 'impact-light-firm', 0.8); wipe(CUE.hush2);
typing(CUE.near, 13, 0.036, 0.65); typing(CUE.nott + b(0.1), 9, 0.036, 0.65);
// the light runs down the river into milk
hit(CUE.pulse + b(1.05), 'riser-1s-soft', 0.7, -0.2); hit(CUE.pulse + b(1.1), 'impact-deep-soft', 1.1, -0.25); right(CUE.pulse + b(1.1), 0.6); 
// water, far away: high, alone, with a long tail
A.bell(CUE.nott + 0.04, 'B5', { ratio: 3.01, index: 1.2, dur: 2.4, vel: 0.42, pan: -0.55, bus: 'lead', verb: 0.8 }); hit(CUE.wet, 'props-drip', 1.6, -0.55, { verb: 0.4 }); hit(CUE.wet, 'shimmer-medium-soft', 0.8, -0.5); A.bell(CUE.wet, 'E6', { ratio: 3.01, index: 1, dur: 2, vel: 0.34, pan: -0.55, bus: 'lead', verb: 0.8 });
A.toneSweep(CUE.nott + 0.05, CUE.wet - CUE.nott - 0.05, { from: 'B3', to: 'E5', wave: 'sine', env: 'swell', vel: 0.16, pan: -0.4, verb: 0.5 }); // the long way
for (const h of A.steps('x..x..xo', grid(19.5, 25.6, 0.25))) A.shaker(h.t, { vel: 0.4 * h.vel, pan: 0.3 });

// ---- through the word -------------------------------------------------------------------------------------------------------------------
A.gap(CUE.hush2 + b(0.15), CUE.dive - 0.004, { buses: ['drums', 'bass', 'music', 'lead'], fade: 0.12 });
hit(CUE.dive, 'reverse-whoosh-medium-strong', 1.1);
hit(CUE.dive, 'boom-drop-medium', 1.9); hit(CUE.dive + 0.02, 'cinematic-slam-big', 1.4); hit(CUE.dive + b(0.6), 'whoosh-slow-hard', 1.2, 0.1); A.kick(CUE.dive, { type: 'deep', vel: 1 });
for (let i = 0; i < 8; i++) hit(b(26.98 + i * 0.105), 'whoosh-fast-medium', 0.75, i % 2 ? 0.7 : -0.7, { rate: 0.86 + i * 0.05 }); // eight words go past, left and right
// inside: the same groove, deep and wide
const i_ = (h) => Math.round(h.t / b(0.25)) % 2;
const hall = (p, q, v) => {
  for (const h of A.steps('X..X....X..X....', grid(p, q, 0.25))) { A.kick(h.t, { type: 'deep', vel: (i_(h) ? 0.62 : 0.9) * v }); A.tom(h.t, 'F#2', { vel: 0.8 * v, slap: 0.9, decay: 0.2 }); }
  for (const h of A.steps('......X.......X.', grid(p, q, 0.25))) { A.snare(h.t, { type: 'fat', vel: 0.38 * v }); tak(h.t, 1.1 * v); }
  for (const h of A.steps('x..x.ox.x..x.oxo', { ...grid(p, q, 0.25), humanize: 0.005 })) A.shaker(h.t, { vel: 0.45 * v * h.vel, pan: 0.3, tone: 8500 });
  for (const h of A.steps('.o.xo..o.o.xo..o', { ...grid(p, q, 0.25), humanize: 0.005 })) A.conga(h.t, i_(h) ? 'E4' : 'B3', { vel: 0.5 * v * h.vel, pan: -0.45 });
};
hall(26.5, 36.2, 1);
for (const [p, q] of [[26.5, 36]]) for (const h of A.steps('X..x....X..x....', grid(p, q, 0.25))) { const at = h.t / b(1); low(at, h.vel > 0.9 ? 1.3 : 0.45, 0.75 * h.vel); A.reese(h.t, b(h.vel > 0.9 ? 1.2 : 0.4), H.at(at).root, { vel: 0.2 * h.vel, bus: 'bass' }); }
for (let i = 0; i < 17; i++) { const p = 28.2 + i * 0.5; if (p > 36) break; const c = H.at(p); A.pluck(b(p), c[(i * 2) % c.length] + 12, { type: 'harp', vel: 0.26, pan: Math.sin(i * 1.7) * 0.6, bus: 'lead', verb: 0.5 }); }
// the two notes the ear was trained on, now as the tune
for (const [p, n, v] of [[28.5, 'C#5', 0.62], [28.75, 'F#5', 0.7], [29.25, 'A5', 0.55], [29.6, 'G#5', 0.7], [30.5, 'C#5', 0.62], [30.75, 'F#5', 0.7], [31.25, 'C#6', 0.6], [31.5, 'A5', 0.6],
  [32.5, 'B4', 0.62], [32.75, 'F#5', 0.7], [33.25, 'D6', 0.6], [33.5, 'B5', 0.6], [34.25, 'B4', 0.62], [34.5, 'E5', 0.7], [35, 'G#5', 0.65], [35.5, 'C#6', 0.75], [35.75, 'F#6', 0.6]]) glass(b(p), n, v, Math.sin(p * 3) * 0.3);
for (let i = 0; i < 32; i++) { const p = 28 + i * 0.25; if (!odd(p)) continue; const c = H.at(p); A.pluck(b(p), c[[0, 1, 2, 3, 2, 1][i % 6] % c.length], { type: 'synth', bright: 0.28 + i * 0.008, dur: 0.14, vel: 0.26 + i * 0.003, pan: i % 2 ? 0.55 : -0.55, bus: 'lead', verb: 0.3 }); }
done(CUE.ai + 11 * 0.036); wipe(b(31.5)); hit(CUE.err, 'impact-medium-soft', 1); done(CUE.err + 9 * 0.036); hit(CUE.lie, 'impact-medium-firm', 1.05); done(CUE.lie + 9 * 0.036); wipe(b(35.05)); hit(CUE.just, 'impact-deep-soft', 1.1); wipe(CUE.comp - b(0.55), 0.5);
typing(CUE.ai, 11, 0.036, 0.6); hit(CUE.ai2, 'impact-medium-soft', 1.1); hit(CUE.ai2, 'pop-large-in', 0.8); typing(CUE.err, 9, 0.036, 0.6); typing(CUE.lie, 9, 0.036, 0.6);

// ---- «هو بس…»: the sentence stops, the viewer finishes it ------------------------------------------------------------------------------------
typing(CUE.just, 6, 0.05, 0.8); hit(CUE.comp - 0.02, 'riser-1s-strong', 0.8);
A.gap(b(36.25), CUE.comp - 0.004, { buses: ['drums', 'bass', 'music', 'lead', 'fx'], fade: 0.1 });
hit(CUE.comp, 'cinematic-drum-massive', 1.45); hit(CUE.comp, 'boom-hit-strong', 1.35); hit(CUE.comp, 'impact-heavy-hard', 1.3); hit(CUE.comp + 0.02, 'appear-burst', 1.1);
A.kick(CUE.comp, { type: 'deep', vel: 1.1 }); A.crash(CUE.comp, { vel: 0.36, dur: 2 }); low(37.5, 2.2, 1, A.note('F#1')); right(CUE.comp, 1.2);
['F#5', 'A5', 'C#6', 'E6', 'G#6'].forEach((n, i) => glass(CUE.comp + b(0.75) + i * b(0.25), n, 0.5, -0.4 + i * 0.2));

// ---- the mark ------------------------------------------------------------------------------------------------------------------------------------
hit(CUE.logo - 0.14, 'whoosh-medium-hard', 1.05, 0.1); hit(CUE.logo, 'impact-deep-firm', 1.4); hit(CUE.logo, 'boom-hit-medium', 1.2); hit(CUE.logo + 0.02, 'shimmer-medium-bright', 0.7); A.kick(CUE.logo, { type: 'deep', vel: 0.9 }); low(40.25, 2.4, 0.9, A.note('A1'));
['A4', 'C#5', 'E5', 'G#5', 'B5', 'E6'].forEach((n, i) => A.pluck(CUE.logo + i * b(0.125), n, { type: 'harp', vel: 0.45, pan: -0.5 + i * 0.2, bus: 'lead', verb: 0.5 }));
clock(41.5, 43.25, 2); quiz(41.5, 43.25, 0.7);
typing(CUE.tag, 20, 0.036, 0.75); done(CUE.tag + 20 * 0.036);
// the last sound: the two notes of the quiz, at home
glass(CUE.final, 'C#6', 0.75, -0.2); glass(CUE.final + b(0.25), 'A6', 0.7, 0.2); A.bell(CUE.final, 'A4', { ratio: 3.01, index: 1, dur: 2, vel: 0.3, bus: 'lead', verb: 0.5 }); hit(CUE.final, 'impact-medium-soft', 1.1); hit(CUE.final, 'pop-medium-out', 0.9); A.sub(CUE.final, 0.7, 'A1', { vel: 0.6, attack: 0.004, release: 0.7 });

A.render(out, { lufs: -14, reverb: 'hall', delay: { beats: 0.75, feedback: 0.3 }, sections: S, fadeOut: 0.5 });

// ---- is the voice on top? K-weighted loudness of each sentence against everything else (dry buses, after gain and ducking)
if (VOICE && process.argv.includes('--balance')) {
  const R = 48000; const bed = ['drums', 'bass', 'music', 'lead', 'fx', 'sfx'].map((n) => A.bus(n)); const v = A.bus('vo');
  for (const [k, [t, , p, q]] of spoken) {
    const i0 = Math.floor((t + 0.06) * R), n = Math.floor((q - p - 0.16) * R); const side = (f) => Float32Array.from({ length: Math.max(n, R) }, (_, i) => f(i0 + (i % n)));
    const lv = A.loudness(side((i) => v.L[i]), side((i) => v.R[i])).I, lb = A.loudness(side((i) => bed.reduce((a, x) => a + x.L[i], 0)), side((i) => bed.reduce((a, x) => a + x.R[i], 0))).I;
    console.log(`${k.padEnd(6)} voice ${lv.toFixed(1)}  rest ${lb.toFixed(1)}  over it by ${(lv - lb).toFixed(1)} dB   ${t.toFixed(2)}–${(t + q - p).toFixed(2)} s`);
  }
}
