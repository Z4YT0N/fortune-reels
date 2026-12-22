import fs from 'node:fs'; import { ed } from './_ed.mjs';
ed('audio/score.mjs', [
  ["hit(18.9, 'cinematic-drum-massive', 1); hit(20.9, 'riser-2s-strong', 0.9);", "hit(18.9, 'cinematic-drum-massive', 0.7); hit(20.9, 'riser-2s-strong', 0.5);"],
  ["vel: p < 12 ? 0.6 : p < 18 ? 0.85 : 1.1", "vel: p < 12 ? 0.6 : 0.85"],
  ["A.bus('sfx', { gain: 8, hp: 38 });", "A.bus('sfx', { gain: 8, hp: 38 }); A.bus('slam', { gain: 3, hp: 32, drive: 3.5, verb: 0.1 }); // the slam is saturated: dense, so it is loud without a peak"],
  ["{ lp: 2600, sweepTo: 500, attack: 0.006, decay: 3.5, vel: 0.9, bus: 'fx' }", "{ lp: 3200, sweepTo: 350, attack: 0.004, decay: 3, vel: 0.5, bus: 'slam' }"],
]);
let s = fs.readFileSync('audio/score.mjs', 'utf8'); let n = 0;
s = s.replace(/hit\(CUE\.slam, '([^']+)', ([\d.]+)(?:, 0, \{ rate: ([\d.]+) \})?\)/g, (m, id, v, r) => { n++; return `hit(CUE.slam, '${id}', ${(v * 0.55).toFixed(2)}, 0, { bus: 'slam'${r ? `, rate: ${r}` : ''} })`; }); fs.writeFileSync('audio/score.mjs', s); console.log('slam hits', n);
