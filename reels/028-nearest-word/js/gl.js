// The renderer: fibres of light, word faces, one flat layer for the caret and the typed lines, bloom, tone. All of it is a
// function of the state it is given; the motion blur is the mean of several states inside one shutter.
import { W, H } from './timeline.mjs';
import { TW, TH, TS } from './type.js';

const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;\n';
const CAM = `uniform vec3 uCP, uCR, uCU, uCF; uniform vec4 uCV; // uCV: focal, centre x, centre y, focus distance
vec3 toCam(vec3 p){ vec3 d = p - uCP; return vec3(dot(d, uCR), dot(d, uCU), dot(d, uCF)); }
vec2 toPx(vec3 c){ float z = max(c.z, 1.); return vec2(uCV.y + uCV.x * c.x / z, uCV.z - uCV.x * c.y / z); }
vec4 toClip(vec2 px, float z){ return vec4((px.x / ${W}. * 2. - 1.) * z, (1. - px.y / ${H}. * 2.) * z, 0., z); }`;

const FIB_VS = `${HEAD}${CAM}
uniform sampler2D uP; uniform int uK, uSegs; uniform vec2 uS; // the part of the bundle that is drawn
uniform float uZ[16]; uniform vec4 uG[16]; uniform vec2 uC[16]; // z of a station; hold, waist, twist, wave of the gap after it; centre
uniform float uTip, uLam, uAmb, uGain, uRad, uLens, uTime, uPack, uDir, uPt, uFog, uCon, uGrn; uniform vec4 uRun; uniform vec3 uCol, uCol2;
out vec3 vC; out float vV; flat out int vPt;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
vec4 at(int i, float s, out float g){
  int k = int(clamp(floor(s), 0., float(uK - 2))); float u = clamp(s - float(k), 0., 1.);
  vec4 a = texelFetch(uP, ivec2(i, k), 0), b = texelFetch(uP, ivec2(i, k + 1), 0); vec4 q = uG[k];
  float e = clamp((u - q.x) / (1. - 2. * q.x), 0., 1.); e = e * e * e * (e * (e * 6. - 15.) + 10.);
  float m = sin(3.14159265 * e); float ph = float(i) * 2.399963;
  vec2 p = mix(a.xy, b.xy, e); p *= 1. - q.y * m;
  float w = q.z * m; p = mat2(cos(w), sin(w), -sin(w), cos(w)) * p;
  p += q.w * m * vec2(sin(ph + s * 5.), cos(ph * 1.7 + s * 4.)); g = mix(a.w, b.w, e);
  return vec4(p + mix(uC[k], uC[k + 1], e), mix(uZ[k], uZ[k + 1], u), mix(a.z, b.z, e));
}
void main(){
  int i = gl_InstanceID; float g, g2; vPt = int(uPt);
  float s = uPt > .5 ? uS.y : mix(uS.x, uS.y, float(gl_VertexID / 2) / float(uSegs)); float side = float(gl_VertexID & 1) * 2. - 1.;
  vec4 p = at(i, s, g); vec3 c = toCam(p.xyz); vec2 a = toPx(c);
  float z = max(c.z, 1.); float w0 = uRad * uCV.x / z; float coc = uLens * uCV.x * abs(1. / z - 1. / uCV.w);
  float w = sqrt(max(w0 * w0, 1.0) + coc * coc);
  float r1 = h1(float(i) + .5), r2 = h1(float(i) + 7.3);
  float back = (uTip - p.z) * uDir; // how far behind the front of the light
  float l = mix(exp(-max(back, 0.) / uLam), 1., uAmb) * p.w * (uPt > .5 ? 1. : mix(.18 + 3.4 * pow(r1, 5.), .04 + 9. * pow(r1, 14.), uCon));
  float gr = step(1. - uGrn, r2); g = max(g, gr); l *= 1. + gr * 1.4;
  float x = fract((p.z * uDir - uTime * (900. + 700. * r2)) / 2600. + r1); l *= 1. + uPack * exp(-pow((x - .5) / .035, 2.));
  l *= 1. + uRun.y * exp(-pow((p.z - uRun.x) / uRun.z, 2.));
  l *= w0 / w * smoothstep(40., 900., c.z) * exp(-c.z / uFog);
  vC = mix(uCol, uCol2, g) * l * uGain; vV = side;
  if (c.z < 2.) { gl_Position = vec4(3., 3., 3., 1.); gl_PointSize = 0.; vC = vec3(0.); return; }
  if (uPt > .5) { gl_PointSize = uPt * max(w, 1.6); gl_Position = toClip(a, z); return; }
  float ds = (uS.y - uS.x) / float(uSegs) * .5; vec2 d = toPx(toCam(at(i, min(s + ds, uS.y), g2).xyz)) - toPx(toCam(at(i, max(s - ds, uS.x), g2).xyz));
  float dl = length(d); d = dl > 1e-4 ? d / dl : vec2(1., 0.);
  gl_Position = toClip(a + vec2(-d.y, d.x) * side * w * 1.3, z);
}`;
const FIB_FS = `${HEAD}in vec3 vC; in float vV; flat in int vPt; out vec4 o;
void main(){ float v = vPt > 0 ? length(gl_PointCoord * 2. - 1.) : abs(vV); if (v > 1.) discard; o = vec4(vC * exp(-3.2 * v * v) * (1. - v * v), 0.); }`;

const FACE_VS = `${HEAD}${CAM}
uniform vec4 uF; uniform vec2 uFs; out vec2 vU; void main(){ vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); vU = q;
  vec3 c = toCam(vec3(uF.xy + (q - .5) * vec2(${TW}., -${TH}.) * uFs, uF.z)); gl_Position = toClip(toPx(c), max(c.z, 1.)); if (c.z < 8.) gl_Position = vec4(3., 3., 3., 1.); }`;
const FACE_FS = `${HEAD}uniform sampler2DArray uT; uniform float uL, uAl, uWp; uniform vec3 uA, uB; in vec2 vU; out vec4 o; void main(){ if (vU.x < uWp) discard;  vec2 t = texture(uT, vec3(vU, uL)).rg; o = vec4(uA * t.r + uB * t.g, (t.r + t.g) * uAl); }`;

const FLAT_VS = `${HEAD}uniform vec4 uR; uniform vec4 uQ; out vec2 vP; // uR: centre, half size · uQ: angle, radius, pad
void main(){ vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.; vP = q * (uR.zw + 3.); float c = cos(uQ.x), s = sin(uQ.x); vec2 p = uR.xy + mat2(c, s, -s, c) * vP; gl_Position = vec4(p.x / ${W}. * 2. - 1., 1. - p.y / ${H}. * 2., 0., 1.); }`;
const FLAT_FS = `${HEAD}uniform vec4 uR, uQ; uniform vec4 uC; in vec2 vP; out vec4 o; void main(){ vec2 q = abs(vP) - uR.zw + uQ.y; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uQ.y; float a = clamp(.5 - d, 0., 1.) * uC.a; o = vec4(uC.rgb * a, a); }`;
const LAY_VS = `${HEAD}uniform vec4 uX; out vec2 vU; void main(){ vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); vU = q; vec2 p = q * vec2(${W}., ${H}.); p = uX.xy + (p - uX.xy) * uX.z; gl_Position = vec4(p.x / ${W}. * 2. - 1., 1. - p.y / ${H}. * 2., 0., 1.); }`;
const LAY_FS = `${HEAD}uniform sampler2D uT; uniform vec4 uX; in vec2 vU; out vec4 o; void main(){ o = texture(uT, vU) * uX.w; }`;

const FULL = `${HEAD}out vec2 vU; void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vU = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const COPY = `${HEAD}uniform sampler2D uT; uniform float uW; in vec2 vU; out vec4 o; void main(){ o = texelFetch(uT, ivec2(gl_FragCoord.xy), 0) * uW; }`;
const PRE = `${HEAD}uniform sampler2D uL, uT; in vec2 vU; out vec4 o; void main(){ vec4 t = texture(uT, vU); float g = max(t.g - t.r, 0.); vec3 l = texture(uL, vU).rgb; o = vec4(min(l, vec3(6.)) + t.rgb * .10 + vec3(.02, .9, .06) * g * .9, t.a); }`;
const DOWN = `${HEAD}uniform sampler2D uT; uniform vec2 uPx; in vec2 vU; out vec4 o; void main(){ vec4 c = texture(uT, vU) * 4.; for (int i = 0; i < 4; i++) c += texture(uT, vU + (vec2(float(i & 1), float(i >> 1)) * 2. - 1.) * uPx) ; for (int i = 0; i < 4; i++) c += texture(uT, vU + (i < 2 ? vec2(float(i) * 2. - 1., 0.) : vec2(0., float(i) * 2. - 5.)) * uPx * 1.5); o = c / 12.; }`;
const UP = `${HEAD}uniform sampler2D uT, uB; uniform vec2 uPx; uniform float uW; in vec2 vU; out vec4 o; void main(){ vec4 c = vec4(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture(uT, vU + vec2(x, y) * uPx) * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); o = texture(uB, vU) + c / 16. * uW; }`;
const POST = `${HEAD}uniform sampler2D uL, uT, uB, uS; uniform vec4 uE; uniform vec4 uV; uniform float uF, uGam; in vec2 vU; out vec4 o; // uE: exposure, bloom, shade, room
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main(){
  vec4 t = texelFetch(uT, ivec2(gl_FragCoord.xy), 0); vec4 bl = texture(uB, vU); float sh = texture(uS, vU).a;
  vec3 l = texelFetch(uL, ivec2(gl_FragCoord.xy), 0).rgb; l *= 1. - uE.z * smoothstep(0., .5, sh); float m = max(max(l.r, max(l.g, l.b)), 1e-4); l *= pow(m / .55, uGam); l += bl.rgb * uE.y; // uGam > 0: dark gaps, bright threads
  vec2 p = vec2(vU.x * ${W}., (1. - vU.y) * ${H}.);
  vec3 bg = vec3(.00605, .00699, .00802); float r = length((p - uV.xy) / uV.zw); bg += vec3(.0075, .0098, .0105) * uE.w * exp(-r * r);
  vec3 c = 1. - exp(-l * uE.x); c = bg + (1. - bg) * c; c = enc(c) * .945; c = mix(c, vec3(0.), 0.);
  c = c * (1. - t.a) + t.rgb;
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * mod(uF, 64.), vec2(.06711056, .00583715)))) - .5; o = vec4(c + n / 255. * 1.4, 1.);
}`;

export class Light {
  constructor(stage) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; stage.appendChild(c);
    const g = this.g = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!g) throw new Error('no WebGL2');
    for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear']) if (!g.getExtension(e)) console.warn(`[gl] no ${e}`);
    const mk = (vs, fs) => {
      const p = g.createProgram();
      for (const [ty, src] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const s = g.createShader(ty); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); g.attachShader(p, s); }
      g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = g.getUniformLocation(p, n); }
      return { p, u };
    };
    this.fib = mk(FIB_VS, FIB_FS); this.face = mk(FACE_VS, FACE_FS); this.flat = mk(FLAT_VS, FLAT_FS); this.lay = mk(LAY_VS, LAY_FS);
    this.copy = mk(FULL, COPY); this.pre = mk(FULL, PRE); this.down = mk(FULL, DOWN); this.up = mk(FULL, UP); this.post = mk(FULL, POST);
    g.bindVertexArray(g.createVertexArray());
    const rt = (w, h, lin) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA16F, w, h); this.filt(g.TEXTURE_2D, lin); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    this.L = rt(W, H, true); this.T1 = rt(W, H, true); this.T = rt(W, H, true); this.D = []; this.U = [];
    for (let i = 1; i <= 7; i++) { const w = Math.max(2, W >> i), h = Math.max(2, H >> i); this.D.push(rt(w, h, true)); this.U.push(rt(w, h, true)); }
    this.layT = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.layT); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, W, H); this.filt(g.TEXTURE_2D, true);
  }
  filt(ty, lin) { const g = this.g; g.texParameteri(ty, g.TEXTURE_MIN_FILTER, lin ? g.LINEAR : g.NEAREST); g.texParameteri(ty, g.TEXTURE_MAG_FILTER, lin ? g.LINEAR : g.NEAREST); g.texParameteri(ty, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(ty, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); }
  /** The faces of every word: red = white ink, green = brand ink. */
  faces(canvases) {
    const g = this.g; const w = TW * TS, h = TH * TS; const t = this.faceT = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, t); const lv = 5;
    g.texStorage3D(g.TEXTURE_2D_ARRAY, lv, g.RG8, w, h, canvases.length);
    canvases.forEach((c, i) => { const d = c.getContext('2d').getImageData(0, 0, w, h).data; const o = new Uint8Array(w * h * 2); for (let k = 0; k < w * h; k++) { const a = d[k * 4 + 3], green = d[k * 4] < 128; o[k * 2 + (green ? 1 : 0)] = a; } g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, g.RG, g.UNSIGNED_BYTE, o); });
    g.generateMipmap(g.TEXTURE_2D_ARRAY); this.filt(g.TEXTURE_2D_ARRAY, true); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    const an = g.getExtension('EXT_texture_filter_anisotropic'); if (an) g.texParameterf(g.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
  /** A bundle: stations [{ z, c: [x, y], gap: [hold, waist, twist, wave], pts: [[x, y, light, green]] }] */
  bundle(stations) {
    const g = this.g; const n = stations[0].pts.length; const k = stations.length; const d = new Float32Array(n * k * 4);
    stations.forEach((s, j) => s.pts.forEach((p, i) => d.set([p[0], p[1], p[2] ?? 1, p[3] ?? 0], (j * n + i) * 4)));
    const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, n, k); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, n, k, g.RGBA, g.FLOAT, d); this.filt(g.TEXTURE_2D, false);
    const z = new Float32Array(16), G = new Float32Array(64), C = new Float32Array(32); stations.forEach((s, j) => { z[j] = s.z; G.set(s.gap || [0, 0, 0, 0], j * 4); C.set(s.c || [0, 0], j * 2); });
    return { t, n, k, z, G, C, zs: stations.map((s) => s.z) };
  }
  tex(unit, t, ty = this.g.TEXTURE_2D) { const g = this.g; g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(ty, t); return unit; }
  begin() { const g = this.g; for (const r of [this.L, this.T]) { g.bindFramebuffer(g.FRAMEBUFFER, r.f); g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); } }
  cam(u, c, j) { const g = this.g; g.uniform3fv(u.uCP, c.pos); g.uniform3fv(u.uCR, c.R); g.uniform3fv(u.uCU, c.U); g.uniform3fv(u.uCF, c.F); g.uniform4f(u.uCV, c.f, c.px + j[0], c.py + j[1], c.focus); }
  /** One moment of the shutter. st: { cam, fibres: [...], faces: [...], layer, rects: [...] } */
  moment(st, w, j) {
    const g = this.g; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
    g.bindFramebuffer(g.FRAMEBUFFER, this.L.f); g.useProgram(this.fib.p); let u = this.fib.u; this.cam(u, st.cam, j);
    for (const f of st.fibres) {
      if (f.gain <= 0 || f.s1 - f.s0 < 1e-3) continue; const q = f.b;
      g.uniform1i(u.uP, this.tex(0, q.t)); g.uniform1i(u.uK, q.k); g.uniform1fv(u.uZ, q.z); g.uniform4fv(u.uG, q.G); g.uniform2fv(u.uC, q.C);
      g.uniform2f(u.uS, f.s0, f.s1); g.uniform1f(u.uTip, f.tip); g.uniform1f(u.uLam, f.lam); g.uniform1f(u.uAmb, f.amb); g.uniform1f(u.uRad, f.rad); g.uniform1f(u.uLens, f.lens ?? 0);
      g.uniform1f(u.uTime, f.time); g.uniform1f(u.uPack, f.pack ?? 0); g.uniform1f(u.uFog, f.fog ?? 1e7); g.uniform1f(u.uDir, f.dir ?? 1); g.uniform4fv(u.uRun, f.run || [0, 0, 1, 0]); g.uniform3fv(u.uCol, f.col); g.uniform3fv(u.uCol2, f.col2 || f.col); g.uniform1f(u.uCon, f.con ?? 0); g.uniform1f(u.uGrn, f.grn ?? 0);
      const segs = Math.max(8, Math.ceil((f.s1 - f.s0) * (f.res || 26))); g.uniform1i(u.uSegs, segs); g.uniform1f(u.uGain, f.gain * w); g.uniform1f(u.uPt, 0); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, (segs + 1) * 2, q.n);
      if (f.dot > 0) { g.uniform1f(u.uGain, f.dot * w); g.uniform1f(u.uPt, f.dotSize || 2.4); g.drawArraysInstanced(g.POINTS, 0, 1, q.n); }
    }
    g.bindFramebuffer(g.FRAMEBUFFER, this.T1.f); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    if (st.faces.length) { g.useProgram(this.face.p); u = this.face.u; this.cam(u, st.cam, j); g.uniform1i(u.uT, this.tex(0, this.faceT, g.TEXTURE_2D_ARRAY)); for (const f of st.faces) { if (f.a <= 0.002) continue; g.uniform4f(u.uF, f.x, f.y, f.z, 0); g.uniform2f(u.uFs, f.sx ?? 1, f.sy ?? 1); g.uniform1f(u.uL, f.i); const k = (c) => c.map((v) => v * f.a); g.uniform3fv(u.uA, k(f.col || [0.945, 0.948, 0.952])); g.uniform3fv(u.uB, k([0, 0.859, 0.2])); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.uniform1f(u.uAl, f.a); g.uniform1f(u.uWp, f.wipe ?? -1); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); } }
    if (st.layer && st.layer.a > 0.002) { g.useProgram(this.lay.p); u = this.lay.u; g.uniform1i(u.uT, this.tex(0, this.layT)); g.uniform4f(u.uX, st.layer.x, st.layer.y, st.layer.s, st.layer.a); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
    g.useProgram(this.flat.p); u = this.flat.u; for (const r of st.rects) { if (r.a <= 0.002) continue; g.uniform4f(u.uR, r.x + j[0], r.y + j[1], r.w / 2, r.h / 2); g.uniform4f(u.uQ, r.rot || 0, Math.min(r.r ?? 4, r.w / 2, r.h / 2), 0, 0); g.uniform4f(u.uC, ...(r.col || [0, 0.859, 0.2]), r.a); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
    g.bindFramebuffer(g.FRAMEBUFFER, this.T.f); g.blendFunc(g.ONE, g.ONE); g.useProgram(this.copy.p); g.uniform1i(this.copy.u.uT, this.tex(0, this.T1.t)); g.uniform1f(this.copy.u.uW, w); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  setLayer(canvas) { const g = this.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.layT); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, canvas); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
  finish({ exposure, bloom, shade, room, spot, frame, gamma = 0 }) {
    const g = this.g; g.disable(g.BLEND); const tri = () => g.drawArrays(g.TRIANGLES, 0, 3); const to = (r) => { g.bindFramebuffer(g.FRAMEBUFFER, r ? r.f : null); g.viewport(0, 0, r ? r.w : W, r ? r.h : H); };
    g.useProgram(this.pre.p); to(this.D[0]); g.uniform1i(this.pre.u.uL, this.tex(0, this.L.t)); g.uniform1i(this.pre.u.uT, this.tex(1, this.T.t)); tri();
    g.useProgram(this.down.p); for (let i = 1; i < 7; i++) { to(this.D[i]); g.uniform1i(this.down.u.uT, this.tex(0, this.D[i - 1].t)); g.uniform2f(this.down.u.uPx, 1 / this.D[i - 1].w, 1 / this.D[i - 1].h); tri(); }
    g.useProgram(this.up.p); let src = this.D[6]; const wt = [0.9, 0.9, 0.85, 0.8, 0.75, 0.7];
    for (let i = 5; i >= 0; i--) { to(this.U[i]); g.uniform1i(this.up.u.uT, this.tex(0, src.t)); g.uniform1i(this.up.u.uB, this.tex(1, this.D[i].t)); g.uniform2f(this.up.u.uPx, 1 / src.w, 1 / src.h); g.uniform1f(this.up.u.uW, wt[i]); tri(); src = this.U[i]; }
    to(null); g.useProgram(this.post.p); const u = this.post.u; g.uniform1i(u.uL, this.tex(0, this.L.t)); g.uniform1i(u.uT, this.tex(1, this.T.t)); g.uniform1i(u.uB, this.tex(2, this.U[0].t)); g.uniform1i(u.uS, this.tex(3, this.D[4].t));
    g.uniform4f(u.uE, exposure, bloom, shade, room); g.uniform4fv(u.uV, spot); g.uniform1f(u.uF, frame); g.uniform1f(u.uGam, gamma); tri();
  }
}
