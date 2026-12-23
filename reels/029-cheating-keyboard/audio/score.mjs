// Score for «كيبوردك يغشّك», written on the same CUEs as the picture (js/timeline.mjs). 100 BPM, B flat minor / D flat major.
// Sound brief: every letter has a note. ا ح ب are three steps up (Ab, Bb, C) that ask for a fourth. ك gives it (F, over D flat
// major, with a heart under it). ط gives the wrong one (B natural), and nobody answers. The room is rubber: a bass that slides
// instead of stepping, finger snaps, and keyboard clicks in the place of hi-hats. The groove runs from the first frame. The veil
// slides over the keys and over the music. When the air goes out of the keys the whole band runs down with it; one beat of nothing
// stands before the honest press. Then the notes spell what was sent (ا ح ب ط) and nobody answers, until ك brings the band back.
// Two mixes of the same score. The voice-free one is the bed; the voiced one puts a take on it and lets the bed step back under each phrase.
//   node audio/score.mjs out/music-novoice.wav
//   node audio/score.mjs out/music.wav --voice [--report]   (--report: the buses under each phrase)
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, S, b } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const LIB = '../../assets/sfx-library/';
const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8')); const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on `t`. */
const hit = (t, name, vel = 1, pan = 0, o = {}) => {
  const s = ALL.find((x) => x.id === `sfx-kit/${name}`); if (!s) throw new Error(`no sound ${name}`); const t0 = t - s.sync / (o.rate || 1);
  A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.05, ...o });
};

A.init({ duration: DURATION, bpm: BPM, seed: 29 });
A.bus('drums', { gain: -5 });
A.bus('bass', { gain: -13, duck: 0.5, drive: 1.6 });
A.bus('music', { gain: -8, duck: 0.35, verb: 0.3 });
A.bus('lead', { gain: -7, verb: 0.3, delay: 0.14 });
A.bus('fx', { gain: -3, verb: 0.18 });
A.bus('sfx', { gain: 11, hp: 40 });

// the arc in dB on top of each bus: the hook states it, the secret steps back a little, the last act is the most open one
const ARC = [[0, 1.5], [CUE.erase[0], 1], [CUE.each, 0], [b(17.2), 0.5], [CUE.press2, 1], [b(27), 1], [CUE.press3, -3], [CUE.back - 0.02, -3], [CUE.back, 1.5], [DURATION, 1.5]];
// ---- the voice (audio/vo/fahad2.wav), cut at its own silences and never stretched: [time in the film, from, to, dB to reach -20 RMS] ----------
const VOICED = process.argv.includes('--voice');
const VO = VOICED ? [
  [0.04, 0, 2.42, -0.8], //                        your finger slips and your keyboard covers for you
  [2.74, 2.89, 3.7, -1.8], [3.66, 3.97, 4.86, 3.2], //  you pressed Taa / and Kaf came out
  [4.98, 5.22, 7.6, -0.2], //                      because your phone expects what you will type
  [7.8, 7.765, 9.03, 2.6], [9.17, 9.155, 10.25, 0.2], // and the letter it expects / its place grows
  [10.62, 10.72, 11.6, 1.4], //                    and you do not know
  [13.22, 13.005, 13.75, 2.3], //                  and it came out right ("the same touch" is on screen, so the voice leaves it out)
  [14.55, 14.295, 15.74, -1.5], //                 and without its help?
  [18.97, 16.53, 17.63, -0.1], //                  and he saw it too
  [20.75, 18.18, 19.09, 3.3], [21.82, 19.235, 20.08, 4.3], // a cheat / but on your side
] : [];
A.bus('voice', { gain: 14, hp: 85, comp: { threshold: -26, ratio: 4, attack: 0.002, release: 0.09, makeup: 6 }, eq: [{ type: 'peak', f: 260, g: -2, q: 0.9 }, { type: 'high', f: 5500, g: -3 }] }); // the master shelf lifts the s sounds, so they come down here
for (const [t, a, z, g] of VO) A.sample(t, 'audio/vo/fahad2.wav', { align: 'start', from: a, dur: z - a, fade: 0.02, fadeIn: a ? 0.012 : 0.001, bus: 'voice', vel: 10 ** (g / 20), verb: 0.03 });
// how far the bed is down (0..1): 80 ms down, 0.3 s back up; two phrases closer than 0.35 s are one
const DIP = []; for (const [t, a, z] of VO) { const e = t + z - a; const last = DIP[DIP.length - 1]; if (last && t - last[1] < 0.35) last[1] = e; else DIP.push([t, e, t < 1 || t > CUE.cheat ? 1.2 : 1]); } // the first and the last phrase stand in the loudest music
const dip = DIP.flatMap(([t, e, k]) => [[Math.max(0, t - 0.06), 0], [Math.max(0.001, t + 0.02), k], [e - 0.02, k], [e + 0.28, 0]]); if (!dip.length) dip.push([0, 0]);
const at = (P, t) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t <= P[i][0]) return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * (t - P[i - 1][0])) / Math.max(1e-6, P[i][0] - P[i - 1][0]); return P[P.length - 1][1]; };
const TIMES = [...new Set([...ARC, ...dip].map(([t]) => t))].sort((x, y) => x - y);
for (const [n, g, arc, duck] of [['drums', -1, 1, 10], ['bass', -12, 1, 9.5], ['music', -4, 1, 9], ['lead', -4, 1, 13], ['fx', -3, 0, 8], ['sfx', 11, 0, 9]]) A.automate(n, 'gain', TIMES.map((t) => [t, g + arc * at(ARC, t) - duck * at(dip, t)]));

const NOTE = { alif: 'Ab4', ha: 'Bb4', ba: 'C5', kaf: 'F5', ta: 'B4' };
const H = A.harmony([[0, 'Bbm9'], [1.5, 'Dbmaj9'], [4.5, 'Gbmaj7'], [6, 'Dbmaj9'], [8, 'Bbm9'], [11.5, 'Gbmaj7'], [15.25, 'Ab7sus4'], [17.25, 'Bbm9'], [20.25, 'Dbmaj9'], [24, 'Gbmaj7'], [33.5, 'Dbmaj9'], [36, 'Gbmaj7'], [37.5, 'Ab7sus4'], [40, 'Dbmaj9']], { oct: 4 });

// ---- pads: dark in the question, open when ك is there ----------------------------------------------------------------------------------
const spans = H.spans(0, 43).filter(([p]) => p !== 24); const voiced = A.voiceLead(spans.map(([, , c]) => c), 61); const OPEN = [1.5, 6, 20.25, 33.5, 40];
spans.forEach(([p, q], i) => A.pad(b(p), b(q - p) + 0.1, voiced[i], { type: OPEN.includes(p) || p > 33 ? 'air' : 'dark', attack: OPEN.includes(p) ? 0.02 : 0.2, release: 0.4, vel: p < 20 ? 0.75 : 0.9 }));
A.pad(b(24), b(3), H.at(24), { type: 'dark', attack: 0.1, release: 0.6, vel: 0.5 });
A.automate('music', 'lp', [[0, 5200], [b(1.45), 3000], [b(1.5), 9000], [b(4.4), 6000], [b(6), 9000], [b(7.9), 5000], [b(8.4), 2500], [b(15), 5000], [b(17.2), 9000], [b(17.45), 1200], [b(20.2), 1800], [b(20.3), 12000], [b(25.25), 7000], [b(27), 500], [CUE.press3, 900], [b(33.3), 1800], [b(33.5), 14000]]);
for (const n of ['drums', 'lead', 'bass']) A.automate(n, 'lp', [[0, 18000], [CUE.veil, 18000], [CUE.veil + 0.18, n === 'bass' ? 700 : 1700], [CUE.press2 - 0.02, n === 'bass' ? 900 : 2600], [CUE.press2, 18000], [DURATION, 18000]]); // the veil is a wall for the music too

// ---- the groove: a tresillo with a sliding bass, snaps, and keys instead of hats ---------------------------------------------------------
// bars are counted from `one`; a section may start inside a bar and stays on the grid. After the stop at press2 and at back, the hit is the new one.
const bar = (pat, p, q, one, o = {}) => A.steps(pat, { from: b(one + Math.floor((p - one) / 4) * 4), to: b(q), ...o }).filter((h) => h.t >= b(p) - 0.01);
const kicks = (p, q, one, v = 1) => { for (const h of bar('X.....x.....X.x.', p, q, one)) A.kick(h.t, { type: 'soft', vel: 0.8 * v * h.vel }); };
const snaps = (p, q, one, v = 1, clap = 0) => { for (const h of bar('....X.......X...', p, q, one)) { A.snap(h.t, { vel: 1.3 * v }); if (clap) A.clap(h.t, { vel: clap * v }); } };
const typed = (p, q, one, v = 1) => { for (const h of bar('..x..x.x..x.x..x', p, q, one, { swing: 0.1, humanize: 0.004 })) hit(h.t, h.i % 5 === 2 ? 'keyboard-letter-medium' : 'keyboard-letter-soft', 0.5 * v * h.vel, [-0.45, 0.4, -0.2, 0.3][h.i % 4], { rate: 1.05 + (h.i % 3) * 0.12 }); };
const shake = (p, q, one, v = 1) => { for (const h of bar('x.o.x.o.x.o.x.oo', p, q, one, { swing: 0.1 })) A.shaker(h.t, { vel: 0.55 * v * h.vel, pan: 0.2 }); };
const line = (p, q, one) => { const N = []; for (let t = one + Math.floor((p - one) / 4) * 4; t < q; t += 4) { const add = (o, d, iv, slide) => { if (t + o < q && t + o >= p - 0.01) { const root = H.at(t + o).root; const n = (root > 40 ? root - 12 : root) + iv; N.push({ t: b(t + o), dur: b(Math.min(d, q - t - o)), note: n, slide, vel: 0.8, decay: 0.8 }); } }; add(0, 1.4, 0, false); add(1.5, 0.45, 7, true); add(2, 0.9, 12, true); add(3, 0.45, 0, true); add(3.5, 0.45, 7, false); } return N; };
const low = (p, q, one) => A.bassLine(line(p, q, one), { glide: 0.09, drive: 2 });
const figure = (p, q, one, vel) => { for (const h of bar('..x..x....x..x..', p, q, one, { swing: 0.1 })) { const c = H.at(h.t / b(1)); A.pluck(h.t, c[[2, 1, 3, 0][(h.i + h.bar) % 4] % c.length] + 12, { type: 'marimba', vel: vel * h.vel, pan: h.i % 2 ? 0.35 : -0.35, bus: 'lead' }); } };
const chords = (p, q, one, v = 0.3) => { for (const h of bar('x..x..x.', p, q, one)) A.keys(h.t, b(0.4), H.at(h.t / b(1)), { type: 'ep', vel: v * h.vel }); };
const band = (p, q, one, { v = 1, clap = 0, fig = 0.36, sh = 0, ep = 0 } = {}) => { kicks(p, q, one, v); snaps(p, q, one, v, clap); typed(p, q, one, v); low(p, q, one); if (fig) figure(p, q, one, fig); if (sh) shake(p, q, one, sh); if (ep) chords(p, q, one, ep); };
band(0, 7.5, 0, { ep: 0.24, sh: 0.8 }); A.kick(CUE.wrote, { type: 'soft', vel: 0.8 });
[7.5, 7.75, 8, 8.25].forEach((p, i) => A.snap(b(p), { vel: 0.35 + i * 0.14 })); // the four letters that go back out are the fill
band(8.5, 17.25, 0, { sh: 0.9 }); A.kick(b(8.5), { type: 'soft', vel: 0.9 }); A.kick(CUE.bb, { type: 'soft', vel: 0.85 }); chords(13, 17.25, 0, 0.22);
kicks(17.25, 19.75, 0, 0.8); snaps(17.25, 19.75, 0, 0.6); typed(17.25, 20, 0, 0.8); low(17.25, 19.75, 0); // under the plain keyboard the band plays on behind a wall
band(20.25, 27, 20.25, { clap: 0.28, fig: 0.4, sh: 1, ep: 0.26 }); // it runs into the tape stop at `deflate`
band(33.5, 38.5, 33.5, { clap: 0.34, fig: 0.44, sh: 1.2, ep: 0.36 });
kicks(40, 41, 40); A.snap(b(40.5), { vel: 0.6 }); typed(40, 41, 40);

// ---- voices --------------------------------------------------------------------------------------------------------------------------------
const letter = (t, n, vel = 0.9, pan = 0) => { A.pluck(t, n, { type: 'kalimba', vel, pan, bus: 'lead', verb: 0.35 }); A.pluck(t + 0.004, A.note(n) + 12, { type: 'marimba', vel: vel * 0.3, pan, bus: 'lead' }); };
const love = (t, v = 1) => { letter(t, NOTE.kaf, v); A.bell(t, 'F5', { ratio: 2.01, index: 0.9, dur: 1.6, vel: 0.22 * v, bus: 'lead', verb: 0.5 }); A.pluck(t + 0.02, 'Db5', { type: 'kalimba', vel: 0.55 * v, bus: 'lead' }); A.pluck(t + 0.04, 'Ab4', { type: 'kalimba', vel: 0.45 * v, bus: 'lead' }); };
/** Words push up through rubber from right to left: a stretch, then small pops that walk across the room. */
const words = (t, n = 4, v = 1) => { hit(t, 'transform-stretch', 0.55 * v, 0.2, { rate: 1.25 }); for (let i = 0; i < n; i++) hit(t + 0.05 + i * 0.065, 'pop-small-out', 0.75 * v, 0.55 - (1.1 * i) / Math.max(1, n - 1), { rate: 0.85 + i * 0.07 }); };
const sink = (t, v = 1) => hit(t, 'transform-shrink', 0.5 * v, 0, { rate: 1.3 });
/** The thumb: glass on film, film on rubber. */
const press = (t, v = 1) => { hit(t, 'foley-glass-touch', 1.2 * v, 0.1, { rate: 0.8 }); hit(t, 'impact-deep-soft', 1 * v); hit(t, 'foley-plastic-touch', 0.8 * v, 0.1); A.goo(t + 0.01, 0.16, { f0: 210, f1: 120, vel: 0.35 * v }); };
const lift = (t, v = 1) => { hit(t, 'pop-medium-in', 0.7 * v, 0.3, { rate: 0.8 }); hit(t + 0.06, 'swish-soft', 0.7 * v, 0.4); };

// ---- 1: you pressed ط, it wrote ك -----------------------------------------------------------------------------------------------------------
hit(0.02, 'transform-stretch', 0.7, 0.1, { rate: 0.8 }); hit(b(0.75), 'swish-medium', 1, 0.4); A.gap(CUE.press1 - 0.12, CUE.press1 - 0.004, { buses: ['drums', 'bass', 'music'], fade: 0.03 });
press(CUE.press1, 1.1); A.kick(CUE.press1, { type: 'soft', vel: 1 }); A.sub(CUE.press1, b(0.5), 'Db2', { vel: 0.7, attack: 0.004, release: 0.1 }); love(CUE.press1 + 0.03, 0.95); hit(CUE.press1 + 0.03, 'pop-large-bubble', 0.8, -0.1);
lift(CUE.lift1); A.heartbeat(b(3.5), { vel: 0.6 }); sink(CUE.did - 0.2); words(CUE.did, 4, 0.8); letter(CUE.did + 0.18, NOTE.ta, 0.5, 0.3); words(CUE.wrote, 5, 0.9); hit(CUE.wrote + 0.2, 'pop-large-bubble', 0.8, -0.1); love(CUE.wrote + 0.2, 0.75);
// ---- the letters go back ------------------------------------------------------------------------------------------------------------------------
[NOTE.kaf, NOTE.ba, NOTE.ha, NOTE.alif].forEach((n, i) => { hit(CUE.erase[i], 'keyboard-letter-firm', 1.2, 0.2 - i * 0.15, { rate: 0.9 }); hit(CUE.erase[i], 'pop-small-in', 0.9, 0.2 - i * 0.15, { rate: 1.1 - i * 0.1 }); letter(CUE.erase[i], n, 0.5, 0.2 - i * 0.15); });
sink(CUE.erase[0] - 0.05); hit(CUE.level, 'transform-deflate', 0.8, 0, { rate: 1.2 }); hit(CUE.level + 0.05, 'whoosh-medium-medium', 0.8, 0.3);
// ---- 2: with every letter it guesses the next one ---------------------------------------------------------------------------------------------------
words(CUE.each, 4, 0.8); sink(CUE.guess - 0.1, 0.8); words(CUE.guess, 6, 0.8); sink(CUE.grow - 0.2);
[[CUE.a, NOTE.alif, 0], [CUE.h, NOTE.ha, 0.35], [CUE.bb, NOTE.ba, -0.35]].forEach(([t, n, pan], i) => { press(t, 0.8); hit(t, 'keyboard-letter-firm', 1, pan); letter(t + 0.02, n, 0.95, pan); hit(t + 0.07, 'transform-grow', 0.75, pan * -1, { rate: 1.15 - i * 0.1 }); [0.09, 0.14, 0.19].forEach((d, k) => hit(t + d, 'pop-small-bubble', 0.55, (k - 1) * 0.5, { rate: 0.9 + k * 0.12 })); lift(t + 0.16, 0.5); });
hit(CUE.swell, 'transform-inflate', 1.2, 0.2, { rate: 0.8 }); A.goo(CUE.swell, b(1.6), { f0: 90, f1: 330, vel: 0.32 }); A.toneSweep(CUE.swell, b(1.9), { from: 'Db3', to: 'Db5', wave: 'sine', env: 'swell', vel: 0.16, verb: 0.3 });
words(CUE.grow, 6, 0.9); hit(CUE.veil, 'swipe-medium-firm', 1.4, 0.3, { rate: 0.8 }); hit(CUE.veil + 0.5, 'foley-plastic-touch', 0.8, -0.4); // the plain keyboard slides over it
// the thumb flies between the letters, the camera leans in on ك
[[CUE.a - 0.26, 0.3], [CUE.h - 0.3, -0.2], [CUE.bb - 0.24, 0.3], [CUE.bb + 0.5, -0.3]].forEach(([t, pan]) => hit(t, 'swish-soft', 0.75, pan)); hit(b(14.1), 'whoosh-slow-soft', 0.8, 0.1);
[0, 1, 2, 3].forEach((i) => hit(CUE.swell + 0.16 + i * 0.13, 'pop-small-bubble', 0.6, 0.45 - i * 0.3, { rate: 0.8 + i * 0.1 })); // four neighbours give way
// ---- 3: the same place again --------------------------------------------------------------------------------------------------------------------------
A.gap(CUE.press2 - 0.3, CUE.press2 - 0.004, { buses: ['drums', 'bass', 'music'], fade: 0.04 });
press(CUE.press2, 1.2); hit(CUE.press2 - 0.2, 'swish-medium', 0.9, 0.35); hit(CUE.press2, 'boom-hit-medium', 0.9); A.kick(CUE.press2, { type: 'soft', vel: 1 }); love(CUE.press2 + 0.02, 1.1); hit(CUE.press2 + 0.03, 'pop-large-bubble', 0.9, -0.1); hit(CUE.press2 + 0.05, 'shimmer-medium-soft', 0.6); hit(CUE.show, 'swipe-medium-firm', 1.6, -0.2, { rate: 0.85 }); hit(CUE.show + 0.12, 'transform-inflate', 0.7, 0, { rate: 1.1 }); love(CUE.show + 0.12, 0.7); words(CUE.press2 + 0.06, 4, 0.8); sink(CUE.lift2, 0.8); lift(CUE.lift2); A.heartbeat(b(22.5), { vel: 0.8 }); A.heartbeat(b(23.5), { vel: 0.8 });
// ---- 4: and if it did not cheat? the air goes out of the keys and out of the music ----------------------------------------------------------------------
words(CUE.ask, 5, 0.9); hit(CUE.ask + 0.3, 'keyboard-letter-firm', 1, 0.1); hit(CUE.ask + 0.3, 'pop-small-in', 0.7);
hit(CUE.deflate, 'transform-deflate', 1.3, 0, { rate: 0.62 }); hit(CUE.deflate, 'digital-power-down', 0.7, 0, { rate: 0.8 }); A.toneSweep(CUE.deflate, 1.0, { from: 'Db4', to: 'Db2', wave: 'sine', vel: 0.3, verb: 0.2 });
A.tapeStop(CUE.deflate, b(1.75)); hit(CUE.deflate + 0.75, 'swish-soft', 0.7, 0.4); A.heartbeat(b(26.5), { vel: 0.8 });
A.gap(b(27), CUE.press3 - 0.004, { buses: ['drums', 'bass', 'music'], fade: 0.05 }); // one beat of nothing, then only what the thumb does
// ---- 5: the honest press ----------------------------------------------------------------------------------------------------------------------------------
hit(CUE.press3, 'foley-glass-touch', 1.5, 0.1, { rate: 0.75 }); hit(CUE.press3, 'keyboard-letter-firm', 1.4, 0.1, { rate: 0.8 }); hit(CUE.press3, 'impact-medium-soft', 0.9);
A.pluck(CUE.oops, NOTE.ta, { type: 'kalimba', vel: 1.1, bus: 'lead', verb: 0.5 }); A.pluck(CUE.oops + 0.006, 'C5', { type: 'kalimba', vel: 0.5, bus: 'lead', verb: 0.5 }); hit(CUE.oops, 'boom-drop-medium', 1.25); hit(CUE.oops, 'impact-deep-hard', 1.1); A.sub(CUE.oops, 1.4, 'B1', { vel: 0.6, attack: 0.004, release: 0.6 }); hit(CUE.oops + 0.02, 'transform-stretch', 0.8, 0, { rate: 0.7 }); lift(CUE.press3 + 0.6, 0.6);
hit(CUE.read, 'pop-small-in', 1.1, -0.25, { rate: 1.3 }); hit(CUE.read + 0.14, 'pop-small-in', 1.2, -0.35, { rate: 1.5 }); hit(CUE.read + 0.02, 'notification-message-in-soft', 0.7, -0.2, { rate: 0.8 });
// the message, sung as it was sent: ا ح ب, and then the wrong one. A pulse under it, and nobody answers
[[29.5, 'Ab4'], [30, 'Bb4'], [30.5, 'C5'], [31, 'B4']].forEach(([p, n], i) => { letter(b(p), n, i === 3 ? 1 : 0.8, 0.3 - i * 0.2); hit(b(p), 'keyboard-letter-soft', 0.7, 0.3 - i * 0.2, { rate: 0.85 }); }); A.pluck(b(31), 'B3', { type: 'kalimba', vel: 0.7, bus: 'lead', verb: 0.5 });
[29.5, 30.5, 31.5, 32.5].forEach((p) => A.heartbeat(b(p), { vel: 0.9 })); hit(CUE.oops + 0.35, 'whoosh-slow-soft', 0.8, 0.2);
[32, 32.5, 32.75, 33, 33.125, 33.25, 33.375].forEach((p, i) => A.snap(b(p), { vel: 0.22 + i * 0.09 })); A.pad(CUE.oops, b(5.1), ['Bb2', 'F3', 'Db4'].map(A.note), { type: 'dark', attack: 0.05, release: 0.12, vel: 1 }); hit(CUE.back, 'riser-1s-soft', 0.7); hit(CUE.back, 'reverse-whoosh-medium-strong', 1);
// ---- 6: ك comes back ------------------------------------------------------------------------------------------------------------------------------------------
hit(CUE.back, 'transform-inflate', 1.2, -0.1, { rate: 0.95 }); hit(CUE.back, 'boom-hit-medium', 1); hit(CUE.back + 0.02, 'pop-large-out', 1.1, 0.4); hit(CUE.back, 'appear-burst', 0.6); A.crash(CUE.back, { vel: 0.24, dur: 1.8 }); love(CUE.back + 0.01, 1.15); A.boing(CUE.back + 0.05, { f: 349, vel: 0.12 });
words(CUE.cheat, 3); words(CUE.sake, 5, 1.2); [NOTE.alif, NOTE.ha, NOTE.ba, NOTE.kaf].forEach((n, i) => letter(CUE.sake + b(i * 0.25), n, 0.8, -0.3 + i * 0.2)); hit(CUE.sake + 0.1, 'shimmer-medium-bright', 0.5, -0.2);
A.heartbeat(b(37.5), { vel: 0.8 });
// the answer the message was missing, over the full band
[[34.5, 'Ab5'], [34.75, 'F5'], [35, 'Db5'], [35.5, 'F5'], [37.25, 'C6'], [37.5, 'Ab5'], [37.75, 'F5'], [38, 'Eb5']].forEach(([p, n], i) => letter(b(p), n, 0.6, i % 2 ? 0.3 : -0.3));
// ---- 7: it eats the keyboard, pulls together, and draws the mark ---------------------------------------------------------------------------------------------
A.kick(CUE.eat, { type: 'soft', vel: 1 }); hit(CUE.eat, 'boom-hit-soft', 0.8); hit(CUE.eat, 'transform-fill', 1.4, 0.2); hit(CUE.eat, 'pop-large-in', 1.4, 0.1); hit(CUE.eat, 'impact-medium-soft', 1); hit(CUE.eat, 'whoosh-slow-medium', 0.9, -0.2); sink(CUE.eat - 0.05); A.goo(CUE.eat + 0.03, 0.36, { f0: 110, f1: 420, vel: 0.4 }); hit(CUE.eat + 0.34, 'transform-morph', 1.1, 0, { rate: 1.1 }); A.goo(CUE.eat + 0.4, 0.42, { f0: 520, f1: 150, vel: 0.34 });
A.gap(CUE.eat + 0.05, CUE.mark - 0.004, { buses: ['drums', 'bass', 'music'], fade: 0.1 }); hit(CUE.mark, 'reverse-whoosh-medium-strong', 0.7);
hit(CUE.mark, 'boom-hit-medium', 1); hit(CUE.mark, 'pop-large-out', 1.5); hit(CUE.mark, 'impact-medium-firm', 0.9); hit(CUE.mark, 'impact-deep-firm', 0.8); A.kick(CUE.mark, { type: 'soft', vel: 1 }); A.sub(CUE.mark, 0.5, 'Db2', { vel: 0.7, attack: 0.004, release: 0.2 }); A.crash(CUE.mark, { vel: 0.2, dur: 1.6 });
[NOTE.alif, NOTE.ha, NOTE.ba].forEach((n, i) => letter(CUE.mark + b(i / 3), n, 0.75, -0.2 + i * 0.2));
words(CUE.word, 5, 1.1); hit(CUE.word, 'pop-medium-out', 1.3); love(CUE.word, 1.2); A.kick(CUE.word, { type: 'soft', vel: 0.9 }); hit(CUE.word, 'impact-deep-soft', 0.9); A.sub(CUE.word, 0.8, 'Db2', { vel: 0.65, attack: 0.004, release: 0.5 }); A.bell(CUE.word, 'Db6', { ratio: 2.01, index: 0.8, dur: 1.2, vel: 0.18, bus: 'lead', verb: 0.5 });

A.render(out, { lufs: -14, fadeOut: 0.45, eq: [{ type: 'high', f: 4200, g: 4 }, { type: 'low', f: 90, g: -2 }], reverb: 'plate', delay: { beats: 0.75, feedback: 0.24 }, sections: VOICED ? Object.fromEntries(VO.map(([t, a, z], i) => [`vo${i}`, [t, t + z - a]])) : S });
