// The dust renderer, WebGL2. Per moment inside the shutter:
//   1. every drawing stamps "how much dust is gone" and "how high is the rim" into a map (MAX blending, so strokes can cross);
//   2. a second pass turns that into one height map: bed, drawings, dents, waves, the wall of dust in front of the roller;
//   3. a ray per sample walks over the height map, finds grains or bare glass, and is lit by one low lamp with real shadows;
//   4. grains in the air are drawn as points with their own shadows.
// The moments are averaged: that is the motion blur, and the soft shadows come out of the same sum.
import { state, camera, LAYERS, PHONE, COLS, ROWS, CALL, LOGO, markLine, ball as ballAt, clamp } from './film.mjs';
import { lengths } from './shapes.mjs';
import { COPY } from './copy.mjs';
import { WIDTH, HEIGHT, FPS, DURATION, CUE } from './timeline.mjs';

const TW = 1024; const TH = 384; const NL = LAYERS.length; const MAXW = 6; const MAXD = 10;
const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return .5 * vn(p) + .25 * vn(p * 2.03 + 7.1) + .125 * vn(p * 4.1 + 3.7) + .0625 * vn(p * 8.2 + 1.9); }`;
// grains: a tile of little half balls. xy = slope, z = height, w = the grain's own number
const GRAIN = `#version 300 es
precision highp float; out vec4 o; ${NOISE}
const float N = 160.; vec2 r2(vec2 c){ c = mod(c, N); return vec2(h21(c + .5), h21(c.yx + 91.7)); }
void main(){ vec2 p = gl_FragCoord.xy / 1024. * N; vec2 i = floor(p); float m = 9.; vec2 mv = vec2(0); float id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = i + vec2(x, y); vec2 q = c + .5 + (r2(c) - .5) * .8; vec2 v = p - q; float s = .78 + .5 * h21(mod(c, N) + 17.3); float d = length(v) / s; if (d < m) { m = d; mv = v / s; id = h21(mod(c, N) * 1.37 + 5.1); } }
  float hh = sqrt(max(0., 1. - m * m)); o = vec4(mv * .5 + .5, hh, id); }`;
const LVS = `#version 300 es
precision highp float; uniform vec4 uWin; uniform vec4 uBox; uniform float uRot; out vec2 vUV; out vec2 vP;
void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vUV = q; vec2 l = (q * 2. - 1.) * uBox.zw; float c = cos(uRot), s = sin(uRot); vP = uBox.xy + vec2(c * l.x - s * l.y, s * l.x + c * l.y); gl_Position = vec4((vP - uWin.xy) / uWin.zw * 2., 0., 1.); }`;
const LFS = `#version 300 es
precision highp float; precision highp sampler2DArray; in vec2 vUV; in vec2 vP; out vec4 o; ${NOISE}
uniform sampler2DArray uS; uniform float uLayer, uT, uIn, uOut, uGreen, uHead, uR, uSoft, uRim; uniform vec2 uFrom, uFromO, uSw1; uniform vec3 uHeadP; uniform float uStroke, uThin; uniform vec4 uBox;
void main(){
  vec2 s = texture(uS, vec3(vUV, uLayer)).rg; float d = s.r; float cell = h21(floor(vP / 3.1));
  if (uStroke > .5 && uHead < .9999) { float k = smoothstep(uHead + .006, uHead - .006, s.g); d = mix(max(d, length(vP - uHeadP.xy) - uR), d, k); if (uHead <= .0001) d = 99.; }
  float w = uSoft; float n = (vn(vP * .55) - .5) * w * .9 + (cell - .5) * w * .5;
  float ti = uT - uIn - length(vP - uFrom) / 6200. - cell * .05; float k = smoothstep(0., .15, ti);
  float to = uT - uOut - length(vP - uFromO) / 6200. - cell * .07; k *= 1. - smoothstep(0., .22, to);
  if (vP.y < uSw1.x) k = uSw1.y;
  float over = 1. + .5 * exp(-ti * 9.) * step(0., ti);
  float C = smoothstep(w, -w, d + n) * k; float q = (d - w * 1.5) / (w * 1.5); float R = k * over * uRim * exp(-q * q) * (.35 + 1.2 * vn(vP * .055 + 3.));
  o = vec4(C, R, uGreen * smoothstep(1.6, -1.6, d) * k, uThin * smoothstep(0., 42., min(min(vUV.x, 1. - vUV.x) * 2. * uBox.z, min(vUV.y, 1. - vUV.y) * 2. * uBox.w)) * smoothstep(64., 6., d) * smoothstep(0., .3, uT - uIn) * (1. - smoothstep(0., .4, uT - uOut)) * (vP.y < uSw1.x ? 0. : 1.)); }`;
const HFS = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o; ${NOISE}
uniform sampler2D uC; uniform vec2 uRes; uniform vec4 uWin; uniform float uT; uniform int uNW, uND; uniform vec4 uW[${MAXW}]; uniform vec4 uDn[${MAXD}]; uniform vec2 uSw1, uSw2, uLs; uniform vec4 uPh; uniform float uPr; uniform vec4 uBall;
float box(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float pile(float s, float w){ return s < 0. ? smoothstep(-10., 0., s) : exp(-s / w) * (1. + s / w * .9); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; vec2 p = uWin.xy + (uv - .5) * uWin.zw; vec4 c = texture(uC, uv);
  float near = smoothstep(-1480., -1600., p.y);
  float T0 = mix(16., 11., near); float h = T0 * (.86 + .5 * (fbm(p / 210.) - .45)) + (fbm(p / 60. + 9.) - .45) * mix(3.4, 1.6, near) + (vn(p / 7.) - .5) * mix(1.1, .5, near);
  for (int i = 0; i < uND; i++) { vec4 q = uDn[i]; float r = length(p - q.xy); float a = 1. - exp(-(uT - q.z) * 40.); a *= mix(1., .55, smoothstep(.2, .6, uT - q.z)) * q.w; float R = mix(30., 9., near); h *= 1. - .8 * a * exp(-r * r / (R * R)); h += a * mix(9., 2.5, near) * exp(-pow((r - R * 1.5) / (R * .45), 2.)) * (.6 + .8 * vn(p * .07)); }
  h *= 1. - c.a; h = h * (1. - c.r) + c.g * (1. - c.r);
  float ag = 0.; for (int i = 0; i < uNW; i++) { vec4 q = uW[i]; float tau = uT - q.z; float r = length(p - q.xy); float x = (r - tau * 2300.) / 70.; float a = q.w * exp(-x * x) * exp(-r / 620.) * smoothstep(0., .03, tau); ag += a; h += a * 13. * (1. - c.r * .8) * (.35 + 1.1 * vn(p * .06 + uT * 9.)); }
  // the first sweep pushes a small wall and leaves a level bed
  if (uSw1.y > .001) { float s = p.y - uSw1.x; float hw = 26. * smoothstep(-850., -500., uSw1.x); h += hw * pile(s, 38.) * (.7 + .6 * vn(p * .035 + vec2(0., -uSw1.x * .02))) * smoothstep(uLs.x + 30., uLs.x - 20., abs(p.x)); if (s < 0.) h = mix(h, T0 * .92 + (vn(vec2(p.x * .3, p.y * .015)) - .5) * 2.4, .8 * uSw1.y * smoothstep(-900., -840., p.y)); }
  // the second one takes everything off the glass
  float sd = box(p - uPh.xy, uPh.zw, uPr); float ins = smoothstep(2., -3., sd); float s2 = uSw2.x - p.y; float swept = smoothstep(4., -10., s2) * ins;
  float streak = pow(vn(vec2(p.x * .22, p.y * .004)), 6.) * 1.5 + .13 + 1.2 * smoothstep(-26., -4., sd) * vn(p * .1);
  h = mix(h, streak, swept);
  if (uSw2.x < 2000.) {
    float hw = 34. * smoothstep(1100., 500., uSw2.x) + 5.; float lump = .62 + .8 * vn(vec2(p.x * .011, uSw2.x * .006)) * (.75 + .4 * vn(p * .035 + vec2(0., uSw2.x * .03)));
    float side = smoothstep(uPh.z + 95., uPh.z - 60., abs(p.x) + 34. * (vn(p * .02) - .5)); h += hw * pile(s2, 62.) * lump * side * step(0., s2 + 10.);
    float ax = abs(p.x) - uPh.z; float wob = vn(vec2(p.y * .009, sign(p.x) * 5.)); float berm = 17. * exp(-pow((ax - 22. - 22. * wob) / (15. + 12. * wob), 2.)) * (.15 + 1.15 * vn(vec2(p.y * .012, sign(p.x) * 9.))) * smoothstep(6., -60., s2) * smoothstep(uPh.y + uPh.w - 10., uPh.y + uPh.w - 190., p.y); h += berm * smoothstep(-4., 6., ax); }
  o = vec4(max(h, 0.), c.b, ag, sd); }`;
const TRACE = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; out vec4 o; ${NOISE}
uniform sampler2D uH, uG, uUI; uniform vec2 uRes; uniform int uSpp, uSeed; uniform float uT, uFoc, uGlow, uSwY; uniform vec3 uCP, uCR, uCU, uCF, uC0; uniform vec4 uWin; uniform vec4 uBall; uniform vec2 uBallS; uniform mat3 uSpin; uniform vec4 uPh; uniform float uPr; uniform vec4 uOn; uniform float uKeys[12]; uniform vec2 uKeyP[12]; uniform float uVW;
const vec3 GREEN = vec3(0., .7084, .0331); const vec3 L0 = vec3(-.6420, .4971, .5837);
uint s; float rnd(){ s = s * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; w = (w >> 22u) ^ w; return float(w) / 4294967296.; }
vec4 Hm(vec2 p){ return textureLod(uH, (p - uWin.xy) / uWin.zw + .5, 0.); } float Hh(vec2 p){ return Hm(p).r; }
// the ball or the roller: a capsule along x, squashed in z
bool cap(vec3 ro, vec3 rd, out float t, out vec3 n){
  float q = uBallS.y; vec3 c = uBall.xyz; ro -= c; vec3 k = vec3(1., inversesqrt(q), 1. / q); if (uBallS.x < 1.) k.x = k.y; ro *= k; rd *= k; float sc = length(rd); rd /= sc;
  float r = uBall.w; vec3 pa = vec3(-uBallS.x, 0, 0), ba = vec3(2. * uBallS.x + 1e-3, 0, 0), oa = ro - pa; float baba = dot(ba, ba), bard = dot(ba, rd), baoa = dot(ba, oa), rdoa = dot(rd, oa), oaoa = dot(oa, oa);
  float a = baba - bard * bard, b = baba * rdoa - baoa * bard, cc = baba * oaoa - baoa * baoa - r * r * baba, h = b * b - a * cc; if (h < 0.) return false;
  float tt = (-b - sqrt(h)) / a; float y = baoa + tt * bard; if (!(y > 0. && y < baba)) { vec3 oc = y <= 0. ? oa : ro - pa - ba; b = dot(rd, oc); cc = dot(oc, oc) - r * r; h = b * b - cc; if (h < 0.) return false; tt = -b - sqrt(h); }
  if (tt < 0.) return false; vec3 p = ro + rd * tt; float x = clamp(p.x, -uBallS.x, uBallS.x); n = normalize((p - vec3(x, 0, 0)) / r * k); t = tt / sc; return true; }
vec3 sky(vec3 d){ float u = d.z; vec3 c = mix(vec3(.10, .105, .11), vec3(.34, .35, .36), smoothstep(-.1, 1., u)); vec3 q = vec3(dot(d, normalize(vec3(.4971, .6420, 0.))), dot(d, normalize(vec3(-.40, .31, -.72))), dot(d, normalize(vec3(-.55, .42, .72)))); if (q.z > 0.) { vec2 a = abs(q.xy / q.z); c += 2.3 * smoothstep(.40, .30, a.x) * smoothstep(.27, .19, a.y); } return c; }
float rbox(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec3 screen(vec2 p){ vec2 q = p - uPh.xy; float lit = uOn.x * smoothstep(20., 150., p.y - uSwY); if (lit <= 0. || abs(q.x) > uPh.z || abs(q.y) > uPh.w) return vec3(0.); vec4 u = textureLod(uUI, q / uPh.zw * .5 + .5, log2(max(1., uVW / uRes.x))); vec3 c = vec3(0.);
  for (int i = 0; i < 12; i++) { float d = length(p - uKeyP[i]); float k = smoothstep(103., 101., d); c = mix(c, mix(vec3(.0185, .021, .023), GREEN, uKeys[i]), k); }
  float d = length(p - vec2(${CALL[0]}., ${CALL[1]}.)); c = mix(c, vec3(.0, .055, .012), smoothstep(97., 95., d));
  c = mix(c, vec3(.88), u.r); float n = floor((q.x + 82.) / 118.); float a = max(u.g * uOn.y, u.b * (p.y > 590. ? step(.5, uOn.z) : q.x < -90. ? uOn.w : step(n + .5, uOn.z))); { float r = length(p - vec2(0., 985.)); c += vec3(.03) * smoothstep(3., 0., abs(r - 17.)); } c = mix(c, vec3(.88), a); return c * lit; }
void main(){
  s = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(uSeed) * 26699u; rnd(); vec3 sum = vec3(0.); float gs = 1. / 760.;
  for (int i = 0; i < uSpp; i++) {
    vec2 px = (gl_FragCoord.xy + vec2(rnd(), rnd()) - .5 * uRes) / uRes.x; vec3 rd = normalize(uCF * uFoc + uCR * px.x + uCU * px.y); vec3 ro = uCP;
    vec3 L = normalize(L0 + (vec3(rnd(), rnd(), rnd()) - .5) * .11); vec3 col; float tb; vec3 nb; bool hb = cap(ro, rd, tb, nb);
    const float ZM = 74.; float t0 = (ZM - ro.z) / rd.z, t1 = -ro.z / rd.z; float th = t1; bool dust = false; float j = rnd(); float pt = t0;
    for (int k = 0; k < 18; k++) { float t = mix(t0, t1, (float(k) + j) / 18.); vec3 p = ro + rd * t; float hh = Hh(p.xy); if (p.z < hh) { th = t; dust = true; break; } pt = t; }
    if (dust) for (int m = 0; m < 4; m++) { float e = .5 * (pt + th); vec3 q = ro + rd * e; if (q.z < Hh(q.xy)) th = e; else pt = e; }
    vec2 pool = px - vec2(-.10, .16); float key = 1.47 * (1.05 - .52 * dot(pool, pool)); float amb = .215;
    if (hb && tb < th) {
      vec3 p = ro + rd * tb; vec3 n = nb; float ndv = max(-dot(rd, n), 0.); float F = .05 + .95 * pow(1. - ndv, 5.); vec3 r = reflect(rd, n);
      float hz = p.z; float bright = 0.; { vec2 g = p.xy + n.xy * uBall.w * .7; vec4 H = Hm(g); bright = mix(.03, .8, smoothstep(1., 5., H.r)); }
      vec3 alb = GREEN; if (uBallS.x < 1. && uBall.w > 20.) { vec3 m = uSpin * n; vec3 c = floor(m * 17.); float q = h21(c.xy + c.z * 7.3); vec3 f = fract(m * 17.) - .5; if (q > .955 && dot(f, f) < .10) alb = mix(alb, vec3(.8), .75); }
      float ao = mix(.35, 1., smoothstep(-1., .6, n.z)); col = alb * (key * .92 * max(dot(n, L), 0.) + (amb + .34) * (.55 + .45 * n.z) * ao + .62 * bright * max(.35 - n.z * .65, 0.) * smoothstep(uBall.w * 2.6, 0., p.z - uBall.w));
      vec3 e; if (r.z > 0.02) e = sky(r); else { vec2 g = p.xy + r.xy / max(-r.z, .06) * max(p.z - 6., 0.); vec4 H = Hm(clamp(g, uWin.xy - uWin.zw * .49, uWin.xy + uWin.zw * .49)); e = mix(vec3(.02), vec3(.74), smoothstep(1., 5., H.r)); e = mix(e, vec3(.35), smoothstep(900., 2400., distance(g, p.xy))); }
      col = col * (1. - F) + e * F; col += .9 * key * pow(max(dot(r, L), 0.), 420.);
    } else {
      vec3 p = ro + rd * th; vec4 H = Hm(p.xy); float h = H.r; float lod = log2(max(1., uVW / uRes.x * 2.)); vec4 g = textureLod(uG, p.xy * gs, lod); float fade = 1. / (1. + lod * .7);
      float cov = smoothstep(g.w * 7. - .5, g.w * 7. + .9, h * (.75 + .5 * g.z)); vec2 e = vec2(1.3, 0.); vec2 dH = vec2(Hh(p.xy + e.xy) - Hh(p.xy - e.xy), Hh(p.xy + e.yx) - Hh(p.xy - e.yx)) / 2.6;
      vec3 n = normalize(vec3(-dH * .95 + (g.xy * 2. - 1.) * .95 * fade, 1.)); float sh = 1.; float jj = rnd(); vec3 lp = vec3(p.xy, max(p.z, h * cov) + .7);
      for (int k = 0; k < 14; k++) { float t = (float(k) + jj) * (k < 7 ? 5. : 9.) + (k < 7 ? 0. : -28.); vec3 q = lp + L * t; if (q.z > ZM) break; if (Hh(q.xy) > q.z) { sh = 0.; break; } }
      float ts; vec3 ns; if (sh > 0. && cap(lp, L, ts, ns)) sh = 0.;
      float m1 = textureLod(uH, (p.xy - uWin.xy) / uWin.zw + .5, 4.).r, m2 = textureLod(uH, (p.xy - uWin.xy) / uWin.zw + .5, 6.).r; float ao = clamp(1. - (m1 - h) * .032 - (m2 - h) * .014, .28, 1.12);
      float bx = max(abs(p.x - uBall.x) - uBallS.x, 0.); float bd = length(vec2(bx, p.y - uBall.y)); float lift = max(uBall.z - uBall.w, 0.); float ba = exp(-bd * bd / (uBall.w * uBall.w * 1.5)) * exp(-lift / (uBall.w * 1.4)); ao *= 1. - .82 * ba;
      float bl = uBall.w * uBall.w / (bd * bd + uBall.z * uBall.z + uBall.w * uBall.w * .3);
      vec3 alb = vec3(.835, .845, .85) * (.80 + .30 * g.w); if (g.w < .03) alb *= .38; vec3 d = alb * (key * max(dot(n, L), 0.) * sh + amb * ao * (.8 + .2 * n.y)); d += alb * GREEN * bl * .30 * (1. - .6 * ba);
      if (g.w > .972) { vec3 hv = normalize(L - rd); vec3 gn = normalize(vec3((g.xy * 2. - 1.) * .9, .9)); d += 1.5 * sh * fade * pow(max(dot(gn, hv), 0.), 34.); }
      // bare glass: black, with the lamp, the ball and the screen in it
      vec3 b = vec3(.0052, .0060, .0066); vec3 rr = vec3(rd.xy, -rd.z); float Fg = .035 + .965 * pow(1. - rr.z, 5.); vec3 rn; float rt; vec3 re = vec3(.16) + .10 * vn(p.xy * .002); if (cap(vec3(p.xy, 0.05), rr, rt, rn)) re = GREEN * (.5 + .5 * max(dot(rn, L), 0.)) * 1.6; b += re * Fg;
      vec3 em = screen(p.xy) + GREEN * H.g * uGlow; float sdp = H.a; float ring = smoothstep(-11., -9.5, sdp) * smoothstep(2., .5, sdp) * step(uSwY, p.y);
      b = b * (1. - .5 * ba) + em; if (ring > 0.) { float c = (sdp + 5.) / 5.; vec2 gd = normalize(vec2(Hm(p.xy + vec2(2, 0)).a - Hm(p.xy - vec2(2, 0)).a, Hm(p.xy + vec2(0, 2)).a - Hm(p.xy - vec2(0, 2)).a) + 1e-5); vec3 mn = normalize(vec3(gd * c * 1.1, 1.)); vec3 mr = reflect(rd, mn); b = mix(b, .06 + sky(mr) * .62, ring); }
      d += alb * em * .5; col = mix(b, d, cov);
    }
    sum += min(col, vec3(6.));
  }
  o = vec4(sum / float(uSpp), 1.); }`;
// grains in the air. Every point is born somewhere and lands somewhere: closed form, no simulation
const PVS = `#version 300 es
precision highp float; precision highp sampler2DArray; ${NOISE}
uniform sampler2DArray uS; uniform int uKind; uniform float uT, uIn, uLayer, uRot, uSeed, uFoc, uPx, uShadow, uAmp; uniform vec4 uBox; uniform vec2 uFrom, uSwp; uniform vec3 uCP, uCR, uCU, uCF; out float vA; out float vL;
const vec3 L0 = vec3(-.6420, .4971, .5837);
void main(){
  float id = float(gl_VertexID); vec4 r = vec4(h21(vec2(id, uSeed)), h21(vec2(uSeed + 3.1, id * 1.7)), h21(vec2(id * .37, uSeed + 9.)), h21(vec2(id * 2.3 + 1., uSeed * 1.3))); vec2 q = vec2(0.); vec3 v = vec3(0.); float tau = -1.; float life = 1.; float size = mix(2.2, 5.2, r.z * r.z);
  if (uKind == 0) { vec2 uv = r.xy; vec2 l = (uv * 2. - 1.) * uBox.zw; float c = cos(uRot), s = sin(uRot); q = uBox.xy + vec2(c * l.x - s * l.y, s * l.x + c * l.y); float d = textureLod(uS, vec3(uv, uLayer), 0.).r; if (d < 0.) { tau = uT - uIn - length(q - uFrom) / 6200. - r.w * .03; vec2 g = normalize(vec2(textureLod(uS, vec3(uv + vec2(.006, 0), uLayer), 0.).r - d, textureLod(uS, vec3(uv + vec2(0, .016), uLayer), 0.).r - d) + (r.zw - .5) * .02 + 1e-5); g = vec2(c * g.x - s * g.y, s * g.x + c * g.y); v = vec3((g * (40. + 130. * r.z) + normalize(q - uFrom + .01) * 90. * r.w) * uAmp, (160. + 420. * r.w * r.w) * uAmp); } }
  else if (uKind == 1) { float a = r.x * 6.2832; float sp = (70. + 420. * r.y * r.y) * uAmp; q = uFrom + vec2(cos(a), sin(a)) * uBox.z * (.55 + .5 * r.z); tau = uT - uIn - r.w * .02; v = vec3(vec2(cos(a), sin(a)) * sp, (140. + 460. * r.w * (1. - .5 * r.y)) * uAmp); }
  else { float born = uIn + r.x * uSwp.x; tau = uT - born; float k = r.x; float y = uSwp.y > 0. ? mix(-850., 1080., k * k * (3. - 2. * k)) : mix(1140., -1172., mix(k, .5 - .5 * cos(3.14159 * k), .75)); q = vec2((r.y * 2. - 1.) * uBox.z, y + sign(uSwp.y) * (26. + 60. * r.z)); v = vec3((r.z - .5) * 160., sign(uSwp.y) * (120. + 460. * r.w * r.w), 90. + 330. * r.w * r.z); }
  const float G = 2300.; life = 2. * v.z / G; float z = v.z * tau - .5 * G * tau * tau; vec3 p = vec3(q + v.xy * tau, z + 12.); vA = tau > 0. && tau < life ? 1. : 0.; vL = .70 + .30 * r.y; if (uShadow > .5) { p.xy -= L0.xy / L0.z * z; p.z = 12.; vA *= .34 * exp(-z / 160.); size *= 1.25; }
  vec3 d = p - uCP; float w = dot(d, uCF); vec2 s = vec2(dot(d, uCR), dot(d, uCU)) / w * uFoc * 2.; gl_Position = vec4(s * uAsp(), 0., 1.); if (vA <= 0.) gl_Position = vec4(9., 9., 0., 1.); gl_PointSize = max(1.2, size * uPx * uFoc / w); }`.replace('uAsp()', `vec2(1., ${(WIDTH / HEIGHT).toFixed(6)})`);
const PFS = `#version 300 es
precision highp float; in float vA; in float vL; uniform float uShadow; out vec4 o; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; float a = vA * smoothstep(1., .5, r); if (uShadow > .5) o = vec4(0., 0., 0., a); else { float l = .35 + .75 * max(0., dot(normalize(vec3(q.x, -q.y, sqrt(1. - r))), vec3(-.55, .55, .62))); o = vec4(vec3(.98) * vL * l * 1.15, a); } }`;
const OUT = `#version 300 es
precision highp float; uniform sampler2D uA; uniform float uN; uniform vec2 uRes; out vec4 o; ${NOISE}
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main(){ vec3 c = texelFetch(uA, ivec2(gl_FragCoord.xy), 0).rgb / uN; vec3 k = c; c = mix(c, .80 + (1. - exp(-(c - .80) / .20)) * .20, step(.80, c)); o = vec4(enc(clamp(c, 0., 1.)) + (h21(gl_FragCoord.xy + .37) - .5) / 255., 1.); }`;

// ---- distance fields -----------------------------------------------------------------------------------------------------------------------------------------
function edt(f, n, m) { // squared distance to the nearest zero, exact (Felzenszwalb), columns then rows
  const run = (g, len) => { const d = new Float64Array(len); const v = new Int32Array(len); const z = new Float64Array(len + 1); let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < len; q++) { let s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); while (s <= z[k]) { k--; s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + g[v[k]]; } return d; };
  for (let x = 0; x < n; x++) { const g = new Float64Array(m); for (let y = 0; y < m; y++) g[y] = f[y * n + x]; const d = run(g, m); for (let y = 0; y < m; y++) f[y * n + x] = d[y]; }
  for (let y = 0; y < m; y++) { const d = run(f.slice(y * n, y * n + n), n); f.set(d, y * n); } return f;
}
/** Signed distance in units from a canvas drawing. The canvas has square pixels; `u` is units per pixel. */
function sdfOf(cv, u) {
  const n = cv.width; const m = cv.height; const px = cv.getContext('2d').getImageData(0, 0, n, m).data; const a = new Float64Array(n * m); const b = new Float64Array(n * m);
  for (let i = 0; i < n * m; i++) { const v = px[i * 4 + 3] / 255; a[i] = v >= 0.5 ? 0 : 1e9; b[i] = v >= 0.5 ? 1e9 : 0; }
  edt(a, n, m); edt(b, n, m); const o = new Float32Array(n * m); for (let i = 0; i < n * m; i++) o[i] = (Math.sqrt(a[i]) - Math.sqrt(b[i])) * u; return o;
}
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export async function boot(cvs, scale = 1) {
  await Promise.all(['700 100px Plex', '600 100px Plex'].map((f) => document.fonts.load(f, 'أبجد 123')));
  const RW = Math.round(WIDTH * scale); const RH = Math.round(HEIGHT * scale); cvs.width = RW; cvs.height = RH; const gl = cvs.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL2'); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend'); gl.getExtension('OES_texture_float_linear');
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p, i).name; u[q.replace('[0]', '')] = gl.getUniformLocation(p, q); } return { p, u }; };
  const tex = (w, h, i, f, t, o = {}) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); if (o.mips) gl.texStorage2D(gl.TEXTURE_2D, o.mips, i, w, h); else gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, o.data || null); const m = o.filter || gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mips ? gl.LINEAR_MIPMAP_LINEAR : m); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, m); const w2 = o.wrap || gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w2); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w2); return x; };
  const fbo = (x) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`fbo ${s}`); return f; };
  const pG = prog(VS, GRAIN); const pL = prog(LVS, LFS); const pH = prog(VS, HFS); const pT = prog(VS, TRACE); const pP = prog(PVS, PFS); const pO = prog(VS, OUT); const vao = gl.createVertexArray(); gl.bindVertexArray(vao);

  // the drawings as distance fields: r = signed distance in units, g = where along the stroke
  const arr = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RG16F, TW, TH, NL); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  const svg = new DOMParser().parseFromString(await (await fetch('assets/logo/logo-black.svg')).text(), 'image/svg+xml'); const paths = [...svg.querySelectorAll('path')].map((p) => ({ d: p.getAttribute('d'), mark: p.getAttribute('class') === 'cls-1' })); window.__layout = [];
  LAYERS.forEach((l, li) => {
    const out = new Float32Array(TW * TH * 2); const put = (sd, prm) => { for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const i = ((TH - 1 - y) * TW + x) * 2; out[i] = sd[y * TW + x]; out[i + 1] = prm ? prm[y * TW + x] : 0; } };
    if (l.kind === 'text') {
      const g0 = canvas(8, 8).getContext('2d'); const font = (s) => `700 ${s}px Plex`; g0.font = font(100); const w100 = g0.measureText(l.text).width; const size = Math.min(l.size, (l.max / w100) * 100); const w = (w100 * size) / 100;
      l.hx = Math.max(w / 2 + 62, (size * 0.95) / (TH / TW)); l.hy = (l.hx * TH) / TW; const u = (2 * l.hx) / TW; const c = canvas(TW, TH); const g = c.getContext('2d'); g.font = font(size / u); g.textAlign = 'center'; g.direction = 'rtl'; g.textBaseline = 'alphabetic'; g.fillText(l.text, TW / 2, TH / 2 + (size * 0.26) / u); put(sdfOf(c, u)); window.__layout.push([l.id, Math.round(size), Math.round(w)]);
    } else if (l.kind === 'stroke' || l.part === 'mark') {
      l.hx = l.half; l.hy = l.half; const lines = l.part === 'mark' ? [markLine.map((p) => [p[0] - l.x, p[1] - l.y])] : l.path; const sd = new Float32Array(TW * TH); const prm = new Float32Array(TW * TH); const seg = lines.flatMap((p) => { const q = lengths(p); return p.slice(1).map((e, i) => [p[i][0], p[i][1], e[0] - p[i][0], e[1] - p[i][1], q[i] / q[q.length - 1], (q[i + 1] - q[i]) / q[q.length - 1]]); });
      for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x += 2) { const X = ((x + 1) / TW) * 2 * l.hx - l.hx; const Y = l.hy - ((y + 0.5) / TH) * 2 * l.hy; let m = 1e9; let s = 0; for (const e of seg) { const dx = X - e[0]; const dy = Y - e[1]; const k = clamp((dx * e[2] + dy * e[3]) / (e[2] * e[2] + e[3] * e[3] + 1e-9)); const q = (dx - e[2] * k) ** 2 + (dy - e[3] * k) ** 2; if (q < m) { m = q; s = e[4] + e[5] * k; } } const d = Math.sqrt(m) - (l.r || 0); sd[y * TW + x] = d; sd[y * TW + x + 1] = d; prm[y * TW + x] = s; prm[y * TW + x + 1] = s; }
      if (l.part === 'mark') { const c = canvas(1024, 1024); const g = c.getContext('2d'); const u = (2 * l.half) / 1024; g.setTransform(LOGO.k / u, 0, 0, LOGO.k / u, (LOGO.x - 256 * LOGO.k - l.x + l.half) / u, (l.half - (LOGO.y + 51.95 * LOGO.k - l.y)) / u); for (const p of paths) if (p.mark) g.fill(new Path2D(p.d)); const f = sdfOf(c, u); for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) sd[y * TW + x] = f[Math.floor(((y + 0.5) / TH) * 1024) * 1024 + x]; l.r = 20; }
      put(sd, prm);
    } else { l.hx = l.half; l.hy = (l.half * TH) / TW; const u = (2 * l.hx) / TW; const c = canvas(TW, TH); const g = c.getContext('2d'); g.setTransform(LOGO.k / u, 0, 0, LOGO.k / u, (LOGO.x - 256 * LOGO.k - l.x + l.hx) / u, (l.hy - (LOGO.y + 51.95 * LOGO.k - l.y)) / u); for (const p of paths) if (!p.mark) g.fill(new Path2D(p.d)); put(sdfOf(c, u)); }
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, li, TW, TH, 1, gl.RG, gl.FLOAT, out);
  });
  // the phone's screen: r = keys, g and b = the two lines of the display
  const UW = 1010; const UH = 2150; const uc = canvas(UW, UH); const ug = uc.getContext('2d'); ug.globalCompositeOperation = 'lighter'; ug.textAlign = 'center'; const X = (x) => x - PHONE.x + PHONE.hx; const Y = (y) => PHONE.y + PHONE.hy - y; ug.fillStyle = '#000'; ug.fillRect(0, 0, UW, UH);
  const KEY = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']; const keyP = KEY.map((_, i) => [COLS[i % 3], ROWS[Math.floor(i / 3)]]); ug.fillStyle = '#f00'; ug.font = '600 118px Plex'; KEY.forEach((k, i) => ug.fillText(k, X(keyP[i][0]), Y(keyP[i][1]) + (k === '*' ? 58 : 42)));
  ug.direction = 'rtl'; for (const [txt, col, x, y, s] of [[COPY.under, '#0f0', 0, 520, 150], [COPY.over, '#00f', 0, 660, 132], ['1', '#00f', -23, 420, 190], ['0', '#00f', 95, 420, 190], ['0', '#00f', 213, 420, 190], ['0', '#00f', 331, 420, 190], [COPY.year, '#00f', -256, 420, 178]]) { ug.fillStyle = col; ug.font = `700 ${s}px Plex`; ug.fillText(txt, X(x), Y(y)); }
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); const tUI = tex(UW, UH, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); gl.bindTexture(gl.TEXTURE_2D, tUI); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, uc); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

  const tG = tex(1024, 1024, gl.RGBA8, 0, 0, { mips: 11, wrap: gl.REPEAT }); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo(tG)); gl.viewport(0, 0, 1024, 1024); gl.useProgram(pG.p); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, tG); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const HW = Math.round(1500 * Math.max(scale, 0.5)); const HHh = Math.round(2700 * Math.max(scale, 0.5)); const tC = tex(HW, HHh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT); const fC = fbo(tC); const tH = tex(HW, HHh, gl.RGBA16F, 0, 0, { mips: 8 }); const fH = fbo(tH);
  const tS = tex(RW, RH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, { filter: gl.NEAREST }); const fS = fbo(tS); const tA = tex(RW, RH, gl.RGBA32F, gl.RGBA, gl.FLOAT, { filter: gl.NEAREST }); const fA = fbo(tA); const pAdd = prog(VS, `#version 300 es
precision highp float; uniform sampler2D uA; out vec4 o; void main(){ o = texelFetch(uA, ivec2(gl_FragCoord.xy), 0); }`);
  // how far the ball has rolled: its orientation at every 1/240 s, walked once
  const NS = Math.ceil(DURATION * 240) + 8; const spin = new Float32Array(NS * 9); { let m = [1, 0, 0, 0, 1, 0, 0, 0, 1]; let p = ballAt(0); let last = [0, 0, 0]; for (let i = 0; i < NS; i++) { const q = ballAt(i / 240); let dx = q.x - p.x; let dy = q.y - p.y; if (Math.hypot(dx, dy) > 60) { dx = 0; dy = 0; } let a = q.r > 1 ? [-dy / q.r, dx / q.r, 0] : [0, 0, 0]; if (q.up > 2) a = last; else last = a; const g = Math.hypot(...a); if (g > 1e-7) { const [x, y] = [a[0] / g, a[1] / g]; const c = Math.cos(g); const s = Math.sin(g); const k = 1 - c; const r = [c + x * x * k, x * y * k, y * s, x * y * k, c + y * y * k, -x * s, -y * s, x * s, c]; const n = []; for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) n.push(r[u * 3] * m[v] + r[u * 3 + 1] * m[3 + v] + r[u * 3 + 2] * m[6 + v]); m = n; } spin.set(m, i * 9); p = q; } }
  const bind = (u, x, k = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(k, x); return u; };

  const ck = (tag) => { const e = gl.getError(); if (e) throw new Error(`gl ${e} at ${tag}`); }; ck('boot');
  function slice(t, spp, seed) {
    const S = state(t); const c = S.cam; const cr = Math.abs(Math.cos(c.roll)); const sr = Math.abs(Math.sin(c.roll)); const w0 = c.vw * 1.16; const h0 = ((c.vw * HEIGHT) / WIDTH) * 1.22; const win = [c.c[0], c.c[1], w0 * cr + h0 * sr, h0 * cr + w0 * sr];
    // 1. the drawings
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fC); gl.viewport(0, 0, HW, HHh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pL.p); const L = pL.u; gl.uniform1i(L.uS, bind(0, arr, gl.TEXTURE_2D_ARRAY));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr); gl.uniform4fv(L.uWin, win); gl.uniform1f(L.uT, t);
    LAYERS.forEach((l, i) => {
      if (t < l.tIn || t > l.tOut + 1 || (l.sweep && t > CUE.smoothEnd + 0.1)) return; const R = Math.hypot(l.hx, l.hy) + Math.hypot(win[2], win[3]) / 2; if (Math.hypot(l.x - win[0], l.y - win[1]) > R) return;
      const nxt = S.waves.length ? S.waves[S.waves.length - 1] : [0, 0]; gl.uniform1f(L.uLayer, i); gl.uniform4f(L.uBox, l.x, l.y, l.hx, l.hy); gl.uniform1f(L.uRot, l.rot || 0); gl.uniform1f(L.uIn, l.tIn); gl.uniform1f(L.uOut, l.tOut); gl.uniform2fv(L.uFrom, l.from || [0, 0]); gl.uniform2f(L.uFromO, nxt[0], nxt[1]); gl.uniform2f(L.uSw1, l.sweep ? S.sw1[0] : -9e3, 0);
      gl.uniform1f(L.uGreen, l.green || 0); gl.uniform1f(L.uStroke, l.head ? 1 : 0); gl.uniform1f(L.uThin, l.kind === 'text' ? 0.5 : 0); const hd = l.head ? l.head(t) : 1; gl.uniform1f(L.uHead, hd); gl.uniform3f(L.uHeadP, S.ball.x, S.ball.y, 0); gl.uniform1f(L.uR, l.part === 'mark' ? 13 : (l.r || 0)); gl.uniform1f(L.uSoft, l.near ? 2 : l.id[0] === 'n' && l.kind === 'stroke' ? 4 : l.kind === 'stroke' ? 7.5 : 4); gl.uniform1f(L.uRim, l.near ? 4 : l.kind === 'stroke' ? (l.r > 20 ? 13 : 8) : 5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    if (window.__dbg) ck('drawings');
    // 2. the height map
    gl.bindFramebuffer(gl.FRAMEBUFFER, fH); gl.useProgram(pH.p); const h = pH.u; gl.uniform1i(h.uC, bind(1, tC)); gl.uniform2f(h.uRes, HW, HHh); gl.uniform4fv(h.uWin, win); gl.uniform1f(h.uT, t); gl.uniform1i(h.uNW, S.waves.length); if (S.waves.length) gl.uniform4fv(h.uW, S.waves.flat()); gl.uniform1i(h.uND, S.dents.length); if (S.dents.length) gl.uniform4fv(h.uDn, S.dents.flat()); gl.uniform2fv(h.uSw1, S.sw1); gl.uniform2fv(h.uSw2, S.sw2); gl.uniform2f(h.uLs, S.ball.L + S.ball.r, 0); gl.uniform4f(h.uPh, PHONE.x, PHONE.y, PHONE.hx, PHONE.hy); gl.uniform1f(h.uPr, PHONE.r); gl.drawArrays(gl.TRIANGLES, 0, 3); bind(1, tH); gl.generateMipmap(gl.TEXTURE_2D);
    if (window.__dbg) ck('height');
    // 3. light
    gl.bindFramebuffer(gl.FRAMEBUFFER, fS); gl.viewport(0, 0, RW, RH); gl.useProgram(pT.p); const u = pT.u; gl.uniform1i(u.uH, bind(1, tH)); gl.uniform1i(u.uG, bind(2, tG)); gl.uniform1i(u.uUI, bind(3, tUI)); gl.uniform2f(u.uRes, RW, RH); gl.uniform1i(u.uSpp, spp); gl.uniform1i(u.uSeed, seed); gl.uniform1f(u.uT, t); gl.uniform1f(u.uFoc, c.foc); gl.uniform1f(u.uVW, c.vw); gl.uniform1f(u.uGlow, S.glow); gl.uniform1f(u.uSwY, S.sw2[0]);
    for (const [k, v] of [['uCP', c.pos], ['uCR', c.right], ['uCU', c.up], ['uCF', c.fwd], ['uC0', c.c]]) if (u[k]) gl.uniform3fv(u[k], v); gl.uniform4fv(u.uWin, win); gl.uniform4f(u.uBall, S.ball.x, S.ball.y, S.ball.z, Math.max(S.ball.r, 0.01)); gl.uniform2f(u.uBallS, S.ball.L, S.ball.sq); gl.uniformMatrix3fv(u.uSpin, false, spin.subarray(Math.min(NS - 1, Math.round(t * 240)) * 9, Math.min(NS - 1, Math.round(t * 240)) * 9 + 9));
    gl.uniform4f(u.uPh, PHONE.x, PHONE.y, PHONE.hx, PHONE.hy); gl.uniform4fv(u.uOn, S.ui); gl.uniform1fv(u.uKeys, S.keys); gl.uniform2fv(u.uKeyP, keyP.flat()); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (window.__dbg) ck('light');
    // 4. grains in the air
    gl.useProgram(pP.p); const q = pP.u; gl.uniform1i(q.uS, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr); gl.uniform1f(q.uT, t); gl.uniform1f(q.uFoc, c.foc); gl.uniform1f(q.uPx, RW); for (const [k, v] of [['uCP', c.pos], ['uCR', c.right], ['uCU', c.up], ['uCF', c.fwd]]) gl.uniform3fv(q[k], v); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    const jobs = []; LAYERS.forEach((l, i) => { if (l.tIn >= 0 && t > l.tIn && t < l.tIn + 0.95) jobs.push({ k: 0, n: l.kind === 'stroke' ? 5200 : 15000, i, l, tIn: l.tIn, box: [l.x, l.y, l.hx, l.hy], rot: l.rot || 0, from: l.from, amp: l.near ? 0.45 : 1 }); }); S.waves.forEach((w, i) => { if (t - w[2] < 0.6 && w[3] > 0.3) jobs.push({ k: 1, n: 1500, tIn: w[2], from: [w[0], w[1]], box: [0, 0, 40, 0], amp: 0.55 + 0.5 * w[3], seed: w[2] }); }); if (t > CUE.smooth && t < CUE.smoothEnd + 0.5) jobs.push({ k: 2, n: 5000, tIn: CUE.smooth + 0.07, from: [0, 0], box: [0, 0, 560, 0], sw: [CUE.smoothEnd - CUE.smooth - 0.07, 1], amp: 1 }); if (t > CUE.wipe && t < CUE.wipeEnd + 0.5) jobs.push({ k: 2, n: 14000, tIn: CUE.wipe, from: [0, 0], box: [0, 0, 540, 0], sw: [CUE.wipeEnd - CUE.wipe, -1], amp: 1 });
    for (const sh of [1, 0]) { gl.uniform1f(q.uShadow, sh); for (const j of jobs) { gl.uniform1i(q.uKind, j.k); gl.uniform1f(q.uIn, j.tIn); gl.uniform1f(q.uSeed, (j.seed || 0) * 7.7 + (j.i || 0) * 3.3 + 1); gl.uniform1f(q.uLayer, j.i || 0); gl.uniform1f(q.uRot, j.rot || 0); gl.uniform4fv(q.uBox, j.box); gl.uniform2fv(q.uFrom, j.from); gl.uniform2fv(q.uSwp, j.sw || [0, 0]); gl.uniform1f(q.uAmp, j.amp); gl.drawArrays(gl.POINTS, 0, j.n); } }
    if (window.__dbg) ck('grains');
    // 5. add this moment
    gl.bindFramebuffer(gl.FRAMEBUFFER, fA); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pAdd.p); gl.uniform1i(pAdd.u.uA, bind(4, tS)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
  }
  const px = new Uint8Array(RW * RH * 4); const one = new Float32Array(4);
  // how far the picture travels while the shutter is open, in pixels: a fast camera needs more slices, or the blur breaks into copies
  const travel = (f) => {
    const [a, z] = [-0.275, 0.275].map((d) => camera(Math.max(0, (f + d) / FPS)));
    const see = (c, p) => { const d = p.map((v, i) => v - c.pos[i]); const dot = (u) => d[0] * u[0] + d[1] * u[1] + d[2] * u[2]; const k = (c.foc * RW) / dot(c.fwd); return [dot(c.right) * k, dot(c.up) * k]; };
    return Math.max(...[[0, 0], [-0.4, -0.7], [0.4, -0.7], [-0.4, 0.7], [0.4, 0.7]].map(([i, j]) => { const p = [a.c[0] + i * a.vw, a.c[1] + j * a.vw, 0]; const q = see(a, p); const r = see(z, p); return Math.hypot(q[0] - r[0], q[1] - r[1]); }));
  };
  async function render(f, { spp = 32, slices = 8 } = {}) {
    slices = Math.min(48, Math.max(slices, Math.ceil(travel(f) / 3.5)));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fA); gl.viewport(0, 0, RW, RH); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const each = Math.max(1, Math.round(spp / slices));
    for (let i = 0; i < slices; i++) { slice(Math.max(0, (f + ((i + 0.5) / slices - 0.5) * 0.55) / FPS), each, f * 64 + i); gl.flush(); if (i % 4 === 3) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, one); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, RW, RH); gl.useProgram(pO.p); gl.uniform1i(pO.u.uA, bind(4, tA)); gl.uniform1f(pO.u.uN, slices); gl.drawArrays(gl.TRIANGLES, 0, 3); const e = gl.getError(); if (e) throw new Error(`gl ${e}`);
  }
  return { render, pixels: () => { gl.readPixels(0, 0, RW, RH, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; }, gl };
}
