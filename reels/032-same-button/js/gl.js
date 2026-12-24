// The renderer: a picture that is a real surface. Every world is a flat plate seen by a camera that leans; the button is a
// slab above it; the ball is a sphere that lights the plate, throws a shadow on it and mirrors it; a wave carries the next
// world out from the place it hit. All of it is a function of the state. Motion blur: the mean of several states.
import { W, H } from './timeline.mjs';
import { BTN, INK, N, RADIUS } from './plates.js';

const VS = '#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }';
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
uniform sampler2DArray uW; uniform sampler2D uInk; uniform float uRad[${N}], uFx[${N}];
uniform vec4 uCam;   // lean x, lean y, zoom, distance
uniform vec4 uBtn;   // height of its top, its own lean x and y, thickness
uniform vec4 uOff;   // where the button is (dx, dy), 1 = there is a hole under it, light of the wave
uniform vec4 uWave;  // centre, radius, push
uniform ivec2 uId;   // world outside the wave, world inside it (100 = the fine print)
uniform vec4 uBall;  // x, y, height above the plate, radius
uniform vec4 uSh;    // shadow: offset per height x, y, squash, strength
uniform vec4 uPap;   // the fine print: x, y at the centre of the screen, zoom, pitch
uniform vec4 uMk[4]; // marked lines: right end, baseline, width, how much of it
uniform vec2 uJit; uniform float uWgt, uStep; out vec4 o; float WZ; // radius of the wave for this pixel: the gap between two sub-frames, filled at random
const vec2 C = vec2(${BTN.x}., ${BTN.y}.), HB = vec2(${BTN.w}., ${BTN.h}.);
const vec3 GREEN = vec3(0., .708, .0331), KEY = normalize(vec3(-.45, -.62, .9));
mat3 lean(float x, float y){ float a = cos(x), b = sin(x), c = cos(y), d = sin(y); return mat3(c, 0., d, 0., 1., 0., -d, 0., c) * mat3(1., 0., 0., 0., a, -b, 0., b, a); }
vec2 mir(vec2 u){ return 1. - abs(1. - mod(u, 2.)); }
vec3 plate(int id, vec2 q, float lod){ return textureLod(uW, vec3(mir(q / vec2(${W}., ${H}.)), float(id)), lod).rgb; }
float box(vec2 q, float r){ vec2 d = abs(q) - HB + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float lum(vec3 c){ return sqrt(dot(c, vec3(.21, .72, .07))); }

vec3 paperPoint(vec2 p){ // plate coordinates of the print under a pixel, z = distance along the view
  float D = 1500.; vec3 rd = normalize(vec3((p - vec2(540., 960.)) / uPap.z, -D)); float a = uPap.w, c = cos(a), s = sin(a);
  vec3 ro = vec3(0., D * s, D * c); rd = vec3(rd.x, rd.y * c + rd.z * s, rd.z * c - rd.y * s); if (rd.z > -.02) return vec3(0., 0., 1e6);
  float t = -ro.z / rd.z; return vec3(uPap.xy + (ro + rd * t).xy, t - D); }
vec3 paper(vec2 p){
  vec3 q = paperPoint(p); vec3 fog = vec3(.871, .879, .888); if (q.z > 9e5) return fog;
  vec2 dx = paperPoint(p + vec2(1., 0.)).xy - q.xy, dy = paperPoint(p + vec2(0., 1.)).xy - q.xy; float soft = 1. + max(0., abs(q.z) - 160.) * .0075 * smoothstep(.05, .5, uPap.w);
  vec2 S = vec2(${INK.w}., ${INK.h}.); float ink = q.x > 0. && q.x < S.x ? textureGrad(uInk, q.xy / S, dx * soft / S, dy * soft / S).r : 0.;
  vec2 u = q.xy / vec2(${W}., ${H}.); vec3 c = textureGrad(uW, vec3(mir(u), ${N - 1}.), dx * soft / vec2(${W}., ${H}.), dy * soft / vec2(${W}., ${H}.)).rgb;
  for (int i = 0; i < 4; i++) { vec4 m = uMk[i]; if (m.w <= 0.) continue; float y = q.y - m.y + 9. + 1.3 * sin(q.x * .09 + float(i) * 2.); float x1 = m.x + 9., x0 = mix(x1, m.x - m.z - 9., m.w);
    float k = smoothstep(21.5, 20.7, abs(y) * max(1., 1. + 1.2 * (1. - m.w * m.z / 26.))) * smoothstep(x0 - .4, x0 + .4, q.x) * smoothstep(x1 + .4, x1 - .4, q.x); c = mix(c, c * vec3(.05, .84, .1), k); }
  c = mix(c, vec3(.0060, .0070, .0080), ink * .95); return mix(c, fog, smoothstep(900., 4200., q.z)); }

// a plate, with the ball's light, its shadow and the lean of the camera on it
vec3 surface(int id, vec2 q, vec3 x, vec3 rd, float lod){
  vec3 c = plate(id, q, lod); float fx = uFx[id]; if (fx <= 0.) return c;
  float e = 2.5; vec2 g = vec2(lum(plate(id, q + vec2(e, 0.), 1.2)) - lum(plate(id, q - vec2(e, 0.), 1.2)), lum(plate(id, q + vec2(0., e), 1.2)) - lum(plate(id, q - vec2(0., e), 1.2)));
  vec3 n = normalize(vec3(-g * 1.5, 1.)); vec3 base = c;
  vec3 h = normalize(KEY - rd); float s = pow(max(dot(n, h), 0.), 42.), s0 = pow(max(dot(vec3(0., 0., 1.), normalize(KEY + vec3(0., 0., 1.))), 0.), 42.);
  c *= mix(1., clamp(dot(n, KEY) / KEY.z, .55, 1.5), .5 * fx); c += fx * .34 * max(0., s - s0) * (.25 + base);
  vec3 L = vec3(uBall.xy, uBall.z + uBall.w) - vec3(q, x.z); float d = length(L); c += GREEN * (.05 + base) * fx * 1.25 * max(dot(n, L / d), 0.) / (1. + d * d / 62000.);
  return c; }
float shade(vec2 q){ float r = max(uBall.w, .01), hh = max(uBall.z, 0.); vec2 v = q - uBall.xy - hh * uSh.xy; v.y /= uSh.z; float s = r * .62 + hh * .2; return uSh.w * exp(-dot(v, v) / (2. * s * s)) * r * r / (r * r + hh * hh * .09); }

int world(vec2 q){ return length(q - uWave.xy) < WZ ? uId.y : uId.x; }
vec2 push(vec2 q){ vec2 v = q - uWave.xy; float d = length(v); if (uWave.w <= 0. || d < 1.) return q; float k = (d - WZ) / 85.; return q + v / d * uWave.w * k * exp(-k * k) * 1.6; }
float front(vec2 q, float w){ float ww = sqrt(w * w + uStep * uStep * 1.4); float k = (length(q - uWave.xy) - uWave.z) / ww; return exp(-k * k) * w / ww; }

vec3 scene(vec2 p){
  mat3 R = lean(uCam.x, uCam.y); vec3 ro = vec3(0., 0., uCam.w) * R, rd = normalize(vec3((p - C) / uCam.z, -uCam.w)) * R; float lod = max(0., -log2(uCam.z));
  float t = -ro.z / rd.z; vec3 x = ro + rd * t; vec2 q0 = x.xy + C, q = push(q0); int id = world(q0); vec3 c;
  if (id == 100) { c = paper(p + (q - q0)); c *= 1. - shade(q0); }
  else {
    bool has = id < 7; float sd = has ? box(q - C, uRad[id]) : 1e3;
    c = surface(id, q, x, rd, lod); c *= 1. - shade(q) * (uFx[id] > 0. ? 1. : .8);
    if (has) {
      float up = max(0., uBtn.x - uBtn.w); // the shadow of the button when it leaves the plate
      if (uOff.z > 0.) { vec2 a = q - C - uOff.xy - up * vec2(.2, .3); float sf = box(a, uRad[id]); c *= 1. - .62 * smoothstep(20. + up * .5, -20. - up * .3, sf) * exp(-up * .0022); }
      if (sd < 0.) {
        if (uOff.z > 0.) { vec3 w = ro + rd * ((-150. - ro.z) / rd.z); float in1 = box(w.xy, uRad[id]); float wall = smoothstep(-2., 3., in1); c = paper(p) * mix(.42, 1., smoothstep(4., -150., in1)); c = mix(c, plate(id, q, 4.) * .16 + .004, wall); }
        else c *= .22; }
      mat3 B = lean(uBtn.y, uBtn.z); vec3 o0 = vec3(uOff.xy, uBtn.x); vec3 a = (ro - o0) * transpose(B), d = rd * transpose(B); int J = 14;
      for (int j = 0; j < J; j++) { float z = -uBtn.w * float(j) / float(J - 1); float k = (z - a.z) / d.z; if (k < 0.) break; vec2 l = (a + d * k).xy; vec2 lw = push(l + C + uOff.xy) - uOff.xy; int ib = world(l + C + uOff.xy); if (ib > 6) break;
        if (box(lw - C, uRad[ib]) < 0.) { if (j == 0) { c = surface(ib, lw, vec3(l, uBtn.x), rd, max(0., lod)); c *= 1. - shade(lw + uOff.xy) ; } else c = plate(ib, C + (lw - C) * .97, 3.) * mix(.5, .16, float(j) / float(J)); break; } } }
  }
  if (uWave.w > 0. || uOff.w > 0.) { float f = front(q0, 26.), g = front(q0, 7.); c += uOff.w * (GREEN * f * .55 + vec3(.75, 1., .8) * g * .9); }
  // the ball: its own camera keeps the same lean without the zoom
  if (uBall.w > .5) {
    vec3 r2 = normalize(vec3(p - C, -uCam.w)) * R; vec3 cb = vec3(uBall.xy - C, uBall.z + uBall.w); vec3 oc = ro - cb; float b = dot(oc, r2), k = b * b - dot(oc, oc) + uBall.w * uBall.w;
    if (k > 0.) { vec3 h = ro + r2 * (-b - sqrt(k)), n = (h - cb) / uBall.w, v = reflect(r2, n); float df = dot(n, KEY); vec3 m;
      if (v.z < -.02) { vec2 m2 = h.xy + v.xy * (h.z / -v.z) + C; float far = length(m2 - uBall.xy); int im = world(m2); m = (im == 100 ? vec3(.8) : plate(im, m2, 3.5)) * exp(-far * .0011) * (1. - .55 * exp(-far * far / (uBall.w * uBall.w * 2.))); }
      else { vec2 sb = v.xy / max(v.z, .05) - vec2(-.75, -.95); float pane = smoothstep(.70, .55, max(abs(sb.x), abs(sb.y) * 1.2)) * smoothstep(.0, .05, abs(sb.x + .04)); float strip = smoothstep(.22, .1, abs(v.z - .3)) * smoothstep(.1, .75, dot(normalize(v.xy + 1e-4), vec2(.72, .69))); m = vec3(.07 + .16 * max(0., -v.y)) + 5.5 * pane + 1.2 * strip; }
      float fr = .045 + .9 * pow(1. - max(dot(-r2, n), 0.), 5.); vec3 bounce = world(uBall.xy) == 100 ? vec3(.8) : plate(world(uBall.xy), uBall.xy, 6.);
      float dark = smoothstep(-.75, .95, df); c = GREEN * mix(.20, 1.12, dark) + vec3(.10, .30, .02) * pow(max(df, 0.), 6.) * .55 + GREEN * bounce * .75 * max(.62 - dark, 0.) + m * fr * 1.15; } }
  return c; }
void main(){ vec2 p = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y) + uJit; WZ = uWave.z + uStep * (fract(52.9829189 * fract(dot(gl_FragCoord.xy + uJit * 97., vec2(.06711056, .00583715)))) - .5); o = vec4(scene(p) * uWgt, uWgt); }`;
const OUT = `#version 300 es
precision highp float; uniform sampler2D uT; out vec4 o; void main(){ vec3 c = clamp(texelFetch(uT, ivec2(gl_FragCoord.xy), 0).rgb, 0., 1.); c = mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5; o = vec4(c + n / 255., 1.); }`;

export class Stage {
  constructor(stage, pictures, ink) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; stage.appendChild(c);
    const g = this.g = c.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!g) throw new Error('no WebGL2'); g.getExtension('EXT_color_buffer_float');
    const make = (fs) => { const p = g.createProgram(); for (const [ty, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, fs]]) { const h = g.createShader(ty); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = g.getUniformLocation(p, n); } return { p, u }; };
    this.s = make(FS); this.o = make(OUT); g.bindVertexArray(g.createVertexArray()); const an = g.getExtension('EXT_texture_filter_anisotropic');
    const filt = (t, wy) => { g.texParameteri(t, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(t, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(t, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(t, g.TEXTURE_WRAP_T, wy); if (an) g.texParameterf(t, an.TEXTURE_MAX_ANISOTROPY_EXT, 16); };
    this.tw = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, this.tw); g.texStorage3D(g.TEXTURE_2D_ARRAY, 11, g.SRGB8_ALPHA8, W, H, pictures.length);
    pictures.forEach((q, i) => g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, g.RGBA, g.UNSIGNED_BYTE, q)); g.generateMipmap(g.TEXTURE_2D_ARRAY); filt(g.TEXTURE_2D_ARRAY, g.CLAMP_TO_EDGE);
    this.ti = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.ti); g.texStorage2D(g.TEXTURE_2D, 13, g.R8, ink.width, ink.height); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RED, g.UNSIGNED_BYTE, ink); g.generateMipmap(g.TEXTURE_2D); filt(g.TEXTURE_2D, g.REPEAT);
    this.ta = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.ta); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA16F, W, H); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
    this.f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.ta, 0); g.viewport(0, 0, W, H);
  }
  /** The mean of K states. */
  draw(states, fx) {
    const g = this.g, u = this.s.u; g.bindFramebuffer(g.FRAMEBUFFER, this.f); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.useProgram(this.s.p);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, this.tw); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.ti); g.uniform1i(u.uW, 0); g.uniform1i(u.uInk, 1); g.uniform1fv(u.uRad, RADIUS); g.uniform1fv(u.uFx, fx);
    states.forEach((s, k) => {
      for (const n of ['uCam', 'uBtn', 'uOff', 'uWave', 'uBall', 'uSh', 'uPap']) g.uniform4fv(u[n], s[n]); g.uniform2iv(u.uId, s.uId); g.uniform4fv(u.uMk, s.uMk.flat());
      g.uniform2f(u.uJit, ((k * 0.7548777 + 0.5) % 1) - 0.5, ((k * 0.5698403 + 0.5) % 1) - 0.5); g.uniform1f(u.uWgt, 1 / states.length); g.uniform1f(u.uStep, states.length > 1 ? Math.abs(states[states.length - 1].uWave[2] - states[0].uWave[2]) / (states.length - 1) : 0); g.drawArrays(g.TRIANGLES, 0, 3);
    });
    g.disable(g.BLEND); g.bindFramebuffer(g.FRAMEBUFFER, null); g.useProgram(this.o.p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.ta); g.uniform1i(this.o.u.uT, 0); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
