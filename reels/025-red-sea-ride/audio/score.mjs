// Score for the Red Sea ride, written on the same CUEs as the picture (js/timeline.mjs).
// Sound brief: a message is light in glass, so it sounds like glass and air above, and like pressure below. One
// groove at 128 BPM (F sharp minor) runs from the first frame and the places change it. In space it is thin. In the fall its
// bass line steps down with us. Under the water it loses its top and bubbles keep the time. The cable is cut open in four
// materials, and each one adds a layer to the beat: plastic, copper, steel, glass. The ride is the full groove. One hole, then
// the anchor breaks the beat in half time. The race climbs to the light, which opens in A major. The eyelids shut the music.
// Two mixes of the same score: with the voice on top (the groove steps down under each sentence), and without it.
//   node audio/score.mjs [out/music.wav] [--no-voice] [--report] [--balance]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, S, VO, b } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const VOICE = process.argv.includes('--no-voice') ? [] : VO;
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

A.init({ duration: DURATION, bpm: BPM, seed: 25 });
A.bus('drums', {});
A.bus('bass', { duck: 0.55, drive: 1.8 });
A.bus('roll', { duck: 0.6 });
A.bus('music', { duck: 0.35, verb: 0.28 });
A.bus('lead', { verb: 0.3, delay: 0.2 });
A.bus('fx', { verb: 0.2 });
A.bus('sfx', { hp: 38 });

A.bus('vo', { hp: 90, verb: 0.03 });

for (const [t, take, p, q, g] of VOICE) A.sample(t, `audio/vo/${take}.wav`, { align: 'start', from: p, dur: q - p, fadeIn: 0.012, fade: 0.018, vel: 10 ** (g / 20), bus: 'vo' });
// gain automation replaces the gain of a bus, so the level of every bus lives here: [bus, level, step under the voice, step for the logo]
const level = (base, under, end) => {
  const pts = [[0, VOICE[0]?.[0] < 0.1 ? under : 0]];
  for (const [t, , p, q] of VOICE) { const z = t + q - p; if (t > 0.1) pts.push([Math.max(t - 0.09, pts.at(-1)[0] + 0.001), 0], [t + 0.01, under]); pts.push([z - 0.05, under], [z + 0.13, 0]); }
  for (let i = pts.length - 2; i > 1; i--) if (pts[i][1] === 0 && pts[i - 1][1] === 0 && pts[i][0] - pts[i - 1][0] < 0.15) pts.splice(i - 1, 2); // no pumping between two close sentences
  if (!VOICE.length) return [[0, base], [b(48.4), base], [b(49.2), base + end]];
  pts.at(-1)[1] = end; return pts.map(([t, g]) => [t, base + g]); // the last sentence ends where the logo begins
};
for (const [n, base, under, end] of [['drums', -1, -7, 0], ['bass', -9, -6, -3], ['roll', -1, -7, 2], ['music', 7, -8, -5], ['lead', 8, -9, -7], ['fx', 3, -8, 0], ['sfx', 15, -7, -1], ['vo', 14, 0, 0]]) A.automate(n, 'gain', level(base, under, end));

/** The groove from beat p to beat q. Every part is [steps, level, tone]; a part that is not named is silent. `root` overrides the bass note. */
const groove = (p, q, { kick, bass, hat, shaker, clap, snap, arp, root }) => {
  const on = (part, fn) => { if (part) for (const h of A.steps(part[0], { from: b(p), to: b(q) })) fn(h, part[1] * h.vel, part[2]); };
  on(kick, (h, v, type) => A.kick(h.t, { type: type || 'punch', vel: v }));
  on(bass, (h, v, bright) => { const m = root ? A.note(root(h.t / b(1))) : H.at(h.t / b(1)).root; const n = !root && m - 12 >= 28 ? m - 12 : m; A.houseBass(h.t, b(0.2), n + (h.i % 16 === 15 ? 12 : 0), { vel: v, bright: bright ?? 0.45, bus: 'roll' }); A.sub(h.t, b(0.18), n, { vel: 0.58 * v, attack: 0.004, release: 0.04 }); });
  on(hat, (h, v, tone) => A.hat(h.t, { vel: v, tone: tone || 1, open: true, pan: 0.1 }));
  on(shaker, (h, v) => A.shaker(h.t, { vel: v, pan: h.i % 2 ? 0.35 : -0.35 }));
  on(clap, (h, v) => A.clap(h.t, { vel: v }));
  on(snap, (h, v) => A.snap(h.t, { vel: v }));
  on(arp, (h, v, up) => { const c = H.at(h.t / b(1)); A.pluck(h.t, c[(h.i + h.bar) % c.length] + (up && h.i % 4 === 0 ? 24 : 12), { type: 'fm', vel: v, pan: h.i % 2 ? 0.45 : -0.45, bus: 'lead' }); });
};

const H = A.harmony([[0, 'F#m9'], [7, 'F#m9'], [11, 'Dmaj7'], [15, 'Bm9'], [19, 'C#7sus4'], [20, 'F#m9'], [24, 'Dmaj7'], [27, 'F#m9'], [29.5, 'F#m7'], [33.75, 'Bm9'], [35, 'Dmaj7'], [37, 'E7sus4'],
  [39, 'Amaj9'], [41.5, 'Dmaj7'], [43.75, 'E7sus4'], [46.1, 'Dmaj7'], [49, 'E7sus4'], [51.25, 'Aadd9']], { oct: 4 });

// ---- pads: thin in space, dark under water, open in daylight ---------------------------------------------------------------------
const spans = H.spans(0, 55); const voiced = A.voiceLead(spans.map(([, , c]) => c), 59);
spans.forEach(([p, q], i) => { if (p >= 0 && p < 7) return A.pad(0, b(3.4), voiced[i], { type: 'air', attack: 0.05, release: 0.25, vel: 0.5 }); return A.pad(b(p), b(q - p) + 0.1, voiced[i], { type: p < 39 ? 'dark' : 'air', attack: p === 39 ? 0.01 : 0.2, release: 0.45, vel: p < 20 ? 0.55 : p < 29.5 ? 0.5 : p < 33 ? 0.35 : p < 39 ? 0.65 : 0.8 }); });
const lids = (open) => [[b(44.95), open], [b(45.5), 160], [b(46), 160], [b(46.25), open]]; // the top closes as the eyelids do
A.automate('music', 'lp', [[0, 5000], [b(6.9), 5000], [b(7.05), 420], [b(11), 700], [b(14.3), 2400], [b(15), 1800], [b(18.4), 1500], [b(20), 4200], [b(29), 3000], [b(29.5), 700], [b(33.7), 1200], [b(35), 2600], [b(38.9), 9000], [b(39), 15000], ...lids(15000)]);
A.automate('lead', 'lp', [[0, 9000], [b(6.9), 9000], [b(7.05), 1500], [b(14), 3200], [b(20), 7000], [b(39), 14000], ...lids(14000)]);
A.automate('roll', 'lp', [[0, 900], [b(3), 1500], [b(3.5), 2200], [b(6.9), 9000], [b(7.05), 330], [b(10), 480], [b(11), 1600], [b(14), 5000], [b(15), 2600], [b(19), 2200], [b(20), 14000], [b(39), 14000], ...lids(14000)]);
A.automate('drums', 'lp', [[0, 16000], [b(6.95), 16000], [b(7.05), 1100], [b(10.5), 1600], [b(11.2), 9000], [b(14), 16000], ...lids(16000)]);

// ---- space: the groove is thin, a lonely signal rides on it ----------------------------------------------------------------------------------
[[0, 'C#6', 0.5, -0.5], [0.25, 'C#6', 0.28, -0.5], [1.5, 'A5', 0.36, 0.45], [2.5, 'C#6', 0.3, -0.4]].forEach(([p, n, v, x]) => A.bell(b(p) + 0.005, n, { ratio: 2.0, index: 0.6, dur: 0.7, vel: v, pan: x, bus: 'lead', verb: 0.6 }));
groove(0, 3, { kick: ['X...', 0.9, 'punch'], bass: ['.xox', 1.1, 0.45], hat: ['..x.', 0.24], shaker: ['oxxo', 0.2], snap: ['....x...', 0.5] });
A.kick(CUE.crest, { type: 'soft', vel: 0.8 }); hit(CUE.crest, 'swish-soft', 0.9, 0.4); A.gap(b(3.12), CUE.drop - 0.004, { buses: ['drums', 'bass', 'roll'], fade: 0.05 }); // the top of the coaster
hit(0.012, 'impact-deep-firm', 0.9); hit(0.03, 'shimmer-short-soft', 0.5, -0.3); A.sub(0.01, b(3), 'F#1', { vel: 0.42, attack: 0.02, release: 0.3 });

// ---- the fall --------------------------------------------------------------------------------------------------------------------------
hit(CUE.drop, 'reverse-whoosh-medium-strong', 0.8); hit(CUE.drop, 'boom-drop-soft', 0.9); hit(CUE.drop + 0.05, 'whoosh-slow-hard', 1.1);
A.toneSweep(CUE.drop, CUE.splash - CUE.drop, { from: 'F#5', to: 'F#2', wave: 'sine', env: 'swell', vel: 0.22, verb: 0.3 }); A.downlifter(CUE.drop + 0.05, CUE.splash - CUE.drop - 0.1, { vel: 0.4 });
hit(CUE.down + 0.03, 'cinematic-slam-big', 0.9); hit(CUE.down, 'whoosh-fast-hard', 1); A.kick(CUE.down, { type: 'punch', vel: 1 });
const FALL = [[3.5, 'F#2'], [4, 'E2'], [4.5, 'D2'], [5, 'C#2'], [5.5, 'B1'], [6, 'A1'], [6.5, 'G#1']]; // the bass falls with us
groove(3.5, 6.95, { bass: ['xxox', 0.85, 0.5], shaker: ['xoxo', 0.2], root: (p) => FALL.filter(([a]) => a <= p + 0.001).pop()[1] });
[3.5, 5, 5.5, 6, 6.25, 6.5, 6.75].forEach((p, i) => A.kick(b(p), { type: 'punch', vel: 0.7 + i * 0.04 })); [4.5, 5.5].forEach((p) => A.clap(b(p), { vel: 0.3 })); for (let i = 0; i < 8; i++) A.snare(b(6 + i * 0.125), { type: 'tight', vel: 0.1 + 0.035 * i });
hit(b(6.9), 'riser-1s-strong', 0.6);
hit(b(6.47), 'props-splash', 0.75, 0.05, { rate: 1.25 });
hit(CUE.splash, 'props-splash', 1.7, -0.1, { rate: 0.8 }); hit(CUE.splash + 0.04, 'props-splash', 1.0, 0.35, { rate: 0.62 }); hit(CUE.splash, 'impact-deep-hard', 1.15); hit(CUE.splash + 0.02, 'bass-sub-drop-medium', 0.9);

// ---- under water: pressure, a slow pulse, bubbles ------------------------------------------------------------------------------------
[0.12, 0.2, 0.27, 0.39, 0.46, 0.6, 0.78, 1.02].forEach((d, i) => hit(CUE.splash + d, i % 3 ? 'pop-small-bubble' : 'pop-medium-bubble', 0.5 - i * 0.035, (i % 2 ? 1 : -1) * (0.2 + 0.07 * i), { rate: 0.7 + ((i * 5) % 7) * 0.09 }));
hit(b(7.72), 'impact-deep-soft', 0.9); A.bell(b(7.75), 'F#5', { ratio: 1.5, index: 0.5, dur: 1.8, vel: 0.34, bus: 'lead', verb: 0.7 }); A.bell(b(9.25), 'C#5', { ratio: 1.5, index: 0.5, dur: 1.6, vel: 0.26, pan: 0.3, bus: 'lead', verb: 0.7 });
A.sub(b(7.2), b(3.7), 'F#1', { vel: 0.62, attack: 0.2, release: 0.15 }); A.kick(CUE.splash, { type: 'punch', vel: 1 });
groove(8, 11, { kick: ['X...', 1, 'punch'], bass: ['.xox', 1, 0.5] }); groove(7.25, 8, { bass: ['xox', 1, 0.5] }); for (const p of [8, 10]) A.tom(b(p), 'A2', { vel: 0.5, bus: 'fx' });
A.steps('..x..x.x..x.xx.x', { from: b(8), to: b(11) }).forEach((h, i) => hit(h.t, i % 3 ? 'pop-small-bubble' : 'pop-medium-bubble', 0.42, i % 2 ? 0.45 : -0.45, { rate: [0.8, 1.1, 0.95, 1.3, 0.7][i % 5] })); // bubbles keep the time
hit(b(10.7), 'whoosh-medium-medium', 1.2, 0.2);
A.toneSweep(b(9), b(2), { from: 'F#3', to: 'F#4', wave: 'sine', env: 'swell', vel: 0.16, verb: 0.3 }); hit(b(11), 'riser-1s-soft', 0.7);

// ---- the cable, cut open: four materials, four hits ----------------------------------------------------------------------------------------
const [r0, r1, r2, r3] = CUE.rings;
A.kick(r0, { type: 'soft', vel: 0.95 }); hit(r0, 'impact-medium-soft', 1.2); hit(r0, 'foley-plastic-touch', 1.6); hit(r0 + 0.02, 'whoosh-medium-medium', 0.8, -0.2); // plastic
A.kick(r1, { type: 'soft', vel: 0.95 }); hit(r1, 'cinematic-metal-big', 0.55, 0.15, { rate: 1.35, dur: 0.7, fade: 0.3 }); hit(r1, 'impact-medium-firm', 1); hit(r1 + 0.02, 'whoosh-medium-medium', 0.8, 0.2, { rate: 1.1 }); // copper
A.kick(r2, { type: 'soft', vel: 0.95 }); hit(r2, 'mechanical-lock-heavy', 1.5); hit(r2, 'impact-medium-hard', 1); [0.05, 0.09, 0.13, 0.17, 0.21, 0.25].forEach((d, i) => hit(r2 + d, 'click-latch-firm', 0.8 - i * 0.08, (i % 2 ? 0.5 : -0.5), { rate: 0.8 + i * 0.07 })); hit(r2 + 0.02, 'whoosh-medium-medium', 0.8, -0.2, { rate: 1.2 }); // steel
hit(r3, 'foley-glass-touch', 1.5); hit(r3, 'shimmer-medium-bright', 0.9); hit(r3 + 0.03, 'zip-in-hard', 0.8); A.kick(r3, { type: 'soft', vel: 1 }); ['F#5', 'A5', 'C#6', 'E6'].forEach((n, i) => A.pluck(r3 + i * 0.03, n, { type: 'fm', vel: 0.5, pan: i % 2 ? 0.4 : -0.4, bus: 'lead', verb: 0.5 })); // glass
// every material stays in the beat after its hit
const CUT = ['F#1', 'A1', 'B1', 'D2']; groove(11, 15, { bass: ['.xox', 0.95, 0.5], root: (p) => CUT[Math.min(3, Math.floor(p + 0.001) - 11)] }); for (const t of [r0, r1, r2, r3]) A.kick(t, { type: 'punch', vel: 0.8 });
for (const p of [11.5, 12.5, 13.5, 14.5]) hit(b(p), 'foley-plastic-touch', 0.9, -0.3, { rate: 1.2 }); // plastic
groove(12, 15, { hat: ['..X.', 0.26, 0.9] }); // copper
for (const h of A.steps('.xx..xx.', { from: b(13.25), to: b(15) })) hit(h.t, 'click-latch-firm', 0.55, h.i % 2 ? 0.5 : -0.5, { rate: 1.1 + (h.i % 3) * 0.12 }); // steel
groove(14.25, 15, { arp: ['xxx', 0.34, true] }); // glass

// ---- out of the fibre: a hair beside it ----------------------------------------------------------------------------------------------------
hit(CUE.out + 0.08, 'whoosh-medium-hard', 1.2, 0.2); A.sub(b(15), b(3.6), 'B1', { vel: 0.45, attack: 0.05, release: 0.2 });
hit(CUE.hair + 0.03, 'impact-medium-soft', 1.2, 0); hit(CUE.hair + 0.03, 'foley-wood-touch', 1.4); hit(CUE.hair + 0.03, 'click-snap-firm', 1.3); hit(CUE.road + 0.03, 'impact-medium-soft', 1.1); hit(CUE.road + 0.03, 'foley-glass-touch', 1.4); hit(CUE.road - 0.02, 'swish-soft', 0.8);
groove(15, 19, { kick: ['X...', 0.85, 'punch'], bass: ['.xox', 0.9, 0.4], hat: ['..X.', 0.2], shaker: ['oxox', 0.14], snap: ['....X...', 0.42], arp: ['x..x..x.', 0.34] });
hit(CUE.back - 0.05, 'reverse-whoosh-medium-strong', 1); hit(CUE.back, 'whoosh-fast-hard', 1.1); hit(b(20), 'riser-1s-strong', 0.7); hit(CUE.back, 'impact-medium-firm', 0.9);
for (let i = 0; i < 4; i++) A.kick(b(19 + i * 0.25), { type: 'punch', vel: 0.6 + i * 0.09 }); for (let i = 0; i < 8; i++) A.snare(b(19 + i * 0.125), { type: 'tight', vel: 0.1 + 0.035 * i }); groove(19, 20, { bass: ['xxxx', 0.8, 0.5] });

// ---- the ride ---------------------------------------------------------------------------------------------------------------------------------
const ride = (p, q, hot) => groove(p, q, { kick: ['X...', 0.95], bass: ['.xox', 1.05, hot ? 0.75 : 0.5], hat: ['..X.', 0.28], shaker: ['oxox', hot ? 0.24 : 0.16], clap: ['....X...', hot ? 0.46 : 0.36], arp: ['x..x..x..x..x.x.', hot ? 0.4 : 0.32, hot] });
hit(CUE.gate, 'cinematic-drum-big', 1); hit(CUE.gate, 'digital-power-up', 0.8, 0, { rate: 1.3 }); hit(CUE.gate + 0.02, 'whoosh-fast-hard', 1.2); hit(CUE.gate, 'appear-burst', 0.9); A.crash(CUE.gate, { vel: 0.24, dur: 1.4 });
ride(20, 29, false);
hit(CUE.who - 0.02, 'whoosh-medium-medium', 0.9); hit(CUE.who + 0.02, 'impact-medium-firm', 1.1); hit(CUE.who + 0.02, 'click-snap-firm', 1.2); hit(b(24.3), 'whoosh-fast-medium', 0.9);
hit(b(24.6), 'whoosh-slow-soft', 1.2, 0.5); A.reese(b(23.9), b(3), 'F#2', { vel: 0.5, attack: 0.5, release: 0.4, bus: 'fx' }); hit(CUE.shark + 0.03, 'impact-deep-firm', 1.15); hit(CUE.shark, 'pop-large-in', 0.8); hit(CUE.shark + 0.03, 'cinematic-drum-big', 0.9); hit(CUE.shark + 0.03, 'click-snap-firm', 1.1, 0, { rate: 0.8 });
A.gap(b(26.75), CUE.innocent + 0.045, { buses: ['drums', 'bass', 'roll', 'lead'], fade: 0.02 }); // the beat waits for the verdict
hit(CUE.innocent + 0.05, 'appear-flip-quick', 1.6); A.kick(CUE.innocent + 0.05, { type: 'punch', vel: 0.9 }); hit(CUE.innocent + 0.07, 'pop-large-out', 1.3); hit(CUE.innocent + 0.08, 'impact-medium-soft', 1); A.pluck(CUE.innocent + 0.08, 'C#6', { type: 'kalimba', vel: 0.6, bus: 'lead' }); A.pluck(CUE.innocent + 0.2, 'F#6', { type: 'kalimba', vel: 0.5, bus: 'lead' });
hit(b(27.9), 'whoosh-medium-hard', 1.1, -0.5);

// ---- the hole, and the anchor -----------------------------------------------------------------------------------------------------------------------
A.gap(CUE.hush, CUE.anchor - 0.004, { buses: ['drums', 'bass', 'roll', 'music', 'lead'], fade: 0.03 });
hit(b(29.36), 'whoosh-fast-hard', 0.4, 0, { rate: 0.7 });
A.gap(CUE.anchor + 0.12, b(29.72), { buses: ['roll', 'music', 'lead'], fade: 0.02 }); hit(CUE.anchor, 'cinematic-metal-massive', 1.45); hit(CUE.anchor, 'cinematic-slam-massive', 1.15); hit(CUE.anchor, 'mechanical-lock-heavy', 1.5, 0, { rate: 0.7 }); hit(CUE.anchor, 'click-snap-firm', 1.3, 0, { rate: 0.7 }); A.snare(CUE.anchor, { type: 'gated', vel: 0.6 }); A.crash(CUE.anchor, { vel: 0.3, dur: 1.2 }); hit(CUE.anchor, 'impact-deep-hard', 1.1); A.kick(CUE.anchor, { type: 'punch', vel: 1 }); hit(CUE.anchor + 0.01, 'bass-rumble-medium', 0.8);
[0.13, 0.21, 0.28, 0.34, 0.42, 0.52, 0.66].forEach((d, i) => hit(CUE.anchor + d, i % 2 ? 'mechanical-latch-heavy' : 'click-latch-firm', 0.9 - i * 0.1, (i % 2 ? 0.4 : -0.4), { rate: 0.7 + ((i * 3) % 5) * 0.08 }));
for (const [p, x] of [[30.15, 0.35], [30.4, -0.25]]) { hit(b(p), 'impact-medium-hard', 0.95, x); hit(b(p), 'mechanical-switch-heavy', 1.6, x); hit(b(p), 'click-snap-firm', 1.5, x); }
A.sub(b(29.6), b(3.9), 'F#1', { vel: 0.55, attack: 0.05, release: 0.2 }); // half time, on the chain
[30.75, 32, 32.25, 32.75, 33.5].forEach((p) => A.kick(b(p), { type: 'punch', vel: 0.95 })); [31, 33].forEach((p) => { A.snare(b(p), { type: 'gated', vel: 0.6 }); A.clap(b(p), { vel: 0.4 }); });
[[29.75, 0.6], [30.75, 0.7], [31.5, 0.4], [32.25, 0.45], [32.75, 0.85]].forEach(([p, d]) => A.reese(b(p), b(d), 'F#1', { vel: 0.85, cut: 420, env: 1300, bus: 'roll' }));
for (const h of A.steps('xoxxoxxo', { from: b(30.5), to: b(33.75) })) hit(h.t, h.i % 3 ? 'mechanical-latch-light' : 'click-latch-firm', 0.6 * h.vel, h.i % 2 ? 0.45 : -0.45, { rate: 0.75 + (h.i % 4) * 0.07 });
hit(CUE.net, 'whoosh-slow-hard', 1, 0.5, { rate: 0.8 }); hit(CUE.net + 0.1, 'foley-plastic-slide', 1, 0.3, { rate: 0.6 }); hit(CUE.net + 0.35, 'foley-plastic-slide', 0.8, -0.3, { rate: 0.5 });

// ---- over Egypt, into the Mediterranean, 4000 km --------------------------------------------------------------------------------------------------------
hit(CUE.hop, 'whoosh-fast-hard', 1.4); hit(CUE.hop + 0.03, 'whoosh-slow-hard', 1, 0.2); hit(CUE.hop, 'impact-medium-hard', 1); hit(b(34.3), 'impact-medium-firm', 1); hit(b(34.3), 'click-snap-firm', 1.1); A.riser(b(33.9), CUE.dive, { vel: 0.3 });
groove(33.75, 35, { bass: ['xxox', 0.9, 0.5] }); for (const p of [33.75, 34, 34.5, 34.75]) A.kick(b(p), { type: 'punch', vel: 0.85 });
for (let i = 0; i < 10; i++) A.snare(b(33.75 + i * 0.125), { type: 'tight', vel: 0.1 + 0.03 * i });
hit(CUE.dive, 'props-splash', 1.1, 0, { rate: 0.75 }); hit(CUE.dive, 'cinematic-drum-big', 0.95); A.crash(CUE.dive, { vel: 0.26, dur: 1.4 });
ride(35, 38.78, true);
[[35.4, 'D5'], [36.5, 'E5'], [37.75, 'A5']].forEach(([p, n], i) => { hit(b(p), 'impact-medium-hard', 0.9 + i * 0.1); hit(b(p + [0.4, 0.6, 0.85][i]), 'whoosh-fast-hard', 1.1, i % 2 ? 0.4 : -0.4); A.bell(b(p), n, { ratio: 3.01, index: 1.2, dur: 1, vel: 0.36, bus: 'lead', verb: 0.4 }); });
A.toneSweep(CUE.dive, CUE.light - CUE.dive, { from: 'D3', to: 'A5', wave: 'saw', env: 'swell', vel: 0.09, verb: 0.3 }); hit(CUE.light, 'riser-2s-strong', 0.8); for (let i = 0; i < 12; i++) A.snare(b(37.5 + i * 0.125), { type: 'tight', vel: 0.08 + 0.028 * i });

// ---- light ---------------------------------------------------------------------------------------------------------------------------------------------------
A.gap(b(38.78), CUE.light - 0.004, { buses: ['drums', 'bass', 'roll'], fade: 0.02 });
hit(CUE.light, 'props-splash', 1.5, 0, { rate: 1 }); hit(CUE.light, 'boom-hit-strong', 1.1); hit(CUE.light, 'impact-deep-firm', 1); hit(CUE.light + 0.02, 'shimmer-long-bright', 0.8); A.crash(CUE.light, { vel: 0.34, dur: 2.2 }); A.kick(CUE.light, { type: 'punch', vel: 1 }); A.sub(CUE.light, b(2.2), 'A1', { vel: 0.6, attack: 0.006, release: 0.3 });
hit(b(39.35), 'impact-medium-soft', 1); hit(b(39.35), 'click-snap-firm', 1.3); hit(b(39.7), 'impact-medium-firm', 1.05); hit(b(39.7), 'click-snap-firm', 1.4); hit(b(41.3), 'whoosh-fast-medium', 0.9); hit(b(41.6), 'pop-medium-in', 1.4); hit(b(41.6), 'click-snap-firm', 1.4); hit(b(42), 'pop-large-in', 1.4); hit(b(42), 'click-snap-firm', 1.7); hit(b(43.6), 'whoosh-fast-medium', 0.9);
for (const h of A.steps('x..x..x.x..x..x.', { from: b(39.5), to: b(45.25) })) { const c = H.at(h.t / b(1)); A.pluck(h.t, c[(h.i * 3 + h.bar) % c.length] + 12, { type: 'fm', vel: 0.34 * h.vel, pan: h.i % 2 ? 0.4 : -0.4, bus: 'lead', verb: 0.4 }); }
groove(39, 45.25, { bass: ['.xox', 0.9, 0.6], hat: ['..X.', 0.26], shaker: ['oxox', 0.18], clap: ['....X...', 0.36] }); groove(40, 45.25, { kick: ['X...', 0.88] });

// ---- the blink: the lids shut the music; the message goes there and back behind them ------------------------------------------------------------------------
hit(b(43.95), 'impact-deep-firm', 1.15); hit(b(43.95), 'pop-large-in', 1); hit(b(43.95), 'click-snap-firm', 1.5); hit(CUE.blink, 'reverse-whoosh-short-soft', 0.7); A.gap(b(45.45), b(46.02), { buses: ['drums', 'bass', 'roll', 'music', 'lead'], fade: 0.03 });
hit(CUE.blink - 0.02, 'whoosh-fast-soft', 1.1, 0, { rate: 0.7 }); hit(CUE.blink, 'impact-deep-soft', 1.3); hit(CUE.blink + b(0.08), 'zip-out-hard', 1.3, 0.6); hit(CUE.blink + b(0.24), 'whoosh-fast-soft', 1, 0, { rate: 0.85 });
hit(CUE.went, 'whoosh-medium-hard', 1.1, 0.5); hit(CUE.went + 0.02, 'pop-large-out', 1); A.toneSweep(b(46.1), b(0.8), { from: 'A4', to: 'E6', wave: 'sine', env: 'swell', vel: 0.26, pan: 0.3, verb: 0.3 });
hit(CUE.came, 'whoosh-medium-hard', 1.1, -0.5); hit(CUE.came + 0.02, 'pop-large-in', 1.1); A.toneSweep(b(47.1), b(0.8), { from: 'E6', to: 'A4', wave: 'sine', env: 'swell', vel: 0.26, pan: -0.3, verb: 0.3 }); if (!VOICE.length) hit(b(47.85), 'notification-success-soft', 0.9);
groove(46.25, 49, { bass: ['x.xo', 0.85, 0.5], hat: ['.x..', 0.24], shaker: ['xoxo', 0.16], arp: ['x.xx.x..', 0.3] }); for (const t of [CUE.went, CUE.came, b(48), b(48.5)]) A.kick(t, { type: 'punch', vel: 0.85 }); for (const p of [46.75, 47.75]) A.clap(b(p), { vel: 0.3 });

// ---- the cable leaves the map and draws the mark -------------------------------------------------------------------------------------------------------------
hit(CUE.reel, 'zip-in-medium', 1.4); hit(CUE.reel, 'click-snap-medium', 0.9); hit(CUE.reel + 0.05, 'writing-marker-draw', 1.5, 0, { rate: 0.95 }); hit(b(48.95), 'whoosh-medium-soft', 1);
['E5', 'A5', 'B5', 'C#6', 'E6'].forEach((n, i) => A.pluck(b(49.1 + i * 0.42), n, { type: 'fm', vel: 0.45 + i * 0.05, pan: [-0.2, 0.3, -0.3, 0.2, 0][i], bus: 'lead', verb: 0.45 })); groove(49, 51.25, { kick: ['X...', 0.7, 'soft'], bass: ['.xox', 0.8, 0.35], hat: ['..x.', 0.2], shaker: ['oxox', 0.12] });
hit(CUE.mark, 'reverse-whoosh-short-strong', 0.8); hit(CUE.mark, 'impact-medium-firm', 1.1); hit(CUE.mark, 'click-snap-firm', 1.2); A.kick(CUE.mark, { type: 'punch', vel: 0.8 }); hit(b(51.6), 'swipe-medium-soft', 1, 0.2);
const end = b(52); hit(end, 'impact-deep-firm', 1.2); hit(end, 'boom-hit-medium', 0.9); hit(end + 0.02, 'shimmer-medium-soft', 0.8); A.kick(end, { type: 'soft', vel: 1 }); A.sub(end, b(1.6), 'A1', { vel: 0.75, attack: 0.004, release: 0.8 });
['A4', 'E5', 'B5', 'C#6'].forEach((n, i) => A.bell(end + i * 0.02, n, { ratio: 3.01, index: 1.1, dur: 2, vel: 0.3, pan: [-0.3, 0.3, -0.1, 0.1][i], bus: 'lead', verb: 0.5 }));
A.render(out, { lufs: -14, truePeak: -2.1, reverb: 'plate', delay: { beats: 0.75, feedback: 0.26 }, sections: S });
if (process.argv.includes('--balance')) { // K-weighted loudness of every group, two beats at a time, then of the voice over the rest, sentence by sentence
  const sum = (names) => { const L = new Float32Array(A.ctx.len); const R = new Float32Array(A.ctx.len); for (const n of names) { const q = A.ctx.buses.get(n); if (!q) continue; for (let i = 0; i < L.length; i++) { L[i] += q.L[i]; R[i] += q.R[i]; } } return A.loudness(L, R); };
  const MUSIC = ['drums', 'bass', 'roll', 'music', 'lead', 'fx'];
  if (!VOICE.length) { const g = [['drums'], ['bass', 'roll'], ['music', 'lead'], ['fx'], ['sfx']].map(sum); console.log(' beat   drums   bass  music     fx   hits'); for (let p = 0; p < 54; p += 2) console.log(String(p).padStart(5) + g.map((x) => x.window(b(p), b(p + 2)).toFixed(1).padStart(7)).join('')); }
  const [v, m, h, all] = [['vo'], MUSIC, ['sfx'], [...MUSIC, 'sfx']].map(sum); const f = (x) => x.toFixed(1).padStart(7);
  if (VOICE.length) console.log('  from     to   voice  music   hits   over music   over music+hits');
  for (const [t, , p, q] of VOICE) { const z = t + q - p; const w = [v, m, h, all].map((x) => x.window(t, z)); console.log(`${t.toFixed(2).padStart(6)} ${z.toFixed(2).padStart(6)} ${f(w[0])}${f(w[1])}${f(w[2])}      ${f(w[0] - w[1])}         ${f(w[0] - w[3])}`); }
}
