import { ed } from './_ed.mjs';
for (const f of ['js/gl.js', 'tools/_lat.mjs']) ed(f, [
  ['for (let i = 0; i <= 16; i++) for (let j = -3', 'for (let i = 0; i <= 40; i++) for (let j = -3'],
  ['for (let h = -N / 2; h <= N / 2; h += 0.5) { const c = cost(h, 0, false)', 'for (let h = -24; h <= 24; h += 0.0625) { const c = cost(h, 0, false)'],
  ['_, i) => leak(i / 8)); const L = (x) => tab[Math.round((((x % N) + N) % N) * 8)]', '_, i) => leak(i / 16)); const L = (x) => tab[Math.round((((x % N) + N) % N) * 16)]'],
  ['length: N * 8 + 1', 'length: N * 16 + 1'],
]);
ed('js/main.js', [['(t > 11.9 && t < 13.1)', '(t > 5 && t < 13.1)']]);
