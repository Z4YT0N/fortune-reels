import { ed } from './_ed.mjs';
ed('js/gl.js', [
  ['uniform mat4 uCam; uniform vec2 uHalf, uSmear;', 'uniform mat4 uCam; uniform vec2 uHalf, uSmear; uniform float uStill;'],
  ['  vThin = 0.;\n', '  vThin = 0.; vec2 still = vec2(0.);\n'],
  ['a.xy += uSmear * thin *', 'still = thin.yx * step(.0001, abs(uSmear.x)) * uStill; a.xy += uSmear * thin *'],
  ['vI = vec4(b.xyz, a.w); vI.w = b.w;\n  gl_Position = uVP * vec4(vP, 1.);', 'vI = vec4(b.xyz, a.w); vI.w = b.w;\n  gl_Position = uVP * vec4(vP, 1.); if (still.x + still.y > 0.) gl_Position.xy = mix(gl_Position.xy, (uCam * vec4(vP, 1.)).xy, still); // the shift of the rows is their only jitter: a second one would beat against it'],
  ['  // How far a thin row is moved in a drawing. Six neighbours in time cover one whole row, so it cannot beat against the speed of the camera.\n', '  // How far a thin row is moved in a drawing: 7 rows along and 29 across in one shutter, each place used once (a lattice). With the soft shutter below,\n  // what is left of the row pattern is under 1 %, for any camera speed between 5 rows back and 13 rows forward in one shutter.\n'],
  ['const shift = (T, o6, a) => (o6[T % 6] + ((Math.floor(T / 6) + 0.5) * a) % 1) / 6 - 0.5; const OX6 = [0, 3, 1, 4, 2, 5]; const OZ6 = [1, 4, 0, 3, 5, 2];', 'const shift = (T, N, h) => (((T * h) % N) + 0.5) / N - 0.5;'],
  ['function sample(q, k, N, T6) {', 'function sample(q, k, N, slot, weight) {'],
  ['PM[11] = -1; PM[14] = (2 * far * near) / (near - far); eye = mad(', 'PM[11] = -1; PM[14] = (2 * far * near) / (near - far); const P0 = PM.slice(); P0[8] = 0; P0[9] = 0; const VP0 = mul(P0, view(eye, r, up, f)); eye = mad('],
  ['gl.uniformMatrix4fv(pr.u.uCam, false, VP);', 'gl.uniformMatrix4fv(pr.u.uCam, false, VP0); gl.uniform1f(pr.u.uStill, main ? 1 : 0);'],
  ['shift(T6, OX6, 0.6180339887) * sm, shift(T6, OZ6, 0.7548776662) * sm', 'shift(slot, N, 7) * sm, shift(slot, N, 29) * sm'],
  ['gl.uniform1f(add.u.uK, 1 / N);', 'gl.uniform1f(add.u.uK, weight / N);'],
  ['frame(t, N = 32, shutter = 0.5) {', 'frame(t, N = 32, shutter = 0.62) { // soft ends: a shutter that opens and closes slowly leaves no steps in the blur'],
  ['sample(q, k, N, T); if', 'sample(q, k, N, T, 1 - Math.cos(2 * Math.PI * j)); if'],
]);
ed('js/main.js', [['frame(Math.min(Math.max(t, 0), DURATION), q);', 'frame(Math.min(Math.max(t, 0), DURATION), (t > 11.9 && t < 14.4) || (t > 15.9 && t < 17.5) ? 2 * q : q); /* the camera is high and fast there */']]);
