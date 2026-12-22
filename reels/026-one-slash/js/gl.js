// The renderer. Plain triangles, drawn many times: every sample gets its own moment inside the shutter, its own point on
// the lens, its own point on the lamp and its own direction of sky. The mean of all of them has motion blur, depth of
// field, soft shadows and real occlusion between eighty thousand dominoes, and costs a fraction of a path tracer.
import { E, A, G0, ROWS, DOM, FIELD, angles, camera, count, ahead, hash, clamp, lerp, P, smooth, smoother, outCubic, story, rewound } from './world.mjs';
import { CUE, W, H, FPS, BEAT } from './timeline.mjs';

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const hex = (s) => [1, 3, 5].map((i) => lin(parseInt(s.slice(i, i + 2), 16) / 255));
const NIGHT = hex('#121416'); const PAPER = hex('#f0f1f2'); const GREEN = hex('#00db33');

// ---- small vectors ----------------------------------------------------------------------------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }; const mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const view = (eye, r, u, f) => new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]);

// ---- shaders ------------------------------------------------------------------------------------------------------------
const BOXV = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 aS; layout(location=1) in vec3 aN; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB;
uniform mat4 uVP; uniform sampler2D uAng; uniform float uOneOn; uniform vec4 uOne, uOneB; uniform vec3 uSize; uniform float uBev, uSink; uniform mat4 uCam; uniform vec2 uHalf, uSmear; uniform float uStill;
out vec3 vP, vN, vL, vF; flat out vec4 vI; out vec3 vQ; flat out float vThin;
float ang(float q){ q = max(q, 0.); float i = floor(q); return mix(texelFetch(uAng, ivec2(int(i), 0), 0).r, texelFetch(uAng, ivec2(int(i) + 1, 0), 0).r, q - i); }
void main(){
  vec4 a = uOneOn > .5 ? vec4(uOne.xy, 0., .5) : iA; vec4 b = uOneOn > .5 ? uOneB : iB;
  vThin = 0.; vec2 still = vec2(0.);
  if (uOneOn < .5) { // far rows: each drawing moves them by a part of one row, so rows too thin for the screen average out instead of making rings
    vec4 o = uCam * vec4(a.x, .5, a.y, 1.); vec4 r = uCam * vec4(a.x + ${DOM.pitch.toFixed(3)}, .5, a.y, 1.); vec4 s = uCam * vec4(a.x, .5, a.y + ${DOM.across.toFixed(3)}, 1.);
    if (min(o.w, min(r.w, s.w)) > .05) { vec2 c = o.xy / o.w * uHalf; vec2 thin = 1. - smoothstep(vec2(9., 12.), vec2(22., 36.), vec2(length(r.xy / r.w * uHalf - c), length(s.xy / s.w * uHalf - c))); vThin = thin.x * step(.0001, abs(uSmear.x)); still = smoothstep(.7, 1., thin.yx) * step(.0001, abs(uSmear.x)) * uStill; a.xy += uSmear * thin * vec2(${DOM.pitch.toFixed(3)}, ${DOM.across.toFixed(3)}); }
  }
  float th = uOneOn > .5 ? uOne.z : ang(a.z);
  vec3 hs = uSize * .5; vec3 p = aS * (hs - uBev * (1. - abs(aN))); vL = p; p += vec3(-hs.x, hs.y, 0.); vQ = p;
  float c = cos(th), s = sin(th); vec3 n = aN;
  vP = vec3(a.x + p.x * c + p.y * s, p.y * c - p.x * s - uSink, a.y + p.z); vN = vec3(n.x * c + n.y * s, n.y * c - n.x * s, n.z); vF = aN; vI = vec4(b.xyz, a.w); vI.w = b.w;
  gl_Position = uVP * vec4(vP, 1.); if (still.x + still.y > 0.) gl_Position.xy = mix(gl_Position.xy, (uCam * vec4(vP, 1.)).xy, still); // the shift of the rows is their only jitter: a second one would beat against it
}`;
const LIGHT = `
uniform vec3 uL1, uC1, uL2, uC2, uAmb, uEye, uBg; uniform mat4 uM1, uM2; uniform highp sampler2DShadow uS1, uS2; uniform vec2 uFog; uniform float uFlat, uB1, uB2; float gThin = 0.;
float sh(highp sampler2DShadow m, mat4 M, vec3 p, float b){ vec3 q = (M * vec4(p, 1.)).xyz * .5 + .5; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1. || q.z > 1.) return 1.; return texture(m, vec3(q.xy, q.z - b)); }
vec3 sky(vec3 d){ float t = smoothstep(-.1, 1., d.y); vec3 c = mix(vec3(.02), vec3(.20), t); c += vec3(1.5) * smoothstep(.80, .93, dot(d, normalize(vec3(-.55, .75, .35)))); c += vec3(.8) * smoothstep(.90, .97, dot(d, normalize(vec3(.5, .55, .75)))); return c; }
vec3 lit(vec3 p, vec3 N, vec3 alb, float rough, float f0, vec3 em){
  vec3 V = normalize(uEye - p); vec3 pn = p + N * uB1; float n1 = max(dot(N, uL1), 0.); float v1 = n1 > 0. ? sh(uS1, uM1, pn, 0.) : 0.; vec3 pm = p + N * uB2; float n2 = max(dot(N, uL2), 0.); float v2 = n2 > 0. ? sh(uS2, uM2, pm, 0.) : 0.; v2 = mix(v2, .12 + .8 * smoothstep(0., .8, N.y), gThin); // thin rows: the mean sky, not a shadow map too coarse for them
  vec3 c = alb * (uC1 * n1 * v1 + mix(uC2 * n2 * v2, vec3(.275, .284, .287) * v2, gThin) + uAmb * (.65 - .35 * N.y));
  vec3 h = normalize(V + uL1); float a = rough * rough; float nh = max(dot(N, h), 0.); float D = a * a / (3.14159 * pow(nh * nh * (a * a - 1.) + 1., 2.)); float nv = max(dot(N, V), .05); float k = a * .5; float G = 1. / ((n1 * (1. - k) + k) * (nv * (1. - k) + k)) * .25; float F = f0 + (1. - f0) * pow(1. - max(dot(h, V), 0.), 5.);
  c += uC1 * min(D * G * F, 6.) * n1 * v1;
  vec3 R = reflect(-V, N); float Fr = f0 + (max(1. - rough, f0) - f0) * pow(1. - nv, 5.); c += sky(R) * Fr * mix(1., .25, rough) * (.4 + .6 * v2);
  c += em; float d = distance(uEye, p); return mix(c, uBg, smoothstep(uFog.x, uFog.y, d));
}`;
const BOXF = `#version 300 es
precision highp float; precision highp sampler2D;
in vec3 vP, vN, vL, vF, vQ; flat in vec4 vI; flat in float vThin; uniform vec3 uSize; uniform sampler2D uTex, uTexB; uniform float uKind; uniform vec3 uPaper, uGreen, uInk, uBody, uBodyFar, uBase; uniform float uGloss; out vec4 o;
${LIGHT}
void main(){
  if (vP.y < -.012) discard; gThin = vThin; vec3 N = normalize(vN); vec3 f = normalize(vF); vec3 alb = mix(uBodyFar, uBody, vI.w); vec3 em = vec3(0.); float rough = .5, f0 = .04;
  vec2 uv = vec2(.5 - vL.z / uSize.z, .5 - vL.y / uSize.y); // as seen from ahead: right is -z, down is -y
  if (uKind > 1.5) { alb = uGreen; rough = .22; f0 = .05; em = uGreen * .18; }
  else if (uKind > .5) { rough = .34; if (f.x > .7) alb = texture(uTex, uv).rgb; else if (f.x < -.7) { alb = texture(uTexB, vec2(uv.x, 1. - uv.y)).rgb; rough = .6; } else alb = uInk * 2.2; }
  else if (f.x > .7) { float k = vI.z; vec2 q = vec2(mod(k, 4.), floor(k / 4.)); alb = k < -.5 ? uInk * 2.2 : texture(uTex, (q + clamp(uv, .01, .99)) / 4.).rgb; }
  else if (f.x < -.7) { float t = texture(uTex, (vec2(0., 2.) + clamp(vec2(uv.x, 1. - uv.y), .01, .99)) / 4.).r; vec3 mark = mix(uInk, uPaper, mix(1., t, vI.z > -.5 ? 1. : .0)); alb = mix(mark, vI.y > .5 ? uGreen : uInk, vI.x); rough = .8; f0 = .02; if (vI.y > .5) em = uGreen * .12 * vI.x; }
  vec3 c = lit(vP, N, alb, rough, f0, em); o = vec4(mix(c, uKind > 1.5 ? uGreen : uBody, uFlat * .94), 1.);
}`;
const FLOORV = `#version 300 es
layout(location=0) in vec2 aP; uniform mat4 uVP; uniform vec4 uAt; out vec3 vP; void main(){ vP = vec3(uAt.x + aP.x * uAt.z, 0., uAt.y + aP.y * uAt.z); gl_Position = uVP * vec4(vP, 1.); }`;
const FLOORF = `#version 300 es
precision highp float; in vec3 vP; uniform vec3 uCol; out vec4 o;
${LIGHT}
void main(){ vec3 c = lit(vP, vec3(0., 1., 0.), uCol, .8, .012, vec3(0.)); o = vec4(mix(c, uBg, uFlat), 1.); }`;
const WORDV = `#version 300 es
precision highp float; layout(location=0) in vec2 aP; uniform mat4 uVP, uW; uniform vec2 uWH; uniform float uDep, uNs; uniform vec4 uUV; out vec2 vT; out vec3 vP; flat out float vZ; flat out mat3 vR;
void main(){ float k = float(gl_InstanceID) / (uNs - 1.) * 2. - 1.; vZ = k; vec4 q = uW * vec4(aP * uWH, k * uDep * .5, 1.); vP = q.xyz; vR = mat3(uW); vT = uUV.xy + vec2(aP.x + .5, .5 - aP.y) * uUV.zw; gl_Position = uVP * q; }`;
const WORDF = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 vT; in vec3 vP; flat in float vZ; flat in mat3 vR; uniform sampler2D uSdf; uniform float uPx, uBevW, uDep, uNs; uniform vec3 uAlb, uEm; uniform vec2 uTexel; uniform float uGloss2; out vec4 o;
${LIGHT}
void main(){
  if (vP.y < -.012) discard; float d = texture(uSdf, vT).r * uPx; float e = (1. - abs(vZ)) * uDep * .5; float a = clamp(1. - e / uBevW, 0., 1.); float ins = uBevW * (1. - sqrt(max(1. - a * a, 0.))); if (d < ins) discard;
  vec2 g = vec2(texture(uSdf, vT + vec2(uTexel.x * 1.5, 0.)).r - texture(uSdf, vT - vec2(uTexel.x * 1.5, 0.)).r, texture(uSdf, vT - vec2(0., uTexel.y * 1.5)).r - texture(uSdf, vT + vec2(0., uTexel.y * 1.5)).r); vec2 s = -g / max(length(g), 1e-4);
  bool cap = abs(vZ) > .999; float r = clamp(1. - d / uBevW, 0., 1.); vec3 n = cap ? normalize(vec3(s * r * .9, sign(vZ) * sqrt(max(1. - r * r * .81, .05)))) : normalize(vec3(s * sqrt(max(1. - a * a, 0.02)), a * sign(vZ)));
  o = vec4(mix(lit(vP, normalize(vR * n), uAlb, uGloss2, .045, uEm), uAlb, uFlat * .94), 1.);
}`;
const RIBV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aQ; uniform mat4 uVP; out vec3 vP, vN; void main(){ vP = aP; vN = aQ; gl_Position = uVP * vec4(aP, 1.); }`;
const RIBF = `#version 300 es
precision highp float; in vec3 vP, vN; uniform vec3 uAlb; out vec4 o;
${LIGHT}
void main(){ o = vec4(mix(lit(vP, normalize(vN), uAlb, .22, .05, uAlb * .18), uAlb, uFlat * .8), 1.); }`;
const NONE = `#version 300 es
precision mediump float; void main(){}`;
const WORDS0 = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 vT; flat in float vZ; uniform sampler2D uSdf; void main(){ if (texture(uSdf, vT).r < 0.) discard; }`;
const FULL = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const ADD = `#version 300 es
precision highp float; uniform sampler2D uT; uniform float uK; out vec4 o; void main(){ o = vec4(min(texelFetch(uT, ivec2(gl_FragCoord.xy), 0).rgb, vec3(3.)) * uK, 1.); }`;
const OUT = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uRes; out vec4 o;
vec3 s(vec3 x){ return mix(x * 12.92, 1.055 * pow(max(x, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, x)); }
void main(){ vec3 c = texelFetch(uT, ivec2(gl_FragCoord.xy), 0).rgb; vec3 k = .72 + .26 * (1. - exp(-(c - .72) / .26)); c = mix(c, k, step(.72, c)); vec2 q = gl_FragCoord.xy / uRes - .5; c *= 1. - .16 * dot(q, q); float h = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); o = vec4(s(c) + (h - .5) / 200., 1.); }` /* a still grain of half a level: no bands in the dark */;

export function renderer(canvas, art, o = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', alpha: false });
  if (!gl) throw new Error('no WebGL2'); if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets'); gl.getExtension('OES_texture_float_linear'); const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const dbg = gl.getExtension('WEBGL_debug_renderer_info'); console.log('gpu', dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '?');
  const RW = canvas.width; const RH = canvas.height;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q) + '\n' + s.split('\n').slice(0, 4).join('\n')); gl.attachShader(p, q); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
  const box = prog(BOXV, BOXF); const boxS = prog(BOXV, NONE); const floor = prog(FLOORV, FLOORF); const word = prog(WORDV, WORDF); const wordS = prog(WORDV, WORDS0); const rib = prog(RIBV, RIBF); const ribS = prog(RIBV, NONE); const add = prog(FULL, ADD); const fin = prog(FULL, OUT);

  // ---- meshes ----
  const V = []; const vid = new Map(); for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const x of [-1, 1]) for (const y of [-1, 1]) { const c = [0, 0, 0]; c[a] = s; c[(a + 1) % 3] = x; c[(a + 2) % 3] = y; const n = [0, 0, 0]; n[a] = s; vid.set(`${a}|${c}`, V.length / 6); V.push(...c, ...n); }
  const I6 = []; const tri = (p, q, r) => { const g = (i) => V.slice(i * 6, i * 6 + 3); const nn = (i) => V.slice(i * 6 + 3, i * 6 + 6); const b = 0.2; const pos = (i) => { const c = g(i); const n = nn(i); return c.map((v, k) => v * (1 - b * (1 - Math.abs(n[k])))); }; const N = cross(sub(pos(q), pos(p)), sub(pos(r), pos(p))); const m = nn(p).map((v, k) => v + nn(q)[k] + nn(r)[k]); I6.push(...(dot(N, m) >= 0 ? [p, q, r] : [p, r, q])); };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const id = (x, y) => { const c = [0, 0, 0]; c[a] = s; c[(a + 1) % 3] = x; c[(a + 2) % 3] = y; return vid.get(`${a}|${c}`); }; tri(id(-1, -1), id(1, -1), id(1, 1)); tri(id(-1, -1), id(1, 1), id(-1, 1)); }
  const LO = I6.length;
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3; const c = (a + 2) % 3; for (const sa of [-1, 1]) for (const sb of [-1, 1]) { const v = (ax, sc) => { const q = [0, 0, 0]; q[a] = sa; q[b] = sb; q[c] = sc; return vid.get(`${ax}|${q}`); }; tri(v(a, -1), v(b, -1), v(b, 1)); tri(v(a, -1), v(b, 1), v(a, 1)); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(vid.get(`0|${[x, y, z]}`), vid.get(`1|${[x, y, z]}`), vid.get(`2|${[x, y, z]}`));
  const HI = I6.length; const buf = (t, d, u = gl.STATIC_DRAW) => { const q = gl.createBuffer(); gl.bindBuffer(t, q); gl.bufferData(t, d, u); return q; };
  const vb = buf(gl.ARRAY_BUFFER, new Float32Array(V)); const ib = buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I6));

  // ---- the field ----
  const N0 = []; const start = [0]; const zmax = [0]; for (let r = 1; r <= ROWS; r++) { const n = count(r); start.push(N0.length / 8); zmax.push((n / 2) * DOM.across); for (let j = 0; j < n; j++) { const c = j - (n - 1) / 2; const s = c * DOM.across; const x = E[r].x; const [cov, gr] = art.F.at(s, x - DOM.d); N0.push(x, -s, Math.max(0.0001, r - ahead(r, c)), hash(r * 57 + j), cov, gr > 0.5 ? 1 : 0, r < 46 ? Math.floor(hash(r * 13 + j * 7) * 8) : -1, 1 - smooth(P(r, 5, 26))); } } start.push(N0.length / 8);
  const inst = buf(gl.ARRAY_BUFFER, new Float32Array(N0)); console.log(`field: ${ROWS} rows, ${N0.length / 8} dominoes, last row struck at beat ${A[ROWS].toFixed(2)}`);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.enableVertexAttribArray(2); gl.enableVertexAttribArray(3); gl.vertexAttribDivisor(2, 1); gl.vertexAttribDivisor(3, 1);
  const from = (i) => { gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, i * 32); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 32, i * 32 + 16); };
  const qb = buf(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5])); const qv = gl.createVertexArray(); gl.bindVertexArray(qv); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const rb = gl.createBuffer(); const rv = gl.createVertexArray(); gl.bindVertexArray(rv); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); const ev = gl.createVertexArray(); gl.bindVertexArray(null);

  // ---- textures and targets ----
  const tex = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); f(); return t; }; const par = (mi, ma, w = gl.CLAMP_TO_EDGE) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mi); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, ma); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); };
  const pic = (c) => tex(() => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); par(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); });
  const tCards = pic(art.cards); const tFront = pic(art.giant.front); const tBack = pic(art.giant.back);
  const tSdf = tex(() => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, art.AW, art.AH, 0, gl.RED, gl.FLOAT, art.atlas); par(gl.LINEAR, gl.LINEAR); });
  const NA = E.length + 2; const angData = new Float32Array(NA); const tAng = tex(() => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, NA, 1, 0, gl.RED, gl.FLOAT, null); par(gl.NEAREST, gl.NEAREST); });
  const target = (w, h, fmt, depth) => { const t = tex(() => { gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h); par(gl.NEAREST, gl.NEAREST); }); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); } return { t, f, w, h }; };
  const shadow = (n) => { const t = tex(() => { gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT32F, n, n); par(gl.LINEAR, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); return { t, f, n }; };
  const scene = target(RW, RH, gl.RGBA16F, true); const acc = target(RW, RH, gl.getExtension('EXT_float_blend') ? gl.RGBA32F : gl.RGBA16F, false); /* half floats round every addition the same way, which draws rings on smooth light */ const s1 = shadow(o.sm || 4096); const s2 = shadow((o.sm || 4096) / 2);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);

  // ---- words: where each one is at beat q (film time) and story beat u -----------------------------------------------------------------------
  const mat = (x, y, z, rx, rz, s = 1) => { const c = Math.cos(rx); const n = Math.sin(rx); const a = Math.cos(rz) * s; const b = Math.sin(rz) * s; return new Float32Array([a, b * c, b * n, 0, -b, a * c, a * n, 0, 0, -n * s, c * s, 0, x, y, z, 1]); };
  function wordAt(w, q, u) { // the wave takes the floor from under it: it slides off and lands on its back in front of the bars
    const up = 2 - w.line; const u0 = 3.5 + 0.24 * up + 0.42 * clamp((w.x + 0.4) / 2.1); const dur = 0.95 + 0.12 * up; const p = P(u, u0, u0 + dur); const zE = 1.9 + 0.95 * up + 0.4 * hash(w.x * 9.1); const land = u - u0 - dur; const bn = land > 0 ? 0.09 * Math.exp(-land * 6) * Math.abs(Math.sin(land * 9)) : 0;
    const y = lerp(w.y, 0.09, p ** 2.1) + bn; const rx = -(Math.PI / 2) * smooth(P(p, 0.04, 0.96)); const rz = (hash(w.x * 3.3 + 2) - 0.5) * 0.5 * p * p; return { x: w.x + (hash(w.x * 5.7) - 0.35) * 0.7 * p, y, z: zE * p ** 1.35, rx, rz };
  }
  const hinge = (w, a) => ({ x: w.x, y: w.foot + (w.y - w.foot) * Math.cos(a), z: -(w.y - w.foot) * Math.sin(a), rx: -a, rz: 0 }); // turns on its own foot
  const LOGOY = 0; const mk = art.logo; const LX = 0.655; const lowest = Math.min(...mk.letters.map((l) => l.y - l.h / 2)); const LY = LOGOY - Math.min(lowest, mk.mark.y - mk.mark.h / 2);
  mk.letters.forEach((l, i) => { l.X = LX + l.x; l.Y = LY + l.y; l.foot = l.Y - l.h / 2; l.i = i; }); mk.mark.X = LX + mk.mark.x; mk.mark.Y = LY + mk.mark.y;

  // ---- the slash curls into the mark along the mark's own middle line ------------------------------------------------------------------
  const RAW = [[255, 217], [318, 122], [329, 48], [272, 19], [193, 41], [180, 85], [185, 127], [179, 193], [126, 189], [78, 177], [30, 212], [19, 264], [61, 331], [96, 334], [170, 295], [236, 238], [282, 236], [327, 285], [392, 330], [469, 317], [492, 239], [459, 184], [408, 181], [355, 202], [282, 272], [236, 350], [231, 408], [257, 478]];
  const NP = 150; const midline = (() => { const m = mk.mark; const q = RAW.map(([x, y]) => [m.X + (x / 512 - 0.5) * m.w, m.Y + (0.5 - y / 484.86) * m.h]); const d = []; for (let i = 0; i < q.length - 1; i++) { const p = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(q.length - 1, i + 2)]]; for (let k = 0; k < 24; k++) { const t = k / 24; d.push([0, 1].map((a) => 0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t ** 3))); } } d.push(q[q.length - 1]); const L = [0]; for (let i = 1; i < d.length; i++) L.push(L[i - 1] + Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1])); const out = []; let j = 0; for (let i = 0; i < NP; i++) { const s = (i / (NP - 1)) * L[L.length - 1]; while (j < L.length - 2 && L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j] || 1); out.push([lerp(d[j][0], d[j + 1][0], t), lerp(d[j][1], d[j + 1][1], t)]); } out.len = L[L.length - 1]; return out.reverse(); })();
  midline.len = midline.len || (() => { let s = 0; for (let i = 1; i < NP; i++) s += Math.hypot(midline[i][0] - midline[i - 1][0], midline[i][1] - midline[i - 1][1]); return s; })();
  const turnOf = (q) => { const a = []; for (let i = 0; i < NP - 1; i++) { let t = Math.atan2(q[i + 1][1] - q[i][1], q[i + 1][0] - q[i][0]); if (i) while (t - a[i - 1] > Math.PI) t -= 2 * Math.PI; if (i) while (t - a[i - 1] < -Math.PI) t += 2 * Math.PI; a.push(t); } return a; }; const TM = turnOf(midline);
  const ribbonData = new Float32Array((NP - 1) * 4 * 6 * 6 + 72);
  function ribbon(q, th) { // bends like a spring: the direction of every piece turns from the bar's to the mark's
    const p = P(q, CUE.curl, CUE.word + 0.1); const th0 = Math.PI / 2 - th; const e = 1 - (1 - p ** 1.5) ** 2.4; const wob = Math.sin(p * 9) * (1 - p) ** 2 * p * 0.9; const len = lerp(1, midline.len, smooth(p)); const wid = lerp(DOM.d, mk.mark.w * 0.0735, smoother(P(p, 0, 0.5))) * (1 - 0.4 * P(q, CUE.word + 0.1, CUE.word + 0.25)); const dep = lerp(DOM.w, 0.1, smoother(P(p, 0, 0.5)));
    const pts = []; let x = 0; let y = 0; const st = len / (NP - 1); const base = TM[0]; for (let i = 0; i < NP; i++) { pts.push([x, y]); if (i < NP - 1) { const s = i / (NP - 2); const k = smoother(clamp(e * 1.35 - 0.35 * (1 - s))); const a = lerp(th0, TM[i] + (base - base), k) + wob * (s - 0.3); x += Math.cos(a) * st; y += Math.sin(a) * st; } }
    // where it hangs: from its foot on the floor to the centre of the mark
    const c0 = [pts[0][0], pts[0][1]]; let mx = 0; let my = 0; let tx = 0; let ty = 0; for (let i = 0; i < NP; i++) { mx += pts[i][0] / NP; my += pts[i][1] / NP; tx += midline[i][0] / NP; ty += midline[i][1] / NP; } const foot = [-DOM.d * 0.5 * Math.cos(th), DOM.d * 0.5 * Math.sin(th)]; const lift = smoother(P(p, 0.02, 0.8)); const ox = lerp(foot[0] - c0[0], tx - mx, lift); const oy = lerp(foot[1] - c0[1], ty - my, lift) + 0.34 * Math.sin(Math.PI * clamp(p * 1.05)) * (1 - p);
    let n = 0; const D = ribbonData; const put = (a, nn) => { D[n++] = a[0]; D[n++] = a[1]; D[n++] = a[2]; D[n++] = nn[0]; D[n++] = nn[1]; D[n++] = nn[2]; }; const quad = (a, b, c, d, nn) => { put(a, nn); put(b, nn); put(c, nn); put(a, nn); put(c, nn); put(d, nn); };
    const nrm = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)]; const b = pts[Math.min(NP - 1, i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); const w = wid / 2; const z = dep / 2; const at = (i, s, zz) => [pts[i][0] + ox + nrm[i][0] * w * s, pts[i][1] + oy + nrm[i][1] * w * s, zz];
    for (let i = 0; i < NP - 1; i++) { const j = i + 1; quad(at(i, -1, z), at(j, -1, z), at(j, 1, z), at(i, 1, z), [0, 0, 1]); quad(at(i, 1, -z), at(j, 1, -z), at(j, -1, -z), at(i, -1, -z), [0, 0, -1]); quad(at(i, 1, z), at(j, 1, z), at(j, 1, -z), at(i, 1, -z), [nrm[i][0], nrm[i][1], 0]); quad(at(i, -1, -z), at(j, -1, -z), at(j, -1, z), at(i, -1, z), [-nrm[i][0], -nrm[i][1], 0]); }
    const f = nrm[0]; quad(at(0, 1, z), at(0, 1, -z), at(0, -1, -z), at(0, -1, z), [-f[1], f[0], 0]); const l = NP - 1; const g = nrm[l]; quad(at(l, -1, z), at(l, -1, -z), at(l, 1, -z), at(l, 1, z), [g[1], -g[0], 0]);
    gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, D.subarray(0, n), gl.DYNAMIC_DRAW); return n / 6;
  }

  const radical = (i, b) => { let f = 1; let r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const ortho = (L, c, R, dep, jx, jy, n) => { const f = norm([-L[0], -L[1], -L[2]]); const r = norm(cross(f, Math.abs(f[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])); const u = cross(r, f); const t = (2 * R) / n; const eye = mad(mad(mad(c, L, dep), r, jx * t), u, jy * t); const v = view(eye, r, u, f); const p = new Float32Array(16); p[0] = 1 / R; p[5] = 1 / R; p[10] = -2 / (2 * dep); p[14] = -1; p[15] = 1; return mul(p, v); };

  // ---- one frame ---------------------------------------------------------------------------------------------------------------------------------
  const angs = new Float64Array(E.length);
  // How far a thin row is moved in a drawing: h1 rows along and h2 dominoes across in one shutter, folded back into one pitch. The camera moves the rows
  // too, so h1 and h2 are chosen for each frame from its real speed over the picture: every overtone of the row pattern must run through at least two
  // whole turns, and then the soft shutter leaves nothing of it.
  const hits = (t) => { const c = camera(story(t / BEAT)); const d = c.span / (2 * Math.tan(c.fov / 2)); const cT = Math.cos(c.tilt); const e = [c.t[0] + d * Math.sin(c.turn) * cT, c.t[1] + d * Math.sin(c.tilt), c.t[2] + d * Math.cos(c.turn) * cT]; const f = norm(sub(c.t, e)); const r = norm(cross(f, [0, 1, 0])); const u = cross(r, f); const F = 1 / Math.tan(c.fov / 2); return (X, Y) => { const v = mad(mad(f, r, (X * RW) / RH / F), u, Y / F); if (v[1] > -1e-3) return null; const k = (0.5 - e[1]) / v[1]; return [e[0] + v[0] * k, e[2] + v[2] * k]; }; };
  const WAVES = []; for (let i = 0; i <= 40; i++) for (let j = -3; j <= 3; j++) if (i + Math.abs(j) > 0 && (i > 0 || j > 0) && i * Math.abs(j) <= 12) WAVES.push([i, j, 1 / (Math.max(1, i) ** 0.7 * Math.max(1, 2 * Math.abs(j)))]);
  function lattice(t, N, shutter) {
    const a = hits(Math.max(0.2, t - (0.25 * shutter) / FPS)); const b = hits(Math.max(0.2, t - (0.25 * shutter) / FPS) + (0.5 * shutter) / FPS); const xs = [E[1].x, E[G0].x]; const sp = [];
    for (let i = -7; i <= 7; i++) for (const X of [-0.6, 0, 0.6]) { const p = a(X, i / 7.4); const q = b(X, i / 7.4); const p2 = a(X, i / 7.4 + 0.002); if (!p || !q || !p2 || p[0] < xs[0] || p[0] > xs[1] || Math.abs(p[1]) > FIELD.max * DOM.across * 0.5) continue; if ((DOM.pitch * 0.002 * (H / 2)) / Math.max(1e-6, Math.hypot(p2[0] - p[0], 0)) > 26) continue; sp.push([(2 * (q[0] - p[0])) / DOM.pitch, (2 * (q[1] - p[1])) / DOM.across]); }
    if (!sp.length) return [7, 29];
    const leak = (x) => { let c = 0; let s = 0; for (let T = 0; T < N; T++) { const w = 1 - Math.cos((2 * Math.PI * (T + 0.5)) / N); c += w * Math.cos((2 * Math.PI * x * T) / N); s += w * Math.sin((2 * Math.PI * x * T) / N); } return Math.hypot(c, s) / N; };
    const tab = Array.from({ length: N * 16 + 1 }, (_, i) => leak(i / 16)); const L = (x) => tab[Math.round((((x % N) + N) % N) * 16)];
    const cost = (h1, h2, all) => { let sum = 0; for (const [vx, vz] of sp) for (const [i, j, k] of WAVES) if (all || j === 0) sum += (k * L(i * (vx - h1) + j * (vz - h2))) ** 2; return sum + 1e-4 * sp.length * (Math.abs(h1) + 0.2 * Math.abs(h2)); };
    let best = [1e9, 7, 29]; for (let h = -24; h <= 24; h += 0.0625) { const c = cost(h, 0, false); if (c < best[0]) best = [c, h, 0]; }
    best[0] = 1e9; for (let h = -N / 2; h <= N / 2; h += 0.5) { const c = cost(best[1], h, true); if (c < best[0]) best = [c, best[1], h]; }
    return [best[1], best[2]];
  }
  const shift = (T, N, h) => { const x = ((T + 0.5) * h) / N; return x - Math.floor(x) - 0.5; };
  function sample(q, k, N, slot, weight, h12) {
    const u = story(q); const back = rewound(q); const cam = camera(u); const sink = back ? 3.3 * P(q, CUE.fold, CUE.fold + 1.15) ** 2.2 : 0;
    if (sink > 0) { const a = smoother(P(q, CUE.fold + 0.1, CUE.curl - 0.45)); const m = smoother(P(q, CUE.curl, CUE.word)); const z = smoother(P(q, CUE.word - 0.3, CUE.word + 0.85)); const go = (v, one, mark, logo) => lerp(lerp(lerp(v, one, a), mark, m), logo, z); cam.t[0] = go(cam.t[0], 0.06, mk.mark.X + 0.03, LX + 0.072); cam.t[1] = go(cam.t[1], 0.5, mk.mark.Y, LY); cam.span = go(cam.span, 3.1, 1.75, 4.6); } // one slash alone, its curl from close by, then the logo
    angles(u, angs); for (let i = 0; i < E.length; i++) angData[i] = angs[i]; angData[E.length] = angData[E.length - 1];
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tAng); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NA, 1, gl.RED, gl.FLOAT, angData);
    // camera
    const dist = cam.span / (2 * Math.tan(cam.fov / 2)); const cT = Math.cos(cam.tilt); const sT = Math.sin(cam.tilt); const T = cam.t; let eye = [T[0] + dist * Math.sin(cam.turn) * cT, T[1] + dist * sT, T[2] + dist * Math.cos(cam.turn) * cT]; const f = norm(sub(T, eye)); const r = norm(cross(f, [0, 1, 0])); const up = cross(r, f);
    const jx = radical(k + 1, 2) - 0.5; const jy = radical(k + 1, 3) - 0.5; const la = 2 * Math.PI * radical(k + 1, 5); const lr = Math.sqrt(radical(k + 1, 7)); const ap = cam.span * lerp(0.0065, 0.0016, smooth(P(Math.log(cam.span), Math.log(9), Math.log(60)))) * (1 - cam.flat) * (dist / cam.span) * 0.9; const lx = Math.cos(la) * lr * ap; const ly = Math.sin(la) * lr * ap;
    const F = 1 / Math.tan(cam.fov / 2); const near = Math.max(0.05, dist * 0.02); const far = dist + 700; const asp = RW / RH; const PM = new Float32Array(16); PM[0] = F / asp; PM[5] = F; PM[8] = (-PM[0] * lx) / dist + (jx * 2.2) / RW; PM[9] = (-PM[5] * ly) / dist + (jy * 2.2) / RH; PM[10] = (far + near) / (near - far); PM[11] = -1; PM[14] = (2 * far * near) / (near - far); const P0 = PM.slice(); P0[8] = 0; P0[9] = 0; const VP0 = mul(P0, view(eye, r, up, f)); eye = mad(mad(eye, r, lx), up, ly); const VP = mul(PM, view(eye, r, up, f));
    // what the picture sees of the floor
    const reach = Math.min(dist * 2.1 + 6, 420); let x0 = 1e9; let x1 = -1e9; let z0 = 1e9; let z1 = -1e9; for (const a of [-1, 1]) for (const b of [-1, 1]) { const d = norm(mad(mad(f, r, (a * asp) / F), up, b / F)); let t = d[1] < -1e-3 ? -eye[1] / d[1] : reach; t = Math.min(t, reach); const p = mad(eye, d, t); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
    x0 = Math.min(x0, T[0] - 1); x1 = Math.max(x1, T[0] + 1);
    if (cam.span < 6) { x0 = -1.6; x1 = 4.2; z0 = -1.5; z1 = 1.5; } const cen = [(x0 + x1) / 2, 0, (z0 + z1) / 2]; let R = Math.hypot(x1 - x0, z1 - z0) / 2 + 1; if (cam.span < 6) { cen[1] = 0.8; R = 3.1; } R = Math.min(R, 190);
    // light: from the front while the picture is flat, then low from behind the wave
    const fl = cam.flat; const bg = smoother(P(u, 20.6, 22.6)); const l1 = norm([lerp(lerp(-0.86, -0.42, fl), 0.5, bg), lerp(0.64, 0.62, fl) + 0.08 * bg, lerp(lerp(-0.2, 0.78, fl), 0.62, bg)]); const da = 2 * Math.PI * radical(k + 1, 11); const dr = Math.sqrt(radical(k + 1, 13)) * 0.085; const t1 = norm(cross(l1, [0.1, 1, 0.2])); const t2 = cross(l1, t1); const L1 = norm(mad(mad(l1, t1, Math.cos(da) * dr), t2, Math.sin(da) * dr));
    const sy = 0.12 + 0.88 * ((k + 0.5) / N); const sa = 2 * Math.PI * ((k * 0.6180339887) % 1); const sr = Math.sqrt(1 - sy * sy); const L2 = [Math.cos(sa) * sr, sy, Math.sin(sa) * sr]; const skyK = 0.16 + 0.5 * sy * sy; const C1 = [1, 0.995, 0.98].map((v) => v * lerp(1.22 + 0.5 * bg, 0.86, fl)); const C2 = [0.96, 0.99, 1].map((v) => v * 2 * skyK * lerp(0.62, 0.72, fl));
    const dep = R + 60; const M1 = ortho(L1, cen, R, dep, jx, jy, s1.n); const M2 = ortho(L2, cen, R, dep, jy, jx, s2.n);
    // which rows are in it
    const px = (RH / cam.span) * 1; const blocks = []; const step = 8; for (let a = 1; a <= ROWS; a += step) { const z = Math.min(ROWS, a + step - 1); const xa = E[a].x - 0.7; const xz = E[z].x + 1.6; let zm = 0; for (let i = a; i <= z; i++) zm = Math.max(zm, zmax[i]); if (xz < x0 - 4 || xa > x1 + 4) { if (xz < cen[0] - R || xa > cen[0] + R) continue; blocks.push([start[a], start[z + 1] ?? N0.length / 8, 0, false]); continue; } const cx = (xa + xz) / 2; const d = Math.max(near, dot(sub([cx, 0.5, clamp(T[2], -zm, zm)], eye), f)); const pp = (RH * F) / (2 * d); blocks.push([start[a], start[z + 1] ?? N0.length / 8, pp > 110 ? 1 : 0, true]); }
    const boxes = (pr, main) => {
      gl.useProgram(pr.p); gl.bindVertexArray(vao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tAng); gl.uniform1i(pr.u.uAng, 0); gl.uniform3f(pr.u.uSize, DOM.d, DOM.h, DOM.w); gl.uniform1f(pr.u.uOneOn, 0); gl.uniform1f(pr.u.uSink, sink); gl.uniformMatrix4fv(pr.u.uCam, false, VP0); gl.uniform1f(pr.u.uStill, main ? 1 : 0); gl.uniform2f(pr.u.uHalf, W / 2, H / 2); const sm = o.smear ?? 1; gl.uniform2f(pr.u.uSmear, shift(slot, N, h12[0]) * sm, shift(slot, N, h12[1]) * sm); if (main) { gl.uniform1f(pr.u.uKind, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tCards); gl.uniform1i(pr.u.uTex, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tBack); gl.uniform1i(pr.u.uTexB, 2); }
      let i = 0; while (i < blocks.length) { let j = i; if (main && !blocks[i][3]) { i++; continue; } while (j + 1 < blocks.length && blocks[j + 1][0] === blocks[j][1] && blocks[j + 1][2] === blocks[i][2] && (!main || blocks[j + 1][3])) j++; from(blocks[i][0]); gl.uniform1f(pr.u.uBev, blocks[i][2] ? 0.016 : 0); gl.drawElementsInstanced(gl.TRIANGLES, blocks[i][2] ? HI : LO, gl.UNSIGNED_SHORT, 0, blocks[j][1] - blocks[i][0]); i = j + 1; }
      from(0); gl.uniform1f(pr.u.uOneOn, 1);
      const one = (e, th, kind) => { gl.uniform3f(pr.u.uSize, e.d, e.h, e.w); gl.uniform1f(pr.u.uBev, Math.min(0.02 * e.h, 0.12)); gl.uniform4f(pr.u.uOne, e.x, 0, th, 0); if (main) { gl.uniform1f(pr.u.uKind, kind); gl.uniform4f(pr.u.uOneB, 0, 0, -1, kind === 0 ? 1 : 0); if (kind === 1) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tFront); } } gl.drawElementsInstanced(gl.TRIANGLES, HI, gl.UNSIGNED_SHORT, 0, 1); };
      gl.uniform1f(pr.u.uSink, 0); if (q < CUE.curl) one(E[0], angs[0], 2); if (x1 > E[G0].x - 40) for (let i2 = G0; i2 < E.length; i2++) one(E[i2], angs[i2], i2 === E.length - 1 ? 1 : 0);
    };
    let ribN = 0; if (q >= CUE.curl && q < CUE.word + 0.26) ribN = ribbon(q, angs[0]);
    const list = []; if (u < 9 && !back) for (const w of art.hook) list.push([w, wordAt(w, q, u), PAPER, 0.16]); if (back && u < 9 && sink < 3.2) for (const w of art.back) { const m = wordAt(w, q, u); m.y -= sink; list.push([w, m, PAPER, 0.16]); }
    if (q > CUE.word - 0.5) { for (const l of mk.letters) { const t = (q - (CUE.word + l.i * 0.085)) * BEAT; if (t <= 0) continue; const a = (Math.PI / 2) * Math.exp(-t * 7.5) * Math.cos(t * 13); list.push([{ ...l, x: l.X, y: l.Y }, hinge({ x: l.X, y: l.Y, foot: l.foot }, clamp(a, -0.5, Math.PI / 2)), PAPER, 0.1]); } if (q > CUE.word + 0.1) list.push([mk.mark, { x: mk.mark.X, y: mk.mark.Y, z: 0, rx: 0, rz: 0 }, GREEN, 0.1]); }
    const words = (pr, main) => { if (!list.length && !ribN) return; if (list.length) { gl.useProgram(pr.p); gl.bindVertexArray(qv); gl.disable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tSdf); gl.uniform1i(pr.u.uSdf, 0); const ns = main ? 28 : 10; gl.uniform1f(pr.u.uNs, ns); for (const [w, m, col, dz] of list) { gl.uniformMatrix4fv(pr.u.uW, false, mat(m.x, m.y, m.z, m.rx, m.rz)); gl.uniform2f(pr.u.uWH, ...w.size); gl.uniform4f(pr.u.uUV, ...w.uv); gl.uniform1f(pr.u.uDep, dz); if (main) { gl.uniform1f(pr.u.uPx, w.px); gl.uniform1f(pr.u.uBevW, col === GREEN || dz < 0.12 ? 0.004 : 0.01); gl.uniform3f(pr.u.uAlb, ...col); gl.uniform3f(pr.u.uEm, ...(col === GREEN ? GREEN.map((v) => v * 0.18) : [0, 0, 0])); gl.uniform1f(pr.u.uGloss2, col === GREEN ? 0.22 : 0.45); gl.uniform2f(pr.u.uTexel, 1 / art.AW, 1 / art.AH); } gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ns); } gl.enable(gl.CULL_FACE); } if (ribN) { const p2 = main ? rib : ribS; gl.useProgram(p2.p); gl.bindVertexArray(rv); if (main) gl.uniform3f(p2.u.uAlb, ...GREEN); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, ribN); gl.enable(gl.CULL_FACE); } };

    // shadows
    for (const [s, M] of [[s1, M1], [s2, M2]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.viewport(0, 0, s.n, s.n); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 2); for (const p of [boxS, wordS, ribS]) { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, M); } boxes(boxS, false); words(wordS, false); gl.disable(gl.POLYGON_OFFSET_FILL); }
    // picture
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.f); gl.viewport(0, 0, RW, RH); gl.clearColor(...NIGHT, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, s1.t); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, s2.t);
    for (const p of [box, word, rib, floor]) { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, VP); gl.uniformMatrix4fv(p.u.uM1, false, M1); gl.uniformMatrix4fv(p.u.uM2, false, M2); gl.uniform1i(p.u.uS1, 4); gl.uniform1i(p.u.uS2, 5); gl.uniform3f(p.u.uL1, ...L1); gl.uniform3f(p.u.uC1, ...C1); gl.uniform3f(p.u.uL2, ...L2); gl.uniform3f(p.u.uC2, ...C2); const am = 0.05; gl.uniform3f(p.u.uAmb, am, am * 1.03, am * 1.06); gl.uniform3f(p.u.uEye, ...eye); gl.uniform3f(p.u.uBg, ...NIGHT); gl.uniform2f(p.u.uFog, dist + 190, dist + 480); gl.uniform1f(p.u.uFlat, fl); gl.uniform1f(p.u.uB1, 0.004 + (1.1 * 2 * R) / s1.n); gl.uniform1f(p.u.uB2, 0.004 + (1.1 * 2 * R) / s2.n); }
    gl.useProgram(box.p); gl.uniform3f(box.u.uPaper, ...PAPER); gl.uniform3f(box.u.uGreen, ...GREEN); gl.uniform3f(box.u.uInk, ...NIGHT.map((v) => v * 1.1)); gl.uniform3f(box.u.uBody, ...PAPER.map((v) => v * 0.94)); gl.uniform3f(box.u.uBodyFar, ...(o.far || [0.055, 0.06, 0.065]));
    boxes(box, true); words(word, true);
    gl.useProgram(floor.p); gl.bindVertexArray(qv); gl.disable(gl.CULL_FACE); gl.uniform4f(floor.u.uAt, T[0], T[2], 1600, 0); gl.uniform3f(floor.u.uCol, 0.0085, 0.0095, 0.0105); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.CULL_FACE);
    // sum
    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(add.p); gl.bindVertexArray(ev); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene.t); gl.uniform1i(add.u.uT, 0); gl.uniform1f(add.u.uK, weight / N); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
  }
  const one = new Uint8Array(4);
  return function frame(t, N = 32, shutter = 0.62) { // soft ends: a shutter that opens and closes slowly leaves no steps in the blur
    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f); gl.viewport(0, 0, RW, RH); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const g = (a, z) => (z ? g(z, a % z) : a); let step = Math.max(1, Math.round(N * 0.618)); while (g(step, N) > 1) step++; const h12 = lattice(t, N, shutter); frame.h12 = h12; // each drawing has its own slice of the shutter
    for (let k = 0; k < N; k++) { const T = (k * step) % N; const j = (T + 0.5) / N; const q = Math.max(0, (t + ((j - 0.5) * shutter) / FPS) / BEAT); sample(q, k, N, T, 1 - Math.cos(2 * Math.PI * j), h12); if (k % 8 === 7) { gl.bindFramebuffer(gl.FRAMEBUFFER, scene.f); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, RW, RH); gl.disable(gl.DEPTH_TEST); gl.useProgram(fin.p); gl.bindVertexArray(ev); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, acc.t); gl.uniform1i(fin.u.uT, 0); gl.uniform2f(fin.u.uRes, RW, RH); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); const er = gl.getError(); if (er) console.warn('gl error', er);
  };
}
