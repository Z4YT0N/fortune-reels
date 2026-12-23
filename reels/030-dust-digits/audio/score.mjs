// Score for «أرقام الغبار», written on the same CUEs as the picture (js/timeline.mjs). 84 BPM, F minor, opening to A flat major.
// Sound brief: everything is dust. The backbeat is not a snare but two hands of sand rubbed together; the ball lands with a
// soft thud and a spray of grains; the tune is a plucked string. Nine taps play the nine-note tune, one note for a digit.
// Then all sound leaves with the ball, the roller takes the dust off, and the same chord comes back bright and dry, because
// now we are on glass. The keypad answers with the real two-tone dial signals for 1 0 0 0.
// No voice: the groove runs from the first second, and the nine-note tune is stated early, played whole on the nine taps and
// answered on the phone.
//   node audio/score.mjs [out/music.wav]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { ctx, SR, writer, at, noise, rand, svf, panLR, lerp } from './synth/core.mjs';
import { BPM, DURATION, CUE, S, b } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const LIB = '../../assets/sfx-library/'; const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8')); const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound (sfx-kit, CC0) with its sync point exactly on `t`. */
const hit = (t, name, vel = 1, pan = 0, o = {}) => { const s = ALL.find((x) => x.id === `sfx-kit/${name}`); if (!s) throw new Error(`no sound ${name}`); const t0 = t - s.sync / (o.rate || 1); A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.05, ...o }); };

A.init({ duration: DURATION, bpm: BPM, seed: 30 });
A.bus('drums', { gain: -5 }); A.bus('bass', { gain: -11, duck: 0.5 }); A.bus('music', { gain: -9.5, duck: 0.25, verb: 0.3 }); A.bus('lead', { gain: -5, verb: 0.26, delay: 0.14 });
A.bus('sand', { gain: -7, hp: 500, verb: 0.06 }); A.bus('fx', { gain: -10, verb: 0.2 }); A.bus('sfx', { gain: 3.5, hp: 45 });

/** Sand: thousands of tiny clicks a second through a moving band. dens: grains a second, f: band centre, env: 'swell' | 'in' | 'out' | 'flat'. */
function grit(t, dur, { vel = 0.6, pan = [0, 0], f = [3200, 5200], dens = [900, 900], q = 0.7, env = 'swell', wet = 0.5, bus = 'sand' } = {}) {
  const w = writer(bus, {}); const i0 = at(t); const n = Math.floor(dur * SR); const fl = svf(); const fr = svf(); let al = 0; let ar = 0; const dec = Math.exp(-1 / (0.0011 * SR));
  for (let k = 0; k < n; k++) {
    const p = k / n; const d = lerp(dens[0], dens[1], p) / SR; if (rand() < d) al += 0.4 + rand(); if (rand() < d) ar += 0.4 + rand(); al *= dec; ar *= dec;
    const e = env === 'swell' ? Math.sin(Math.PI * p) ** 0.8 : env === 'in' ? p ** 1.8 * Math.min(1, (1 - p) / 0.03) : env === 'out' ? (1 - p) ** 2.2 * Math.min(1, p / 0.01) : Math.min(1, p / 0.06, (1 - p) / 0.1);
    const fc = f[0] * (f[1] / f[0]) ** p; const [pl, pr] = panLR(lerp(pan[0], pan[1], p)); w(i0 + k, fl(noise() * (al + wet * 0.25), fc, q).bp * e * vel * pl, fr(noise() * (ar + wet * 0.25), fc * 1.04, q).bp * e * vel * pr);
  }
}
const string = (t, n, vel = 0.7, pan = 0, o = {}) => { A.pluck(t, n, { type: 'ks', dur: o.dur ?? 1.6, bright: o.bright ?? 0.42, vel, pan, bus: 'lead' }); if (o.oct !== 0) A.pluck(t + 0.012, A.note(n) - 12, { type: 'ks', dur: 1.2, bright: 0.25, vel: vel * 0.4, pan: -pan, bus: 'lead' }); };
/** The ball lands in dust: a thud, a spray, and how hard. */
const land = (t, v = 0.7, pan = 0, rate = 1) => { hit(t, 'impact-medium-soft', 0.75 * v, pan, { rate }); hit(t, 'foley-fabric-touch', 0.9 * v, pan, { rate: 0.8 * rate }); grit(t - 0.004, 0.16 + 0.2 * v, { vel: 0.72 * v, pan: [pan, pan], f: [4200, 2400], dens: [2600, 260], env: 'out' }); };
const jump = (t, v = 0.5, pan = 0) => { hit(t + 0.05, 'swish-soft', 0.5 * v, pan); A.toneSweep(t, 0.16, { from: 'F4', to: 'C5', wave: 'sine', env: 'out', vel: 0.10 * v, pan, verb: 0.2 }); };
/** Words appear in dust: grains run away from the letters. */
const words = (t, v = 0.6) => grit(t + 0.02, 0.3, { vel: v, pan: [0.5, -0.5], f: [2600, 6000], dens: [1800, 700], env: 'swell' });

const H = A.harmony([[0, 'Fm9'], [4.5, 'Dbmaj7'], [8, 'Abmaj7'], [9.5, 'Bbm9'], [12, 'Fm9'], [13.5, 'C7sus4'], [16.5, 'Fm9'], [18.5, 'Dbmaj7'], [20.5, 'Abmaj9'], [22.5, 'Bbm9'], [25, 'C7sus4'], [28, 'Abmaj9'], [30, 'Fm9'], [31.75, 'Dbmaj7'], [33.75, 'Eb7sus4'], [36.35, 'Abmaj9']], { oct: 4 });

// ---- beds -----------------------------------------------------------------------------------------------------------------------------------------------
const spans = H.spans(0, 39); const voiced = A.voiceLead(spans.map(([, , c]) => c), 58);
spans.forEach(([p, q], i) => A.pad(b(p), b(q - p) + 0.14, voiced[i], { type: p < 28 ? 'dark' : 'air', attack: p === 28 || p === 36.35 ? 0.02 : p === 0 ? 0.05 : 0.3, release: 0.5, vel: p < 4.5 ? 0.55 : p < 22.5 ? 0.6 : p < 28 ? 0.8 : 0.75 }));

// ---- the groove: a heart, a string bass, and sand on two and four -------------------------------------------------------------------------------------------
const kicks = (p, q, v) => { for (const h of A.steps('X.....x..x......', { from: b(p), to: b(q), swing: 0.1 })) A.kick(h.t, { type: 'soft', vel: v * h.vel }); };
const rub = (p, q, v) => { // sandpaper blocks: a long push on two and four, short answers around them
  for (const h of A.steps('....X.......X...', { from: b(p), to: b(q) })) { grit(h.t - 0.012, 0.23, { vel: 0.68 * v, pan: [-0.25, 0.25], f: [2200, 3600], dens: [5200, 1200], env: 'out' }); A.rim(h.t, { vel: 0.1 * v }); }
  for (const h of A.steps('..x..ox...x..o.x', { from: b(p), to: b(q), swing: 0.16, humanize: 0.004 })) grit(h.t - 0.02, 0.085, { vel: 0.42 * v * h.vel, pan: h.i % 4 < 2 ? [0.45, 0.45] : [-0.45, -0.45], f: [5200, 6800], dens: [3600, 2000], env: 'swell' });
};
const bass = (p, q, v) => { for (const h of A.steps('X.....x..x....o.', { from: b(p), to: b(q), swing: 0.1 })) { const r = H.at(h.t / b(1)).root; const n = r - 12 < 28 ? r : r - 12; A.pluck(h.t, n + 12, { type: 'ks', dur: 0.9, bright: 0.16, vel: 0.7 * v * h.vel, bus: 'bass' }); A.sub(h.t, b(h.vel > 0.9 ? 1 : 0.42), n, { vel: 0.62 * v * h.vel, attack: 0.005, release: 0.12 }); } };
const strum = (p, q, v, hi = 0) => { for (const h of A.steps('..x..x....x..x.x', { from: b(p), to: b(q), swing: 0.16 })) { const c = H.at(h.t / b(1)); A.pluck(h.t, c[[2, 0, 3, 1, 2][(h.i * 3 + h.bar) % 5] % c.length] + hi, { type: 'ks', dur: 0.8, bright: 0.3, vel: v * h.vel, pan: h.i % 2 ? 0.4 : -0.4, bus: 'lead' }); } };
kicks(0, 4, 0.5); bass(0, 4, 0.5); rub(0, 4, 0.5); strum(2.5, 4, 0.16); // it runs from the first frame, held under the turn
kicks(4.5, 14.9, 1.1); rub(4.5, 14.9, 1); bass(4.5, 14.9, 1.2); strum(4.5, 14.9, 0.4); for (const h of A.steps('..x...x...x...x.', { from: b(4.5), to: b(14.9) })) A.hat(h.t, { vel: 0.09 * h.vel, tone: 0.9, pan: -0.2 });
kicks(16.5, 22.4, 1.35); rub(16.5, 22.4, 1.3); bass(16.5, 22.4, 1.6); strum(16.5, 22.4, 0.42); for (const h of A.steps('..x...x...x...x.', { from: b(16.5), to: b(22.4) })) A.hat(h.t, { vel: 0.13 * h.vel, tone: 0.9, pan: -0.2 });
kicks(22.5, 27, 0.8); rub(22.5, 27, 0.75); strum(22.5, 27, 0.34); A.sub(b(22.5), b(2.4), 'Bb1', { vel: 0.5, attack: 0.05, release: 0.3 }); A.sub(b(25), b(2.2), 'C2', { vel: 0.45, attack: 0.05, release: 0.15 });
kicks(28, 33.7, 0.85); rub(28, 33.7, 0.7); bass(28, 33.7, 0.75); strum(28, 33.6, 0.26, 12); for (const h of A.steps('..x...x...x...x.', { from: b(28), to: b(33.7) })) A.hat(h.t, { vel: 0.2 * h.vel, tone: 1.05, pan: 0.2 });

// ---- ٢ ٣: the ball finishes the drawing -----------------------------------------------------------------------------------------------------------------------
grit(0, CUE.stem, { vel: 0.6, pan: [-0.1, 0.05], f: [3000, 1900], dens: [3400, 2200], env: 'flat' }); hit(0.03, 'impact-light-soft', 0.8); hit(0.05, 'writing-chalk-draw', 0.35, 0, { rate: 0.8 });
string(0, 'F4', 0.6); string(b(0.75), 'Ab4', 0.45, 0.2); string(CUE.stem, 'C5', 0.7, 0.1); hit(CUE.stem, 'click-tap-soft', 0.7);
jump(CUE.stem + b(0.2), 1, -0.2); land(CUE.nudge, 0.75, -0.55, 0.9); hit(CUE.nudge + 0.07, 'foley-wood-slide', 0.9, -0.2, { rate: 0.7 }); string(CUE.nudge, 'G4', 0.5, -0.3);
jump(CUE.turn - b(0.86), 1, -0.4); hit(CUE.turn - 0.02, 'reverse-whoosh-short-strong', 0.8, -0.2);
// ---- a quarter turn -----------------------------------------------------------------------------------------------------------------------------------------------
land(CUE.turn, 1.15, 0, 0.75); hit(CUE.turn, 'impact-deep-firm', 0.95); hit(CUE.turn + 0.2, 'whoosh-slow-medium', 1, 0.1); hit(CUE.turn + 0.36, 'foley-wood-touch', 0.9, 0.1, { rate: 0.7 }); string(CUE.turn, 'F5', 0.6, 0.1); string(CUE.turn + 0.03, 'Db5', 0.5, -0.1);
land(CUE.same, 0.55); words(CUE.same); string(CUE.same, 'Ab5', 0.6, 0.2);
jump(CUE.back - b(0.5), 0.7); land(CUE.back, 0.7, -0.1, 0.9); hit(CUE.back + 0.11, 'whoosh-medium-medium', 0.85, -0.3); string(CUE.back, 'F5', 0.5, -0.3);
jump(CUE.forth - b(0.5), 0.7); land(CUE.forth, 0.75, 0.1, 0.9); hit(CUE.forth + 0.12, 'whoosh-medium-medium', 0.85, 0.3); words(CUE.forth); string(CUE.forth, 'C5', 0.5, 0.3); string(CUE.forth + b(0.5), 'Eb5', 0.55, 0.2);
jump(CUE.yours - b(0.48), 0.5); land(CUE.yours, 0.6); words(CUE.yours); string(CUE.yours, 'F5', 0.6);
CUE.point.forEach((t, i) => { jump(t - b(0.5), 0.5, i ? 0.2 : -0.1); land(t, 0.5, i ? 0.35 : -0.35, 1.1); string(t, i ? 'Ab5' : 'F5', 0.42, i ? 0.35 : -0.35, { oct: 0 }); });
jump(CUE.not - b(0.6), 0.6); land(CUE.not, 0.8, 0, 0.85); words(CUE.not, 0.7); string(CUE.not, 'C5', 0.6); string(CUE.not + 0.02, 'G5', 0.4, 0.2);
// what the digits on the phone are: the tune asks (the taps are its accents), and does not finish
[[12, 'G5', 0.5], [12.5, 'F5', 0.45], [12.75, 'Eb5', 0.4], [13, 'C5', 0.5], [14, 'Bb4', 0.45], [14.25, 'C5', 0.45], [14.5, 'G4', 0.5]].forEach(([p, n, v], i) => string(b(p), n, v, i % 2 ? 0.25 : -0.25));
// ---- the roller levels the dust -------------------------------------------------------------------------------------------------------------------------------------
jump(CUE.smooth - b(0.6), 0.6); land(CUE.smooth, 0.9, 0, 0.7); hit(CUE.smooth + 0.05, 'transform-stretch', 0.6);
grit(CUE.smooth + 0.05, CUE.smoothEnd - CUE.smooth + 0.06, { vel: 1.05, pan: [-0.5, 0.5], f: [1500, 5200], dens: [6500, 5200], env: 'swell', wet: 0.8 }); hit(CUE.smoothEnd - 0.1, 'whoosh-medium-soft', 0.8, 0.2); hit(CUE.nine[0] - 0.03, 'reverse-whoosh-short-soft', 0.7, -0.3);
// ---- nine taps, nine notes: the tune ------------------------------------------------------------------------------------------------------------------------------------
['F4', 'Ab4', 'C5', 'Db5', 'C5', 'Ab4', 'Eb5', 'C5', 'F5'].forEach((n, i) => { const t = CUE.nine[i]; const pan = [-0.4, 0, 0.4][i % 3]; jump(t - b(i % 3 ? 0.44 : 0.56), 0.4, pan); land(t, i % 3 ? 0.62 : 0.85, pan, 1 + (i % 3) * 0.08); string(t, n, 1.2, pan * 0.7, { bright: 0.5, dur: 1.9 }); if (!(i % 3)) words(t, 0.55); if (i % 3 === 2) string(t + b(0.5), H.at(t / b(1))[1] + 12, 0.35, -pan, { oct: 0 }); });
// ---- the name ---------------------------------------------------------------------------------------------------------------------------------------------------------------
jump(CUE.named - b(0.62), 0.6); land(CUE.named, 0.7, 0, 0.8); words(CUE.named, 0.6); string(CUE.named, 'Db5', 0.6, 0.1);
jump(CUE.dust - b(0.46), 0.45); land(CUE.dust, 0.75, 0, 0.8); words(CUE.dust, 0.85); hit(CUE.dust + 0.06, 'shimmer-medium-soft', 0.55, 0.1); ['F5', 'Ab5', 'C6'].forEach((n, i) => string(CUE.dust + i * b(0.25), n, 0.5 - i * 0.08, [-0.2, 0.2, 0][i], { oct: 0 }));
[[24.5, 'Eb5'], [24.75, 'F5'], [25, 'C5'], [25.5, 'Bb4']].forEach(([p, n], i) => string(b(p), n, 0.42, i % 2 ? 0.2 : -0.2)); jump(CUE.wipeYour - b(0.5), 0.5); land(CUE.wipeYour, 0.6, 0, 0.9); words(CUE.wipeYour, 0.6); string(CUE.wipeYour, 'G4', 0.5); jump(CUE.phone - b(0.44), 0.45); land(CUE.phone, 0.65, 0, 0.95); words(CUE.phone, 0.6); string(CUE.phone, 'Bb4', 0.55);
// ---- the ball leaves and takes every sound with it ---------------------------------------------------------------------------------------------------------------------------
hit(CUE.leave + 0.06, 'whoosh-fast-soft', 0.9, 0); A.toneSweep(CUE.leave, 0.2, { from: 'C5', to: 'C6', wave: 'sine', env: 'out', vel: 0.12, verb: 0.1 });
A.gap(CUE.leave + 0.14, CUE.wipe - 0.006, { buses: ['drums', 'bass', 'music', 'lead', 'fx', 'sand'], fade: 0.05 });
// ---- the wipe ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
const WD = CUE.wipeEnd - CUE.wipe; hit(CUE.wipe, 'impact-deep-hard', 0.8); hit(CUE.wipe, 'boom-hit-medium', 0.42); land(CUE.wipe, 1.1, 0, 0.7); A.sub(CUE.wipe, b(1.6), 'Ab1', { vel: 0.7, attack: 0.004, release: 0.4 });
grit(CUE.wipe, WD + 0.1, { vel: 0.42, pan: [-0.15, 0.15], f: [4600, 1500], dens: [9000, 6500], env: 'flat', wet: 0.9 }); hit(CUE.wipe + 0.35, 'foley-glass-slide', 0.5, 0.2, { rate: 0.6 }); hit(CUE.wipe + 0.9, 'foley-glass-slide', 0.45, -0.2, { rate: 0.55 });
['Ab4', 'C5', 'Eb5', 'G5'].forEach((n, i) => string(CUE.wipe + 0.012 * i, n, 0.75, [-0.3, 0.3, -0.15, 0.15][i], { bright: 0.65, dur: 2.2 }));
[180, -60, -300, -540].forEach((y, i) => { const t = CUE.wipe + WD * [0.42, 0.51, 0.6, 0.7][i]; hit(t, 'foley-glass-touch', 0.5, [-0.3, 0, 0.3, 0][i], { rate: 1 + i * 0.12 }); A.bell(t, ['Eb5', 'G5', 'Ab5', 'C6'][i], { ratio: 3.01, index: 0.9, dur: 0.9, vel: 0.2, bus: 'lead', verb: 0.4 }); });
hit(CUE.under + 0.03, 'appear-flip-quick', 0.6); hit(CUE.wipeEnd, 'impact-medium-soft', 0.9, 0, { rate: 0.8 }); grit(CUE.wipeEnd, 0.5, { vel: 0.6, f: [2600, 1500], dens: [4200, 120], env: 'out' });
hit(CUE.wipeEnd + b(0.26), 'pop-medium-out', 0.7); hit(CUE.call, 'click-button-firm', 1.1); hit(CUE.call, 'foley-glass-touch', 0.8, 0, { rate: 0.8 }); hit(CUE.call, 'impact-light-firm', 0.8); string(CUE.call, 'C5', 0.8, 0, { bright: 0.7 }); string(CUE.call + 0.012, 'Eb5', 0.6, 0.2, { bright: 0.7 });
// the camera pulls back and the whole phone is there: the tune again, bright, now that its digits have been found
hit(CUE.wipeEnd - 0.1, 'whoosh-medium-soft', 0.7, -0.1); [[30, 'F5'], [30.25, 'Ab5'], [30.5, 'C6'], [31, 'Ab5'], [31.25, 'G5'], [31.5, 'F5']].forEach(([p, n], i) => string(b(p), n, 0.5, i % 2 ? 0.25 : -0.25, { bright: 0.62, oct: 0 }));
// 1 0 0 0, with the real dial tones: 697 + 1209 Hz and 941 + 1336 Hz
const dial = (t, lo, hi) => { const w = writer('fx', { verb: 0.12 }); const i0 = at(t); const n = Math.floor(0.12 * SR); for (let k = 0; k < n; k++) { const s = k / SR; const e = Math.min(1, s / 0.004, (0.12 - s) / 0.02); const v = (Math.sin(2 * Math.PI * lo * s) + Math.sin(2 * Math.PI * hi * s)) * 0.26 * e; w(i0 + k, v, v); } };
CUE.dial.forEach((t, i) => { dial(t, i ? 941 : 697, i ? 1336 : 1209); hit(t, 'click-tap-firm', 0.9, i ? 0 : -0.25, { rate: 1 + i * 0.03 }); });
hit(CUE.dial[3] + 0.03, 'notification-success-soft', 0.5, 0.1); string(CUE.dial[3] + b(0.5), 'Ab5', 0.6, 0.2, { bright: 0.6 }); string(CUE.dial[3] + b(0.75), 'C6', 0.5, -0.2, { bright: 0.6 }); string(CUE.dial[3] + b(1), 'Eb6', 0.45, 0.1, { bright: 0.6, oct: 0 });
// ---- into the dust: the mark, the name, the end ----------------------------------------------------------------------------------------------------------------------------------
hit(CUE.jump, 'pop-large-out', 0.9); hit(CUE.jump + 0.22, 'whoosh-slow-medium', 1); A.toneSweep(CUE.jump, CUE.land - CUE.jump, { from: 'Eb5', to: 'Eb4', wave: 'sine', env: 'swell', vel: 0.14, verb: 0.3 });
A.gap(CUE.jump + 0.1, CUE.land - 0.01, { buses: ['drums', 'bass'], fade: 0.06 }); land(CUE.land, 0.85, -0.2, 0.9); hit(CUE.land, 'impact-deep-soft', 0.7);
grit(CUE.mark, CUE.markEnd - CUE.mark, { vel: 0.8, pan: [-0.3, -0.1], f: [2400, 4200], dens: [2600, 3400], env: 'flat' });
['Eb4', 'Ab4', 'Bb4', 'C5', 'Eb5', 'G5'].forEach((n, i) => string(CUE.mark + ((CUE.markEnd - CUE.mark) * (i + 0.2)) / 6, n, 0.45 + i * 0.05, [-0.4, -0.2, 0, -0.1, -0.3, -0.2][i], { oct: 0 })); hit(CUE.word - 0.02, 'reverse-whoosh-short-soft', 0.8);
hit(CUE.word, 'impact-deep-firm', 0.95); hit(CUE.word, 'boom-hit-soft', 0.8); words(CUE.word, 1); land(CUE.word, 0.7, 0, 0.8); A.kick(CUE.word, { type: 'soft', vel: 0.9 }); A.sub(CUE.word, 0.8, 'Ab1', { vel: 0.75, attack: 0.004, release: 0.35 });
['Ab4', 'C5', 'Eb5', 'Ab5'].forEach((n, i) => string(CUE.word + 0.014 * i, n, 0.8, [-0.3, 0.3, -0.15, 0.15][i], { bright: 0.6, dur: 2.4 })); A.bell(CUE.word, 'Ab5', { ratio: 3.01, index: 1.1, dur: 1.1, vel: 0.26, bus: 'lead', verb: 0.45 });

A.automate('music', 'lp', [[0, 1700], [b(4.4), 1100], [b(4.5), 3000], [b(15), 2200], [b(16.5), 3000], [b(22.5), 2000], [b(27.3), 900], [b(28), 9000], [b(33.7), 9000], [b(34.6), 1600], [b(36.3), 3500], [b(36.4), 11000]]);
A.render(out, { lufs: -14, truePeak: -2, reverb: 'room', delay: { beats: 0.75, feedback: 0.25 }, sections: S });
