// The renderer: a small path tracer in WebGL2. The dancing figure is baked once into a 3D texture whose third axis is
// time, so the white body is literally the movement laid out in space, and the phone's screen shows the slice at "now".
import { state, YC, CARD, PHONE, SLAB, U } from './film.mjs';
import { pose, PERIOD } from './figure.mjs';
import { WIDTH, HEIGHT, FPS, BEAT } from './timeline.mjs';
import { ROWS, ROW, FRAC, ar } from './copy.mjs';

const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const NX = 208, NZ = 1280; const SPAN = 2.6; const LZ = PERIOD * U * BEAT; // size of the baked block in units
// Red: a safe distance in space-time for the ray (the nearest moment counts too, so a fast limb is never jumped over).
// Green: the plain distance to the figure at that moment, for the slice on the screen and for the normals.
const NEAR = [1, 2, 3, 4, 6, 8, 11, 15, 20, 28, 40, 60];
const BAKE = `#version 300 es
precision highp float; uniform vec4 uN[${NEAR.length * 20}]; uniform float uK[${NEAR.length * 2}]; uniform vec4 uB[10]; uniform float uR[10]; uniform float uDz; out vec4 o;
float seg(vec2 p, vec4 s, float r){ vec2 a = p - s.xy, b = s.zw - s.xy; return length(a - b * clamp(dot(a, b) / max(dot(b, b), 1e-6), 0., 1.)) - r; }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float fig(vec2 p, vec4 s[10]){ float d = seg(p, s[0], uR[0]); for (int i = 1; i < 10; i++) d = i == 1 ? min(d, seg(p, s[1], uR[1])) : smin(d, seg(p, s[i], uR[i]), .07); return d; }
void main(){ vec2 p = (gl_FragCoord.xy / ${NX}. - .5) * ${SPAN}; float m = fig(p, uB), D = 1e3, a = 0., z = 0.;
  for (int k = 0; k < ${NEAR.length * 2}; k++) { vec4 c[10]; for (int i = 0; i < 10; i++) c[i] = uN[k * 10 + i]; float f = fig(p, c); if (k == 0) a = f; if (k == 1) z = f; D = min(D, length(vec2(uK[k] * uDz, max(f, 0.)))); }
  float g = (z - a) / (2. * uDz); float d = m / sqrt(1. + g * g); o = vec4(m > 0. ? min(d, D) : d, m, 0., 1.); }`;

const TRACE = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;
uniform vec2 uRes; uniform int uS, uSpp; uniform float uFrame;
uniform sampler3D uBody; uniform sampler2D uType, uUI, uMark, uNum;
uniform float uPhase; uniform vec2 uB; uniform float uCz[4]; uniform int uNC; uniform vec3 uLat; uniform vec4 uSt; uniform float uFrontPh;
uniform vec4 uPh; uniform vec4 uScr; uniform vec3 uRul; uniform vec2 uDay; uniform float uFog;
uniform vec3 uCP, uCR, uCU, uCF; uniform vec2 uSh; uniform float uFoc, uFocus, uLens;
uniform int uNW; uniform vec4 uW[3], uWP[3], uWK[3];
uniform vec3 uMin, uMax;
out vec4 o;
const float PI = 3.14159265; const float YC = ${YC.toFixed(4)}; const vec2 CARD = vec2(${CARD.map((v) => v.toFixed(4)).join(', ')}); const vec3 PHONE = vec3(${PHONE.map((v) => v.toFixed(4)).join(', ')}); const float SLAB = ${SLAB.toFixed(5)}; const float U1 = ${U.toFixed(4)};
const vec3 GREEN = vec3(0., .708, .0331), DEEP = vec3(0., .1441, .0409), NIGHT = vec3(.00605, .00700, .00802), DAY = vec3(.8714, .8796, .8879);
const vec3 KEY = vec3(.36, .80, .48), RIM = vec3(-.80, .36, -.48);
uvec4 pcg(uvec4 v){ v = v * 1664525u + 1013904223u; v.x += v.y*v.w; v.y += v.z*v.x; v.z += v.x*v.y; v.w += v.y*v.z; v ^= v >> 16u; v.x += v.y*v.w; v.y += v.z*v.x; v.z += v.x*v.y; v.w += v.y*v.z; return v; }
int gDim = 0;
vec2 rnd2(){ uvec4 h = pcg(uvec4(uvec2(gl_FragCoord.xy), uint(uFrame), uint(gDim))); gDim++; float i = float((uint(uS) * (2u * (h.z % 64u) + 1u) + h.w) % uint(uSpp)); return fract(vec2(h.xy) / 4294967296. + i * vec2(0.75487766625, 0.56984029100)); }
float slab(vec3 v, vec2 h, float r, float hz, float e){ vec2 q = abs(v.xy) - (h - r); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; vec2 w = vec2(d, abs(v.z) - hz) + e; return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - e; }
vec2 body2(vec2 p, float ph){ return textureLod(uBody, vec3(clamp(vec2(p.x, p.y - YC) / ${SPAN} + .5, .004, .996), ph / ${PERIOD}.), 0.).rg; }
float bodyD(vec3 p){
  if (uB.y - uB.x < .01) return 1e3; float zc = max(p.z - uB.y, uB.x - p.z); vec2 q = abs(vec2(p.x, p.y - YC)) - 1.24; float ex = length(max(q, 0.)); if (ex > .03) return max(ex, zc) + .03; if (zc > .4) return zc;
  return max(body2(p.xy, uPhase + p.z / (U1 * ${BEAT.toFixed(8)})).x * .8, zc);
}
float bodyM(vec3 p){ return max(body2(p.xy, uPhase + p.z / (U1 * ${BEAT.toFixed(8)})).y, max(p.z - uB.y, uB.x - p.z)); } // same surface, true slope: for normals
float cardD(vec3 p){
  float d = 1e3; vec3 v = p - vec3(0., YC, 0.);
  for (int i = 0; i < uNC; i++) d = min(d, slab(v - vec3(0., 0., uCz[i] - SLAB * .5), CARD, .13, SLAB * .5, .006));
  if (uLat.y > 0.) { float k = max(0., floor((uLat.x - p.z) / uLat.y + .5)); d = min(d, slab(v - vec3(0., 0., uLat.x - k * uLat.y - SLAB * .5), CARD, .13, SLAB * .5, .006)); }
  if (uSt.y - uSt.x > .001) d = min(d, slab(vec3(v.x, v.y / uSt.w, v.z - (uSt.x + uSt.y) * .5), CARD, .13, (uSt.y - uSt.x) * .5, .006) * min(1., uSt.w));
  return d;
}
float phoneD(vec3 p){ return slab(p - vec3(0., uPh.x, -PHONE.z), PHONE.xy, .3, PHONE.z, .035); }
const vec2 WH = vec2(3.4, 1.);
vec3 wl(int i, vec3 p){ vec3 v = p - uW[i].xyz; vec4 Q = uWP[i]; return vec3(v.x * Q.x - v.z * Q.y, v.y, v.x * Q.y + v.z * Q.x) / Q.z; }
float word(int i, vec3 p){
  vec3 v = wl(i, p); float s = uWP[i].z; vec2 a = abs(v.xy) - WH; float z = abs(v.z); float far = length(vec3(max(a, 0.), max(z - .1, 0.))); if (far > .05) return (far + .015) * s;
  vec2 uv = clamp(v.xy / WH * .5 + .5, .002, .998); float d = textureLod(uType, vec2(uv.x, (uW[i].w + clamp(uv.y, .01, .99)) / ${ROWS.length}.), 0.).r; d = max(d, max(a.x, a.y) + .012);
  vec2 w = vec2(d + .022, z - .085 + .022); float r = (min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .022) * s; return max(r, uWK[i].w - dot(uWK[i].xyz, p));
}
float map(vec3 p){ float d = min(bodyD(p), min(cardD(p), phoneD(p))); for (int i = 0; i < uNW; i++) d = min(d, word(i, p)); return d; }
bool box(vec3 ro, vec3 rd, vec3 lo, vec3 hi, inout vec2 r){ vec3 iv = 1. / rd; vec3 a = (lo - ro) * iv, z = (hi - ro) * iv; vec3 mn = min(a, z), mx = max(a, z); float n = max(max(mn.x, mn.y), max(mn.z, 0.)), f = min(mx.x, min(mx.y, mx.z)); if (f <= n) return false; r = vec2(min(r.x, n), max(r.y, f)); return true; }
float march(vec3 ro, vec3 rd, float tmax, int steps){
  vec2 r = vec2(1e9, -1.); box(ro, rd, uMin, uMax, r); for (int i = 0; i < uNW; i++) { float s = uWP[i].z; vec3 h = vec3(3.4 * abs(uWP[i].x) + .12, 1.02, 3.4 * abs(uWP[i].y) + .12) * s; box(ro, rd, uW[i].xyz - h, uW[i].xyz + h, r); }
  if (r.y < 0.) return -1.; float z = min(r.y, tmax); float t = r.x + .0005, t0 = t;
  for (int i = 0; i < 170; i++) { if (i >= steps || t > z) break; float d = map(ro + rd * t); if (d < .0008 + .00016 * t) { if (d < -.0004 && steps > 100) { float a = t0, b = t; for (int j = 0; j < 7; j++) { float m = (a + b) * .5; if (map(ro + rd * m) < .0004) b = m; else a = m; } t = b; } return t; } t0 = t; t += d; }
  return -1.;
}
int which(vec3 p){ float a = bodyD(p), c = cardD(p), f = phoneD(p); float m = min(a, min(c, f)); int k = m == a ? 0 : m == c ? 1 : 2; for (int i = 0; i < uNW; i++) { float w = word(i, p); if (w < m) { m = w; k = 3 + i; } } return k; }
vec3 nrm(vec3 p, int k){ if (k == 0) { vec2 e = vec2(1., -1.) * .014; return normalize(e.xyy * bodyM(p + e.xyy) + e.yyx * bodyM(p + e.yyx) + e.yxy * bodyM(p + e.yxy) + e.xxx * bodyM(p + e.xxx)); } vec2 e = vec2(1., -1.) * (k > 2 ? .007 : .0025); return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)); }
void basis(vec3 n, out vec3 a, out vec3 b){ float s = n.z >= 0. ? 1. : -1.; float k = -1. / (s + n.z); float m = n.x * n.y * k; a = vec3(1. + s * n.x * n.x * k, s * m, -s * n.x); b = vec3(m, s + n.y * n.y * k, -n.y); }
vec3 cone(vec3 n, float c0, vec2 u){ vec3 a, b; basis(n, a, b); float c = 1. - u.x * (1. - c0), s = sqrt(max(0., 1. - c * c)), f = 2. * PI * u.y; return a * s * cos(f) + b * s * sin(f) + n * c; }
vec3 cosDir(vec3 n, vec2 u){ vec3 a, b; basis(n, a, b); float r = sqrt(u.x), f = 2. * PI * u.y; return normalize(a * r * cos(f) + b * r * sin(f) + n * sqrt(max(0., 1. - u.x))); }
float dayAt(vec3 p){ return uDay.x < 0. ? 0. : smoothstep(uDay.x, uDay.x - .8 - uDay.x * .1, length(p.xz)); }
vec3 ground(vec3 p){ return mix(NIGHT, DAY, dayAt(p)); }
vec3 sky(vec3 ro, vec3 rd){ return ground(vec3(ro.xz + rd.xz * 60., 0.).xzy); }
vec3 env(vec3 d){ vec3 n = mix(vec3(.030, .034, .038), vec3(.13, .135, .14), smoothstep(-.3, 1., d.y)); return mix(n, vec3(.86, .87, .88) * mix(.8, 1.05, smoothstep(-.2, .8, d.y)), uDay.y); }
vec3 shine(vec3 d){ vec3 k = vec3(1., .99, .97) * smoothstep(.955, .975, dot(d, normalize(KEY))) * 5. + vec3(.95, 1., .98) * smoothstep(.90, .93, dot(d, normalize(RIM))) * 2.6; return env(d) + k * mix(1., .35, uDay.y); }
struct Mat { vec3 alb, em; float rough, f0; };
float line(float x, float c, float w, float fw){ return smoothstep(w + fw, w, abs(x - c)); }
vec3 screen(vec2 q){ // q: on the phone's face, units, origin at its centre
  vec2 h = PHONE.xy - .05; vec2 uv = q / h * .5 + .5; vec4 ui = textureLod(uUI, vec2(uv.x, uv.y), 0.); vec3 c = vec3(.0033, .0037, .0042);
  vec2 v = q - vec2(0., YC - 2.55); vec2 a = abs(v) - (CARD - .13); float e = length(max(a, 0.)) + min(max(a.x, a.y), 0.) - .13;
  if (e < 0.) { vec3 g = mix(vec3(.019, .022, .025), c, uScr.y); vec2 w = abs(v); c = g * (1. - .9 * uScr.w);
    float d = body2(vec2(v.x, v.y + YC), uPhase).y; float m = textureLod(uMark, clamp(v / 2.2 + .5, .004, .996), 0.).r; d = mix(d, m, uScr.y) - .30 * uScr.y * (1. - uScr.y); if (uScr.x > .5 && d < 0.) c = GREEN * (1. - .55 * uScr.w);
  }
  return mix(c, ui.rgb, ui.a);
}
float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
Mat matObj(vec3 p, vec3 n, int k){
  Mat m; m.em = vec3(0.); m.rough = .3; m.f0 = .04; vec3 WHITE = mix(vec3(.80, .805, .81), vec3(.83), uDay.y);
  if (k == 0) { m.alb = mix(WHITE, GREEN * .72, uDay.y); m.em = GREEN * .07 * uDay.y; return m; }
  if (k == 1) {
    bool st = uSt.y - uSt.x > .001 && p.z > uSt.x - .01 && p.z < uSt.y + .01; vec3 c = GREEN; float lum = 1.;
    if (st) { float i = (p.z - uSt.x) / SLAB; float id = floor(i); float f = i - id; lum = .80 + .34 * hash(id); lum *= mix(.42, 1., smoothstep(0., .16, min(f, 1. - f))); c = mix(GREEN, DEEP, p.z > .0 ? uSt.z : uDay.y); }
    if (abs(n.z) > .7) { float d = st ? body2(p.xy, uFrontPh).y : body2(p.xy, uPhase + p.z / (U1 * ${BEAT.toFixed(8)})).y; if (d < 0.) { m.alb = WHITE; m.em = vec3(.30); return m; } lum = 1.; }
    m.alb = c * .62 * lum; m.em = c * .40 * lum; m.rough = .35; return m;
  }
  if (k == 2) { vec2 q = vec2(p.x, p.y - uPh.x); vec2 a = abs(q) - (PHONE.xy - .05 - .26); float e = length(max(a, 0.)) + min(max(a.x, a.y), 0.) - .26;
    if (n.z > .9 && e < 0.) { m.alb = vec3(.004); m.em = screen(q); m.rough = .08; m.f0 = mix(.035, .010, uDay.y); return m; }
    m.alb = vec3(.055, .058, .062); m.rough = .22; m.f0 = .35; return m; }
  float ink = uWP[k - 3].w; m.alb = mix(vec3(.84), vec3(.0075), ink); m.em = vec3(.34) * (1. - ink); m.rough = .3; return m;
}
vec3 flatShade(vec3 p, vec3 n, Mat m){ float k = max(0., dot(n, normalize(KEY))) * .75 + max(0., dot(n, normalize(RIM))) * .35; return m.em + m.alb * (k * mix(1., .5, uDay.y) + env(n)); }
vec3 seen(vec3 ro, vec3 rd, int steps, bool spec, out bool hit){ // what a secondary ray sees
  float tf = rd.y < 0. ? -ro.y / rd.y : 1e9; float t = march(ro, rd, min(tf, 60.), steps); hit = t > 0.;
  if (hit) { vec3 p = ro + rd * t; int k = which(p); vec3 n = nrm(p, k); return flatShade(p, n, matObj(p, n, k)); }
  if (rd.y < 0.) return ground(ro + rd * tf) * mix(1., .9, uDay.y); return spec ? shine(rd) : env(rd);
}
vec3 gloss(vec3 rd, vec3 n, float rough){ vec3 r = reflect(rd, n); float a = rough * rough; vec2 v = rnd2(); vec3 q = cone(r, 1., vec2(0.)); vec3 ax, bx; basis(r, ax, bx); float c = pow(1. - v.x * .98, 1. / (.5 / (a * a + 1e-5) + 1.)); float s = sqrt(max(0., 1. - c * c)); q = normalize(ax * s * cos(2. * PI * v.y) + bx * s * sin(2. * PI * v.y) + r * c); return dot(q, n) < 0. ? r : q; }
vec3 floorCol(vec3 p, float t){
  vec3 g = ground(p); float d = dayAt(p); vec3 ink = mix(vec3(.052, .058, .063), vec3(.36, .37, .38), d);
  // the ruler: a long tick every second, short ones every fifth of a second, true to the length of the body
  float s = (p.z - uRul.x) / U1; float fw = t * .0011; float x = p.x - 1.62; float a = 0.;
  if (x > 0. && x < .55 && s > -.02 - 1e4 * (1. - uRul.z) && s < 20.02 + 1e4 * (1. - uRul.z)) { float k = floor(s + .5); a = line(s, k, .010, fw) * step(x, .52); float q = floor(s * 5. + .5); a = max(a, line(s * 5., q, .035, fw * 5.) * step(x, .2)); a *= uRul.y; }
  if (uRul.z > .01 && x > .62 && x < 2.62) { float k = floor(s / 5. + .5); vec2 q = vec2((x - .66) / 1.9, .5 - (s - k * 5.) * U1 / 1.0); if (k > -.5 && k < 4.5 && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) a = max(a, textureLod(uNum, vec2(q.x, (k + q.y) / 5.), 0.).r * uRul.z * 1.0); }
  vec3 c = mix(g, mix(ink, uRul.z > .5 && x > .62 ? vec3(.62) : ink, 1. - d), a);
  if (uDay.x > 0.) c += GREEN * exp(-pow((length(p.xz) - uDay.x) / (.12 + uDay.x * .03), 2.)) * .8;
  return c;
}
vec3 trace(vec3 ro, vec3 rd){
  float tf = rd.y < 0. ? -ro.y / rd.y : 1e9; float t = march(ro, rd, min(tf, 160.), 170); vec3 bg = sky(ro, rd); vec3 c; bool h;
  if (t > 0.) {
    vec3 p = ro + rd * t; int k = which(p); vec3 n = nrm(p, k); if (dot(n, rd) > 0.) n = normalize(n - rd * dot(n, rd) * 1.02); Mat m = matObj(p, n, k); vec3 q = p + n * (k == 0 ? .02 : .012); c = m.em;
    float nv = max(0., -dot(n, rd)); float F = m.f0 + (1. - m.f0) * pow(1. - nv, 5.) * (1. - m.rough * .6);
    vec3 l = cone(normalize(KEY), .985, rnd2()); float nl = dot(n, l); vec3 e = vec3(0.); if (nl > 0. && march(q, l, 14., 64) < 0.) e += vec3(1., .985, .96) * nl * mix(.92, .55, uDay.y);
    l = cone(normalize(RIM), .96, rnd2()); nl = dot(n, l); if (nl > 0. && march(q, l, 14., 56) < 0.) e += vec3(.93, 1., .97) * nl * mix(.62, .12, uDay.y);
    if (max(m.alb.r, m.alb.g) > .01) e += seen(q, cosDir(n, rnd2()), 48, false, h); c += (1. - F) * m.alb * e;
    if (F > .02) c += F * seen(q, gloss(rd, n, m.rough), 56, true, h);
    float f = 1. - exp(-pow(t / uFog, 2.4)); c = mix(c, bg, f);
  } else if (tf < 160.) {
    vec3 p = ro + rd * tf; vec3 n = vec3(0., 1., 0.), q = p + n * .01; c = floorCol(p, tf); float near = max(abs(p.x) - 6., 0.);
    if (near <= 0.) {
      vec3 l = cone(normalize(KEY), .975, rnd2()); float v = march(q, l, 14., 56) < 0. ? 1. : 0.; vec3 s = seen(q, cosDir(n, rnd2()), 44, false, h); vec3 amb = h ? min(s, vec3(1.)) * .55 : vec3(1.);
      c *= mix(vec3(1.), v * .42 + amb * .58, 1. - exp(-1.)*0.); float F = .03 + .5 * pow(1. - max(0., -rd.y), 5.); F *= mix(1.6, .5, uDay.y);
      vec3 r = seen(q, gloss(rd, n, .2), 56, true, h); if (h) c += F * r;
    }
    float f = 1. - exp(-pow(tf / uFog, 2.4)); c = mix(c, bg, f);
  } else c = bg;
  return c;
}
void main(){
  vec2 j = rnd2(), l = rnd2(); vec2 f = vec2(j.x < .5 ? sqrt(2. * j.x) - 1. : 1. - sqrt(2. - 2. * j.x), j.y < .5 ? sqrt(2. * j.y) - 1. : 1. - sqrt(2. - 2. * j.y));
  vec2 q = (gl_FragCoord.xy + f * .85 - uRes * .5) / (uRes.x * .5) - uSh; vec3 d = normalize(uCF * uFoc + uCR * q.x + uCU * q.y);
  vec3 fp = uCP + d * (uFocus / dot(d, uCF)); float r = sqrt(l.x) * uLens, a = 2. * PI * l.y; vec3 ro = uCP + uCR * r * cos(a) + uCU * r * sin(a);
  vec3 c = trace(ro, normalize(fp - ro)); if (!(c.x >= 0. && c.y >= 0. && c.z >= 0.)) c = vec3(0.); o = vec4(min(c, vec3(6.)), 1.);
}`;
const POST = `#version 300 es
precision highp float; uniform sampler2D uT; uniform float uN; out vec4 o;
vec3 sh(vec3 x){ return mix(x, .82 + .18 * (1. - exp(-(x - .82) / .18)), step(.82, x)); }
void main(){ vec3 c = sh(max(texelFetch(uT, ivec2(gl_FragCoord.xy), 0).rgb * uN, 0.)); c = mix(12.92 * c, 1.055 * pow(max(c, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c)); float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5; o = vec4(c + n / 255., 1.); }`;

const loadImg = (src) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error(src)); i.src = src; });
export async function boot(canvas, scale = 1) {
  const W = Math.round(WIDTH * scale); const H = Math.round(HEIGHT * scale); canvas.width = W; canvas.height = H;
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL2'); for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear']) if (!gl.getExtension(e)) throw new Error(`no ${e}`);
  const dbg = gl.getExtension('WEBGL_debug_renderer_info'); console.log('gpu', dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '?');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const params = (T, filt, wrap = gl.CLAMP_TO_EDGE) => { for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(T, k, filt); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, k, gl.CLAMP_TO_EDGE); if (T === gl.TEXTURE_3D) gl.texParameteri(T, gl.TEXTURE_WRAP_R, wrap); };
  const tex = (w, h, inf, fmt, type, data = null) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inf, w, h, 0, fmt, type, data); params(gl.TEXTURE_2D, gl.LINEAR); return t; };
  gl.bindVertexArray(gl.createVertexArray()); const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  // ---- the figure, baked along time
  const bodyT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, bodyT); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RG16F, NX, NX, NZ); params(gl.TEXTURE_3D, gl.LINEAR, gl.REPEAT);
  const pBake = prog(BAKE); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, NX, NX); gl.useProgram(pBake.p); const DP = PERIOD / NZ; const set = (u, caps) => gl.uniform4fv(u, new Float32Array(caps.flatMap((c) => c.slice(0, 4))));
  gl.uniform1f(pBake.u.uDz, LZ / NZ); const KS = NEAR.flatMap((k) => [-k, k]); gl.uniform1fv(pBake.u.uK, new Float32Array(KS));
  for (let i = 0; i < NZ; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, bodyT, 0, i); const p = (i + 0.5) * DP; const m = pose(p); set(pBake.u.uN, KS.flatMap((k) => pose(p + k * DP))); set(pBake.u.uB, m); gl.uniform1fv(pBake.u.uR, new Float32Array(m.map((c) => c[4]))); draw(); }
  const pTrace = prog(TRACE); const pPost = prog(POST);
  const accT = tex(W, H, gl.RGBA32F, gl.RGBA, gl.FLOAT); const accF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, accF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, accT, 0);
  // ---- words: glyph shapes to signed distance
  await Promise.all(['700 180px Plex', '600 60px PlexS'].map((f) => document.fonts.load(f, 'صورة٠١٥'))); await document.fonts.ready;
  const TW = 1024; const TH = 300; const PX = 6.8 / TW; const EM = 1.24; const NR = ROWS.length;
  const typeT = tex(TW, TH * NR, gl.R32F, gl.RED, gl.FLOAT, new Float32Array(TW * TH * NR));
  const row = (k, txt) => {
    const c = new OffscreenCanvas(TW, TH); const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH); g.fillStyle = '#fff'; g.direction = 'rtl'; g.textBaseline = 'alphabetic';
    if (k === ROW.frac) {
      g.font = '700 172px Plex'; const w2 = g.measureText(FRAC.second).width; const all = w2 + 34 + 196; const x1 = TW / 2 + all / 2; const cx = x1 - 98; g.textAlign = 'center'; g.font = '700 150px Plex'; g.fillText(FRAC.one, cx, 122); g.fillRect(cx - 88, 140, 176, 13); g.fillText(FRAC.fifty, cx, 276); g.font = '700 172px Plex'; g.textAlign = 'right'; g.fillText(FRAC.second, x1 - 196 - 34, 200);
    } else { let s = EM / PX; g.font = `700 ${s}px Plex`; const w = g.measureText(txt).width; if (w > TW - 24) { s *= (TW - 24) / w; g.font = `700 ${s}px Plex`; } g.textAlign = 'center'; g.fillText(txt, TW / 2, TH * 0.5 + s * 0.27); }
    const d = g.getImageData(0, 0, TW, TH).data; const a = new Float64Array(TW * TH); const z = new Float64Array(TW * TH); const near = (i) => { for (const o of [-TW - 1, -TW, -TW + 1, -1, 1, TW - 1, TW, TW + 1]) if ((d[(i + o) * 4] ?? 0) < 90) return true; return false; };
    for (let i = 0; i < TW * TH; i++) { let v = d[i * 4] / 255; if (v > 0.3 && v < 1 && !near(i)) v = 1; a[i] = v >= 1 ? 0 : v <= 0 ? 1e10 : Math.max(0, 0.5 - v) ** 2; z[i] = v <= 0 ? 0 : v >= 1 ? 1e10 : Math.max(0, v - 0.5) ** 2; }
    edt(a, TW, TH); edt(z, TW, TH); let F = new Float32Array(TW * TH); for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const i = y * TW + x; F[(TH - 1 - y) * TW + x] = (Math.sqrt(a[i]) - Math.sqrt(z[i])) * PX; }
    for (let q = 0; q < 2; q++) { const s = F; F = s.slice(); for (let y = 1; y < TH - 1; y++) for (let x = 1; x < TW - 1; x++) { const i = y * TW + x; F[i] = s[i] * 0.25 + (s[i - 1] + s[i + 1] + s[i - TW] + s[i + TW]) * 0.125 + (s[i - TW - 1] + s[i - TW + 1] + s[i + TW - 1] + s[i + TW + 1]) * 0.0625; } }
    gl.bindTexture(gl.TEXTURE_2D, typeT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, k * TH, TW, TH, gl.RED, gl.FLOAT, F);
  };
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); ROWS.forEach((w, k) => { if (k !== ROW.count) row(k, w); }); let counted = null;
  // ---- the mark, the numbers of the ruler, the phone's interface
  const markI = await loadImg('assets/logo/mark.svg'); const logoI = await loadImg('assets/logo/logo-white.svg');
  const markT = (() => { const n = 384; const c = new OffscreenCanvas(n, n); const g = c.getContext('2d', { willReadFrequently: true }); const w = n * 0.80; const h = (w * 484.86) / 512; g.drawImage(markI, (n - w) / 2, (n - h) / 2, w, h); const d = g.getImageData(0, 0, n, n).data; const a = new Float64Array(n * n); const z = new Float64Array(n * n); for (let i = 0; i < n * n; i++) { const v = d[i * 4 + 3] / 255; a[i] = v >= 1 ? 0 : v <= 0 ? 1e10 : Math.max(0, 0.5 - v) ** 2; z[i] = v <= 0 ? 0 : v >= 1 ? 1e10 : Math.max(0, v - 0.5) ** 2; } edt(a, n, n); edt(z, n, n); const F = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) F[(n - 1 - y) * n + x] = ((Math.sqrt(a[y * n + x]) - Math.sqrt(z[y * n + x])) * 2.2) / n; return tex(n, n, gl.R32F, gl.RED, gl.FLOAT, F); })();
  const numT = (() => { const c = new OffscreenCanvas(380, 200 * 5); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 380, 1000); g.fillStyle = '#fff'; g.font = '700 190px Plex'; g.textBaseline = 'middle'; g.textAlign = 'left'; [0, 5, 10, 15, 20].forEach((n, i) => g.fillText(ar(n), 6, (4 - i) * 200 + 108)); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); params(gl.TEXTURE_2D, gl.LINEAR); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); return t; })();
  const UW = 488; const UH = 980; const uc = new OffscreenCanvas(UW, UH); const ug = uc.getContext('2d'); const uiT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, uiT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, UW, UH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); params(gl.TEXTURE_2D, gl.LINEAR);
  const drawUI = (s) => { // 200 px a unit; the face is 2.44 x 4.9
    const g = ug; const u = s.ui; g.clearRect(0, 0, UW, UH); const cx = UW / 2; g.globalAlpha = 1;
    if (u.cam > 0.01) {
      g.globalAlpha = u.cam; g.fillStyle = '#f0f1f2'; g.font = '600 74px PlexS'; g.textBaseline = 'middle'; const sec = Math.min(99, Math.floor(u.time + 1e-6));
      // «الثانية ٣»: right for every number, where «٣ ثانية» is not. The word stands still, the number changes on its left
      const ww = g.measureText('الثانية').width; const right = cx + (ww + 20 + g.measureText('٢٢').width * 0.85) / 2; g.textAlign = 'right'; g.direction = 'rtl'; g.fillText('الثانية', right, 104); g.direction = 'ltr'; g.fillText(ar(sec), right - ww - 20, 104);
      g.strokeStyle = '#f0f1f2'; g.lineWidth = 9; g.beginPath(); g.arc(cx, 872, 58, 0, 7); g.stroke(); g.fillStyle = '#f0f1f2'; g.beginPath(); g.arc(cx, 872, 45 * (1 - 0.22 * u.press), 0, 7); g.fill();
    }
    if (u.word > 0.005) { const w = 380; const k = w / 390; const h = 103.9 * k; g.globalAlpha = 1; g.save(); g.beginPath(); g.rect(0, 822, UW, h + 6); g.clip(); g.beginPath(); g.rect(cx - w / 2 - 2, 0, w + 4, UH); g.clip(); g.drawImage(logoI, cx - w / 2 - 122 * k, 824 + (1 - u.word) * (h + 10), 512 * k, h); g.restore(); }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.bindTexture(gl.TEXTURE_2D, uiT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, uc); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  };
  const bindT = (u, unit, t, T = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(T, t); gl.uniform1i(u, unit); };
  const setup = (t) => {
    const s = state(t); const cw = s.words.find((w) => w.row === ROW.count); gl.activeTexture(gl.TEXTURE7); if (cw && cw.text !== counted) { row(ROW.count, cw.text); counted = cw.text; } drawUI(s);
    const u = pTrace.u; gl.useProgram(pTrace.p); gl.uniform1f(u.uPhase, ((s.phase % PERIOD) + PERIOD) % PERIOD); gl.uniform2fv(u.uB, s.body); gl.uniform1i(u.uNC, s.cards.length); gl.uniform1fv(u.uCz, new Float32Array([...s.cards, 0, 0, 0, 0].slice(0, 4)));
    gl.uniform3f(u.uLat, s.lattice ? s.lattice.z : 0, s.lattice ? s.lattice.g : 0, 0); const st = s.stack || [0, 0]; gl.uniform4f(u.uSt, st[0], st[1], s.unplayed, s.squash); gl.uniform1f(u.uFrontPh, s.frontPhase);
    gl.uniform4f(u.uPh, s.phone.y, 0, 0, 0); gl.uniform4f(u.uScr, s.fig, s.mark, 0, s.phone.blink); gl.uniform3f(u.uRul, s.ruler.o, s.ruler.k, s.ruler.n); gl.uniform2f(u.uDay, s.day.r, s.day.k); gl.uniform1f(u.uFog, s.fog);
    const c = s.cam; gl.uniform3fv(u.uCP, c.pos); gl.uniform3fv(u.uCR, c.right); gl.uniform3fv(u.uCU, c.up); gl.uniform3fv(u.uCF, c.fwd); gl.uniform2f(u.uSh, c.sx, c.sy); gl.uniform1f(u.uFoc, c.foc); gl.uniform1f(u.uFocus, c.focus); gl.uniform1f(u.uLens, c.lens);
    const f4 = (fn) => { const a = new Float32Array(12); s.words.slice(0, 3).forEach((w, i) => a.set(fn(w), i * 4)); return a; }; gl.uniform1i(u.uNW, Math.min(3, s.words.length)); gl.uniform4fv(u.uW, f4((w) => [w.x, w.y, w.z, w.row])); gl.uniform4fv(u.uWP, f4((w) => [Math.cos(w.yaw), Math.sin(w.yaw), w.s, w.ink])); gl.uniform4fv(u.uWK, f4((w) => w.clip));
    gl.uniform3f(u.uMin, -1.32, 0.02, Math.max(-110, Math.min(-0.25, s.body[0], st[0], s.lattice ? -110 : 0) - 0.02)); gl.uniform3f(u.uMax, 1.32, Math.max(YC + CARD[1] + 0.05, s.phone.y + PHONE[1] + 0.02), Math.max(0.02, st[1] + 0.02, ...s.cards.map((z) => z + 0.02)));
    bindT(u.uBody, 0, bodyT, gl.TEXTURE_3D); bindT(u.uType, 1, typeT); bindT(u.uUI, 2, uiT); bindT(u.uMark, 3, markT); bindT(u.uNum, 4, numT); return s;
  };
  let u8 = null; const e0 = gl.getError(); if (e0) throw new Error(`gl error ${e0}`);
  const render = async (f, { spp = 64, slices = 8, shutter = 0.5 } = {}) => {
    slices = Math.min(slices, spp); const per = Math.ceil(spp / slices); const total = per * slices; gl.bindFramebuffer(gl.FRAMEBUFFER, accF); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const u = pTrace.u;
    for (let j = 0; j < slices; j++) { setup((f + ((j + 0.5) / slices) * shutter) / FPS); gl.bindFramebuffer(gl.FRAMEBUFFER, accF); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uFrame, f); gl.uniform1i(u.uSpp, total); for (let k = 0; k < per; k++) { gl.uniform1i(u.uS, k * slices + j); draw(); gl.flush(); } }
    gl.disable(gl.BLEND); gl.useProgram(pPost.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); bindT(pPost.u.uT, 0, accT); gl.uniform1f(pPost.u.uN, 1 / total); draw(); const e = gl.getError(); if (e) throw new Error(`gl error ${e} at ${f}`);
  };
  return { W, H, gl, render, pixels() { u8 ||= new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, u8); return u8; } };
}
function edt(g, w, h) { // Felzenszwalb
  const n = Math.max(w, h); const f = new Float64Array(n); const v = new Int32Array(n); const z = new Float64Array(n + 1);
  const run = (off, st, len) => { for (let q = 0; q < len; q++) f[q] = g[off + q * st]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < len; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k]; g[off + q * st] = f[r] + (q - r) ** 2; } };
  for (let x = 0; x < w; x++) run(x, w, h); for (let y = 0; y < h; y++) run(y * w, 1, w);
}
