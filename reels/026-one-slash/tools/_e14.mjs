import { ed } from './_ed.mjs';
ed('js/gl.js', [
  ["smoothstep(vec2(8., 10.), vec2(18., 26.),", "smoothstep(vec2(9., 12.), vec2(22., 44.),"],
  ["vec3 c = alb * (uC1 * n1 * v1 + uC2 * n2 * v2 +", "vec3 c = alb * (uC1 * n1 * v1 + mix(uC2 * n2 * v2, vec3(.275, .284, .287) * v2, gThin) +"],
]);
