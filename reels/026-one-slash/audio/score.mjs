// Score for «علامة وحدة», on the same CUEs as the picture (js/timeline.mjs) and on the same physics (js/world.mjs):
// every wooden click is the moment one domino really touches the next.
// Sound brief: a thriller in D minor that works with no voice. Music, wood and hits tell the story with the words on
// screen. Fahad's voice (audio/voice.mjs) lies on top of the same bed, which steps back while he speaks.
// A low pulse and a ticking line run from the first frame. A hole, then one click. Then clicks that come faster and
// faster until they are a roar, and the roar is the drum of the groove. Every line the field writes lands with a hit.
// The growing dominoes play a falling line, each one lower. The last one is struck: heart, creaks, a tick that doubles
// its speed, a hole, and the slab, which now rings. The way back is the same clicks backwards over a rising roll. Home is
// D major with a light groove. One mark is left alone with its heartbeat; it curls into the logo and the letters click up
// like dominoes into the last chord.
//   node audio/score.mjs [out/music.wav] [--report]                  with the voice
//   node audio/score.mjs out/music-novoice.wav --no-voice [--report]  the bed alone
import fs from 'node:fs';
import * as A from './synth/index.mjs'; import { ctx } from './synth/core.mjs';
import { BPM, DURATION, CUE, S, b } from '../js/timeline.mjs';
import { A as HITS, layout, ROWS, G0, story, hash } from '../js/world.mjs';
import { ROWS_OF_FIELD } from '../js/rows.mjs';
import { VOICE, TAKE } from './voice.mjs';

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
A.bus('drums', { gain: -2 }); A.bus('bass', { gain: -11, drive: 1.6 }); A.bus('music', { gain: 1, duck: 0.3, verb: 0.28 }); A.bus('lead', { gain: 2, verb: 0.3, delay: 0.14 });
A.bus('field', { gain: 11, hp: 140, verb: 0.05 }); A.bus('fx', { gain: -7, verb: 0.2 }); A.bus('sfx', { gain: 8, hp: 38 }); A.bus('slam', { gain: 7.5, hp: 32, drive: 3.5, verb: 0.1 }); // the slam is saturated: dense, so it is loud without a peak

// ---- the voice, and room for it -------------------------------------------------------------------------------------------------------
const SPEAKS = !process.argv.includes('--no-voice'); const ONLY = process.env.ONLY; // ONLY=voice | bed: one half of the mix, for tools/voice-level.mjs
if (SPEAKS) {
  A.bus('voice', { gain: 13.4, hp: 80, verb: 0.03, comp: { threshold: -20, ratio: 2.8, attack: 0.004, release: 0.14, makeup: 3 }, eq: [{ f: 260, g: -1.5, q: 1, type: 'peak' }, { f: 3400, g: 1.5, q: 0.8, type: 'peak' }] });
  for (const [t, p, z, up = 0] of VOICE) A.sample(t, TAKE, { align: 'start', from: p, dur: z - p, vel: 10 ** (up / 20), fadeIn: 0.012, fade: 0.018, bus: 'voice' });
  // sentences closer than 0.4 s share one dip, so the music does not pump; it is back 0.4 s after the last word
  const dips = []; for (const [t, p, z] of VOICE) { const e = t + z - p; const d = dips[dips.length - 1]; if (d && t - d[1] < 0.4) d[1] = e; else dips.push([t, e]); }
  const room = (base, low) => dips.reduce((o, [t, e]) => [...o, [Math.max(0.001, t - 0.12), base], [t + 0.05, base + low], [e - 0.08, base + low], [e + 0.32, base]], [[0, base]]);
  // gain automation replaces the gain of the bus: [the bus gain above, how far down under the voice]
  for (const [n, base, low] of [['music', 1, -13], ['field', 11, -17], ['lead', 2, -13], ['drums', -2, -14.5], ['bass', -11, -11], ['sfx', 8, -13]]) A.automate(n, 'gain', room(base, low));
  A.automate('slam', 'gain', [[0, 7.5], [17.98, 7.5], [18.24, -15], [19.33, -15]]); // it rings alone for a third of a second, then «ما سلم»
}

// ---- the clicks: one for every row while they can be told apart, then a rain of them ---------------------------------------------------
const wood = (q, v, pan, rate, name = 'foley-wood-touch') => hit(q, name, v, pan, { rate, bus: 'field' });
for (let r = 1; r <= 26 && r <= ROWS; r++) { const q = HITS[r]; const k = Math.min(1, (r - 1) / 25); const v = r === 1 ? 2.2 : 1.35 - 0.8 * k; wood(q, v, (r % 2 ? 0.25 : -0.25) * k, 0.86 + 0.035 * Math.min(r, 14)); if (r < 7) hit(q, 'impact-light-hard', r === 1 ? 1.8 : 1.1, 0, { rate: 0.9 + r * 0.05 }); }
const edge = (q) => Math.min(1, Math.max(0, (q - 6.4) / 2.2)) * Math.min(1, Math.max(0, (20.95 - q) / 2.2));
for (let i = 0, q = 6.6; q < 20.9; i++) { q += (0.028 + 0.03 * hash(i * 3.1)); const e = edge(q); wood(q, 0.34 * e * (0.5 + hash(i * 7.7)), (hash(i * 5.3) - 0.5) * 1.7, 0.75 + 0.9 * hash(i * 9.9), i % 3 ? 'foley-wood-touch' : 'impact-light-soft'); }
for (let q = 6.8; q < 20.8; q += 0.5) A.noiseHit(b(q), b(0.62), { bp: 2100 + 500 * Math.sin(q), q: 0.6, attack: 0.12, decay: 2.5, vel: 0.13 * edge(q), pan: 0.4 * Math.sin(q * 1.7), bus: 'field' });

// ---- the first picture: something is about to touch ------------------------------------------------------------------------------------------
const OST = ['D3', 'D3', 'F3', 'D3', 'E3', 'D3', 'A3', 'G3'];
const tick = (q, n, v, o = {}) => A.pluck(b(q), n, { type: 'ks', dur: 0.25, bright: 0.45, vel: v, pan: Math.round(q * 2) % 2 ? 0.2 : -0.2, bus: 'lead', ...o });
const heart = (q, v = 1) => { hit(q, 'bass-808-short', 0.95 * v); A.kick(b(q), { type: 'boom', vel: 0.4 * v }); A.kick(b(q + 0.27), { type: 'boom', vel: 0.24 * v }); };
A.sub(0, b(2.7), 'D1', { vel: 0.5, attack: 0.02, release: 0.1 }); A.pad(0, b(2.7), ['D3', 'A3', 'F4'].map(A.note), { type: 'strings', attack: 0.03, release: 0.1, vel: 0.8 });
hit(0.02, 'cinematic-drum-big', 0.8); hit(0.02, 'impact-deep-soft', 1); heart(0.02, 0.9); heart(1); heart(2, 1.1);
for (const [q, v] of [[0.02, 0.8], [0.75, 0.45], [1, 0.7], [1.75, 0.5], [2, 0.8], [2.5, 0.6]]) { A.kick(b(q), { type: 'deep', vel: 0.8 * v }); A.bass808(b(q), b(0.5), 'D1', { vel: 0.55 * v, drive: 1.6, decay: 3 }); }
for (let i = 0; i < 6; i++) { tick(i * 0.5 + (i ? 0 : 0.02), OST[i], 1.9 + i * 0.1); tick(i * 0.5 + (i ? 0 : 0.02), A.note(OST[i]) + 12, 0.9 + i * 0.12); A.rim(b(i * 0.5 + (i ? 0 : 0.02)), { vel: i % 2 ? 0.3 : 0.18 }); }
for (let q = 0.25; q < 2.7; q += 0.25) A.shaker(b(q), { vel: 0.3 + 0.08 * q + (q % 0.5 ? 0.12 : 0), tone: 6200 });
hit(0.4, 'foley-wood-slide', 0.5, -0.2, { rate: 0.45 }); hit(1.9, 'foley-wood-slide', 0.75, -0.1, { rate: 0.55 }); // it leans
A.gap(b(2.72), b(2.985), { buses: ['music', 'bass', 'drums', 'lead'], fade: 0.05 });
hit(CUE.hit, 'impact-medium-hard', 2.4); hit(CUE.hit, 'impact-deep-hard', 1.1); hit(CUE.hit, 'boom-hit-soft', 0.9); A.kick(b(CUE.hit), { type: 'deep', vel: 0.9 });

// ---- it turns out to be a field ------------------------------------------------------------------------------------------------------------
A.sub(b(3.1), b(4.4), 'D1', { vel: 0.7, attack: 0.8, release: 0.3 }); hit(6.6, 'riser-2s-soft', 0.9); hit(5.3, 'whoosh-slow-medium', 1); hit(6.7, 'whoosh-slow-hard', 0.9, 0.2);
for (const [q, v, r] of [[4.7, 1, 1], [5.05, 1, 0.9], [5.4, 1.1, 0.8]]) { hit(q, 'impact-medium-soft', v, -0.2, { rate: r }); hit(q, 'foley-card-touch', 0.8 * v, 0.2, { rate: 0.8 }); } // the three lines of the hook land on their backs
A.pad(b(3.5), b(4.4), ['D3', 'A3', 'D4', 'F4'].map(A.note), { type: 'strings', attack: 1.8, release: 0.15, vel: 0.75 });
for (let q = 3.5; q < 8; q += 0.5) tick(q, OST[(q * 2 + 1) % 8 | 0], 1.5 + 0.1 * (q - 3.5));
for (let q = 4; q < 8; q += 0.25) A.shaker(b(q), { vel: 0.32 + 0.06 * (q - 4) + (q % 0.5 ? 0.12 : 0), tone: 6200 });
for (const [q, v] of [[4, 0.8], [4.75, 0.5], [5.5, 0.7], [6, 0.9], [6.75, 0.6], [7, 0.9]]) { A.kick(b(q), { type: 'deep', vel: 0.85 * v }); A.bass808(b(q), b(0.6), 'D1', { vel: 0.6 * v, drive: 1.6, decay: 3 }); }
for (const [q, n, v] of [[5, 'A2', 0.35], [6.25, 'A2', 0.4], [6.5, 'D2', 0.45], [7.25, 'A2', 0.5], [7.5, 'F2', 0.55], [7.625, 'F2', 0.45], [7.75, 'D2', 0.65]]) A.tom(b(q), n, { vel: v, pan: n === 'A2' ? -0.35 : 0.3, verb: 0.15 });
A.brass(b(7), b(0.8), ['D2', 'A2', 'D3', 'F3'].map(A.note), { vel: 0.8, swell: 0.02, bus: 'music' }); hit(7, 'cinematic-drum-massive', 1); hit(7, 'boom-hit-medium', 0.8);

// ---- the roar has a pulse: D minor, one more part with every block --------------------------------------------------------------------------------
const H = A.harmony([[0, 'Dm'], [8, 'Dm'], [12, 'Bbmaj7'], [14, 'Gm7'], [16, 'Dm'], [18, 'Bbmaj7'], [19.5, 'A7sus4'], [21, 'Dm'], [31.5, 'Dadd9'], [33, 'Gmaj7'], [34.5, 'Dadd9'], [37.6, 'Dadd9']], { oct: 4 });
for (const [p, q, c] of H.spans(8, 21)) A.pad(b(p), b(q - p) + 0.1, c, { type: 'strings', attack: 0.12, release: 0.3, vel: p < 12 ? 0.6 : 0.85 });
A.automate('music', 'lp', [[0, 2600], [b(2.7), 4200], [b(7), 6000], [b(8), 4200], [b(16), 7000], [b(20), 11000], [b(20.9), 12000], [b(21.05), 2200], [b(23.5), 1800], [b(26.3), 7000], [b(29), 2600], [b(31.4), 7500], [b(31.6), 9000]]);
for (const h of A.steps('X.....x.X..x....', { from: b(8), to: b(20.5) })) { A.kick(h.t, { type: 'deep', vel: 0.95 * h.vel }); const r = H.at(h.t / b(1)).root; A.bass808(h.t, b(0.8), r - 12 < 26 ? r : r - 12, { vel: 0.75 * h.vel, drive: 1.6, decay: 3 }); }
for (const h of A.steps('..x..x....x..xx.', { from: b(8), to: b(20.5) })) A.tom(h.t, h.i % 3 ? 'D2' : 'A2', { vel: 0.5 * h.vel, pan: h.i % 2 ? 0.35 : -0.35, verb: 0.15 });
for (const h of A.steps('....x.......x...', { from: b(12), to: b(20.5) })) { A.rim(h.t, { vel: 0.7 }); A.snare(h.t, { type: 'lofi', vel: 0.55 }); }
for (const h of A.steps('xxxxxxxx', { from: b(8), to: b(20.75), step: b(0.5) })) { const c = H.at(h.t / b(1)); const up = h.t > b(16) ? 12 : 0; A.pluck(h.t, A.note(OST[h.i % 8]) + up + (c.root % 12 === 10 ? -4 : c.root % 12 === 7 ? 5 : 0), { type: 'ks', dur: 0.25, bright: 0.55, vel: 1.9 + (h.i % 4 === 0 ? 0.6 : 0), pan: h.i % 2 ? 0.2 : -0.2, bus: 'lead' }); }
for (const q of [8.6, 13.4, 17.5]) hit(q, 'whoosh-medium-soft', 0.6, 0.3); 
for (const h of A.steps('x.xxx.xxx.xxx.xx', { from: b(8), to: b(20.6) })) A.shaker(h.t, { vel: h.i % 4 === 2 ? 0.66 : 0.42, tone: 6600 });
for (const h of A.steps('..x...x...x...x.', { from: b(14), to: b(20.5) })) A.hat(h.t, { open: true, decay: 0.07, metal: 0.4, tone: 0.8, vel: 0.32, pan: -0.25 });
// every line the falling field finishes, on the beat its last row lies down
for (const [q, v, r] of [[9, 1, 1.12], [10, 0.8, 1.05], [11, 0.95, 1], [14, 0.85, 1.05], [15.5, 1, 0.95], [17, 0.85, 1]]) { hit(q, 'impact-deep-firm', v, 0, { rate: r }); hit(q, 'cinematic-drum-big', 0.5 * v, 0, { rate: r }); }
hit(11.9, 'whoosh-slow-medium', 0.9, -0.2); hit(12.5, 'cinematic-drum-massive', 0.8); hit(12.5, 'zip-in-hard', 0.7); A.brass(b(12.5), b(0.7), ['Bb1', 'F2', 'Bb2', 'D3'].map(A.note), { vel: 0.75, swell: 0.02, bus: 'music' }); // the green slash
hit(18.5, 'cinematic-drum-massive', 0.8); hit(18.5, 'boom-hit-medium', 0.5); hit(18.5, 'impact-heavy-firm', 0.8, 0, { rate: 0.8 }); A.brass(b(18.5), b(0.9), ['Bb1', 'F2', 'D3', 'E3'].map(A.note), { vel: 0.9, swell: 0.02, bus: 'music' }); // «خطير»
hit(20.9, 'riser-2s-strong', 0.5); hit(19.4, 'whoosh-slow-medium', 0.9, -0.2);

// ---- each one bigger, each one lower ------------------------------------------------------------------------------------------------------------------
A.gap(b(20.96), b(23.45), { buses: ['bass'], fade: 0.05 });
['D4', 'C4', 'Bb3', 'A3', 'F3', 'D3', 'A2'].forEach((n, i) => { const q = HITS[G0 + i]; const k = i / 6; wood(q, 1.6, 0, 1.1 - 0.75 * k); hit(q, 'impact-medium-hard', 0.8 + 0.3 * k, 0, { rate: 1.1 - 0.6 * k }); hit(q, 'impact-heavy-hard', 0.3 + 0.8 * k, 0, { rate: 1.2 - 0.5 * k }); A.tom(b(q), A.note(n) - 12, { vel: 0.35 + 0.3 * k, decay: 0.2 + 0.3 * k }); A.pluck(b(q), n, { type: 'marimba', vel: 0.5, bus: 'lead', verb: 0.3 }); });
A.pad(b(21), b(2.5), ['D3', 'A3', 'Eb4'].map(A.note), { type: 'strings', attack: 1.3, release: 0.1, vel: 0.7 });
hit(CUE.giant, 'impact-medium-hard', 1.3, 0, { rate: 0.6 }); hit(CUE.giant, 'cinematic-metal-big', 0.45, 0, { rate: 0.7 }); hit(CUE.giant, 'impact-heavy-hard', 1.15, 0, { rate: 0.6 }); hit(CUE.giant, 'cinematic-drum-massive', 0.95); hit(CUE.giant, 'boom-hit-strong', 0.9); A.pad(b(CUE.giant), b(2.4), ['D2', 'Eb3'].map(A.note), { type: 'dark', attack: 0.02, release: 0.25, vel: 0.5 });
heart(24.25, 0.8); heart(24.75, 0.95); heart(25.25, 1.1); heart(25.7, 1.2); hit(CUE.tip, 'foley-wood-slide', 1.2, 0, { rate: 0.32 }); hit(25.75, 'foley-wood-slide', 1.3, 0.1, { rate: 0.4 }); hit(26.18, 'whoosh-slow-hard', 1.1, 0, { rate: 0.9, dur: 2 });
// nothing moves for a bar and a half, so the music holds its breath louder and louder: one note that doubles its speed, a cluster that opens
A.sub(b(CUE.giant), b(2.8), 'D1', { vel: 0.4, attack: 0.01, release: 0.05 }); A.pad(b(24), b(2.33), ['D3', 'Eb3', 'A3', 'D4'].map(A.note), { type: 'strings', attack: 1.4, release: 0.05, vel: 1 });
for (let q = 24, i = 0; q < 26.3; i++) { tick(q, i % 4 === 3 ? 'Eb4' : 'D4', 1.4 + 0.45 * (q - 24), { bright: 0.6, pan: i % 2 ? 0.25 : -0.25 }); q += q < CUE.tip ? 0.5 : 0.25; }
A.roll(b(CUE.tip), b(26.3), (t, v) => A.tom(t, 'D2', { vel: 0.4 * v, slap: 0.8, verb: 0.15 }), { from: 0.25, to: 0.125, vel0: 0.3, vel1: 1 }); A.toneSweep(b(24.2), b(2.12), { from: 'D3', to: 'D5', wave: 'sine', env: 'swell', vel: 0.16, verb: 0.3 });
A.gap(b(26.23), b(26.495), { buses: ['sfx', 'music', 'drums', 'field', 'fx', 'bass', 'lead', 'slam'], fade: 0.02 }); // the slam's own run-up is cut too
hit(CUE.slam, 'cinematic-slam-massive', 1.54, 0, { bus: 'slam' }); hit(CUE.slam, 'impact-deep-hard', 1.16, 0, { bus: 'slam' }); hit(CUE.slam, 'boom-hit-strong', 1.04, 0, { bus: 'slam' }); hit(CUE.slam, 'bass-sub-drop-medium', 0.61, 0, { bus: 'slam' }); hit(CUE.slam, 'impact-heavy-hard', 1.21, 0, { bus: 'slam', rate: 0.5 }); hit(CUE.slam, 'impact-heavy-hard', 1.10, 0, { bus: 'slam', rate: 0.95 }); hit(CUE.slam, 'cinematic-thunder-big', 0.72, 0, { bus: 'slam' }); hit(CUE.slam, 'cinematic-drum-massive', 0.88, 0, { bus: 'slam' }); A.noiseHit(b(CUE.slam) + 0.02, 1.4, { lp: 3200, sweepTo: 350, attack: 0.004, decay: 3, vel: 0.5, bus: 'slam' });
A.sub(b(26.6), b(2.3), 'D1', { vel: 0.6, attack: 0.1, release: 0.2 }); A.brass(b(26.52), b(1.6), ['D1', 'D2', 'A2', 'Eb3'].map(A.note), { vel: 0.8, swell: 0.02, bus: 'music' });
A.pad(b(27.2), b(1.7), ['D3', 'A3', 'D4', 'F4'].map(A.note), { type: 'strings', attack: 0.5, release: 0.05, vel: 0.8 }); for (const [q, n] of [[27.5, 'Eb4'], [28, 'D4'], [28.5, 'A3']]) A.keys(b(q), b(1), [A.note(n) - 12, A.note(n)], { type: 'piano', vel: 0.95, verb: 0.4 }); // Google itself
heart(27.5, 1); heart(28.5, 1.1); for (let q = 27.5, i = 0; q < 28.9; q += 0.25, i++) tick(q, OST[i % 8], 1 + 0.12 * i);

// ---- backwards ----------------------------------------------------------------------------------------------------------------------------------------------
const back = (u) => { let a = CUE.rewind; let z = CUE.home; for (let i = 0; i < 40; i++) { const m = (a + z) / 2; if (story(m) > u) a = m; else z = m; } return (a + z) / 2; };
A.gap(b(28.9), b(28.99), { buses: ['music', 'bass', 'fx', 'lead', 'drums', 'slam'], fade: 0.03 });
for (const [q, v] of [[29, 1], [29.75, 0.6], [30, 0.9], [30.5, 0.7], [31, 1]]) { A.kick(b(q), { type: 'deep', vel: 0.8 * v }); A.bass808(b(q), b(0.45), q < 30.4 ? 'D1' : 'A1', { vel: 0.6 * v, drive: 1.6, decay: 3 }); }
for (let q = 29, i = 0; q < 31.4; q += 0.25, i++) tick(q, A.note(OST[7 - (i % 8)]) + (i > 5 ? 12 : 0), 1.2 + 0.08 * i); // the ticking line, read backwards
A.roll(b(29.5), b(31.42), (t, v, i) => A.snare(t, { type: 'lofi', vel: 0.34 * v, pan: i % 2 ? 0.15 : -0.15 }), { from: 0.25, to: 0.125, vel0: 0.2, vel1: 1 });
A.pad(b(29), b(2.45), ['D3', 'A3', 'E4', 'A4'].map(A.note), { type: 'strings', attack: 1.4, release: 0.05, vel: 0.85 });
for (const [u, v] of [[4.22, 0.8], [3.98, 0.9], [3.74, 1]]) { hit(back(u), 'impact-medium-soft', v, 0, { rate: 1.1 }); hit(back(u), 'foley-card-touch', 0.8 * v, 0.2); } // the three lines stand up
hit(29.02, 'vint/Whoosh, Reverse, Riser, Distortion_SFX', 0.001); hit(29.05, 'zip-in-hard', 1); hit(30.2, 'reverse-whoosh-long-strong', 1.3); hit(31.42, 'reverse-whoosh-medium-strong', 1.2); hit(back(26.5), 'reverse-whoosh-short-strong', 1.2);
for (let i = G0 + 7; i >= G0; i--) wood(back(HITS[i]), 0.9, 0, 0.5 + 0.09 * (G0 + 7 - i)); for (let i = 0; i < 70; i++) wood(29.35 + i * 0.013, 0.4, (hash(i * 3.3) - 0.5) * 1.6, 1.7 - i * 0.008);
for (let r = 26; r >= 1; r--) { const q = back(HITS[r]); wood(q, r < 8 ? 1.15 : 0.45, r % 2 ? 0.2 : -0.2, 0.86 + 0.035 * Math.min(r, 14)); }
A.toneSweep(b(29), b(2.45), { from: 'D2', to: 'D5', wave: 'sine', env: 'swell', vel: 0.2, verb: 0.3 });

// ---- home: D major, soft --------------------------------------------------------------------------------------------------------------------------------------------
hit(CUE.home, 'impact-medium-soft', 1.1); hit(CUE.home, 'pop-medium-in', 0.7); hit(CUE.home, 'boom-hit-soft', 0.7);
for (const [p, q, c] of H.spans(31.5, 36.6)) A.pad(b(p), b(q - p) + 0.15, c, { type: 'warm', attack: 0.08, release: 0.4, vel: p > 34 ? 0.55 : 0.75 });
A.sub(b(31.5), b(1.5), 'D2', { vel: 0.5, release: 0.2 }); A.sub(b(33), b(1.4), 'G1', { vel: 0.5, release: 0.2 });
['F#4', 'A4', 'D5', 'E5', 'B4', 'D5', 'A4', 'F#4', 'D5', 'E5'].forEach((n, i) => { const q = 31.5 + i * 0.5; if (q < 35) A.pluck(b(q), n, { type: 'harp', vel: 0.55, pan: i % 2 ? 0.25 : -0.25, bus: 'lead', verb: 0.35 }); });
for (const [q, v, n] of [[31.5, 1, 'D1'], [32.25, 0.5, 'D1'], [33, 0.9, 'G1'], [33.75, 0.5, 'G1'], [34.5, 0.8, 'D1']]) { A.kick(b(q), { type: 'deep', vel: 0.75 * v }); A.bass808(b(q), b(0.7), n, { vel: 0.55 * v, drive: 1.4, decay: 3 }); }
for (const q of [32.5, 34]) { A.rim(b(q), { vel: 0.6 }); A.snare(b(q), { type: 'lofi', vel: 0.4 }); } for (let q = 31.75; q < 34.9; q += 0.25) A.shaker(b(q), { vel: q % 0.5 ? 0.42 : 0.26, tone: 6600 });
hit(CUE.fold, 'mechanical-latch-heavy', 0.8, 0, { rate: 0.8 }); hit(CUE.fold + 0.1, 'foley-wood-slide', 0.9, 0.1, { rate: 0.5 }); // the floor opens
hit(CUE.fold + 0.5, 'faller-1s-soft', 0.9); hit(CUE.fold + 0.55, 'whoosh-slow-soft', 0.9); hit(CUE.fold + 1.1, 'impact-deep-soft', 1.1); heart(35.3, 0.8); heart(CUE.fold + 1.25, 1);
for (const [q, n] of [[35.25, 'A4'], [35.5, 'D5'], [35.75, 'E5'], [36, 'F#5'], [36.25, 'E5'], [36.5, 'D5']]) A.pluck(b(q), n, { type: 'harp', vel: 0.42, pan: q % 0.5 ? 0.2 : -0.2, bus: 'lead', verb: 0.4 }); // one mark, one line of single notes
A.sub(b(35.2), b(2.3), 'A1', { vel: 0.45, attack: 0.3, release: 0.1 }); A.pad(b(36.4), b(2.25), ['A2', 'E3', 'G3', 'D4'].map(A.note), { type: 'warm', attack: 1, release: 0.1, vel: 0.65 });

// ---- one mark becomes the logo, the letters are dominoes -------------------------------------------------------------------------------------------------------------------
hit(CUE.curl, 'zip-in-medium', 1.6); hit(CUE.curl + 0.4, 'whoosh-medium-medium', 1.8, -0.2); A.toneSweep(b(CUE.curl), b(CUE.word - CUE.curl + 0.2), { from: 'A3', to: 'D5', wave: 'sine', env: 'swell', vel: 0.24, verb: 0.35 });
A.kick(b(CUE.curl), { type: 'deep', vel: 0.6 }); A.kick(b(CUE.word), { type: 'deep', vel: 0.7 }); hit(CUE.word + 1.12, 'riser-1s-soft', 0.8);
const N = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6']; for (let i = 0; i < 11; i++) { const q = CUE.word + i * 0.085 + 0.16; wood(q, 1.15, -0.5 + i * 0.1, 0.9 + i * 0.05); A.pluck(b(q), N[i], { type: 'kalimba', vel: 0.27, pan: -0.5 + i * 0.1, bus: 'lead', verb: 0.35 }); }
const F = CUE.word + 1.12; hit(F, 'impact-deep-firm', 0.9); hit(F, 'boom-hit-medium', 0.6); hit(F, 'shimmer-medium-soft', 0.7); A.kick(b(F), { type: 'deep', vel: 1 }); A.sub(b(F), b(1.9), 'D1', { vel: 0.75, attack: 0.004, release: 0.6 });
A.pad(b(F), b(2), ['D3', 'A3', 'E4', 'F#4', 'A4'].map(A.note), { type: 'warm', attack: 0.01, release: 0.6, vel: 0.55 }); ['D5', 'A5', 'F#5'].forEach((n, i) => A.bell(b(F) + i * 0.05, n, { ratio: 2, index: 0.8, dur: 1.8, vel: 0.12, bus: 'lead', verb: 0.45 }));

if (ONLY) for (const [n, x] of ctx.buses) if (n !== 'verb' && n !== 'delay' && (n === 'voice') !== (ONLY === 'voice')) x.opts.mute = 1;
A.render(out, { lufs: -14, truePeak: -1.2, reverb: 'hall', delay: { beats: 0.75, feedback: 0.25 }, sections: S, fadeOut: 0.3 });
