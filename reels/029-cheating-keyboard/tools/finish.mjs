// node tools/finish.mjs [--film out/film.mp4] [--name cheating-keyboard]     picture + sound -> the files that are handed in
// out/<name>.mp4 (master) and out/<name>-web.mp4 (under 15 MB) with the voice, out/<name>-novoice-web.mp4 (same picture, no voice) and out/covers/cover.png (a frame of the film at COVERS[0]).
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { COVERS } from '../js/timeline.mjs'; import { SLUG } from '../js/copy.mjs'; import { encodeAac, report } from './aac.mjs';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))); process.chdir(ROOT); const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const film = arg('film', 'out/film.mp4'); const name = arg('name', SLUG); const ff = (a) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg failed'); };
const col = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart'];
for (const [out, abr, crf, max] of [[`out/${name}.mp4`, '320k', '15', null], [`out/${name}-web.mp4`, '192k', '21', '4200k']]) {
  const aac = `${out}.m4a`; console.log(report(out, await encodeAac('out/music.wav', aac, { bitrate: abr })));
  ff(['-i', film, '-i', aac, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, ...(max ? ['-maxrate', max, '-bufsize', '8400k'] : []), '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-threads', '3', '-c:a', 'copy', ...col, out]); fs.rmSync(aac); console.log(out, `${(fs.statSync(out).size / 1048576).toFixed(1)} MB`);
}
{ // the voice-free film: the picture of the web copy, bit for bit
  const out = `out/${name}-novoice-web.mp4`; const aac = `${out}.m4a`; console.log(report(out, await encodeAac('out/music-novoice.wav', aac, { bitrate: '192k' })));
  ff(['-i', `out/${name}-web.mp4`, '-i', aac, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', out]); fs.rmSync(aac); console.log(out, `${(fs.statSync(out).size / 1048576).toFixed(1)} MB`);
}
fs.mkdirSync('out/covers', { recursive: true }); ff(['-ss', String(COVERS[0]), '-i', `out/${name}.mp4`, '-frames:v', '1', 'out/covers/cover.png']); console.log('out/covers/cover.png');
