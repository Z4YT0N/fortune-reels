// The film: camera, words and staging for any moment t (seconds). Pure: no memory between frames.
import { tau, b, BEAT, CUE, DURATION } from './timeline.mjs';
import { clamp, lerp, ease } from './engine.js';
import { HS, NC, GREEN, ramp } from './world.mjs';
const V3 = { add: (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub: (a, b) => a.map((x, i) => x - b[i]), mix: (a, b, p) => a.map((x, i) => x + (b[i] - x) * p), len: (a) => Math.hypot(...a), norm: (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
export { V3 };
const RAD = Math.PI / 180; const UP = [0, 1, 0];
/** A camera on a sphere around a target. yaw 0 looks up the page, 90 looks from the right; f is the focal length in half frame widths. */
export const orbit = (target, yaw, pitch, dist, f, o = {}) => { const y = yaw * RAD, p = pitch * RAD; const dir = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; return { pos: V3.add(target, dir, dist), at: target, up: V3.norm(V3.add([-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)], [0, 0, 0])), f, lens: 0, focus: dist, R: dist * 0.75 + 20, yaw, pitch, dist, ...o }; };
/** From one camera to the next along an arc: the target slides, the angle turns the short way, the distance scales. */
const blend = (A, B, p) => { if (p <= 0) return A; if (p >= 1) return B; let d = (B.yaw - A.yaw) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; const g = (x, y) => Math.exp(lerp(Math.log(x), Math.log(y), p)); const dist = g(A.dist, B.dist); return orbit(V3.mix(A.at, B.at, p), A.yaw + d * p, lerp(A.pitch, B.pitch, p), dist, g(A.f, B.f), { lens: lerp(A.lens, B.lens, p), focus: g(A.focus, B.focus), R: lerp(A.R, B.R, p) }); };
export const GATE = 78; // metres along the road: the line on the asphalt that sounds when a car crosses it
export const WHITE = [0.871, 0.880, 0.888], GREENC = [0, 0.708, 0.0331];

export function makeFilm(world) {
  const { car, onA, onSlip } = world;
  const beatOf = (t) => t / BEAT;
  function height(t) { const fold = 1 - clamp((t - CUE.fold) / (CUE.land - CUE.fold)) ** 2.3; /* it falls: slow at first, hardest at the end */ return { fold: Math.max(fold, 0.004), now: tau(t) }; }
  const plane = (t) => { const h = height(t); return h.now * HS * h.fold; };
  // --- the camera -------------------------------------------------------------------------------------------------
  const P = (t, x, z, dy = 0) => [x, plane(t) + dy, z];
  const dirA = (s) => { const p = onA(s - 0.6), q = onA(s + 0.6); return V3.norm([q[0] - p[0], 0, q[1] - p[1]]); };
  const yawOf = (d) => Math.atan2(-d[0], -d[2]) / RAD; // camera behind something that travels along d
  const settle = (t, a, T = b(0.5)) => (t < a ? t : a + T * (1 - Math.exp(-(t - a) / T))); // a clock that comes to rest shortly after a: the old camera stops turning while the next one takes over
  const wide = (metres, f) => (metres * f) / 2; // the distance at which the frame is that many metres wide
  const rigs = {
    hook: (t) => orbit(P(t, -2.6, -22 - 0.5 * t), -9 + 2.6 * t, 60 - 1.2 * t, wide(48 - 1.6 * t, 2.6), 2.6, { lens: 0.22, R: 66 }),
    drive: (t) => { const k = clamp((t - b(3.4)) / b(4)); return orbit(P(t, -36.5, 9), -6 - 4 * k, 58 - 3 * k, wide(51 - 3 * k, 2.6), 2.6, { lens: 0.2, R: 66 }); },
    side: (t) => { const k = ramp(t, b(7), b(11.4)); return orbit([-18, plane(t) - 6, -14], -24 + 104 * k, 25 - 3 * k, wide(98, 2.6), 2.6, { R: 100 }); },
    tap: (t) => { const c = car(0, tau(t)), e = car(0, tau(settle(t, b(14)))); const q = onA(c.s - 3.2), d = dirA(e.s - 2); const k = t - b(11.6); return orbit([q[0], plane(t) + 0.4, q[1]], yawOf(d) + 9 - 4 * k, 47 + 2 * k, 17.5 - 0.7 * k, 1.75, { lens: 0.06, R: 30 }); },
    grow: (t) => { const k = clamp((t - b(14)) / b(8)); return orbit(P(t, -18.5 + k, -5, -13), 33 - 23 * k, 32 + 5 * k, wide(90 + 2 * k, 2.6), 2.6, { R: 105 }); },
    bet: (t) => { const k = t - b(22), q = ramp(t, b(24), b(25)); return orbit(P(t, lerp(10, -2.5, q), 24), 2 - 1.0 * k, 54, wide(53 + 3 * q, 2.3), 2.3, { lens: 0.12, R: 62 }); },
    join: (t) => { const c = car(GREEN, tau(t)); const k = clamp((t - b(26.6)) / b(3.6)); return orbit([c.x + 2, plane(t) + 0.5, c.z - 2], lerp(12, -108, k * k * (3 - 2 * k)), 46, wide(36, 2.1), 2.1, { lens: 0.12, R: 48 }); },
    strut: (t) => { // the bar between the two cars swings with the road; the camera follows its average over one beat, so the picture never jerks
      let x = 0, z = 0, len = 0, c = 0, d = 0, n = 0; for (let i = -5; i <= 5; i++) { const q = strut(Math.max(t + b(i * 0.11), CUE.merge + 0.02)); const w = 1 - Math.abs(i) / 6.5; const e = strut(Math.max(settle(t, b(36.9)) + b(i * 0.11), CUE.merge + 0.02)).e; x += q.mid[0] * w; z += q.mid[2] * w; len += q.len * w; c += e[0] * w; d += e[2] * w; n += w; } len /= n; const blow = t < CUE.hit ? 0 : Math.exp(-(t - CUE.hit) * 5) * (1 - Math.exp(-(t - CUE.hit) * 40));
      return orbit([x / n, plane(t) + 0.8, z / n], Math.atan2(-d, c) / RAD, 50, wide(1.2 * (len + 12), 2.3) * (1 - 0.07 * blow), 2.3, { lens: 0.1, R: len * 1.2 + 34 }); },
    vase: (t) => { const k = clamp((t - b(37)) / b(9)), q = ramp(t, b(42), b(46)); return orbit(P(t, lerp(-18, -3, q), -8, lerp(-46, -40, q)), 33 - 33 * k, 30, wide(lerp(97, 128, q), 3.6), 3.6, { R: 175 }); },
    top: (t) => orbit([0, plane(t), 45.6], 0, 89.99, wide(152, 5.5), 5.5, { R: 100 }),
  };
  const SHOTS = [['hook'], ['drive', b(3.3), b(5.2)], ['side', b(6.6), b(8.4)], ['tap', b(10.1), b(11.5)], ['grow', b(13.9), b(15.8)], ['bet', b(20.8), b(22.6)], ['join', b(26), b(27.8)], ['strut', b(29.4), b(31.6)], ['vase', b(37), b(39.4)], ['top', b(45.3), b(48)]];
  function camera(t) { let c = rigs.hook(t); for (let i = 1; i < SHOTS.length; i++) { const [n, a, z] = SHOTS[i]; if (t <= a) break; const p = ramp(t, a, z); c = p >= 1 ? rigs[n](t) : blend(c, rigs[n](t), p); } return c; }
  /** The free distance between the coded car's nose and the tail in front of it, as a straight strut. */
  function strut(t) { const sec = Math.max(tau(t), world.tj + 0.05); const g = car(GREEN, sec), l = car(17, sec); const a = [g.x + g.c * 2.5, 0, g.z + g.d * 2.5], z = [l.x - l.c * 2.5, 0, l.z - l.d * 2.5]; const d = V3.sub(z, a); const len = V3.len(d); return { a, z, len, e: d.map((x) => x / len), mid: V3.mix(a, z, 0.5), road: world.mod(l.s - g.s) }; }
  // --- the words: every one is printed upward in layers, like the road ----------------------------------------------
  const flat = (yaw) => { const y = yaw * RAD; return { U: [Math.cos(y), 0, -Math.sin(y)], V: [-Math.sin(y), 0, -Math.cos(y)], N: UP }; };
  function words(t) {
    const out = []; const py = plane(t); const put = (id, a, z, o) => { if (t < a || t > z + 0.35) return; const g = a <= 0 ? 1 : ease.outCubic(clamp((t - a) / 0.42)); const s = 1 - ease.inCubic(clamp((t - z) / 0.32)); const k = g * s; if (k < 0.01) return; out.push({ id, thick: (o.thick ?? 0.9) * k, layers: 10, col: WHITE, em: 1, rise: k, ...o, C: [o.C[0], py + (o.C[1] ?? 0.1) + (o.thick ?? 0.9) * k, o.C[2]] }); };
    put('hook0', -9, b(4.4), { C: [0.2, 0, -39.5], size: 7.0, ...flat(-6), thick: 1.2 }); put('hook1', -9, b(4.5), { C: [-1.2, 0, -28.5], size: 7.0, ...flat(-6), thick: 1.2 });
    put('nothing', CUE.nothing - 0.06, b(6.9), { C: [-39.5, 0, 7.5], size: 8.6, ...flat(-8), thick: 1.2 });
    { const c = camera(t); const f = V3.norm(V3.sub(c.at, c.pos)); const r = V3.norm(V3.cross(f, UP)); const u = V3.cross(r, f); if (t > b(7.4) && t < b(10.6)) { const k = ease.outCubic(clamp((t - b(7.4)) / 0.4)) * (1 - ease.inCubic(clamp((t - b(9.8)) / 0.3))); const C = V3.add(c.at, u, 34); out.push({ id: 'back', C, size: 14.5, U: r, V: u, N: f.map((x) => -x), thick: 1.6, layers: 10, col: WHITE, em: 1, wipe: [1 - k, 1, 0, 1] }); } }
    { const c = car(0, tau(t)); const k = ramp(t, b(12), b(12.3)) * (1 - ramp(t, b(14.2), b(14.9))); if (k > 0.01) for (let i = 0; i < 2; i++) { const s = c.s - 4.7 - i * 2.0; const p = onA(s), d = dirA(s); out.push({ id: `touch${i}`, C: [p[0], py + 0.05, p[1]], size: 1.36, U: [-d[2], 0, d[0]], V: d, N: UP, thick: 0.01, layers: 1, col: WHITE.map((x) => x * k), em: 1, wipe: [0, 1, 1 - k, 1] }); } }
    put('add0', CUE.bet, b(23.75), { C: [15.8, 0, 26], size: 5.1, ...flat(0) }); put('add1', CUE.bet + 0.12, b(23.8), { C: [15.8, 0, 33], size: 5.1, ...flat(0) });
    put('less', CUE.ask, b(26.6), { C: [7.8, 0, 38], size: 4.6, ...flat(0) }); put('more', CUE.ask + 0.25, b(26.6), { C: [-16.3, 0, 38], size: 4.6, ...flat(0) });
    { const q = strut(t); const k = ease.outCubic(clamp((t - b(30.6)) / 0.5)) * (1 - ramp(t, b(37.5), b(38.5))); if (k > 0.01 && t > CUE.merge) { const right = q.e; const inward = V3.norm(V3.cross(UP, right)); const tilt = 0.32; const blow = t < CUE.hit ? 0 : Math.exp(-(t - CUE.hit) * 6), tint = ramp(t, CUE.hit - 0.02, CUE.hit + 0.1) * (1 - ramp(t, b(35.6), b(37))); /* the wave lands on the word: it swells, turns green, and shortens */ out.push({ id: 'gap', C: [q.mid[0], py + 0.5 + 0.7 * k, q.mid[2]], size: 6.2 * (1 + 0.3 * blow), stretch: Math.max(q.len - 1.0, 1.5), U: right, V: V3.norm(V3.add(inward, UP, tilt)), N: V3.norm(V3.add(UP, inward, -tilt)), thick: (0.8 + 1.4 * blow) * k, layers: 10, col: V3.mix(WHITE, GREENC, tint), em: 1 }); } }
    if (t > b(49.6)) { const k = ease.outCubic(clamp((t - CUE.logo) / 0.5)); if (k > 0) out.push({ id: 'brand', C: [0, 0.2, 72.5], size: 1, w: 86, ...flat(0), thick: 0.01, layers: 1, col: WHITE, em: 1, keep: 1, wipe: [0, k, 0, 1] }); for (let i = 0; i < 2; i++) { const q = ease.outCubic(clamp((t - (i ? CUE.last : CUE.line)) / 0.5)); if (q > 0) out.push({ id: `end${i}`, C: [0, 0.2, 92.5 + i * 12.5], size: 8.6, ...flat(0), thick: 0.01, layers: 1, col: WHITE, em: 1, wipe: [1 - q, 1, 0, 1] }); } }
    return out;
  }
  // words on the wall: s, t = the place on the road and the moment of the traffic they are centred on. The rising road uncovers them
  function wall(t) { const x = beatOf(t); if (x > 14 && x < 23) return { id: 'all', s: 79, t: 32.2, size: 7.8, col: WHITE }; if (x > 38 && x < 47.6) return { id: 'go', s: 80, t: 151.4, size: 11, col: WHITE }; return null; }
  function state(t) {
    const { fold, now } = height(t); const py = now * HS * fold; const cam = camera(t); const x = beatOf(t);
    const lift = ramp(t, b(20.3), b(22.3)) * (1 - ramp(t, b(29.9), b(31.9))), yb = Math.max(0.9, py * lift); /* the side road waits on the ground, brings the car up, goes back down */ const cars = []; const F = 150 * ease.inOutCubic(clamp((t - CUE.flood) / b(1.9))); const g = car(GREEN, now);
    for (let c = 0; c < NC; c++) { const q = car(c, now); let z = 1, lamp = q.lamp, head = 0; const ds = Math.abs(world.mod(q.s - g.s + world.L / 2) - world.L / 2); if (F > 0) z = 1 - ramp(F, ds - 4, ds + 10); if (c === GREEN) head = ramp(t, CUE.power, CUE.power + 0.15) * (1 - 0.65 * ramp(t, b(36), b(40))); if (x > 45) { lamp *= 1 - ramp(t, b(45), b(47)); head *= 1 - ramp(t, b(45), b(47)); }
      const shadeC = c === GREEN ? V3.mix([0.05, 0.055, 0.058], [0.0, 0.62, 0.04], ramp(t, CUE.power - 0.05, CUE.power + 0.2)) : [[0.50, 0.51, 0.52], [0.34, 0.35, 0.36], [0.60, 0.61, 0.62], [0.42, 0.43, 0.44]][(c * 7) % 4];
      cars.push({ x: q.x, z: q.z, c: q.c, d: q.d, lamp, dive: clamp(q.acc * -0.012, -0.03, 0.04), rise: z, head, paint: shadeC, dy: c === GREEN && t < b(26) ? yb - py : 0 }); }
    const gate = x > 37 && x < 48 ? (() => { const p = world.passes(GATE, now - 1.6, now); const l = p[p.length - 1]; return l ? Math.exp(-(now - l.sec) * 2.6) : 0; })() : 0;
    const p0 = 7.5, p1 = world.SL - 1.0; const ext = ramp(t, b(24.8), b(26)), ret = ramp(t, b(30.2), b(31.4)); // the plank slides out of the stem and back
    return { t, now, fold, py, yb, cam, cars, words: words(t), wall: wall(t), gate, gateS: GATE, gateOn: ramp(t, b(37.4), b(38)) * (1 - ramp(t, b(46), b(47))), plank: ext > 0 && ret < 1 ? [p0 + (p1 - p0) * 0, p0 + (p1 - p0) * ext * (1 - ret)] : null, flood: F, floodS: world.mod(g.s), flat: ramp(t, b(47.6), b(49.2)),
      deep: x < 6 ? 1 : 1 - ramp(t, b(6.4), b(8)) + ramp(t, b(21), b(22.5)) * (1 - ramp(t, b(36.5), b(39))), ghost: ramp(t, b(6.8), b(7.8)) * (1 - ramp(t, b(10.2), b(11.4))), shutter: 0.5 + 0.5 * ramp(t, b(7.4), b(8)) * (1 - ramp(t, b(10), b(10.8))), key: 1.55, amb: 0.42, bloom: 0.10 * (1 - 0.6 * ramp(t, b(47.6), b(49.2))), vig: 1 - ramp(t, b(47.5), b(49)) };
  }
  return { state, camera, plane, strut };
}
