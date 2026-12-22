import fs from 'node:fs'; import { ed } from './_ed.mjs';
let s = fs.readFileSync('js/gl.js', 'utf8'); const a = s.indexOf('  // How far a thin row is moved in a drawing'); const z = s.indexOf('  const hits = (t)'); s = s.slice(0, a) + `  // How far a thin row is moved in a drawing: h1 rows along and h2 dominoes across in one shutter, folded back into one pitch. The camera moves the rows
  // too, so h1 and h2 are chosen for each frame from its real speed over the picture: every overtone of the row pattern must run through at least two
  // whole turns, and then the soft shutter leaves nothing of it.
` + s.slice(z);
const w0 = s.indexOf('  const WAVES = '); const w1 = s.indexOf('  function lattice('); s = s.slice(0, w0) + `  const WAVES = []; for (let i = 0; i <= 12; i++) for (let j = -3; j <= 3; j++) if (i + Math.abs(j) > 0 && (i > 0 || j > 0) && i * Math.abs(j) <= 8) WAVES.push([i, j, 1 / (Math.max(1, i) ** 0.7 * Math.max(1, 2 * Math.abs(j)))]);\n` + s.slice(w1);
const g0 = s.indexOf('    const tab = Array.from('); const g1 = s.indexOf('    return [best[1], best[2]];'); s = s.slice(0, g0) + `    const tab = Array.from({ length: N * 8 + 1 }, (_, i) => leak(i / 8)); const L = (x) => tab[Math.round((((x % N) + N) % N) * 8)];
    const cost = (h1, h2, all) => { let sum = 0; for (const [vx, vz] of sp) for (const [i, j, k] of WAVES) if (all || j === 0) sum += (k * L(i * (h1 + vx) + j * (h2 + vz))) ** 2; return sum + 1e-7 * (Math.abs(h1) + Math.abs(h2)); };
    let best = [1e9, 7, 29]; for (let h = -N / 2; h <= N / 2; h += 0.5) { const c = cost(h, 0, false); if (c < best[0]) best = [c, h, 0]; }
    best[0] = 1e9; for (let h = -N / 2; h <= N / 2; h += 0.5) { const c = cost(best[1], h, true); if (c < best[0]) best = [c, best[1], h]; }
` + s.slice(g1); fs.writeFileSync('js/gl.js', s);
ed('js/gl.js', [['const shift = (T, N, h) => (((T * h) % N) + 0.5) / N - 0.5;', 'const shift = (T, N, h) => { const x = ((T + 0.5) * h) / N; return x - Math.floor(x) - 0.5; };']]);
ed('js/main.js', [['(t > 11.9 && t < 14.4) || (t > 15.9 && t < 17.5) ? 2 * q : q)', 't > 13.05 && t < 14.4 ? 3 * q : (t > 11.9 && t < 13.1) || (t > 15.9 && t < 17.5) ? 2 * q : q)']]);
