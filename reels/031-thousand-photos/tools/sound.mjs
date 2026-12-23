#!/usr/bin/env node
// Puts out/music.wav on the finished films and leaves the picture alone: the video stream is copied, and its hash must be
// the same before and after, or the old file stays.
//   node audio/score.mjs out/music.wav && node tools/sound.mjs
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
import { SLUG } from '../js/copy.mjs'; import { encodeAac } from './aac.mjs';

const hash = (file) => execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:v', '-c', 'copy', '-f', 'md5', '-'], { encoding: 'utf8' }).trim();
const m4a = 'out/music.tmp.m4a'; const a = await encodeAac('out/music.wav', m4a); console.log(`aac ${a.lufs} LUFS, ${a.tp} dBTP, gain ${a.gain} dB`);
for (const file of [`out/${SLUG}.mp4`, `out/${SLUG}-web.mp4`]) {
  const tmp = file.replace('.mp4', '.tmp.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-i', m4a, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', tmp]);
  const [was, is] = [hash(file), hash(tmp)]; if (was !== is) { fs.rmSync(tmp); throw new Error(`${file}: the picture changed (${was} / ${is})`); }
  fs.renameSync(tmp, file); console.log(`${file}  ${(fs.statSync(file).size / 1e6).toFixed(1)} MB  picture ${is}`);
}
fs.rmSync(m4a);
