// Score for «هذي مو مدينة», written on the same CUEs as the picture (js/timeline.mjs).
// Sound brief: size is pitch. The city of transistors is a music box, very high. Every time 64 buildings clap together the
// same eight-note figure falls one octave and real hands clap (a Gulf 3-3-2). At the edge of the city there is nothing left
// but air. The press is the lowest sound of the film. The chip hums, the phone brings the groove back in Eb, the roof is
// cups, cloth and metal, and the real city climbs the same figure octave by octave until it is a music box again.
// C minor, 120 BPM. No voice: the last word of the film is the first word of the next round, and a spoken line would close it.
// The file is a loop: it is rendered three seconds too long and the tail is added back onto the start.
//   node audio/score.mjs [out/music.wav] [--report]
import fs from 'node:fs';
import * as A from './synth/index.mjs';
import { BPM, DURATION as D, CUE, S, b } from '../js/timeline.mjs';

const out = process.argv.slice(2).find((a) => a.endsWith('.wav')) || 'out/music.wav'; const TAIL = 3; const N = 44;
const LIB = '../../assets/sfx-library/'; const INDEX = JSON.parse(fs.readFileSync(`${LIB}index.json`, 'utf8')); const ALL = Array.isArray(INDEX) ? INDEX : INDEX.sounds;
/** A recorded sound with its sync point exactly on t. What starts before the first frame starts at the end of the round before. */
const hit = (t, name, vel = 1, pan = 0, o = {}) => { const s = ALL.find((x) => x.id === `sfx-kit/${name}`); if (!s) throw new Error(`no sound ${name}`); let t0 = t - s.sync / (o.rate || 1); if (t0 < 0) t0 += D; A.sample(t0, LIB + s.path, { align: 'start', vel, pan, bus: 'sfx', verb: 0.08, ...o }); };

A.init({ duration: D + TAIL, bpm: BPM, seed: 24 });
A.bus('drums', { gain: -6 }); A.bus('hands', { gain: 1, verb: 0.16 }); A.bus('bass', { gain: -15, duck: 0.55, drive: 2 }); A.bus('music', { gain: -4, duck: 0.3, verb: 0.3 });
A.bus('box', { gain: -2, verb: 0.3, delay: 0.2 }); A.bus('fx', { gain: -9, verb: 0.2 }); A.bus('sfx', { gain: 7.5, hp: 38 });

const H = A.harmony([[0, 'Cm9'], [4, 'Abmaj7'], [8, 'Cm9'], [10, 'Abmaj7'], [12, 'Fm9'], [13.5, 'G7sus4'], [15, 'Cm9'], [16, 'Cm9'], [20, 'Abmaj7'], [22, 'G7sus4'], [24, 'Ebmaj9'], [26, 'Bb7sus4'], [28, 'Cm9'], [30, 'Fm9'], [32, 'Abmaj7'], [34, 'Bb7sus4'], [36, 'Cm9'], [38, 'Ebmaj9'], [40, 'Abmaj7'], [42, 'G7sus4']], { oct: 4 });

// ---- the figure: eight sixteenths that spell the chord, wherever we are ------------------------------------------------------------
const FIG = [0, 2, 1, 3, 2, 4, 3, 1]; const at = (t) => H.at(((t / b(1)) + 1e-6) % N);
const figure = (p, q, oct, vel, o = {}) => { for (const h of A.steps(o.steps || 'xoxoxxox', { from: b(p), to: b(q), step: b(0.25) })) { const c = at(h.t); const n = c[FIG[h.i % 8] % c.length] + 12 * oct; const v = vel * h.vel * (h.i % 4 ? 0.8 : 1); if (o.type === 'box' || !o.type) A.bell(h.t, n, { ratio: 3.01, index: 0.55, dur: 0.5, vel: v, pan: h.i % 2 ? 0.45 : -0.45, bus: 'box' }); else A.pluck(h.t, n, { type: o.type, dur: o.dur ?? 0.3, vel: v, pan: h.i % 2 ? 0.35 : -0.35, bus: 'box' }); } };
figure(0, 3.5, 2, 0.24); figure(3.5, 7.5, 2, 0.3); figure(8, 9.8, 1, 0.42, { type: 'fm' }); figure(10, 11.8, 0, 0.5, { type: 'fm' }); figure(12, 13.4, -1, 0.62, { type: 'synth' }); figure(13.5, 14.8, -2, 0.8, { type: 'synth', dur: 0.26 });
figure(17, 21.5, 2, 0.14, { steps: 'x..o..x.' }); // the chip: a few drops of it
figure(24, 28.25, 1, 0.36, { type: 'fm' }); figure(28.5, 32, 0, 0.36, { type: 'marimba' }); figure(32, 35, 0, 0.42, { type: 'marimba' }); figure(35.25, 38, 0, 0.42, { type: 'fm' }); figure(38, 40, 1, 0.42, { type: 'fm' }); figure(40, 43.25, 2, 0.32); figure(43.5, 44, 2, 0.2);

// ---- beds -----------------------------------------------------------------------------------------------------------------------------
const spans = H.spans(0, N); const voiced = A.voiceLead(spans.map(([, , c]) => c), 58);
spans.forEach(([p, q], i) => { if (p === 15) return; A.pad(b(p), b(q - p) + 0.15, voiced[i], { type: p >= 16 && p < 24 ? 'glass' : p >= 24 ? 'warm' : 'dark', attack: p === 24 || p === 38 ? 0.03 : 0.2, release: 0.6, vel: p < 8 ? 0.5 : p < 15 ? 0.7 : p < 24 ? 0.4 : p < 38 ? 0.62 : 0.8 }); });
A.automate('music', 'lp', [[0, 1500], [b(8), 1900], [b(13.5), 5200], [b(14.9), 8000], [b(16), 1700], [b(23.5), 2600], [b(24), 6500], [b(35), 4200], [b(38), 9000], [b(42), 5200], [b(44), 1500]]);

// ---- ground -----------------------------------------------------------------------------------------------------------------------------
const low = (p, q, pat, v = 1) => { for (const h of A.steps(pat, { from: b(p), to: b(q), step: b(0.25) })) { const r = at(h.t)[0] - 24; const n = r < 28 ? r + 12 : r; A.sub(h.t, b(h.vel > 0.9 ? 0.7 : 0.3), n, { vel: 0.85 * v * h.vel, attack: 0.004, release: 0.1, drive: 2 }); A.fmBass(h.t, b(0.24), n + 12, { vel: 0.3 * v * h.vel, bus: 'bass' }); } };
const kick = (p, q, pat, v = 1) => { for (const h of A.steps(pat, { from: b(p), to: b(q), step: b(0.25) })) A.kick(h.t, { type: 'soft', vel: v * h.vel }); };
const hands = (p, q, v) => { for (const h of A.steps('X..x..x.', { from: b(p), to: b(q), step: b(0.25), humanize: 0.005 })) { A.clap(h.t, { vel: v * h.vel, pan: h.i % 2 ? 0.25 : -0.2, bus: 'hands' }); A.clap(h.t + 0.011, { vel: v * 0.5 * h.vel, pan: h.i % 2 ? -0.4 : 0.4, bus: 'hands' }); } };
const taar = (p, q, v) => { for (const h of A.steps('X.....x...x.....', { from: b(p), to: b(q), step: b(0.25) })) A.tom(h.t, h.vel > 0.9 ? 'C2' : 'G2', { decay: 0.3, slap: 0.35, vel: v * h.vel }); };
const dust = (p, q, v) => { for (const h of A.steps('oxoxoxox', { from: b(p), to: b(q), step: b(0.25), humanize: 0.004 })) A.shaker(h.t, { vel: v * h.vel, pan: h.i % 2 ? 0.3 : -0.3 }); };
kick(0, 7.5, 'X.......x.......', 0.62); dust(3.5, 7.5, 0.14);
hands(8, 14.75, 0.34); kick(8, 14.75, 'X.....x.X..x....', 0.9); low(8, 14.75, 'X..x..x.', 0.8); taar(10, 14.75, 0.4); dust(10, 14.75, 0.2);
for (let i = 0; i < 6; i++) A.kick(b(17 + i), { type: 'soft', vel: i % 2 ? 0.34 : 0.5 }); // the chip has a pulse
A.sub(b(16.2), b(5.4), 'C2', { vel: 0.32, attack: 0.5, release: 0.4 });
kick(24, 28.25, 'X.....x.X..x..x.', 0.95); low(24, 28.25, 'X..x..x.', 1); hands(24, 28.25, 0.32); dust(24, 28.25, 0.22);
kick(30, 35, 'X.......X.......', 0.8); low(30, 35, 'X.....x.', 0.8); taar(30, 35, 0.42); hands(32, 35, 0.22); dust(30, 35, 0.16);
kick(38, 43, 'X.....x.X..x..x.', 1); low(38, 43, 'X..x..x.', 1); hands(38, 43, 0.36); taar(38, 43, 0.42); dust(38, 43, 0.24);

// ---- «مو» : the word that turns everything drops on the seam ------------------------------------------------------------------------------
hit(CUE.gap, 'foley-wood-slide', 0.8, 0.3); hit(CUE.gap + 0.05, 'swipe-medium-soft', 0.8, 0.2); hit(D, 'reverse-whoosh-short-strong', 0.9);
A.gap(b(43.62), D - 0.004, { buses: ['drums', 'hands', 'bass'], fade: 0.03 });
hit(D, 'impact-deep-hard', 1.15); hit(D, 'foley-wood-touch', 1.2, -0.1, { rate: 0.8 }); hit(D, 'boom-hit-medium', 0.9); hit(D + 0.02, 'digital-blip-clear', 0.5, 0.1);
A.bell(D, 'C6', { ratio: 3.01, index: 0.8, dur: 1.6, vel: 0.3, bus: 'box', verb: 0.5 }); A.sub(D, 0.6, 'C2', { vel: 0.6, attack: 0.004, release: 0.4 });
// the camera leaves
hit(b(4.1), 'whoosh-slow-medium', 0.9, 0); hit(b(3.45), 'move-zoom-out', 0.7); COPYhit(b(4.7), 0.9); COPYhit(b(4.9), 0.8, 0.2);
function COPYhit(t, v, pan = -0.1) { hit(t, 'impact-medium-soft', v, pan); hit(t, 'foley-wood-touch', v * 0.8, pan, { rate: 1.1 }); }

// ---- the clap: 64 become one, and each one is bigger, so each one is lower -------------------------------------------------------------------
hit(b(7.75), 'whoosh-medium-medium', 0.8);
CUE.fuse.slice(1).forEach((t, i) => {
  const r = [1.22, 1.02, 0.86, 0.72][i]; const v = 0.86 + i * 0.09; const c = ['C6', 'Ab4', 'F4', 'G3'][i];
  hit(t, 'reverse-whoosh-short-strong', 0.75 + 0.06 * i, 0, { rate: 1.25 }); hit(t, 'props-book-close', 1.1 * v, 0, { rate: r }); hit(t, 'impact-medium-hard', 1.05 * v, 0, { rate: r }); hit(t, 'click-clap-firm', 1.2 * v, -0.15, { rate: r }); hit(t + 0.008, 'click-clap-medium', 1 * v, 0.25, { rate: r * 0.94 });
  for (let k = 1; k <= 7; k++) hit(t + k * 0.036, k % 2 ? 'click-clap-medium' : 'foley-wood-touch', v * (0.62 - k * 0.065), (k % 2 ? 1 : -1) * Math.min(0.85, 0.2 + k * 0.1), { rate: r * (1 - k * 0.012) }); // the clap runs outwards, block by block
  hit(t + 0.03, 'transform-grow', 0.55 + 0.1 * i, 0, { rate: r }); hit(t, i < 2 ? 'boom-hit-soft' : 'boom-hit-medium', 0.55 + 0.14 * i, 0, { rate: Math.max(0.8, r) }); hit(t + 0.02, 'data-number-land', 0.85, 0.1, { rate: r });
  A.bell(t, c, { ratio: 3.01, index: 0.9, dur: 1.4, vel: 0.26, bus: 'box', verb: 0.4 });
});
hit(b(9.75), 'whoosh-fast-medium', 0.8, -0.2); hit(b(11.75), 'whoosh-fast-medium', 0.85, 0.2, { rate: 0.9 }); hit(b(13.3), 'whoosh-fast-hard', 0.8, 0, { rate: 0.85 });

// ---- the edge, then the press ------------------------------------------------------------------------------------------------------------------
A.gap(b(14.92), CUE.stomp - 0.006, { buses: ['drums', 'hands', 'bass', 'music', 'box'], fade: 0.05 });
hit(b(14.8), 'whoosh-slow-soft', 0.7, 0, { rate: 0.8 }); A.pad(b(14.9), b(1.05), [84, 91], { type: 'air', attack: 0.15, release: 0.08, vel: 0.26, bus: 'fx' }); hit(CUE.stomp, 'reverse-whoosh-medium-soft', 0.6, 0, { rate: 0.95 });
hit(CUE.stomp, 'cinematic-slam-big', 1.05); hit(CUE.stomp, 'impact-deep-hard', 1, 0, { rate: 0.8 }); hit(CUE.stomp, 'props-book-close', 1.2, 0, { rate: 0.6 }); hit(CUE.stomp + 0.012, 'cinematic-metal-big', 0.55); A.sub(CUE.stomp, b(1.2), 'C1', { vel: 0.9, attack: 0.003, release: 0.5 });
hit(CUE.stomp + 0.14, 'shimmer-medium-soft', 0.6, 0.2);
COPYhit(CUE.bn + 0.06, 1.05); hit(CUE.bn + 0.05, 'data-number-land', 1.1, 0, { rate: 0.8 }); COPYhit(CUE.bn + 0.18, 0.9, 0.2); hit(CUE.bn + 0.02, 'transform-inflate', 0.55);
hit(b(17.6), 'digital-process-subtle', 0.5, -0.3); COPYhit(CUE.nail + 0.06, 1, -0.1); hit(CUE.nail + 0.06, 'click-snap-firm', 0.9, 0.1); A.bell(CUE.nail + 0.05, 'Eb5', { ratio: 3.01, index: 0.8, dur: 1.4, vel: 0.25, bus: 'box', verb: 0.45 });

// ---- the phone closes over it --------------------------------------------------------------------------------------------------------------------
hit(b(22), 'whoosh-medium-hard', 0.9); const fall = [0, 0.05, 0.09, 0.15, 0.19, 0.24, 0.3, 0.35, 0.41, 0.46]; fall.forEach((d, i) => hit(CUE.parts + d, ['click-clip-firm', 'foley-plastic-touch', 'click-latch-firm', 'click-snap-medium'][i % 4], 0.95 - i * 0.03, (i % 2 ? 1 : -1) * (0.15 + i * 0.06), { rate: 1.15 - i * 0.03 }));
hit(CUE.parts + 0.42, 'mechanical-latch-heavy', 1.1); hit(CUE.parts + 0.42, 'impact-medium-firm', 0.8); hit(CUE.lid[1], 'reverse-whoosh-medium-strong', 0.9, -0.2);
A.gap(b(23.7), CUE.lid[1] - 0.006, { buses: ['drums', 'bass', 'music', 'box'], fade: 0.05 });
hit(CUE.lid[1], 'impact-heavy-firm', 1.1); hit(CUE.lid[1], 'foley-glass-touch', 1, 0, { rate: 0.8 }); hit(CUE.lid[1], 'mechanical-lock-heavy', 1); hit(CUE.lid[1], 'boom-hit-medium', 0.9); hit(CUE.on + 0.04, 'notification-success-warm', 0.8, 0.1); hit(CUE.on + 0.05, 'shimmer-short-soft', 0.7, -0.2);
A.keys(CUE.on, b(1.6), H.at(24), { type: 'ep', vel: 0.5 }); hit(CUE.screen + 0.08, 'swipe-medium-firm', 0.8, 0.1); hit(CUE.screen + 0.24, 'swipe-medium-firm', 0.75, -0.1); hit(CUE.screen + 0.2, 'pop-small-in', 0.8, 0.1); hit(CUE.screen + 0.36, 'pop-small-in', 0.8, -0.1, { rate: 0.9 });

// ---- home: cups, cloth, metal -------------------------------------------------------------------------------------------------------------------------
hit(b(29.1), 'whoosh-slow-medium', 0.95); hit(CUE.tray, 'foley-glass-touch', 1.3, 0.1, { rate: 0.7 }); hit(CUE.tray, 'impact-medium-soft', 1); hit(CUE.tray, 'cinematic-metal-big', 0.3, 0.1, { rate: 1.7, dur: 0.5 }); [0.09, 0.16, 0.215, 0.27, 0.34].forEach((d, i) => hit(CUE.tray + d, 'foley-glass-touch', 1 - i * 0.1, [0.2, -0.1, 0.05, -0.2, 0.3][i], { rate: 1.15 + i * 0.12 }));
hit(b(31.25), 'whoosh-medium-medium', 0.9, 0.1); [0.05, 0.1, 0.15, 0.2, 0.25].forEach((d, i) => { hit(CUE.rug + d, 'foley-fabric-touch', 1.3 - i * 0.1, (i % 2 ? 1 : -1) * (0.2 + i * 0.1), { rate: 0.9 - i * 0.04 }); hit(CUE.rug + d, 'impact-medium-soft', 0.7 - i * 0.07, (i % 2 ? 1 : -1) * 0.2, { rate: 0.9 }); });
hit(b(33.25), 'whoosh-medium-hard', 0.9, -0.1); [0.04, 0.08, 0.12, 0.16].forEach((d, i) => { hit(CUE.roof + d, 'impact-heavy-firm', 0.95 - i * 0.12, (i % 2 ? 1 : -1) * (0.2 + i * 0.12), { rate: 0.95 - i * 0.05 }); hit(CUE.roof + d, 'mechanical-latch-heavy', 0.8 - i * 0.1, (i % 2 ? -1 : 1) * 0.3, { rate: 0.8 }); });
// the neighbours grow: the figure climbs back up to where it began
hit(b(35.1), 'whoosh-slow-hard', 0.85); hit(CUE.city, 'transform-grow', 0.9, 0, { rate: 0.7 }); hit(CUE.city + 0.02, 'bass-rumble-medium', 0.8); [0, 0.06, 0.12, 0.18, 0.24, 0.3].forEach((d, i) => hit(CUE.city + 0.1 + d, 'foley-wood-touch', 0.8 - i * 0.08, (i % 2 ? 1 : -1) * (0.2 + i * 0.1), { rate: 0.8 + i * 0.05 }));
A.riser(b(35.6), CUE.end - 0.02, { vel: 0.22, bus: 'fx' }); A.gap(b(37.72), CUE.end - 0.005, { buses: ['music', 'box'], fade: 0.04 });
hit(CUE.end, 'reverse-whoosh-medium-strong', 0.8); hit(CUE.end, 'impact-deep-firm', 1.15); hit(CUE.end, 'boom-hit-medium', 0.95); hit(CUE.end, 'foley-wood-touch', 1, 0.15, { rate: 0.8 }); hit(CUE.end + 0.12, 'impact-heavy-soft', 0.9, -0.1); hit(CUE.end + 0.12, 'foley-wood-touch', 0.9, -0.1, { rate: 0.75 });
A.crash(CUE.end, { vel: 0.22, dur: 2 }); A.bell(CUE.end, 'Eb5', { ratio: 3.01, index: 1, dur: 2, vel: 0.3, bus: 'box', verb: 0.5 }); A.bell(b(39), 'Bb5', { ratio: 3.01, index: 0.8, dur: 1.6, vel: 0.2, bus: 'box', verb: 0.5 });

// ---- render, then fold the tail over the seam ------------------------------------------------------------------------------------------------------------
const tmp = out.replace(/\.wav$/, '-long.wav'); fs.mkdirSync('out', { recursive: true }); A.render(tmp, { lufs: -14, truePeak: -1.6, fadeOut: 0.6, reverb: 'plate', delay: { beats: 0.75, feedback: 0.25 }, sections: S });
const w = A.readWav(tmp); const SR = w.rate; const n = Math.round(D * SR); const L = w.L.slice(0, n); const R = w.R.slice(0, n); for (let i = n; i < w.L.length; i++) { L[i - n] += w.L[i]; R[i - n] += w.R[i]; }
/** A look-ahead limiter that runs round the seam: the film has no first and no last sample. */
const tame = (l, r, top) => { const look = Math.round(0.003 * SR); const rel = Math.exp(-1 / (0.07 * SR)); const need = new Float32Array(n); for (let i = 0; i < n; i++) { const p = Math.max(Math.abs(l[i]), Math.abs(r[i])); need[i] = p > top ? top / p : 1; } let e = 1; const env = new Float32Array(n); for (let k = -SR; k < n; k++) { const i = (k + n) % n; let m = 1; for (let q = 0; q <= look; q += 4) m = Math.min(m, need[(i + q) % n], need[(i + q + 1) % n], need[(i + q + 2) % n], need[(i + q + 3) % n]); e = m < e ? m + (e - m) * 0.93 : 1 - (1 - e) * rel; if (m < e && need[i] < 1) e = Math.min(e, need[i]); if (k >= 0) env[k] = e; } for (let i = 0; i < n; i++) { l[i] *= env[i]; r[i] *= env[i]; } };
let g = 10 ** ((-14 - A.loudness(L, R).I) / 20); let top = 0.84; let fl; let fr; for (let k = 0; k < 5; k++) { fl = L.map((x) => x * g); fr = R.map((x) => x * g); tame(fl, fr, top); const I = A.loudness(fl, fr).I; const p = A.truePeak(fl, fr); if (Math.abs(I + 14) < 0.1 && p <= -1.15) break; g *= 10 ** ((-14 - I) / 20); if (p > -1.15) top *= 10 ** ((-1.2 - p) / 20); } L.set(fl); R.set(fr); g = 1;
const pcm = Buffer.alloc(44 + n * 6); pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + n * 6, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 6, 28); pcm.writeUInt16LE(6, 32); pcm.writeUInt16LE(24, 34); pcm.write('data', 36); pcm.writeUInt32LE(n * 6, 40);
for (let i = 0; i < n; i++) { L[i] *= g; R[i] *= g; pcm.writeIntLE(Math.round(Math.max(-1, Math.min(1, L[i])) * 8388607), 44 + i * 6, 3); pcm.writeIntLE(Math.round(Math.max(-1, Math.min(1, R[i])) * 8388607), 47 + i * 6, 3); }
fs.writeFileSync(out, pcm); fs.rmSync(tmp); console.log(`loop ${out} ${(n / SR).toFixed(3)} s  ${A.loudness(L, R).I.toFixed(2)} LUFS  true peak ${A.truePeak(L, R).toFixed(2)} dBTP`);
