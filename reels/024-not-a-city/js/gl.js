// The renderer. render(f) draws frame f from nothing but its number: N moments inside the shutter, each with its own light direction, lens position
// and pixel offset, are added up in float. That one trick gives soft shadows, depth of field, motion blur and clean edges.
import { FPS, DURATION, WIDTH, HEIGHT, CUE, b, logV } from './timeline.mjs';
import * as F from './film.mjs'; import * as G from './shaders.mjs'; import { COPY } from './copy.mjs';
const DEG = Math.PI / 180; const frac = (x) => x - Math.floor(x); const SHADOW = 2048;

export async function boot(canvas, scale = 1) {
  const W = Math.round(WIDTH * scale); const H = Math.round(HEIGHT * scale); canvas.width = W; canvas.height = H;
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl2');
  for (const x of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear']) if (!gl.getExtension(x)) throw new Error(`no ${x}`);
  await Promise.all(['500 80px Plex', '600 80px Plex', '700 80px Plex'].map((f) => document.fonts.load(f, 'هذي مدينة')));

  // programs
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(`${gl.getShaderInfoLog(o)}\n${s.slice(0, 300)}`); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u }; };
  const use = (P, v) => { gl.useProgram(P.p); set(P, v); }; const set = (P, v) => { for (const k in v) { const e = P.u[k]; if (!e) continue; const x = v[k]; switch (e[1]) { case gl.FLOAT: gl.uniform1f(e[0], x); break; case gl.FLOAT_VEC2: gl.uniform2f(e[0], x[0], x[1]); break; case gl.FLOAT_VEC3: gl.uniform3f(e[0], x[0], x[1], x[2]); break; case gl.FLOAT_VEC4: gl.uniform4f(e[0], x[0], x[1], x[2], x[3]); break; default: gl.uniform1i(e[0], x); } } };
  const cell = prog(G.CELL_VS, G.CELL_FS); const die = prog(G.DIE_VS, G.DIE_FS); const props = prog(G.PROP_VS, G.PROP_FS); const letter = prog(G.WORD_VS, G.WORD_FS); const car = prog(G.CAR_VS, G.CAR_FS); const glow = prog(G.GLOW_VS, G.GLOW_FS);
  const copy = prog(G.FULL_VS, G.COPY_FS); const down = prog(G.FULL_VS, G.DOWN_FS); const up = prog(G.FULL_VS, G.UP_FS); const post = prog(G.FULL_VS, G.POST_FS);

  // geometry
  const buf = (d, t = gl.ARRAY_BUFFER) => { const x = gl.createBuffer(); gl.bindBuffer(t, x); gl.bufferData(t, d, gl.STATIC_DRAW); return x; };
  const vao = (parts, index) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); for (const [d, layout, div] of parts) { buf(d); const stride = layout.reduce((s, [, n]) => s + n, 0) * 4; let o = 0; for (const [loc, n] of layout) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride, o); gl.vertexAttribDivisor(loc, div); o += n * 4; } } if (index) buf(index, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return v; };
  const box = []; for (const [n, u, v] of [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, 1]], [[0, 1, 0], [-1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]]) for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const p = [0, 1, 2].map((i) => n[i] + a * u[i] + c * v[i]); box.push(p[0], p[1], n[2] ? 1 : (p[2] + 1) / 2, ...n); }
  const BOX = new Float32Array(box); const INST = [[2, 4], [3, 4], [4, 4], [5, 4]]; const PN = [[0, 3], [1, 3]];
  const levels = [0, 1, 2, 3, 4].map((j) => { const L = F.levelCells(j, 72); return { ...L, vao: vao([[BOX, PN, 0], [L.data, INST, 1]]) }; });
  const tiles = []; for (let i = -13; i <= 13; i++) for (let k = -19; k <= 22; k++) { const p = F.planOf(i, k); tiles.push(i + F.OFFSET[4][0], k + F.OFFSET[4][1], p.l, p.r, p.t, p.b, p.s, p.n); }
  const dieV = vao([[BOX, PN, 0], [new Float32Array(tiles), [[2, 4], [3, 4]], 1]]); const dieN = tiles.length / 8;
  const round = (ring) => { const n = 7; const out = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= n; i++) { const a = (a0 + (90 * i) / n) * DEG; out.push([sx, sy, Math.cos(a), Math.sin(a)]); } const K = out.length; const rows = ring ? 7 : 4; const v = []; const ix = []; for (let r = 0; r < rows; r++) for (const c of out) v.push(...c, r); for (let r = 0; r < rows - 1; r++) for (let k = 0; k < K; k++) { const a = r * K + k; const c = r * K + ((k + 1) % K); ix.push(a, c, c + K, a, c + K, a + K); } if (!ring) { v.push(1, 1, 1, 0, 7); const m = rows * K; for (let k = 0; k < K; k++) ix.push((rows - 1) * K + k, (rows - 1) * K + ((k + 1) % K), m); } return { v: new Float32Array(v), ix: new Uint16Array(ix), n: ix.length }; };
  const solidM = round(false); const ringM = round(true); const propSet = (list, mesh) => ({ vao: vao([[mesh.v, [[0, 4], [1, 1]], 0], [new Float32Array(list), INST, 1]], mesh.ix), n: list.length / 16, ix: mesh.n });
  const B = F.board(); const board = propSet(B.solid, solidM); const frame = propSet(B.ring, ringM); const lid = propSet(B.lid, solidM); const roof = propSet(F.roofTop(), solidM);
  const QUAD = new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]); const quad = vao([[QUAD, [[0, 2]], 0]]); const cars = [0, 1, 2, 3, 4].map((j) => { const T = F.traffic(j, 40); return { vao: vao([[QUAD, [[0, 2]], 0], [T.data, [[1, 4], [2, 4]], 1]]), n: T.total }; }); const none = gl.createVertexArray();

  // the word atlas
  const EM = 300; const PADX = 40; const rowH = 500; const at = document.createElement('canvas'); at.width = 4096; at.height = 4096; const ax = at.getContext('2d'); ax.direction = 'rtl'; ax.textBaseline = 'alphabetic'; ax.fillStyle = '#fff'; const rects = []; { let x = 0; let y = 0; for (const { text } of F.TEXTS) { ax.font = `700 ${EM}px Plex`; const em = Math.min(EM, Math.floor((EM * 4000) / ax.measureText(text).width)); ax.font = `700 ${em}px Plex`; const m = ax.measureText(text); const w = Math.ceil(m.width) + 2 * PADX; if (x + w > 4096) { x = 0; y += rowH; } ax.textAlign = 'left'; ax.fillText(text, x + PADX, y + 335); rects.push({ u: [x / 4096, y / 4096, (x + w) / 4096, (y + rowH) / 4096], w: w / em / 2, h: rowH / em / 2 }); x += w; } if (y + rowH > 4096) throw new Error('atlas is full'); }
  const texOf = (src, mip = true) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; };
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const atlas = texOf(at);
  const mark = await svg('assets/logo/mark.svg'); const LOGO = [121, 24, 391, 54]; const logo = await svg('assets/logo/logo-white.svg', LOGO); /* the word only, cut from the logo file by its viewBox */ const uiC = document.createElement('canvas'); uiC.width = 900; uiC.height = 1916; const uiX = uiC.getContext('2d'); const uiT = texOf(uiC); let uiKey = '';
  const hudC = document.createElement('canvas'); hudC.width = W; hudC.height = H; const hx = hudC.getContext('2d'); const hudT = texOf(hudC, false);

  // targets
  const target = (w, h, fmt, depth) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (depth) { const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } return { t, f, w, h }; };
  const scene = target(W, H, gl.RGBA16F, true); const sum = target(W, H, gl.RGBA32F, false); const chain = []; for (let w = W >> 1, h = H >> 1, i = 0; i < 6; i++, w >>= 1, h >>= 1) chain.push(target(Math.max(2, w), Math.max(2, h), gl.RGBA16F, false));
  const shT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT32F, SHADOW, SHADOW); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); const shF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0); gl.drawBuffers([gl.NONE]);
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }; const full = () => { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  async function svg(url, crop) { let t = await (await fetch(url)).text(); if (crop) t = t.replace(/viewBox="[^"]*"/, `viewBox="${crop.join(' ')}" width="${crop[2] * 4}" height="${crop[3] * 4}"`); const i = new Image(); i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(t)}`; await i.decode(); return i; }

  // ---- one moment ---------------------------------------------------------------------------------------------------------------------------
  function draw(s, pass, common) {
    const { V, t } = s; const chip = s.yaw * DEG; const home = (s.yaw - F.YAW_TURN) * DEG; const cs = (a) => [Math.cos(a), Math.sin(a)]; const floorNm = (F.H0 * 48 + 0.022); const drop = -floorNm / V; const c = { ...common, uPass: pass, uTilt: cs(s.tilt * DEG), uShake: [0, s.shake], uShadow: 0, uDark: 1 };
    const sees = 2.6; // frame widths that can be in view
    const city = (j, unit, rot, off, o) => { const S = unit / V; const L = levels[j]; use(cell, { ...c, uS: S, uRot: cs(rot), uOff: [0, 0, off], uLevel: j, uBorn: o.born ?? 99, uOut: o.out ?? -9, uFlat: o.flat ?? 0, uReal: o.real ?? 0, uGlow: s.glow, uHush: 1, uRoof: j === 4 ? F.lerp(0.42, 0.85, F.P(t, 7.3, 7.9)) : 1 }) /* the last clap is darker: a long thin number stands over it */; gl.bindVertexArray(L.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, L.count(Math.min(72, sees / S + 3))); };
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // the chip's city, level by level
    for (let j = 0; j < 5; j++) { const born = CUE.fuse[j]; const out = CUE.fuse[j + 1] ?? 1e9; if (j && t < born) continue; if (t > out + 0.36) continue; if (j === 4 && t > CUE.stomp + 0.3) continue; city(j, F.PITCH[j], chip, drop, { born: j ? t - born : 99, out: j < 4 ? t - out : -9, flat: j === 4 ? Math.max(0, t - CUE.stomp + 0.05) : 0 }); }
    if (t > CUE.fuse[4] && V < 3e9) { use(die, { ...c, uS: F.PITCH[4] / V, uRot: cs(chip), uOff: [0, 0, drop], uFlat: Math.max(0, t - CUE.stomp + 0.05) }); gl.bindVertexArray(dieV); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, dieN); }
    const set3 = (P, list) => { for (const x of list) { gl.bindVertexArray(x.vao); gl.drawElementsInstanced(gl.TRIANGLES, x.ix, gl.UNSIGNED_SHORT, 0, x.n); } };
    if (t > CUE.fuse[4] && V < 3e10) { const p = { ...c, uS: 1e6 / V, uRot: cs(chip), uOff: [0, 0, drop], uT: t, uLid: 0, uHinge: [-34, 0, 0.05], uUI: 1, uHasUI: 0, uScreen: 0 }; use(props, p); set3(props, [board]); if (s.lidOn) { set(props, { uT: t }); set3(props, [frame]); set(props, { uLid: Math.max(0.0001, s.lidA * DEG), uHasUI: s.screen > 0 ? 1 : 0, uScreen: s.screen }); set3(props, [lid]); } }
    // home: the roof at 1 m = 1 m, or, at the other end, 1 m = 1 nm. Same call, same picture.
    const near = t < CUE.fuse[1]; if (near || t > b(24)) { const u = near ? 1 : 1e9; const rot = near ? chip : home; const grow = near ? 0 : 0; use(props, { ...c, uS: u / V, uRot: cs(rot), uOff: [0, 0, near ? drop + 0.022 / V : grow], uT: near ? 999 : t, uLid: 0, uHasUI: 0, uUI: 1 }); if (!near || t < CUE.fuse[1] - 0.12) set3(props, [roof]); if (!near) { const o = -floorNm * 1e9 / V; const cityV = { born: t - CUE.city, real: 1 }; city(0, 48e9, home, o, cityV); } }
    // words
    for (const w of s.words) { const r = rects[w.tex]; const stand = (w.lie ? 0 : s.tilt * 0.72) * DEG + w.rx * DEG; const a = w.turn * DEG; const n = pass === 1 ? 9 : 18; use(letter, { ...c, uLens: [0, 0], uRect: r.u, uSize: [r.w * w.h * w.k, r.h * w.h * w.k], uAt: [w.x * w.k, w.y * w.k, w.z * w.k], uAng: [Math.cos(stand), Math.sin(stand), Math.cos(a), Math.sin(a)], uOff: [0, 0, 0], uDeep: w.flat ? 0 : w.h * 0.16 * w.k, uLayers: w.flat ? 1 : n, uAtlas: 2, uInk: w.green ? [0, 0.708, 0.033] : w.ink ? [w.ink, w.ink, w.ink] : [0.87, 0.88, 0.88], uGlowInk: w.green ? 0.35 : 0.1 }); gl.bindVertexArray(quad); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, w.flat ? 1 : n); }
    if (pass === 1) return;
    // light that only adds
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    const run = (j, unit, rot, off, k) => { if (k <= 0) return; use(car, { ...c, uS: unit / V, uRot: cs(rot), uOff: [0, 0, off], uTime: t, uLoopT: DURATION, uCars: k * 2.6, uCarZ: 0.02 }); gl.bindVertexArray(cars[j].vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, cars[j].n); };
    for (let j = 0; j < 5; j++) { const born = CUE.fuse[j]; const out = CUE.fuse[j + 1] ?? CUE.stomp; if ((j && t < born) || t > out) continue; run(j, F.PITCH[j], chip, drop, (j ? F.sm(F.P(t, born + 0.1, born + 0.35)) : 1) * (1 - F.P(t, out - 0.18, out))); }
    if (t > b(33)) run(0, 48e9, home, -floorNm * 1e9 / V, F.sm(F.P(t, b(35.5), b(37))));
    if (s.glow > 0) { gl.disable(gl.DEPTH_TEST); use(glow, { ...c, uR: 0.2 + 0.18 * s.pulse, uAtG: [0, 0, 0.01], uCore: 900 / (1 + s.pulse * 3), uCol: [0.02, 0.9, 0.12].map((x) => x * s.glow * (0.5 + 1.1 * s.pulse)) }); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    gl.disable(gl.BLEND); gl.depthMask(true);
  }

  // ---- the phone's screen and the ruler --------------------------------------------------------------------------------------------------------
  function drawUI(s) {
    const key = s.line.map((x) => x.toFixed(3)).join(); if (key === uiKey) return; uiKey = key; const x = uiX; const [w, h] = [900, 1916]; x.fillStyle = '#121416'; x.fillRect(0, 0, w, h); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const g = x.createRadialGradient(w / 2, 1010, 20, w / 2, 1010, 760); g.addColorStop(0, 'rgba(0,106,57,.75)'); g.addColorStop(1, 'rgba(0,106,57,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    COPY.screen.forEach((q, i) => { const p = s.line[i]; if (p <= 0) return; x.save(); x.beginPath(); x.rect(0, 250 + i * 205, w, 215); x.clip(); x.font = `700 ${i ? 146 : 196}px Plex`; x.fillStyle = '#F0F1F2'; x.fillText(q, w / 2, 420 + i * 195 + (1 - p) * 230); x.restore(); });
    const m = 330; x.drawImage(mark, w / 2 - m / 2, 1010 - m / 2, m, m * (mark.height / mark.width)); const ww = 470; x.drawImage(logo, w / 2 - ww / 2, 1214, ww, (ww * LOGO[3]) / LOGO[2]); 
    bind(7, uiT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, uiC); gl.generateMipmap(gl.TEXTURE_2D);
  }
  const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫'); const num = (x) => AR(x < 9.95 ? x.toFixed(1).replace(/\.0$/, '') : Math.round(x));
  function drawHud(t) {
    const nm = 10 ** logV(t) * (800 / 1080); const U = COPY.units; let n; let u; let pre = ''; if (nm < 950) { n = num(nm); u = U.m; pre = U.nano; } else if (nm < 950e3) { n = num(nm / 1e3); u = U.um; } else if (nm < 10e6) { n = num(nm / 1e6); u = U.mm; } else if (nm < 950e6) { n = num(nm / 1e7); u = U.cm; } else { n = num(nm / 1e9); u = U.m; }
    const x = hx; x.setTransform(scale, 0, 0, scale, 0, 0); x.clearRect(0, 0, 1080, 1920); const y = 1424; const [l, r] = [140, 940];
    const g = x.createLinearGradient(0, 1170, 0, 1640); g.addColorStop(0, 'rgba(18,20,22,0)'); for (let i = 1; i <= 10; i++) { const u = i / 10; g.addColorStop(u * 0.34, `rgba(18,20,22,${(0.56 * u * u * (3 - 2 * u)).toFixed(3)})`); } g.addColorStop(0.55, 'rgba(18,20,22,.56)'); g.addColorStop(1, 'rgba(18,20,22,.3)'); x.fillStyle = g; x.fillRect(0, 1170, 1080, 750);
    x.fillStyle = '#F0F1F2'; x.fillRect(l, y - 3, r - l, 6); for (let i = 0; i <= 8; i++) { const h = i % 8 ? (i % 4 ? 14 : 22) : 44; x.fillRect(l + (i * (r - l)) / 8 - (i === 8 ? 6 : i ? 3 : 0), y + 3 - h, 6, h); }
    // number and unit, one line, right to left
    x.direction = 'rtl'; x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.font = '700 76px Plex'; const wn = x.measureText(n).width; x.font = '600 58px Plex'; const wp = pre ? x.measureText(pre).width : 0; const wu = x.measureText(u).width; const slide = pre ? F.outC(F.P(t, 0, 0.12)) : 0; const wide = wn + 20 + wp * (pre ? 1 : 0) + wu; let q = 540 + wide / 2; const by = 1362;
    x.font = '700 76px Plex'; x.fillStyle = '#F0F1F2'; x.fillText(n, q, by); q -= wn + 20; x.font = '600 58px Plex'; if (pre) { const k = F.P(t, 0.7, 1.1); const mix = (a, z) => Math.round(F.lerp(a, z, k)); x.fillStyle = `rgb(${mix(0, 240)},${mix(219, 241)},${mix(51, 242)})`; x.fillText(pre, q, by); q -= wp; x.fillStyle = '#F0F1F2'; } x.fillText(u, q, by); void slide;
    bind(6, hudT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, hudC);
  }

  // ---- one frame --------------------------------------------------------------------------------------------------------------------------------
  async function render(f, { spp = 48, shutter = 0.5 } = {}) {
    const t0 = f / FPS; gl.bindFramebuffer(gl.FRAMEBUFFER, sum.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); bind(0, shT); bind(1, uiT); bind(2, atlas); drawUI(F.state(t0)); bind(1, uiT);
    for (let i = 0; i < spp; i++) {
      const r = (n, o = 0) => frac(0.5 + o + (i + 1) * [0.7548776662466927, 0.5698402909980532, 0.6180339887498949, 0.8191725133961645, 0.6710436067037893, 0.5497004779019703, 0.4142135623730951][n]);
      const s = F.state(t0 + ((r(2) - 0.5) * shutter) / FPS); const key = i % 2 === 0; let L;
      if (key) { const a = r(0) * 2 * Math.PI; const q = Math.sqrt(r(1)) * 0.085; L = [-0.52 + q * Math.cos(a), 0.44 + q * Math.sin(a), 0.74]; } else { const a = r(0) * 2 * Math.PI; const q = Math.sqrt(r(1) * 0.86); L = [q * Math.cos(a), q * Math.sin(a), Math.sqrt(1 - q * q)]; }
      const n = Math.hypot(...L); L = L.map((x) => x / n); const la = r(5) * 2 * Math.PI; const lr = Math.sqrt(r(6)) * 0.013;
      const common = { uL: L, uKey: key ? 1 : 0, uJit: [((r(3) - 0.5) * 2.2) / W, ((r(4) - 0.5) * 2.2) / H], uLens: [lr * Math.cos(la), lr * Math.sin(la)] };
      gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT); bind(0, null); draw(s, 1, common); bind(0, shT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, scene.f); gl.viewport(0, 0, W, H); gl.clearColor(0.006, 0.007, 0.008, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); draw(s, 0, common);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sum.f); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); bind(3, scene.t); use(copy, { uTex: 3, uGain: 1 }); full(); gl.disable(gl.BLEND); if (i % 8 === 7) gl.flush();
    }
    // bloom
    let src = sum.t; let sw = W; let sh = H; chain.forEach((c, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, c.w, c.h); bind(3, src); use(i ? down : copy, i ? { uTex: 3, uPx: [0.5 / sw, 0.5 / sh], uCut: i === 1 ? 0.55 : 0 } : { uTex: 3, uGain: 1 / spp }); full(); src = c.t; sw = c.w; sh = c.h; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = chain.length - 1; i > 1; i--) { const d = chain[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); bind(3, chain[i].t); use(up, { uTex: 3, uPx: [1 / chain[i].w, 1 / chain[i].h], uGain: 0.8 }); full(); } gl.disable(gl.BLEND);
    drawHud(((t0 % DURATION) + DURATION) % DURATION); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); bind(3, sum.t); bind(4, chain[1].t); bind(5, hudT); use(post, { uTex: 3, uBloom: 4, uHud: 5, uN: spp, uSeed: f % Math.round(DURATION * FPS), uExpo: 1.25 }); full();
  }
  const px = new Uint8Array(W * H * 4); const pixels = () => { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); const e = gl.getError(); if (e) throw new Error(`gl error ${e}`); return px; };
  return { render, pixels, W, H };
}
