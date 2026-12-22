// node tools/finish.mjs [out/film.mp4]   picture + out/music.wav -> out/<slug>.mp4 (master) and out/<slug>-web.mp4
import { spawnSync } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { encodeAac, report } from './aac.mjs'; import { SLUG } from '../js/copy.mjs'; import { DURATION, FPS } from '../js/timeline.mjs';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))); const pic = path.resolve(ROOT, process.argv[2] || 'out/film.mp4'); const wav = path.join(ROOT, 'out/music.wav');
const ff = (a) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: ['ignore', 'inherit', 'inherit'] }); if (r.status) throw new Error(`ffmpeg ${r.status}`); };
const TAG = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart'];
for (const [file, crf, abr, extra] of [[`${SLUG}.mp4`, 15, '320k', []], [`${SLUG}-web.mp4`, 21, '192k', ['-maxrate', '4M', '-bufsize', '8M']]]) {
  const dst = path.join(ROOT, 'out', file), aac = path.join(ROOT, 'out', `score-${abr}.m4a`); console.log(report(file, await encodeAac(wav, aac, { bitrate: abr })));
  ff(['-i', pic, '-i', aac, '-map', '0:v', '-map', '1:a', '-c:a', 'copy', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-threads', '3', '-r', String(FPS), '-t', String(DURATION), ...TAG, ...extra, dst]); fs.rmSync(aac); console.log(file, (fs.statSync(dst).size / 1e6).toFixed(1), 'MB');
}
