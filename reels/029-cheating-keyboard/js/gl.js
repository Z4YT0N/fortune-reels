// The rubber keyboard, ray-marched in WebGL2. Pass 1 draws the whole soft world as a height map (cushions, words, message, thumb print,
// film). Pass 2 follows light through it. Every sample has its own moment, its own point on the lens and on the lamps, so motion
// blur, depth of field and soft shadows come out of one sum.
import { state, under, project, KEYS, NK, PY, TOUCH, MAXW, TYPED, cl } from './film.mjs';
import { LINES } from './copy.mjs';
import { W as WIDTH, H as HEIGHT, FPS, DURATION } from './timeline.mjs';

const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const LW = 1280; const LH = 480; const FW = 4096; const FX = 5.9; const FY = 2.36; const FH = Math.round((FW * FY) / FX);

const THUMB = `
uniform vec4 uTh; // x, y, height of the pad, turn
const float TP = .60; // how steep the thumb stands
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2){ vec3 ba = b - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1. / l2; vec3 pa = p - a; float y = dot(pa, ba), z = y - l2; vec3 q = pa * l2 - ba * y; float x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2; float k = sign(rr) * rr * rr * x2; if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2; if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1; return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; }
vec3 thLocal(vec3 p){ vec3 q = p - uTh.xyz; float c = cos(uTh.w), s = sin(uTh.w); q.xy = vec2(c * q.x + s * q.y, -s * q.x + c * q.y); return q; } // the base points to -y
float smn(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float thumbD(vec3 p){
  vec3 q = thLocal(p); q.x /= 1.12; vec3 ax = vec3(0., -cos(TP), sin(TP));
  vec3 c0 = vec3(0., .10, .80), c1 = c0 + ax * 1.75, c2 = c1 + ax * 5.5;
  float d = cone(q, c0, c1, .80, .97); d = smn(d, cone(q, c1 + ax * .9, c2, .90, 1.12), .5); return d;
}`;

// in the picture every pixel of every pass sees the thumb at its own moment, so a fast thumb is a smooth blur and not a row of ghosts
const THUMB_T = THUMB.replace('uniform vec4 uTh;', 'uniform vec4 uThA, uThB; vec4 uTh;');

const MAP = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
uniform vec4 uDom; uniform vec2 uSize; uniform vec4 uKey[${NK}]; uniform vec2 uPos[${NK}]; uniform float uAmp;
uniform sampler2DArray uWords, uType; uniform int uNW; uniform vec4 uWA[${MAXW}], uWB[${MAXW}], uWC[${MAXW}];
uniform vec4 uMA, uMB, uMC, uMD; uniform vec4 uEA, uEB, uEC; uniform float uFilm;
layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
${THUMB}
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float dome(float x){ x = clamp(x, 0., 1.); return sqrt(max(0., 1. - (1. - x) * (1. - x))); }
float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float spr(float t, float w, float z){ if (t <= 0.) return 0.; float d = w * sqrt(1. - z * z); return 1. - exp(-z * w * t) * (cos(d * t) + z * w / d * sin(d * t)); }
const vec3 GREEN = vec3(0., .708, .033);
void main(){
  vec2 p = uDom.xy + gl_FragCoord.xy / uSize * uDom.zw;
  vec3 alb = vec3(.0135, .0152, .0168); float gl = .40; float h = 0.; float gr = 0.;
  // cushions: every point belongs to the key that reaches it first; the seam is where two reaches meet
  float kb = -rbox(p, vec2(5.52, 2.05), .42);
  if (kb > 0. && uAmp > .001) {
    float d0 = 1e9; int b0 = 0; float D[${NK}];
    for (int i = 0; i < ${NK}; i++) { vec2 v = p - uPos[i]; v.y /= ${PY}; float d = length(v) - uKey[i].x; D[i] = d; if (d < d0) { d0 = d; b0 = i; } }
    float s = 0.; float m = 1e9; for (int i = 0; i < ${NK}; i++) if (i != b0) m = min(m, (D[i] - d0) * .5); for (int i = 0; i < ${NK}; i++) if (i != b0) s += exp(-((D[i] - d0) * .5 - m) / .045);
    float e = max(0., m - .045 * log(max(s, 1.))); float x = smin(e, kb, .10);
    float hk = uKey[b0].y * dome((x - .012) / mix(.40, 1.5, smoothstep(.56, .8, uKey[b0].y))) * uAmp; float g = uKey[b0].z;
    alb = mix(alb, mix(vec3(.030, .034, .038), GREEN * .86, g), smoothstep(0., .03, x)); gr = g * smoothstep(0., .05, x); gl = mix(.40, mix(.335, .15, smoothstep(.1, .5, g)), smoothstep(0., .03, x)); // a sharp light on the dark keys read as a vowel mark over the letters
    h = hk;
  }
  // at the end the last cushion is a drop that runs into the mark
  if (uEA.x > .001) {
    // it pulls together into a drop, then the drop drains into the line of the mark
    float q1 = smoothstep(0., .52, uEA.y), q2 = smoothstep(.42, 1., uEA.y); vec2 c = mix(vec2(0.), uEB.xy, smoothstep(0., .6, uEA.y)); vec2 q = p - c;
    vec2 uv = q / (uEB.zw * vec2(${LW}., ${LH}.)) + .5; vec2 t = textureLod(uWords, vec3(clamp(uv, .002, .998), uEA.w), 0.).rg; vec2 ex = (abs(uv - .5) - .498) * vec2(${LW}., ${LH}.); float mk = (t.y + max(0., max(ex.x, ex.y))) * uEB.w;
    float wob = .06 * q1 * (1. - q2) * sin(3. * atan(q.y, q.x) + uEA.y * 9.); float R0 = 1.75; float a = rbox(q, mix(vec2(5.52, 2.05), vec2(R0), q1), mix(.42, R0, q1)) + wob + q2 * (R0 + .35);
    float run = length(q) - 270. * uEB.w * smoothstep(.40, .94, uEA.y); float sd = smin(a, max(mk, run), .02 + .30 * (1. - q2) * q1); float rr = mix(1.5, .20, q2); float hh = mix(uEC.x * (1. + .35 * q1 * (1. - q2)), uEC.y, q2) * mix(dome(-sd / rr), t.x, smoothstep(.8, 1., q2)); float k = smoothstep(0., .02, -sd); alb = mix(alb, GREEN * .86, k); gr = max(gr, k); gl = mix(gl, .15, k); h = max(h, hh * k * smoothstep(0., .05, -sd));
  }
  // the message
  {
    vec2 v = p - uMA.xy; vec2 px = vec2(uMC.x * v.x + uMC.y * v.y, uMC.z * v.x + uMC.w * v.y) / uMA.w; // sheet to design pixels
    float sd = rbox(px, vec2(uMB.x, uMB.y), uMB.y); float hx = 1. - clamp(-sd / (uMB.y * .80), 0., 1.); float hh = uMA.z * (1. - pow(hx, 2.4));
    if (uMA.z > .002 && sd < 0.) {
      float k = smoothstep(0., 3., -sd); vec3 a = vec3(.80, .805, .81); vec2 uv = (px - vec2(0., uMB.w)) / vec2(${LW}., ${LH}.) + .5; vec4 t = textureLod(uType, vec3(uv, uMB.z), 0.); float rv = smoothstep(uMD.x - 6., uMD.x + 6., px.x);
      float both = min(t.r + t.g, 1.); a = mix(a, mix(vec3(.010, .012, .014), mix(vec3(0., .16, .045), vec3(.010, .012, .014), uMD.y), t.g / max(t.r + t.g, 1e-4)), both * rv); a = mix(a, vec3(0., .42, .02), uMD.z * smoothstep(3.5, 2., abs(px.x - uMD.w)) * step(abs(px.y - uMB.w), uMB.y * .5));
      alb = mix(alb, a, k); gl = mix(gl, .372, k); gr *= 1. - k; h = max(h, hh);
    }
  }
  // words come up through the sheet from right to left
  for (int i = 0; i < uNW; i++) {
    vec2 v = p - uWA[i].xy; vec2 px = vec2(uWB[i].x * v.x + uWB[i].y * v.y, uWB[i].z * v.x + uWB[i].w * v.y); vec2 uv = px / vec2(${LW}., ${LH}.) + .5; if (abs(uv.x - .5) > .499 || abs(uv.y - .5) > .499) continue;
    float dl = clamp(.5 - px.x / uWC[i].x, 0., 1.); if (fract(uWC[i].w) > .5) dl = 1. - dl; // Latin runs the other way
    float rise = spr(uWC[i].y - dl * .30, 15., .5) - smoothstep(0., .24, uWC[i].z - dl * .16); if (rise < .01) continue;
    vec2 t = textureLod(uWords, vec3(uv, uWA[i].z), 0.).rg; float hw = uWA[i].w * (mix(t.x, dome(-t.y / 15.), .62) * smoothstep(0., uWC[i].w > 2. ? 1.6 : 4.5, -t.y) - (1. - rise) * 1.12); float up = hw - h; float w = 1. - step(0., t.y); float k = smoothstep(.004, .02, up) * w;
    float fk = floor(uWC[i].w); vec3 c = fk > 1.5 ? vec3(.50, .51, .52) : vec3(.90, .905, .91); if (fk > .5 && fk < 1.5) c = mix(c, GREEN * .95, 1.); alb = mix(alb, c, k); gl = mix(gl, .24, k); gr = mix(gr, fk > .5 && fk < 1.5 ? .7 : .62, k); h = max(h, hw * w);
  }
  // the thumb pushes the film down, the film pushes the rubber
  float tb = 9.; if (distance(p, uTh.xy) < 3.2 && uTh.z < 1.) { float z = min(-.45, uTh.z - .1); for (int i = 0; i < 18; i++) { float d = thumbD(vec3(p, z)); if (d < .002) { tb = z; break; } z += d; if (z > 1.6) break; } }
  float film = smin(uFilm, max(tb, .03) + .02, .42); // never under the ground: the drawn letter stays on it, also under a deep press
  if (uFilm > .3) h = smin(h, max(film - .02, .015), .05);
  o0 = vec4(h, film, gr, uFilm - film); o1 = vec4(alb, gl);
}`;

const TRACE = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uRes; uniform int uS, uSpp; uniform float uFrame; uniform vec4 uDom; uniform sampler2D uM0, uM1, uPrint;
uniform vec3 uCP, uCR, uCU, uCF, uT; uniform float uFoc, uFocus, uLens, uFP, uFilmOn, uGhost, uKeyL; uniform vec2 uHot, uVeil;
out vec4 o;
${THUMB_T}
const float PI = 3.14159265; const float ZM = 1.05;
const vec3 GREEN = vec3(0., .708, .033);
uvec4 pcg(uvec4 v){ v = v * 1664525u + 1013904223u; v.x += v.y*v.w; v.y += v.z*v.x; v.z += v.x*v.y; v.w += v.y*v.z; v ^= v >> 16u; v.x += v.y*v.w; v.y += v.z*v.x; v.z += v.x*v.y; v.w += v.y*v.z; return v; }
int gDim = 0;
vec2 rnd2(){ uvec4 h = pcg(uvec4(uvec2(gl_FragCoord.xy), uint(uFrame), uint(gDim))); gDim++; float i = float((uint(uS) * (2u * (h.z % 64u) + 1u) + h.w) % uint(uSpp)); return fract(vec2(h.xy) / 4294967296. + i * vec2(0.75487766625, 0.56984029100)); }
vec2 uvOf(vec2 p){ return (p - uDom.xy) / uDom.zw; }
float hAt(vec2 p){ return textureLod(uM0, uvOf(p), 0.).r; }
vec3 nAt(vec2 p){ vec2 e = uDom.zw / vec2(textureSize(uM0, 0)) * 1.4; float a = hAt(p + vec2(e.x, 0.)) - hAt(p - vec2(e.x, 0.)); float b = hAt(p + vec2(0., e.y)) - hAt(p - vec2(0., e.y)); return normalize(vec3(-a / (2. * e.x), -b / (2. * e.y), 1.)); }
// a ray against the height map
float hit(vec3 ro, vec3 rd, float t0, float t1, int n, float j){
  float dt = (t1 - t0) / float(n); float a = t0; float t = t0 + dt * j;
  for (int i = 0; i < 72; i++) { if (i >= n) break; vec3 p = ro + rd * t; if (p.z < hAt(p.xy)) { float z = t; for (int k = 0; k < 6; k++) { float m = (a + z) * .5; vec3 q = ro + rd * m; if (q.z < hAt(q.xy)) z = m; else a = m; } return z; } a = t; t += dt; }
  return -1.;
}
float thumbHit(vec3 ro, vec3 rd, float t1, int n){
  vec3 oc = ro - (uTh.xyz + vec3(sin(uTh.w) * 2., -cos(uTh.w) * 2., 1.8)); float bb = dot(oc, rd), cc = dot(oc, oc) - 30.; float dd = bb * bb - cc; if (dd < 0. || uTh.y < -5.) return -1.; float t = max(0.002, -bb - sqrt(dd));
  for (int i = 0; i < 48; i++) { if (i >= n || t > t1) break; float d = thumbD(ro + rd * t); if (d < .002) return t; t += d; } return -1.;
}
struct Box { vec3 c, u, v, n; vec3 e; };
Box lamp(int i){
  Box b; vec3 c, up = vec3(0., 0., 1.); float a, d; vec3 e; vec3 T = vec3(uT.xy, 0.);
  if (i == 0) { c = vec3(-2.6, 9.6, 8.2); a = 3.6; d = 1.5; e = vec3(1., .99, .97) * 15.; }
  else if (i == 1) { c = vec3(9.4, 2.0, 4.2); a = 3.4; d = .5; e = vec3(.93, .97, 1.) * 22.; }
  else { c = vec3(-9.2, 0.6, 3.6); a = 3.6; d = .45; e = vec3(.93, 1., .97) * 15.; }
  b.c = T + c; b.n = normalize(-c); b.u = normalize(cross(up, b.n)) * a; b.v = normalize(cross(b.n, b.u)) * d; b.e = e * uKeyL; return b;
}
vec3 env(vec3 d){ return mix(vec3(.012, .0135, .015), vec3(.075, .078, .082), smoothstep(-.1, 1., d.z)); }
void basis(vec3 n, out vec3 a, out vec3 b){ float s = n.z >= 0. ? 1. : -1.; float k = -1. / (s + n.z); float m = n.x * n.y * k; a = vec3(1. + s * n.x * n.x * k, s * m, -s * n.x); b = vec3(m, s + n.y * n.y * k, -n.y); }
vec3 cosDir(vec3 n, vec2 u){ vec3 a, b; basis(n, a, b); float r = sqrt(u.x), f = 2. * PI * u.y; return normalize(a * r * cos(f) + b * r * sin(f) + n * sqrt(max(0., 1. - u.x))); }
vec3 gloss(vec3 rd, vec3 n, float rough){ vec2 v = rnd2(); vec3 r = reflect(rd, n); float a = rough * rough; vec3 ax, bx; basis(r, ax, bx); float c = pow(1. - v.x * .98, 1. / (.5 / (a * a + 1e-5) + 1.)); float s = sqrt(max(0., 1. - c * c)); vec3 q = normalize(ax * s * cos(2. * PI * v.y) + bx * s * sin(2. * PI * v.y) + r * c); return dot(q, n) < 0. ? r : q; }
vec3 lampSeen(vec3 ro, vec3 rd){ for (int i = 0; i < 3; i++) { Box b = lamp(i); float dn = dot(rd, b.n); if (dn < 0.) { float s = dot(b.c - ro, b.n) / dn; if (s > 0.) { vec3 q = ro + rd * s - b.c; float x = abs(dot(q, b.u) / dot(b.u, b.u)), y = abs(dot(q, b.v) / dot(b.v, b.v)); if (x < 1. && y < 1.) return b.e * smoothstep(1., .75, x) * smoothstep(1., .7, y); } } } return env(rd); }
vec3 printAt(vec2 p){ vec2 q = p / vec2(${FX}, ${FY}) * .5 + .5; if (uFilmOn < .5 || q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return vec3(0.); return textureLod(uPrint, q, 0.).rgb; }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)), dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
float finger(vec2 p){ // the print the thumb leaves on the film
  if (uFP < .01) return 0.; vec2 q = p - vec2(${TOUCH[0]}, ${TOUCH[1]}); float c = cos(.36), s = sin(.36); q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y) / vec2(.50, .66); float r = length(q); if (r > 1.) return 0.;
  vec2 w = q + .10 * vec2(n2(q * 3.1 + 4.), n2(q * 2.7 + 9.)); vec2 k = w - vec2(.02, .12); float d = length(k * vec2(1., k.y < 0. ? .62 : 1.05)); float l = sin(d * 46. + .8 * sin(atan(k.y, k.x) * 2.)); float br = smoothstep(.18, .42, n2(q * 11. + 2.)); return smoothstep(-.25, .45, l) * br * smoothstep(1., .82, r) * uFP;
}
vec3 light(vec3 p, vec3 n, vec3 alb, bool one){
  vec3 c = vec3(0.); vec2 w = rnd2(); int a = 0, z = 3; float pr = 1.; if (one) { a = w.x < .5 ? 0 : w.x < .77 ? 1 : 2; z = a + 1; pr = a == 0 ? .5 : a == 1 ? .27 : .23; }
  for (int i = a; i < z; i++) {
    Box b = lamp(i); vec2 u = rnd2(); vec3 q = b.c + b.u * (u.x * 2. - 1.) + b.v * (u.y * 2. - 1.); vec3 l = q - p; float d2 = dot(l, l); l /= sqrt(d2); float nl = dot(n, l), nb = dot(b.n, -l); if (nl <= 0. || nb <= 0.) continue;
    float far = (ZM - p.z) / max(l.z, .05); far = min(far, 4.); if (hit(p + n * .012, l, .004, far, 18, u.y * .8 + .1) > 0.) continue;
    float tr = 1.; if (uFilmOn > .5) { float tf = (.66 - p.z) / l.z; if (tf > 0.) tr *= 1. - .85 * max(printAt(p.xy + l.xy * tf).y, 0.); } if (thumbHit(p + n * .01, l, 6., 26) > 0.) tr *= 1. - .62 * uGhost;
    c += alb / PI * b.e * nl * nb * 4. * length(b.u) * length(b.v) / d2 * tr / pr;
  } return c;
}
vec3 gel(vec3 p, vec3 rd){
  vec4 m0 = textureLod(uM0, uvOf(p.xy), 0.); vec4 m = textureLod(uM1, uvOf(p.xy), 0.); vec3 n = nAt(p.xy); if (dot(n, rd) > -.02) n = normalize(n - rd * (dot(n, rd) + .02)); float nv = max(0., -dot(n, rd)); float F = .04 + .96 * pow(1. - nv, 5.);
  vec3 c = m.rgb * vec3(.35) * m0.b * (.25 + .75 * nv); // a little light inside the green rubber
  vec3 r = gloss(rd, n, m.a); vec3 q = p + n * .012; float far = r.z > .02 ? min((ZM - p.z) / r.z, 3.5) : 3.5; float t = hit(q, r, .004, far, 20, rnd2().x); vec3 k; if (t > 0.) { vec3 g = q + r * t; vec4 a = textureLod(uM1, uvOf(g.xy), 0.); vec3 gn = nAt(g.xy); k = light(g, gn, a.rgb, true) + a.rgb * env(gn) * 2.; } else k = mix(env(r) * .5, min(lampSeen(q, r), vec3(16.)), smoothstep(.38, .26, m.a));
  c += F * k * 1.25; c += (1. - F) * light(p, n, m.rgb, false);
  vec3 d = cosDir(n, rnd2()); float fd = d.z > .02 ? min((ZM - p.z) / d.z, 2.2) : 2.2; t = hit(q, d, .004, fd, 12, rnd2().x); if (t > 0.) { vec3 g = q + d * t; vec4 a = textureLod(uM1, uvOf(g.xy), 0.); float gg = textureLod(uM0, uvOf(g.xy), 0.).b; c += m.rgb * (light(g, nAt(g.xy), a.rgb, true) + a.rgb * (.08 + .35 * gg)); } else c += m.rgb * env(d) * 3.2;
  return c;
}
float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec3 trace(vec3 ro, vec3 rd){
  // the thumb is glass: the ray bends in it and goes on
  float th = uGhost > .01 ? thumbHit(ro, rd, 60., 56) : -1.; float ga = 0., gt = 1.; vec3 gc = vec3(0.), gs = vec3(0.);
  if (th > 0.) {
    vec3 q = ro + rd * th; vec2 e = vec2(1., -1.) * .01; vec3 n = normalize(e.xyy * thumbD(q + e.xyy) + e.yyx * thumbD(q + e.yyx) + e.yxy * thumbD(q + e.yxy) + e.xxx * thumbD(q + e.xxx)); float nv = max(0., -dot(n, rd));
    vec3 ax = vec3(0., -cos(TP), sin(TP)), un = vec3(0., sin(TP), cos(TP)); vec3 l = thLocal(q) - vec3(0., .1, .8); float along = dot(l, ax), upw = dot(l - ax * along, un);
    vec2 nq = vec2(l.x / .60, (along - .10) / .84); float nr = pow(pow(abs(nq.x), 3.2) + pow(abs(nq.y), 3.2), 1. / 3.2); float nail = smoothstep(1., .96, nr) * smoothstep(.1, .25, upw); float ed = smoothstep(.90, .97, nr) * nail; float lun = nail * smoothstep(1.02, .96, length(vec2(nq.x * 1.05, (nq.y - 1.12) * 1.5)));
    float cr = 0.; for (int i = 0; i < 3; i++) cr += smoothstep(.055, .0, abs(along - (2.05 + float(i) * .22) - .10 * l.x * l.x * (float(i) - 1.))) * (i == 1 ? 1. : .6); cr *= smoothstep(.80, .35, abs(l.x)) * smoothstep(0., .4, upw);
    float rim = pow(1. - nv, 3.2); vec3 r = reflect(rd, n); vec3 s = min(lampSeen(q, r), vec3(7.)); float F = .045 + .955 * pow(1. - nv, 5.);
    ga = clamp(.05 + .80 * rim + .13 * nail + .10 * lun + .50 * ed + .20 * cr, 0., .94); gc = vec3(.80, .83, .84) * (.62 + .38 * n.z); gs = s * F * (.7 + .5 * nail); gt = .90;
    ro = q; rd = refract(rd, n, 1. / 1.09);
  }
  float t0 = max(0., (ZM - ro.z) / rd.z), t1 = (-.03 - ro.z) / rd.z; float t = hit(ro, rd, t0, t1, 44, rnd2().x); if (t < 0.) t = t1; vec3 p = ro + rd * t;
  // the film with the drawn keys, a hair above the rubber
  vec3 ink = vec3(0.); float ia = 0.;
  if (uFilmOn > .5) {
    float ts = max(0., (.70 - ro.z) / rd.z), ta = ts, ds = max(0., t + .02 - ts) / 18., tf = 1e6;
    for (int i = 1; i <= 18; i++) { float x = ts + ds * float(i); vec3 q = ro + rd * x; if (q.z < textureLod(uM0, uvOf(q.xy), 0.).g) { for (int k = 0; k < 6; k++) { float m = (ta + x) * .5; q = ro + rd * m; if (q.z < textureLod(uM0, uvOf(q.xy), 0.).g) x = m; else ta = m; } tf = x; break; } ta = x; }
    vec3 q = ro + rd * tf; vec4 fm = textureLod(uM0, uvOf(q.xy), 0.); float fz = fm.g; float gb = textureLod(uM0, uvOf(p.xy), 0.).b;
    if (tf < t + .015 && fz > .0) { vec3 k = printAt(q.xy); vec2 fe = uDom.zw / vec2(textureSize(uM0, 0)) * 2.; float fs = length(vec2(textureLod(uM0, uvOf(q.xy + vec2(fe.x, 0.)), 0.).g - textureLod(uM0, uvOf(q.xy - vec2(fe.x, 0.)), 0.).g, textureLod(uM0, uvOf(q.xy + vec2(0., fe.y)), 0.).g - textureLod(uM0, uvOf(q.xy - vec2(0., fe.y)), 0.).g) / (2. * fe)); k *= smoothstep(3., 1.4, fs); // where the thumb folds the film the drawing thins out
      float fp = finger(q.xy) * (1. - k.z);
      vec2 hc = abs(q.xy - vec2(5., 0.)); float hot = hc.x < .5 && hc.y < .67 ? uHot.x : 0.; hc = abs(q.xy - vec2(4., 0.)); if (hc.x < .5 && hc.y < .67) hot = uHot.y;
      ia = max(k.x * (.40 + .60 * hot), k.y); ink = mix(vec3(.86), vec3(.003, .014, .006), smoothstep(.42, .56, gb) * k.y);
      // the veil: the plain keyboard you see. It is drawn over everything below, from right to left
      float ve = uVeil.x * 14. - (6.4 - q.x); ve = clamp(ve / 1.2, 0., 1.);
      if (ve > 0.) {
        float ry = clamp(floor(q.y / 1.35 + .5), -1., 1.), ox = ry < -.5 ? .5 : 0., n = ry < -.5 ? 4.5 : 5.; vec2 kc = vec2(clamp(floor(q.x - ox + .5) + ox, -n, n), ry * 1.35); float sd = rbox(q.xy - kc, vec2(.44, .61), .15); float cap = smoothstep(.012, -.012, sd);
        float bed = smoothstep(.02, -.02, rbox(q.xy, vec2(5.72, 2.2), .42)); vec3 v = mix(vec3(.017, .019, .021), vec3(.058, .064, .069) * (1. + .22 * (q.y - kc.y)), cap); v *= 1. - .55 * smoothstep(.02, .45, fm.a); v = mix(v, vec3(.86), k.y); v = mix(v, vec3(.80), k.x * hot); v += vec3(.0, .30, .02) * exp(-abs(ve - .5) * 9.) * step(.001, 1. - ve);
        ve *= bed; ink = mix(ink * ia, v, ve); ia = mix(ia, 1., ve); ink /= max(ia, 1e-3);
      } if (fp * .85 > ia) { ia = fp * .85; ink = mix(vec3(.90), vec3(1.), .5); } }
  }
  vec3 c = ink * ia; if (ia < .985) c += gel(p, rd) * (1. - ia);
  if (th > 0.) c = mix(c * gt, gc, ga * uGhost) + gs * uGhost;
  return c;
}
void main(){
  uTh = mix(uThA, uThB, rnd2().x);
  vec2 j = rnd2(); vec2 l = rnd2(); vec2 f = vec2(j.x < .5 ? sqrt(2. * j.x) - 1. : 1. - sqrt(2. - 2. * j.x), j.y < .5 ? sqrt(2. * j.y) - 1. : 1. - sqrt(2. - 2. * j.y));
  vec2 q = (gl_FragCoord.xy + f * .8 - uRes * .5) / (uRes.x * .5); vec3 d = normalize(uCF * uFoc + uCR * q.x + uCU * q.y); vec3 fp = uCP + d * (uFocus / dot(d, uCF)); float r = sqrt(l.x) * uLens; float a = 2. * PI * l.y; vec3 ro = uCP + uCR * r * cos(a) + uCU * r * sin(a);
  vec3 c = trace(ro, normalize(fp - ro)); if (!(c.x >= 0. && c.y >= 0. && c.z >= 0.)) c = vec3(0.); o = vec4(min(c, vec3(14.)), 1.);
}`;

const NORM = `#version 300 es
precision highp float; uniform sampler2D uT; uniform float uN; out vec4 o; void main(){ o = vec4(texelFetch(uT, ivec2(gl_FragCoord.xy), 0).rgb * uN, 1.); }`;
const DOWN = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; out vec4 o;
vec3 g(vec2 u){ vec3 c = textureLod(uT, u, 0.).rgb; if (uFirst > .5) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(.8, 2.4, m); c = min(c, vec3(8.)); } return c; }
void main(){ vec2 u = gl_FragCoord.xy * 2. * uPx; vec3 s = g(u) * .25; vec2 d = uPx * 1.6; for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) s += g(u + vec2(x, y) * d) * .1875; o = vec4(s, 1.); }`;
const UP = `#version 300 es
precision highp float; uniform sampler2D uT, uB; uniform vec2 uPx, uOut; uniform float uMix; out vec4 o;
void main(){ vec2 u = gl_FragCoord.xy * uOut; vec3 s = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += textureLod(uT, u + vec2(x, y) * uPx * 1.2, 0.).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.; o = vec4(textureLod(uB, u, 0.).rgb + s * uMix, 1.); }`;
const POST = `#version 300 es
precision highp float; uniform sampler2D uT, uBloom; uniform vec2 uRes; uniform float uExp, uFrame; out vec4 o;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// a shoulder that keeps the hue of the brand green instead of bleaching it
vec3 tone(vec3 x){ float m = max(x.r, max(x.g, x.b)); if (m < 1e-5) return x; float t = m < .55 ? m : .55 + .45 * (1. - exp(-(m - .55) / .45)); vec3 c = x * t / m; return mix(c, vec3(t), smoothstep(1.2, 6., m) * .75); }
void main(){ vec2 u = gl_FragCoord.xy / uRes; vec3 c = texelFetch(uT, ivec2(gl_FragCoord.xy), 0).rgb; c += textureLod(uBloom, u, 0.).rgb * .05; vec2 v = (u - .5) * vec2(.8, 1.); c *= 1. - dot(v, v) * .5; c = tone(c * uExp); c = pow(c, vec3(1. / 2.2)); c += (h(gl_FragCoord.xy + uFrame * 17.3) + h(gl_FragCoord.xy * 1.7 + uFrame * 5.1) - 1.) * .010; o = vec4(c, 1.); }`;

const FONT = 'Plex'; const LOGO = {};
export async function boot(canvas, scale = 1) {
  const W = Math.round(WIDTH * scale); const H = Math.round(HEIGHT * scale); canvas.width = W; canvas.height = H;
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('no WebGL2'); for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear']) if (!gl.getExtension(e)) throw new Error(`no ${e}`);
  const dbg = gl.getExtension('WEBGL_debug_renderer_info'); console.log('gpu', dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '?');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const par = (T, filt) => { for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(T, k, filt); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, k, gl.CLAMP_TO_EDGE); };
  const tex = (w, h, inf, fmt, type, data = null) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inf, w, h, 0, fmt, type, data); par(gl.TEXTURE_2D, gl.LINEAR); return t; };
  const target = (w, h, inf = gl.RGBA32F, type = gl.FLOAT, n = 1) => { const ts = Array.from({ length: n }, () => tex(w, h, inf, gl.RGBA, type)); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { t: ts[0], t2: ts[1], f, w, h }; };
  gl.bindVertexArray(gl.createVertexArray()); const pMap = prog(MAP); const pTrace = prog(TRACE); const pNorm = prog(NORM); const pDown = prog(DOWN); const pUp = prog(UP); const pPost = prog(POST);
  const MW = Math.round(1440 * Math.min(1, Math.max(0.5, scale * 1.15))); const MH = Math.round(MW * 1.62); const map = target(MW, MH, gl.RGBA32F, gl.FLOAT, 2); const acc = target(W, H); const norm = target(W, H, gl.RGBA16F, gl.HALF_FLOAT);
  const chain = []; { let w = W; let h = H; for (let i = 0; i < 7; i++) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); chain.push([target(w, h, gl.RGBA16F, gl.HALF_FLOAT), target(w, h, gl.RGBA16F, gl.HALF_FLOAT)]); } }

  // ---- type and logo: glyph shapes, inflated once like a balloon (a membrane under pressure: solve lap(u) = -1 inside the outline) --------
  await Promise.all(['700', '600'].map((k) => document.fonts.load(`${k} 160px ${FONT}`, 'كيبورد'))); await document.fonts.ready;
  const svg = async (f) => new DOMParser().parseFromString(await (await fetch(`assets/logo/${f}`)).text(), 'image/svg+xml'); const paths = (d, q = 'path') => [...d.querySelectorAll(q)].map((p) => new Path2D(p.getAttribute('d')));
  LOGO.mark = paths(await svg('mark.svg')); LOGO.word = paths(await svg('logo-white.svg'), 'path.cls-1');
  const ids = Object.keys(LINES); const layers = {}; const pen = () => { const c = new OffscreenCanvas(LW, LH); const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; return g; };
  const words = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, words); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RG32F, LW, LH, ids.length + 2); par(gl.TEXTURE_2D_ARRAY, gl.LINEAR);
  const EM = {}; for (let w = 0; w < DURATION; w += 0.15) for (const q of state(w).words) EM[q.id] = q.em;
  const shape = (id, k, draw) => {
    const g = pen(); draw(g); const d = g.getImageData(0, 0, LW, LH).data; const n = LW * LH; const a = new Float64Array(n); const z = new Float64Array(n); const near = (i) => { for (const o of [-LW - 1, -LW, -LW + 1, -1, 1, LW - 1, LW, LW + 1]) if ((d[(i + o) * 4 + 3] ?? 0) < 90) return true; return false; };
    const inside = []; let x0 = LW; let x1 = 0; let y0 = LH; let y1 = 0; const v0 = new Float32Array(n); for (let i = 0; i < n; i++) { let v = d[i * 4 + 3] / 255; if (v > 0.3 && v < 1 && !near(i)) v = 1; v0[i] = v; a[i] = v >= 1 ? 0 : v <= 0 ? 1e10 : Math.max(0, 0.5 - v) ** 2; z[i] = v <= 0 ? 0 : v >= 1 ? 1e10 : Math.max(0, v - 0.5) ** 2; if (v >= 0.5) { inside.push(i); x0 = Math.min(x0, i % LW); x1 = Math.max(x1, i % LW); y0 = Math.min(y0, (i / LW) | 0); y1 = Math.max(y1, (i / LW) | 0); } }
    edt(a, LW, LH); edt(z, LW, LH); const u = new Float32Array(n); for (let it = 0; it < 130; it++) for (let c = 0; c < 2; c++) for (const i of inside) if (((i % LW) + ((i / LW) | 0)) % 2 === c) u[i] += 1.9 * ((u[i - 1] + u[i + 1] + u[i - LW] + u[i + LW] + 1) * 0.25 - u[i]);
    let top = 0; for (const i of inside) top = Math.max(top, u[i]); const o = new Float32Array(n * 2); const q = u.map((x) => Math.sqrt(Math.max(0, x) / top)); for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const i = y * LW + x; const j = ((LH - 1 - y) * LW + x) * 2; o[j] = q[i]; o[j + 1] = Math.sqrt(a[i]) - Math.sqrt(z[i]); }
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, words); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, LW, LH, 1, gl.RG, gl.FLOAT, o); layers[id] = { k, w: x1 - x0, x0, x1, y0, y1 };
  };
  ids.forEach((id, k) => shape(id, k, (g) => { let em = EM[id] || 140; g.font = `700 ${em}px ${FONT}`; const w = g.measureText(LINES[id]).width; if (w > 850) { em *= 850 / w; g.font = `700 ${em}px ${FONT}`; } const y = LH / 2 + em * 0.3; if (id !== 'read') { g.fillText(LINES[id], LW / 2, y); return; } const tw = g.measureText(LINES[id]).width; g.fillText(LINES[id], LW / 2 + 52, y); g.strokeStyle = '#fff'; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; for (const dx of [0, 30]) { const x = LW / 2 + 52 - tw / 2 - 92 + dx; g.beginPath(); if (!dx) { g.moveTo(x - 20, y - 20); g.lineTo(x, y); } else g.moveTo(x, y); g.lineTo(x + 40, y - 46); g.stroke(); } }));
  shape('mark', ids.length, (g) => { const s = 440 / 512; g.translate(LW / 2 - 256 * s, LH / 2 - 242.4 * s); g.scale(s, s); for (const p of LOGO.mark) g.fill(p); });
  shape('word', ids.length + 1, (g) => { const s = 620 / 390; g.translate(LW / 2 - (124.5 + 194) * s, LH / 2 - 52 * s); g.scale(s, s); for (const p of LOGO.word) g.fill(p); });
  // the message, one layer a state: ink, and the last letter on its own
  const TEM = 124; const type = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, type); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, LW, LH, TYPED.length); par(gl.TEXTURE_2D_ARRAY, gl.LINEAR); const TW = []; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  TYPED.forEach((s, k) => {
    const g = pen(); g.font = `700 ${TEM}px ${FONT}`; g.textAlign = 'right'; const w = g.measureText(s).width; const last = s.length > 3 ? w - g.measureText(`${s.slice(0, -1)}\u200d`).width : 0; TW.push([w, last]); const x = LW / 2 + w / 2; const y = LH / 2 + TEM * 0.2; const o = new Uint8Array(LW * LH * 4);
    const put = (ch, a, z) => { g.clearRect(0, 0, LW, LH); g.save(); g.beginPath(); g.rect(a, 0, z - a, LH); g.clip(); g.fillText(s, x, y); g.restore(); const d = g.getImageData(0, 0, LW, LH).data; for (let r = 0; r < LH; r++) for (let c = 0; c < LW; c++) o[((LH - 1 - r) * LW + c) * 4 + ch] = d[(r * LW + c) * 4 + 3]; };
    if (s) { const m = Math.round(x - w + last); put(0, last ? m : 0, LW); if (last) put(1, 0, m); } gl.bindTexture(gl.TEXTURE_2D_ARRAY, type); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, LW, LH, 1, gl.RGBA, gl.UNSIGNED_BYTE, o);
  });
  // the drawn keys on the film
  const print = gl.createTexture(); { const c = new OffscreenCanvas(FW, FH); const g = c.getContext('2d'); const s = FW / (2 * FX); g.fillStyle = '#000'; g.fillRect(0, 0, FW, FH); g.globalCompositeOperation = 'lighter'; for (const k of KEYS) { const x = (k.x + FX) * s; const y = (FY - k.y) * s; g.strokeStyle = '#f00'; g.lineWidth = 0.034 * s; g.beginPath(); g.roundRect(x - 0.44 * s, y - 0.61 * s, 0.88 * s, 1.22 * s, 0.15 * s); g.stroke(); g.fillStyle = '#0f0'; g.font = `600 ${0.66 * s}px ${FONT}`; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const m = g.measureText(k.ch); const ty = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; g.fillText(k.ch, x, ty); g.strokeStyle = '#00f'; g.lineJoin = 'round'; g.lineWidth = 0.10 * s; g.strokeText(k.ch, x, ty); g.fillStyle = '#00f'; g.fillText(k.ch, x, ty); }
    gl.bindTexture(gl.TEXTURE_2D, print); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); par(gl.TEXTURE_2D, gl.LINEAR); }

  const bindT = (u, unit, t, T = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(T, t); gl.uniform1i(u, unit); }; const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3); const pos = new Float32Array(KEYS.flatMap((k) => [k.x, k.y])); let u8 = null;
  // sheet <-> design pixels, so a word stays level and undistorted on screen while it lies on the rubber
  const lay = (c, sx, sy) => { const o = under(c, sx, sy); const a = under(c, sx + 40, sy); const z = under(c, sx, sy - 40); const m = [(a.x - o.x) / 40, (z.x - o.x) / 40, (a.y - o.y) / 40, (z.y - o.y) / 40]; const d = m[0] * m[3] - m[1] * m[2]; return { ...o, inv: [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d] }; };
  const place = (s) => { // where the message sits, and the word under it
    const big = s.msg.big; const g = s.msg.gone; const sc = (1 + 0.55 * big) * Math.max(0.004, 1 - g * g * (3 - 2 * g)); const sy = 640 - 90 * big + 70 * g; return { sx: 510, sy, sc }; };
  const setup = (t, half = 0) => {
    const s = state(t); const c = s.cam; const q = [[-60, -60], [W0 + 60, -60], [-60, H0 + 60], [W0 + 60, H0 + 60]].map(([x, y]) => under(c, x, y)); const x0 = Math.min(...q.map((k) => k.x)) - 0.4; const x1 = Math.max(...q.map((k) => k.x)) + 0.4; const y0 = Math.min(...q.map((k) => k.y)) - 1.0; const y1 = Math.max(...q.map((k) => k.y)) + 0.6; const dom = [x0, y0, x1 - x0, y1 - y0];
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, map.f); gl.viewport(0, 0, MW, MH); const u = pMap.u; gl.useProgram(pMap.p); gl.uniform4fv(u.uDom, dom); gl.uniform2f(u.uSize, MW, MH); gl.uniform4fv(u.uKey, s.keys); gl.uniform2fv(u.uPos, pos); gl.uniform1f(u.uAmp, s.end.on ? 0 : 1); gl.uniform1f(u.uFilm, s.film.z); gl.uniform4f(u.uTh, s.thumb.x, s.thumb.y, s.thumb.z, s.thumb.turn); bindT(u.uWords, 5, words, gl.TEXTURE_2D_ARRAY); bindT(u.uType, 6, type, gl.TEXTURE_2D_ARRAY);
    const A = []; const B = []; const C = []; const P = place(s); const put = (id, w) => { const L = layers[id]; const l = lay(c, w.sx, w.sy); A.push(l.x, l.y, L.k, (w.h ?? 0.125) * (w.hs ?? 1)); B.push(...l.inv); C.push(L.w + 20, w.in, w.out, (w.green ? 1.2 : w.dim ? 2.2 : 0.2) + (w.ltr ? 0.5 : 0)); };
    for (const w of s.words) put(w.id, w.id === 'read' ? { ...w, sy: P.sy + 82 * P.sc + 62, h: 0.08 } : w); if (s.end.word > 0) put('word', { sx: 540, sy: 1034, in: s.end.word, out: -9, h: 0.1, ltr: 1 }); const n = Math.min(MAXW, A.length / 4); const fill = (v) => { while (v.length < MAXW * 4) v.push(0); return v.slice(0, MAXW * 4); }; gl.uniform1i(u.uNW, n); gl.uniform4fv(u.uWA, fill(A)); gl.uniform4fv(u.uWB, fill(B)); gl.uniform4fv(u.uWC, fill(C));
    { // the message grows with its text
      const m = s.msg; const k = sprOf(m.since); const wOf = (i) => Math.max(92, TW[i][0] / 2 + 62); const hw = wOf(m.prev) + (wOf(m.i) - wOf(m.prev)) * k; const kick = m.since < 1 ? Math.exp(-m.since * 9) * Math.sin(m.since * 40) * 7 : 0; const l = lay(c, P.sx, P.sy); const left = -TW[m.i][0] / 2; const grow = TW[m.i][0] > TW[m.prev][0] ? left - 20 + (1 - cl(m.since / 0.12)) * Math.max(40, TW[m.i][1] || 60) : -9999; const mh = (0.34 - 0.13 * m.bad) * (1 - m.gone); const lift = -(P.sy - project(c, [l.x, l.y, mh * 0.62])[1]) / P.sc; const beat = cl(((t * 100) / 60) % 1 < 0.5 ? 1 : 0);
      gl.uniform4f(u.uMA, l.x, l.y, (0.34 - 0.13 * m.bad) * (m.gone < 0.98 ? 1 : 0), P.sc); gl.uniform4f(u.uMB, hw + kick, 86 - kick * 0.6 - 6 * m.bad, m.i, lift); gl.uniform4f(u.uMC, ...l.inv); gl.uniform4f(u.uMD, grow, m.i === 5 ? 1 : 0, m.i < 4 ? beat : 0, left - 16);
    }
    { const l = lay(c, 540, 700); gl.uniform4f(u.uEA, s.end.on, s.end.m, 0, layers.mark.k); const uu = under(c, 540, 700).u; gl.uniform4f(u.uEB, l.x, l.y, uu, uu / Math.cos(0.3)); gl.uniform4f(u.uEC, 0.42, 0.42 * (0.4 + 0.6 * s.end.pop), 0, 0); }
    draw();
    const v = pTrace.u; gl.useProgram(pTrace.p); gl.uniform4fv(v.uDom, dom); [[v.uThA, state(t - half).thumb], [v.uThB, state(t + half).thumb]].forEach(([w, q]) => gl.uniform4f(w, q.x, q.y, q.z, q.turn)); gl.uniform3fv(v.uCP, c.pos); gl.uniform3fv(v.uCR, c.r); gl.uniform3fv(v.uCU, c.up); gl.uniform3fv(v.uCF, c.fwd); gl.uniform3fv(v.uT, c.T); gl.uniform1f(v.uFoc, c.foc); gl.uniform1f(v.uFocus, c.D); gl.uniform1f(v.uLens, 0.055 * (c.D / 9)); gl.uniform1f(v.uFP, s.film.mark); gl.uniform1f(v.uFilmOn, s.film.z > 0 ? 1 : 0); gl.uniform1f(v.uGhost, 1); gl.uniform2f(v.uHot, s.hot[0], s.hot[1]); gl.uniform2f(v.uVeil, s.veil, s.veilOut); gl.uniform1f(v.uKeyL, 1);
    bindT(v.uM0, 0, map.t); bindT(v.uM1, 1, map.t2); bindT(v.uPrint, 2, print);
  };
  const W0 = WIDTH; const H0 = HEIGHT; const sprOf = (x) => { const w = 20; const z = 0.5; if (x <= 0) return 0; const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * x) * (Math.cos(d * x) + (z * w / d) * Math.sin(d * x)); };
  const frame = (f, { spp = 32, slices = 8, shutter = 0.5 } = {}) => {
    slices = Math.min(slices, spp); const per = Math.ceil(spp / slices); const total = per * slices; gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (let j = 0; j < slices; j++) { setup((f + ((j + 0.5) / slices) * shutter) / FPS, shutter / slices / FPS / 2); const u = pTrace.u; gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uFrame, f); gl.uniform1i(u.uSpp, total); for (let k = 0; k < per; k++) { gl.uniform1i(u.uS, k * slices + j); draw(); gl.flush(); } }
    gl.disable(gl.BLEND); return total;
  };
  const finish = (f, total) => {
    gl.disable(gl.BLEND); gl.useProgram(pNorm.p); gl.bindFramebuffer(gl.FRAMEBUFFER, norm.f); gl.viewport(0, 0, W, H); bindT(pNorm.u.uT, 0, acc.t); gl.uniform1f(pNorm.u.uN, 1 / total); draw();
    gl.useProgram(pDown.p); let src = norm; chain.forEach(([a], i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.viewport(0, 0, a.w, a.h); bindT(pDown.u.uT, 0, src.t); gl.uniform2f(pDown.u.uPx, 1 / src.w, 1 / src.h); gl.uniform1f(pDown.u.uFirst, i ? 0 : 1); draw(); src = a; });
    gl.useProgram(pUp.p); let low = chain.at(-1)[0]; for (let i = chain.length - 2; i >= 0; i--) { const [a, z] = chain[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, z.f); gl.viewport(0, 0, z.w, z.h); bindT(pUp.u.uT, 0, low.t); bindT(pUp.u.uB, 1, a.t); gl.uniform2f(pUp.u.uPx, 1 / low.w, 1 / low.h); gl.uniform2f(pUp.u.uOut, 1 / z.w, 1 / z.h); gl.uniform1f(pUp.u.uMix, 0.9); draw(); low = z; }
    gl.useProgram(pPost.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); bindT(pPost.u.uT, 0, norm.t); bindT(pPost.u.uBloom, 1, low.t); gl.uniform2f(pPost.u.uRes, W, H); gl.uniform1f(pPost.u.uExp, 1.0); gl.uniform1f(pPost.u.uFrame, f % 97); draw();
  };
  const err = gl.getError(); if (err) throw new Error(`gl error ${err}`);
  /** Where the words really are on screen at a moment: used by the QA to find text outside the safe zone. */
  const boxes = (t) => {
    const s = state(t); const P = place(s); const box = (L, text, sx, sy) => ({ text, x0: sx - LW / 2 + L.x0, x1: sx - LW / 2 + L.x1, y0: sy - LH / 2 + L.y0, y1: sy - LH / 2 + L.y1 });
    const r = s.words.filter((w) => w.in > 0.3 && w.out < 0).map((w) => box(layers[w.id], LINES[w.id], w.sx, w.id === 'read' ? P.sy + 82 * P.sc + 62 : w.sy));
    const mw = (TW[s.msg.i][0] / 2 + 62) * P.sc; if (s.msg.gone < 0.5) r.push({ text: `message ${TYPED[s.msg.i]}`, x0: P.sx - mw, x1: P.sx + mw, y0: P.sy - 86 * P.sc, y1: P.sy + 86 * P.sc });
    if (s.end.word > 0.3) r.push(box(layers.word, 'FortuneCode', 540, 1034)); if (s.end.m >= 1) r.push(box(layers.mark, 'mark', 540, 700)); return r;
  };
  return { W, H, gl, boxes, layers, async render(f, o) { const n = frame(f, o); finish(f, n); const e = gl.getError(); if (e) throw new Error(`gl error ${e} at ${f}`); }, pixels() { u8 ||= new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, u8); return u8; } };
}
function edt(g, w, h) { // Felzenszwalb
  const n = Math.max(w, h); const f = new Float64Array(n); const v = new Int32Array(n); const z = new Float64Array(n + 1);
  const run = (off, st, len) => { for (let q = 0; q < len; q++) f[q] = g[off + q * st]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < len; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k]; g[off + q * st] = f[r] + (q - r) ** 2; } };
  for (let x = 0; x < w; x++) run(x, w, h); for (let y = 0; y < h; y++) run(y * w, 1, w);
}
