// Level of the take around the places where it is cut (js/timeline.mjs, VOICE), in 20 ms steps. A cut belongs in a silence.
import fs from 'node:fs'; import { VOICE } from '../js/timeline.mjs';
const b = fs.readFileSync(new URL('../audio/vo/a.wav', import.meta.url)); const o = b.indexOf('data') + 8; const x = new Int16Array(b.buffer.slice(b.byteOffset + o, b.byteOffset + b.length - ((b.length - o) % 2))); const sr = 48000;
const db = (t, d = 0.02) => { let s = 0; const a = Math.round(t * sr) * 2; const n = Math.round(d * sr) * 2; for (let i = a; i < a + n; i++) s += ((x[i] || 0) / 32768) ** 2; return Math.round(10 * Math.log10(s / n + 1e-9)); };
const marks = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [...new Set(VOICE.flatMap((v) => [v[1], v[2]]))];
console.log('take', (x.length / 2 / sr).toFixed(2), 's'); for (const m of marks) console.log(m.toFixed(2), Array.from({ length: 21 }, (_, i) => db(Math.max(0, m - 0.2 + i * 0.02))).join(' '));
