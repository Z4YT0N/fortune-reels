import { ed } from './_ed.mjs';
ed('audio/score.mjs', [
  ["['music', 0.5, -6], ['field', 11, -8], ['lead', 2, -6], ['drums', -1.5, -5], ['bass', -13, -5]", "['music', 1, -8], ['field', 11, -9], ['lead', 2, -7], ['drums', -0.5, -11], ['bass', -13, -6]"],
  ["'cinematic-slam-massive', 1.45", "'cinematic-slam-massive', 1.9"], ["hit(CUE.slam, 'impact-deep-hard', 1.25)", "hit(CUE.slam, 'impact-deep-hard', 1.6)"], ["hit(CUE.slam, 'boom-hit-strong', 1.2)", "hit(CUE.slam, 'boom-hit-strong', 1.6)"],
]);
