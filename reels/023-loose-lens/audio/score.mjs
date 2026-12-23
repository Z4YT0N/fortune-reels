// Score for «العدسة المعلّقة», written on the same KNOCKS and CUEs as the picture (js/timeline.mjs). No voice: the owner
// rejected the voice-over on 2026-12-23, so the music, the recorded hits and the words on screen carry the film.
// Sound brief: the rattle IS the percussion. Every time the loose lens hits a wall there is one recorded click, left or
// right as in the picture, and the frame drum (dum / tak, a 3-3-4-2-4 pattern) is written around it. A five-note tune asks
// the question of the film: C Eb F Ab G, which stops one step above the key note. In slow motion every knock plays its next
// note, one heavy blow at a time. Then everything stops for half a beat, the magnets catch the lens, and the rattle never
// comes back. What is left in the silence is the sleeve of the hand that still shakes the phone. The second half has the
// same groove without the rattle, and the tune ends the other way round, G Ab: solved. F minor, 104 BPM, then A flat major.
//   node audio/score.mjs [out/music.wav] [--report]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION, CUE, KNOCKS, S, b } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav';
const LIB = '../../assets/sfx-library/';
const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8'));
const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound (sfx-kit, CC0) with its sync point exactly on `t`. */
const hit = (t, name, vel = 1, pan = 0, o = {}) => {
  const s = ALL.find((x) => x.id === `sfx-kit/${name}`);
  if (!s) throw new Error(`no sound ${name}`);
  const t0 = t - s.sync / (o.rate || 1);
  A.sample(Math.max(0, t0), LIB + s.path, { align: 'start', from: t0 < 0 ? -t0 : 0, vel, pan, bus: 'sfx', verb: 0.06, ...o });
};

A.init({ duration: DURATION, bpm: BPM, seed: 23 });
A.bus('drums', { gain: -4 });
A.bus('bass', { gain: -15, duck: 0.5, drive: 2 });
A.bus('pick', { gain: -8, duck: 0.35 });
A.bus('music', { gain: -1, duck: 0.35, verb: 0.25 });
A.bus('lead', { gain: -3, verb: 0.24, delay: 0.14 });
A.bus('fx', { gain: -6, verb: 0.2 });
A.bus('sfx', { gain: 9, hp: 45 });
A.bus('knock', { gain: 11, hp: 160, verb: 0.04 });

const H = A.harmony([[0, 'Fm9'], [4, 'Dbmaj7'], [6.5, 'Eb7sus4'], [8, 'Fm9'], [12, 'Dbmaj7'], [14, 'Bbm9'], [16, 'Fm9'], [20.5, 'Dbmaj7'], [22.5, 'Eb7sus4'],
  [24, 'Dbmaj7'], [28, 'Abmaj9'], [31, 'Eb7sus4'], [33, 'Fm9'], [36.2, 'Dbmaj7'], [38.2, 'Bbm9'], [40.3, 'Eb7sus4'], [42.3, 'Abmaj9'], [43.8, 'Abadd9']], { oct: 4 });

// ---- the tune: five notes on the five beats of the frame drum (3-3-4-2-4). `null` leaves a note out. ---------------------------------------
const ASK = ['C5', 'Eb5', 'F5', 'Ab5', 'G5'], ANSWER = ['C5', 'Eb5', 'F5', 'G5', 'Ab5'];
const tune = (p, notes, v = 1, high = 'marimba') => notes.forEach((n, i) => { if (!n) return; const t = b(p + [0, 0.75, 1.5, 2.5, 3][i]);
  A.pluck(t, n, { type: 'ks', vel: 0.62 * v, pan: -0.12, bus: 'lead', verb: 0.25 }); A.pluck(t, A.note(n) + (high === 'kalimba' ? 12 : 0), { type: high, vel: 0.5 * v, pan: 0.15, bus: 'lead', verb: 0.3 }); A.pluck(t, A.note(n) - 12, { type: 'ks', vel: 0.34 * v, pan: 0, bus: 'lead' }); });

// ---- the rattle -----------------------------------------------------------------------------------------------------------------
const slow = (k) => k.b >= 11 && k.b <= 15.8;
KNOCKS.forEach((k, i) => {
  const pan = 0.55 * k.side;
  if (slow(k)) return;
  const on = Math.abs(k.b * 2 - Math.round(k.b * 2)) < 0.01; const v = k.v * (on ? 1 : 0.74) * (k.b > 8 && k.b < 11 ? 0.8 : 1);
  hit(k.t, k.side > 0 ? 'foley-plastic-touch' : 'click-clip-firm', 0.95 * v, pan, { bus: 'knock', rate: (k.side > 0 ? 1.12 : 0.96) + 0.03 * (i % 3) });
  hit(k.t, 'click-tap-firm', 0.6 * v, pan, { bus: 'knock', rate: k.side > 0 ? 0.9 : 0.78 });
});
// slow motion: the same knock from very near
KNOCKS.filter(slow).forEach((k, i) => {
  const p = 0.4 * k.side; const v = [1, 0.92, 0.95, 0.95, 1, 0.8][i] ?? 0.85;
  hit(k.t, 'impact-deep-firm', 0.95 * v, p * 0.3); hit(k.t, 'mechanical-latch-heavy', 0.9 * v, p, { rate: 0.62 }); hit(k.t, 'foley-plastic-touch', 1 * v, p, { rate: 0.55, verb: 0.3 });
  const n = [...ASK, 'F5'][i] ?? 'C5';
  A.bell(k.t + 0.01, n, { ratio: 3.01, index: 0.8, dur: 1.4, vel: 0.26, pan: p * 0.6, bus: 'lead', verb: 0.5 }); A.pluck(k.t + 0.01, A.note(n) - 12, { type: 'ks', vel: 0.5, pan: p * 0.6, bus: 'lead', verb: 0.4 });
});
for (let x = 11; x < 15.6; x += 1) A.toneSweep(b(x) + 0.05, b(0.88), { from: x % 2 ? 'F2' : 'C3', to: x % 2 ? 'C3' : 'F2', wave: 'tri', env: 'swell', vel: 0.17, pan: 0, verb: 0.3 }); // she swings across

// ---- the frame drum: dum . . tak . . dum . . . tak . dum tak tak . ------------------------------------------------------------------------
const drum = (p, q, v = 1, full = true) => {
  for (const h of A.steps('X.....X.....x...', { from: b(p), to: b(q) })) { A.tom(h.t, 'F2', { decay: 0.2, slap: 0.35, vel: 0.62 * v * h.vel, verb: 0.12 }); A.kick(h.t, { type: 'tight', tune: 52, click: 0.12, vel: 0.85 * v * h.vel }); }
  for (const h of A.steps('...x......x..xx.', { from: b(p), to: b(q), humanize: 0.003 })) { A.conga(h.t, h.i % 2 ? 'C5' : 'Bb4', { decay: 0.055, slap: 1, vel: 0.36 * v * h.vel, pan: h.i % 2 ? 0.25 : -0.2, verb: 0.15 }); A.rim(h.t, { vel: 0.22 * v * h.vel }); }
  if (full) for (const h of A.steps('....X.......X...', { from: b(p), to: b(q) })) A.clap(h.t, { vel: 0.4 * v });
};
const bass = (p, q, v = 1, bright = 0.6) => {
  for (const h of A.steps('X..x..X...x.x...', { from: b(p), to: b(q) })) {
    const c = H.at(h.t / b(1)); const r = c.root; const lo = r - 12 < 26 ? r : r - 12; const n = h.i % 16 === 10 ? lo + 7 : lo;
    A.sub(h.t, b(h.vel > 0.9 ? 0.6 : 0.3), n, { vel: 0.85 * v * h.vel, drive: 2, attack: 0.004, release: 0.1 });
    A.houseBass(h.t, b(0.28), n + 12, { vel: 0.6 * v * h.vel, bright, bus: 'pick' });
  }
};
const line = (p, q, oct, vel, type = 'ks') => { for (const h of A.steps('x..x..x...x.x...', { from: b(p), to: b(q) })) { const c = H.at(h.t / b(1)); A.pluck(h.t, c[[0, 2, 3, 1, 4][(h.i * 5 + h.bar) % 5] % c.length] + 12 * oct, { type, vel: vel * h.vel, pan: h.i % 2 ? 0.3 : -0.3, bus: 'lead' }); } };
const hats = (p, q, v) => { for (const h of A.steps('..x...x...x...x.', { from: b(p), to: b(q) })) A.hat(h.t, { vel: v, pan: 0.18 }); };
const soft = (p, q, v) => { hats(p, q, v * 1.5);  for (const h of A.steps('..x...x...x...x.', { from: b(p), to: b(q) })) A.shaker(h.t, { vel: v, pan: h.i % 4 ? 0.2 : -0.2 }); };

// ---- pads --------------------------------------------------------------------------------------------------------------------------------
const spans = H.spans(0, 46.5); const voiced = A.voiceLead(spans.map(([, , c]) => c), 60);
spans.forEach(([p, q], i) => { if (p === 24) return; A.pad(b(p), b(Math.min(q, p < 24 ? 23.4 : 46.5) - p) + 0.1, voiced[i], { type: p < 24 ? 'dark' : 'air', attack: p === 0 ? 0.01 : p === 42.3 ? 0.02 : 0.2, release: 0.5, vel: p < 8 ? 0.55 : p < 16 ? 0.45 : p < 24 ? 0.6 : p < 33 ? 0.6 : 0.85 }); });
A.automate('music', 'lp', [[0, 3000], [b(6.4), 3600], [b(6.6), 5600], [b(8), 3400], [b(11), 600], [b(15.8), 800], [b(16.5), 3200], [b(23.3), 6500], [b(24), 900], [b(26.8), 1600], [b(28), 4200], [b(33), 7000], [b(38.5), 5000], [b(40.3), 700], [b(42.1), 2600], [b(42.3), 15000]]);

// ---- form ------------------------------------------------------------------------------------------------------------------------------------
drum(0, 3, 1.1); bass(0, 3, 1.1); line(0, 3, 0, 0.26); hats(0, 3, 0.26); tune(0, ASK);                                     // the last note hangs over the rest
A.conga(b(3.25), 'F4', { vel: 0.5, slap: 0.8 }); A.conga(b(3.75), 'C4', { vel: 0.45, slap: 0.8, pan: 0.2 }); // the phone rests, the drum answers
drum(4, 8, 1.1); bass(4, 7.6, 1.1); line(4, 8, 0, 0.26); tune(4, ['C5', 'Eb5', 'F5', 'Bb5', 'Ab5']); soft(4, 8, 0.16);
drum(8, 10.5, 0.85); bass(8, 10.5, 0.9, 0.5); line(8, 10.5, 0, 0.24); tune(8, ['C5', 'Eb5', 'F5', null, null], 0.85);
// slow motion: the drum breathes with the knocks, a low string keeps the eighths
A.sub(b(11), b(4.7), 'F1', { vel: 0.5, attack: 0.3, release: 0.4 });
for (let i = 0; i < 10; i++) A.pluck(b(11 + i * 0.5), i % 2 ? 'C4' : i % 4 ? 'Ab3' : 'F3', { type: 'ks', vel: 0.3, pan: i % 2 ? 0.35 : -0.35, bus: 'lead', verb: 0.35 });
for (let i = 0; i < 5; i++) { A.conga(b(11.5 + i), 'C4', { vel: 0.3, slap: 0.4, pan: 0.2, verb: 0.3 }); A.kick(b(11 + i), { type: 'soft', vel: 0.7 }); }
drum(16.5, 23.25); bass(16.5, 23.25, 1, 0.8); line(16.5, 23.25, 1, 0.26); soft(16.5, 23.25, 0.2); tune(16.5, ASK, 1.05); tune(20.5, ['Eb5', 'F5', 'Ab5', null, null], 1.1);
for (let i = 0; i < 8; i++) A.conga(b(21.75 + i * 0.1875), i % 2 ? 'C5' : 'F4', { vel: 0.14 + 0.035 * i, slap: 0.9, pan: i % 2 ? 0.3 : -0.3 });
// after the lock: nothing for two beats but the sleeve of the hand, then the same groove, and no rattle in it
for (let x = 24.5; x < 40; x += 0.5) hit(b(x), 'foley-fabric-slide', (x < 26 ? 0.5 : 0.3) * Math.min(1, (x - 24) / 1.2) * Math.min(1, (41 - x) / 3), x % 1 ? 0.45 : -0.45, { rate: x % 1 ? 1.25 : 1.1 });
drum(26, 33, 0.85, false); bass(26, 33, 0.85, 0.5); line(28, 33, 0, 0.24, 'marimba'); soft(28, 33, 0.18); tune(26, ANSWER, 1, 'kalimba'); tune(30, ['C5', 'Eb5', 'Ab5', 'Bb5', 'C6'], 0.95, 'kalimba');
// one groove from the focus to the end of the climb
drum(34.2, 40.2, 0.92); bass(34.2, 40.2, 0.9, 0.8); line(34.2, 40.2, 1, 0.26); soft(34.2, 40.2, 0.2); tune(34.2, ANSWER, 1.1, 'kalimba'); tune(38.2, ['F5', 'Ab5', 'Bb5', null, null], 1, 'kalimba');

// ---- words: a knock throws them in, a knock takes them away ---------------------------------------------------------------------------------------
hit(0.012, 'impact-medium-firm', 0.8); hit(b(0.25), 'swish-soft', 0.5, 0.2);
hit(CUE.out1 + 0.1, 'swish-medium', 0.8, -0.2); hit(CUE.dive + 0.35, 'whoosh-slow-medium', 1, 0.1);
hit(CUE.ok + 0.16, 'pop-large-in', 1); hit(CUE.ok + 0.16, 'impact-medium-soft', 0.9); hit(CUE.ok + 0.17, 'tone-ding-mid', 0.42, 0.1, { rate: 0.94 }); hit(CUE.okOut + 0.1, 'swish-soft', 0.8, 0.2);
hit(CUE.lens + 0.14, 'pop-medium-in', 0.9, 0.2); hit(CUE.lens + b(0.25) + 0.14, 'pop-medium-in', 0.8, -0.2);
hit(CUE.hang + 0.12, 'transform-stretch', 1, 0); hit(CUE.hang + 0.06, 'digital-power-up', 0.7, 0, { rate: 0.8 });
A.toneSweep(CUE.hang + 0.05, 1.05, { from: 'F3', to: 'C5', wave: 'sine', env: 'swell', vel: 0.16, verb: 0.4 });   // light climbs the wires
hit(CUE.note + 0.15, 'swipe-slow-soft', 0.6, 0.1); hit(CUE.lensOut + 0.12, 'swish-soft', 0.8);
hit(CUE.why + 0.14, 'pop-large-out', 1, 0.15); hit(CUE.why2 + 0.14, 'pop-large-in', 1, -0.1); hit(CUE.whyOut + 0.1, 'swish-soft', 0.8, -0.2);
hit(CUE.open + 0.14, 'pop-medium-in', 0.9, 0.2); hit(CUE.open + b(0.25) + 0.14, 'mechanical-shutter-light', 0.9, -0.1); hit(CUE.open2 + 0.14, 'pop-medium-in', 0.9); hit(CUE.openOut + 0.08, 'swish-medium', 0.7);

// ---- the plane --------------------------------------------------------------------------------------------------------------------------------------
hit(0.12, 'swipe-slow-firm', 0.8, -0.2);
hit(CUE.slice2 + 0.15, 'foley-glass-slide', 1, 0.2, { rate: 0.8 }); hit((CUE.slice2 + CUE.slice2z) / 2, 'whoosh-medium-medium', 0.9, 0);
hit(CUE.slice3 + 0.08, 'foley-glass-slide', 1, -0.2, { rate: 1.05 }); hit((CUE.slice3 + CUE.slice3z) / 2, 'whoosh-medium-hard', 0.9, 0); hit(CUE.slice3z, 'click-snap-firm', 0.6);

// ---- the lock: a hole, one catch, and it is quiet ------------------------------------------------------------------------------------------------------
A.gap(CUE.hole, CUE.lock - 0.004, { buses: ['drums', 'bass', 'pick', 'music', 'lead', 'fx'], fade: 0.025 });
hit(CUE.lock, 'mechanical-lock-heavy', 1.25); hit(CUE.lock, 'impact-deep-hard', 1.15); hit(CUE.lock, 'boom-hit-strong', 0.95); hit(CUE.lock + 0.02, 'digital-power-up', 0.6, 0, { rate: 1.3 });
A.kick(CUE.lock, { type: 'deep', vel: 1 }); A.bell(CUE.lock, 'F5', { ratio: 3.01, index: 1.2, dur: 2.4, vel: 0.26, bus: 'lead', verb: 0.6 });
A.pad(CUE.lock + 0.05, b(3.9), H.at(24), { type: 'air', attack: 0.35, release: 0.5, vel: 0.32 }); A.sub(CUE.lock + 0.25, b(1.6), 'Db2', { vel: 0.35, attack: 0.25, release: 0.5 });
hit(CUE.quiet + 0.16, 'pop-large-in', 0.7); A.bell(CUE.quiet + 0.16, 'C6', { ratio: 2, index: 0.5, dur: 1.4, vel: 0.14, bus: 'lead', verb: 0.6 }); hit(CUE.quietOut + 0.1, 'swish-soft', 0.7, 0.2);
hit(CUE.magnet + 0.13, 'mechanical-latch-heavy', 0.9, 0.2); hit(CUE.magnet + 0.03, 'digital-power-up', 0.7, 0, { rate: 1.2 }); hit(CUE.magnet + b(0.5) + 0.14, 'pop-large-in', 0.9, -0.1); A.toneSweep(CUE.magnet, 0.5, { from: 'F2', to: 'F3', wave: 'tri', env: 'swell', vel: 0.24, verb: 0.2 }); hit(CUE.magnetOut + 0.1, 'swish-soft', 0.7, -0.2);
hit(CUE.all + 0.14, 'pop-medium-in', 0.9, 0.2); hit(CUE.all + b(0.25) + 0.14, 'pop-medium-in', 0.7); hit(CUE.all + b(0.5) + 0.14, 'pop-medium-in', 0.7, -0.2);
hit(CUE.but + 0.14, 'pop-large-in', 1); A.bell(CUE.but + b(0.25) + 0.14, 'Eb6', { ratio: 3.01, index: 0.9, dur: 1.5, vel: 0.24, bus: 'lead', verb: 0.5 }); hit(CUE.allOut + 0.1, 'swish-soft', 0.8, -0.1);
hit(CUE.but + 0.2, 'swipe-fast-firm', 0.8, 0.4); hit(CUE.but + 0.22, 'swipe-fast-firm', 0.8, -0.4, { rate: 0.94 }); // the level line shoots out to both sides

// ---- light --------------------------------------------------------------------------------------------------------------------------------------------------
A.riser(CUE.rays - b(0.5), CUE.focus, { type: 'noise', vel: 0.4, f0: 900, f1: 9000 }); A.toneSweep(CUE.rays, CUE.focus - CUE.rays, { from: 'C6', to: 'F4', wave: 'sine', env: 'swell', vel: 0.22, verb: 0.35 });
[0, 1, 2, 3, 4, 5, 6].forEach((i) => A.pluck(CUE.rays + 0.04 + i * 0.065, ['C6', 'Bb5', 'Ab5', 'G5', 'Eb5', 'C5', 'Ab4'][i], { type: 'fm', vel: 0.22, pan: -0.45 + i * 0.15, bus: 'lead', verb: 0.4 }));
hit(CUE.focus, 'impact-heavy-firm', 0.9); hit(CUE.focus, 'appear-burst', 0.9); hit(CUE.focus, 'shimmer-medium-bright', 0.8); A.bell(CUE.focus, 'C6', { ratio: 3.01, index: 1.4, dur: 1.8, vel: 0.32, bus: 'lead', verb: 0.5 }); A.crash(CUE.focus, { vel: 0.22, dur: 1.6 });
[0, 1, 2].forEach((i) => hit(CUE.hand + b(i * 0.25) + 0.13, 'pop-medium-out', 0.9 - i * 0.1, 0.2 - i * 0.2)); hit(CUE.photo + 0.13, 'pop-large-in', 1, 0.1); hit(CUE.photo + b(0.25) + 0.13, 'pop-large-in', 1, -0.1); hit(CUE.handOut + 0.12, 'swish-medium', 0.8);

// ---- the camera climbs, the cut closes, the picture finds its focus ----------------------------------------------------------------------------------------
hit(CUE.rise + 0.75, 'whoosh-slow-hard', 1); A.riser(CUE.rise, CUE.sharp - 0.08, { vel: 0.5, f0: 300, f1: 7000 });
hit(b(41), 'mechanical-latch-light', 0.9); hit(b(41), 'foley-glass-slide', 0.8, 0, { rate: 1.2 });
[0, 0.5, 1, 1.5].forEach((d, i) => hit(CUE.blur + b(0.1 + d), 'mechanical-ratchet-light', 0.65 + i * 0.05, i % 2 ? 0.2 : -0.2, { rate: 1 + i * 0.09, dur: 0.18 }));    // the focus ring
A.gap(CUE.sharp - 0.16, CUE.sharp - 0.004, { buses: ['drums', 'bass', 'pick', 'music', 'fx'], fade: 0.03 });
hit(CUE.sharp, 'mechanical-shutter-heavy', 1.3); hit(CUE.sharp, 'impact-deep-firm', 1); hit(CUE.sharp, 'boom-hit-medium', 0.8); A.kick(CUE.sharp, { type: 'deep', vel: 0.95 }); A.crash(CUE.sharp, { vel: 0.26, dur: 2 });
[0, 1].forEach((i) => A.bell(CUE.sharp + i * b(0.25), 'Eb7', { ratio: 1, index: 0.15, dur: 0.16, vel: 0.17, bus: 'lead', verb: 0.2 }));       // the two beeps of a camera that has focus
drum(42.3, 43.8, 1); bass(42.55, 43.75, 1, 0.9); line(42.3, 43.8, 1, 0.4);
A.sub(CUE.sharp, b(0.7), 'Ab1', { vel: 0.7, attack: 0.004, release: 0.1 });
hit(CUE.word + 0.22, 'whoosh-medium-soft', 1, 0.2); ANSWER.forEach((n, i) => { const t = CUE.word + i * b(0.25); A.pluck(t, n, { type: 'ks', vel: 0.6, pan: -0.2 + i * 0.1, bus: 'lead', verb: 0.4 }); A.pluck(t, A.note(n) + 12, { type: 'kalimba', vel: 0.4, pan: 0.2 - i * 0.1, bus: 'lead', verb: 0.4 }); }); // the last note lands on the last hit
A.tom(CUE.final, 'Ab2', { decay: 0.35, vel: 0.8 }); A.kick(CUE.final, { type: 'soft', vel: 0.9 }); hit(CUE.final, 'impact-medium-soft', 1); hit(CUE.final, 'boom-hit-soft', 0.9); hit(CUE.final, 'click-latch-firm', 0.8);
A.sub(CUE.final, 0.9, 'Ab1', { vel: 0.75, attack: 0.004, release: 0.8 }); ['Ab5', 'C6', 'Eb6'].forEach((n, i) => A.bell(CUE.final + i * 0.012, n, { ratio: 3.01, index: 1.1, dur: 2.2, vel: 0.24, bus: 'lead', verb: 0.5, pan: (i - 1) * 0.3 }));

A.render(out, { lufs: -14, truePeak: -1.4, reverb: 'plate', delay: { beats: 0.75, feedback: 0.25 }, fadeOut: 0.5, sections: S });
