import { ed } from './_ed.mjs';
ed('js/gl.js', [
  ["const acc = target(RW, RH, gl.RGBA16F, false);", "const acc = target(RW, RH, gl.getExtension('EXT_float_blend') ? gl.RGBA32F : gl.RGBA16F, false); /* half floats round every addition the same way, which draws rings on smooth light */"],
  ["smoothstep(vec2(9., 12.), vec2(22., 44.),", "smoothstep(vec2(9., 12.), vec2(22., 36.),"],
]);
