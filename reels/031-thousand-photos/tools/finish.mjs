#!/usr/bin/env node
// Joins the rendered ranges (out/part-*.mp4) with the score: the master and the web file.
//   node tools/finish.mjs            out/fc-thousand-photos.mp4, out/fc-thousand-photos-web.mp4
//   node tools/finish.mjs --draft    out/fc-thousand-photos-draft.mp4 from out/draft-*.mp4
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { SLUG } from '../js/copy.mjs'; import { DURATION, FPS } from '../js/timeline.mjs'; import { encodeAac } from './aac.mjs';
process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..')); const draft = process.argv.includes('--draft'); const pre = draft ? 'draft-' : 'part-';
const ff = (...a) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' }); if (r.status) process.exit(1); };
const parts = fs.readdirSync('out').filter((f) => f.startsWith(pre) && f.endsWith('.mp4')).sort(); if (!parts.length) throw new Error('no parts');
fs.mkdirSync('.cache', { recursive: true }); fs.writeFileSync('.cache/parts.txt', parts.map((f) => `file '../out/${f}'`).join('\n'));
const TAG = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0', '-movflags', '+faststart', '-threads', '3']; const len = ['-frames:v', String(Math.round(DURATION * FPS))];
const src = ['-f', 'concat', '-safe', '0', '-i', '.cache/parts.txt'];
await encodeAac('out/music.wav', '.cache/music.m4a'); const mux = ['-i', '.cache/music.m4a', '-map', '0:v', '-map', '1:a', '-c:a', 'copy'];
const x264 = (crf, max) => ['-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-maxrate', max, '-bufsize', '24M', '-pix_fmt', 'yuv420p'];
const name = `out/${SLUG}${draft ? '-draft' : ''}`; ff(...src, ...mux, '-vf', 'noise=alls=2:allf=t,format=yuv420p', ...x264(draft ? 20 : 15, draft ? '14M' : '40M'), ...TAG, ...len, `${name}.mp4`);
if (!draft) ff(...src, ...mux, ...x264(20, '9M'), ...TAG, ...len, `${name}-web.mp4`);
for (const f of fs.readdirSync('out').filter((n) => n.startsWith(SLUG) && n.endsWith('.mp4'))) console.log(f, (fs.statSync(`out/${f}`).size / 1e6).toFixed(1), 'MB');
