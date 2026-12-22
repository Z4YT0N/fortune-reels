import fs from 'node:fs';
import { ed } from './_ed.mjs';
ed('audio/score.mjs', [
  ["hit(q, 'bass-808-soft', 0.95 * v)", "hit(q, 'bass-808-short', 0.95 * v)"],
  ["'riser-2s-medium', 0.8", "'riser-2s-soft', 0.9"],
  ["hit(6.7, 'whoosh-slow-strong', 0.9, 0.2)", "hit(6.7, 'whoosh-slow-hard', 0.9, 0.2)"],
  ["hit(26.32, 'whoosh-slow-strong', 1.1", "hit(26.32, 'whoosh-slow-hard', 1.1"],
  ["'faller-1s-medium', 0.8", "'faller-1s-soft', 0.9"],
  ["CUE.word - 0.15 + i * 0.085 + 0.16", "CUE.word + i * 0.085 + 0.16"],
  ["const F = CUE.word + 0.98", "const F = CUE.word + 1.12"],
]);
ed('js/world.mjs', [["flat: 1 - smoother(P(u, 4.3, 6))", "flat: 1 - smoother(P(u, 3.6, 5))"]]);
ed('js/gl.js', [
  ["smoother(P(q, CUE.word - 0.05, CUE.word + 1))", "smoother(P(q, CUE.word - 0.3, CUE.word + 0.85))"],
  ["(CUE.word - 0.15 + l.i * 0.085)", "(CUE.word + l.i * 0.085)"],
]);
const IDX = JSON.parse(fs.readFileSync('../../assets/sfx-library/index.json', 'utf8')); const ALL = Array.isArray(IDX) ? IDX : IDX.sounds; const ids = new Set(ALL.map((x) => x.id));
const src = fs.readFileSync('audio/score.mjs', 'utf8'); const names = new Set([...src.matchAll(/(?:hit|wood)\([^']*'([^']+)'/g)].map((m) => m[1])); for (const x of src.matchAll(/'((?:foley|impact|whoosh|boom|bass|cinematic|riser|faller|zip|reverse|shimmer|pop)-[^']+)'/g)) names.add(x[1]);
for (const n of names) if (!ids.has(n.includes('/') ? n : `sfx-kit/${n}`)) console.log('missing', n);
