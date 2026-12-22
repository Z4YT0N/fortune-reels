import { ed } from './_ed.mjs';
ed('audio/score.mjs', [
  ["A.bus('voice', { gain: 5.5,", "A.bus('voice', { gain: 9.5,"],
  ["A.automate('music', 'gain', room(0, -4.5)); A.automate('field', 'gain', room(0, -7.5)); A.automate('lead', 'gain', room(0, -5)); A.automate('drums', 'gain', room(0, -3.5));",
   "// gain automation replaces the gain of the bus, so these are the real bus levels: [between sentences, how far down under the voice]\nfor (const [n, base, low] of [['music', 0.5, -6], ['field', 11, -8], ['lead', 2, -6], ['drums', -1.5, -5], ['bass', -13, -5], ['sfx', 8, -6]]) A.automate(n, 'gain', room(base, low));"],
]);
