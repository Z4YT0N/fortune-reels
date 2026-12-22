import { ed } from './_ed.mjs';
for (const f of ['js/gl.js', 'tools/_lat.mjs']) ed(f, [['L(i * (h1 + vx) + j * (h2 + vz))', 'L(i * (vx - h1) + j * (vz - h2))'], ['1e-7 * (Math.abs(h1) + Math.abs(h2))', '1e-4 * sp.length * (Math.abs(h1) + 0.2 * Math.abs(h2))'], ['i * Math.abs(j) <= 8', 'i * Math.abs(j) <= 12'], ['i <= 12; i++) for (let j = -3', 'i <= 16; i++) for (let j = -3']]);
