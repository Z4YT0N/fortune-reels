// Everything the graphics card runs. One lighting recipe for all materials: a large soft key light with a shadow map,
// a studio of light boxes for the reflections, a little light from below. Softness comes from averaging many samples.
export const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 uVP, uLVP; uniform vec3 uEye, uL; uniform float uKey, uAmb, uPy, uFold, uBias; uniform vec3 uBg;`;
export const LIGHT = `
uniform sampler2DShadow uSh; out vec4 o;
float shade(vec3 p, vec3 n){ vec4 q = uLVP * vec4(p + n * uBias, 1.); vec3 s = q.xyz * .5 + .5; if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1. || s.z > 1.) return 1.; return texture(uSh, s); }
float box(vec2 q, vec2 c, vec2 h, float r){ vec2 d = smoothstep(h + r, h - r, abs(q - c)); return d.x * d.y; }
vec3 env(vec3 r, float ro){ float s = .06 + ro * .9; vec3 c = mix(vec3(.010), vec3(.030, .033, .036), smoothstep(-.1, 1., r.y)); if (r.y > .02) { vec2 q = r.xz / (r.y + .12); c += 2.6 * box(q, vec2(-.75, .25), vec2(.42, 1.6), s) + 1.1 * box(q, vec2(.95, -.2), vec2(.10, 1.9), s) + .5 * box(q, vec2(.2, -2.2), vec2(1.6, .35), s); } return c; }
vec3 lit(vec3 p, vec3 n, vec3 alb, float ro, float f0, float ao, float sh){
  vec3 v = normalize(uEye - p); float nl = max(dot(n, uL), 0.); vec3 amb = mix(vec3(.30, .32, .34), vec3(1.), n.y * .5 + .5) * uAmb * ao; vec3 c = alb * (uKey * nl * sh + amb);
  vec3 r = reflect(-v, n); float F = f0 + (1. - f0) * pow(1. - max(dot(n, v), 0.), 5.) * (1. - ro * .7); c += F * env(r, ro) * mix(ao, 1., .25) * mix(sh, 1., .55);
  vec3 h = normalize(v + uL); float a = ro * ro + .02; float d = a / (3.1416 * pow(max(dot(n, h), 0.) * max(dot(n, h), 0.) * (a - 1.) + 1., 2.)); c += min(d, 12.) * F * nl * sh * uKey * .35; return c; }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`;
export const CARS = `
uniform vec4 uCarA[22], uCarB[22]; // x, z, heading (cos, sin) | brake light, nose dive, height scale, headlight
void traffic(vec3 p, out float ao, out vec3 glow){ ao = 1.; glow = vec3(0.); for (int i = 0; i < 22; i++) { vec4 a = uCarA[i], b = uCarB[i]; vec2 d = p.xz - a.xy; float far = 1. - smoothstep(110., 255., dot(d, d)); if (far <= 0. || b.z < .02) continue; vec2 q = vec2(d.x * a.z + d.y * a.w, -d.x * a.w + d.y * a.z);
  vec2 e = abs(q) - vec2(2.15, .86) + .45; float s = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .45; ao *= 1. - .82 * b.z * exp(-max(s + .12, 0.) * 2.1);
  float k = -q.x - 2.2; if (b.x > .004) { float w = .95 + .30 * max(k, 0.); glow += vec3(1.) * b.x * smoothstep(-.35, .35, k) * exp(-max(k, 0.) * .42) * exp(-q.y * q.y / (w * w)) * 1.15; }
  k = q.x - 2.2; if (b.w > .004) { float w = .8 + .34 * max(k, 0.); glow += vec3(.55, 1., .62) * b.w * smoothstep(-.3, .8, k) * exp(-max(k, 0.) * .16) * exp(-q.y * q.y / (w * w)) * .75 * far; } } }`;

export const CAR_VS = `${COMMON}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aW; uniform vec4 uCarA[22], uCarB[22], uPaint[22]; uniform float uShadowPass; out vec3 vL, vW, vN, vM; out float vWh; flat out int vI;
void main(){ vec4 a = uCarA[gl_InstanceID], b = uCarB[gl_InstanceID]; vec3 p = aP, n = aN; vI = gl_InstanceID; vL = p; vM = n; vWh = aW; if (aW < .5) { float t = b.y; p = vec3(p.x * cos(t) + (p.y - .4) * sin(t), (p.y - .4) * cos(t) - p.x * sin(t) + .4, p.z); n = vec3(n.x * cos(t) + n.y * sin(t), n.y * cos(t) - n.x * sin(t), n.z); }
  p.y *= b.z; n = normalize(vec3(n.x, n.y / max(b.z, .05), n.z)); vec3 w = vec3(p.x * a.z - p.z * a.w + a.x, p.y + uPy + uPaint[gl_InstanceID].w, p.x * a.w + p.z * a.z + a.y); vN = vec3(n.x * a.z - n.z * a.w, n.y, n.x * a.w + n.z * a.z); vW = w; gl_Position = (uShadowPass > .5 ? uLVP : uVP) * vec4(w, 1.); if (b.z < .02) gl_Position = vec4(2., 2., 2., 1.); }`;
export const CAR_FS = `${COMMON}${LIGHT}
in vec3 vL, vW, vN, vM; in float vWh; flat in int vI; uniform vec4 uCarB[22]; uniform vec4 uPaint[22]; uniform float uFlat;
void main(){ vec3 n = normalize(vN), p = vL; vec4 b = uCarB[vI]; float sh = shade(vW, n); float ao = mix(.35, 1., smoothstep(0., .75, p.y)); vec3 alb = uPaint[vI].rgb; float ro = .16, f0 = .055; vec3 em = vec3(0.);
  if (vWh > .5) { alb = vec3(.012); ro = .6; f0 = .03; float r = length(vec2(p.x - (p.x > 0. ? 1.42 : -1.44), p.y - .37)); if (r < .25) { alb = vec3(.30); ro = .35; f0 = .25; } }
  else {
    float az = abs(p.z); vec2 e = vec2((p.x + .52) / 1.02, p.z / .60); float roof = step(pow(abs(e.x), 5.) + pow(abs(e.y), 5.), 1.) * step(1.2, p.y); float belt = .985 + .03 * smoothstep(-.4, -1.9, p.x);
    if (p.y > belt && roof < .5) { alb = vec3(.006, .007, .008); ro = .05; f0 = .07; }
    float hi = step(abs(p.x + 1.68), .055) * step(az, .56) * step(1.0, p.y); float tail = step(p.x, -2.02) * step(.70, p.y) * step(p.y, .845); float line = max(hi, tail);
    if (line > .5) { alb = vec3(.05); em = vec3(1.) * (.05 + 9. * b.x); }
    float nose = step(2.0, p.x) * step(.60, p.y) * step(p.y, .69) * step(.30, az); if (nose > .5) { alb = vec3(.2); em = vec3(.7, 1., .75) * (.03 + 6. * b.w); }
    if (abs(p.y - .60) < .012 && p.x < 2. && az > .5) alb *= .5; }
  vec3 c = lit(vW, n, alb, ro, f0, ao, sh) + em; o = vec4(mix(c, uPaint[vI].rgb, uFlat), 1.); }`;

export const CORD_VS = `${COMMON}
layout(location=0) in vec3 aC; layout(location=1) in vec3 aO; layout(location=2) in vec4 aD; uniform vec2 uRad; uniform float uShadowPass, uHS; out vec3 vW, vN; out vec4 vD; out float vT;
void main(){ vec3 w = vec3(aC.x, aC.z * uHS * uFold - .62 * uFold, aC.y) + vec3(aO.x * uRad.x, aO.y * uRad.y * max(uFold, .12), aO.z * uRad.x); vW = w; vN = aO; vD = aD; vT = aC.z; gl_Position = (uShadowPass > .5 ? uLVP : uVP) * vec4(w, 1.); }`;
export const CORD_FS = `${COMMON}${LIGHT}
in vec3 vW, vN; in vec4 vD; in float vT; uniform float uNow, uDeep, uLen, uHeat, uGhost, uRnd, uTj;
void main(){ if (vT > uNow || (vD.z > 20.5 && vT < uTj)) discard; if (uGhost > 0. && fract(uRnd + h21(vec2(vD.z, 3.7))) < uGhost * .93 * (1. - smoothstep(.015, .10, vD.x))) discard; vec3 n = normalize(vN); float d = uPy - vW.y; float sh = shade(vW, n); float ao = mix(1., .16, smoothstep(0., 9., d)) ; ao = mix(ao, 1., clamp(1. - uDeep, 0., 1.) * .6); float heat = vD.x, calm = vD.y, g = step(20.5, vD.z);
  vec3 alb = mix(vec3(.060, .066, .071), vec3(.006, .26, .055), calm * .75); alb = mix(alb, vec3(0., .55, .08), g * calm); vec3 em = vec3(1.0, 1.0, .98) * mix(pow(heat, 1.25) * 1.15, smoothstep(.01, .22, heat) * 1.25, uGhost) * uHeat + vec3(0., .72, .05) * g * calm * .55 + vec3(0., .35, .05) * calm * (1. - g) * .10;
  float fade = mix(1., exp(-max(d - 1., 0.) * .030), uDeep);
  vec3 c = lit(vW, n, alb, .42, .05, ao, sh); o = vec4(mix(uBg * .5, c, mix(1., fade, .85)) + em * fade, 1.); }`;

export const SLAB_VS = `${COMMON}
layout(location=0) in vec2 aP; uniform float uY, uR, uShadowPass; out vec3 vW; void main(){ vW = vec3(aP.x * uR, uY, aP.y * uR); gl_Position = (uShadowPass > .5 ? uLVP : uVP) * vec4(vW, 1.); }`;
export const SLAB_FS = `${COMMON}${LIGHT}${CARS}
in vec3 vW; uniform sampler2D uMark; uniform float uR, uUp, uFlood, uFloodS, uFloodB, uLen, uFlat, uGate, uGateS, uGlow, uBand; uniform vec3 uGreen;
void main(){ vec4 m = texture(uMark, vW.xz / (2. * uR) + .5); if (m.r > 0. || step(.5, m.g) != uBand) discard; vec3 n = vec3(0., uUp, 0.); if (uUp < 0.) { o = vec4(vec3(.004), 1.); return; }
  float e = -m.r; float ao; vec3 glow; traffic(vW, ao, glow); float sh = shade(vW, n); float grit = h21(floor(vW.xz * 26.)) * .5 + vn(vW.xz * 7.) * .5; float worn = vn(vW.xz * .35);
  vec3 alb = vec3(.0175, .0195, .0215) * (.80 + .34 * grit) * (.88 + .22 * worn); float line = smoothstep(.50, .54, e) * smoothstep(.76, .72, e); alb = mix(alb, vec3(.66) * (.9 + .15 * grit), line * .94);
  float rim = smoothstep(.16, .0, e); vec3 nn = normalize(n + vec3(grit - .5, 0., vn(vW.zx * 9.) - .5) * .05); float ro = mix(.52, .40, worn);
  float s = atan(m.a, m.b) / 6.2831853 * uLen; vec3 em = vec3(0.);
  if (m.g < .5) { float d = abs(mod(s - uGateS + uLen * .5, uLen) - uLen * .5); float g = smoothstep(.20, .16, d) * step(.76, e); alb = mix(alb, vec3(.6), g * step(.001, uGate)); em += vec3(1.) * g * max(uGate - .02, 0.) * 2.2; }
  vec3 c = lit(vW, nn, alb, ro, .014, ao, sh * mix(1., ao, .5)) + glow * (alb * 6. + .10) * uGlow + rim * vec3(.05, .055, .06) + em;
  float f = m.g < .5 ? abs(mod(s - uFloodS + uLen * .5, uLen) - uLen * .5) : abs(m.g - 1. - uFloodB) + 6.; float k = smoothstep(uFlood, uFlood - 1.2, f); float edge = smoothstep(uFlood - 7., uFlood, f) * k * (1. - uFlat); c = mix(c, uGreen * mix(mix(.55, 1., sh) , 1., uFlat) + vec3(.5, .8, .5) * edge * .9, k); o = vec4(c, 1.); }`;
export const SLAB_SH = `${COMMON} in vec3 vW; uniform sampler2D uMark; uniform float uR, uBand; out vec4 o; void main(){ vec4 m = texture(uMark, vW.xz / (2. * uR) + .5); if (m.r > 0. || step(.5, m.g) != uBand) discard; o = vec4(1.); }`;
export const SIDE_VS = `${COMMON}
layout(location=0) in vec4 aP; layout(location=1) in float aV; uniform float uTop, uBot, uShadowPass; out vec3 vW, vN; void main(){ vW = vec3(aP.x, mix(uBot, uTop, aV), aP.y); vN = vec3(aP.z, 0., aP.w); gl_Position = (uShadowPass > .5 ? uLVP : uVP) * vec4(vW, 1.); }`;
export const SIDE_FS = `${COMMON}${LIGHT}
in vec3 vW, vN; uniform float uTop, uRib, uDeep, uFloodF; uniform vec3 uGreen; void main(){ vec3 n = normalize(vN); float d = uTop - vW.y; float sh = shade(vW, n); vec3 alb = vec3(.055, .060, .064); float ro = .5;
  if (uRib > .5) { float k = fract(vW.y / 1.13); n = normalize(n + vec3(0., (k - .5) * 1.1, 0.)); alb *= .55 + .45 * smoothstep(0., .18, k) * smoothstep(1., .82, k); }
  float lip = smoothstep(.10, .0, d); vec3 c = lit(vW, n, alb, ro, .04, 1., sh) + lip * vec3(.16); c = mix(c, uGreen * .45 * (.5 + .5 * sh), uFloodF); if (uRib > .5) c = mix(uBg * .5, c, exp(-max(d, 0.) * .03 * uDeep)); o = vec4(c, 1.); }`;
export const GROUND_VS = SLAB_VS;
export const GROUND_FS = `${COMMON}${LIGHT}
in vec3 vW; uniform float uFlat; void main(){ vec3 n = vec3(0., 1., 0.); float sh = shade(vW, n); float r = length(vW.xz); float pool = exp(-r * r / 9000.); vec3 c = vec3(.016, .0175, .019) * (uKey * uL.y * sh * .9 + uAmb) * pool; o = vec4(mix(uBg + c * .8 * pool, uBg, uFlat), 1.); }`;

export const TEXT_VS = `${COMMON}
layout(location=0) in vec2 aP; uniform vec3 uO, uU, uV, uN; uniform float uThick, uLayers, uShadowPass; out vec2 vT; out vec3 vW; out float vK; void main(){ float k = uLayers > 1. ? float(gl_InstanceID) / (uLayers - 1.) : 1.; vK = k; vT = aP; vW = uO + uU * aP.x + uV * aP.y + uN * uThick * (k - 1.); gl_Position = (uShadowPass > .5 ? uLVP : uVP) * vec4(vW, 1.); }`;
export const TEXT_FS = `${COMMON}${LIGHT}
in vec2 vT; in vec3 vW; in float vK; uniform sampler2D uTex; uniform vec3 uN, uCol; uniform float uEm, uShadowPass, uKeepCol; uniform vec4 uSlice, uWipe, uRaw; // slice: cut positions in the word and on the quad | wipe: from, to, softness, use lamp | raw: none
float cut(float u, vec4 s){ return u < s.z ? u / s.z * s.x : u > s.w ? s.y + (u - s.w) / (1. - s.w) * (1. - s.y) : mix(s.x, s.y, (u - s.z) / (s.w - s.z)); }
void main(){ float u = uSlice.w > 0. ? cut(vT.x, uSlice) : vT.x; vec4 t = texture(uTex, vec2(u, vT.y)); if (t.a < .5) discard; if (vT.x < uWipe.x || vT.x > uWipe.y || vT.y < uWipe.z || vT.y > uWipe.w) discard; if (uShadowPass > .5) { o = vec4(1.); return; }
  vec3 col = uKeepCol > .5 ? pow(t.rgb / max(t.a, .01), vec3(2.2)) : uCol; float top = step(.999, vK); vec3 n = normalize(uN); float sh = shade(vW, n); vec3 c = top > .5 ? col * mix(uKey * max(dot(n, uL), 0.) * sh * .5 + uAmb * .8, 1., uEm) : col * mix(.06, .34, vK * vK); o = vec4(c, 1.); }`;
export const PLANK_VS = `${COMMON}
layout(location=0) in vec4 aP; uniform float uShadowPass, uThick, uLayers, uY; out vec3 vW; out vec2 vQ; out float vK; void main(){ float k = float(gl_InstanceID) / max(uLayers - 1., 1.); vK = k; vQ = aP.zw; vW = vec3(aP.x, uY + uThick * (k - 1.), aP.y); gl_Position = (uShadowPass > .5 ? uLVP : uVP) * vec4(vW, 1.); }`;
export const PLANK_FS = `${COMMON}${LIGHT}${CARS}
in vec3 vW; in vec2 vQ; in float vK; uniform vec2 uSpan; uniform vec3 uGreen; uniform float uShadowPass, uWide; void main(){ float a = vQ.x - uSpan.x, z = uSpan.y - vQ.x; vec2 e = vec2(min(a, z), uWide - abs(vQ.y)); float r = .9; vec2 q = max(r - e, 0.); if (min(e.x, e.y) < 0. || length(q) > r) discard; if (uShadowPass > .5) { o = vec4(1.); return; }
  vec3 n = vec3(0., 1., 0.); float ao; vec3 glow; traffic(vW, ao, glow); float sh = shade(vW, n); float ch = abs(fract(vQ.x / 3.2 - abs(vQ.y) * .30) - .5); float mk = smoothstep(.13, .10, ch) * step(abs(vQ.y), .95); vec3 alb = uGreen * .52 * mix(1., .5, mk); vec3 c = vK > .999 ? lit(vW, n, alb, .4, .05, ao, sh * mix(1., ao, .6)) + alb * .22 * ao + glow * alb * .7 : uGreen * .12; o = vec4(c, 1.); }`;

// a line of text on the wall: a thin skin over the ropes that the rising road uncovers
export const BAND_VS = `${COMMON}
layout(location=0) in vec3 aP; layout(location=1) in float aV; uniform float uY0, uY1; out vec2 vT; out vec3 vW; void main(){ vT = vec2(aP.z, aV); vW = vec3(aP.x, mix(uY0, uY1, aV) * uFold, aP.y); gl_Position = uVP * vec4(vW, 1.); }`;
export const BAND_FS = `${COMMON}
in vec2 vT; in vec3 vW; uniform sampler2D uTex; uniform vec3 uCol; uniform float uRnd; out vec4 o; void main(){ if (vW.y > uPy - .7) discard; if (texture(uTex, vT).a > .5) { o = vec4(uCol, 1.); return; } float halo = clamp(textureLod(uTex, vT, 5.).a * 1.7, 0., 1.) * .82; if (fract(uRnd + fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.99, 78.23))) * 43758.5)) > halo) discard; o = vec4(.006, .012, .009, 1.); } // a soft dark ground keeps the letters readable over the stripes`;
export const FULL_VS = `#version 300 es
void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`;
const F = (body) => `#version 300 es
precision highp float; uniform sampler2D uT, uB; uniform vec2 uPx, uOut, uRes; uniform float uFirst, uMix, uN, uFrame, uBloom, uVig; out vec4 o; ${body}`;
export const COPY_FS = F('void main(){ vec3 c = texelFetch(uT, ivec2(gl_FragCoord.xy), 0).rgb; o = vec4(min(c * uN, vec3(14.)), 1.); }');
export const DOWN_FS = F('vec3 g(vec2 u){ vec3 c = textureLod(uT, u, 0.).rgb; if (uFirst > .5) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(.8, 2.4, m); c = min(c, vec3(8.)); } return c; } void main(){ vec2 u = gl_FragCoord.xy * 2. * uPx; vec3 s = g(u) * .25; vec2 d = uPx * 1.6; for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) s += g(u + vec2(x, y) * d) * .1875; o = vec4(s, 1.); }');
export const UP_FS = F('void main(){ vec2 u = gl_FragCoord.xy * uOut; vec3 s = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += textureLod(uT, u + vec2(x, y) * uPx * 1.2, 0.).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.; o = vec4(textureLod(uB, u, 0.).rgb + s * uMix, 1.); }');
// Tone: straight up to 0.72 so the brand's colours arrive exactly, a soft shoulder above it.
export const POST_FS = F(`float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 tone(vec3 x){ vec3 s = .72 + .28 * (1. - exp(-(x - .72) / .28 * .8)); return mix(x, s, step(.72, x)); }
void main(){ vec2 u = gl_FragCoord.xy / uRes; vec3 c = texelFetch(uT, ivec2(gl_FragCoord.xy), 0).rgb; c += textureLod(uB, u, 0.).rgb * uBloom; vec2 v = (u - .5) * vec2(.85, 1.); c *= 1. - dot(v, v) * .55 * uVig; c = tone(max(c, 0.)); c = mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (h(gl_FragCoord.xy + uFrame * 17.3) + h(gl_FragCoord.xy * 1.7 + uFrame * 5.1) - 1.) * .010; o = vec4(c, 1.); }`);
