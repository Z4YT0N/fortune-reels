#!/usr/bin/env node
// Puts a re-rendered range into the finished films without encoding the rest again. In each file the H.264 stream is cut
// after a P frame just before the range and at the first keyframe after it; only the frames between are encoded, with the
// settings of tools/finish.mjs. Everything else keeps its bits, and the sound is copied.
//   node tools/splice.mjs .cache/mid.mp4 145        (a lossless range from tools/gl-render.mjs --crf 0, and its first frame)
// Writes out/<name>.new.mp4 and out/<name>-web.new.mp4; check them, then rename.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
import { SLUG } from '../js/copy.mjs'; import { DURATION, FPS } from '../js/timeline.mjs';

const [mid, firstArg] = process.argv.slice(2); const first = Number(firstArg); const total = Math.round(DURATION * FPS);
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 });
const probe = (...a) => execFileSync('ffprobe', ['-v', 'error', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const packets = (f) => { const tb = Number(probe('-select_streams', 'v', '-show_entries', 'stream=time_base', '-of', 'csv=p=0', f).split('/')[1].replace(/\D/g, '')); return probe('-select_streams', 'v', '-show_entries', 'packet=pts,flags', '-of', 'csv=p=0', f).split(/\r?\n/).map((l) => { const [p, k] = l.split(','); return { f: Math.round((Number(p) / tb) * FPS), key: k.includes('K') }; }); };
const header = (f) => probe('-select_streams', 'v', '-show_entries', 'stream=extradata_hash', '-show_data_hash', 'md5', '-of', 'csv=p=0', f);
const count = packets(mid).length; const last = first + count; const master = `out/${SLUG}.mp4`;
// all three colour tags, written into the stream header: the encoder options alone leave two of them unknown after a filter
const BT709 = ['-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0'];
const TAG = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-threads', '3']; fs.mkdirSync('.cache', { recursive: true });

for (const [file, crf, max, grain] of [[master, 15, '40M', 'noise=alls=2:allf=t,'], [`out/${SLUG}-web.mp4`, 20, '9M', '']]) {
  const ps = packets(file); let a = 0; let top = -1; for (let i = 0; i < ps.length && i <= first; i++) { top = Math.max(top, ps[i].f); if (top === i && i < first) a = i + 1; } // the first a packets hold exactly the frames 0 to a - 1
  const z = Math.min(total, ...ps.filter((p) => p.key && p.f >= last).map((p) => p.f)); const [h, m, t] = ['head', 'new', 'tail'].map((n) => `.cache/${n}.mp4`);
  ff('-i', file, '-map', '0:v', '-c', 'copy', ...BT709, '-frames:v', String(a), h);
  // the frames around the range come from the master, the best picture there is
  const cut = [a < first && `[0:v]trim=start_frame=${a}:end_frame=${first},setpts=PTS-STARTPTS,format=yuv420p[p0]`, `[1:v]setpts=PTS-STARTPTS,${grain}format=yuv420p[p1]`, z > last && `[2:v]trim=start_frame=${last}:end_frame=${z},setpts=PTS-STARTPTS,format=yuv420p[p2]`].filter(Boolean); const names = cut.map((c) => c.slice(-4)).join('');
  ff('-i', master, '-i', mid, '-i', master, '-filter_complex', `${cut.join(';')};${names}concat=n=${cut.length}:v=1,settb=1/${FPS},setpts=N[v]`, '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-maxrate', max, '-bufsize', '24M', '-pix_fmt', 'yuv420p', ...TAG, ...BT709, '-r', String(FPS), '-frames:v', String(z - a), m);
  const list = [h, m]; if (z < total) { ff('-ss', (z / FPS).toFixed(6), '-i', file, '-map', '0:v', '-c', 'copy', ...BT709, t); list.push(t); }
  if (new Set(list.map(header)).size > 1) throw new Error(`${file}: the new part has other stream headers, it cannot be joined by copy`);
  const n = list.map((f) => packets(f).length); if (n.reduce((s, v) => s + v, 0) !== total) throw new Error(`${file}: ${n} frames, not ${total}`);
  fs.writeFileSync('.cache/list.txt', list.map((f) => `file '${f.slice(7)}'\nduration ${(packets(f).length / FPS).toFixed(6)}`).join('\n')); const out = file.replace('.mp4', '.new.mp4');
  ff('-f', 'concat', '-safe', '0', '-i', '.cache/list.txt', '-i', file, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-video_track_timescale', '15360', '-movflags', '+faststart', out);
  const o = packets(out).map((p) => p.f).sort((x, y) => x - y); if (o.length !== total || o.some((f, i) => f !== i)) throw new Error(`${out}: the frames are not 0 to ${total - 1} once each`);
  console.log(`${out}  kept 0-${a - 1} and ${z}-${total - 1}, encoded ${a}-${z - 1}  ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
}
