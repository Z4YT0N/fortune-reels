#!/usr/bin/env node
// Puts a finished mix on a finished picture. The video stream is copied, never encoded again, and its hash is
// compared before and after; the target is only replaced when the two are equal.
//   node tools/lay-sound.mjs <picture.mp4> <mix.wav> <target.mp4> [--bitrate 256k]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { encodeAac, loudness, report } from './aac.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--bitrate');
const bitrate = at < 0 ? '256k' : args.splice(at, 2)[1];
const [picture, mix, target] = args;
if (!target) { console.error('usage: node tools/lay-sound.mjs <picture.mp4> <mix.wav> <target.mp4> [--bitrate 256k]'); process.exit(1); }

const ff = (a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { encoding: 'utf8' }).trim();
const hash = (f) => ff(['-i', f, '-map', '0:v:0', '-c', 'copy', '-f', 'md5', '-']);
const m4a = `${target}.tmp.m4a`, tmp = `${target}.tmp.mp4`;
try {
  const before = hash(picture);
  const { gain } = await encodeAac(mix, m4a, { bitrate });
  ff(['-i', picture, '-i', m4a, '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-movflags', '+faststart', tmp]);
  if (hash(tmp) !== before) throw new Error('the picture changed, target left alone');
  fs.renameSync(tmp, target);
  console.log(`${report(target, { ...await loudness(target), gain })}, ${(fs.statSync(target).size / 1e6).toFixed(2)} MB, picture ${before}`);
} finally { for (const f of [m4a, tmp]) fs.rmSync(f, { force: true }); }
