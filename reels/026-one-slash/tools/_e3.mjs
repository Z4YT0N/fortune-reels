import { ed } from './_ed.mjs';
ed('audio/score.mjs', [
  ["A.render(out,", "// ONLY=voice or ONLY=bed writes one half of the mix for tools/voice-level.mjs\nif (process.env.ONLY) for (const [n, x] of A.ctx.buses) if (!['verb', 'delay'].includes(n) && (n === 'voice') !== (process.env.ONLY === 'voice')) x.opts.mute = 1;\nA.render(out,"],
  ["A.bus('field', { gain: 6,", "A.bus('field', { gain: 13,"],
  ["type: 'boom', vel: 0.55 * v }", "type: 'boom', vel: 0.4 * v }"], ["type: 'boom', vel: 0.32 * v }", "type: 'boom', vel: 0.24 * v }"],
  ["vel: 0.5 + (h.i % 4 === 0 ? 0.2 : 0)", "vel: 1.1 + (h.i % 4 === 0 ? 0.4 : 0)"],
  ["vel: p < 12 ? 0.42 : p < 18 ? 0.6 : 0.85", "vel: p < 12 ? 0.6 : p < 18 ? 0.85 : 1.1"],
  ["{ vel: 0.5 + 0.5 * k, decay: 0.2 + 0.4 * k }", "{ vel: 0.35 + 0.3 * k, decay: 0.2 + 0.3 * k }"],
  ["'cinematic-slam-massive', 1.8", "'cinematic-slam-massive', 1.45"], ["hit(CUE.slam, 'impact-deep-hard', 1.6)", "hit(CUE.slam, 'impact-deep-hard', 1.25)"], ["hit(CUE.slam, 'boom-hit-strong', 1.6)", "hit(CUE.slam, 'boom-hit-strong', 1.2)"],
  ["hit(CUE.giant, 'impact-heavy-hard', 1.4,", "hit(CUE.giant, 'impact-heavy-hard', 1.15,"], ["hit(CUE.giant, 'cinematic-drum-massive', 1.2)", "hit(CUE.giant, 'cinematic-drum-massive', 0.95)"],
  ["index: 0.8, dur: 1.8, vel: 0.26", "index: 0.8, dur: 1.8, vel: 0.17"], ["{ type: 'kalimba', vel: 0.38,", "{ type: 'kalimba', vel: 0.27,"],
]);
