import { ed } from './_ed.mjs';
ed('js/gl.js', [
  ["out vec3 vP, vN, vL, vF; flat out vec4 vI; out vec3 vQ;", "out vec3 vP, vN, vL, vF; flat out vec4 vI; out vec3 vQ; flat out float vThin;"],
  ["  if (uOneOn < .5) { // far", "  vThin = 0.;\n  if (uOneOn < .5) { // far"],
  ["smoothstep(vec2(7.), vec2(15.),", "smoothstep(vec2(8., 10.), vec2(18., 26.),"],
  ["a.xy += uSmear * thin * vec2(", "vThin = thin.x * step(.0001, abs(uSmear.x)); a.xy += uSmear * thin * vec2("],
  ["uniform float uFlat, uB1, uB2;\n", "uniform float uFlat, uB1, uB2; float gThin = 0.;\n"],
  ["float v2 = n2 > 0. ? sh(uS2, uM2, pm, 0.) : 0.;", "float v2 = n2 > 0. ? sh(uS2, uM2, pm, 0.) : 0.; v2 = mix(v2, .12 + .8 * smoothstep(0., .8, N.y), gThin); // thin rows: the mean sky, not a shadow map too coarse for them"],
  ["in vec3 vP, vN, vL, vF, vQ; flat in vec4 vI;", "in vec3 vP, vN, vL, vF, vQ; flat in vec4 vI; flat in float vThin;"],
  ["if (vP.y < -.012) discard; vec3 N = normalize(vN); vec3 f", "if (vP.y < -.012) discard; gThin = vThin; vec3 N = normalize(vN); vec3 f"],
]);
