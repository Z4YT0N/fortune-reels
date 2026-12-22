// All GLSL. Camera space everywhere: x right, y up, z = distance ahead. Depth is logarithmic: one buffer holds 10 m and 40 000 km.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
const VCOM = `${HEAD}uniform vec4 uView; out float vW;
vec4 proj(vec3 p){ vW = p.z; return vec4(p.x/uView.x + uView.z*p.z, p.y/uView.y + uView.w*p.z, p.z - 0.02, p.z); }
`;
const FCOM = `${HEAD}in float vW; out vec4 o;
void zed(){ gl_FragDepth = log2(1. + max(vW, 0.)*200.)/26.; }
vec3 L(vec3 c){ return pow(c, vec3(2.2)); }
const vec3 INK = vec3(.00605,.00699,.00802), PAPER = vec3(.871,.879,.888), GREEN = vec3(.0,.708,.0331), DEEP = vec3(.0,.1441,.0409);
uniform float uPx; // pixels of this render per pixel of the full film
/** An anti-aliased line of w film pixels at every whole number of f; it fades out where lines would melt together. */
float ln(float f, float w){ float g = max(fwidth(f), 1e-7); float d = abs(fract(f - .5) - .5)/g; float q = w*.5*uPx; return (1. - smoothstep(q - .5, q + .5, d))*(1. - smoothstep(.16, .42, g*w*uPx)); }
float ln0(float f, float w){ float g = max(fwidth(f), 1e-7); float q = w*.5*uPx; return 1. - smoothstep(q - .5, q + .5, abs(f)/g); }
/** The same with a slope known in advance (change of f per pixel): smoother than fwidth on relief. */
float lg(float f, float g, float w){ g = max(g, 1e-7); float d = abs(fract(f - .5) - .5)/g; float q = w*.5*uPx; return (1. - smoothstep(q - .5, q + .5, d))*(1. - smoothstep(.16, .42, g*w*uPx)); }
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6. - 15.) + 10.); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
`;
const RELIEF = `
uniform sampler2D uReg, uWor; const float PI = 3.14159265;
vec4 bw(float a){ float a2 = a*a, a3 = a2*a; return vec4(1. - 3.*a + 3.*a2 - a3, 4. - 6.*a2 + 3.*a3, 1. + 3.*a + 3.*a2 - 3.*a3, a3)/6.; }
float bic(sampler2D t, vec2 uv, float l){ vec2 sz = vec2(textureSize(t, int(l))); vec2 p = uv*sz - .5; vec2 i = floor(p), f = p - i; vec4 x = bw(f.x), y = bw(f.y); vec2 gx = vec2(x.x + x.y, x.z + x.w), gy = vec2(y.x + y.y, y.z + y.w); vec2 hx = vec2(x.y/gx.x - .5, x.w/gx.y + 1.5) + i.x, hy = vec2(y.y/gy.x - .5, y.w/gy.y + 1.5) + i.y;
  return gy.x*(gx.x*textureLod(t, vec2(hx.x, hy.x)/sz, l).r + gx.y*textureLod(t, vec2(hx.y, hy.x)/sz, l).r) + gy.y*(gx.x*textureLod(t, vec2(hx.x, hy.y)/sz, l).r + gx.y*textureLod(t, vec2(hx.y, hy.y)/sz, l).r); }
float tri(sampler2D t, vec2 uv, float l){ float a = clamp(floor(l), 0., 5.); float f = clamp(l - a, 0., 1.); float h = bic(t, uv, a); return f > .01 ? mix(h, bic(t, uv, a + 1.), f) : h; }
/** Height in metres; px = size of the wanted detail in km. */
float metres(vec3 P, float px){ float la = asin(clamp(P.z, -1., 1.))/PI*180., lo = atan(P.y, P.x)/PI*180.; vec2 r = vec2(lo/48., (la - 10.)/38.); vec2 e = min(r, 1. - r)*vec2(48., 38.); float k = smoothstep(.2, 1.6, min(e.x, e.y));
  float a = k > 0. ? tri(uReg, r, max(0., log2(px/3.7))) : 0.; float b = k < 1. ? tri(uWor, vec2(fract(lo/360. + 1.), (la + 90.)/180.), max(0., log2(px/22.))) : 0.; return mix(b, a, k); }
float drawn(float h){ return h < 0. ? -.62*pow(-h, .6) : .16*pow(h, .6); }
`;
export const terrain = [`${VCOM}${RELIEF}
in vec2 a; uniform vec3 uG, uE, uN; uniform float uH, uS0, uS1, uFlat; uniform mat3 uM; out vec3 vP; out vec3 vC; out float vD;
void main(){ float s = a.x < 0. ? 0. : uS0*exp(a.x*log(uS1/uS0)); float d = s/6371.; vec3 dir = uE*sin(a.y) + uN*cos(a.y); vec3 P = uG*cos(d) + dir*sin(d); float h = uFlat > .5 ? 0. : drawn(metres(P, max(4.5, s*.07)));
  float sh = sin(d*.5); vec3 l = vec3(sin(a.y)*(6371. + h)*sin(d), cos(a.y)*(6371. + h)*sin(d), h*cos(d) - 2.*6371.*sh*sh - uH); vC = uM*l; vP = P; vD = d; gl_Position = proj(vC); }`,
`${FCOM}${RELIEF}
in vec3 vP; in vec3 vC; in float vD; uniform vec3 uG, uE, uN; uniform mat3 uM; uniform float uDay, uFog, uLines, uH, uT, uFlat, uAlpha, uUnder; uniform vec3 uFogC, uRef, uRE, uRN; uniform vec4 uL[8]; uniform vec4 uRip; uniform vec4 uBurst;
void main(){ zed(); vec3 P = normalize(vP); float dist = length(vC); float px = dist*uView2(); float fog = 1. - exp(-pow(dist*uFog, 1.35));
  vec2 q = vec2(dot(P - uRef, uRE), dot(P - uRef, uRN))*6371.;
  if (uFlat > .5) { // the surface of the water, seen from both sides
    float t = uT; float n = vn(q*.16 + t*.35) + .5*vn(q*.37 - t*.5 + 7.); float r = length(q - uRip.xy); float w = uRip.z > 0. ? sin(r*1.5 - uRip.z*15.)*exp(-pow((r - uRip.z*16.)/7., 2.))*uRip.w : 0.; float f = n*3.6 + w*1.6; float a1 = ln(f, 2.4); float near = exp(-dist/mix(70., 140., uUnder));
    vec3 c = mix(INK*1.7, vec3(.42,.47,.48), a1*near); float al = mix(.62, .5, uUnder)*uAlpha; al = max(al*(.35 + .65*near), a1*near*.85*uAlpha); float rg = 0.; if (uRip.z > 0.) for (int k = 0; k < 6; k++) { float Rk = uRip.z*58. - float(k)*2.6; if (Rk > 0.) rg += ln0(r - Rk, 7. - float(k)*.8)*exp(-float(k)*.3)*min(1., uRip.w*.6); } rg = min(rg, 1.); c = mix(c, vec3(.80,.90,.84), rg); al = max(al, rg*uAlpha); o = vec4(mix(c, uFogC, fog)*al, al); return; }
  vec3 Ee = normalize(vec3(-P.y, P.x, 0.)), Nn = cross(P, Ee); vec3 jx = dFdx(vP)*6371., jy = dFdy(vP)*6371.; vec2 qx = vec2(dot(jx, Ee), dot(jx, Nn)), qy = vec2(dot(jy, Ee), dot(jy, Nn)); float foot = max(px, min(length(qx) + length(qy), px*7.)*.6);
  float m = metres(P, foot*1.1); float D = drawn(m); float k = max(foot*1.2, 2.0); float me = metres(normalize(P + Ee*k/6371.), foot*1.1), mn = metres(normalize(P + Nn*k/6371.), foot*1.1); vec2 gm = vec2(me - m, mn - m)/k, g = vec2(drawn(me) - D, drawn(mn) - D)/k; vec3 nn = normalize(vec3(-g*.8, 1.)); float sun = max(0., dot(nn, normalize(vec3(-.55, .62, .62))));
  float sm = length(vec2(dot(gm, qx), dot(gm, qy))) + 1e-5, sd = length(vec2(dot(g, qx), dot(g, qy)))/uStep; float land = smoothstep(-.7, .7, m/sm); float f = D/uStep; float a1 = lg(f, sd, uDay > .5 ? 1.7 : 2.0), a5 = lg(f/5., sd/5., 3.0), a25 = lg(f/25., sd/25., 3.0); float cw = (uDay > .5 ? 4.2 : 3.6)*.5*uPx; float coast = 1. - smoothstep(cw - .5, cw + .5, abs(m)/sm);
  vec3 c; if (uDay < .5) { float wall = 1. - smoothstep(.8, 1.9, length(g))*smoothstep(18., 60., dist); a1 *= wall; a5 *= wall; a25 *= wall; coast *= 1. - uUnder*smoothstep(12., 45., dist); float deep = clamp(-D/60., 0., 1.); vec3 base = mix(vec3(.0165,.0190,.0205), vec3(.0065,.0074,.0084), deep); base = mix(base, vec3(.030,.0345,.0365), land); c = base*(.35 + 1.25*sun); float lit = .45 + .8*sun; c = mix(c, vec3(.20,.225,.235)*lit, a1*.8*uLines); c = mix(c, vec3(.52,.57,.59)*lit, a5*.9*uLines); c = mix(c, vec3(.52,.57,.59)*lit, a25*.9*uLines); c = mix(c, vec3(.72,.76,.78), coast*uLines);
    vec3 nc = normalize(uM*vec3(dot(nn.x*Ee + nn.y*Nn + nn.z*P, uE), dot(nn.x*Ee + nn.y*Nn + nn.z*P, uN), dot(nn.x*Ee + nn.y*Nn + nn.z*P, uG))); vec3 gl = vec3(0.); for (int i = 0; i < 8; i++) { vec3 v = uL[i].xyz - vC; float d2 = dot(v, v); gl += GREEN*uL[i].w*max(.15, dot(nc, v)/sqrt(d2 + .01))*(16./(16. + d2)); } c += gl*(.035 + .9*a1*uLines + 1.5*a5*uLines);
    float rim = pow(1. - max(0., dot(normalize(vec3(dot(P, uE), dot(P, uN), dot(P, uG))*mat3(1.)), vec3(0., 0., 1.))), 1.); c += vec3(.10,.115,.12)*smoothstep(.80, 1., sin(vD))*smoothstep(20000., 30000., uH); }
  else { vec3 sea = mix(vec3(.80,.812,.825), vec3(.56,.585,.605), clamp(-D/75., 0., 1.)); c = mix(sea, PAPER, land)*(.80 + .30*sun); c = min(c, vec3(.93)); vec3 dry = PAPER; c = mix(dry, c, uLines); float w = uLines; c = mix(c, vec3(.36,.39,.41), a1*.42*w); c = mix(c, vec3(.22,.245,.26), a5*.62*w); c = mix(c, vec3(.22,.245,.26), a25*.6*w); c = mix(c, INK, coast*w); }
  o = vec4(mix(c, uFogC, fog), 1.); }`.replace('uView2()', 'uPix').replace('uniform float uDay,', 'uniform float uPix, uStep, uDay,')];

export const mesh = [`${VCOM}
in vec3 p; in vec3 n; in vec2 l; uniform mat3 uM; uniform vec3 uP, uK; uniform vec2 uSwim; out vec3 vN; out vec3 vC; out vec2 vL; out vec3 vO;
void main(){ vec3 q = p; vec3 nn = n; if (uSwim.y > 0.) { float a = smoothstep(-.9, 1.1, q.x); float w = uSwim.y*(.12 + a*a); float ph = q.x*2.6 - uSwim.x; q.z += w*sin(ph); float s = w*2.6*cos(ph); nn = normalize(vec3(n.x - s*n.z, n.y, n.z)); } vO = q; vN = uM*(nn/uK); vC = uP + uM*(q*uK); vL = l; gl_Position = proj(vC); }`,
`${FCOM}
in vec3 vN; in vec3 vC; in vec2 vL; in vec3 vO; uniform vec3 uCol, uLin, uFogC; uniform float uW, uGlow, uFog, uGlass, uWire, uUp, uCut, uHair; uniform mat3 uM;
// the scales of a hair, drawn per pixel so that their free edges stay smooth: how far behind its edge a point is (0..1.4)
float scaleOf(float u, float z){ float k0 = floor(z/.62); for (int i = -1; i <= 2; i++) { float k = k0 + float(i); float e = (k + 1.)*.62; float am[4] = float[4](.17, .11, .055, .03); float m[4] = float[4](5., 9., 17., 31.); for (int j = 0; j < 4; j++) e += .775*am[j]*sin(6.2831853*(u*m[j] + fract(m[j]*.75487767 + k*.56984029))); if (z <= e) return (e - z)/.62; } return 1.; }
void main(){ zed(); vec3 n = normalize(vN); vec3 v = normalize(-vC); float edge = 0.; float shade = 1.; if (uHair > .5) { float u = atan(vO.y, vO.x)/6.2831853; float d = scaleOf(u, -vO.z); float w = max(fwidth(vO.z)/.62, 1e-4); edge = 1. - smoothstep(w*uW*.6, w*(uW*.6 + 1.), d); shade = mix(1.12, .50, smoothstep(.05, 1.25, d)); n = normalize(uM*normalize(vec3(vO.xy, -.16))); } if (dot(n, v) < 0. && uGlass < .5) n = -n; float key = max(0., dot(n, normalize(vec3(-.5, .75, -.55)))); float fil = max(0., dot(n, normalize(vec3(.8, .1, -.4)))); float rim = pow(1. - abs(dot(n, v)), 3.); float dist = length(vC);
  float a = uHair > .5 ? edge : max(ln(vL.x, uW), ln(vL.y, uW)); if (uWire > .5 && a < .02) discard; vec3 c = shade*uCol*(.16 + 1.15*key + .3*fil) + vec3(.55,.6,.62)*rim*.42; c = mix(c, uLin*(.35 + .85*key + .25*fil), a*.92); c += GREEN*uGlow*(max(0., -n.y*.8 + .25))*(.35 + a);
  float al = uWire > .5 ? a : 1.; if (uGlass > .5) { al = clamp(.03 + .9*pow(1. - abs(dot(n, v)), 2.8), 0., .85); c = vec3(.34,.42,.41) + vec3(.6)*pow(max(0., dot(reflect(-v, n), normalize(vec3(-.4, .8, -.5)))), 24.); }
  float fog = 1. - exp(-pow(dist*uFog, 1.35)); c = mix(c, uFogC, fog); o = vec4(c*al, al); }`];

// a ribbon already turned to the camera by js/gl.js: position, across (-1..1), along, half width in km
export const ribbon = [`${VCOM}in vec4 a; in vec2 c; out vec2 vU; out float vA; void main(){ vU = c; vA = a.w; gl_Position = proj(a.xyz); }`,
`${FCOM}in vec2 vU; in float vA; uniform float uMode, uFlow, uFog, uAmp, uInk; uniform vec4 uPk[8];
void main(){ zed(); float x = clamp(vU.x, -1., 1.); float fade = exp(-pow(vW*uFog*.55, 1.2)); 
  if (uMode > .5) { float g = pow(1. - abs(x), 2.4); float al = 0.; o = vec4(GREEN*g*.13*uAmp*fade, 0.); return; }
  if (uInk > .5) { float e = smoothstep(1., .72, abs(x)); vec3 c = mix(GREEN*.86, GREEN*1.05, smoothstep(.9, .1, abs(x + .2))); o = vec4(c, 1.)*e; return; }
  float n = sqrt(max(0., 1. - x*x)); vec3 c = mix(DEEP*.9, GREEN*1.15, pow(n, 1.6)); c += vec3(.75, 1.05, .8)*exp(-pow((x + .32)/.16, 2.))*.55; float p = 0.; for (int i = 0; i < 8; i++) p += uPk[i].y*exp(-pow((vU.y - uPk[i].x)/max(uPk[i].z, .01), 2.)); c += vec3(.8, 1.5, .85)*p*1.6; float e = smoothstep(1., .8, abs(x)); o = vec4(c*fade*e, e*fade); }`];

export const word = [`${VCOM}in vec2 a; uniform vec3 uP, uR, uU, uN; uniform vec2 uS; uniform float uDeep, uCount; out vec2 vT; out float vI; out vec3 vC;
void main(){ float k = uCount > 1. ? 1. - float(gl_InstanceID)/(uCount - 1.) : 0.; vI = k; vC = uP + uR*a.x*uS.x + uU*a.y*uS.y + uN*uDeep*k; vT = vec2(a.x*.5 + .5, .5 - a.y*.5); gl_Position = proj(vC); }`,
`${FCOM}in vec2 vT; in float vI; in vec3 vC; uniform sampler2D uT; uniform float uA, uHalo, uInk, uFog, uFront; uniform vec3 uFogC;
void main(){ vec4 t = texture(uT, vT); if (uHalo > .5) { float a = smoothstep(.02, .75, t.g)*uA*uHalo*.0 + clamp(t.g*1.5, 0., 1.)*uA*.74; if (a < .004) discard; gl_FragDepth = log2(1. + max(vW, 0.)*200.)/26.; vec3 c = uInk > .5 ? PAPER : INK*.8; o = vec4(c*a, a); return; }
  float a = smoothstep(.32, .68, t.r); a = mix(t.r, a, .5)*uA; if (a < .004) discard; zed(); vec3 f = uInk > .5 ? INK : vec3(.91,.925,.93); vec3 s = uInk > .5 ? mix(vec3(.20,.225,.235), vec3(.42,.45,.47), vI) : mix(vec3(.17,.195,.205), vec3(.035,.041,.044), vI); vec3 c = vI < .001 ? f : s; float fog = 1. - exp(-pow(length(vC)*uFog*.6, 1.35)); c = mix(c, uFogC, fog); o = vec4(c*a, a); }`];

export const dust = [`${VCOM}in vec4 a; in vec2 c; uniform vec3 uX, uY, uZ; uniform float uS, uDt, uSize, uPxk; uniform vec2 uBox; out float vA; out vec2 vU;
void main(){ float along = mod(a.z*uBox.y - uS, uBox.y) - uBox.y*.12; vec3 q = uX*(a.x - .5)*uBox.x + uY*(a.y - .5)*uBox.x*.7 + uZ*along; vec3 q2 = q - uZ*uDt; vec2 s1 = q.xy/max(q.z, .05), s2 = q2.xy/max(q2.z, .05); vec2 d = s1 - s2; float L = length(d); vec2 t = L > 1e-6 ? d/L : vec2(1., 0.); vec2 nn = vec2(-t.y, t.x); vec3 m = c.x > 0. ? q : q2; float w = max(uSize*(.5 + a.w), m.z*uPxk*1.3); m.xy += (nn*c.y + t*c.x)*w; vA = smoothstep(uBox.y*.85, uBox.y*.3, along)*smoothstep(.15, 1.4, min(q.z, q2.z))*(.35 + .65*a.w)*min(1., w*2.2/(w + L*m.z)); vU = c; gl_Position = proj(m); if (min(q.z, q2.z) < .1) gl_Position = vec4(2., 2., 2., 1.); }`,
`${FCOM}in float vA; in vec2 vU; uniform float uAmp; void main(){ zed(); float r = 1. - smoothstep(.5, 1., abs(vU.y)); o = vec4(vec3(.62,.68,.68)*vA*r*uAmp, 0.); }`];

// the glass round the camera
export const tube = [`${VCOM}in vec2 a; uniform vec3 uX, uY, uZ, uO; uniform float uR; out vec3 vT; void main(){ float z = a.y < 0. ? a.y*3. : exp(a.y*7.) - 1.; vec3 q = uO + (uX*cos(a.x) + uY*sin(a.x))*uR + uZ*z*uR; vT = vec3(cos(a.x), sin(a.x), z); gl_Position = proj(q); }`,
`${FCOM}in vec3 vT; uniform float uAmp, uGo, uCore, uFl;
void main(){ zed(); float an = atan(vT.y, vT.x)/6.2831853 + .5; float z = vT.z; float s = 0.; for (int k = 0; k < 3; k++) { float N = 34. + float(k)*26.; float id = floor(an*N); float h = h21(vec2(id, float(k)*7.3)); float x = fract(an*N) - .5; float f = fract((z*(.028 + .03*h) + uGo*(.05 + .045*h)) + h*9.); float w = exp(-pow(x/.16, 2.)); s += w*smoothstep(.0, .06, f)*smoothstep(.62, .06, f)*step(.45, h); }
  float far = smoothstep(2., 60., z); float fz = smoothstep(420., 60., z)*smoothstep(-1.5, 1.5, z); float ring = ln(z*.09 + uGo*.13, 3.)*.35; vec3 c = mix(GREEN*.75, vec3(.62, 1., .7), s*.35)*s; vec3 add = (c*.75 + GREEN*ring*.5)*uAmp*fz;
  vec3 solid = mix(DEEP*.34, GREEN*1.25, pow(clamp(log(z + 1.)/6., 0., 1.), 2.1)) ; float al = uCore; o = vec4(solid*al + add*(1. + uCore*.7) + vec3(.7, 1.1, .75)*uCore*smoothstep(150., 500., z), al); }`];

export const flat = [`${HEAD}in vec2 a; out vec2 v; void main(){ v = a; gl_Position = vec4(a, .9999, 1.); }`,
`${HEAD}in vec2 v; out vec4 o; uniform vec4 uView; uniform mat3 uC; uniform vec3 uG; uniform float uMode, uDay, uH, uLid, uStreak, uUnder, uGlowUp, uPx; uniform vec3 uFogC; uniform vec2 uSc;
float h31(vec3 p){ p = fract(p*vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y)*p.z); }
const vec3 INK = vec3(.00605,.00699,.00802), PAPER = vec3(.871,.879,.888), GREEN = vec3(.0,.708,.0331);
void main(){ if (uMode < .5) { gl_FragDepth = 1.; vec3 d = normalize(uC*vec3(v*uView.xy, 1.)); float up = dot(d, uG); vec3 c = uFogC; if (uDay < .5) { if (uUnder > .5) { c = uFogC*(1. + .9*smoothstep(.0, .9, up)); c += (vec3(.5,.56,.56)*uGlowUp)*smoothstep(.1, 1., up); } else { c = INK*mix(.62, 1.1, clamp(.5 + .5*up, 0., 1.)); vec3 q = d*150.; vec3 i = floor(q); float h = h31(i); vec3 f = fract(q) - .5; c += vec3(.55)*step(.993, h)*smoothstep(.16, .02, length(f - .5*(vec3(h31(i + 3.), h31(i + 5.), h31(i + 9.)) - .5)))*smoothstep(400., 3000., uH); } } o = vec4(c, 1.); return; }
  // the eyelids of the person watching
  gl_FragDepth = 0.; float x = v.x; float open = 1. - uLid; float yu = mix(-.06, 1.32, open) - x*x*.30*open - .02*x*x, yl = mix(-.06, -1.22, open) + x*x*.20*open + .0*x; float e = .004; float a = max(smoothstep(yu - e, yu + e, v.y), 1. - smoothstep(yl - e, yl + e, v.y)); float du = v.y - yu, dl = yl - v.y; float l = 0.; float dd = max(du, dl); for (int i = 1; i < 5; i++) l += (1. - smoothstep(.0012, .0028, abs(dd - .035*float(i)*float(i))))*(.5/float(i)); vec3 c = INK*1.15 + vec3(.20,.22,.23)*l*open;
  float s = uStreak; if (s > 0. && s < 1.) { float hx = s < .5 ? mix(1.3, -1.3, s*2.) : mix(-1.3, 1.3, s*2. - 1.); float b = exp(-abs(v.y + .06 + .02*x*x)*140.); float dir = s < .5 ? 1. : -1.; float tl = (x - hx)*dir; c += (GREEN*1.6 + vec3(.5))*b*smoothstep(-.02, .02, tl)*exp(-tl*1.6); }
  o = vec4(c*a, a); }`];

export const line2 = [`${HEAD}in vec4 a; in vec2 b; uniform vec4 uView; uniform float uAsp; out vec2 vU; out vec2 vM; void main(){ vU = vec2(a.z, a.w); vM = b; gl_Position = vec4(a.x/uAsp + uView.z, a.y + uView.w, -.9, 1.); }`,
`${HEAD}in vec2 vU; in vec2 vM; out vec4 o; uniform sampler2D uMark; uniform vec3 uCol, uPulse; const vec3 GREEN = vec3(.0,.708,.0331);
void main(){ gl_FragDepth = 0.; float e = smoothstep(1., .9, abs(vU.x)); float m = texture(uMark, vM).a*step(abs(vM.x - .5), .499)*step(abs(vM.y - .5), .499); float w = vM.x > -5. ? m : e; vec3 c = uCol; o = vec4(c*w, w); if (uPulse.z > .5) { float p = exp(-pow((vU.y - uPulse.x)/uPulse.y, 2.)); o = vec4(mix(GREEN, vec3(.0,.144,.041), 0.)*0. + mix(uCol, vec3(.006,.05,.02), p)*w, w); } }`];

export const sprite = [`${HEAD}in vec2 a; uniform vec4 uBox, uUv, uView; uniform float uAsp; out vec2 vT; void main(){ vec2 k = a*.5 + .5; vT = vec2(mix(uUv.x, uUv.z, k.x), mix(uUv.w, uUv.y, k.y)); vec2 p = uBox.xy + a*uBox.zw; gl_Position = vec4(p.x/uAsp + uView.z, p.y + uView.w, -.95, 1.); }`,
`${HEAD}in vec2 vT; out vec4 o; uniform sampler2D uT; uniform float uA; void main(){ gl_FragDepth = 0.; float a = texture(uT, vT).a*uA; o = vec4(vec3(.00605,.00699,.00802)*a, a); }`];

const FS = `${HEAD}in vec2 v; out vec4 o; uniform sampler2D uT; `; const QUAD = `${HEAD}in vec2 a; out vec2 v; void main(){ v = a*.5 + .5; gl_Position = vec4(a, 0., 1.); }`;
export const add = [QUAD, `${FS}void main(){ o = texelFetch(uT, ivec2(gl_FragCoord.xy), 0); }`];
export const blur = [QUAD, `${FS}uniform vec2 uD; uniform float uThr, uGain; void main(){ vec3 c = vec3(0.); float s = 0.; for (int i = -7; i <= 7; i++) { float w = exp(-float(i*i)/18.); vec3 q = texture(uT, v + uD*float(i)).rgb*uGain; if (uThr > 0.) q = max(vec3(0.), q - uThr); c += q*w; s += w; } o = vec4(c/s, 1.); }`];
export const post = [QUAD, `${FS}uniform sampler2D uB1, uB2; uniform float uGain, uVig, uBloom, uSeed; float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
void main(){ vec3 c = texture(uT, v).rgb*uGain; c += (texture(uB1, v).rgb*.55 + texture(uB2, v).rgb*.75)*uBloom; vec2 d = v - .5; c *= 1. - uVig*smoothstep(.25, .95, length(d*vec2(.9, 1.15))*1.2); c = c/(1. + max(vec3(0.), c - .8)*.55); c = clamp(c, 0., 1.); c = mix(12.92*c, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); o = vec4(c + (h(gl_FragCoord.xy + uSeed) - .5)/255., 1.); }`];
