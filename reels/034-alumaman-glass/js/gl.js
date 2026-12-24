// The room: a small path tracer for one box with one window, in WebGL2. Everything the sun touches is computed: it comes
// through the glass (a tint and a heat number for each pane), past the slats, past the letters, and lands on the floor. The floor
// lights the walls. A heat camera looks at the same room: the same sun, multiplied by the heat number instead of the tint.
// Metres. x right, y up, z towards us; the window wall is z = 0, outside is z < 0.
export const WIN = { x: 1.25, y0: 0.35, y1: 2.75 }; // the opening
export const SUN = 0.84; // height of the sun: one metre in, 0.84 up. The floor patch is z = y / SUN
export const ROOM = { x: 2.7, y: 3.9, z: 8.5 };

const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

const TRACE = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
uniform vec2 uRes; uniform int uS, uSpp; uniform float uFrame;
uniform vec3 uCP, uCR, uCU, uCF; uniform float uFoc;
uniform vec3 uUP; uniform mat3 uUR; uniform vec4 uUn; // the window unit: place, turn; x layers apart, y height of the bar, z in the wall (0/1), w glass turned to teal light
uniform vec4 uTa[2], uTb[2]; uniform vec2 uCut; // glass per side (0 right, 1 left): tint and heat, below and above the edge of the film that runs down
uniform vec2 uSlat; uniform ivec2 uPage; uniform vec4 uRow; // slats open; page of letters; how far each side is written (x,y) and its softness
uniform vec4 uTh[2]; uniform vec4 uEye[2]; uniform float uLens; // spheres of the heat view and of the eye coming back, per side
uniform sampler2D uGarden, uFloor, uPlant; uniform sampler2DArray uText;
layout(location=0) out vec4 oEye; layout(location=1) out vec4 oHot;
const float PI = 3.14159265; const float WX = ${WIN.x.toFixed(3)}, Y0 = ${WIN.y0.toFixed(3)}, Y1 = ${WIN.y1.toFixed(3)}, SU = ${SUN.toFixed(3)}; const vec3 RM = vec3(${ROOM.x.toFixed(2)}, ${ROOM.y.toFixed(2)}, ${ROOM.z.toFixed(2)});
const float WT = .24, GZ = -.12; const float SUNE = 46.; const float SKY = 3.4;
uvec4 pcg(uvec4 v){ v = v * 1664525u + 1013904223u; v.x += v.y*v.w; v.y += v.z*v.x; v.z += v.x*v.y; v.w += v.y*v.z; v ^= v >> 16u; v.x += v.y*v.w; v.y += v.z*v.x; v.z += v.x*v.y; v.w += v.y*v.z; return v; }
int gDim = 0;
vec2 rnd2(){ uvec4 h = pcg(uvec4(uvec2(gl_FragCoord.xy), uint(uFrame), uint(gDim))); gDim++; float i = float((uint(uS) * (2u * (h.z % 64u) + 1u) + h.w) % uint(uSpp)); return fract(vec2(h.xy) / 4294967296. + i * vec2(0.75487766625, 0.56984029100)); }
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
int side(float x){ return x > 0. ? 0 : 1; }
vec4 glass(float x, float y){ int i = side(x); return y > uCut[i] ? uTb[i] : uTa[i]; } // rgb tint, a heat
// ---- the unit: two half frames, two panes, the spacer between them, one bar ------------------------------------------------------
const vec2 UH = vec2(1.25, 1.2);
bool rbox(vec3 ro, vec3 iv, vec3 c, vec3 h, inout float t, inout vec3 n){ vec3 a = (c - ro) * iv, k = abs(iv) * h; vec3 t0 = a - k, t1 = a + k; float A = max(max(t0.x, t0.y), t0.z), B = min(min(t1.x, t1.y), t1.z); if (A > B || B < 0. || A < 1e-4 || A > t) return false; t = A; n = -sign(iv) * step(t0.yzx, t0) * step(t0.zxy, t0); return true; }
bool ring4(vec3 ro, vec3 iv, float z, float w, float d, vec2 h, inout float t, inout vec3 n){ bool a = false;
  a = rbox(ro, iv, vec3(0., h.y - w, z), vec3(h.x, w, d), t, n) || a; a = rbox(ro, iv, vec3(0., -h.y + w, z), vec3(h.x, w, d), t, n) || a; a = rbox(ro, iv, vec3(h.x - w, 0., z), vec3(w, h.y, d), t, n) || a; a = rbox(ro, iv, vec3(-h.x + w, 0., z), vec3(w, h.y, d), t, n) || a; return a; }
/** Nearest metal of the unit. kind 1 frame, 2 spacer. ro, rd in the unit's own space. */
int metal(vec3 ro, vec3 rd, inout float t, out vec3 n){ vec3 iv = 1. / rd; int k = 0; n = vec3(0.); float e = uUn.x; { vec3 a = -ro * iv, q = abs(iv) * vec3(UH + .01, .06 + e * 1.05); vec3 t0 = a - q, t1 = a + q; if (max(max(t0.x, t0.y), t0.z) > min(min(t1.x, t1.y), t1.z)) return 0; }
  if (ring4(ro, iv, .026 + e, .036, .026, UH, t, n)) k = 1; if (ring4(ro, iv, -.026 - e, .036, .026, UH, t, n)) k = 1; if (e > .004 && ring4(ro, iv, 0., .012, .009, UH - .06, t, n)) k = 2;
  if (uUn.y < 2.3) { if (rbox(ro, iv, vec3(0., uUn.y, .026 + e), vec3(.03, UH.y - .05, .028), t, n)) k = 1; if (rbox(ro, iv, vec3(0., uUn.y, -.026 - e), vec3(.03, UH.y - .05, .028), t, n)) k = 1; } return k; }
vec3 toU(vec3 p){ return (p - uUP) * uUR; } // the transpose: world to unit
/** What the panes of the unit do to a ray: tint and heat. Each pane carries the square root. */
vec4 panes(vec3 ro, vec3 rd, float tmax){ vec4 T = vec4(1.); for (int i = 0; i < 2; i++) { float z = (i == 0 ? .012 : -.012) + (i == 0 ? .4 : -.4) * uUn.x; float s = (z - ro.z) / rd.z; if (s < 1e-4 || s > tmax) continue; vec2 q = ro.xy + rd.xy * s; if (abs(q.x) < UH.x - .06 && abs(q.y) < UH.y - .06) T *= sqrt(glass(q.x, q.y + 1.55)); } return T; }
// ---- the sun -----------------------------------------------------------------------------------------------------------------------
float slatAt(float x, float y, float soft){ float o = uSlat[side(x)]; if (o > .995) return 1.; float s = abs(fract((y - Y0) / .15) - .5) * 2.; return smoothstep(o + soft, o - soft, s) * step(.004, o); }
float letters(float x, float y, float lod){ int i = side(x); int pg = uPage[i]; float v = (y - Y0) / (Y1 - Y0); if (pg < 0) return 0.; float a = lod < 0. ? texture(uText, vec3(x / (2. * WX) + .5, v, float(pg))).r : textureLod(uText, vec3(x / (2. * WX) + .5, v, float(pg)), lod).r; return a * smoothstep(uRow[i], uRow[i] - uRow.w, v); }
/** The sun as it arrives at p: rgb light, a heat. soft widens the sun. */
vec4 sun(vec3 p, vec2 u, float soft, float lod, bool ink){
  float r = sqrt(u.x) * soft, f = 2. * PI * u.y; vec3 L = vec3(r * cos(f), SU + r * sin(f), -1.);
  vec3 a = p + L * p.z, b = p + L * (p.z + WT); if (p.z < 0.) a = p; if (abs(a.x) > WX || abs(b.x) > WX || a.y < Y0 || b.y < Y0 || a.y > Y1 || b.y > Y1) return vec4(0.);
  vec3 q = p + L * (p.z - GZ); vec3 lo = toU(p + L * .002), ld = L * uUR; float t = 1e3; vec3 n; if (metal(lo, ld, t, n) > 0) return vec4(0.); vec4 T = panes(lo, ld, 1e3);
  float k = slatAt(q.x, q.y, .06); if (ink) { float m = letters(q.x, q.y, lod); T.rgb *= 1. - m * .985; T.a *= 1. - m * .75; } return T * k;
}
vec3 garden(vec3 ro, vec3 rd, float lod){ float s = (-7. - ro.z) / rd.z; vec2 q = (ro + rd * s).xy; vec2 uv = vec2(q.x / 10.5 + .5, 1. - (q.y + 3.6) / 10.5); vec3 c = textureLod(uGarden, clamp(uv, .003, .997), lod).rgb; return c * c * SKY + c * .4; }
vec3 tintAvg(float x, float y){ vec4 g = uUn.z > .5 ? glass(x, y) : vec4(1.); return g.rgb * mix(1., uSlat[side(x)], .97); }
/** Daylight from the window opening, one point of it. */
vec3 sky(vec3 p, vec3 n){ vec2 u = rnd2(); vec3 q = vec3((u.x * 2. - 1.) * WX, mix(Y0, Y1, u.y), GZ); vec3 d = q - p; float d2 = max(dot(d, d), .02); d /= sqrt(d2); float c = dot(n, d) * -d.z; if (dot(n, d) <= 0. || d.z >= 0.) return vec3(0.); return garden(p, d, 6.) * tintAvg(q.x, q.y) * c * (4. * WX * (Y1 - Y0) * .5) / (d2 + .12) / PI; }
/** The bright patch on the floor, as a lamp. */
vec3 patchLight(vec3 p, vec3 n){ vec2 u = rnd2(); float x = (u.x * 2. - 1.) * (WX - .07), y = mix(Y0 + .07, Y1 - .07, u.y); vec3 f = vec3(x, 0., y / SU + GZ); vec3 d = f - p; float d2 = max(dot(d, d), .06); d /= sqrt(d2); float c = dot(n, d) * -d.y; if (dot(n, d) <= 0. || c <= 0.) return vec3(0.);
  vec3 T = (uUn.z > .5 ? glass(x, y).rgb : vec3(1.)) * uSlat[side(x)] * (1. - letters(x, y, 5.)); float area = (2. * WX) * (Y1 - Y0) / SU; return T * SUNE * .643 * .5 / PI * c * area / d2 / PI * vec3(1., 1., .985); }
// ---- the room -----------------------------------------------------------------------------------------------------------------------
struct Hit { float t; int k; vec3 p, n, alb; float gloss; }; // k: 0 outside, 1 wall, 2 floor, 3 frame, 4 spacer, 5 plant, 6 slat, 7 reveal
vec3 hall(vec3 ro, vec3 rd, out vec3 n){ vec3 iv = 1. / rd; vec3 a = (vec3(-RM.x, 0., 0.) - ro) * iv, b = (vec3(RM.x, RM.y, RM.z) - ro) * iv; vec3 m = max(a, b); float t = min(m.x, min(m.y, m.z)); n = t == m.x ? vec3(-sign(rd.x), 0., 0.) : t == m.y ? vec3(0., -sign(rd.y), 0.) : vec3(0., 0., -sign(rd.z)); return vec3(t); }
bool plant(vec3 ro, vec3 rd, inout float t, out vec4 c){ const float PZ = .62, PX = -1.92, PH = 2.35, PW = 1.37; float s = (PZ - ro.z) / rd.z; c = vec4(0.); if (s < 1e-3 || s > t) return false; vec3 q = ro + rd * s; vec2 uv = vec2((q.x - PX) / PW + .5, 1. - q.y / PH); if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return false; c = textureLod(uPlant, uv, 0.); if (c.a < .5) return false; t = s; return true; }
Hit look(vec3 ro, vec3 rd, bool full, out vec4 T){
  Hit h; T = vec4(1.); vec3 n; h.gloss = 0.; bool in0 = ro.z > 0.; float t = in0 ? hall(ro, rd, n).x : 1e3; vec3 p = ro + rd * t; h.k = 1; h.alb = vec3(.80, .805, .81);
  if (in0 && n.z > .5 && abs(p.x) < WX && p.y > Y0 && p.y < Y1 || !in0) { // into the opening: its sides, then the garden
    vec3 iv = 1. / rd; vec3 b = (vec3(sign(rd.x) * WX, rd.y > 0. ? Y1 : Y0, -WT) - ro) * iv; float s = min(b.x, b.y); if (rd.z < 0. && b.z < s) { t = 1e3; h.k = 0; } else if (s > 0.) { t = s; h.k = 7; n = b.x < b.y ? vec3(-sign(rd.x), 0., 0.) : vec3(0., -sign(rd.y), 0.); h.alb = vec3(.82); }
  } else if (n.y > .5) { h.k = 2; vec3 c = texture(uFloor, p.xz / 2.6 + vec2(.5, .12)).rgb; h.alb = c * c * 1.05; h.gloss = 1.; }
  else if (n.y < -.5) h.alb = vec3(.86);
  if (uSlat.x < .995 || uSlat.y < .995) { float s = (-.035 - ro.z) / rd.z; if (s > 1e-3 && s < t) { vec3 q = ro + rd * s; if (abs(q.x) < WX && q.y > Y0 && q.y < Y1) { float o = uSlat[side(q.x)]; float v = fract((q.y - Y0) / .15); if (o < .995 && abs(v - .5) * 2. > o) { t = s; h.k = 6; float w = (v > .5 ? v - 1. : v) / max(1. - o, .05) * 2.; n = normalize(vec3(0., -.5 * w - .15, 1.) * -sign(rd.z)); h.alb = vec3(.62, .635, .65); h.gloss = .6; } } } }
  { vec3 lo = toU(ro), ld = rd * uUR; float s = t; vec3 m; int k = metal(lo, ld, s, m); T = panes(lo, ld, s); if (k > 0) { t = s; vec3 lp = lo + ld * s; h.k = k == 1 ? 3 : 4; h.alb = k == 1 ? vec3(.052, .056, .060) : vec3(.62, .64, .66); h.gloss = k == 1 ? .8 : 1.; n = uUR * m; } }
  if (full) { vec4 c; if (plant(ro, rd, t, c)) { h.k = 5; h.alb = c.rgb * c.rgb * 1.25; h.gloss = 0.; n = normalize(vec3(hash(floor(c.rg * 40.)) - .5, .75, .9)); } }
  h.t = t; h.p = ro + rd * t; h.n = n; return h;
}
void basis(vec3 n, out vec3 a, out vec3 b){ float s = n.z >= 0. ? 1. : -1.; float k = -1. / (s + n.z); float m = n.x * n.y * k; a = vec3(1. + s * n.x * n.x * k, s * m, -s * n.x); b = vec3(m, s + n.y * n.y * k, -n.y); }
vec3 cosDir(vec3 n, vec2 u){ vec3 a, b; basis(n, a, b); float r = sqrt(u.x), f = 2. * PI * u.y; return normalize(a * r * cos(f) + b * r * sin(f) + n * sqrt(max(0., 1. - u.x))); }
/** Light arriving at a surface, without the bounce. */
vec3 light(Hit h, bool direct){ vec3 o = h.p + h.n * .004; vec3 c = sky(o, h.n) + patchLight(o, h.n); float nl = dot(h.n, vec3(0., SU, -1.)) / 1.306; if (direct && nl > 0.) c += sun(o, rnd2(), .0055, -1., true).rgb * SUNE * nl / PI; return c; }
vec3 shade(vec3 ro, vec3 rd, Hit h){ // one glossy or one diffuse look further
  if (h.k == 0) return garden(ro, rd, .6);
  return h.alb * (light(h, true) + .09); }
vec3 eye(vec3 ro, vec3 rd, Hit h, vec4 T){
  vec3 c;
  if (h.k == 0) c = garden(ro, rd, 0.);
  else {
    vec3 E = light(h, true); vec4 t2; vec3 d = cosDir(h.n, rnd2()); vec3 o = h.p + h.n * .004; Hit g = look(o, d, false, t2); if (g.k > 0) E += t2.rgb * g.alb * (light(g, false) + .11); else E *= 1.;
    c = h.alb * E;
    if (h.gloss > 0.) { float nv = max(0., -dot(h.n, rd)); float F = (h.k == 2 ? .045 : .22) + (h.k == 2 ? .8 : .5) * pow(1. - nv, 5.); vec2 u = rnd2(); float ro2 = h.k == 2 ? .10 + .10 * noise(h.p.xz * 7.) : .16; vec3 r = reflect(rd, h.n); vec3 a, b; basis(r, a, b); float q = sqrt(u.x) * ro2, f = 2. * PI * u.y; r = normalize(r + a * q * cos(f) + b * q * sin(f)); if (dot(r, h.n) > 0.) { Hit m = look(o, r, true, t2); c = c * (1. - F) + F * t2.rgb * shade(o, r, m); } }
  }
  if (uUn.x > .004) for (int i = 0; i < 2; i++) { vec3 lo = toU(ro), ld = rd * uUR; float s = ((i == 0 ? .012 : -.012) + (i == 0 ? .4 : -.4) * uUn.x - lo.z) / ld.z; if (s < 1e-3 || s > h.t) continue; vec2 q = abs(lo.xy + ld.xy * s) - (UH - .06); float e = max(q.x, q.y); if (e < 0. && e > -.022) c = mix(c, vec3(.10, .86, .90) * .9, .8 * smoothstep(0., .02, uUn.x)); } // the cut edge of each pane
  // the glass also mirrors the room, and glows teal when it becomes the mark
  c *= T.rgb;
  { vec3 lo = toU(ro), ld = rd * uUR; float z = .012 + .4 * uUn.x; float s = (z - lo.z) / ld.z; if (s > 1e-3 && s < h.t) { vec2 q = lo.xy + ld.xy * s; if (abs(q.x) < UH.x - .06 && abs(q.y) < UH.y - .06) { vec3 nw = uUR * vec3(0., 0., -sign(ld.z)); vec3 r = reflect(rd, nw); vec3 o = ro + rd * s + nw * .004; vec4 t2; Hit m = look(o, r, true, t2); float F = .075 + .9 * pow(1. - abs(ld.z), 5.); c = c * (1. - F) + F * shade(o, r, m) * vec3(.94, 1., 1.) * (m.k == 0 && uUn.z > .5 ? 0. : 1.); } } }
  return c;
}
// ---- the heat camera ---------------------------------------------------------------------------------------------------------------
vec3 ramp(float t){ const vec3 a = vec3(.004, .055, .062), b = vec3(.0, .318, .361), c = vec3(.78, .92, .93), d = vec3(1., .33, .17), e = vec3(.80, .012, .022); t = clamp(t, 0., 1.); return t < .34 ? mix(a, b, t / .34) : t < .6 ? mix(b, c, (t - .34) / .26) : t < .8 ? mix(c, d, (t - .6) / .2) : mix(d, e, (t - .8) / .2); }
float hotOf(float g){ return clamp(.97 + (g - .27) * 5.2, .1, 1.); } // 27 % is red, 22 % is a pale rose
vec3 hot(vec3 ro, vec3 rd, Hit h, vec4 T){
  float t = .20; vec3 p = h.p; float sh = .80 + .20 * abs(dot(h.n, rd));
  vec3 lo = toU(ro), ld = rd * uUR; float s = (.012 + .4 * uUn.x - lo.z) / ld.z; vec2 q = lo.xy + ld.xy * s; bool pane = s > 1e-3 && s < h.t && abs(q.x) < UH.x - .06 && abs(q.y) < UH.y - .06;
  if (pane) { vec4 g = glass(q.x, q.y + 1.55); t = mix(.34, hotOf(g.a) * .74, .92) + .045 * q.y + .03 * (noise(q * 3.) - .5); sh = .95; }
  else if (h.k == 0) { t = 1.; }
  else if (h.k == 3) t = .50; else if (h.k == 4) t = .44; else if (h.k == 5) t = .13; else if (h.k == 6) t = .40; else if (h.k == 7) t = .42;
  else {
    t = h.k == 2 ? .21 : .17 + .02 * p.y; if (h.k == 1 && h.n.z > .5) t += .12 * exp(-length(max(abs(vec2(p.x, p.y - 1.55)) - vec2(WX, 1.2), 0.)) * 5.);
    vec4 v = sun(p + h.n * .004, rnd2(), .010, -1., true); if (h.k == 2) { int i = side(p.x); float g = glass(p.x, SU * p.z).a; vec2 e = max(abs(vec2(p.x, p.z - 1.725)) - vec2(WX - .07, 1.345), 0.); t += (hotOf(g) - .2) * .42 * exp(-length(e) * 3.2) * uSlat[i] * (1. - v.a / max(g, .01)) * step(.002, length(e)); t = mix(t, hotOf(g), clamp(v.a / max(g, .01), 0., 1.)); }
    t += .02 * (noise(p.xz * 9. + p.y * 7.) - .5); vec3 E = sky(p + h.n * .004, h.n); sh *= .74 + .34 * clamp(E.g / max(dot(tintAvg(0.5, 1.5), vec3(.33)), .05) * .5, 0., 1.); if (h.k == 2) sh *= .72 + .5 * texture(uFloor, p.xz / 2.6 + vec2(.5, .12)).g;
  }
  return ramp(t) * sh;
}
float inside(vec3 p, out float rim){ int i = side(p.x); float a = distance(p, uTh[i].xyz) - uTh[i].w, b = distance(p, uEye[i].xyz) - uEye[i].w; rim = 0.; if (uTh[i].w > .01) rim += exp(-pow(a / .035, 2.)) * (uTh[i].w > 20. ? 1. : smoothstep(9., 5., uTh[i].w)); if (uEye[i].w > .01) rim += exp(-pow(b / .035, 2.)) * smoothstep(9., 5., uEye[i].w); return a < 0. && uTh[i].w > .01 && !(b < 0. && uEye[i].w > .01) ? 1. : 0.; }
void main(){
  vec2 j = rnd2(); vec2 f = vec2(j.x < .5 ? sqrt(2. * j.x) - 1. : 1. - sqrt(2. - 2. * j.x), j.y < .5 ? sqrt(2. * j.y) - 1. : 1. - sqrt(2. - 2. * j.y)); vec2 q = (gl_FragCoord.xy + f * .8 - uRes * .5) / (uRes.x * .5);
  vec3 rd = normalize(uCF * uFoc + uCR * q.x + uCU * q.y); vec3 ro = uCP; vec4 T; Hit h = look(ro, rd, true, T);
  vec3 wp = h.k == 0 ? ro + rd * (GZ - ro.z) / rd.z : h.p; float rim; float m = inside(wp, rim);
  if (m > .5) { vec3 c = hot(ro, rd, h, T) + rim * vec3(.9, 1., 1.); oEye = vec4(0.); oHot = vec4(min(c, vec3(1.5)), 1.); }
  else { vec3 c = eye(ro, rd, h, T); if (!(c.x >= 0. && c.y >= 0. && c.z >= 0.)) c = vec3(0.); oEye = vec4(min(c, vec3(30.)), 1.); oHot = vec4(0.); if (rim > .01) { oHot = vec4(vec3(.85, 1., 1.) * rim, rim); oEye *= 1. - rim; } }
}`;

const DOWN = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; out vec4 o;
vec3 g(vec2 u){ vec4 a = textureLod(uT, u, 0.); vec3 c = uFirst > 0. ? a.rgb * uFirst : a.rgb; if (uFirst > 0.) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(.9, 2.4, m); c = min(c, vec3(6.)); } return c; }
void main(){ vec2 u = gl_FragCoord.xy * 2. * uPx; vec3 s = g(u) * .25; vec2 d = uPx * 1.6; for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) s += g(u + vec2(x, y) * d) * .1875; o = vec4(s, 1.); }`;
const UP = `#version 300 es
precision highp float; uniform sampler2D uT, uB; uniform vec2 uPx, uOut; uniform float uMix; out vec4 o;
void main(){ vec2 u = gl_FragCoord.xy * uOut; vec3 s = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += textureLod(uT, u + vec2(x, y) * uPx * 1.2, 0.).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.; o = vec4(textureLod(uB, u, 0.).rgb + s * uMix, 1.); }`;
const POST = `#version 300 es
precision highp float; uniform sampler2D uT, uHot, uBloom, uUi; uniform vec2 uRes; uniform float uExp, uN, uFrame; uniform vec4 uFade; out vec4 o;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 film(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main(){ ivec2 i = ivec2(gl_FragCoord.xy); vec2 u = gl_FragCoord.xy / uRes; vec4 e = texelFetch(uT, i, 0), k = texelFetch(uHot, i, 0); vec3 c = e.a > 0. ? e.rgb / e.a : vec3(0.); vec2 v = (u - .5) * vec2(.8, 1.); c *= 1. - dot(v, v) * .5; c = c * uExp + textureLod(uBloom, u, 0.).rgb * .05; c = srgb(film(c)); vec3 q = k.a > 0. ? srgb(clamp(k.rgb / k.a, 0., 1.)) : vec3(0.); float a = k.a / max(k.a + e.a, 1e-4); c = mix(c, q, a);
  c = mix(c, uFade.rgb, uFade.a); vec4 w = texelFetch(uUi, ivec2(i.x, int(uRes.y) - 1 - i.y), 0); c = c * (1. - w.a) + w.rgb; c += (h(gl_FragCoord.xy + uFrame * 17.3) + h(gl_FragCoord.xy * 1.7 + uFrame * 5.1) - 1.) * .008; o = vec4(c, 1.); }`;

const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(`cannot load ${src}`)); i.src = src; });

export class Stage {
  static async open(stage, W, H, pages) { const pics = await Promise.all(['garden.jpg', 'floor.jpg', 'plant.png'].map((n) => img(`assets/flow/${n}`))); return new Stage(stage, W, H, pages, pics); }
  constructor(stage, W, H, pages, pics) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.style.width = '1080px'; c.style.height = '1920px'; stage.appendChild(c); this.W = W; this.H = H;
    const g = this.g = c.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!g) throw new Error('no WebGL2'); for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear']) if (!g.getExtension(e)) throw new Error(`no ${e}`);
    const an = g.getExtension('EXT_texture_filter_anisotropic');
    const make = (fs) => { const p = g.createProgram(); for (const [ty, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, fs]]) { const h = g.createShader(ty); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = g.getUniformLocation(p, n); } return { p, u }; };
    this.trace = make(TRACE); this.down = make(DOWN); this.up = make(UP); this.post = make(POST); g.bindVertexArray(g.createVertexArray());
    const wrap = (ty, w) => { g.texParameteri(ty, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(ty, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(ty, g.TEXTURE_WRAP_S, w); g.texParameteri(ty, g.TEXTURE_WRAP_T, w); if (an) g.texParameterf(ty, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
    const pic = (im, w) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); wrap(g.TEXTURE_2D, w); return t; };
    this.tex = [pic(pics[0], g.CLAMP_TO_EDGE), pic(pics[1], g.REPEAT), pic(pics[2], g.CLAMP_TO_EDGE)];
    this.text = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, this.text); const [pw, ph] = [pages[0].width, pages[0].height]; g.texStorage3D(g.TEXTURE_2D_ARRAY, 11, g.R8, pw, ph, pages.length); pages.forEach((q, i) => g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, pw, ph, 1, g.RED, g.UNSIGNED_BYTE, q)); g.generateMipmap(g.TEXTURE_2D_ARRAY); wrap(g.TEXTURE_2D_ARRAY, g.CLAMP_TO_EDGE);
    const tgt = (w, h, inf = g.RGBA16F) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, inf, w, h); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    this.a = tgt(W, H, g.RGBA32F); this.b = tgt(W, H, g.RGBA32F); g.bindFramebuffer(g.FRAMEBUFFER, this.a.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, this.b.t, 0); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
    this.chain = []; for (let w = W, h = H, i = 0; i < 6; i++) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); this.chain.push([tgt(w, h), tgt(w, h)]); }
    this.ui = document.createElement('canvas'); this.ui.width = W; this.ui.height = H; this.uiT = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.uiT); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, W, H); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
    const e = g.getError(); if (e) throw new Error(`gl error ${e}`);
  }
  bind(loc, unit, t, ty) { const g = this.g; g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(ty || g.TEXTURE_2D, t); g.uniform1i(loc, unit); }
  /** states: the moments of the shutter. per: samples for each of them. paint(ctx): the flat layer (small print, the end card). */
  draw(states, per, frame, paint) {
    const g = this.g, u = this.trace.u, tri = () => g.drawArrays(g.TRIANGLES, 0, 3); const total = states.length * per; const last = states[states.length - 1];
    const x = this.ui.getContext('2d'); x.setTransform(this.W / 1080, 0, 0, this.W / 1080, 0, 0); x.clearRect(0, 0, 1080, 1920); paint(x); g.bindTexture(g.TEXTURE_2D, this.uiT); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, this.ui); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.bindFramebuffer(g.FRAMEBUFFER, this.a.f); g.viewport(0, 0, this.W, this.H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    if (last.fade[3] < 0.999) {
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.useProgram(this.trace.p); this.bind(u.uGarden, 0, this.tex[0]); this.bind(u.uFloor, 1, this.tex[1]); this.bind(u.uPlant, 2, this.tex[2]); this.bind(u.uText, 3, this.text, g.TEXTURE_2D_ARRAY); g.uniform2f(u.uRes, this.W, this.H); g.uniform1i(u.uSpp, total); g.uniform1f(u.uFrame, frame);
      states.forEach((s, j) => {
        const c = s.cam; g.uniform3fv(u.uCP, c.p); g.uniform3fv(u.uCR, c.r); g.uniform3fv(u.uCU, c.u); g.uniform3fv(u.uCF, c.f); g.uniform1f(u.uFoc, c.foc); g.uniform3fv(u.uUP, s.unit.p); g.uniformMatrix3fv(u.uUR, false, s.unit.m); g.uniform4fv(u.uUn, s.unit.k);
        g.uniform4fv(u.uTa, s.ta.flat()); g.uniform4fv(u.uTb, s.tb.flat()); g.uniform2fv(u.uCut, s.cut); g.uniform2fv(u.uSlat, s.slat); g.uniform2iv(u.uPage, s.page); g.uniform4fv(u.uRow, [...s.row, 0, 0.05]); g.uniform4fv(u.uTh, s.th.flat()); g.uniform4fv(u.uEye, s.eye.flat());
        for (let k = 0; k < per; k++) { g.uniform1i(u.uS, k * states.length + j); tri(); } g.flush();
      });
      g.disable(g.BLEND);
    }
    g.useProgram(this.down.p); let src = this.a; this.chain.forEach(([a], i) => { g.bindFramebuffer(g.FRAMEBUFFER, a.f); g.viewport(0, 0, a.w, a.h); this.bind(this.down.u.uT, 0, src.t); g.uniform2f(this.down.u.uPx, 1 / src.w, 1 / src.h); g.uniform1f(this.down.u.uFirst, i ? 0 : last.exp / total); tri(); src = a; });
    g.useProgram(this.up.p); let low = this.chain.at(-1)[0]; for (let i = this.chain.length - 2; i >= 0; i--) { const [a, z] = this.chain[i]; g.bindFramebuffer(g.FRAMEBUFFER, z.f); g.viewport(0, 0, z.w, z.h); this.bind(this.up.u.uT, 0, low.t); this.bind(this.up.u.uB, 1, a.t); g.uniform2f(this.up.u.uPx, 1 / low.w, 1 / low.h); g.uniform2f(this.up.u.uOut, 1 / z.w, 1 / z.h); g.uniform1f(this.up.u.uMix, 0.85); tri(); low = z; }
    const q = this.post.u; g.useProgram(this.post.p); g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.W, this.H); this.bind(q.uT, 0, this.a.t); this.bind(q.uHot, 1, this.b.t); this.bind(q.uBloom, 2, low.t); this.bind(q.uUi, 3, this.uiT); g.uniform2f(q.uRes, this.W, this.H); g.uniform1f(q.uExp, last.exp); g.uniform1f(q.uFrame, frame % 97); g.uniform4fv(q.uFade, last.fade); tri();
    const e = g.getError(); if (e) throw new Error(`gl error ${e} at frame ${frame}`);
  }
}
