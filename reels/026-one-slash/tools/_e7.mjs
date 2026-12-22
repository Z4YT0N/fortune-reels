import { ed } from './_ed.mjs';
ed('audio/score.mjs', [
  ["const v = r === 1 ? 1.5 : 1.25 - 0.75 * k;", "const v = r === 1 ? 2.2 : 1.35 - 0.8 * k;"],
  ["hit(q, 'impact-light-hard', 0.75, 0, { rate: 0.9 + r * 0.05 })", "hit(q, 'impact-light-hard', r === 1 ? 1.8 : 1.1, 0, { rate: 0.9 + r * 0.05 })"],
  ["hit(CUE.hit, 'impact-medium-hard', 1.3); hit(CUE.hit, 'impact-deep-hard', 0.8); hit(CUE.hit, 'boom-hit-soft', 0.7);", "hit(CUE.hit, 'impact-medium-hard', 2.4); hit(CUE.hit, 'impact-deep-hard', 1.1); hit(CUE.hit, 'boom-hit-soft', 0.9);"],
  ["'cinematic-slam-massive', 1.9)", "'cinematic-slam-massive', 2.8)"], ["hit(CUE.slam, 'impact-deep-hard', 1.6)", "hit(CUE.slam, 'impact-deep-hard', 2.1)"], ["hit(CUE.slam, 'boom-hit-strong', 1.6)", "hit(CUE.slam, 'boom-hit-strong', 1.9)"],
  ["hit(CUE.slam, 'impact-heavy-hard', 1.6, 0, { rate: 0.5 });", "hit(CUE.slam, 'impact-heavy-hard', 2.2, 0, { rate: 0.5 }); hit(CUE.slam, 'impact-heavy-hard', 2, 0, { rate: 0.95 }); hit(CUE.slam, 'cinematic-thunder-big', 1.3); hit(CUE.slam, 'cinematic-drum-massive', 1.6);"],
  ["{ lp: 900, attack: 0.03, decay: 3, vel: 0.35, bus: 'fx' }", "{ lp: 2600, sweepTo: 500, attack: 0.006, decay: 3.5, vel: 0.9, bus: 'fx' }"],
  ["hit(F, 'impact-deep-firm', 1.2); hit(F, 'boom-hit-medium', 0.9);", "hit(F, 'impact-deep-firm', 0.9); hit(F, 'boom-hit-medium', 0.6);"],
  ["type: 'warm', attack: 0.01, release: 0.6, vel: 0.8 }", "type: 'warm', attack: 0.01, release: 0.6, vel: 0.55 }"],
  ["index: 0.8, dur: 1.8, vel: 0.17", "index: 0.8, dur: 1.8, vel: 0.12"],
  ["hit(CUE.curl, 'zip-in-medium', 0.9); hit(CUE.curl + 0.35, 'whoosh-medium-medium', 1, -0.2);", "hit(CUE.curl, 'zip-in-medium', 1.6); hit(CUE.curl + 0.4, 'whoosh-medium-medium', 1.8, -0.2);"],
]);
