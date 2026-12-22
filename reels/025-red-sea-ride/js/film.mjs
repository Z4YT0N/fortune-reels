// The whole film as one pure function of time: state(t) says where the camera is and what stands around it, in camera space
// (x right, y up, z = distance ahead, all in drawn km). js/gl.js only draws what it is told.
import { BEAT, b } from './timeline.mjs';
import { R, RAD, clamp, lerp, smooth, smoother, vec, at, LENGTH, railProfile, latlon, drawn, sampleGrid } from './route.mjs';

export const add = (a, z) => [a[0] + z[0], a[1] + z[1], a[2] + z[2]];
export const sub = (a, z) => [a[0] - z[0], a[1] - z[1], a[2] - z[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const mad = (a, z, k) => [a[0] + z[0] * k, a[1] + z[1] * k, a[2] + z[2] * k];
export const dot = (a, z) => a[0] * z[0] + a[1] * z[1] + a[2] * z[2];
export const cross = (a, z) => [a[1] * z[2] - a[2] * z[1], a[2] * z[0] - a[0] * z[2], a[0] * z[1] - a[1] * z[0]];
export const norm = (a) => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const mix3 = (a, z, p) => [lerp(a[0], z[0], p), lerp(a[1], z[1], p), lerp(a[2], z[2], p)];
const seg = (x, a, z) => clamp((x - a) / (z - a));
const outE = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(x)));
const outC = (x) => 1 - Math.pow(1 - clamp(x), 3);
const inC = (x) => Math.pow(clamp(x), 3);
const inQ = (x) => Math.pow(clamp(x), 2);
const back = (x, k = 1.6) => { x = clamp(x) - 1; return 1 + (k + 1) * x * x * x + k * x * x; };
const bump = (x, a, m, z) => smooth(seg(x, a, m)) * (1 - smooth(seg(x, m, z)));
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** A camera basis from a view direction and an up hint; roll in radians turns the picture clockwise. */
const look = (f, up, roll = 0) => { f = norm(f); let r = norm(cross(f, up)); let u = cross(r, f); if (roll) { const c = Math.cos(roll); const s = Math.sin(roll); [r, u] = [mad(mul(r, c), u, -s), mad(mul(u, c), r, s)]; } return { r, u, f }; };
const quat = ({ r, u, f }) => { const m = [r, u, f]; const [a, e, i] = [m[0][0], m[1][1], m[2][2]]; const t = a + e + i; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]; } else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [s / 4, (m[0][1] + m[1][0]) / s, (m[0][2] + m[2][0]) / s, (m[2][1] - m[1][2]) / s]; } else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(m[0][1] + m[1][0]) / s, s / 4, (m[1][2] + m[2][1]) / s, (m[0][2] - m[2][0]) / s]; } else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(m[0][2] + m[2][0]) / s, (m[1][2] + m[2][1]) / s, s / 4, (m[1][0] - m[0][1]) / s]; } return q; };
// look() is left-handed as [r, u, f] (f = -(r x u)), so both ends of a blend carry the same flip and the slerp stays valid on [r, u, -f]
const slerp = (A, Z, p) => { if (p <= 0) return A; if (p >= 1) return Z; const flip = (m) => ({ r: m.r, u: m.u, f: mul(m.f, -1) }); const a = quat(flip(A)); let z = quat(flip(Z)); let d = a.reduce((s, x, i) => s + x * z[i], 0); if (d < 0) { z = z.map((x) => -x); d = -d; } let q; if (d > 0.9995) q = a.map((x, i) => lerp(x, z[i], p)); else { const o = Math.acos(d); q = a.map((x, i) => (Math.sin((1 - p) * o) * x + Math.sin(p * o) * z[i]) / Math.sin(o)); } const n = Math.hypot(...q); const [x, y, w3, w] = q.map((k) => k / n); const rows = [[1 - 2 * (y * y + w3 * w3), 2 * (x * y - w3 * w), 2 * (x * w3 + y * w)], [2 * (x * y + w3 * w), 1 - 2 * (x * x + w3 * w3), 2 * (y * w3 - x * w)], [2 * (x * w3 - y * w), 2 * (y * w3 + x * w), 1 - 2 * (x * x + y * y)]]; return { r: rows[0], u: rows[1], f: mul(rows[2], -1) }; };

/** Monotone cubic through [x, y] knots: smooth, never runs backwards. */
const curve = (K) => { const n = K.length; const d = []; const m = []; for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) { if (d[i - 1] * d[i] <= 0) m[i] = 0; else { const [h0, h1] = [K[i][0] - K[i - 1][0], K[i + 1][0] - K[i][0]]; const [w1, w2] = [2 * h1 + h0, h1 + 2 * h0]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); } } return (x) => { if (x <= K[0][0]) return K[0][1] + m[0] * (x - K[0][0]); if (x >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (x > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0]; const u = (x - K[i][0]) / h; const u2 = u * u; const u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * K[i + 1][1] + (u3 - u2) * h * m[i + 1]; }; };

export const FOV = 0.56; // tan of half the vertical angle of view (58.5 degrees)
export const ANCHOR_S = 954; // km along the road: shallow water, Gulf of Suez
export const LIGHT = 39; // the beat on which we come out of the water
const STEPS = 0.28; // every ring of the cable is this much smaller than the one before

export function createFilm({ region }) {
  const rail = railProfile(region);
  const rail0 = (s) => { const z = rail(s); const gulf = smooth(seg(s, 840, 910)) * (1 - smooth(seg(s, 1080, 1160))); return z + lerp(3.4, 2.2, gulf); };
  const railH = (s) => rail0(s) + lift(s);
  // sharp rocks that the smoothed rail would cut through: lift the road over them, gently, at least 1.9 km (drawn) clear
  const STEP = 2; const LIFT = (() => { const n = Math.ceil(4104 / STEP); const near = (z, i) => z[clamp(i, 0, n - 1)]; const need = Array.from({ length: n }, (_, i) => { const [a, o] = latlon(at(i * STEP)); return Math.max(0, 1.9 - (rail0(i * STEP) - drawn(sampleGrid(region, a, o)))); }); let z = need.map((_, i) => { let q = 0; for (let k = -9; k <= 9; k++) q = Math.max(q, near(need, i + k)); return q; }); for (let p = 0; p < 2; p++) z = z.map((_, i) => { let q = 0; for (let k = -5; k <= 5; k++) q += near(z, i + k); return q / 11; }); return z; })();
  function lift(s) { const x = s / STEP; if (x <= 0 || x >= LIFT.length - 1) return 0; const i = Math.floor(x); return lerp(LIFT[i], LIFT[i + 1], x - i); }
  const Q = (s) => mul(at(s), R + railH(s)); // a point of the glass road
  const tangent = (s, h = 6) => norm(sub(Q(s + h), Q(s - h)));

  // ---- where we are on the road (beats -> km)
  const sOf = curve([[6.6, 4], [7, 8], [8, 14], [9, 26], [10, 43], [11, 68], [12, 74], [18, 96], [18.6, 112], [19.2, 150], [20, 235], [21, 470], [21.8, 600], [22.6, 655], [24, 708], [25, 742], [27, 812], [28.4, 880], [29, 916], [29.5, 932], [30.3, 938.5], [33.3, 943], [33.85, 957], [34.4, 1110], [35, 1400], [35.9, 1950], [37.4, 3080], [38.5, 3960], [LIGHT, 4144]]);

  // ---- the fall: a straight line from the geostationary orbit to the water off Jeddah
  const J = mul(at(8), R); const GEO = mul(vec(0, 30.5), R + 35786); const L = norm(sub(GEO, J)); const D0 = Math.hypot(...sub(GEO, J));
  const pole = [0, 0, 1]; const F0 = norm(mad(pole, L, -dot(pole, L))); const X0 = cross(mul(L, -1), F0);
  const sig = (x) => 1 / (1 + Math.exp(-x));
  const remain = (e) => { const k = sig(5.9 * (e - 5.1)); return D0 * (1 - k) + 46 * (7 - e) * k; };
  const climb = curve([[-1, 0], [0, 0.06], [2.2, 0.3], [3.0, 0.7], [3.6, 1]]); const hookY = curve([[0, 0], [0.4, 0.03], [0.65, 0.5], [0.85, 0.98], [1, 1.12]]); const hookZ = curve([[0, 0], [0.4, 1.75], [0.65, 2.25], [1, 2.75]]);
  const crest = (e) => { const p = clamp(climb(e)); return [0.06 * Math.sin(p * Math.PI), hookY(p) - 1.05 - 0.4 * inC(seg(e, 3.2, 4.4)), hookZ(p)]; }; // near the satellite: x, screen up, forward
  const tilt = 20.5 * RAD; const fSky = norm(mad(mul(L, -Math.cos(tilt)), F0, Math.sin(tilt))); const uSky = cross(cross(fSky, F0), fSky);
  const fall = (e) => { const p = crest(e); let q = mad(J, L, remain(e)); q = mad(q, X0, p[0]); q = mad(q, uSky, p[1]); return mad(q, fSky, p[2] * (1 - smooth(seg(e, 4.4, 6)))); };
  /** The road itself, as a function of time: the thread we see ahead is simply where we will be. */
  const base = (e) => { if (e < 6.7) return fall(e); if (e > 8.3) return Q(sOf(e)); return mix3(fall(e), Q(sOf(e)), smoother(seg(e, 6.7, 8.3))); };

  // ---- how far the eye rides above the glass
  const offOf = curve([[0, 1.0], [3, 0.85], [4.2, 1.1], [7, 1.6], [8.4, 2.7], [10, 2.2], [11, 0.5], [18.6, 0.4], [20, 0.75], [21, 2.6], [24, 2.6], [27.5, 2.2], [29, 1.5], [33.7, 1.35]]);
  const hopOf = (e) => 34 * bump(e, 33.8, 34.45, 35.35);

  const cache = {};
  const camera = (e) => {
    const up8 = norm(Q(8)); const h8 = tangent(10); const dq = norm(sub(base(8.7), base(7.35))); // heading out of Jeddah
    if (e < LIGHT) {
      const s = sOf(e); const B = base(e); const G = norm(B); const off = offOf(e) + (e > 33.7 ? hopOf(e) : 0);
      const sky = look(slerpDir(fSky, mul(L, -1), smoother(seg(e, 2.9, 4.5))), F0, 0.1 * Math.sin(e * 0.5 + 0.4) * (1 - seg(e, 3, 4)));
      const hd = slerpDir(h8, dq, smoother(seg(e, 5.7, 7.15))); const dive = look(mad(mul(L, -1), hd, 0.12), hd); // a quarter roll on the way in, so that the road runs straight up the screen when we hit the water
      const Ls = lerp(38, 120, smooth(seg(e, 33.8, 35.8))) * lerp(1, 0.55, smooth(seg(e, 28.6, 29.4)) * (1 - smooth(seg(e, 33.6, 34.2))));
      let ride = null; const fast = smooth(seg(e, 34.5, 35.6)) * (1 - smooth(seg(e, 36.8, 37.45))); // at race speed we look further down the road, so that the bends stay calm; round Sardinia we follow the bend itself
      if (e > 6) { let q = Q(s + Ls); if (fast > 0) { let m = [0, 0, 0]; for (const d of [140, 260, 380, 500]) m = add(m, mul(mad(Q(s + d), norm(Q(s + d)), (d * d) / (2 * R)), 0.25)); q = mix3(q, m, fast); } const T = mad(q, G, 0.9 + (e > 33.7 ? hopOf(e) * 0.12 : 0) + 12 * inC(seg(e, 38, 39))); const eye = mad(B, G, off); const f = norm(sub(T, eye)); const r = norm(cross(f, G)); const turn = dot(tangent(s + Ls * 1.6), r); ride = look(f, G, clamp(turn * 0.75, -0.5, 0.5)); }
      let C = e < 3.6 ? sky : slerp(sky, dive, smoother(seg(e, 3.6, 6.2))); if (e > 6.7) C = slerp(C, ride, smoother(seg(e, 6.6, 8.1)));
      return { P: mad(mad(B, C.u, off), C.r, -0.62 * (1 - smooth(seg(e, 2.4, 4.3)))), C, fov: FOV * (1 + 0.22 * bump(e, 3.6, 5.4, 7.6) + 0.2 * bump(e, 19, 20.8, 22.6) + 0.34 * bump(e, 33.7, 36.4, 39.2)) };
    }
    // day: out of the water at Marseille, up like a crane, looking down at the coast
    e -= 2; // the day part is written on its own clock: 37 is the burst, 43.5 the blink
    if (e < 43.72) {
      const s0 = LENGTH - 16; const M = at(s0); const hd = norm(sub(at(s0 + 30), at(s0))); const p = outE(seg(e, 37, 39.6)); const h = lerp(0.6, 92, p) + 26 * smooth(seg(e, 38, 44.5)); const back0 = lerp(0, 92, p) + 14 * smooth(seg(e, 38, 44.5));
      const eye = mad(mad(mul(M, R + h), hd, -back0), cross(hd, M), 6 * Math.sin(e * 0.4)); const G = norm(eye); const tgt = mad(mul(M, R), hd, lerp(60, 4, outC(seg(e, 37, 38.6)))); const C = look(sub(tgt, eye), G, 0.05 * Math.sin(e * 0.7));
      const first = look(mad(hd, M, 1.1), M); return { P: eye, C: slerp(first, C, smoother(seg(e, 36.55, 37.3))), fov: FOV };
    }
    const c = vec(32.7, 22.4); const E = norm(cross(pole, c)); const N = cross(c, E); const ro = -22 * RAD; const u = mad(mul(N, Math.cos(ro)), E, Math.sin(ro)); const h = 5350 - 160 * outC(seg(e, 43.7, 47)); return { P: mul(c, R + h), C: look(mul(c, -1), u), fov: FOV };
  };
  function slerpDir(a, z, p) { const o = Math.acos(clamp(dot(a, z), -1, 1)); if (o < 1e-5) return a; return add(mul(a, Math.sin((1 - p) * o) / Math.sin(o)), mul(z, Math.sin(p * o) / Math.sin(o))); }

  // ---- words. Every one is an object at a place: { key, p: centre, r, u: axes, h: cap height in km, ... }
  const PX = (d, fov) => (2 * fov * d) / 1920; // km per screen pixel at distance d
  /** A word that rides the road ahead of us: it comes from far, travels with us, then we fly past it. y and x in screen px at distance D. */
  const rider = (e, key, a, z, { x = 540, y = 960, size = 150, D = 20, far = 9, from = 0.45, gone = 0.5, side = 0, rise = 1, yaw = 0, pitch = 0, roll = 0, fov = FOV, ink = 0, drift = 0.12 }) => {
    if (e < a - from || e > z + gone) return null;
    const i = outC(seg(e, a - from, a + 0.12)); const o = inQ(seg(e, z, z + gone)); const d = D * lerp(far, 1, i) * (1 - drift * seg(e, a, z)) * lerp(1, 0.04, o); const k = PX(D, fov);
    const p = [(x - 540) * k + side * o * D * 0.4, (960 - y) * k + rise * o * D * 0.16, d]; return { key, p, yaw, pitch, roll, h: size * k, ink, front: 1, a: seg(e, a - from, a - from + 0.12) };
  };

  const state = (t) => {
    let e = t / BEAT; const cam = camera(e); const { P, C } = cam; const toCam = (q) => { const d = sub(q, P); return [dot(d, C.r), dot(d, C.u), dot(d, C.f)]; }; const dirCam = (d) => [dot(d, C.r), dot(d, C.u), dot(d, C.f)];
    const G = norm(P); const Hc = Math.hypot(...P) - R; const words = []; const things = []; const put = (w) => w && words.push(w); const k1 = (d) => PX(d, cam.fov);
    const day = e >= LIGHT ? 1 : 0; const st = { t, e, cam, G, Hc, words, things, day, earth: true, tube: 0, threads: [], lights: [], dust: 0, fog: 0, shake: 0, lids: 0, lines: 1, ripple: null, paper: 0, tunnel: null, hair: null, logo: null };

    // ==== the solid world is hidden while we are inside the cable
    if (e > 11.05 && e < 18.93) st.earth = false;
    st.under = e > 7 && e < LIGHT && Hc < 0;
    st.fog = e < 7 ? 0 : e < LIGHT ? lerp(1 / 130, 1 / 420, smooth(seg(e, 33.8, 35.5))) : 0;
    if (e > 33.8 && e < 35.4 && Hc > 0) st.fog = 1 / 900;

    // ==== the glass thread ahead: our own future
    if (e < LIGHT && st.earth) {
      const pts = []; const end = e < 11.1 ? 11.02 : LIGHT - 0.02; const n = 260; const V = Math.hypot(...sub(base(Math.min(e + 0.02, LIGHT)), base(e))) / 0.02; // km per beat
      const pull = (q, s) => q;
      const near = e < 4.2 ? 110 : 0; const span = 4.2 - e; const far = (i) => 0.0015 * (Math.exp((i / n) * 9.6) - 1);
      for (let i = -6; i <= n; i++) { const q = i < 0 ? i * 0.02 : near ? (i < near ? (i / near) * span : span + ((i - near) / (n - near)) * 7) : far(i); const w = e + q; if (w > end) { pts.push([...toCam(bend(base(end), sOf(end), e)), end]); break; } if (w < 0) continue; pts.push([...toCam(bend(base(w), w > 7.8 ? sOf(w) : -1, e)), w]); }
      if (e > 7.8) { pts.length = 0; const s0 = sOf(e); const sE = e < 11.1 ? sOf(11.02) : LENGTH; for (let i = -14; i <= 330; i++) { const q = i < 0 ? i * 0.35 : 0.25 * (Math.exp((i / 330) * 9.3) - 1); const s = Math.min(s0 + q, sE); const c = e < 8.7 ? mix3(base(e + (q / Math.max(V, 1))), Q(s), smooth(seg(e, 7.8, 8.6) + q / 40)) : Q(s); pts.push([...toCam(bend(c, s, e)), s]); if (s >= sE) break; } }
      st.threads.push({ pts, r: e < 7 ? 0.036 : 0.085, min: e < 7 ? 3.4 : 3.6, glow: 1, flow: e }); void pull;
      // packets of light running ahead of us; they light the sea bed
      if (e > 7.4) for (let k = 0; k < 7; k++) { const f = (k / 7 + e * 0.42) % 1; const s = sOf(e) + 2.4 * Math.exp(f * 4.6); if (s < (e < 11.1 ? sOf(11) : LENGTH)) { const q = toCam(bend(Q(s), s, e)); st.lights.push([...q, Math.sin(Math.PI * Math.min(1, f * 3) * 0.5) * (1 - f * 0.5)]); } }
    }
    function bend(q, s, ee) { if (s < 900 || s > 1010 || ee < 29.5) return q; const x = ee - 29.5; const hit = Math.min(1, x / 0.1) * (1 + 0.35 * Math.exp(-x * 1.7) * Math.cos(x * 9)); const w = 1 / (1 + Math.pow((s - ANCHOR_S) / 3.2, 2)); const g = norm(q); return mad(q, g, -1.75 * hit * w * (1 - smooth(seg(ee, 33.75, 34)))); }

    // ==== 1. orbit: the satellite people blame, and the first line
    if (e < 5) {
      const o = mad(mad(mad(GEO, fSky, 15.5), uSky, 4.15), X0, -0.7); const spin = 0.32 + e * 0.035; const f = look(mad(mul(L, -1), X0, 0.0), F0); const cs = Math.cos(spin); const sn = Math.sin(spin); // the dish looks at the Earth
      const ax = norm(mad(mul(f.r, cs), F0, sn)); const ay = mul(norm(mad(L, F0, 0.35)), 1); const az = norm(cross(ax, ay)); const ay2 = cross(az, ax); things.push({ mesh: 'satellite', p: toCam(o), m: [ax, ay2, az].map(dirCam), k: 0.98, style: 0, lines: 1 });
      const far = 12.5; const cr = crest(e); const base0 = mad(mad(GEO, fSky, far + 0.68 * cr[2]), uSky, 0.6 * (cr[1] + 1.05)); const T = look(fSky, uSky); const line = (key, x, y, h, dz = 0) => { const k = PX(far, FOV); const q = mad(mad(mad(base0, T.r, (x - 540) * k), T.u, (960 - y) * k), fSky, dz); return { key, p: toCam(q), axes: [dirCam(T.r), dirCam(T.u)], h: h * k, ink: 0, a: 1 }; };
      put({ ...line('up1', 446, 905, 120), front: 1 }); put({ ...line('up2', 446, 1080, 172), front: 1 });
    }
    // ==== 2. the word that falls faster than we do
    if (e > 3.85 && e < 7.2) { const i = outC(seg(e, 3.9, 4.45)); const o = inQ(seg(e, 6.0, 7.05)); const D = 9 * lerp(0.07, 1, i) * lerp(1, 26, o) * (1 + 0.12 * seg(e, 4.4, 6)); const k = PX(9, FOV); put({ key: 'down', p: [0, (960 - lerp(1500, 860, i)) * k * lerp(1, 0.2, o), D], yaw: 0, pitch: lerp(-0.9, -0.12, i), roll: 0, h: 330 * k, ink: 0, front: 1, a: 1 - seg(e, 6.85, 7.05) }); }
    // ==== 3. under the sea: the words stand on the bed, the road runs over them
    if (e > 7.05 && e < 11) { const s = 60; const q = Q(s); const g = norm(q); const T = tangent(s); const r = norm(cross(T, g)); const sink = back(seg(e, 7.15, 7.75), 1.1); const c = toCam(mad(q, g, lerp(24, 5.4, sink))); c[0] *= 0.25; void r; if (c[2] > 1) put({ key: 'under', p: c, axes: [[1, 0, 0], [0, 1, 0]], h: 3.9, ink: 0, a: 1, deep: 0.7, front: 1 }); }

    if (e > 6.5 && e < 9) st.burst = { p: toCam(J), g: dirCam(L), r: dirCam(X0), f: dirCam(F0), x: (e - 6.5) * BEAT, k: 2.1, n: 90 };
    // ==== 4. the cable, cut open: a step for every beat
    if (e > 8.2 && e < 14.35) {
      const tau = e < 11 ? -Math.pow((11 - e) / 0.42, 0.86) : e < 14 ? Math.floor(e - 11) + smoother(Math.min(1, ((e - 11) % 1) / 0.62)) * 0.86 + 0.14 * ((e - 11) % 1) : 3 + smoother(seg(e, 14, 14.3)); const U = 2.2 * Math.max(1, Math.pow(STEPS, -tau)) ; st.tunnel = { tau: Math.min(tau, 3.999), U, C: 1.42, q: STEPS, spin: e * 0.12 };
      // it hangs on the road where the road ends
      const c = e < 11 ? toCam(base(11.02)) : [0, 0, 1]; const f = norm(c); st.tunnel.dir = mix3(f, [0, 0, 1], smooth(seg(e, 10, 10.95))); st.tunnel.at = mix3(c, [0, 0, U * 1.42 * (Math.pow(STEPS, tau) - 1)], smooth(seg(e, 9.9, 10.9)));
    }
    // ==== 5. out of the fibre: a hair beside it, true to scale (80 against 9 micrometres)
    if (e >= 14 && e < 19.3) {
      const p = smoother(seg(e, 14.35, 15.05)) * (1 - smoother(seg(e, 18.35, 19.0))); const z = curveZ(e); const turn = p * 88 * RAD; const r = 96 * p * p + 0.001; const pa = norm([1, 0.0, 0]); const eye = [pa[0] * r, 9.5 * p + 0.0, z];
      const f = norm([-Math.sin(turn), 0, Math.cos(turn)]); const H = look(f, [0, 1, 0], -0.1 * p + 0.05 * Math.sin(e * 0.9) * p); st.hair = { p, eye, H, z, words: [] };
      const w = (key, x, y, zc, h, a, dz) => { const q = sub([x, y, zc], eye); return { key, p: [dot(q, H.r), dot(q, H.u), dot(q, H.f)], axes: [[H.r, H.u, H.f].map((m) => dot(m, [0, 0, -1])), [H.r, H.u, H.f].map((m) => dot(m, [0, 1, 0]))], h, ink: 0, a, deep: dz }; };
      const zc = curveZ(16.9); const i1 = back(seg(e, 14.82, 15.2), 1.3); const i2 = back(seg(e, 16.82, 17.2), 1.3);
      if (e > 14.8 && e < 19) { put(w('hair', 11.5, lerp(52, 24.6, i1), zc + 5, 8.6, 1, 0.8)); if (e > 16.8) put(w('road', 3, lerp(-40, 6.1, i2), curveZ(17.0) + 3, 7.9, 1, 0.7)); }
    }
    function curveZ(x) { return 26 * outC(seg(x, 14, 15.4)) + 1.6 * Math.max(0, x - 14.9) + 900 * Math.pow(Math.max(0, x - 18.2), 2); }
    st.tube = clamp(Math.max(0.07 * smooth(seg(e, 7.6, 9)) * (1 - seg(e, 10.4, 11)), e > 13.9 && e < 15.2 ? 1 - smooth(seg(e, 14.4, 14.75)) : 0, e > 18.4 ? (0.9 * (1 - smooth(seg(e, 19.1, 20.6))) + 0.07 + 0.2 * bump(e, 20, 20.9, 22.2)) * smooth(seg(e, 18.6, 18.95)) : 0, 0.5 * bump(e, 34.6, 36.6, 39.6))); if (e >= LIGHT) st.tube = 0; if (e > 28.8 && e < 33.7) st.tube *= 0.35;
    st.core = e > 13.96 && e < 19.4 ? Math.max(1 - smooth(seg(e, 14.42, 14.62)), smooth(seg(e, 18.7, 18.9)) * (1 - smooth(seg(e, 18.95, 19.35)))) : 0; // how solid the green glass round us is
    st.travel = e < 14 ? sOf(e) * 0.7 : e < 18.6 ? 60 + (e - 14) * 40 : sOf(e) * 0.7;
    st.dust = e > 7 && e < LIGHT && st.earth ? smooth(seg(e, 7.05, 7.5)) * (Hc > 0 ? 0 : 1) : 0;
    st.speed = (sOf(e + 0.01) - sOf(e - 0.01)) / 0.02 / BEAT;

    // ==== 6. a repeater: the light gets a push every few dozen km
    if (e > 19 && e < 20.4) { const s = sOf(20) + 6; const q = Q(s); const T = tangent(s); const g = norm(q); things.push({ mesh: 'gate', p: toCam(mad(q, g, 0.5)), m: [norm(cross(T, g)), g, T].map(dirCam), k: 3.2, style: 0, lines: 1 }); }
    // ==== 7. who cuts it?
    put(rider(e, 'who', 22, 24.05, { y: 760, size: 146, D: 20, gone: 0.5, rise: 3.4 }));
    put(rider(e, 'scale', 22.3, 26.6, { y: 1400, size: 58, D: 20, gone: 0.35, rise: -2.4, drift: 0 }));
    put(rider(e, 'egypt', 34.3, 34.85, { y: 640, size: 200, D: 20, gone: 0.42, rise: 3.4, far: 5 })); put(rider(e, 'km2', 35.4, 35.75, { y: 600, size: 185, D: 20, gone: 0.42, rise: 3.4, far: 6 })); put(rider(e, 'km3', 36.5, 37.05, { y: 600, size: 198, D: 20, gone: 0.42, rise: 3.4, far: 6 })); put(rider(e, 'km4', 37.75, 38.45, { y: 600, size: 212, D: 20, gone: 0.42, rise: 3.4, far: 6 }));
    if (e > 23.7 && e < 28.9) {
      const a = seg(e, 23.7, 25.1); const o = inQ(seg(e, 27.05, 28.7)); const w = outC(a); const x = lerp(32, 1.7, w) - 1.6 * seg(e, 25, 27) - 34 * o; const y = lerp(9.5, 2.9, w) + 5 * o; const z = lerp(56, 19.5, w) - 6 * o; const yaw = lerp(-0.75, -0.2, w) + 0.12 * Math.sin(e * 1.3) - 0.35 * o; const cy = Math.cos(yaw); const sy = Math.sin(yaw); const pt = lerp(-0.25, 0.04, w) - 0.15 * o; const X = [cy * Math.cos(pt), Math.sin(pt), sy]; const Y0 = [0, 1, 0]; const Z = norm(cross(X, Y0)); const Y = cross(Z, X); const roll = 0.28 + 0.1 * Math.sin(e); const Y1 = norm(mad(mul(Y, Math.cos(roll)), Z, Math.sin(roll))); const Z1 = cross(X, Y1);
      things.push({ mesh: 'shark', p: [x, y, z], m: [X, Y1, Z1], k: 6.3, style: 0, lines: 1, swim: [e * 3.1 + 0.4, 0.14 + 0.16 * bump(e, 26.6, 27, 27.5)] });
      const flip = back(seg(e, 26.93, 27.35), 1.5); const s1 = rider(e, 'shark', 25, 28.6, { y: 1190, size: 220, D: 15, gone: 0.35, rise: -3, far: 7, drift: 0.08 }); if (s1) { if (flip < 0.5) put({ ...s1, pitch: flip * Math.PI, a: s1.a }); else put({ ...s1, key: 'innocent', pitch: (flip - 1) * Math.PI, h: s1.h * 1.18 }); }
    }
    // ==== 8. the anchor
    if (e > 29.02 && e < 34.6) {
      const q = Q(ANCHOR_S); const g = norm(q); const T = tangent(ANCHOR_S); const r = norm(cross(T, g)); const p = seg(e, 29.12, 29.5); const y = lerp(26, 0, inQ(p)); const x = e - 29.5; const settle = x > 0 ? Math.exp(-x * 1.6) * Math.cos(x * 7) * 0.05 : 0; const lean = (x > 0 ? 0.16 + settle : 0.05); const cy = Math.cos(0.62); const sy = Math.sin(0.62); const fx = mad(mul(r, cy), T, sy); const A = norm(mad(g, fx, lean)); const Bx = norm(sub(fx, mul(A, dot(fx, A)))); const Bz = cross(Bx, A); const c = mad(mad(q, g, 2.0 + y), r, 0.25); const k = 4.2;
      things.push({ mesh: 'anchor', p: toCam(c), m: [Bx, A, Bz].map(dirCam), k, style: 0, lines: 1 });
      for (let i = 0; i < 26; i++) { const h = k * 0.98 + i * 1.2; const sway = x > 0 ? 0.35 * Math.sin(i * 0.5 - x * 6) * Math.exp(-x * 1.1) * Math.min(1, i / 5) + i * i * 0.01 : 0; const o = mad(mad(c, A, h), fx, sway); const od = i % 2; things.push({ mesh: 'link', p: toCam(o), m: (od ? [Bz, A, mul(Bx, -1)] : [Bx, A, Bz]).map(dirCam), k: 1.48, style: 0, lines: 1 }); }
      if (x > 0) { st.shake = 0.5 * Math.exp(-x * 3.2); st.burst = { p: toCam(mad(q, g, -1.8)), g: dirCam(g), r: dirCam(r), f: dirCam(T), x: x * BEAT }; }
      const pop = (key, at0, y0, size, x0) => { if (e < at0 - 0.3) return; const i = back(seg(e, at0 - 0.3, at0 + 0.25), 1.5); const o = inQ(seg(e, 33.6, 33.95)); const D = 8; const kk = PX(D, FOV); put({ key, p: [(x0 - 540) * kk, (960 - lerp(1750, y0, i)) * kk - o * 9, D * (1 - 0.05 * seg(e, at0, 33.7)) * lerp(1, 0.5, o)], yaw: 0, pitch: 0, roll: (1 - i) * 0.5, h: size * kk, ink: 0, front: 1, a: 1 }); };
      pop('this1', 30.05, 1368, 116, 838); pop('this2', 30.3, 1368, 116, 414);
      if (e > 31.9) { const u = seg(e, 31.9, 34.3); const mv = norm(mad(mul(r, -1), T, -0.25)); const up = norm(mad(g, mv, 0.05)); const side = norm(cross(up, mv)); things.push({ mesh: 'net', p: toCam(mad(mad(mad(q, r, lerp(26, -30, u)), T, 5), g, 0.6)), m: [side, up, mul(mv, -1)].map(dirCam), k: 3.6, style: 0, lines: 1 }); }
    }
    // ==== the day part runs on its own clock (see camera): 37 is the burst, 43.5 the blink
    e -= 2;
    // ==== 9. day. The line is printed on the map; the words stand on it
    if (e >= 37 && e < 43.72) {
      const s0 = LENGTH - 16; const M = at(s0); const hd = norm(sub(at(s0 + 30), M)); const r = norm(cross(hd, M)); const n = []; for (let i = 0; i <= 200; i++) { const s = LENGTH - 700 + (i / 200) * 700; n.push([...toCam(mul(at(s), R + 0.5)), s]); } st.threads.push({ pts: n, r: 0.55, min: 9, glow: 0, ink: 1, flow: e });
      const stand = (key, a, z, y, size, dx = 0) => { if (e < a - 0.25 || e > z + 0.3) return; const i = back(seg(e, a - 0.25, a + 0.3), 1.35); const o = inC(seg(e, z, z + 0.3)); const D = 100; const kk = PX(D, FOV); put({ key, p: [(540 + dx - 540) * kk, (960 - lerp(y + 420, y, i) - o * 1500) * kk, D], yaw: 0, pitch: lerp(-1.3, 0, i) + o * 0.9, roll: 0, h: size * kk, ink: 1, a: Math.min(1, i * 3) }); };
      stand('arrived1', 37.35, 39.3, 560, 200); stand('arrived2', 37.7, 39.38, 790, 250); stand('howlong1', 39.6, 41.6, 560, 220); stand('howlong2', 40.0, 41.68, 800, 250);
      const lid = e > 43.1 ? inQ(seg(e, 43.1, 43.5)) : 0; const D = 90; const kk = PX(D, FOV); if (e > 41.6) { const i = back(seg(e, 41.65, 42.1), 1.6); put({ key: 'blink', p: [0, 0, D], yaw: 0, pitch: lerp(-1.2, 0, i), roll: 0, h: 318 * kk, ink: 1, a: 1, sx: 1 + 0.3 * lid, sy: Math.max(0.02, i * (1 - lid) + 0.02) }); } st.lids = 0.13 * bump(e, 41.9, 42.35, 43.0) + lid;
    }
    // ==== 10. what happened behind the eyelids, then the way there and back
    if (e >= 43.5) { st.lids = 1 - outC(seg(e, 43.72, 44.02)); st.streak = seg(e, 43.5, 43.72); }
    if (e >= 43.72) {
      const pts = []; for (let i = 0; i <= 300; i++) { const s = (i / 300) * LENGTH; const q = toCam(mul(at(s), R)); pts.push([q[0] / (q[2] * cam.fov), q[1] / (q[2] * cam.fov), s]); } // screen, in half heights
      st.route = pts; const go = smoother(seg(e, 44.05, 44.85)); const come = smoother(seg(e, 45.05, 45.85)); st.pulse = e < 45.0 ? go : 1 - come; st.pulseOn = e > 44 && e < 46.2 ? 1 : 0; st.lines = 1 - smooth(seg(e, 46.7, 47.6)); st.reel = seg(e, 47, 49.25);
      const flat = (key, a, z, x, y, size, from) => { if (e < a - 0.3 || e > z + 0.35) return; const i = back(seg(e, a - 0.3, a + 0.25), 1.3); const o = inC(seg(e, z, z + 0.35)); const D = 10; const kk = PX(D, FOV); put({ key, p: [(x - 540 + from * (1 - i) * 900 - from * o * 1100) * kk, (960 - y) * kk, D], yaw: from * (1 - i) * -0.9, pitch: 0, roll: 0, h: size * kk, ink: 1, a: Math.min(1, i * 3) }); };
      flat('went', 44.25, 46.75, 735, 470, 200, 1); flat('came', 45.25, 46.85, 390, 1240, 200, -1);
      const px = (p) => [540 + p[0] * 960, 960 - p[1] * 960]; const pa = px(pts[0]); const pz = px(pts[300]); if (e < 47.2) { flat('jeddah', 43.75, 46.6, pa[0] - 120, pa[1] - 6, 74, 0); flat('marseille', 43.75, 46.6, pz[0] - 10, pz[1] - 74, 74, 0); }
      st.logo = { mark: seg(e, 47.2, 49.25), word: e - 49.3 };
    }
    return st;
  };
  return { state, camera, base, sOf, Q, railH };
}
