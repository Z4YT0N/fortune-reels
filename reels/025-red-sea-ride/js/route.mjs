// The road: Jeddah, the Red Sea, the Gulf of Suez, by land to Alexandria, south of Crete, the Strait of Sicily, Marseille.
// Way points follow the general corridor of the real systems between these landings; it is not one operator's exact track.
export const R = 6371;
export const RAD = Math.PI / 180;
export const clamp = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x));
export const lerp = (a, z, p) => a + (z - a) * p;
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const smoother = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };

const WAY = [[21.42, 38.95], [21.9, 38.35], [22.9, 37.75], [24.2, 36.75], [25.6, 35.55], [26.8, 34.65], [27.6, 34.0], [28.2, 33.35], [28.9, 32.85], [29.55, 32.55],
  [30.1, 32.0], [30.6, 31.0], [31.15, 29.75], [31.9, 28.5], [33.2, 26.0], [34.1, 23.0], [34.7, 20.0], [35.5, 17.0], [36.3, 14.3], [37.1, 12.1], [37.72, 10.6], [38.15, 9.2],
  [38.75, 7.95], [39.65, 7.0], [40.65, 6.35], [41.6, 5.95], [42.45, 5.6], [43.18, 5.3]];

export const vec = (lat, lon) => { const a = lat * RAD; const o = lon * RAD; return [Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)]; };
export const latlon = (v) => [Math.asin(clamp(v[2] / Math.hypot(...v), -1, 1)) / RAD, Math.atan2(v[1], v[0]) / RAD];
const dot = (a, z) => a[0] * z[0] + a[1] * z[1] + a[2] * z[2];

// a centripetal-free Catmull-Rom through the way points, sampled every ~2 km and re-spaced by arc length
const V = WAY.map(([a, o]) => vec(a, o));
const raw = [];
for (let i = 0; i < V.length - 1; i++) {
  const p = [V[Math.max(0, i - 1)], V[i], V[i + 1], V[Math.min(V.length - 1, i + 2)]];
  for (let k = 0; k < 80; k++) {
    const u = k / 80; const w = [(-u + 2 * u * u - u * u * u) / 2, (2 - 5 * u * u + 3 * u * u * u) / 2, (u + 4 * u * u - 3 * u * u * u) / 2, (-u * u + u * u * u) / 2];
    const q = [0, 1, 2].map((c) => w[0] * p[0][c] + w[1] * p[1][c] + w[2] * p[2][c] + w[3] * p[3][c]); const n = Math.hypot(...q); raw.push(q.map((x) => x / n));
  }
}
raw.push(V[V.length - 1]);
const acc = [0]; for (let i = 1; i < raw.length; i++) acc.push(acc[i - 1] + R * Math.acos(clamp(dot(raw[i - 1], raw[i]), -1, 1)));
export const LENGTH = acc[acc.length - 1]; // km, along the drawn road
/** Unit vector on the sphere at s km along the road (before 0 and after the end it runs straight on). */
export function at(s) {
  if (s <= 0 || s >= LENGTH) {
    const [a, z] = s <= 0 ? [raw[1], raw[0]] : [raw[raw.length - 2], raw[raw.length - 1]]; const d = R * Math.acos(clamp(dot(a, z), -1, 1)); const k = (s <= 0 ? -s : s - LENGTH) / d;
    const q = z.map((x, c) => x + (x - a[c]) * k); const n = Math.hypot(...q); return q.map((x) => x / n);
  }
  let lo = 0; let hi = acc.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (acc[m] <= s) lo = m; else hi = m; }
  const u = (s - acc[lo]) / (acc[hi] - acc[lo]); const q = raw[lo].map((x, c) => lerp(x, raw[hi][c], u)); const n = Math.hypot(...q); return q.map((x) => x / n);
}

// ---- relief: true metres in, drawn kilometres out. Depth is stretched (said on screen), more in shallow water.
export const drawn = (h) => (h < 0 ? -0.62 * Math.pow(-h, 0.6) : 0.16 * Math.pow(h, 0.6));
// The files end in .i16 on purpose: a download manager on this machine grabs every .bin the browser asks for (HTTP 204).
export async function loadRelief(get) {
  const meta = JSON.parse(new TextDecoder().decode(await get('assets/relief/relief.json')));
  const grid = async (n) => { const m = meta[n]; return { ...m, data: new Int16Array(await get(`assets/relief/${n}.i16`)) }; };
  return { region: await grid('region'), world: await grid('world') };
}
export const sampleGrid = (g, lat, lon) => {
  const x = clamp(((lon - g.lon0) / (g.lon1 - g.lon0)) * g.w - 0.5, 0, g.w - 1.001); const y = clamp(((lat - g.lat0) / (g.lat1 - g.lat0)) * g.h - 0.5, 0, g.h - 1.001);
  const i = Math.floor(x); const j = Math.floor(y); const u = x - i; const v = y - j; const d = g.data; const o = j * g.w + i;
  return lerp(lerp(d[o], d[o + 1], u), lerp(d[o + g.w], d[o + g.w + 1], u), v);
};
/** Height of the road above sea level in drawn km: over the highest bump near it, then smoothed. */
export function railProfile(region) {
  const step = 4; const n = Math.ceil(LENGTH / step) + 1; const z = new Float64Array(n);
  for (let i = 0; i < n; i++) { const [a, o] = latlon(at(i * step)); z[i] = drawn(sampleGrid(region, a, o)); }
  const m = z.map((_, i) => { let q = -1e9; for (let k = -4; k <= 4; k++) q = Math.max(q, z[clamp(i + k, 0, n - 1)]); return q; });
  let s = m; for (let pass = 0; pass < 3; pass++) s = s.map((_, i) => { let q = 0; for (let k = -6; k <= 6; k++) q += s[clamp(i + k, 0, n - 1)]; return q / 13; });
  return (d) => { const x = clamp(d / step, 0, n - 1.001); const i = Math.floor(x); return lerp(s[i], s[i + 1], x - i); };
}
