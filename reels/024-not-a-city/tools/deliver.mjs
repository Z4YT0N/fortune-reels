// node tools/deliver.mjs [--draft]     out/film.mp4 (picture) + out/music.wav -> out/<slug>.mp4, out/<slug>-web.mp4, out/covers/<slug>-cover.png
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { encodeAac } from './aac.mjs'; import { SLUG } from '../js/copy.mjs';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))); process.chdir(ROOT); const draft = process.argv.includes('--draft');
const ff = (a) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' }); if (r.status) throw new Error(`ffmpeg ${r.status}`); };
const colour = ['-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart'];
const make = async (name, crf, abr, more = []) => { const aac = path.join('.cache', `score-${abr}.m4a`); await encodeAac('out/music.wav', aac, { bitrate: abr }); ff(['-i', 'out/film.mp4', '-i', aac, '-map', '0:v', '-map', '1:a', '-c:a', 'copy', '-c:v', 'libx264', '-preset', draft ? 'veryfast' : 'slow', '-crf', String(crf), '-profile:v', 'high', '-threads', '3', ...more, ...colour, name]); console.log(name, (fs.statSync(name).size / 1e6).toFixed(1), 'MB'); };
if (draft) await make(`out/${SLUG}-draft.mp4`, 23, '192k');
else {
  await make(`out/${SLUG}.mp4`, 14, '320k'); await make(`out/${SLUG}-web.mp4`, 21, '192k', ['-maxrate', '5M', '-bufsize', '10M']);
  fs.mkdirSync('out/covers', { recursive: true }); ff(['-i', `out/${SLUG}.mp4`, '-vf', 'select=eq(n\\,0)', '-frames:v', '1', `out/covers/${SLUG}-cover.png`]);
}
