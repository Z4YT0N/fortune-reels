// All GLSL. One light direction per sub-sample; soft shadows, soft light, depth of field and motion blur come from adding 48 of them.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
#define PI 3.14159265
`;
/** World = frame widths around the still point; X right, Y away, Z up. */
const CAMERA = `
uniform float uS; uniform vec2 uRot; uniform vec3 uOff; uniform vec2 uTilt; uniform vec2 uJit; uniform vec2 uLens; uniform vec3 uL; uniform int uPass; uniform vec2 uShake;
const float D = 1.75; const vec2 SC = vec2(0.0, 0.62); const vec2 SH = vec2(1.45, 1.85);
vec2 turn(vec2 p){ return vec2(uRot.x*p.x - uRot.y*p.y, uRot.y*p.x + uRot.x*p.y); }
vec3 world(vec3 p){ return vec3(turn(p.xy)*uS, p.z*uS) + uOff; }
vec3 wdir(vec3 n){ return vec3(turn(n.xy), n.z); }
vec4 project(vec3 P){
  if(uPass==1){ vec2 q = P.xy - uL.xy/uL.z*P.z; return vec4((q-SC)/SH, (1.4-P.z)/2.4, 1.0); }
  float d = P.y*uTilt.y - P.z*uTilt.x + D; vec2 v = vec2(P.x, P.y*uTilt.x + P.z*uTilt.y) + uShake + uLens*(d-D)/D;
  const float n = 0.12, f = 14.0; return vec4(2.0*D*v.x + uJit.x*d, 1.125*D*v.y + (uJit.y-0.052)*d, ((f+n)*d - 2.0*f*n)/(f-n), d);
}
const vec4 GONE = vec4(3.0,3.0,3.0,1.0);
float spr(float t, float f, float z){ if(t<=0.0) return 0.0; float w = 6.2831853*f; float wd = w*sqrt(1.0-z*z); return 1.0 - exp(-z*w*t)*(cos(wd*t) + z*w/wd*sin(wd*t)); }
float sat(float x){ return clamp(x,0.0,1.0); }
`;
const SHADE = `
uniform sampler2DShadow uShadow; uniform vec3 uL; uniform float uKey; uniform vec2 uTilt; uniform int uPass; uniform float uDark;
const float D = 1.75; const vec2 SC = vec2(0.0, 0.62); const vec2 SH = vec2(1.45, 1.85);
const vec3 GREEN = vec3(0.0, 0.708, 0.033); const vec3 DEEP = vec3(0.0, 0.144, 0.04); const vec3 BG = vec3(0.006, 0.007, 0.008);
float sat(float x){ return clamp(x,0.0,1.0); }
float h1(vec3 p){ uvec3 q = uvec3(ivec3(floor(p)) + 4096); uint h = q.x*374761393u ^ q.y*668265263u ^ q.z*1274126177u; h = (h^(h>>13))*1274126177u; h ^= h>>16; return float(h & 0xffffffu)/16777216.0; }
float lit(vec3 P, vec3 N){ vec3 p = P + N*0.0035; vec2 q = (p.xy - uL.xy/uL.z*p.z - SC)/SH; if(abs(q.x)>1.0||abs(q.y)>1.0) return 1.0; return texture(uShadow, vec3(q*0.5+0.5, (1.4-p.z)/2.4*0.5+0.5 - 0.0006)); }
vec3 eye(vec3 P){ return normalize(vec3(0.0, -D*uTilt.y, D*uTilt.x) - P); }
// light that arrives, for a sample that is either the key light or one direction of the sky; both halves are doubled
float light(vec3 P, vec3 N){ float n = dot(N,uL); if(n<=0.0) return 0.0; float v = lit(P,N); return uKey>0.5 ? 2.0*1.75*n*v : 2.0*0.24*min(n/uL.z,2.0)*v; }
float gloss(vec3 P, vec3 N, float pw){ if(uKey<0.5) return 0.0; vec3 H = normalize(uL+eye(P)); return pow(max(dot(N,H),0.0),pw)*lit(P,N)*(pw+8.0)*0.04; }
// a studio over the scene: one long soft box and a horizon
float studio(vec3 R){ float a = smoothstep(0.16,0.42,R.x*0.55+R.y*0.75)*smoothstep(0.92,0.62,R.x*0.55+R.y*0.75)*smoothstep(0.1,0.5,R.z); float c = smoothstep(-0.32,-0.52,R.x)*smoothstep(0.2,0.6,R.z)*0.35; return a + c + 0.05*sat(R.z); }
vec3 haze(vec3 c, vec3 P){ float f = smoothstep(0.75,2.5,P.y+0.35*abs(P.x)); return mix(c, BG*1.4, f*0.93); }
`;

// ---- buildings ---------------------------------------------------------------------------------------------------------------------------
export const CELL_VS = `${HEAD}${CAMERA}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 a0; layout(location=3) in vec4 a1; layout(location=4) in vec4 a2; layout(location=5) in vec4 a3;
uniform float uBorn, uOut, uFlat, uReal, uLevel; const float CLAP = 0.2, W = 0.395;
out vec3 vP; out vec3 vN; out vec3 vLoc; flat out vec4 vI; flat out vec4 vS; out vec2 vC; flat out float vSide;
void main(){
  vSide = abs(aN.x); float me = step(7.5,a1.w); float kin = a1.w - 8.0*me; vec2 o = a0.xy, h = a0.zw, c = a2.xy; float z0 = a1.x, z1 = a1.y; float age = 9.0;
  bool house = kin<1.5; gl_Position = GONE; vP = vN = vLoc = vec3(0); vI = vS = vec4(0); vC = vec2(0);
  if(uBorn<50.0){ // the block becomes one tower
    age = uBorn - a3.y; if(uReal<0.5){ if(age<0.0 && kin!=3.0) return; } float g = spr(age, 2.7, 0.42);
    if(house && (uReal<0.5 || me<0.5)){ float base = uReal>0.5 ? 0.004 : 0.055; z0 = z0>0.001 ? mix(base,z0,g) : z0; z1 = mix(base,z1,g); float m = uReal>0.5 ? 1.0 : smoothstep(0.02,0.2,age); if(z0<0.03||m>0.99){ o *= m; h = mix(vec2(W),h,m); } }
  }
  if(uOut>-1.0 && kin!=3.0){ // the 64 clap together
    float q = uOut - a3.z; if(q>0.0) return; float e = sat((q+CLAP)/CLAP); float wind = sat((q+CLAP+0.16)/0.16)*(1.0-e); e = e*e*e; float k = mix(1.0+0.035*wind*wind, 0.89, e);
    c = a2.zw + (c-a2.zw)*k; float grow = mix(1.0,1.127,e); if(house){ o *= grow; h *= grow; z1 = min(z1, mix(3.0,a3.w,e)); z1 = z1<a3.w && z0<0.001 ? mix(z1,a3.w,e*e) : z1; z0 = min(z0,z1); } else if(kin==4.0) h *= 1.0-e;
  }
  if(uFlat>0.0){ float q = sat(uFlat*11.0 - length(c)*0.03); z1 *= 1.0-q*q; z0 *= 1.0-q*q; if(q>=1.0) return; }
  vec3 p = vec3(o + aP.xy*h, mix(z0,z1,aP.z)); vLoc = vec3(p.xy, p.z); vC = c + p.xy; vP = world(vec3(vC, p.z)); vN = wdir(aN);
  vI = vec4(a1.z, kin, me, a3.x); vS = vec4(h, z1, age); gl_Position = project(vP);
  if(kin==3.0) vLoc = vec3(aP.xy*h, 0.0);
}`;
export const CELL_FS = `${HEAD}${SHADE}
in vec3 vP; in vec3 vN; in vec3 vLoc; flat in vec4 vI; flat in vec4 vS; in vec2 vC; flat in float vSide; uniform float uReal, uLevel, uGlow, uHush, uS, uRoof; out vec4 o;
void main(){
  if(uPass==1){ o = vec4(0); return; }
  float shade = vI.x*uRoof, kin = vI.y, me = vI.z, seed = vI.w*977.0; vec3 N = normalize(vN); float px = length(fwidth(vC));
  vec3 alb = vec3(shade); vec3 em = vec3(0);
  if(kin<1.5){
    if(N.z>0.5){ // roof: a low wall around it, a slightly rough skin
      vec2 r = vLoc.xy; float n = h1(vec3(floor(r*22.0)+100.0,seed)); alb *= 0.86 + 0.2*n;
      if(me>0.5){ vec2 m = abs(fract(r*48.0/0.6)-0.5)*0.6; float w = 0.008 + 0.0*px; float a = 1.0-smoothstep(0.12,0.5,px*48.0/0.6); float g = smoothstep(0.3-w*2.2,0.3-w,max(m.x,m.y)); alb = vec3(shade)*(1.0 - 0.4*g*a)*(0.94+0.1*h1(vec3(floor(r*80.0)+500.0,3.0))); }
    } else {
      float side = vSide; float u = side>0.5 ? vLoc.y : vLoc.x; float fl = vLoc.z/0.058; float co = (u+4.0)/0.052; vec2 f = fract(vec2(co,fl)); vec2 id = floor(vec2(co,fl));
      float a = 1.0-smoothstep(0.35,1.3,px/0.05); float win = smoothstep(0.17,0.23,f.x)*smoothstep(0.83,0.77,f.x)*smoothstep(0.24,0.3,f.y)*smoothstep(0.8,0.74,f.y);
      float r = h1(vec3(id + vec2(0.0,side*40.0+7.0), seed)); float on = step(1.0-mix(0.3,0.62,me), r); float b = 0.25+1.25*h1(vec3(id.yx+31.0,seed+5.0));
      float born = smoothstep(id.y*0.035,id.y*0.035+0.08,vS.w-0.06); float mean = mix(0.3,0.62,me)*0.33*0.85;
      float w = mix(mean, win*on*b, a)*born; vec3 tint = mix(vec3(1.0,0.97,0.92), GREEN*1.6+0.02, me); em += tint*w*mix(1.9,2.6,me)*step(0.03,vS.z-0.03)*uHush;
      alb *= mix(0.78, 1.0-0.7*win, a); alb *= 0.9; em += vec3(0.05)*exp(-vLoc.z*11.0)*uHush; // the street lights the walls from below
    }
    float hit = exp(-max(vS.w,0.0)/0.13)*step(vS.w,2.0)*step(0.0,vS.w)*(1.0-uReal); em += mix(vec3(1.0),GREEN*2.0,me)*hit*0.32*(N.z>0.5?1.0:0.5)*(uRoof<0.99 && me<0.5 ? 0.3 : 1.0);
  } else if(kin<2.5){ alb *= 0.9+0.2*h1(vec3(floor(vC*18.0)+900.0,2.0)); }
  else if(kin<3.5){ vec2 g = vC; alb = vec3(0.013)*(0.9+0.2*h1(vec3(floor(g*30.0)+3000.0,1.0))); em += vec3(0.002)*uHush; }
  else { alb = vec3(0.55); em += vec3(0.05)*uHush; }
  vec3 c = alb*(light(vP,N)+0.05) + em; o = vec4(haze(c,vP)*uDark,1);
}`;

// ---- the chip's floor: roads while it is a city, the floor plan once it is flat -------------------------------------------------------------
export const DIE_VS = `${HEAD}${CAMERA}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 a0; layout(location=3) in vec4 a1; uniform float uFlat; out vec3 vP; out vec3 vN; out vec2 vC; flat out vec3 vI; out float vQ; flat out vec4 vEdge;
void main(){ float q = sat(uFlat*11.0 - length(a0.xy)*0.03); vec2 lo = vec2(-0.5) + vec2(a0.z,a1.y)*q, hi = vec2(0.5) - vec2(a0.w,a1.x)*q; vec2 p = a0.xy + mix(lo,hi,aP.xy*0.5+0.5);
  float z = mix(-0.35, 0.012*q, aP.z); vC = p; vP = world(vec3(p,z)); vN = wdir(aN); vI = vec3(a1.z,a1.w,0.0); vQ = q; vEdge = vec4(a0.z,a0.w,a1.x,a1.y); gl_Position = project(vP); }`;
export const DIE_FS = `${HEAD}${SHADE}
in vec3 vP; in vec3 vN; in vec2 vC; flat in vec3 vI; in float vQ; flat in vec4 vEdge; uniform float uFlat, uS; uniform vec2 uRot; out vec4 o;
void main(){ if(uPass==1){ o = vec4(0); return; } vec3 N = normalize(vN); float n = vI.y; vec2 g = vC + 60.0; vec3 road = vec3(0.013);
  float big = h1(vec3(floor(g*2.0),n)); float mid = h1(vec3(floor(g*vec2(4.0,8.0)),n+3.0)); float fine = h1(vec3(floor(g*24.0),n+9.0)); float k = mod(n,3.0);
  float wires = k<0.5 ? step(0.5,fract(g.x*6.0)) : k<1.5 ? step(0.5,fract(g.y*6.0)) : step(0.35,fract(g.x*4.0))*step(0.35,fract(g.y*4.0));
  float hue = h1(vec3(n*7.0+1.0,3.0,5.0)); float s = vI.x*(0.70 + 0.22*big + 0.14*mid + 0.05*fine + 0.22*wires); vec3 alb = mix(road, s*s*0.95*mix(vec3(1.0),vec3(0.42,1.0,0.62),0.75*step(0.55,hue)), vQ);
  vec3 V = eye(vP); vec3 M = normalize(N + 0.03*vec3(big-0.5,mid-0.5,0.0)*vQ); vec3 R = reflect(-V,M); float f = pow(1.0-sat(dot(M,V)),5.0);
  // the wires of a block all run one way, so each block catches the light at its own moment
  float a = (k<0.5 ? 0.0 : k<1.5 ? 1.5708 : 0.7854) + (hue-0.5)*0.5; vec2 t2 = vec2(cos(a),sin(a)); vec3 T = vec3(uRot.x*t2.x-uRot.y*t2.y, uRot.y*t2.x+uRot.x*t2.y, 0.0); float th = dot(T, normalize(uL+V)); float silk = uKey>0.5 ? pow(max(0.0,1.0-th*th),90.0)*lit(vP,N) : 0.0;
  float sweep = exp(-pow((vC.y+vC.x*0.4 - 42.0 + uFlat*58.0)/3.5,2.0))*vQ; float land = exp(-uFlat/0.16)*vQ;
  vec3 c = alb*(light(vP,N)+0.05) + vQ*(studio(R)*(0.10+f)*(0.4+0.6*wires) + silk*(0.25+0.75*wires)*(0.5+0.8*mid)*0.42*mix(vec3(1.0),vec3(0.55,1.0,0.72),0.6*step(0.55,hue))) + sweep*0.30*(0.2+wires)*vec3(0.75,1.0,0.82) + land*0.10;
  o = vec4(haze(c,vP)*uDark,1); }`;

// ---- props -------------------------------------------------------------------------------------------------------------------------------
export const PROP_VS = `${HEAD}${CAMERA}
layout(location=0) in vec4 aC; layout(location=1) in float aRow; layout(location=2) in vec4 p0; layout(location=3) in vec4 p1; layout(location=4) in vec4 p2; layout(location=5) in vec4 p3; uniform float uT, uLid; uniform vec3 uHinge;
out vec3 vP; out vec3 vN; out vec3 vLoc; flat out vec4 vI; flat out vec4 vH;
void main(){ float tt = uT - p3.x; vP = vN = vLoc = vec3(0); vI = vH = vec4(0); gl_Position = GONE; if(p3.x>-50.0 && tt<-0.27) return;
  vec2 h = p0.zw; float b = p1.w; float r = max(p1.z,b); float ring = p3.z; float in_ = 0.0, z = p1.x, nz = 0.0, side = 1.0;
  if(aRow<0.5){} else if(aRow<1.5) z = p1.y-b; else if(aRow<2.5){ z = p1.y-0.29*b; in_ = 0.29*b; nz = 0.7071; } else if(aRow<3.5){ z = p1.y; in_ = b; nz = 1.0; }
  else if(aRow<4.5){ z = p1.y; in_ = ring-b; nz = 1.0; } else if(aRow<5.5){ z = p1.y-b; in_ = ring; side = -1.0; } else if(aRow<6.5){ in_ = ring; side = -1.0; } else { z = p1.y; nz = 1.0; in_ = 0.0; }
  vec2 q = aRow>6.5 ? vec2(0.0) : aC.xy*(h-r) + aC.zw*(r-in_); vec3 n = vec3(aC.zw*side*sqrt(max(0.0,1.0-nz*nz)), nz); if(b<=0.0 && nz>0.5) n = vec3(0,0,1);
  vLoc = vec3(q,z); float c = cos(p2.w), s = sin(p2.w); vec3 p = vec3(p0.x + c*q.x - s*q.y, p0.y + s*q.x + c*q.y, z); n = vec3(c*n.x-s*n.y, s*n.x+c*n.y, n.z);
  if(p3.x>-50.0 && tt<0.9){ float f = sat((tt+0.27)/0.27); p.z += p3.y*(1.0-f*f); if(tt>0.0) p.z += 0.035*p3.y*exp(-tt/0.07)*abs(sin(tt*26.0)); }
  if(uLid!=0.0){ float a = uLid, ca = cos(a), sa = sin(a); vec2 e = vec2(p.x-uHinge.x, p.z-uHinge.z); p.x = uHinge.x + e.x*ca - e.y*sa; p.z = uHinge.z + e.x*sa + e.y*ca; n = vec3(n.x*ca - n.z*sa, n.y, n.x*sa + n.z*ca); }
  vP = world(p); vN = wdir(n); vI = vec4(p2.x,p2.y,p2.z,p3.w); vH = vec4(h, p1.y, r); gl_Position = project(vP); }`;
export const PROP_FS = `${HEAD}${SHADE}
in vec3 vP; in vec3 vN; in vec3 vLoc; flat in vec4 vI; flat in vec4 vH; uniform sampler2D uUI; uniform float uScreen, uHasUI; out vec4 o;
float tri(float x){ return abs(fract(x)-0.5)*2.0; }
void main(){ if(uPass==1){ o = vec4(0); return; } vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N; vec3 V = eye(vP); float k = vI.z; vec3 alb = mix(vec3(vI.x), DEEP*(0.10+vI.x*3.0), vI.w); vec3 em = alb*vI.y; float gl = 0.0, ref = 0.0; vec2 q = vLoc.xy;
  if(k>6.5){ // the rug: bands of diamonds and teeth, woven
    vec2 a = q; float w = vH.x - abs(a.x); float e = vH.y - abs(a.y); float weave = 0.86 + 0.28*h1(vec3(floor(a*vec2(620.0,310.0))+9000.0,1.0))*0.6+0.08*step(0.5,fract(a.x*310.0+a.y*155.0)); float y = a.y; float band = floor((y+1.3)/0.2); float v = fract((y+1.3)/0.2); vec3 dark = vec3(0.030), pale = vec3(0.50), deep = DEEP*0.9; vec3 c = dark; float m = mod(band,4.0);
    if(m<0.5){ float d = tri(a.x*5.0) + abs(v-0.5)*2.0; c = d<0.62 ? deep : d<0.95 ? pale : dark; if(d<0.25) c = pale; } else if(m<1.5){ c = v<0.12||v>0.88 ? pale : v<0.3||v>0.7 ? vec3(0.13) : dark; if(abs(v-0.5)<0.12) c = step(0.5,fract(a.x*12.0))>0.5 ? pale : dark; }
    else if(m<2.5){ c = tri(a.x*10.0) > v ? pale*0.9 : dark; } else { c = v<0.15||v>0.85 ? deep : vec3(0.2); float d = tri(a.x*3.3+0.5)+abs(v-0.5)*2.0; if(d<0.5) c = pale; }
    if(w<0.16) c = w<0.03 ? pale : step(0.5,fract(y*9.0))>0.5 ? deep : dark; if(N.z<0.5) c = pale*0.5; alb = c*weave; }
  else if(k>5.5){ gl = 0.7; ref = 0.55; alb *= 0.55; } // metal
  else if(k>4.5){}
  else if(k>3.5){ vec2 c = abs(fract(q/0.36)-0.5); alb *= max(c.x,c.y)>0.46 ? 3.2 : 1.0; ref = 0.2; gl = 0.4; }
  else if(k>2.5){ float r = length(q)/vH.x; float a = atan(q.y,q.x); alb = vec3(r>0.9 ? 0.5 : step(0.5,fract(a*6.0/PI + r*0.8))*0.16+0.03); if(r<0.2) alb = vec3(0.35); }
  else if(k>1.5){ ref = 0.10; gl = 0.10; } // glass
  else if(k>0.5){ ref = vI.w>0.5 ? 0.035 : 0.10; gl = 0.25; if(N.z<0.5) alb *= 0.8; }
  vec3 R = reflect(-V,N); float f = pow(1.0-sat(dot(N,V)),5.0); vec3 c = alb*(light(vP,N)+0.05) + em;
  if(uHasUI>0.5 && N.z>0.5 && gl_FrontFacing){ vec2 uv = q/(vH.xy-0.9)*0.5+0.5; if(uv.x>0.0&&uv.x<1.0&&uv.y>0.0&&uv.y<1.0){ vec3 t = texture(uUI, vec2(uv.x,1.0-uv.y)).rgb; t = pow(t, vec3(2.2)); float open = smoothstep(0.0,0.02,uScreen*1.05-abs(uv.y-0.5)*2.0); c += t*1.9*open; } }
  if(k>1.5&&k<2.5){ float d = (q.x*0.9+q.y)*0.011 + R.x*2.2; c += (smoothstep(0.0,0.03,d)*smoothstep(0.42,0.39,d) + 0.6*smoothstep(0.50,0.53,d)*smoothstep(0.66,0.63,d))*0.075*smoothstep(0.2,0.6,R.z); ref = 0.012; }
  if(vI.w>0.5) f *= 0.15; c += studio(R)*(ref+f*0.6)*(k>5.5?vec3(1.0):vec3(0.9)) + gloss(vP,N,k>1.5&&k<2.5?400.0:70.0)*gl*0.5; o = vec4(haze(c,vP)*uDark,1); }`;

// ---- letters: a stack of cut-outs -----------------------------------------------------------------------------------------------------------
export const WORD_VS = `${HEAD}${CAMERA}
layout(location=0) in vec2 aP; uniform vec4 uRect; uniform vec2 uSize; uniform vec3 uAt; uniform vec4 uAng; uniform float uDeep, uLayers; out vec2 vUV; out float vL; out vec3 vP; out vec3 vN;
void main(){ float l = float(gl_InstanceID)/max(1.0,uLayers-1.0); vL = uLayers<1.5 ? 1.0 : l; vec3 p = vec3(aP*uSize, -uDeep*(1.0-l)); float c = uAng.x, s = uAng.y; p = vec3(p.x, c*p.y - s*p.z, s*p.y + c*p.z); p += uAt; p.xy = vec2(uAng.z*p.x-uAng.w*p.y, uAng.w*p.x+uAng.z*p.y);
  vN = vec3(uAng.w*s, -uAng.z*s, c); vP = p + uOff; vUV = mix(uRect.xy,uRect.zw,vec2(aP.x*0.5+0.5, 0.5-aP.y*0.5)); gl_Position = project(vP); }`;
export const WORD_FS = `${HEAD}${SHADE}
in vec2 vUV; in float vL; in vec3 vP; in vec3 vN; uniform sampler2D uAtlas; uniform vec3 uInk; uniform float uGlowInk; out vec4 o;
void main(){ float a = texture(uAtlas,vUV).a; if(a<0.5) discard; if(uPass==1){ o = vec4(0); return; } bool top = vL>0.999; vec3 N = normalize(vN); float l = light(vP + N*0.004, N); vec3 c = top ? uInk*(1.10 + 0.30*l) + uInk*uGlowInk : uInk*(0.03 + 0.13*vL)*(0.6+0.5*l); o = vec4(c*uDark,1); }`;

// ---- light that only adds: traffic, the beacon ------------------------------------------------------------------------------------------------
export const CAR_VS = `${HEAD}${CAMERA}
layout(location=0) in vec2 aP; layout(location=1) in vec4 a0; layout(location=2) in vec4 a1; uniform float uTime, uHalf, uLoopT, uCarZ; out vec2 vQ; out float vB; out vec3 vP;
void main(){ float u = mod(a0.y + a0.z*uTime*24.0/uLoopT + 12.0, 24.0) - 12.0; float rep = 0.0; vec2 c = a1.x>0.5 ? vec2(u, a0.x + a1.y*0.98) : vec2(a0.x - a1.y*0.98, u); vec2 h = vec2(0.075,0.05); vec2 q = aP; float d = a0.z;
  vec2 l = a1.x>0.5 ? vec2(q.x*h.x*1.5, q.y*h.y) : vec2(q.x*h.y, q.y*h.x*1.5); vQ = a1.x>0.5 ? vec2(q.x*d,q.y) : vec2(q.y*d,q.x); vB = a0.w*smoothstep(12.0,11.0,abs(u)); vP = world(vec3(c+l, uCarZ)); gl_Position = project(vP); if(uPass==1) gl_Position = GONE; }`;
export const CAR_FS = `${HEAD}${SHADE}
in vec2 vQ; in float vB; in vec3 vP; uniform float uCars; out vec4 o;
void main(){ vec2 q = vQ; float core = smoothstep(0.30,0.18,abs(q.x))*smoothstep(0.24,0.12,abs(q.y)); float beam = exp(-pow((q.x-0.45)/0.32,2.0))*exp(-q.y*q.y*7.0)*smoothstep(1.0,0.7,abs(q.x))*smoothstep(1.0,0.6,abs(q.y)); float b = core*1.5*vB + beam*0.20*vB; vec3 c = vec3(1.0,0.98,0.95)*b*uCars; o = vec4(haze(c,vP)*uDark,0); }`;
export const GLOW_VS = `${HEAD}${CAMERA}
layout(location=0) in vec2 aP; uniform float uR; uniform vec3 uAtG; out vec2 vQ; void main(){ vQ = aP; vec4 c = project(uAtG); c.xy += aP*vec2(2.0,1.125)*uR*c.w; gl_Position = c; }`;
export const GLOW_FS = `${HEAD}
in vec2 vQ; uniform vec3 uCol; uniform float uCore; out vec4 o; void main(){ float r = length(vQ); if(r>1.0) discard; float g = exp(-r*r*9.0)*0.35 + exp(-r*r*uCore)*1.6 + 0.10*(1.0-r)*(1.0-r); o = vec4(uCol*g,0); }`;

// ---- after the scene ---------------------------------------------------------------------------------------------------------------------------
export const FULL_VS = `${HEAD}out vec2 vUV; void main(){ vec2 p = vec2(gl_VertexID==1?3.0:-1.0, gl_VertexID==2?3.0:-1.0); vUV = p*0.5+0.5; gl_Position = vec4(p,0,1); }`;
export const COPY_FS = `${HEAD}in vec2 vUV; uniform sampler2D uTex; uniform float uGain; out vec4 o; void main(){ o = vec4(min(texture(uTex,vUV).rgb,vec3(24.0))*uGain,1); }`;
export const DOWN_FS = `${HEAD}in vec2 vUV; uniform sampler2D uTex; uniform vec2 uPx; uniform float uCut; out vec4 o; void main(){ vec3 c = vec3(0); for(int i=0;i<4;i++){ vec2 d = vec2(i<2?-1.0:1.0, (i&1)==0?-1.0:1.0); c += texture(uTex,vUV+d*uPx).rgb; } c *= 0.25; float l = max(c.r,max(c.g,c.b)); c *= uCut>0.0 ? smoothstep(uCut,uCut*2.6,l) : 1.0; o = vec4(c,1); }`;
export const UP_FS = `${HEAD}in vec2 vUV; uniform sampler2D uTex; uniform vec2 uPx; uniform float uGain; out vec4 o; void main(){ vec3 c = texture(uTex,vUV).rgb*4.0; for(int i=0;i<4;i++){ vec2 d = vec2(i<2?-1.0:1.0, (i&1)==0?-1.0:1.0); c += texture(uTex,vUV+d*uPx).rgb*2.0; } c += texture(uTex,vUV+vec2(uPx.x*2.0,0)).rgb + texture(uTex,vUV-vec2(uPx.x*2.0,0)).rgb + texture(uTex,vUV+vec2(0,uPx.y*2.0)).rgb + texture(uTex,vUV-vec2(0,uPx.y*2.0)).rgb; o = vec4(c/16.0*uGain,1); }`;
export const POST_FS = `${HEAD}in vec2 vUV; uniform sampler2D uTex, uBloom, uHud; uniform float uN, uSeed, uExpo; out vec4 o;
float r2(vec2 p){ uvec2 q = uvec2(p); uint h = q.x*374761393u ^ q.y*668265263u ^ uint(uSeed)*1274126177u; h = (h^(h>>13))*1274126177u; h ^= h>>16; return float(h & 0xffffffu)/16777216.0; }
vec3 curve(vec3 x){ return x*(1.0+x*0.06)/(1.0+x*0.62); }
void main(){ vec3 c = texture(uTex,vUV).rgb/uN + texture(uBloom,vUV).rgb*0.55; vec2 q = vUV-vec2(0.5,0.52); c *= 1.0 - 0.55*smoothstep(0.35,0.85,length(q*vec2(0.9,1.0))); c = curve(c*uExpo); c = pow(max(c, vec3(0.0)), vec3(1.32/2.2)); /* 1.32: a night grade, the mid greys go down and the lights stay */
  vec3 bg = vec3(18.0,20.0,22.0)/255.0; c = bg*(1.0-c)*0.7 + c; vec4 h = texture(uHud, vec2(vUV.x,1.0-vUV.y)); c = c*(1.0-h.a) + h.rgb; c += (r2(gl_FragCoord.xy)-0.5)*0.016; o = vec4(c,1); }`;
