#!/usr/bin/env node
// The page draws a frame on the GPU, reads the pixels back and posts them here; ffmpeg gets raw frames. No screenshots, no PNG files.
//   node tools/render.mjs still 0b 7.5b --scale .5 --spp 16      frames to out/still/ (times in seconds, or beats with b)
//   node tools/render.mjs sheet 0b 55b 40 --scale .2 [--cols 8] [--out out/sheet.png]
//   node tools/render.mjs strip 28.8b 12 [--cols 6]              12 frames in a row from beat 28.8
//   node tools/render.mjs strips 3b 6.5b --cols 12           one row of consecutive frames for every start
//   node tools/render.mjs film --draft                           half size, 8 samples a frame: out/<slug>-draft.mp4
//   node tools/render.mjs film [--spp 40] [--parts 4 --part 0]   full size; every part is a chunk in .cache/, "join" makes the film
//   node tools/render.mjs web                                    only the web copy again, from the joined chunks
//   node tools/render.mjs join                                   chunks + out/music.wav: master, web copy and cover
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { W as FW, H as FH, FPS, BEAT, DURATION, COVERS } from '../js/timeline.mjs'; import { SLUG } from '../js/copy.mjs'; import { encodeAac, loudness } from './aac.mjs';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))); const argv = process.argv.slice(2); const mode = argv.shift();
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv.splice(i, 2)[1]; }; const flag = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 && !!argv.splice(i, 1); };
if (!['still', 'sheet', 'strip', 'strips', 'film', 'join', 'web'].includes(mode)) { console.log('modes: still, sheet, strip, strips, film, join, web'); process.exit(1); }
const draft = flag('draft'); const scale = Number(opt('scale', mode === 'film' ? (draft ? 0.5 : 1) : mode === 'still' ? 0.5 : 0.2)); const spp = Number(opt('spp', mode === 'film' ? (draft ? 8 : 40) : mode === 'still' ? 16 : 8)); const cols = Number(opt('cols', 8)); const out = opt('out', null); const parts = Number(opt('parts', 1)); const part = Number(opt('part', 0)); const range = opt('range', null);
const W = Math.round(FW * scale / 2) * 2; const H = Math.round(FH * scale / 2) * 2; const T = (x) => (x.endsWith('b') ? Number(x.slice(0, -1)) * BEAT : Number(x)); const LAST = Math.round(DURATION * FPS); const CH = path.join(ROOT, '.cache', 'chunks'); fs.mkdirSync(CH, { recursive: true }); fs.mkdirSync(path.join(ROOT, 'out', 'still'), { recursive: true });
const run = (args) => new Promise((r, j) => { const p = spawn('ffmpeg', ['-v', 'error', '-y', ...args], { cwd: ROOT, stdio: ['ignore', 'inherit', 'inherit'] }); p.on('close', (c) => (c ? j(new Error(`ffmpeg ${c}`)) : r())); });
const BT = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];
/** The web copy: two passes at a fixed budget, so that it always stays under 15 MB. */
async function webCopy(pic) {
  const kbps = Math.floor((14.2e6 * 8) / DURATION / 1000) - 192; const m4a = path.join(CH, `${SLUG}-web.m4a`); const f = `out/${SLUG}-web.mp4`; await encodeAac(path.join(ROOT, 'out/music.wav'), m4a, { bitrate: '192k' });
  const v = ['-map', '0:v', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-b:v', `${kbps}k`, '-maxrate', '9M', '-bufsize', '14M', '-threads', '3', ...BT, '-passlogfile', path.join(CH, 'web')];
  await run(['-i', pic, ...v, '-pass', '1', '-an', '-t', String(DURATION), '-f', 'null', '-']); await run(['-i', pic, '-i', m4a, ...v, '-pass', '2', '-map', '1:a', '-c:a', 'copy', '-t', String(DURATION), '-movflags', '+faststart', f]);
  console.log(f, (fs.statSync(path.join(ROOT, f)).size / 1e6).toFixed(1), 'MB', JSON.stringify(await loudness(path.join(ROOT, f))));
}
if (mode === 'web') { await webCopy('.cache/chunks/picture.mkv'); process.exit(0); }
if (mode === 'join') {
  const list = fs.readdirSync(CH).filter((f) => /^c\d{4}-\d{4}\.mkv$/.test(f)).sort(); let at = 0; for (const f of list) { const [a, z] = f.slice(1, 10).split('-').map(Number); if (a !== at) throw new Error(`gap before ${f}`); at = z; } if (at !== LAST) throw new Error(`chunks end at ${at}, film at ${LAST}`);
  fs.writeFileSync(path.join(CH, 'list.txt'), list.map((f) => `file '${f}'`).join('\n')); const pic = '.cache/chunks/picture.mkv'; await run(['-f', 'concat', '-safe', '0', '-i', path.join(CH, 'list.txt'), '-c', 'copy', pic]); const wav = 'out/music.wav';
  for (const [name, crf, kb, extra] of [[SLUG, '14', '320k', []]]) { const m4a = path.join(CH, `${name}.m4a`); await encodeAac(path.join(ROOT, wav), m4a, { bitrate: kb }); await run(['-i', pic, '-i', m4a, '-map', '0:v', '-map', '1:a', '-vf', 'noise=c0s=2:c0f=t,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-crf', crf, ...extra, '-threads', '3', ...BT, '-c:a', 'copy', '-t', String(DURATION), '-movflags', '+faststart', `out/${name}.mp4`]); const f = `out/${name}.mp4`; console.log(f, (fs.statSync(path.join(ROOT, f)).size / 1e6).toFixed(1), 'MB', JSON.stringify(await loudness(path.join(ROOT, f)))); }
  await webCopy(pic);
  fs.mkdirSync(path.join(ROOT, 'out/covers'), { recursive: true }); for (const [i, t] of COVERS.entries()) await run(['-ss', String(t), '-i', `out/${SLUG}.mp4`, '-frames:v', '1', `out/covers/cover-${i + 1}.png`]); process.exit(0);
}
const waiting = new Map(); const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'); if (q.method === 'POST') { const c = []; q.on('data', (d) => c.push(d)); q.on('end', async () => { await waiting.get(u.searchParams.get('id'))?.(Buffer.concat(c)); r.end('ok'); }); return; }
  const p = path.join(ROOT, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)); if (!p.startsWith(ROOT)) { r.writeHead(403); r.end(); return; } fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(e ? '' : d); });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exe = [process.env.CHROME_PATH, 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'].find((p) => p && fs.existsSync(p)); const prof = path.join(ROOT, '.cache', `b-${process.pid}`); fs.mkdirSync(prof, { recursive: true });
const br = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
let ws; const pend = new Map(); let id = 0; const send = (method, params = {}) => new Promise((res, rej) => { if (ws.readyState !== 1) { rej(new Error('DevTools connection closed')); return; } const n = ++id; pend.set(n, [res, rej]); ws.send(JSON.stringify({ id: n, method, params })); });
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const close = async () => { try { await Promise.race([send('Browser.close'), sleep(1500)]); } catch { /* gone */ } await Promise.race([new Promise((r) => br.once('exit', r)), sleep(3000)]); try { br.kill(); } catch { /* gone */ } srv.close(); srv.closeAllConnections?.(); await sleep(300); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the profile is only a cache */ } };
const ff = (args) => { const p = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, ...args], { cwd: ROOT, stdio: ['pipe', 'inherit', 'inherit'] }); return { put: (b) => new Promise((r) => (p.stdin.write(b) ? r() : p.stdin.once('drain', r))), end: () => new Promise((r, j) => { p.on('close', (c) => (c ? j(new Error(`ffmpeg ${c}`)) : r())); p.stdin.end(); }) }; };
const TV = 'vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p';
try {
  let port; for (let i = 0; i < 400 && !port; i++) { try { port = Number(fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]); } catch { await sleep(50); } }
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); ws.onclose = () => { for (const [, z] of pend.values()) z(new Error('DevTools connection closed')); pend.clear(); };
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const [a, z] = pend.get(d.id) || []; pend.delete(d.id); if (d.error) z?.(new Error(d.error.message)); else a?.(d.result); } else if (d.method === 'Runtime.consoleAPICalled') console.log('[page]', d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 1800)); };
  await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/?w=${W}&h=${H}` });
  for (let i = 0; ; i++) { const s = await ev('window.__fail || (window.__ready ? "ok" : "")').catch(() => ''); if (s === 'ok') break; if (s) throw new Error(s); if (i > 900) throw new Error('page not ready'); await sleep(100); }
  const shot = (f) => ev(`shoot(${f}, ${spp}, 'v')`);
  if (mode === 'film') {
    let [a, z] = range ? range.split('-').map((x) => Math.round(T(x) * FPS)) : [Math.round((LAST * part) / parts), Math.round((LAST * (part + 1)) / parts)]; z = Math.min(z, LAST); const n4 = (n) => String(n).padStart(4, '0');
    const dst = draft ? out || `.cache/draft-${n4(a)}.mkv` : path.join(CH, `c${n4(a)}-${n4(z)}.mkv`); const v = ff(['-r', String(FPS), '-i', '-', '-vf', TV, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', draft ? '18' : '8', '-threads', '2', ...BT, `${dst}.part.mkv`]);
    waiting.set('v', (b) => v.put(b)); const t0 = Date.now(); for (let f = a; f < z; f++) { await shot(f); if ((f - a) % 60 === 59) console.log(`${f + 1 - a}/${z - a}  ${((Date.now() - t0) / (f + 1 - a) / 1000).toFixed(2)} s/frame`); } await v.end(); fs.renameSync(path.resolve(ROOT, `${dst}.part.mkv`), path.resolve(ROOT, dst)); console.log(`done ${dst} in ${Math.round((Date.now() - t0) / 1000)} s`);
    if (draft && a === 0 && z === LAST) { const wav = path.join(ROOT, 'out/music.wav'); const has = fs.existsSync(wav); if (has) await encodeAac(wav, path.join(ROOT, '.cache/draft.m4a'), { bitrate: '192k' }); await run(['-i', dst, ...(has ? ['-i', '.cache/draft.m4a', '-map', '0:v', '-map', '1:a', '-c:a', 'copy'] : []), '-c:v', 'copy', '-t', String(DURATION), '-movflags', '+faststart', `out/${SLUG}-draft.mp4`]); console.log(`out/${SLUG}-draft.mp4`); }
  } else {
    let fr; if (mode === 'sheet') { const [a, z, n] = [T(argv[0]), T(argv[1]), Number(argv[2])]; fr = Array.from({ length: n }, (_, i) => Math.round((a + ((z - a) * i) / n) * FPS)); } else if (mode === 'strip') { const a = Math.round(T(argv[0]) * FPS); fr = Array.from({ length: Number(argv[1] || 12) }, (_, i) => a + i); } else if (mode === 'strips') fr = argv.flatMap((x) => Array.from({ length: cols }, (_, i) => Math.round(T(x) * FPS) + i)); else fr = argv.map((x) => Math.round(T(x) * FPS));
    if (mode !== 'still') { const v = ff(['-r', '1', '-i', '-', '-vf', `vflip,tile=${cols}x${Math.ceil(fr.length / cols)}:padding=4:color=0x808080`, '-frames:v', '1', out || `out/${mode}.png`]); waiting.set('v', (b) => v.put(b)); let ms = 0; for (const f of fr) ms += await shot(f); await v.end(); console.log(`${mode}, ${Math.round(ms / fr.length)} ms a frame, frames ${fr.join(' ')}`); } else for (const f of fr) { const n = path.join(ROOT, 'out', 'still', `b${(f / FPS / BEAT).toFixed(1)}.png`); const v = ff(['-i', '-', '-vf', 'vflip', '-frames:v', '1', n]); waiting.set('v', (b) => v.put(b)); const ms = await shot(f); await v.end(); console.log(n, `${ms} ms`); }
  }
} catch (e) { console.error(String(e.stack || e).slice(0, 4000)); process.exitCode = 1; } finally { await close(); }
