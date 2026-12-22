// Score for the Red Sea ride, written on the same CUEs as the picture (js/timeline.mjs).
// Sound brief: a message is light in glass, so it sounds like glass and air above, and like pressure below. Space is almost
// empty. The fall is one long wind. Under the water everything loses its top. The cable is cut open in four materials, one
// hit each: plastic, copper, steel, glass. The ride is a rolling 16th bass at 128 BPM (F sharp minor). One hole, then the
// anchor. The race climbs to the light, which opens in A major. The blink is silence with one zip inside it.
// The voice (take b) lies on top; the music steps down 7 dB under every sentence and comes back between them.
//   node audio/score.mjs [out/music.wav] [--report] [--balance] [--no-voice] [--voice-only]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, S, VO, b } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const NOVO = process.argv.includes('--no-voice'); const ONLYVO = process.argv.includes('--voice-only');
const LIB = '../../assets/sfx-library/';
const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8'));
const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on `t`. */
const hit = (t, name, vel = 1, pan = 0, o = {}) => {
  if (ONLYVO) return;
  const s = ALL.find((x) => x.id === `sfx-kit/${name}`);
  if (!s) throw new Error(`no sound ${name}`);
  const t0 = t - s.sync / (o.rate || 1);
  A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.06, ...o });
};

A.init({ duration: DURATION, bpm: BPM, seed: 25 });
A.bus('drums', {});
A.bus('bass', { duck: 0.55, drive: 1.8 });
A.bus('roll', { duck: 0.6 });
A.bus('music', { duck: 0.35, verb: 0.28 });
A.bus('lead', { verb: 0.3, delay: 0.2 });
A.bus('fx', { verb: 0.2 });
A.bus('sfx', { hp: 38 });
A.bus('vo', { gain: 9.5, hp: 85, verb: 0.03 });

// ---- the voice, sentence by sentence, and the music that steps down for it
if (!NOVO) for (const [t, p, q] of VO) A.sample(t, 'audio/vo/b.wav', { align: 'start', from: p, dur: q - p, fade: 0.05, fadeIn: 0.008, vel: 1, bus: 'vo' });
// gain automation replaces the gain of a bus, so the level of every bus lives here: [bus, level, step down under the voice, step for the logo]
const duck = (base, db, end = 0) => { const pts = [[0, VO[0][0] < 0.12 ? db : 0]]; for (const [t, p, q] of VO) { const a = t - 0.1; const z = t + (q - p); const last = pts[pts.length - 1]; if (a - last[0] < 0.12) pts.pop(); else pts.push([Math.max(a, last[0] + 0.001), 0]); pts.push([t + 0.01, db], [z - 0.04, db], [z + 0.12, 0]); } return [...pts.map(([t, g]) => [t, g + base]), [b(48.4), base], [b(49.2), base + end]]; };
for (const [n, base, db, end] of [['drums', -4, -10], ['bass', -9, -8, -3], ['roll', 4, -11], ['music', 7, -9, -7], ['lead', 7, -9, -8], ['fx', 2, -9], ['sfx', 13, -6, -1]]) A.automate(n, 'gain', duck(base, db, end));

if (!ONLYVO) {
  const H = A.harmony([[0, 'F#m9'], [7, 'F#m9'], [11, 'Dmaj7'], [15, 'Bm9'], [19, 'C#7sus4'], [20, 'F#m9'], [24, 'Dmaj7'], [27, 'F#m9'], [29.5, 'F#m7'], [33.75, 'Bm9'], [35, 'Dmaj7'], [37, 'E7sus4'],
    [39, 'Amaj9'], [41.5, 'Dmaj7'], [43.75, 'E7sus4'], [46.1, 'Dmaj7'], [49, 'E7sus4'], [51.25, 'Aadd9']], { oct: 4 });

  // ---- pads: thin in space, dark under water, open in daylight ---------------------------------------------------------------------
  const spans = H.spans(0, 55); const voiced = A.voiceLead(spans.map(([, , c]) => c), 59);
  spans.forEach(([p, q], i) => { if (p >= 0 && p < 7) return A.pad(0, b(3.4), voiced[i], { type: 'air', attack: 0.05, release: 0.25, vel: 0.5 }); return A.pad(b(p), b(q - p) + 0.1, voiced[i], { type: p < 39 ? 'dark' : 'air', attack: p === 39 ? 0.01 : 0.2, release: 0.45, vel: p < 20 ? 0.55 : p < 29.5 ? 0.5 : p < 33 ? 0.35 : p < 39 ? 0.65 : 0.8 }); });
  A.automate('music', 'lp', [[0, 5000], [b(6.9), 5000], [b(7.05), 420], [b(11), 700], [b(14.3), 2400], [b(15), 1800], [b(18.4), 1500], [b(20), 4200], [b(29), 3000], [b(29.5), 700], [b(33.7), 1200], [b(35), 2600], [b(38.9), 9000], [b(39), 15000]]);
  A.automate('lead', 'lp', [[0, 9000], [b(6.9), 9000], [b(7.05), 1500], [b(14), 3200], [b(20), 7000], [b(39), 14000]]);

  // ---- space: a lonely signal answered by nothing ----------------------------------------------------------------------------------
  [[0, 'C#6', 0.5, -0.5], [0.25, 'C#6', 0.28, -0.5], [1.5, 'A5', 0.36, 0.45], [2.5, 'C#6', 0.3, -0.4]].forEach(([p, n, v, x]) => A.bell(b(p) + 0.005, n, { ratio: 2.0, index: 0.6, dur: 0.7, vel: v, pan: x, bus: 'lead', verb: 0.6 }));
  A.kick(0.01, { type: 'soft', vel: 0.75 }); hit(0.012, 'impact-deep-soft', 0.9); hit(0.03, 'shimmer-short-soft', 0.5, -0.3); A.sub(0.01, b(3), 'F#1', { vel: 0.42, attack: 0.02, release: 0.3 });

  // ---- the fall --------------------------------------------------------------------------------------------------------------------------
  hit(CUE.drop, 'reverse-whoosh-medium-strong', 0.8); hit(CUE.drop, 'boom-drop-soft', 0.9); hit(CUE.drop + 0.05, 'whoosh-slow-hard', 1.1);
  A.toneSweep(CUE.drop, CUE.splash - CUE.drop, { from: 'F#5', to: 'F#2', wave: 'sine', env: 'swell', vel: 0.22, verb: 0.3 }); A.downlifter(CUE.drop + 0.05, CUE.splash - CUE.drop - 0.1, { vel: 0.4 });
  hit(CUE.down + 0.03, 'cinematic-slam-big', 0.9); hit(CUE.down, 'whoosh-fast-hard', 1); A.kick(CUE.down + 0.03, { type: 'soft', vel: 1 });
  [4.5, 5, 5.5, 6, 6.25].forEach((p, i) => A.kick(b(p), { type: 'soft', vel: 0.42 + i * 0.07 }));
  hit(b(6.9), 'riser-1s-strong', 0.6);
  hit(b(6.47), 'props-splash', 0.75, 0.05, { rate: 1.25 });
  hit(CUE.splash, 'props-splash', 1.7, -0.1, { rate: 0.8 }); hit(CUE.splash + 0.04, 'props-splash', 1.0, 0.35, { rate: 0.62 }); hit(CUE.splash, 'impact-deep-hard', 1.15); hit(CUE.splash + 0.02, 'bass-sub-drop-medium', 0.9);

  // ---- under water: pressure, a slow pulse, bubbles ------------------------------------------------------------------------------------
  [0.12, 0.2, 0.27, 0.39, 0.46, 0.6, 0.78, 1.02].forEach((d, i) => hit(CUE.splash + d, i % 3 ? 'pop-small-bubble' : 'pop-medium-bubble', 0.5 - i * 0.035, (i % 2 ? 1 : -1) * (0.2 + 0.07 * i), { rate: 0.7 + ((i * 5) % 7) * 0.09 }));
  hit(b(7.72), 'impact-deep-soft', 0.9); A.bell(b(7.75), 'F#5', { ratio: 1.5, index: 0.5, dur: 1.8, vel: 0.34, bus: 'lead', verb: 0.7 }); A.bell(b(9.25), 'C#5', { ratio: 1.5, index: 0.5, dur: 1.6, vel: 0.26, pan: 0.3, bus: 'lead', verb: 0.7 });
  A.sub(b(7.2), b(3.7), 'F#1', { vel: 0.62, attack: 0.2, release: 0.15 }); [8, 9, 10, 10.5].forEach((p, i) => A.kick(b(p), { type: 'soft', vel: 0.5 + i * 0.08 }));
  A.toneSweep(b(9), b(2), { from: 'F#3', to: 'F#4', wave: 'sine', env: 'swell', vel: 0.16, verb: 0.3 }); hit(b(11), 'riser-1s-soft', 0.7);

  // ---- the cable, cut open: four materials, four hits ----------------------------------------------------------------------------------------
  const [r0, r1, r2, r3] = CUE.rings;
  A.kick(r0, { type: 'soft', vel: 0.95 }); hit(r0, 'impact-medium-soft', 1.2); hit(r0, 'foley-plastic-touch', 1.6); hit(r0 + 0.02, 'whoosh-medium-medium', 0.8, -0.2); // plastic
  A.kick(r1, { type: 'soft', vel: 0.95 }); hit(r1, 'cinematic-metal-big', 0.55, 0.15, { rate: 1.35, dur: 0.7, fade: 0.3 }); hit(r1, 'impact-medium-firm', 1); hit(r1 + 0.02, 'whoosh-medium-medium', 0.8, 0.2, { rate: 1.1 }); // copper
  A.kick(r2, { type: 'soft', vel: 0.95 }); hit(r2, 'mechanical-lock-heavy', 1.5); hit(r2, 'impact-medium-hard', 1); [0.05, 0.09, 0.13, 0.17, 0.21, 0.25].forEach((d, i) => hit(r2 + d, 'click-latch-firm', 0.8 - i * 0.08, (i % 2 ? 0.5 : -0.5), { rate: 0.8 + i * 0.07 })); hit(r2 + 0.02, 'whoosh-medium-medium', 0.8, -0.2, { rate: 1.2 }); // steel
  hit(r3, 'foley-glass-touch', 1.5); hit(r3, 'shimmer-medium-bright', 0.9); hit(r3 + 0.03, 'zip-in-hard', 0.8); A.kick(r3, { type: 'soft', vel: 1 }); ['F#5', 'A5', 'C#6', 'E6'].forEach((n, i) => A.pluck(r3 + i * 0.03, n, { type: 'fm', vel: 0.5, pan: i % 2 ? 0.4 : -0.4, bus: 'lead', verb: 0.5 })); // glass
  [[r0, 'F#1'], [r1, 'A1'], [r2, 'B1'], [r3, 'D1']].forEach(([t, n]) => A.sub(t, b(0.8), n, { vel: 0.7, attack: 0.004, release: 0.1 }));

  // ---- out of the fibre: a hair beside it ----------------------------------------------------------------------------------------------------
  hit(CUE.out + 0.08, 'whoosh-slow-medium', 1.1, 0.2); A.sub(b(15), b(3.6), 'B1', { vel: 0.45, attack: 0.05, release: 0.2 });
  hit(CUE.hair + 0.03, 'impact-medium-soft', 1.2, 0); hit(CUE.hair + 0.03, 'foley-wood-touch', 0.9); hit(CUE.road + 0.03, 'impact-medium-soft', 1.1); hit(CUE.road + 0.03, 'foley-glass-touch', 1.1); hit(CUE.road - 0.02, 'swish-soft', 0.8);
  for (const h of A.steps('x.....x.....x...', { from: b(15), to: b(18.5) })) { const c = H.at(h.t / b(1)); A.pluck(h.t, c[(h.i * 3 + 1) % c.length] + 12, { type: 'fm', vel: 0.34, pan: h.i % 4 ? 0.35 : -0.35, bus: 'lead', verb: 0.45 }); }
  A.kick(b(15.05), { type: 'soft', vel: 0.8 }); A.kick(b(17.05), { type: 'soft', vel: 0.8 });
  hit(CUE.back - 0.05, 'reverse-whoosh-medium-strong', 1); hit(CUE.back, 'whoosh-fast-hard', 1.1); hit(b(20), 'riser-1s-strong', 0.7); hit(CUE.back, 'impact-medium-firm', 0.9);
  for (let i = 0; i < 4; i++) A.kick(b(19 + i * 0.25), { type: 'soft', vel: 0.4 + i * 0.1 });

  // ---- the ride ---------------------------------------------------------------------------------------------------------------------------------
  const ride = (p, q, hot) => {
    for (const h of A.steps('X...X...X...X...', { from: b(p), to: b(q) })) A.kick(h.t, { type: 'punch', vel: 0.92 });
    for (const h of A.steps('.xox.xox.xox.xox', { from: b(p), to: b(q) })) { const r = H.at(h.t / b(1)).root; const n = r - 12 < 28 ? r : r - 12; A.houseBass(h.t, b(0.2), n + (h.i % 16 === 15 ? 12 : 0), { vel: 0.85 * h.vel, bright: hot ? 0.75 : 0.45, bus: 'roll' }); A.sub(h.t, b(0.18), n, { vel: 0.5 * h.vel, attack: 0.004, release: 0.04 }); }
    for (const h of A.steps('..X...X...X...X.', { from: b(p), to: b(q) })) A.hat(h.t, { vel: 0.26, tone: 1, open: true, pan: 0.1 });
    for (const h of A.steps('....X.......X...', { from: b(p), to: b(q) })) A.clap(h.t, { vel: hot ? 0.42 : 0.3 });
    for (const h of A.steps('x..x..x..x..x.x.', { from: b(p), to: b(q) })) { const c = H.at(h.t / b(1)); A.pluck(h.t, c[(h.i + h.bar) % c.length] + (hot && h.i % 4 === 0 ? 24 : 12), { type: 'fm', vel: (hot ? 0.36 : 0.26) * h.vel, pan: h.i % 2 ? 0.45 : -0.45, bus: 'lead' }); }
  };
  hit(CUE.gate, 'cinematic-drum-big', 1); hit(CUE.gate, 'digital-power-up', 0.8, 0, { rate: 1.3 }); hit(CUE.gate + 0.02, 'whoosh-fast-hard', 1.2); hit(CUE.gate, 'appear-burst', 0.9); A.crash(CUE.gate, { vel: 0.24, dur: 1.4 });
  ride(20, 28.9, false);
  hit(CUE.who - 0.02, 'whoosh-medium-medium', 0.9); hit(CUE.who + 0.02, 'impact-medium-firm', 1.1); hit(b(24.3), 'whoosh-fast-medium', 0.9);
  hit(b(24.6), 'whoosh-slow-soft', 1.2, 0.5); A.reese(b(23.9), b(3), 'F#2', { vel: 0.5, attack: 0.5, release: 0.4, bus: 'fx' }); hit(CUE.shark + 0.03, 'impact-deep-firm', 1.15); hit(CUE.shark, 'pop-large-in', 0.8);
  hit(CUE.innocent + 0.05, 'appear-flip-quick', 1.6); hit(CUE.innocent + 0.07, 'pop-large-out', 1.3); hit(CUE.innocent + 0.08, 'impact-medium-soft', 1); A.pluck(CUE.innocent + 0.08, 'C#6', { type: 'kalimba', vel: 0.6, bus: 'lead' }); A.pluck(CUE.innocent + 0.2, 'F#6', { type: 'kalimba', vel: 0.5, bus: 'lead' });
  hit(b(27.9), 'whoosh-slow-medium', 1, -0.5);

  // ---- the hole, and the anchor -----------------------------------------------------------------------------------------------------------------------
  A.gap(CUE.hush, CUE.anchor - 0.004, { buses: ['drums', 'bass', 'roll', 'music', 'lead'], fade: 0.03 });
  hit(b(29.36), 'whoosh-fast-hard', 1.1, 0, { rate: 0.7 });
  hit(CUE.anchor, 'cinematic-metal-massive', 1.15); hit(CUE.anchor, 'cinematic-slam-massive', 1.05); hit(CUE.anchor, 'impact-deep-hard', 1.3); A.kick(CUE.anchor, { type: 'punch', vel: 1 }); hit(CUE.anchor + 0.01, 'bass-rumble-medium', 0.8);
  [0.13, 0.21, 0.28, 0.34, 0.42, 0.52, 0.66].forEach((d, i) => hit(CUE.anchor + d, i % 2 ? 'mechanical-latch-heavy' : 'click-latch-firm', 0.9 - i * 0.1, (i % 2 ? 0.4 : -0.4), { rate: 0.7 + ((i * 3) % 5) * 0.08 }));
  hit(b(30.15), 'impact-medium-firm', 0.9, 0.35); hit(b(30.4), 'impact-medium-hard', 0.95, -0.25);
  A.sub(b(29.6), b(3.9), 'F#1', { vel: 0.55, attack: 0.05, release: 0.2 }); [31, 32, 33].forEach((p) => A.kick(b(p), { type: 'soft', vel: 0.6 })); for (const p of [31.5, 32.5]) A.tom(b(p), 'F#2', { vel: 0.4 });
  hit(CUE.net, 'whoosh-slow-hard', 1, 0.5, { rate: 0.8 }); hit(CUE.net + 0.1, 'foley-plastic-slide', 1, 0.3, { rate: 0.6 }); hit(CUE.net + 0.35, 'foley-plastic-slide', 0.8, -0.3, { rate: 0.5 });

  // ---- over Egypt, into the Mediterranean, 4000 km --------------------------------------------------------------------------------------------------------
  hit(CUE.hop, 'whoosh-fast-hard', 1.4); hit(CUE.hop + 0.03, 'whoosh-slow-hard', 1, 0.2); hit(CUE.hop, 'impact-medium-hard', 1); hit(b(34.3), 'impact-medium-soft', 1); A.riser(b(33.9), CUE.dive, { vel: 0.3 });
  for (let i = 0; i < 10; i++) A.snare(b(33.75 + i * 0.125), { type: 'tight', vel: 0.1 + 0.03 * i });
  hit(CUE.dive, 'props-splash', 1.1, 0, { rate: 0.75 }); hit(CUE.dive, 'cinematic-drum-big', 0.95); A.crash(CUE.dive, { vel: 0.26, dur: 1.4 });
  ride(35, 38.75, true);
  [[35.4, 'D5'], [36.5, 'E5'], [37.75, 'A5']].forEach(([p, n], i) => { hit(b(p), 'impact-medium-hard', 0.9 + i * 0.1); hit(b(p + [0.4, 0.6, 0.85][i]), 'whoosh-fast-hard', 1.1, i % 2 ? 0.4 : -0.4); A.bell(b(p), n, { ratio: 3.01, index: 1.2, dur: 1, vel: 0.36, bus: 'lead', verb: 0.4 }); });
  A.toneSweep(CUE.dive, CUE.light - CUE.dive, { from: 'D3', to: 'A5', wave: 'saw', env: 'swell', vel: 0.09, verb: 0.3 }); hit(CUE.light, 'riser-2s-strong', 0.8); for (let i = 0; i < 12; i++) A.snare(b(37.5 + i * 0.125), { type: 'tight', vel: 0.08 + 0.028 * i });

  // ---- light ---------------------------------------------------------------------------------------------------------------------------------------------------
  A.gap(b(38.78), CUE.light - 0.004, { buses: ['drums', 'bass', 'roll'], fade: 0.02 });
  hit(CUE.light, 'props-splash', 1.5, 0, { rate: 1 }); hit(CUE.light, 'boom-hit-strong', 1.1); hit(CUE.light, 'impact-deep-firm', 1); hit(CUE.light + 0.02, 'shimmer-long-bright', 0.8); A.crash(CUE.light, { vel: 0.34, dur: 2.2 }); A.kick(CUE.light, { type: 'punch', vel: 1 }); A.sub(CUE.light, b(2.2), 'A1', { vel: 0.6, attack: 0.006, release: 0.3 });
  hit(b(39.35), 'impact-medium-soft', 1); hit(b(39.7), 'impact-medium-firm', 1.05); hit(b(41.3), 'whoosh-fast-medium', 0.9); hit(b(41.6), 'pop-medium-in', 1.1); hit(b(42), 'pop-large-in', 1.1); hit(b(43.6), 'whoosh-fast-medium', 0.9);
  for (const h of A.steps('x..x..x.x..x..x.', { from: b(39.5), to: b(43.5) })) { const c = H.at(h.t / b(1)); A.pluck(h.t, c[(h.i * 3 + h.bar) % c.length] + 12, { type: 'fm', vel: 0.34 * h.vel, pan: h.i % 2 ? 0.4 : -0.4, bus: 'lead', verb: 0.4 }); }
  for (const p of [40, 41, 42, 43]) A.kick(b(p), { type: 'soft', vel: 0.62 }); A.sub(b(41.5), b(2.1), 'D1', { vel: 0.5, attack: 0.01, release: 0.2 });

  // ---- the blink: everything stops; the message goes there and back behind the lids ------------------------------------------------------------------------
  hit(b(43.95), 'impact-deep-firm', 1.15); hit(b(43.95), 'pop-large-in', 0.8); A.gap(b(44.6), b(46.1), { buses: ['drums', 'bass', 'roll', 'music', 'lead'], fade: 0.12 });
  hit(CUE.blink - 0.02, 'whoosh-fast-soft', 1.1, 0, { rate: 0.7 }); hit(CUE.blink, 'impact-deep-soft', 1.3); hit(CUE.blink + b(0.08), 'zip-out-hard', 1.3, 0.6); hit(CUE.blink + b(0.24), 'whoosh-fast-soft', 1, 0, { rate: 0.85 });
  hit(CUE.went, 'whoosh-medium-hard', 1.1, 0.5); hit(CUE.went + 0.02, 'pop-large-out', 1); A.toneSweep(b(46.1), b(0.8), { from: 'A4', to: 'E6', wave: 'sine', env: 'swell', vel: 0.26, pan: 0.3, verb: 0.3 });
  hit(CUE.came, 'whoosh-medium-hard', 1.1, -0.5); hit(CUE.came + 0.02, 'pop-large-in', 1.1); A.toneSweep(b(47.1), b(0.8), { from: 'E6', to: 'A4', wave: 'sine', env: 'swell', vel: 0.26, pan: -0.3, verb: 0.3 }); hit(b(47.85), 'notification-success-soft', 0.9);
  A.kick(CUE.went, { type: 'soft', vel: 0.8 }); A.kick(CUE.came, { type: 'soft', vel: 0.8 }); A.sub(b(46.25), b(2.6), 'D1', { vel: 0.5, attack: 0.01, release: 0.2 });

  // ---- the cable leaves the map and draws the mark -------------------------------------------------------------------------------------------------------------
  hit(CUE.reel, 'zip-in-soft', 1.1); hit(CUE.reel + 0.05, 'writing-marker-draw', 1.1, 0, { rate: 0.95 }); hit(b(48.95), 'whoosh-medium-soft', 1);
  ['E5', 'A5', 'B5', 'C#6', 'E6'].forEach((n, i) => A.pluck(b(49.1 + i * 0.42), n, { type: 'fm', vel: 0.45 + i * 0.05, pan: [-0.2, 0.3, -0.3, 0.2, 0][i], bus: 'lead', verb: 0.45 })); A.sub(CUE.reel, b(2.1), 'E1', { vel: 0.45, attack: 0.05, release: 0.1 });
  hit(CUE.mark, 'reverse-whoosh-short-strong', 0.8); hit(CUE.mark, 'impact-medium-firm', 1.1); A.kick(CUE.mark, { type: 'soft', vel: 0.9 }); hit(b(51.6), 'swipe-medium-soft', 1, 0.2);
  const end = b(52); hit(end, 'impact-deep-firm', 1.2); hit(end, 'boom-hit-medium', 0.9); hit(end + 0.02, 'shimmer-medium-soft', 0.8); A.kick(end, { type: 'soft', vel: 1 }); A.sub(end, b(1.6), 'A1', { vel: 0.75, attack: 0.004, release: 0.8 });
  ['A4', 'E5', 'B5', 'C#6'].forEach((n, i) => A.bell(end + i * 0.02, n, { ratio: 3.01, index: 1.1, dur: 2, vel: 0.3, pan: [-0.3, 0.3, -0.1, 0.1][i], bus: 'lead', verb: 0.5 }));
}
A.render(out, { lufs: -14, reverb: 'plate', delay: { beats: 0.75, feedback: 0.26 }, sections: S });
if (process.argv.includes('--balance')) { // K-weighted loudness of voice, music and hits inside every sentence, and of music and hits in the gaps
  const sum = (names) => { const L = new Float32Array(A.ctx.len); const R = new Float32Array(A.ctx.len); for (const n of names) { const q = A.ctx.buses.get(n); if (!q) continue; for (let i = 0; i < L.length; i++) { L[i] += q.L[i]; R[i] += q.R[i]; } } return A.loudness(L, R); };
  const v = sum(['vo']); const m = sum(['drums', 'bass', 'roll', 'music', 'lead', 'fx']); const h = sum(['sfx']); const f = (x) => x.toFixed(1).padStart(7);
  console.log('beat        voice  music   hits   voice over music+hits'); VO.forEach(([t, p, q], i) => { const z = t + q - p; const mh = 10 * Math.log10(10 ** (m.window(t, z) / 10) + 10 ** (h.window(t, z) / 10)); console.log(`${(t / b(1)).toFixed(1).padStart(5)}  ${f(v.window(t, z))}${f(m.window(t, z))}${f(h.window(t, z))}   ${f(v.window(t, z) - mh)}`); const n = VO[i + 1]?.[0] ?? DURATION; if (n - z > 0.25) console.log(`  gap         ${f(m.window(z, n))}${f(h.window(z, n))}`); });
}
