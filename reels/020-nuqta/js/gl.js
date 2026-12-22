// A small path tracer in WebGL2. The stroke is a soft distance field drawn into a texture, so one ray step costs one fetch.
// Every sample gets its own moment inside the shutter, its own point on the lens and on the lights: motion blur, depth of
// field and soft shadows come out of the same sum.
import { state, N, MAXD, WORDS } from './film.mjs';
import { WIDTH, HEIGHT, FPS } from './timeline.mjs';

const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const SDFSIZE = 512; const DOM = [-4.6, -1.7, 9.2, 9.2];

const FIELD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uPts; uniform vec4 uDom; uniform float uSize; out vec4 o;
void main(){
  vec2 p = uDom.xy + gl_FragCoord.xy / uSize * uDom.zw;
  // squared distance to the line through a gaussian: exact on a straight run, smooth on the spine, a fillet where the line meets itself
  const float S2 = 0.0021; float L0 = sqrt(6.2832 * S2); float m = 1e9; float sum = 0.; float sv = 0.;
  vec4 a = texelFetch(uPts, ivec2(0, 0), 0);
  for (int i = 1; i <= ${N}; i++) { vec4 q = texelFetch(uPts, ivec2(i, 0), 0); vec2 v = p - (a.xy + q.xy) * .5; m = min(m, dot(v, v)); a = q; }
  a = texelFetch(uPts, ivec2(0, 0), 0);
  for (int i = 1; i <= ${N}; i++) {
    vec4 q = texelFetch(uPts, ivec2(i, 0), 0); vec2 v = p - (a.xy + q.xy) * .5;
    float k = exp(-(dot(v, v) - m) / (2. * S2)) * (distance(a.xy, q.xy) / L0 + 2e-4); sum += k; sv += k * (a.z + q.z) * .5; a = q;
  }
  o = vec4(m - 2. * S2 * log(max(sum, .02)), sv / sum, 0., 1.);
}`;

const TRACE = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uRes; uniform int uS, uSpp; uniform float uFrame;
uniform sampler2D uField, uType; uniform vec4 uDom; uniform float uR;
uniform int uND; uniform vec4 uDot[${MAXD}]; uniform vec4 uDotP[${MAXD}]; uniform vec4 uDotE[${MAXD}]; uniform float uK;
uniform vec3 uCP, uCR, uCU, uCF; uniform float uFoc, uFocus, uLens;
uniform vec3 uBMin, uBMax;
uniform int uNW; uniform vec4 uW[2]; uniform vec4 uWP[2];
uniform vec3 uColA, uColB; uniform float uWipe; uniform vec3 uRoomA, uRoomB; uniform vec4 uWave;
uniform float uKey, uRim, uSwing, uEnv;
out vec4 o;
const float PI = 3.14159265;
const float FLOOR = -1.0, WALL = -6.0, FIL = 3.2;
uvec4 pcg(uvec4 v){ v = v * 1664525u + 1013904223u; v.x += v.y*v.w; v.y += v.z*v.x; v.z += v.x*v.y; v.w += v.y*v.z; v ^= v >> 16u; v.x += v.y*v.w; v.y += v.z*v.x; v.z += v.x*v.y; v.w += v.y*v.z; return v; }
int gDim = 0;
vec2 rnd2(){ // a shuffled R2 sequence, scrambled per pixel and per dimension
  uvec4 h = pcg(uvec4(uvec2(gl_FragCoord.xy), uint(uFrame), uint(gDim))); gDim++;
  float i = float((uint(uS) * (2u * (h.z % 64u) + 1u) + h.w) % uint(uSpp));
  return fract(vec2(h.xy) / 4294967296. + i * vec2(0.75487766625, 0.56984029100));
}
float gW; // how much of the hit belongs to the dots
float gE; vec3 gG;
float dotD(int i, vec3 p){
  vec4 D = uDot[i]; vec4 q = uDotP[i]; vec3 v = p - D.xyz; float r = D.w; float sy = q.x; float sx = q.w; float sz = 1. / sqrt(sy * sx);
  vec3 s = vec3(sx * sz * sqrt(sx) / sx, sy, sz); s.x = sx < .999 ? sx : 1. / sqrt(sy); s.z = sx < .999 ? 1. / sqrt(sx) : 1. / sqrt(sy); if (sx < .999) s.y = 1. / sqrt(sx);
  v /= s; float m = min(s.x, min(s.y, s.z));
  float a = length(v) - r;
  if (q.y > .001) { vec3 w = abs(v) - vec3(r * .92 - .09, r * .92 - .09, r * .5 - .03); float bx = length(max(w, 0.)) + min(max(w.x, max(w.y, w.z)), 0.) - .09; a = mix(a, bx, q.y); }
  return a * m;
}
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float dots(vec3 p){ float d = 1e3; for (int i = 0; i < uND; i++) d = smin(d, dotD(i, p), mix(.02, uK, uDotE[i].z)); return d; }
float stroke(vec3 p){ vec2 uv = (p.xy - uDom.xy) / uDom.zw; vec2 c = clamp(uv, .002, .998); vec4 s = textureLod(uField, c, 0.); float x = length((uv - c) * uDom.zw); float d = sqrt(max(s.x, 0.)) + x; return sqrt(max(x > 0. ? d * d + p.z * p.z : s.x + p.z * p.z, 0.)) - uR; }
const vec2 WH = vec2(3.4, 1.);
float word(int i, vec3 p){
  vec4 W = uW[i]; vec4 Q = uWP[i]; vec3 v = p - W.xyz; v.yz = mat2(Q.y, -Q.z, Q.z, Q.y) * v.yz;
  vec2 a = abs(v.xy) - WH * Q.w; float z = abs(v.z); float out2 = length(vec3(max(a, 0.), max(z - .16, 0.)));
  if (out2 > .06) return out2 + .02;
  vec2 uv = clamp(v.xy / (WH * Q.w) * .5 + .5, .002, .998); float d = max(textureLod(uType, vec2(uv.x, (W.w + clamp(uv.y, .008, .992)) / 6.), 0.).r * Q.w, max(a.x, a.y) + .012);
  vec2 w = vec2(d + .035, z - .13 + .035); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .035;
}
float mapObj(vec3 p){
  float a = stroke(p); float d = a; 
  for (int i = 0; i < uND; i++) {} 
  float q = dots(p); float k = uDotE[0].w; d = smin(a, q, k);
  for (int i = 0; i < uNW; i++) d = min(d, word(i, p));
  return d;
}
float mapSolid(vec3 p){ float d = stroke(p); for (int i = 0; i < uNW; i++) d = min(d, word(i, p)); return d; }
bool box(vec3 ro, vec3 rd, out float a, out float z){ vec3 iv = 1. / rd; vec3 t0 = (uBMin - ro) * iv, t1 = (uBMax - ro) * iv; vec3 mn = min(t0, t1), mx = max(t0, t1); a = max(max(mn.x, mn.y), max(mn.z, 0.)); z = min(mx.x, min(mx.y, mx.z)); return z > a; }
float march(vec3 ro, vec3 rd, float tmax, bool solid, int steps){
  float a, z; if (!box(ro, rd, a, z)) return -1.; z = min(z, tmax); float t = a + .0005;
  for (int i = 0; i < 90; i++) { if (i >= steps || t > z) break; vec3 p = ro + rd * t; float d = solid ? mapSolid(p) : mapObj(p); if (d < .0012) return t; t += d * .92; }
  return -1.;
}
vec3 nObj(vec3 p){ float dw = 1e3; for (int i = 0; i < uNW; i++) dw = min(dw, word(i, p)); vec2 e = vec2(1., -1.) * (dw < .004 ? .009 : .007); return normalize(e.xyy * mapObj(p + e.xyy) + e.yyx * mapObj(p + e.yyx) + e.yxy * mapObj(p + e.yxy) + e.xxx * mapObj(p + e.xxx)); }
// the studio: floor, a round sweep and a back wall, solved exactly
float room(vec3 ro, vec3 rd, out vec3 n){
  float t = 1e9; n = vec3(0., 1., 0.);
  if (rd.y < 0.) { float s = (FLOOR - ro.y) / rd.y; if (s > 0. && ro.z + rd.z * s > WALL + FIL) { return s; } }
  if (rd.z < 0.) { float s = (WALL - ro.z) / rd.z; if (s > 0. && ro.y + rd.y * s > FLOOR + FIL) { n = vec3(0., 0., 1.); return s; } }
  vec2 c = vec2(FLOOR + FIL, WALL + FIL); vec2 q = ro.yz - c; vec2 d = rd.yz; float A = dot(d, d), B = dot(q, d), C = dot(q, q) - FIL * FIL; float D = B * B - A * C;
  if (D > 0.) { float s = (-B + sqrt(D)) / A; vec3 p = ro + rd * s; if (s > 0. && p.y <= c.x + .01 && p.z <= c.y + .01) { n = normalize(vec3(0., c - p.yz)); return s; } }
  return -1.;
}
// softboxes
struct Box { vec3 c, u, v, n; vec3 e; };
Box lamp(int i){
  Box b;
  if (i == 0) { b.c = vec3(-4.4 + 2.2 * uSwing, 9.2, 5.6); b.u = vec3(2.6, 0., .6); vec3 n = normalize(vec3(0., 1., -.4) - b.c); b.u = normalize(cross(vec3(0., 1., 0.), n)) * 2.7; b.v = normalize(cross(n, b.u)) * 1.7; b.n = n; b.e = vec3(1., .985, .96) * 21. * uKey; }
  else if (i == 1) { b.c = vec3(6.2 - 1.4 * uSwing, 4.6, -3.0); vec3 n = normalize(vec3(0., .6, 0.) - b.c); b.u = normalize(cross(vec3(0., 1., 0.), n)) * .55; b.v = normalize(cross(n, b.u)) * 2.9; b.n = n; b.e = vec3(.93, .97, 1.) * 30. * uRim; }
  else { b.c = vec3(-6.6, 3.0, -1.4); vec3 n = normalize(vec3(0., .4, 0.) - b.c); b.u = normalize(cross(vec3(0., 1., 0.), n)) * .4; b.v = normalize(cross(n, b.u)) * 2.6; b.n = n; b.e = vec3(.93, 1., .97) * 17. * uRim; }
  return b;
}
vec3 env(vec3 d){ return mix(vec3(.010, .011, .012), vec3(.05), smoothstep(-.2, 1., d.y)) * (uKey + .3 * uRim) * .7 * uEnv; }
void basis(vec3 n, out vec3 a, out vec3 b){ float s = n.z >= 0. ? 1. : -1.; float k = -1. / (s + n.z); float m = n.x * n.y * k; a = vec3(1. + s * n.x * n.x * k, s * m, -s * n.x); b = vec3(m, s + n.y * n.y * k, -n.y); }
vec3 cosDir(vec3 n, vec2 u){ vec3 a, b; basis(n, a, b); float r = sqrt(u.x), f = 2. * PI * u.y; return normalize(a * r * cos(f) + b * r * sin(f) + n * sqrt(max(0., 1. - u.x))); }
const vec3 GREEN = vec3(0., .708, .033);
struct Mat { vec3 alb, em; float rough, coat; };
Mat matObj(vec3 p, vec3 rd, vec3 n){
  float a = stroke(p); float dw = 1e3; for (int i = 0; i < uNW; i++) dw = min(dw, word(i, p));
  float best = 1e3; float ws = 0.; float e = 0.; for (int i = 0; i < uND; i++) { float d = dotD(i, p); float w = exp(-max(d, 0.) * 40.); ws += w; e += w * uDotE[i].x; best = min(best, d); } e /= max(ws, 1e-6);
  Mat m; m.em = vec3(0.); m.coat = 1.; m.rough = .07;
  if (dw < min(a, best)) { m.alb = mix(vec3(.80), vec3(.012), step(.5, uWP[0].x)); m.rough = .22; return m; }
  float g = smoothstep(-.07, .07, a - best); if (uDotE[0].w < .03) g = step(0., a - best);
  vec2 uv = clamp((p.xy - uDom.xy) / uDom.zw, .002, .998); float s = textureLod(uField, uv, 0.).y;
  vec3 c = mix(uColB, uColA, smoothstep(uWipe - .05, uWipe + .05, s));
  float edge = exp(-pow((s - uWipe) / .035, 2.)) * step(-.1, uWipe) * step(uWipe, 1.12);
  m.alb = mix(c, GREEN * .8, g); float nv = max(0., -dot(n, rd)); m.em = GREEN * (e * g * (.26 + .74 * nv * nv) + edge * (1. - g) * 1.6);
  return m;
}
Mat matRoom(vec3 p){ Mat m; float r = distance(p, uWave.xyz); float k = smoothstep(uWave.w, uWave.w - .5, r); m.alb = mix(uRoomA, uRoomB, k); float e = exp(-pow((r - uWave.w + .1) / .16, 2.)) * step(uWave.w, 40.); m.em = GREEN * e * .8; float l = dot(m.alb, vec3(.33)); float w = smoothstep(FLOOR + .02, FLOOR + 1.2, p.y); m.rough = mix(.2, .34, l); m.coat = mix(1., .3, l) * (1. - w); return m; }
vec3 soft(int li, float pr, vec2 u, vec3 p, vec3 n, vec3 alb, bool rm){
  Box b = lamp(li); vec3 q = b.c + b.u * (u.x * 2. - 1.) + b.v * (u.y * 2. - 1.); vec3 l = q - p; float d2 = dot(l, l), d = sqrt(d2); l /= d; float nl = dot(n, l), nb = dot(b.n, -l);
  float f = rm && li > 0 ? smoothstep(-3.4, .5, p.z) * .6 : 1.; // the rim strips stay off the back wall
  if (nl <= 0. || nb <= 0. || f <= 0.) return vec3(0.); float area = 4. * length(b.u) * length(b.v);
  return march(p + n * .006, l, d - .01, false, 48) < 0. ? alb / PI * b.e * nl * nb * area / (d2 * pr) * f : vec3(0.);
}
vec3 direct(vec3 p, vec3 n, vec3 alb, bool rm, bool all){
  vec3 c = vec3(0.); vec2 u = rnd2(); vec2 w = rnd2();
  if (all) { c += soft(0, 1., u, p, n, alb, rm); c += soft(1, 1., rnd2(), p, n, alb, rm); c += soft(2, 1., rnd2(), p, n, alb, rm); }
  else { int li = w.x < .5 ? 0 : w.x < .8 ? 1 : 2; c += soft(li, li == 0 ? .5 : li == 1 ? .3 : .2, u, p, n, alb, rm); }
  float tot = 0.; for (int i = 0; i < uND; i++) tot += uDotE[i].y;
  if (tot > 0.) {
    float x = w.y * tot; int k = 0; for (int i = 0; i < uND; i++) { k = i; x -= uDotE[i].y; if (x <= 0.) break; }
    vec4 D = uDot[k]; vec3 v = D.xyz - p; float dd = length(v); float r = D.w; if (dd > r * 1.02) {
      float ct = sqrt(max(0., 1. - r * r / (dd * dd))); vec2 e = rnd2(); float cz = 1. - e.x * (1. - ct); float sz = sqrt(max(0., 1. - cz * cz)); vec3 a, bb; vec3 z = v / dd; basis(z, a, bb); vec3 dr = normalize(a * sz * cos(2. * PI * e.y) + bb * sz * sin(2. * PI * e.y) + z * cz);
      float nn = dot(n, dr); if (nn > 0.) { vec3 kk = alb / PI * GREEN * uDotE[k].x * 1.25 * nn * 2. * PI * (1. - ct) * tot / uDotE[k].y; if (march(p + n * .006, dr, dd - r, true, 40) < 0.) c += kk; }
    }
  }
  return c;
}
struct Hit { float t; bool ob; vec3 p, n; Mat m; };
Hit look(vec3 ro, vec3 rd, int steps){
  Hit h; vec3 n; float tr = room(ro, rd, n); float to = march(ro, rd, tr > 0. ? tr : 60., false, steps); h.ob = to > 0.; h.t = h.ob ? to : tr; if (h.t < 0.) return h;
  h.p = ro + rd * h.t; if (h.ob) { n = nObj(h.p); h.m = matObj(h.p, rd, n); } else h.m = matRoom(h.p); h.n = n; return h;
}
vec3 gloss(vec3 rd, vec3 n, float rough){ vec2 v = rnd2(); vec3 r = reflect(rd, n); float a = rough * rough; vec3 ax, bx; basis(r, ax, bx); float c = pow(1. - v.x * .98, 1. / (.5 / (a * a + 1e-5) + 1.)); float s = sqrt(max(0., 1. - c * c)); vec3 q = normalize(ax * s * cos(2. * PI * v.y) + bx * s * sin(2. * PI * v.y) + r * c); return dot(q, n) < 0. ? r : q; }
vec3 lampSeen(vec3 ro, vec3 rd, float t){ float tl = t > 0. ? t : 1e9; for (int i = 0; i < 3; i++) { Box b = lamp(i); float dn = dot(rd, b.n); if (dn < 0.) { float s = dot(b.c - ro, b.n) / dn; if (s > 0. && s < tl) { vec3 q = ro + rd * s - b.c; float x = abs(dot(q, b.u) / dot(b.u, b.u)), y = abs(dot(q, b.v) / dot(b.v, b.v)); if (x < 1. && y < 1.) return min(b.e, vec3(18.)) * smoothstep(1., .82, x) * smoothstep(1., .88, y); } } } return vec3(-1.); }
vec3 trace(vec3 ro, vec3 rd){
  Hit h = look(ro, rd, 90); if (h.t < 0.) return env(rd);
  vec3 col = h.m.em; float nv = max(0., -dot(h.n, rd)); float F = (.045 + .955 * pow(1. - nv, 5.)) * h.m.coat;
  // both halves of the surface are followed: the varnish and the clay under it
  if (F > .003) {
    vec3 r = gloss(rd, h.n, h.m.rough); vec3 o2 = h.p + h.n * .006; Hit g = look(o2, r, 64); vec3 l = h.ob ? lampSeen(o2, r, g.t) : vec3(-1.);
    vec3 c; if (l.x >= 0.) c = l; else if (g.t < 0.) c = env(r); else c = g.m.em + direct(g.p, g.n, g.m.alb, !g.ob, false) + g.m.alb * env(g.n) * 1.5;
    col += F * c;
  }
  vec3 thr = h.m.alb * (1. - F); col += (1. - F) * direct(h.p, h.n, h.m.alb, !h.ob, true);
  vec3 p = h.p, n = h.n;
  for (int k = 0; k < 2; k++) {
    if (max(thr.x, max(thr.y, thr.z)) < .02) { col += thr * env(n); break; }
    vec3 d = cosDir(n, rnd2()); Hit g = look(p + n * .006, d, 48); if (g.t < 0.) { col += thr * env(d); break; }
    if (!g.ob) col += thr * g.m.em; col += thr * direct(g.p, g.n, g.m.alb, !g.ob, false); thr *= g.m.alb; if (k == 1) col += thr * env(g.n) * 1.5; p = g.p; n = g.n;
  }
  return col;
}
void main(){
  vec2 j = rnd2(); vec2 l = rnd2(); vec2 f = vec2(j.x < .5 ? sqrt(2. * j.x) - 1. : 1. - sqrt(2. - 2. * j.x), j.y < .5 ? sqrt(2. * j.y) - 1. : 1. - sqrt(2. - 2. * j.y));
  vec2 q = (gl_FragCoord.xy + f * .9 + vec2(0.) - uRes * .5) / (uRes.x * .5);
  vec3 d = normalize(uCF * uFoc + uCR * q.x + uCU * q.y); vec3 fp = uCP + d * (uFocus / dot(d, uCF)); float r = sqrt(l.x) * uLens; float a = 2. * PI * l.y; vec3 ro = uCP + uCR * r * cos(a) + uCU * r * sin(a);
  vec3 c = trace(ro, normalize(fp - ro)); if (!(c.x >= 0. && c.y >= 0. && c.z >= 0.)) c = vec3(0.); o = vec4(min(c, vec3(24.)), 1.);
}`;

const DOWN = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; out vec4 o;
vec3 g(vec2 u){ vec3 c = textureLod(uT, u, 0.).rgb; if (uFirst > .5) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(.75, 2.2, m); c = min(c, vec3(9.)); } return c; }
void main(){ vec2 u = gl_FragCoord.xy * 2. * uPx; vec3 s = g(u) * .25; vec2 d = uPx * 1.6; for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) s += g(u + vec2(x, y) * d) * .1875; o = vec4(s, 1.); }`;
const UP = `#version 300 es
precision highp float; uniform sampler2D uT, uB; uniform vec2 uPx, uOut; uniform float uMix; out vec4 o;
void main(){ vec2 u = gl_FragCoord.xy * uOut; vec3 s = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += textureLod(uT, u + vec2(x, y) * uPx * 1.2, 0.).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.; o = vec4(textureLod(uB, u, 0.).rgb + s * uMix, 1.); }`;
const POST = `#version 300 es
precision highp float; uniform sampler2D uT, uBloom; uniform vec2 uRes; uniform float uExp, uFrame, uDay; out vec4 o;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){ vec2 u = gl_FragCoord.xy / uRes; vec3 c = texelFetch(uT, ivec2(gl_FragCoord.xy), 0).rgb; c += textureLod(uBloom, u, 0.).rgb * .055; vec2 v = (u - .5) * vec2(.8, 1.); c *= 1. - dot(v, v) * .55 * (1. - uDay * .75);
  c = aces(c * uExp); c = pow(c, vec3(1. / 2.2)); c += (h(gl_FragCoord.xy + uFrame * 17.3) + h(gl_FragCoord.xy * 1.7 + uFrame * 5.1) - 1.) * .011; o = vec4(c, 1.); }`;

export async function boot(canvas, scale = 1) {
  const W = Math.round(WIDTH * scale); const H = Math.round(HEIGHT * scale); canvas.width = W; canvas.height = H;
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL2'); for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear']) if (!gl.getExtension(e)) throw new Error(`no ${e}`);
  const dbg = gl.getExtension('WEBGL_debug_renderer_info'); console.log('gpu', dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '?');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const tex = (w, h, inf, fmt, type, data = null, filt = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inf, w, h, 0, fmt, type, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filt); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
  const target = (w, h, inf = gl.RGBA32F, type = gl.FLOAT) => { const t = tex(w, h, inf, gl.RGBA, type); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  gl.bindVertexArray(gl.createVertexArray());
  const pField = prog(FIELD); const pTrace = prog(TRACE); const pDown = prog(DOWN); const pUp = prog(UP); const pPost = prog(POST);
  const field = target(SDFSIZE, SDFSIZE); const acc = target(W, H); const norm = target(W, H, gl.RGBA16F, gl.HALF_FLOAT);
  const chainT = []; { let w = W; let h = H; for (let i = 0; i < 7; i++) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); chainT.push([target(w, h, gl.RGBA16F, gl.HALF_FLOAT), target(w, h, gl.RGBA16F, gl.HALF_FLOAT)]); } }
  const ptsT = tex(N + 1, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, gl.NEAREST);
  // words: glyph shapes to signed distance, once
  await Promise.all(['700 180px Plex'].map((f) => document.fonts.load(f, 'وش مكتوب؟'))); await document.fonts.ready;
  const TW = 1024; const TH = Math.round(TW / 3.4); const atlas = new Float32Array(TW * TH * 6); const PX = 6.8 / TW; const EM = 1.42;
  WORDS.forEach((w, k) => {
    const c = new OffscreenCanvas(TW, TH); const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH); g.fillStyle = '#fff'; g.font = `700 ${EM / PX}px Plex`; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(w, TW / 2, TH * 0.586);
    const d = g.getImageData(0, 0, TW, TH).data; const a = new Float64Array(TW * TH); const z = new Float64Array(TW * TH);
    // a pixel is on the outline only when it has a dark neighbour: where two letters overlap the canvas leaves faint seams inside the ink
    const near = (i) => { for (const o of [-TW - 1, -TW, -TW + 1, -1, 1, TW - 1, TW, TW + 1]) if ((d[(i + o) * 4] ?? 0) < 90) return true; return false; };
    for (let i = 0; i < TW * TH; i++) { let v = d[i * 4] / 255; if (v > 0.3 && v < 1 && !near(i)) v = 1; a[i] = v >= 1 ? 0 : v <= 0 ? 1e10 : Math.max(0, 0.5 - v) ** 2; z[i] = v <= 0 ? 0 : v >= 1 ? 1e10 : Math.max(0, v - 0.5) ** 2; }
    edt(a, TW, TH); edt(z, TW, TH); for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const i = y * TW + x; atlas[(k * TH + (TH - 1 - y)) * TW + x] = (Math.sqrt(a[i]) - Math.sqrt(z[i])) * PX; }
  });
  for (let pass = 0; pass < 3; pass++) { const src = atlas.slice(); for (let y = 1; y < TH * 6 - 1; y++) if (y % TH && (y + 1) % TH) for (let x = 1; x < TW - 1; x++) { const i = y * TW + x; atlas[i] = src[i] * 0.25 + (src[i - 1] + src[i + 1] + src[i - TW] + src[i + TW]) * 0.125 + (src[i - TW - 1] + src[i - TW + 1] + src[i + TW - 1] + src[i + TW + 1]) * 0.0625; } }
  const typeT = tex(TW, TH * 6, gl.R32F, gl.RED, gl.FLOAT, atlas);

  const COL = [[0.78, 0.785, 0.78], [0.011, 0.0125, 0.0135], [0.0, 0.42, 0.055]]; const ROOM = [[0.0105, 0.0122, 0.0135], [0.86, 0.87, 0.875]];
  const bindT = (u, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, unit); };
  const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const dotF = new Float32Array(MAXD * 4); const dotP = new Float32Array(MAXD * 4); const dotE = new Float32Array(MAXD * 4); const wF = new Float32Array(8); const wP = new Float32Array(8);
  let u8 = null;
  const setup = (t) => {
    const s = state(t);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, ptsT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N + 1, 1, gl.RGBA, gl.FLOAT, s.stroke.pts);
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, field.f); gl.viewport(0, 0, SDFSIZE, SDFSIZE); gl.useProgram(pField.p); bindT(pField.u.uPts, 7, ptsT); gl.uniform4fv(pField.u.uDom, DOM); gl.uniform1f(pField.u.uSize, SDFSIZE); draw();
    const u = pTrace.u; gl.useProgram(pTrace.p); const D = s.dots.filter((d) => d.r > 0.004); const lo = [1e9, 1e9, 1e9]; const hi = [-1e9, -1e9, -1e9];
    const grow = (p, r) => { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - r); hi[k] = Math.max(hi[k], p[k] + r); } };
    for (let i = 0; i <= N; i += 2) grow([s.stroke.pts[i * 4], s.stroke.pts[i * 4 + 1], 0], s.stroke.r + 0.06);
    let kk = 0.02; D.forEach((d, i) => { dotF.set([...d.p, d.r], i * 4); dotP.set([d.sy, d.box, 0, d.sx ?? 1], i * 4); dotE.set([d.e, d.e * d.r * d.r, d.goo ? 1 : 0, 0], i * 4); kk = Math.max(kk, d.k); grow(d.p, d.r * 1.5 + 0.05); }); dotE[3] = kk;
    s.words.forEach((w, i) => { wF.set([w.x, w.y, w.z, w.w], i * 4); wP.set([0, Math.cos(w.rx), Math.sin(w.rx), w.s], i * 4); grow([w.x, w.y, w.z], 0.2); grow([w.x - 3.4 * 0.62, w.y - 0.86, w.z - 0.9], 0); grow([w.x + 3.4 * 0.62, w.y + 0.86, w.z + 0.9], 0); });
    gl.uniform1i(u.uND, D.length); gl.uniform4fv(u.uDot, dotF); gl.uniform4fv(u.uDotP, dotP); gl.uniform4fv(u.uDotE, dotE); gl.uniform1f(u.uK, s.k); gl.uniform1f(u.uR, s.stroke.r);
    gl.uniform1i(u.uNW, s.words.length); gl.uniform4fv(u.uW, wF); gl.uniform4fv(u.uWP, wP); gl.uniform3fv(u.uBMin, lo); gl.uniform3fv(u.uBMax, hi); gl.uniform4fv(u.uDom, DOM);
    const c = s.cam; gl.uniform3fv(u.uCP, c.pos); gl.uniform3fv(u.uCR, c.r); gl.uniform3fv(u.uCU, c.up); gl.uniform3fv(u.uCF, c.fwd); gl.uniform1f(u.uFoc, c.foc); gl.uniform1f(u.uFocus, c.focus); gl.uniform1f(u.uLens, c.lens);
    gl.uniform3fv(u.uColA, COL[s.col.from]); gl.uniform3fv(u.uColB, COL[s.col.to]); gl.uniform1f(u.uWipe, s.col.w); gl.uniform3fv(u.uRoomA, ROOM[s.world.from]); gl.uniform3fv(u.uRoomB, ROOM[s.world.to]); gl.uniform4f(u.uWave, ...s.world.c, s.world.r);
    gl.uniform1f(u.uKey, s.light.key); gl.uniform1f(u.uRim, s.light.rim); gl.uniform1f(u.uSwing, s.light.swing); gl.uniform1f(u.uEnv, s.light.env); bindT(u.uField, 0, field.t); bindT(u.uType, 1, typeT);
    return s;
  };
  /** One finished frame: `spp` samples over `slices` moments of a 180° shutter. */
  const frame = (f, { spp = 64, slices = 8, shutter = 0.5 } = {}) => {
    slices = Math.min(slices, spp); const per = Math.ceil(spp / slices); const total = per * slices; let day = 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (let j = 0; j < slices; j++) {
      const s = setup((f + ((j + 0.5) / slices) * shutter) / FPS); day = s.world.to === 1 ? 1 : 0; const u = pTrace.u;
      gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uFrame, f); gl.uniform1i(u.uSpp, total);
      for (let k = 0; k < per; k++) { gl.uniform1i(u.uS, k * slices + j); draw(); } gl.flush();
    }
    gl.disable(gl.BLEND);
    return total;
  };
  const finish = (f, total) => {
    gl.disable(gl.BLEND);
    // average, then a pyramid for the glow
    gl.useProgram(pUp.p); gl.bindFramebuffer(gl.FRAMEBUFFER, norm.f); gl.viewport(0, 0, W, H); gl.useProgram(pNorm.p); bindT(pNorm.u.uT, 0, acc.t); gl.uniform1f(pNorm.u.uN, 1 / total); draw();
    gl.useProgram(pDown.p); let src = norm; chainT.forEach(([a], i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.viewport(0, 0, a.w, a.h); bindT(pDown.u.uT, 0, src.t); gl.uniform2f(pDown.u.uPx, 1 / src.w, 1 / src.h); gl.uniform1f(pDown.u.uFirst, i ? 0 : 1); draw(); src = a; });
    gl.useProgram(pUp.p); let low = chainT.at(-1)[0]; for (let i = chainT.length - 2; i >= 0; i--) { const [a, z] = chainT[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, z.f); gl.viewport(0, 0, z.w, z.h); bindT(pUp.u.uT, 0, low.t); bindT(pUp.u.uB, 1, a.t); gl.uniform2f(pUp.u.uPx, 1 / low.w, 1 / low.h); gl.uniform2f(pUp.u.uOut, 1 / z.w, 1 / z.h); gl.uniform1f(pUp.u.uMix, 0.9); draw(); low = z; }
    gl.useProgram(pPost.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); bindT(pPost.u.uT, 0, norm.t); bindT(pPost.u.uBloom, 1, low.t); gl.uniform2f(pPost.u.uRes, W, H); gl.uniform1f(pPost.u.uExp, 1.0); gl.uniform1f(pPost.u.uFrame, f % 97); gl.uniform1f(pPost.u.uDay, state(f / FPS).world.to === 1 ? 1 : 0); draw();
  };
  const pNorm = prog(`#version 300 es
precision highp float; uniform sampler2D uT; uniform float uN; out vec4 o; void main(){ o = vec4(texelFetch(uT, ivec2(gl_FragCoord.xy), 0).rgb * uN, 1.); }`);
  const err = gl.getError(); if (err) throw new Error(`gl error ${err}`);
  return {
    W, H, gl,
    async render(f, o) { const n = frame(f, o); finish(f, n); const e = gl.getError(); if (e) throw new Error(`gl error ${e} at ${f}`); },
    pixels() { u8 ||= new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, u8); return u8; },
  };
}
function edt(g, w, h) { // Felzenszwalb
  const n = Math.max(w, h); const f = new Float64Array(n); const v = new Int32Array(n); const z = new Float64Array(n + 1);
  const run = (off, st, len) => { for (let q = 0; q < len; q++) f[q] = g[off + q * st]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < len; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k]; g[off + q * st] = f[r] + (q - r) ** 2; } };
  for (let x = 0; x < w; x++) run(x, w, h); for (let y = 0; y < h; y++) run(y * w, 1, w);
}
