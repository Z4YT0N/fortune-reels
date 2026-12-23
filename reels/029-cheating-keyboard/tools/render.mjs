// node tools/render.mjs still 7.5b 10b --scale .5 --spp 64      frames to out/still/*.png (times in seconds, or beats with b)
// node tools/render.mjs sheet 0b 46b 24 --scale .3              a contact sheet, out/sheet.png
// node tools/render.mjs boxes --scale .25                       out/qa/boxes.json, for the safe zone
// node tools/render.mjs film --spp 96 [--range 0-300] [--scale 1]   out/film.mp4 (picture only)
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { FPS, BEAT, DURATION, W as WIDTH, H as HEIGHT } from '../js/timeline.mjs';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))); const argv = process.argv.slice(2); const mode = argv.shift();
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); if (i < 0) return d; return argv.splice(i, 2)[1]; };
const scale = Number(opt('scale', mode === 'film' ? 1 : 0.5)); const spp = Number(opt('spp', 64)); const slices = Number(opt('slices', mode === 'film' ? 12 : 8)); const range = opt('range', null); const out = opt('out', null); const crf = opt('crf', '12');
const W = Math.round(WIDTH * scale); const H = Math.round(HEIGHT * scale); const T = (x) => (x.endsWith('b') ? Number(x.slice(0, -1)) * BEAT : Number(x));
if (!['still', 'sheet', 'film', 'boxes'].includes(mode)) { console.log('modes: still, sheet, film, boxes'); process.exit(1); }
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
const ff = (args) => { const p = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, ...args], { stdio: ['pipe', 'inherit', 'inherit'] }); return { put: (b) => new Promise((r) => (p.stdin.write(b) ? r() : p.stdin.once('drain', r))), end: () => new Promise((r, j) => { p.on('close', (c) => (c ? j(new Error(`ffmpeg ${c}`)) : r())); p.stdin.end(); }) }; };
try {
  let port; for (let i = 0; i < 300 && !port; i++) { try { port = Number(fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]); } catch { await sleep(50); } }
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); ws.onclose = () => { for (const [, z] of pend.values()) z(new Error('DevTools connection closed')); pend.clear(); };
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const [a, z] = pend.get(d.id) || []; pend.delete(d.id); if (d.error) z?.(new Error(d.error.message)); else a?.(d.result); } else if (d.method === 'Runtime.consoleAPICalled') console.log('[page]', d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 1500)); };
  await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/?scale=${scale}` });
  for (let i = 0; ; i++) { const s = await ev('window.__fail || (window.__ready ? "ok" : "")').catch(() => ''); if (s === 'ok') break; if (s) throw new Error(s); if (i > 900) throw new Error('page not ready'); await sleep(100); }
  const o = JSON.stringify({ spp, slices });
  if (mode === 'boxes') { // where every settled word is, ten times a second, for the safe zone check in qa.mjs
    const d = await ev(`(() => { const o = []; for (let t = 0; t < ${DURATION}; t += 0.1) for (const q of R.boxes(t)) o.push({ t: +t.toFixed(1), ...q }); return o; })()`); fs.mkdirSync(path.join(ROOT, 'out/qa'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'out/qa/boxes.json'), JSON.stringify(d)); console.log(`${d.length} boxes -> out/qa/boxes.json`);
  } else if (mode === 'film') {
    const last = Math.round(DURATION * FPS); const [a, z] = range ? range.split('-').map(Number) : [0, last]; const dst = out || 'out/film.mp4';
    const v = ff(['-r', String(FPS), '-i', '-', '-vf', 'vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-threads', '3', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(ROOT, dst)]);
    waiting.set('v', (b) => v.put(b)); const t0 = Date.now(); for (let f = a; f < z; f++) { await ev(`shoot(${f}, ${o}, 'v')`); if ((f - a) % 60 === 59) console.log(`${f + 1 - a}/${z - a}  ${((Date.now() - t0) / (f + 1 - a) / 1000).toFixed(2)} s/frame  left ${Math.round(((Date.now() - t0) / (f + 1 - a)) * (z - f - 1) / 1000)} s`); } await v.end(); console.log(`done ${dst} in ${Math.round((Date.now() - t0) / 1000)} s`);
  } else {
    let times; if (mode === 'sheet') { const [a, z, n] = [T(argv[0]), T(argv[1]), Number(argv[2])]; times = Array.from({ length: n }, (_, i) => a + ((z - a) * i) / n); } else times = argv.map(T);
    const dir = path.join(ROOT, 'out', 'still'); fs.mkdirSync(dir, { recursive: true });
    if (mode === 'sheet') { const cols = Number(process.env.COLS || 8); const v = ff(['-r', '1', '-i', '-', '-vf', `vflip,tile=${cols}x${Math.ceil(times.length / cols)}:padding=4:color=white`, '-frames:v', '1', path.join(ROOT, out || 'out/sheet.png')]); waiting.set('v', (b) => v.put(b)); let ms = 0; for (const t of times) ms += await ev(`shoot(${Math.round(t * FPS)}, ${o}, 'v')`); await v.end(); console.log(`sheet, ${Math.round(ms / times.length)} ms a frame`); } else for (const t of times) { const n = path.join(dir, `t${t.toFixed(2)}.png`); const v = ff(['-i', '-', '-vf', 'vflip', '-frames:v', '1', n]); waiting.set('v', (b) => v.put(b)); const ms = await ev(`shoot(${Math.round(t * FPS)}, ${o}, 'v')`); await v.end(); console.log(n, `${ms} ms`); }
  }
} catch (e) { console.error(String(e.stack || e).slice(0, 3000)); process.exitCode = 1; } finally { await close(); }
