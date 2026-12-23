#!/usr/bin/env node
// Frames from Blender + the score → the films.
//   node tools/build.mjs --draft     out/draft/*.png  → out/fc-loose-lens-draft.mp4 (half size)
//   node tools/build.mjs             out/frames/*.png → out/fc-loose-lens.mp4 (master), -web.mp4 and the cover
//   node tools/build.mjs --sound     a new out/music.wav onto the two finished films; the picture is copied, not encoded again
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FPS, DURATION } from '../js/timeline.mjs';
import { encodeAac, report } from './aac.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); process.chdir(ROOT);
const draft = process.argv.includes('--draft'); const NAME = 'fc-loose-lens'; const dir = draft ? 'out/draft' : 'out/frames'; const N = Math.round(DURATION * FPS);
const COVER = 0; // the frame that is also the cover
if (!process.argv.includes('--sound')) for (let i = 0; i < N; i++) if (!fs.existsSync(`${dir}/${String(i).padStart(4, '0')}.png`)) { console.error(`frame ${i} is missing in ${dir}`); process.exit(1); }
const ff = (args) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' }); if (r.status) process.exit(r.status); };
// a little grain keeps the dark gradients free of bands
const video = (file, rate) => ['-map', '0:v', '-map', '1:a', '-vf', `scale=out_color_matrix=bt709:out_range=tv,noise=c0s=${draft ? 0 : 3}:c0f=t,format=yuv420p`, '-c:v', 'libx264', '-profile:v', 'high', '-preset', draft ? 'veryfast' : 'slow', '-threads', '3', ...rate,
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'copy', '-movflags', '+faststart', '-t', String(DURATION), file];
const input = (aac) => ['-framerate', String(FPS), '-i', `${dir}/%04d.png`, '-i', aac];
const audio = async (rate) => { const f = `out/.${rate}.m4a`; console.log(report(path.basename(f), await encodeAac('out/music.wav', f, { bitrate: rate }))); return f; };
if (process.argv.includes('--sound')) {
  for (const [f, rate] of [[NAME, '320k'], [`${NAME}-web`, '192k']]) { const a = await audio(rate); ff(['-i', `out/${f}.mp4`, '-i', a, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', '-t', String(DURATION), `out/.${f}.mp4`]); fs.renameSync(`out/.${f}.mp4`, `out/${f}.mp4`); fs.rmSync(a); }
} else if (draft) { const a = await audio('192k'); ff([...input(a), ...video(`out/${NAME}-draft.mp4`, ['-crf', '20'])]); fs.rmSync(a); } else {
  const a = await audio('320k'); ff([...input(a), ...video(`out/${NAME}.mp4`, ['-crf', '15'])]); fs.rmSync(a);
  const w = await audio('192k'); ff([...input(w), ...video(`out/${NAME}-web.mp4`, ['-crf', '21', '-maxrate', '4M', '-bufsize', '8M'])]); fs.rmSync(w);
}
if (!draft && !process.argv.includes('--sound')) { fs.mkdirSync('out/covers', { recursive: true }); fs.copyFileSync(`${dir}/${String(COVER).padStart(4, '0')}.png`, `out/covers/${NAME}.png`); }
for (const f of fs.readdirSync('out').filter((x) => x.endsWith('.mp4'))) console.log(f, (fs.statSync(`out/${f}`).size / 1e6).toFixed(1), 'MB');
