const N = 48; const g = (a, z) => (z ? g(z, a % z) : a); const best = [];
// Hann sum over T of exp(2 pi i (x T / N)): closed by direct sum, tabulated on x
const tab = new Float64Array(48 * 20 + 1); for (let i = 0; i <= 960; i++) { const x = i / 20; let a = 0, b = 0; for (let T = 0; T < N; T++) { const w = 1 - Math.cos(2 * Math.PI * (T + .5) / N); a += w * Math.cos(2 * Math.PI * x * T / N); b += w * Math.sin(2 * Math.PI * x * T / N); } tab[i] = Math.hypot(a, b) / N; }
const leak = (x) => tab[Math.round((((x % 48) + 48) % 48) * 20)];
for (let h1 = 5; h1 < 24; h1++) for (let h2 = 1; h2 < 48; h2++) { if (h1 === h2 || g(h1, N) > 1 || g(h2, N) > 1) continue; let w = 0; for (const [m, n, k] of [[1, 0, 1], [2, 0, .6], [3, 0, .4], [4, 0, .25], [0, 1, 1], [0, 2, .5], [0, 3, .3], [1, 1, .5], [1, -1, .5], [2, 1, .25], [2, -1, .25], [1, 2, .25], [1, -2, .25]]) for (let v = -5; v <= 5; v += .5) for (let u = -2; u <= 2; u += .5) w = Math.max(w, k * leak(m * (h1 + v) + n * (h2 + u))); best.push([+w.toFixed(4), h1, h2]); }
best.sort((a, b) => a[0] - b[0]); console.log(JSON.stringify(best.slice(0, 8)));
