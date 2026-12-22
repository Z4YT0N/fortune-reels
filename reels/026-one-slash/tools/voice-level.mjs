// How far the voice stands above everything else, line by line. Needs three files from the same score:
//   node audio/score.mjs out/music.wav; ONLY=voice node audio/score.mjs out/only-voice.wav; ONLY=bed node audio/score.mjs out/only-bed.wav
// Each file is normalised on its own, so the true gains are found by fitting voice and bed back onto the full mix.
import { readWav } from '../audio/synth/sample.mjs'; import { loudness } from '../audio/synth/mix.mjs'; import { VOICE } from '../js/timeline.mjs';
const [m, v, b] = ['music', 'only-voice', 'only-bed'].map((n) => readWav(`out/${n}.wav`)); const n = Math.min(m.L.length, v.L.length, b.L.length);
let vv = 0; let bb = 0; let vb = 0; let mv = 0; let mb = 0; for (let i = 0; i < n; i += 3) { const x = v.L[i]; const y = b.L[i]; const z = m.L[i]; vv += x * x; bb += y * y; vb += x * y; mv += z * x; mb += z * y; }
const det = vv * bb - vb * vb; const gv = (mv * bb - mb * vb) / det; const gb = (mb * vv - mv * vb) / det;
const cut = (w, g, a, z) => { const p = (c) => { const o = new Float32Array(Math.max(24000, Math.round((z - a) * 48000))); const s = Math.round(a * 48000); for (let i = 0; i < o.length; i++) o[i] = (c[s + i] || 0) * g; return o; }; const r = loudness(p(w.L), p(w.R)); return typeof r === 'number' ? r : r.I ?? r.integrated ?? r.lufs; };
console.log(`fit: voice ×${gv.toFixed(3)}, bed ×${gb.toFixed(3)}`);
for (const [t, a, z] of VOICE) { const e = t + z - a; const V = cut(v, gv, t, e); const B = cut(b, gb, t, e); console.log(`${t.toFixed(2)}–${e.toFixed(2)} s  voice ${V.toFixed(1)}  bed ${B.toFixed(1)}  voice above bed ${(V - B).toFixed(1)} LU`); }
