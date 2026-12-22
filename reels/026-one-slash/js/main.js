// Boot: fonts, art, renderer, then the capture protocol: window.__render(t, frame), __samples, __ready.
// Query: q = samples a frame (32), rs = render size (1 = 1080x1920), smear = 0 shows the far rows without their filter.
import { W, H, BEAT, DURATION } from './timeline.mjs';
import { art } from './art.js';
const params = new URLSearchParams(location.search); const q = Number(params.get('q') || 32); const rs = Number(params.get('rs') || 1);
const label = document.getElementById('debug'); if (params.has('debug')) label.style.display = 'block';
await Promise.all([...document.fonts].map((f) => f.load())); await document.fonts.ready;
const A = await art(); const { renderer } = await import('./gl.js');
const c = document.getElementById('c'); c.width = Math.round(W * rs); c.height = Math.round(H * rs); Object.assign(c.style, { width: `${W}px`, height: `${H}px` });
const frame = renderer(c, A, { smear: Number(params.get('smear') ?? 1) });
window.__lint = []; window.__samples = () => 1; window.__ms = [];
window.__render = async (t) => { const t0 = performance.now(); frame(Math.min(Math.max(t, 0), DURATION), t > 13.05 && t < 14.4 ? 3 * q : (t > 5 && t < 13.1) || (t > 15.9 && t < 17.5) || (t > 3 && t < 4) || (t > 19.4 && t < 20.6) ? 2 * q : q); /* fast camera or high camera: more drawings, so no steps and no rings */ window.__ms.push(Math.round(performance.now() - t0)); label.textContent = `${t.toFixed(2)} s · beat ${(t / BEAT).toFixed(2)}`; return new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(() => requestAnimationFrame(f)); setTimeout(f, 60); }); };
await window.__render(0); window.__ms = []; window.__ready = true;
