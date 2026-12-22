// Score for «علامة وحدة», on the same CUEs as the picture (js/timeline.mjs) and on the same physics (js/world.mjs):
// every wooden click is the moment one domino really touches the next.
// Sound brief: a thriller in D minor. A voice asks about one mark in an almost empty room; a heart; wood that creaks.
// One click. Then clicks that come faster and faster until they are a roar, and the roar is the drum of the groove.
// The growing dominoes play a falling line, each one lower. The last one is struck and everything stops: heart and
// creak only, a hole, and the slab. The way back is the same clicks backwards. Home is D major, soft. One mark is left
// alone with its heartbeat; it curls into the logo and the letters click up like dominoes into the last chord.
//   node audio/score.mjs [out/music.wav] [--report]
import fs from 'node:fs';
import * as A from './synth/index.mjs'; import { ctx } from './synth/core.mjs';
import { BPM, DURATION, CUE, S, VOICE, BEAT, b } from '../js/timeline.mjs';
import { A as HITS, layout, ROWS, G0, story, hash } from '../js/world.mjs';
import { ROWS_OF_FIELD } from '../js/rows.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const LIB = '../../assets/sfx-library/';
const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8'));
const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on beat q. */
const hit = (q, name, vel = 1, pan = 0, o = {}) => {
  const s = ALL.find((x) => x.id === (name.includes('/') ? name : `sfx-kit/${name}`)); if (!s) throw new Error(`no sound ${name}`);
  const t = b(q) + (o.late || 0); const t0 = t - s.sync / (o.rate || 1);
  A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.08, ...o });
};
layout(ROWS_OF_FIELD);

A.init({ duration: DURATION, bpm: BPM, seed: 26 });
A.bus('voice', { gain: 9.5, hp: 85, verb: 0.035, comp: { threshold: -20, ratio: 2.6, attack: 0.006, release: 0.12, makeup: 3 }, eq: [{ f: 3200, g: 2.2, q: 0.8, type: 'peak' }, { f: 260, g: -1.5, q: 1, type: 'peak' }] });
A.bus('drums', { gain: -5 }); A.bus('bass', { gain: -13, drive: 1.6 }); A.bus('music', { gain: -10, duck: 0.3, verb: 0.28 }); A.bus('lead', { gain: -10, verb: 0.3, delay: 0.14 });
A.bus('field', { gain: 13, hp: 140, verb: 0.05 }); A.bus('fx', { gain: -7, verb: 0.2 }); A.bus('sfx', { gain: 8, hp: 38 }); A.bus('slam', { gain: 3, hp: 32, drive: 3.5, verb: 0.1 }); // the slam is saturated: dense, so it is loud without a peak

// ---- the voice, and room for it -------------------------------------------------------------------------------------------------------
for (const [t, p, z] of VOICE) A.sample(t, 'audio/vo/a.wav', { align: 'start', from: p, dur: z - p, fade: 0.03, fadeIn: 0.004, bus: 'voice', vel: 1 });
const room = (base, low) => { const pts = [[0, base]]; for (const [t, p, z] of VOICE) { const e = t + z - p; pts.push([Math.max(0.001, t - 0.14), base], [t + 0.02, base + low], [e - 0.04, base + low], [e + 0.22, base]); } const o = []; for (const p of pts) { if (o.length && p[0] <= o[o.length - 1][0]) { o[o.length - 1][1] = Math.min(o[o.length - 1][1], p[1]); continue; } o.push(p); } return o; };
// gain automation replaces the gain of the bus, so these are the real bus levels: [between sentences, how far down under the voice]
for (const [n, base, low] of [['music', 1, -10.5], ['field', 11, -11], ['lead', 2, -9], ['drums', -0.5, -13], ['bass', -13, -8], ['sfx', 8, -9]]) A.automate(n, 'gain', room(base, low));
A.automate('slam', 'gain', [[0, 3.5], [b(CUE.slam) + 0.26, 3.5], [18.08, -10], [18.8, -8], [19, -6]]); // it lets go before the voice says «ما سلم»

// ---- the clicks: one for every row while they can be told apart, then a rain of them ---------------------------------------------------
const wood = (q, v, pan, rate, name = 'foley-wood-touch') => hit(q, name, v, pan, { rate, bus: 'field' });
for (let r = 1; r <= 26 && r <= ROWS; r++) { const q = HITS[r]; const k = Math.min(1, (r - 1) / 25); const v = r === 1 ? 2.2 : 1.35 - 0.8 * k; wood(q, v, (r % 2 ? 0.25 : -0.25) * k, 0.86 + 0.035 * Math.min(r, 14)); if (r < 7) hit(q, 'impact-light-hard', r === 1 ? 1.8 : 1.1, 0, { rate: 0.9 + r * 0.05 }); }
const edge = (q) => Math.min(1, Math.max(0, (q - 6.4) / 2.2)) * Math.min(1, Math.max(0, (20.95 - q) / 2.2));
for (let i = 0, q = 6.6; q < 20.9; i++) { q += (0.028 + 0.03 * hash(i * 3.1)); const e = edge(q); wood(q, 0.34 * e * (0.5 + hash(i * 7.7)), (hash(i * 5.3) - 0.5) * 1.7, 0.75 + 0.9 * hash(i * 9.9), i % 3 ? 'foley-wood-touch' : 'impact-light-soft'); }
for (let q = 6.8; q < 20.8; q += 0.5) A.noiseHit(b(q), b(0.62), { bp: 2100 + 500 * Math.sin(q), q: 0.6, attack: 0.12, decay: 2.5, vel: 0.13 * edge(q), pan: 0.4 * Math.sin(q * 1.7), bus: 'field' });

// ---- the empty room ---------------------------------------------------------------------------------------------------------------------
A.sub(0, b(3), 'D1', { vel: 0.5, attack: 0.02, release: 0.1 }); A.pad(0, b(3.1), [A.note('D3'), A.note('A3')], { type: 'dark', attack: 0.05, release: 0.1, vel: 0.35 });
const heart = (q, v = 1) => { hit(q, 'bass-808-short', 0.95 * v); A.kick(b(q), { type: 'boom', vel: 0.4 * v }); A.kick(b(q + 0.27), { type: 'boom', vel: 0.24 * v }); };
hit(0.02, 'impact-deep-soft', 0.9); heart(0.02, 0.9); heart(1); heart(2, 1.1);
hit(0.4, 'foley-wood-slide', 0.5, -0.2, { rate: 0.45 }); hit(1.9, 'foley-wood-slide', 0.75, -0.1, { rate: 0.55 });
A.gap(b(2.72), b(2.985), { buses: ['music', 'bass', 'drums'], fade: 0.05 });
hit(CUE.hit, 'impact-medium-hard', 2.4); hit(CUE.hit, 'impact-deep-hard', 1.1); hit(CUE.hit, 'boom-hit-soft', 0.9);

// ---- it turns out to be a field ------------------------------------------------------------------------------------------------------------
A.sub(b(3.1), b(4.4), 'D1', { vel: 0.7, attack: 0.8, release: 0.3 }); hit(6.6, 'riser-2s-soft', 0.9); hit(5.3, 'whoosh-slow-medium', 1); hit(6.7, 'whoosh-slow-hard', 0.9, 0.2);
for (const [q, v] of [[4.62, 0.8], [4.95, 0.7], [5.5, 0.7]]) hit(q, 'impact-light-soft', v, -0.3, { rate: 0.8 }); // the words land
A.brass(b(7), b(0.8), ['D2', 'A2', 'D3', 'F3'].map(A.note), { vel: 0.8, swell: 0.02, bus: 'music' }); hit(7, 'cinematic-drum-massive', 1); hit(7, 'boom-hit-medium', 0.8);

// ---- the roar has a pulse: D minor, one more part with every block --------------------------------------------------------------------------------
const H = A.harmony([[0, 'Dm'], [8, 'Dm'], [12, 'Bbmaj7'], [14, 'Gm7'], [16, 'Dm'], [18, 'Bbmaj7'], [19.5, 'A7sus4'], [21, 'Dm'], [31.5, 'Dadd9'], [33, 'Gmaj7'], [34.5, 'Dadd9'], [37.6, 'Dadd9']], { oct: 4 });
for (const [p, q, c] of H.spans(8, 21)) A.pad(b(p), b(q - p) + 0.1, c, { type: 'strings', attack: 0.12, release: 0.3, vel: p < 12 ? 0.6 : 0.85 });
A.automate('music', 'lp', [[0, 1200], [b(7), 5000], [b(8), 1500], [b(16), 3200], [b(20), 11000], [b(20.9), 12000], [b(21.05), 1500], [b(31.4), 2600], [b(31.6), 9000]]);
for (const h of A.steps('X.....x.X..x....', { from: b(8), to: b(20.5) })) { A.kick(h.t, { type: 'deep', vel: 0.95 * h.vel }); const r = H.at(h.t / b(1)).root; A.bass808(h.t, b(0.8), r - 12 < 26 ? r : r - 12, { vel: 0.75 * h.vel, drive: 1.6, decay: 3 }); }
for (const h of A.steps('..x..x....x..xx.', { from: b(8), to: b(20.5) })) A.tom(h.t, h.i % 3 ? 'D2' : 'A2', { vel: 0.5 * h.vel, pan: h.i % 2 ? 0.35 : -0.35, verb: 0.15 });
for (const h of A.steps('....x.......x...', { from: b(12), to: b(20.5) })) { A.rim(h.t, { vel: 0.5 }); A.snare(h.t, { type: 'lofi', vel: 0.35 }); }
const OST = ['D3', 'D3', 'F3', 'D3', 'E3', 'D3', 'A3', 'G3']; for (const h of A.steps('xxxxxxxx', { from: b(8), to: b(20.75), step: b(0.5) })) { const c = H.at(h.t / b(1)); const up = h.t > b(16) ? 12 : 0; A.pluck(h.t, A.note(OST[h.i % 8]) + up + (c.root % 12 === 10 ? -4 : c.root % 12 === 7 ? 5 : 0), { type: 'ks', dur: 0.25, bright: 0.45, vel: 1.1 + (h.i % 4 === 0 ? 0.4 : 0), pan: h.i % 2 ? 0.2 : -0.2, bus: 'lead' }); }
for (const q of [8.6, 13.4, 17.5]) hit(q, 'whoosh-medium-soft', 0.6, 0.3); hit(12.5, 'cinematic-drum-big', 0.9); hit(13.05, 'impact-deep-firm', 0.9); // the slash is written
hit(18.9, 'cinematic-drum-massive', 0.7); hit(20.9, 'riser-2s-strong', 0.5); hit(19.4, 'whoosh-slow-medium', 0.9, -0.2);

// ---- each one bigger, each one lower ------------------------------------------------------------------------------------------------------------------
A.gap(b(20.96), b(29), { buses: ['bass'], fade: 0.05 });
['D4', 'C4', 'Bb3', 'A3', 'F3', 'D3', 'A2'].forEach((n, i) => { const q = HITS[G0 + i]; const k = i / 6; wood(q, 1.6, 0, 1.1 - 0.75 * k); hit(q, 'impact-medium-hard', 0.8 + 0.3 * k, 0, { rate: 1.1 - 0.6 * k }); hit(q, 'impact-heavy-hard', 0.3 + 0.8 * k, 0, { rate: 1.2 - 0.5 * k }); A.tom(b(q), A.note(n) - 12, { vel: 0.35 + 0.3 * k, decay: 0.2 + 0.3 * k }); A.pluck(b(q), n, { type: 'marimba', vel: 0.5, bus: 'lead', verb: 0.3 }); });
hit(CUE.giant, 'impact-heavy-hard', 1.15, 0, { rate: 0.6 }); hit(CUE.giant, 'cinematic-drum-massive', 0.95); hit(CUE.giant, 'boom-hit-strong', 0.9); A.pad(b(CUE.giant), b(2.4), ['D2', 'Eb3'].map(A.note), { type: 'dark', attack: 0.02, release: 0.25, vel: 0.5 });
heart(24.25, 0.8); heart(24.75, 0.95); heart(25.25, 1.1); heart(25.7, 1.2); hit(CUE.tip, 'foley-wood-slide', 1.2, 0, { rate: 0.32 }); hit(25.75, 'foley-wood-slide', 1.3, 0.1, { rate: 0.4 }); hit(26.32, 'whoosh-slow-hard', 1.1, 0, { rate: 0.9, dur: 2 });
A.gap(b(26.33), b(26.495), { buses: ['sfx', 'music', 'drums', 'field', 'fx'], fade: 0.03 });
hit(CUE.slam, 'cinematic-slam-massive', 1.54, 0, { bus: 'slam' }); hit(CUE.slam, 'impact-deep-hard', 1.16, 0, { bus: 'slam' }); hit(CUE.slam, 'boom-hit-strong', 1.04, 0, { bus: 'slam' }); hit(CUE.slam, 'bass-sub-drop-medium', 0.61, 0, { bus: 'slam' }); hit(CUE.slam, 'impact-heavy-hard', 1.21, 0, { bus: 'slam', rate: 0.5 }); hit(CUE.slam, 'impact-heavy-hard', 1.10, 0, { bus: 'slam', rate: 0.95 }); hit(CUE.slam, 'cinematic-thunder-big', 0.72, 0, { bus: 'slam' }); hit(CUE.slam, 'cinematic-drum-massive', 0.88, 0, { bus: 'slam' }); A.noiseHit(b(CUE.slam) + 0.02, 1.4, { lp: 3200, sweepTo: 350, attack: 0.004, decay: 3, vel: 0.5, bus: 'slam' });
A.sub(b(26.6), b(2.3), 'D1', { vel: 0.6, attack: 0.1, release: 0.2 }); A.keys(b(27.9), b(1.1), ['D3', 'A3', 'Eb4'].map(A.note), { type: 'piano', vel: 0.35, verb: 0.4 });

// ---- backwards ----------------------------------------------------------------------------------------------------------------------------------------------
const back = (u) => { let a = CUE.rewind; let z = CUE.home; for (let i = 0; i < 40; i++) { const m = (a + z) / 2; if (story(m) > u) a = m; else z = m; } return (a + z) / 2; };
A.gap(b(28.9), b(28.99), { buses: ['music', 'bass', 'fx'], fade: 0.03 });
hit(29.02, 'vint/Whoosh, Reverse, Riser, Distortion_SFX', 0.001); hit(29.05, 'zip-in-hard', 1); hit(30.2, 'reverse-whoosh-long-strong', 1.3); hit(31.42, 'reverse-whoosh-medium-strong', 1.2); hit(back(26.5), 'reverse-whoosh-short-strong', 1.2);
for (let i = G0 + 7; i >= G0; i--) wood(back(HITS[i]), 0.9, 0, 0.5 + 0.09 * (G0 + 7 - i)); for (let i = 0; i < 70; i++) wood(29.35 + i * 0.013, 0.4, (hash(i * 3.3) - 0.5) * 1.6, 1.7 - i * 0.008);
for (let r = 26; r >= 1; r--) { const q = back(HITS[r]); wood(q, r < 8 ? 1.15 : 0.45, r % 2 ? 0.2 : -0.2, 0.86 + 0.035 * Math.min(r, 14)); }
A.toneSweep(b(29), b(2.45), { from: 'D2', to: 'D5', wave: 'sine', env: 'swell', vel: 0.2, verb: 0.3 });

// ---- home: D major, soft --------------------------------------------------------------------------------------------------------------------------------------------
hit(CUE.home, 'impact-medium-soft', 1.1); hit(CUE.home, 'pop-medium-in', 0.7);
for (const [p, q, c] of H.spans(31.5, 36.6)) A.pad(b(p), b(q - p) + 0.15, c, { type: 'warm', attack: 0.08, release: 0.4, vel: p > 34 ? 0.35 : 0.6 });
A.sub(b(31.5), b(1.5), 'D2', { vel: 0.5, release: 0.2 }); A.sub(b(33), b(1.4), 'G1', { vel: 0.5, release: 0.2 });
['F#4', 'A4', 'D5', 'E5', 'B4', 'D5'].forEach((n, i) => A.pluck(b(31.5 + i * 0.5), n, { type: 'harp', vel: 0.4, pan: i % 2 ? 0.25 : -0.25, bus: 'lead', verb: 0.35 }));
hit(CUE.fold + 0.5, 'faller-1s-soft', 0.9); hit(CUE.fold + 0.55, 'whoosh-slow-soft', 0.9); hit(CUE.fold + 1.1, 'impact-deep-soft', 1.1); heart(35.3, 0.8); heart(36.1, 0.8);

// ---- one mark becomes the logo, the letters are dominoes -------------------------------------------------------------------------------------------------------------------
hit(CUE.curl, 'zip-in-medium', 1.6); hit(CUE.curl + 0.4, 'whoosh-medium-medium', 1.8, -0.2); A.toneSweep(b(CUE.curl), b(CUE.word - CUE.curl + 0.2), { from: 'A3', to: 'D5', wave: 'sine', env: 'swell', vel: 0.24, verb: 0.35 });
const N = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6']; for (let i = 0; i < 11; i++) { const q = CUE.word + i * 0.085 + 0.16; wood(q, 1.15, -0.5 + i * 0.1, 0.9 + i * 0.05); A.pluck(b(q), N[i], { type: 'kalimba', vel: 0.27, pan: -0.5 + i * 0.1, bus: 'lead', verb: 0.35 }); }
const F = CUE.word + 1.12; hit(F, 'impact-deep-firm', 0.9); hit(F, 'boom-hit-medium', 0.6); hit(F, 'shimmer-medium-soft', 0.7); A.kick(b(F), { type: 'deep', vel: 1 }); A.sub(b(F), b(1.9), 'D1', { vel: 0.75, attack: 0.004, release: 0.6 });
A.pad(b(F), b(2), ['D3', 'A3', 'E4', 'F#4', 'A4'].map(A.note), { type: 'warm', attack: 0.01, release: 0.6, vel: 0.55 }); ['D5', 'A5', 'F#5'].forEach((n, i) => A.bell(b(F) + i * 0.05, n, { ratio: 2, index: 0.8, dur: 1.8, vel: 0.12, bus: 'lead', verb: 0.45 }));

// ONLY=voice or ONLY=bed writes one half of the mix for tools/voice-level.mjs
if (process.env.ONLY) for (const [n, x] of ctx.buses) if (!['verb', 'delay'].includes(n) && (n === 'voice') !== (process.env.ONLY === 'voice')) x.opts.mute = 1;
A.render(out, { lufs: -14, truePeak: -1.2, reverb: 'hall', delay: { beats: 0.75, feedback: 0.25 }, sections: S, fadeOut: 0.3 });
