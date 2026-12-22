// Score for «وش فيه قدام؟», written on the same clock as the picture (js/timeline.mjs) and by the same traffic (data/sim.json).
// Sound brief: the road is the instrument. A line on the asphalt sounds a string each time a car crosses it; every car keeps
// its own place in the chord. Even traffic plays an even figure, the jam makes it stumble, the cured road plays the groove.
// The car driven by code is a bell, and its pulse is the only thing left in the hole before the blow. F sharp minor, opening
// into A major when the road runs free. Two-step drums. No voice. Recorded hits (sfx-kit, CC0) sit on the visible moves.
//   node audio/score.mjs [out/music.wav] [--report]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, b, tau } from '../js/timeline.mjs';
import { makeWorld, GREEN } from '../js/world.mjs';
import { GATE } from '../js/film.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const LIB = '../../assets/sfx-library/'; const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8')); const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on `t`. */
const hit = (t, name, vel = 1, pan = 0, o = {}) => { const s = ALL.find((x) => x.id === `sfx-kit/${name}`); if (!s) throw new Error(`no sound ${name}`); const t0 = t - s.sync / (o.rate || 1); A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.06, ...o }); };
const world = makeWorld(JSON.parse(fs.readFileSync('data/road.json', 'utf8')), JSON.parse(fs.readFileSync('data/sim.json', 'utf8')));
/** Film time of a traffic second between two film times (either direction). */
const film = (sec, lo, hi) => { const up = tau(hi) > tau(lo); let a = lo, z = hi; for (let i = 0; i < 48; i++) { const m = (a + z) / 2; if ((tau(m) < sec) === up) a = m; else z = m; } return (a + z) / 2; };

A.init({ duration: DURATION, bpm: BPM, seed: 27 });
A.bus('drums', { gain: -6 });
A.bus('bass', { gain: -15, duck: 0.6, drive: 2 });
A.bus('music', { gain: -8, duck: 0.35, verb: 0.3 });
A.bus('road', { gain: -5, duck: 0.15, verb: 0.22, delay: 0.1 });
A.bus('green', { gain: -6, verb: 0.35, delay: 0.14 });
A.bus('fx', { gain: -8, verb: 0.2 });
A.bus('sfx', { gain: 9, hp: 45 });

const H = A.harmony([[0, 'F#m9'], [4, 'Dmaj7'], [7, 'E7sus4'], [11, 'F#m9'], [17, 'Dmaj7'], [19, 'Bm9'], [21, 'C#m7'], [22, 'F#m9'], [24, 'Dmaj7'], [26, 'E7sus4'], [28.5, 'F#m9'], [31, 'Bm9'], [32.5, 'C#m7'], [34, 'F#m9'], [36.5, 'Dmaj7'], [38, 'Bm9'], [40, 'E7sus4'], [42, 'Amaj9'], [44, 'F#m9'], [45, 'Dmaj7'], [46, 'E7sus4'], [48, 'Dmaj7'], [50, 'Amaj9']], { oct: 4 });
const at = (t) => H.at(Math.min(53.9, t / b(1)));

// ---- the road ---------------------------------------------------------------------------------------------------------------------
const ORDER = [0, 3, 5, 2, 6, 4, 7, 1]; // the place of each car in the chord, so neighbours never play the same string twice
const string = (t, c, vel, o = {}) => { const k = at(t); const stack = [...k, ...k.map((n) => n + 12)]; const n = stack[ORDER[(20 - c + 88) % 8] % stack.length]; const pan = (((c * 7) % 11) / 10 - 0.5) * 0.9;
  if (c === GREEN) { A.bell(t, stack[stack.length - 1] + 12, { vel: vel * 0.8, dur: 1.4, bus: 'green', pan: 0.1 }); return; }
  if (o.heavy) { A.pluck(t, n - 12, { type: 'marimba', vel: vel * 0.9, pan, bus: 'road', dur: 0.5 }); A.pluck(t, n - 13, { type: 'marimba', vel: vel * 0.22, pan, bus: 'road', dur: 0.3 }); } else A.pluck(t, n, { type: 'harp', vel, pan, bus: 'road', dur: o.dur ?? 0.9, bright: o.bright ?? 0.55 }); };
const run = (lo, hi, vel, o = {}) => { const [p, q] = [tau(lo), tau(hi)].sort((x, y) => x - y); for (const e of world.passes(o.gate ?? GATE, p, q)) { let t = film(e.sec, lo, hi); if (o.grid) { const g = b(1) * o.grid; const s = Math.round(t / g) * g; if (Math.abs(s - t) < 0.03) t = s; } const v = typeof vel === 'function' ? vel(t) : vel; string(t, e.c, v, { ...o, heavy: e.heat > 0.35 && !o.even }); } };
run(0, CUE.stop, 0.8, { gate: 196 }); // the queue: a stumbling, muted figure
run(CUE.rewind, CUE.found, (t) => 0.32 + 0.2 * Math.sin((Math.PI * (t - CUE.rewind)) / (CUE.found - CUE.rewind)), { even: true, dur: 0.35, bright: 0.8 }); // the same music, backwards
run(b(14.2), b(22), (t) => 0.42 + 0.16 * Math.min(1, (t - b(14.2)) / b(4)), { grid: 1 / 6 });
run(b(29), b(33.2), 0.45); run(b(36.6), b(41.9), (t) => 0.4 + 0.12 * ((t - b(36.6)) / b(5.3)), {}); run(b(41.95), b(45.6), 0.62, { grid: 1 / 4, bright: 0.75 });

// ---- harmony ----------------------------------------------------------------------------------------------------------------------
const spans = H.spans(0, 54); const voiced = A.voiceLead(spans.map(([, , c]) => c), 58);
spans.forEach(([p, q], i) => { if (p === 7) return; const light = p >= 36.5; A.pad(b(p), b(q - p) + 0.14, voiced[i], { type: light ? 'air' : 'dark', attack: p === 42 || p === 50 ? 0.02 : 0.3, release: 0.5, vel: p < 7 ? 0.55 : p < 17 ? 0.32 : p < 22 ? 0.55 : p < 31 ? 0.45 : p < 42 ? 0.6 : 0.9 }); });
A.automate('music', 'lp', [[0, 1800], [b(6.9), 3200], [b(7.05), 300], [b(11), 320], [b(15), 700], [b(21), 2600], [b(22), 600], [b(28), 1500], [b(33), 2800], [b(34), 320], [b(36.5), 900], [b(41.8), 5200], [b(42), 15000]]);

// ---- drums and bass: two-step --------------------------------------------------------------------------------------------------------
const kicks = (p, q, v, pat = 'X.....x...X.....') => { for (const h of A.steps(pat, { from: b(p), to: b(q) })) A.kick(h.t, { type: 'soft', vel: v * h.vel }); };
const backs = (p, q, v) => { for (const h of A.steps('....X.......X...', { from: b(p), to: b(q) })) { A.snare(h.t, { type: 'tight', vel: 0.5 * v }); A.rim(h.t, { vel: 0.4 * v }); } };
const hats = (p, q, v) => { for (const h of A.steps('..x...xo..x..ox.', { from: b(p), to: b(q), swing: 0.18, humanize: 0.003 })) A.hat(h.t, { vel: v * h.vel, tone: 1, pan: h.i % 2 ? 0.25 : -0.2 }); for (const h of A.steps('x.o.x.o.x.o.x.o.', { from: b(p), to: b(q), swing: 0.18 })) A.shaker(h.t, { vel: v * 0.8 * h.vel, pan: 0.3 }); };
const lows = (p, q, v, pat = 'X.....x...X..x..') => { for (const h of A.steps(pat, { from: b(p), to: b(q) })) { let r = at(h.t).root; while (r > 36) r -= 12; while (r < 25) r += 12; A.sub(h.t, b(h.vel > 0.9 ? 0.9 : 0.42), r, { vel: v * h.vel, drive: 2, attack: 0.004, release: 0.1 }); A.houseBass(h.t, b(0.28), r + 12, { vel: 0.4 * v * h.vel, bright: 0.45 }); } };
kicks(0, 6.75, 0.8, 'X.........x.....'); lows(0, 6.75, 0.75, 'X.........x.....'); for (const h of A.steps('..o...o...o...o.', { from: 0, to: b(6.75) })) A.hat(h.t, { vel: 0.12, tone: 0.8 });
kicks(15, 21.5, 0.75); lows(15, 21.5, 0.8); hats(16, 21.5, 0.16); backs(17, 21.5, 0.6);
kicks(22, 26, 0.6, 'X.......X.......'); lows(22, 26, 0.7, 'X.......x.......'); // the bet: only a pulse
kicks(26, 28.5, 0.7, 'X...X...X...X...'); for (let i = 0; i < 10; i++) A.snare(b(26 + i * 0.25), { type: 'tight', vel: 0.10 + 0.03 * i });
kicks(29.5, 33.25, 0.75); lows(29.5, 33.25, 0.8); hats(31, 33.25, 0.15);
kicks(36.5, 42, 0.8); lows(36.5, 42, 0.85); hats(37.5, 41.75, 0.17); backs(38.5, 41.5, 0.7);
kicks(42, 46, 1, 'X.....x..xX.....'); lows(42, 46, 1); hats(42, 46, 0.24); backs(42, 46, 1.1); for (const h of A.steps('....X.......X...', { from: b(42), to: b(46) })) A.clap(h.t, { vel: 0.4 });
for (const h of A.steps('..x..x....x..x..', { from: b(42), to: b(46) })) A.keys(h.t, b(0.4), at(h.t), { type: 'ep', vel: 0.4 });

// ---- the coded car's pulse: it never changes, whatever happens in front of it ---------------------------------------------------------
for (let x = 31; x < 42; x += 0.5) { const v = x >= 33.25 && x < 36.5 ? 0.75 : 0.4; A.bell(b(x), x % 1 ? 'C#6' : 'F#6', { vel: v, dur: 0.7, bus: 'green', pan: 0.05 }); }

// ---- the visible moves, one designed hit each ------------------------------------------------------------------------------------------
hit(0.01, 'impact-deep-firm', 1.1); hit(0.01, 'cinematic-drum-big', 0.6);
[0.9, 1.7, 2.6, 3.3].forEach((x, i) => hit(b(x), 'mechanical-latch-light', 0.8, [-0.5, 0.4, -0.2, 0.5][i], { rate: 0.7 + i * 0.06 })); // brakes in the queue
hit(b(4.35), 'whoosh-slow-medium', 1, 0.2); [4.7, 5.0, 5.28].forEach((x, i) => hit(b(x), 'whoosh-fast-medium', 0.7, i % 2 ? 0.7 : -0.7, { rate: 0.8 + i * 0.08 })); // cars left behind
hit(CUE.nothing, 'pop-large-in', 0.9); hit(CUE.nothing, 'impact-medium-soft', 0.7);
A.gap(CUE.stop - 0.02, CUE.rewind, { fade: 0.02 }); hit(CUE.stop, 'click-rocker-firm', 1.2); hit(CUE.stop, 'impact-medium-firm', 0.8);
hit(CUE.rewind + 0.28, 'reverse-whoosh-short-strong', 0.8, -0.2); hit(b(8.6), 'whoosh-slow-hard', 0.9, 0.3, { rate: 0.9 }); A.toneSweep(CUE.rewind, CUE.found - CUE.rewind, { from: 'F#5', to: 'F#2', wave: 'sine', env: 'swell', vel: 0.3, verb: 0.3 }); hit(CUE.found, 'reverse-whoosh-long-strong', 1); hit(CUE.found + 0.01, 'impact-deep-soft', 0.9);
A.sub(CUE.found, b(3.6), 'F#1', { vel: 0.4, attack: 0.5, release: 0.4 });
hit(CUE.tap, 'click-toggle-firm', 1.5); hit(CUE.tap, 'mechanical-latch-heavy', 1.1); hit(CUE.tap, 'impact-heavy-soft', 0.8); A.bell(CUE.tap, 'C#5', { vel: 0.6, dur: 1.6, bus: 'green' }); // one touch
hit(b(13.1), 'time-clock', 0.8, 0.2, { dur: 0.12 }); hit(b(13.6), 'time-clock', 0.6, -0.2, { dur: 0.12, rate: 0.9 });
hit(b(14.6), 'whoosh-slow-medium', 0.9, -0.2); hit(b(17.4), 'impact-medium-soft', 0.9); hit(b(17.4), 'transform-fill', 0.8);
for (let i = 0; i < 7; i++) hit(b(18.6 + i * 0.36), 'impact-light-firm', 0.5 + i * 0.09, (i % 2 ? 0.6 : -0.6), { rate: 1.1 - i * 0.06 }); hit(CUE.jam, 'impact-heavy-firm', 1); hit(CUE.jam, 'bass-808-medium', 0.7);
A.toneSweep(b(20.4), b(1.85), { from: 'F#2', to: 'F#3', wave: 'saw', env: 'swell', vel: 0.14, cut: 900, verb: 0.2 }); hit(b(22.2), 'mechanical-lock-heavy', 0.9, 0.1, { rate: 0.9 }); /* the side road comes up and locks */ hit(CUE.power, 'digital-power-up', 1.2); hit(CUE.power, 'click-latch-firm', 1.4); A.bell(CUE.power, 'F#6', { vel: 0.7, dur: 1.6, bus: 'green' }); A.bell(CUE.power + b(0.25), 'C#7', { vel: 0.45, dur: 1.4, bus: 'green' });
hit(CUE.ask, 'pop-large-out', 1, 0.4); hit(CUE.ask + 0.25, 'pop-large-in', 1, -0.4); A.pluck(CUE.ask, 'C#5', { type: 'marimba', vel: 0.7, pan: 0.4, bus: 'road' }); A.pluck(CUE.ask + 0.25, 'G4', { type: 'marimba', vel: 0.7, pan: -0.4, bus: 'road' });
hit(b(25.7), 'mechanical-lock-heavy', 1); hit(CUE.go + 0.2, 'whoosh-medium-medium', 0.9, 0.1); hit(CUE.merge, 'riser-1s-strong', 0.7); hit(CUE.merge, 'impact-medium-firm', 1); hit(CUE.stuck, 'mechanical-latch-heavy', 1.2, 0, { rate: 0.8 }); hit(CUE.stuck, 'impact-heavy-soft', 1);
hit(b(31.85), 'faller-1s-soft', 0.7, 0.3); hit(b(31.85), 'impact-deep-soft', 0.5, 0.3); /* the side road back on the ground */ hit(CUE.open, 'transform-stretch', 1.3); hit(CUE.open + 0.62, 'transform-stretch', 1.2, 0, { rate: 0.8 }); A.toneSweep(CUE.open, b(2.2), { from: 'F#3', to: 'C#5', wave: 'saw', env: 'swell', vel: 0.12, cut: 1500, verb: 0.3 });
A.gap(b(33.22), CUE.hit - 0.004, { buses: ['drums', 'bass', 'music', 'road', 'fx', 'sfx'], fade: 0.03 }); // the hole
hit(CUE.hit, 'cinematic-slam-big', 1.5); hit(CUE.hit, 'impact-deep-hard', 1.4); hit(CUE.hit, 'mechanical-lock-heavy', 1); A.boom(CUE.hit, { vel: 0.8 }); hit(CUE.hit + 0.3, 'transform-stretch', 1.1, 0, { rate: 1.3 });
A.toneSweep(CUE.hit + 0.05, b(2.2), { from: 'C#5', to: 'F#3', wave: 'saw', env: 'swell', vel: 0.12, cut: 1300, verb: 0.3 });
hit(CUE.saved, 'impact-medium-soft', 0.9); hit(CUE.saved, 'shimmer-medium-soft', 1);
hit(b(37.6), 'whoosh-slow-medium', 0.9, 0.3); hit(b(39.2), 'impact-medium-soft', 0.7); hit(CUE.groove - 0.01, 'riser-2s-strong', 0.6); hit(CUE.groove, 'impact-heavy-firm', 1.1); hit(CUE.groove, 'cinematic-drum-big', 0.8); A.crash(CUE.groove, { vel: 0.35 });
hit(CUE.fold + 0.45, 'reverse-whoosh-medium-strong', 0.9); hit(CUE.fold + 0.2, 'whoosh-slow-hard', 0.9); A.toneSweep(CUE.fold, CUE.land - CUE.fold, { from: 'A5', to: 'A2', wave: 'sine', env: 'swell', vel: 0.28, verb: 0.3 });
for (let i = 0; i < 12; i++) hit(CUE.fold + (CUE.land - CUE.fold) * ((i + 1) / 13) ** (1 / 2.3), 'foley-wood-touch', 0.45 + i * 0.05, (i % 2 ? 0.5 : -0.5), { rate: 0.8 + i * 0.05 }); // floors of time closing
hit(CUE.land, 'impact-deep-hard', 1.2); hit(CUE.land, 'impact-heavy-firm', 1); hit(CUE.flood + 0.05, 'shimmer-long-bright', 1.1); hit(CUE.flood + 0.12, 'whoosh-slow-soft', 1);
hit(CUE.logo, 'impact-medium-soft', 1); hit(CUE.line, 'pop-medium-in', 0.8, 0.2); hit(CUE.last, 'impact-deep-firm', 1.1); hit(CUE.last, 'shimmer-long-soft', 1); A.kick(CUE.last, { type: 'soft', vel: 0.8 }); A.sub(CUE.last, b(1.8), 'A1', { vel: 0.7, release: 0.5 }); ['A5', 'C#6', 'E6', 'B6'].forEach((n, i) => A.bell(CUE.logo + i * b(0.25), n, { vel: 0.5, dur: 1.8, bus: 'green', pan: (i - 1.5) * 0.25 })); A.bell(CUE.last, 'A6', { vel: 0.7, dur: 2, bus: 'green' }); A.bell(CUE.last, 'E6', { vel: 0.5, dur: 2, bus: 'green' });

A.automate('music', 'gain', [[0, -8], [b(52.2), -8], [DURATION - 0.02, -26]]);
await A.render(out, { lufs: -14, reverb: 'plate', delay: { beats: 0.75, feedback: 0.25 }, sections: { hook: [0, b(7)], back: [b(7.25), b(11)], touch: [b(11), b(15)], grow: [b(15), b(22)], bet: [b(22), b(28.5)], gap: [b(28.5), b(33.25)], hole: [b(33.25), b(34)], hit: [b(34), b(36.5)], cure: [b(36.5), b(42)], groove: [b(42), b(46)], fold: [b(46), b(50)], logo: [b(50), DURATION] }, report: process.argv.includes('--report') });
