// Score for «١٠٠٠ صورة أقصر من هالفيديو», written on the same clock as the picture (js/timeline.mjs).
// Sound brief: two-step garage at 132 BPM, F sharp minor, swung, with an organ that skips. The camera shutter is the
// snare of the life part. A photo stops time, so the band stops with it: only a glass drone stays. The phone runs
// back through life and the cards clack faster than can be counted; the thousandth is followed by a hole. Second 15 is
// the hit. Seconds 18 and 19 are struck on the real second, off the beat, and second 20.0 is total silence, because
// the photos are over. Then life runs on: the same chords in A major. The voice (audio/vo) is on top of everything.
//   node audio/score.mjs [out/music.wav] [--report]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, S, VOICE, b } from '../js/timeline.mjs';
import { cardTimes } from '../js/film.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const LIB = '../../assets/sfx-library/';
const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8')); const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on `t`. */
const hit = (t, name, vel = 1, pan = 0, o = {}) => {
  const s = ALL.find((x) => x.id === `sfx-kit/${name}`); if (!s) throw new Error(`no sound ${name}`);
  const t0 = t - s.sync / (o.rate || 1); A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.06, ...o });
};
const LINES = JSON.parse(fs.readFileSync('audio/vo/lines.json', 'utf8'));

A.init({ duration: DURATION, bpm: BPM, seed: 31 });
A.bus('drums', { gain: -8 });
A.bus('bass', { gain: -15, duck: 0.4, drive: 1.8 });
A.bus('music', { gain: -9, duck: 0.25, verb: 0.2 });
A.bus('lead', { gain: -12, verb: 0.25, delay: 0.2 });
A.bus('fx', { gain: -11, verb: 0.2 });
A.bus('sfx', { gain: 7, hp: 45 });
A.bus('vo', { gain: 3.4, hp: 85, eq: [{ f: 220, g: -1.5, q: 0.8 }, { f: 3200, g: 2, q: 0.7 }], comp: { threshold: -20, ratio: 2.6, attack: 0.006, release: 0.12, makeup: 3 } });

// ---- the voice, and everything else steps back under it ----------------------------------------------------------------
const said = []; const MORE = { between: 3, strip: 6, lived: 6.5 }; // dB: these lines sit on a full groove or on a big hit
for (const [id, t] of Object.entries(VOICE)) { A.sample(t, `audio/vo/line-${id}.wav`, { align: 'start', bus: 'vo', verb: 0.035 }); said.push([t, t + LINES[id].dur, MORE[id] || 0]); }
const depthAt = (t, depth) => { const l = said.find(([a, z]) => t > a - 0.09 && t < z - 0.02); return l ? depth + l[2] : 0; };
const under = (base, depth) => { let now = depthAt(0, depth); const p = [[0, base - now]]; for (let t = 0; t < DURATION; t += 0.02) { const v = depthAt(t, depth); if (v !== now) { p.push([t, base - now], [t + (v > now ? 0.07 : 0.16), base - v]); now = v; } } return p; };
A.automate('drums', 'gain', under(-5, 9)); A.automate('music', 'gain', under(0, 10)); A.automate('lead', 'gain', under(-6, 6)); A.automate('bass', 'gain', under(-12.5, 7.5)); A.automate('fx', 'gain', under(-7, 5)); A.automate('sfx', 'gain', under(8, 5));

// ---- harmony ------------------------------------------------------------------------------------------------------------------
const H = A.harmony([[0, 'F#m9'], [4, 'Dmaj9'], [7, 'F#m9'], [15, 'F#m9'], [17, 'Dmaj9'], [19, 'Bm9'], [21, 'C#m7'], [22.5, 'F#m9'], [24.5, 'Dmaj9'], [27, 'Bm9'], [29, 'C#m7'], [31, 'F#m9'], [33, 'Dmaj9'], [37, 'F#m9'], [41, 'Dmaj9'], [44, 'Bm9'], [48, 'E7sus4'], [49.5, 'Aadd9'], [51, 'Dmaj9'], [52.75, 'E7sus4'], [53.5, 'Aadd9']], { oct: 4 });
const root = { 'F#m9': 'F#1', Dmaj9: 'D1', Bm9: 'B1', 'C#m7': 'C#2', E7sus4: 'E1', Aadd9: 'A1' }; const rootAt = (q) => { let r = H.rows[0]; for (const x of H.rows) if (x[0] <= q + 1e-6) r = x; return root[r[2]]; };
const SW = 0.24; const g16 = (pat, p, q) => A.steps(pat, { from: b(p), to: b(q), swing: SW });

// ---- the two-step ----------------------------------------------------------------------------------------------------------------
const groove = (p, q, o = {}) => {
  const v = o.vel ?? 1;
  for (const h of g16(o.kick || 'X.........x.....', p, q)) A.kick(h.t, { type: 'punch', vel: 0.9 * v * h.vel });
  if (!o.noSnare) for (const h of g16('....X.......X..o', p, q)) { A.snare(h.t, { type: 'tight', vel: 0.55 * v * h.vel }); if (h.vel > 0.9) A.clap(h.t, { vel: 0.35 * v }); }
  for (const h of g16('..x.o.x...x.o.xo', p, q)) A.hat(h.t, { vel: 0.34 * v * h.vel, decay: 0.022, metal: 0.6, tone: 1.1, pan: 0.18 });
  for (const h of g16('......X.......X.', p, q)) A.hat(h.t, { open: true, vel: 0.2 * v, decay: 0.09, metal: 0.5, pan: -0.15 });
  for (const h of g16('.o.....o.o.....o', p, q)) A.rim(h.t, { vel: 0.3 * v, pan: 0.3 });
};
const low = (p, q, v = 1) => { for (const h of g16('X..x..X...x..x..', p, q)) { const beat = h.t / b(1); A.fmBass(h.t, b(h.vel > 0.9 ? 0.6 : 0.3), rootAt(beat), { vel: 0.75 * v * h.vel }); A.sub(h.t, b(h.vel > 0.9 ? 0.55 : 0.3), rootAt(beat), { vel: 0.6 * v * h.vel }); } };
const organ = (p, q, v = 1) => { for (const h of g16('x..X..x....X..x.', p, q)) A.keys(h.t, b(0.22), H.at(h.t / b(1)), { type: 'organ', vel: 0.62 * v * h.vel, release: 0.05, verb: 0.2, pan: 0.05 }); };
groove(0, 7, { vel: 0.85 }); low(0, 7, 0.8); organ(0, 7);
groove(15, 22.4); low(15, 22.4); organ(15, 22.4);
groove(24.5, 31, { kick: 'X.......x.x.....' }); low(24.5, 31, 0.9); organ(24.5, 31, 1.1);
groove(33, 35.4, { noSnare: true, vel: 0.7 }); low(33, 35.4, 0.8);
groove(37, 43.9, { vel: 0.75 }); low(37, 43.9, 0.8); organ(37, 43.9, 0.75);
groove(49.5, 53.4, { kick: 'X.....x...X.....', vel: 1.2 }); low(49.5, 53.4, 1.2); organ(49.5, 53.4, 1.4);
const voiced = A.voiceLead(H.spans(0, 57.2).map((x) => x[2]), 64);
H.spans(0, 57.2).forEach(([p, q], i) => { const quiet = p >= 7 && p < 15; const light = p >= 49; if (p >= 31 && p < 33) return; if (p === 44) return; A.pad(b(p), b(q - p) + 0.1, voiced[i], { type: quiet ? 'glass' : light ? 'air' : 'warm', attack: light ? 0.05 : 0.12, release: light ? 1.2 : 0.35, vel: quiet ? 0.5 : light ? 0.95 : 0.42 }); });
A.automate('music', 'lp', [[0, 3800], [b(6.9), 5200], [b(7.05), 2200], [b(14.9), 2600], [b(15), 5200], [b(24.5), 2400], [b(30.9), 12000], [b(33), 6500], [b(43), 3000], [b(49.2), 3000], [b(49.5), 14000]]);

// ---- the photo: time stops ------------------------------------------------------------------------------------------------------
A.tapeStop(b(6.8), b(0.35), { buses: ['music', 'bass'], until: b(7.2) });
hit(CUE.click, 'mechanical-shutter-heavy', 1.7); hit(CUE.click, 'impact-medium-firm', 0.9); hit(CUE.click + 0.02, 'impact-deep-soft', 0.7); A.shutter(CUE.click, { vel: 1.1, bus: 'fx' });
hit(CUE.lift + 0.12, 'whoosh-medium-soft', 1); hit(CUE.lift + 0.02, 'pop-large-out', 0.6); A.bell(CUE.lift + 0.1, 'C#6', { ratio: 3.01, index: 0.9, dur: 2.6, vel: 0.3, bus: 'lead' });
hit(b(9.4), 'whoosh-slow-soft', 0.9, 0.3); A.sub(b(8), b(6.4), 'F#1', { vel: 0.28, attack: 0.6, release: 0.4 });
hit(CUE.slit - 0.3, 'swipe-medium-soft', 0.9, 0.2); hit(CUE.slit + 0.06, 'foley-card-slide', 1.3, -0.1); hit(CUE.slit + 0.02, 'impact-light-firm', 0.9, -0.2);
A.bell(CUE.slit, 'G#5', { ratio: 3.01, index: 1.1, dur: 2.2, vel: 0.34, bus: 'lead' }); A.bell(CUE.slit + b(0.5), 'C#6', { ratio: 3.01, index: 1.1, dur: 2, vel: 0.26, bus: 'lead' });
hit(CUE.drop - 0.22, 'swipe-fast-firm', 0.9, -0.2); hit(CUE.drop - 0.02, 'reverse-whoosh-short-strong', 0.9);
hit(CUE.drop, 'impact-deep-firm', 1.1); hit(CUE.drop, 'foley-plastic-touch', 1.2); hit(CUE.drop, 'mechanical-latch-heavy', 0.8);
// ---- life: every shutter is a photo ---------------------------------------------------------------------------------------------------
CUE.shots.forEach((t, i) => { hit(t, 'mechanical-shutter-heavy', 1.6, 0, { rate: 1 + i * 0.04 }); hit(t, 'impact-medium-soft', 0.7); hit(t + 0.05, 'pop-medium-out', 0.9, 0.15, { rate: 1 + i * 0.07 }); A.bell(t, ['A5', 'B5', 'C#6'][i], { ratio: 3.01, index: 1, dur: 1.3, vel: 0.32, bus: 'lead' }); });
// ---- the days are taken away -----------------------------------------------------------------------------------------------------------------
A.gap(CUE.keep - 0.02, CUE.keep + 0.1, { buses: ['drums', 'bass', 'music'], fade: 0.02 });
hit(CUE.keep + 0.02, 'mechanical-switch-heavy', 1.2); hit(CUE.keep + 0.16, 'pop-medium-in', 0.8); hit(CUE.sweep - 0.02, 'reverse-whoosh-medium-strong', 0.8);
let last = -1; let k = 0; const cards = cardTimes(); const T0 = CUE.sweep; const T1 = CUE.full;
for (const [t] of cards) { const p = (t - T0) / (T1 - T0); const gap = p < 0.3 ? 0 : 0.034; if (t - last < gap) continue; last = t; k++; hit(t, k % 3 ? 'foley-card-touch' : 'click-clip-firm', 0.42 + 0.3 * p, (k % 2 ? 0.35 : -0.35) * (1 - p * 0.5), { rate: 0.9 + 0.35 * p }); }
hit(T0 + 0.35, 'whoosh-slow-medium', 0.9); A.riser(b(27), CUE.full - 0.02, { vel: 0.5 }); hit(CUE.full - 0.02, 'riser-2s-strong', 0.7);
A.toneSweep(T0, T1 - T0, { from: 'F#3', to: 'F#6', wave: 'tri', env: 'swell', vel: 0.16, verb: 0.3 });
A.roll(b(29), CUE.full - 0.03, (t, v) => A.snare(t, { type: 'tight', vel: v * 0.45 }), { from: 1 / 2, to: 1 / 8 });
hit(CUE.full, 'props-book-close', 1.5); hit(CUE.full, 'impact-medium-hard', 1); hit(CUE.full + 0.01, 'foley-wood-touch', 1.2);
A.gap(CUE.full + 0.03, CUE.sum - 0.004, { buses: ['drums', 'bass', 'music'], fade: 0.02 });
// ---- second 15 -----------------------------------------------------------------------------------------------------------------------------------
hit(CUE.sum, 'cinematic-slam-big', 1.0); hit(CUE.sum, 'impact-deep-hard', 1.2); hit(CUE.sum, 'boom-hit-medium', 0.8); A.kick(CUE.sum, { type: 'punch', vel: 1 }); A.crash(CUE.sum, { vel: 0.25, dur: 1.6 });
A.stab(CUE.sum, H.at(33), { vel: 0.6, dur: 0.3 });
// ---- the phone runs to where the film is now --------------------------------------------------------------------------------------------------
hit((CUE.zip + CUE.now) / 2, 'whoosh-medium-hard', 1); hit(CUE.now, 'mechanical-lock-light', 1.3); hit(CUE.now, 'impact-medium-soft', 0.9); A.bell(CUE.now, 'A5', { ratio: 3.01, index: 1, dur: 1.2, vel: 0.3, bus: 'lead' });
// ---- two real seconds, and the third is silence ------------------------------------------------------------------------------------------------
[18, 19].forEach((t, i) => { hit(t, 'impact-deep-firm', 1.0 + i * 0.1); hit(t, 'foley-wood-touch', 1.5, 0, { rate: 0.85 }); A.bell(t, 'F#4', { ratio: 1.41, index: 1.6, dur: 0.9, vel: 0.3, bus: 'lead' }); });
A.riser(19.05, 19.97, { vel: 0.4 }); hit(19.98, 'reverse-whoosh-long-strong', 1.0);
hit(CUE.over, 'mechanical-switch-heavy', 1.3); // the last sound before the hole
A.gap(CUE.over + 0.02, CUE.overWord - 0.02, { buses: ['drums', 'bass', 'music', 'lead', 'fx'], fade: 0.015 });
hit(CUE.overWord, 'impact-medium-soft', 1); A.sub(CUE.overWord, b(2.6), 'B1', { vel: 0.3, attack: 0.02, release: 0.4 }); A.keys(CUE.overWord, b(2.6), H.at(44), { type: 'piano', vel: 0.5, release: 0.8 });
hit(CUE.rest, 'pop-medium-in', 1); A.keys(CUE.rest, b(1.4), H.at(48), { type: 'piano', vel: 0.55, release: 0.6 }); hit(CUE.live - 0.02, 'reverse-whoosh-medium-strong', 1); A.riser(b(48.5), CUE.live, { vel: 0.35 });
// ---- life runs on -----------------------------------------------------------------------------------------------------------------------------------
hit(CUE.live, 'cinematic-drum-big', 0.9); hit(CUE.live, 'impact-deep-firm', 1); hit(CUE.live + 0.1, 'whoosh-slow-hard', 1.1, 0.3); hit(CUE.live + 0.05, 'shimmer-long-bright', 0.8); A.crash(CUE.live, { vel: 0.4, dur: 2.4 });
['A4', 'C#5', 'E5', 'A5', 'B5', 'C#6', 'E6'].forEach((n, i) => A.bell(CUE.live + b(0.25) * i, n, { ratio: 3.01, index: 1.2, dur: 1.6, vel: 0.3, bus: 'lead', pan: (i % 2 ? 0.3 : -0.3) }));
hit(CUE.lived, 'impact-medium-firm', 1); hit(CUE.lived, 'pop-large-in', 0.9);
hit(CUE.mark - 0.1, 'whoosh-medium-medium', 0.9); hit(CUE.mark + 0.2, 'transform-morph', 0.9); hit(CUE.mark + 0.4, 'pop-medium-bubble', 0.9);
A.gap(CUE.word - 0.1, CUE.word - 0.004, { buses: ['drums', 'bass'], fade: 0.02 });
A.kick(CUE.word, { type: 'soft', vel: 1 }); hit(CUE.word, 'impact-deep-firm', 1); hit(CUE.word + 0.03, 'swipe-medium-firm', 0.8, 0.2); hit(CUE.word + 0.02, 'shimmer-medium-soft', 0.8); A.sub(CUE.word, 0.9, 'A1', { vel: 0.6, attack: 0.004, release: 0.9 });
['A4', 'E5', 'A5', 'C#6'].forEach((n, i) => A.bell(CUE.word + i * b(0.25), n, { ratio: 3.01, index: 1.2, dur: 1.7, vel: 0.36, bus: 'lead', verb: 0.45 }));

A.render(out, { lufs: -14, reverb: 'plate', delay: { beats: 0.75, feedback: 0.25 }, fadeOut: 0.35, sections: S });
