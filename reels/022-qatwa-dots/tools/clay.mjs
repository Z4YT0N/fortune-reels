// A quick clay render of the cat at a list of beats, without a browser: node tools/clay.mjs out/clay.png 1 5 12.4 ...
import { spawnSync } from 'node:child_process';
import { b } from '../js/timeline.mjs';
import { matrices, makeSolid, ray, look, normal, green } from '../js/cat.mjs';
const [out, ...bs] = process.argv.slice(2); const Q = 6; const w = 1080 / Q; const h = 1920 / Q; const N = bs.length; const img = Buffer.alloc(w * N * h * 3, 24);
bs.forEach((s, k) => {
  const t = b(Number(s)); const f = makeSolid(matrices(t)); const g = green(t);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const r = ray((x + 0.5) * Q, (y + 0.5) * Q); let v = null; const d = look(f, (x + 0.5) * Q, (y + 0.5) * Q, r);
    if (d > 0) { const p = [0, 1, 2].map((i) => r[i] + r[i + 3] * d); const m = normal(f, ...p); const l = Math.max(0, m[0] * -0.45 + m[1] * 0.6 + m[2] * 0.66); v = 40 + 190 * l; v = [v, v, v]; }
    if (Math.hypot(x * Q - g[0], y * Q - g[1]) < 26) v = [0, 219, 51];
    if (v) { const i = (y * w * N + k * w + x) * 3; img[i] = v[0]; img[i + 1] = v[1]; img[i + 2] = v[2]; }
  }
});
spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w * N}x${h}`, '-i', '-', out], { input: img, stdio: ['pipe', 'inherit', 'inherit'] });
