// Cuts the locked take into its sentences, at the quietest point between two of them, so that every sentence can start
// on its own frame. Nothing is stretched. node audio/cut-voice.mjs  ->  audio/vo/line-*.wav and audio/vo/lines.json
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const D = path.join(path.dirname(fileURLToPath(import.meta.url)), 'vo'); const w = fs.readFileSync(path.join(D, 'a.wav')); const SR = 48000;
let o = 12; while (w.toString('ascii', o, o + 4) !== 'data') o += 8 + w.readUInt32LE(o + 4); o += 8; const n = (w.length - o) >> 2;
const rms = (t, d = 0.01) => { let s = 0; let c = 0; for (let i = Math.max(0, Math.round((t - d / 2) * SR)); i < (t + d / 2) * SR && i < n; i++) { s += (w.readInt16LE(o + i * 4) / 32768) ** 2; c++; } return c ? 10 * Math.log10(s / c + 1e-12) : -120; };
const J = JSON.parse(fs.readFileSync(path.join(D, 'a.json'), 'utf8'));
// last word of each line
const LINES = [['hook', 8], ['photo', 17], ['between', 21], ['strip', 27], ['total', 28], ['twenty', 31], ['here', 34], ['n18', 35], ['n19', 36], ['over', 38], ['rest', 39], ['lived', 41]];
const cuts = [0]; for (const [, k] of LINES.slice(0, -1)) { const a = J[k][2]; const z = J[k + 1][1]; let best = [a, 99]; for (let t = a - 0.05; t < z + 0.1; t += 0.002) { const r = rms(t, 0.016); if (r < best[1] - 0.5) best = [t, r]; } cuts.push(best[0]); } cuts.push(n / SR);
const out = {}; let first = 0;
LINES.forEach(([id, k], i) => {
  let a = cuts[i]; let z = cuts[i + 1]; const edge = rms(a, 0.016).toFixed(0); while (a < z && rms(a) < -44) a += 0.002; while (z > a && rms(z) < -52) z -= 0.002; a = Math.max(cuts[i], a - 0.02); z = Math.min(cuts[i + 1], z + 0.05);
  const A = Math.round(a * SR); const Z = Math.min(n, Math.round(z * SR)); const d = Buffer.from(w.subarray(o + A * 4, o + Z * 4)); const N = d.length >> 2; for (let q = 0; q < N; q++) { const g = Math.min(1, q / 240, (N - 1 - q) / 960); for (const c of [0, 2]) d.writeInt16LE(Math.round(d.readInt16LE(q * 4 + c) * g), q * 4 + c); }
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
  fs.writeFileSync(path.join(D, `line-${id}.wav`), Buffer.concat([h, d])); out[id] = { dur: +(z - a).toFixed(3), words: J.slice(first, k + 1).map(([x, s, e]) => [x, +(s - a).toFixed(3), +(e - a).toFixed(3)]) }; first = k + 1;
  console.log(id.padEnd(8), 'cut', cuts[i].toFixed(3), `${edge} dB`, 'length', (z - a).toFixed(2), out[id].words.map((x) => x[1].toFixed(2)).join(' '));
});
fs.writeFileSync(path.join(D, 'lines.json'), JSON.stringify(out));
