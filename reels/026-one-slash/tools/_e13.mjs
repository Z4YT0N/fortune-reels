import { ed } from './_ed.mjs';
ed('js/gl.js', [
  ["for (let k = 0; k < N; k++) { const j = (k * 0.7548776662) % 1; const q", "const g = (a, z) => (z ? g(z, a % z) : a); let step = Math.max(1, Math.round(N * 0.618)); while (g(step, N) > 1) step++; // each drawing has its own slice of the shutter\n    for (let k = 0; k < N; k++) { const T = (k * step) % N; const j = (T + 0.5) / N; const q"],
  ["sample(q, k, N); if", "sample(q, k, N, T); if"],
  ["function sample(q, k, N, opt) {", "// How far a thin row is moved in a drawing. Six neighbours in time cover one whole row, so it cannot beat against the speed of the camera.\n  const shift = (T, o6, a) => (o6[T % 6] + ((Math.floor(T / 6) + 0.5) * a) % 1) / 6 - 0.5; const OX6 = [0, 3, 1, 4, 2, 5]; const OZ6 = [1, 4, 0, 3, 5, 2];\n  function sample(q, k, N, T6) {"],
  ["(((k + 0.5) * 0.5698402910) % 1 - 0.5) * sm, (((k + 0.5) * 0.8191725134) % 1 - 0.5) * sm);", "shift(T6, OX6, 0.6180339887) * sm, shift(T6, OZ6, 0.7548776662) * sm);"],
]);
