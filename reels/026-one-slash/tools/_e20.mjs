import { ed } from './_ed.mjs';
ed('js/gl.js', [
  ['pp > 40 ? 1 : 0, true]', 'pp > 110 ? 1 : 0, true]'],
  ['c *= 1. - .16 * dot(q, q); o = vec4(s(c), 1.); }`', 'c *= 1. - .16 * dot(q, q); float h = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); o = vec4(s(c) + (h - .5) / 200., 1.); }` /* a still grain of half a level: no bands in the dark */'],
]);
