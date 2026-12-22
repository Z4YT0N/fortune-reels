// Score for «القطوة», written on the same CUEs as the picture (js/timeline.mjs).
// Sound brief: she is a cat walk. A plucked bass that creeps in C minor, finger snaps, a swinging ride, a hand drum, a dry marimba. The music is
// her: it plays only while she moves. When she freezes it stops dead, one flick of the tail is one flick of the bass, then
// nothing at all. The dot lands, the ground falls as sand, and the same bass comes back in C major with air around it.
// Every visible move has one recorded hit (sfx-kit, CC0) on its sync point.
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
  const s = ALL.find((x) => x.id === `sfx-kit/${name}`); if (!s) throw new Error(`no sound ${name}`);
  const t0 = t - s.sync / (o.rate || 1);
  A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.07, ...o });
};

A.init({ duration: DURATION, bpm: BPM, seed: 22 });
A.bus('drums', { gain: -6 });
A.bus('bass', { gain: -15, duck: 0.4, drive: 1.6 });
A.bus('pizz', { gain: -3, duck: 0.15, verb: 0.08 });
A.bus('music', { gain: -8, duck: 0.25, verb: 0.3 });
A.bus('lead', { gain: -8, verb: 0.24, delay: 0.1 });
A.bus('fx', { gain: -8, verb: 0.25 });
A.bus('sfx', { gain: 9, hp: 45 });

const SW = 0.17; //                                  how late the off-beats are: a shuffle
const off = (n) => { const w = Math.floor(n); const r = n - w; return b(w + (Math.abs(r - 0.5) < 0.01 ? 0.5 + SW : r)); };
/** The creeping bass: a plucked string over a soft sine. */
const bass = (beat, n, len = 0.9, vel = 1) => { const t = off(beat); A.pluck(t, n, { type: 'ks', dur: b(len) + 0.2, bright: 0.34, vel: 0.95 * vel, bus: 'pizz', verb: 0.06 }); A.sub(t, b(len) * 0.8, n, { vel: 0.72 * vel, attack: 0.006, release: 0.09 }); };
const dry = (beat, ns, vel = 0.4, pan = 0.25) => ns.forEach((n, i) => A.pluck(off(beat), n, { type: 'marimba', dur: 0.4, vel: vel * (1 - i * 0.1), pan, bus: 'lead', verb: 0.14 }));
const snap = (beat, vel = 0.9) => { A.snap(off(beat), { vel, pan: -0.12, verb: 0.3 }); A.rim(off(beat), { vel: 0.16 * vel, pan: 0.1 }); };
/** A ride cymbal that swings (ding, ding-a ding) and a hand drum that answers it. */
const brush = (p, q, vel = 1) => { for (let i = p; i < q - 0.01; i += 1) { A.ride(off(i), { vel: 0.15 * vel, pan: 0.3 }); if (Math.round(i) % 2 === 1 && i + 0.5 < q) A.ride(off(i + 0.5), { vel: 0.1 * vel, pan: 0.3 }); if (Math.round(i) % 2 === 0 && i + 0.5 < q) A.conga(off(i + 0.5), 'G3', { vel: 0.3 * vel, pan: -0.35 }); if (Math.round(i) % 4 === 3 && i + 0.75 < q) { A.conga(b(i + 0.33), 'C4', { vel: 0.22 * vel, pan: -0.25 }); A.conga(off(i + 0.5), 'G3', { vel: 0.34 * vel, pan: -0.4 }); } } };
const thump = (beat, vel = 0.8) => A.kick(off(beat), { type: 'soft', vel });

// ---- she moves: the cat walk ---------------------------------------------------------------------------------------------------------
const WALK = ['C2', 'Eb2', 'F2', 'F#2', 'G2', 'F2', 'Eb2', 'B1'];
WALK.forEach((n, i) => bass(i, n, 0.85)); bass(8, 'C2', 0.7); bass(8.5, 'G1', 0.35, 0.8);
[2.5, 6.5].forEach((p, i) => bass(p, i ? 'D2' : 'E2', 0.35, 0.65));
[1, 3, 5, 7].forEach((p) => snap(p)); brush(0, 9); [0, 2.5, 4, 6.5, 8].forEach((p) => thump(p, p % 1 ? 0.45 : 0.75));
[[0.5, ['Eb4', 'A4']], [1.5, ['Eb4', 'A4']], [3.5, ['D4', 'Ab4']], [4.5, ['Eb4', 'Bb4']], [5.5, ['D4', 'Ab4']], [7.5, ['B3', 'F4']]].forEach(([p, c], i) => dry(p, c, 0.36, i % 2 ? 0.35 : -0.3));
[[2, 'G4'], [2.5, 'A4'], [3, 'C5'], [6, 'C5'], [6.5, 'A4'], [7, 'Ab4']].forEach(([p, n], i) => A.bell(off(p), n, { ratio: 4, index: 0.6, dur: 0.9, vel: 0.2, pan: 0.2 - 0.08 * i, bus: 'lead', verb: 0.3 }));
hit(0.03, 'pop-medium-bubble', 0.9, 0.2); hit(b(4), 'swish-soft', 0.5, 0.3);
hit(CUE.hookOut + 0.12, 'swipe-medium-soft', 0.7, 0.2); hit(CUE.ask + 0.1, 'swipe-medium-firm', 0.8, 0.2); hit(CUE.ask + 0.36, 'pop-small-in', 0.8, -0.1); hit(b(8.45) + 0.1, 'swipe-fast-soft', 0.6, 0.1);

// ---- the film photographs itself --------------------------------------------------------------------------------------------------------
hit(CUE.snap, 'mechanical-shutter-heavy', 1.7); hit(CUE.snap + 0.005, 'impact-light-hard', 0.7); A.shutter(CUE.snap, { vel: 0.8 });
hit(CUE.snap + 0.3, 'whoosh-medium-medium', 0.8, 0.25); hit(CUE.card, 'foley-card-touch', 1.4, 0.4); hit(CUE.card, 'impact-medium-soft', 0.8, 0.3);
bass(10, 'Ab1', 0.9); bass(11, 'G1', 1.1); snap(11, 0.7); brush(10, 12.4, 0.8); dry(10.5, ['C4', 'F#4'], 0.42, -0.3); dry(11.5, ['B3', 'F4'], 0.42, 0.3); thump(10, 0.6);
hit(CUE.none + 0.1, 'swipe-medium-firm', 0.8, 0.2); hit(CUE.none + 0.42, 'swipe-medium-soft', 0.7, 0);
// the paw: up, and through
hit(CUE.swat - 0.36, 'swish-soft', 1, -0.5); A.toneSweep(CUE.swat - 0.42, 0.34, { from: 'C4', to: 'G4', wave: 'sine', env: 'swell', vel: 0.16, pan: -0.3 });
hit(CUE.swat, 'whoosh-fast-hard', 1.1, 0); hit(CUE.swat, 'impact-medium-hard', 1.2, 0.1); hit(CUE.swat, 'props-book-close', 1.1, 0.1); hit(CUE.swat + 0.02, 'foley-card-slide', 1.1, 0.5); hit(CUE.swat + 0.2, 'whoosh-medium-soft', 0.9, 0.7);
// the chase: twice as many feet
['C2', 'C2', 'D2', 'Eb2', 'E2', 'F2'].forEach((n, i) => bass(12.5 + i * 0.5, n, 0.38, 0.95)); [13, 14, 15].forEach((p) => snap(p, 0.95)); brush(12.5, 15.4, 1.25); [12.5, 13.5, 14.5].forEach((p) => thump(p, 0.7));
[[13, 'C5'], [13.5, 'Eb5'], [14, 'F5'], [14.5, 'F#5'], [15, 'G5']].forEach(([p, n], i) => dry(p, [n], 0.42, -0.3 + i * 0.14));

// ---- she stops, and the music with her -----------------------------------------------------------------------------------------------------
hit(CUE.halt, 'click-snap-firm', 1.5, 0.3); hit(CUE.halt, 'impact-light-hard', 0.9, 0.3); A.pluck(CUE.halt, 'B1', { type: 'ks', dur: 0.12, bright: 0.2, vel: 0.9, bus: 'pizz' });
hit(CUE.where + 0.12, 'swipe-slow-soft', 0.8, 0.1); A.pluck(CUE.where + 0.05, 'G4', { type: 'marimba', vel: 0.5, bus: 'lead', verb: 0.5 }); A.pluck(CUE.where + b(0.5 + SW), 'C#5', { type: 'marimba', vel: 0.5, pan: 0.2, bus: 'lead', verb: 0.6 });
// one flick of the tail, one flick of the bass
CUE.flicks.forEach((t, i) => { const p = t / b(1); hit(t + 0.1, 'swish-soft', 1, -0.6); hit(t + 0.01, 'foley-plastic-touch', 0.8, -0.5, { rate: 1 + i * 0.05 }); A.pluck(t, ['C2', 'Eb2', 'F2', 'F#2'][i], { type: 'ks', dur: 0.5, bright: 0.36, vel: 0.95, pan: -0.3, bus: 'pizz' }); A.sub(t, 0.2, ['C2', 'Eb2', 'F2', 'F#2'][i], { vel: 0.6 }); if (i > 0) A.snap(t + b(0.375), { vel: 0.35 + 0.1 * i, pan: 0.2 }); void p; });
hit(CUE.tail + 0.12, 'swipe-medium-firm', 0.8, 0.2);
A.pluck(b(21.5), 'G2', { type: 'ks', dur: 0.35, bright: 0.3, vel: 0.7, pan: -0.2, bus: 'pizz' }); hit(b(21.95) + 0.12, 'swipe-slow-soft', 0.6, 0.1);

// ---- nothing. then the dot lets go -------------------------------------------------------------------------------------------------------------
[0, 0.07, 0.13, 0.18, 0.225, 0.265, 0.3, 0.335, 0.365].forEach((d, i) => hit(CUE.fall - 0.4 + d, 'click-hover-firm', 0.5 + 0.09 * i, 0.4, { rate: 0.9 + 0.03 * i, verb: 0 }));
A.toneSweep(CUE.fall, CUE.rain - CUE.fall - 0.02, { from: 'G5', to: 'C4', wave: 'sine', env: 'swell', vel: 0.24, pan: 0.3, verb: 0.25 });
hit(CUE.rain, 'impact-deep-hard', 1.3); hit(CUE.rain, 'cinematic-drum-big', 1); hit(CUE.rain, 'pop-large-in', 1, 0.3); A.sub(CUE.rain, 0.9, 'C1', { vel: 0.9, attack: 0.003, release: 0.7 });
// sand: thousands of grains, dense at first, from the right to the left, then the last few
A.noiseHit(CUE.rain + 0.03, 1.7, { bp: 5200, q: 0.5, attack: 0.12, decay: 2.6, sweepTo: 1900, vel: 0.42, verb: 0.2 }); A.noiseHit(CUE.rain + 0.1, 1.3, { hp: 7000, attack: 0.1, decay: 3.4, vel: 0.2, pan: -0.3 });
for (let i = 0; i < 150; i++) { const u = (i / 150) ** 1.9; A.tick(CUE.rain + 0.06 + 1.9 * u + 0.01 * ((i * 7) % 5), { bright: 2600 + ((i * 137) % 47) * 110, pan: 0.7 - 1.4 * (((i * 61) % 100) / 100), vel: 0.1 + 0.12 * (1 - u) }); }

// ---- she was there all along: C major, and air ----------------------------------------------------------------------------------------------------
const pad = (p, q, ns, vel, o = {}) => A.pad(b(p), b(q - p) + 0.1, ns.map((n) => A.note(n)), { type: 'air', attack: 0.3, release: 0.6, vel, ...o });
pad(24.3, 26.75, ['F3', 'C4', 'E4', 'A4'], 0.85, { attack: 0.5 }); pad(26.75, 28.25, ['C3', 'G3', 'D4', 'E4', 'B4'], 0.9, { attack: 0.03 }); pad(28.25, 30, ['A3', 'E4', 'G4', 'B4'], 0.8); pad(30, 32, ['F3', 'C4', 'E4', 'G4'], 0.9); pad(32, 33.9, ['G3', 'C4', 'D4', 'F4'], 0.8, { release: 0.1 });
hit(CUE.front, 'shimmer-medium-soft', 0.9, 0.1); ['F4', 'A4', 'C5', 'E5'].forEach((n, i) => A.pluck(CUE.front + i * 0.09, n, { type: 'harp', vel: 0.42, pan: 0.4 - i * 0.2, bus: 'lead', verb: 0.45 }));
bass(25.25, 'F1', 1.3, 0.9); bass(26.5, 'G1', 0.3, 0.7);
// the eyes, the whiskers
hit(CUE.eyes, 'pop-medium-bubble', 1.1, -0.1); hit(CUE.eyes + 0.03, 'notification-success-sparkle', 0.8); hit(CUE.eyes, 'impact-deep-soft', 0.7); ['G5', 'C6'].forEach((n, i) => A.bell(CUE.eyes + i * 0.07, n, { ratio: 3.5, index: 0.9, dur: 1.5, vel: 0.32, pan: i ? 0.3 : -0.3, bus: 'lead', verb: 0.5 }));
for (let i = 0; i < 6; i++) { const t = CUE.eyes + 0.18 + i * 0.045; A.pluck(t, ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'][i], { type: 'ks', dur: 0.35, bright: 0.8, vel: 0.35, pan: i % 2 ? 0.45 : -0.45, bus: 'lead' }); hit(t, 'click-tap-medium', 0.4, i % 2 ? 0.4 : -0.4, { rate: 1 + i * 0.06 }); }
['C2', 'E2'].forEach((n, i) => bass(26.75 + i, n, 0.7, 0.95)); snap(27.75, 0.8); brush(27, 32, 0.9); hit(b(27.7) + 0.1, 'swipe-slow-soft', 0.6, 0.1);
// the camera goes up to the glass: only dots
hit(b(28.25), 'whoosh-slow-medium', 0.8, 0); for (let i = 0; i < 26; i++) hit(CUE.dots + 0.03 + i * 0.017, 'click-hover-medium', 0.7, 0.6 - i * 0.045, { rate: 0.9 + (i % 5) * 0.06, verb: 0.02 });
bass(28.25, 'A1', 1.2, 0.95); snap(29, 0.8); dry(29, ['C5', 'E5'], 0.32, 0.3);
hit(CUE.brain + 0.05, 'transform-grow', 0.9, 0.1); hit(b(30.35), 'whoosh-slow-soft', 0.7); ['F4', 'A4', 'C5', 'E5', 'G5', 'C6'].forEach((n, i) => A.pluck(CUE.brain + i * 0.055, n, { type: 'harp', vel: 0.42, pan: 0.4 - i * 0.15, bus: 'lead', verb: 0.4 }));
bass(30, 'F1', 0.9, 0.95); bass(31, 'G1', 0.45, 0.9); bass(31.5, 'A1', 0.4, 0.85); snap(31, 0.85); thump(30, 0.7); hit(b(31.15), 'click-hover-firm', 1, 0); // a blink

// ---- she jumps ----------------------------------------------------------------------------------------------------------------------------------------
hit(b(31.75) + 0.1, 'swipe-fast-soft', 0.7, 0.1); hit(CUE.crouch + 0.1, 'foley-fabric-touch', 1, 0); hit(b(33.05), 'riser-1s-strong', 0.7);
for (let i = 0; i < 8; i++) { const t = b(32 + i / 8); hit(t, 'foley-wood-touch', 0.5 + 0.07 * i, i % 2 ? 0.25 : -0.25, { rate: 1 + i * 0.03 }); A.pluck(t, 48 + i, { type: 'ks', dur: 0.12, bright: 0.4, vel: 0.4 + 0.05 * i, bus: 'pizz' }); }
hit(CUE.leap + 0.1, 'whoosh-medium-hard', 1.1, 0); hit(CUE.leap, 'impact-medium-soft', 0.9); A.toneSweep(CUE.leap, CUE.catch - CUE.leap - 0.04, { from: 'C4', to: 'C6', wave: 'sine', env: 'swell', vel: 0.2, verb: 0.3 });
A.gap(CUE.catch - 0.1, CUE.catch - 0.004, { buses: ['drums', 'bass', 'pizz', 'music', 'lead'], fade: 0.03 });
hit(CUE.catch, 'pop-large-bubble', 1.4); hit(CUE.catch, 'impact-heavy-firm', 1); hit(CUE.catch + 0.01, 'appear-burst', 1.1); A.crash(CUE.catch, { vel: 0.22, dur: 1.4 });
for (let i = 0; i < 70; i++) { const u = i / 70; A.tick(CUE.catch + 0.05 + 0.8 * u, { bright: 3000 + ((i * 97) % 41) * 120 + 1800 * u, pan: Math.sin(i * 2.4) * 0.8, vel: 0.12 + 0.12 * u }); }
hit(CUE.mark, 'reverse-whoosh-medium-strong', 0.8);
['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5'].forEach((n, i) => A.pluck(CUE.catch + 0.28 + i * 0.08, n, { type: 'marimba', vel: 0.24 + 0.04 * i, pan: -0.4 + i * 0.12, bus: 'lead', verb: 0.25 }));

// ---- the mark -------------------------------------------------------------------------------------------------------------------------------------------
hit(CUE.mark, 'impact-deep-firm', 1.2); hit(CUE.mark, 'boom-hit-medium', 0.9); hit(CUE.mark + 0.02, 'pop-large-in', 0.9); thump(35.4, 0.9); A.sub(CUE.mark, 0.35, 'G1', { vel: 0.8 });
pad(35.4, 36, ['G3', 'C4', 'D4', 'A4'], 0.8, { attack: 0.02, release: 0.1 }); pad(36, 38.5, ['C3', 'G3', 'D4', 'E4', 'A4'], 0.9, { attack: 0.02 }); pad(38.5, 39.9, ['C3', 'G3', 'C4', 'E4'], 0.8, { attack: 0.1, release: 0.3 });
hit(CUE.word, 'whoosh-medium-medium', 0.9, 0.2); hit(CUE.word + 0.36, 'digital-scramble', 0.5, 0.3); hit(b(36.6), 'shimmer-medium-sparkle', 0.7, 0.2); hit(CUE.word + 0.1, 'impact-medium-soft', 0.9, -0.4);
['C2', 'E2', 'F2', 'F#2'].forEach((n, i) => bass(36 + i * 0.5, n, 0.42, 0.95)); bass(38, 'G2', 0.5, 0.95); bass(38.5, 'E2', 0.35, 0.85); snap(37, 0.95); snap(38, 0.7); brush(36, 38.6, 1.1); [36, 37.5].forEach((p) => thump(p, 0.8));
[[36.5, ['E4', 'A4']], [37.5, ['E4', 'G4']]].forEach(([p, c]) => dry(p, c, 0.38, 0.3)); ['C6', 'G5', 'A5', 'E6'].forEach((n, i) => A.bell(b(36 + i * 0.25), n, { ratio: 3.01, index: 0.9, dur: 1.4, vel: 0.17, pan: -0.3 + i * 0.2, bus: 'lead', verb: 0.45 }));
hit(CUE.tag + 0.12, 'swipe-medium-firm', 0.7, 0.2); hit(CUE.tag2 + 0.12, 'swipe-medium-firm', 0.7, 0.2);
// the tail again: her two notes, and the last one is the button
hit(CUE.wink + 0.08, 'pop-small-out', 1, -0.4); hit(CUE.wink + 0.2, 'swish-soft', 0.9, -0.4); hit(CUE.wink + 0.52, 'swish-soft', 0.7, -0.4);
bass(39, 'G1', 0.24, 0.8); snap(39.25, 1); hit(b(39.25), 'impact-medium-soft', 1); A.pluck(b(39.25), 'C2', { type: 'ks', dur: 0.8, bright: 0.36, vel: 1.05, bus: 'pizz' }); A.sub(b(39.25), 0.36, 'C2', { vel: 0.85, attack: 0.004, release: 0.12 }); A.bell(b(39.25), 'C5', { ratio: 3.5, index: 0.8, dur: 0.7, vel: 0.28, bus: 'lead', verb: 0.35 });

A.gap(b(40) - 0.05, b(40), { buses: ['drums', 'bass', 'pizz', 'music', 'lead', 'fx'], fade: 0.05 }); // the last note dies, it is not cut
A.render(out, { lufs: -14, reverb: 'plate', delay: { beats: 0.75, feedback: 0.22 }, sections: S });
