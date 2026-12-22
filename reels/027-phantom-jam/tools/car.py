"""The car: one soft shape described by distances, turned into a mesh. Own design, no maker's model.
   python tools/car.py  ->  data/car.mesh (+ data/car.json).  x forward, y up, z to the side, metres, origin on the road."""
import json, os, numpy as np
from skimage.measure import marching_cubes
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '..', 'data')
V = np.maximum
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def rrect(x, z, hx, hz, r): qx, qz = np.abs(x) - hx + r, np.abs(z) - hz + r; return np.hypot(V(qx, 0), V(qz, 0)) + np.minimum(V(qx, qz), 0) - r
def extrude(d, h, r): a, b = d + r, h + r; return np.hypot(V(a, 0), V(b, 0)) + np.minimum(V(a, b), 0) - r
def body(x, y, z):
    # lower body: a pebble that is a little lower at the nose; the plan narrows at both ends
    top = .92 + .05 * np.tanh(-(x - .2) * 1.2) - .10 * np.clip((x - 1.3) / 1.1, 0, 1) ** 2
    plan = rrect(x + .02, z * (1 + .035 * np.abs(x / 2.35) ** 4), 2.36, 1.03, .62)
    low = extrude(plan, np.abs(y - (top + .24) / 2) - (top - .24) / 2, .20)
    # greenhouse: an arc from the hood to the tail, narrower toward the roof
    u = (x + .32) / 1.86; arc = .66 + .84 * np.sqrt(np.clip(1 - np.abs(u) ** 2.35, 1e-4, 1)); wid = .93 - .34 * np.clip((y - .9) / .62, 0, 1.4)
    cab = smax(smax((y - arc) * .72, np.abs(z) - wid, .20), np.abs(x + .32) - 1.80, .1); cab = V(cab, .5 - y)
    d = smin(low, cab, .16)
    for cx in (-1.44, 1.42): d = smax(d, -V(np.hypot(x - cx, y - .37) - .45, .66 - np.abs(z)), .035)
    return d
def wheels(x, y, z):
    d = np.full_like(x, 9.)
    for cx in (-1.44, 1.42):
        r = np.hypot(x - cx, y - .37); t = extrude(r - .37, np.abs(np.abs(z) - .885) - .125, .05); t = V(t, -(V(r - .25, .975 - np.abs(z)))); d = np.minimum(d, t)
    return d
def mesh(f, step, lo, hi):
    g = [np.arange(a, b + step, step) for a, b in zip(lo, hi)]; X, Y, Z = np.meshgrid(*g, indexing='ij'); v, t, _, _ = marching_cubes(f(X, Y, Z), 0., spacing=(step,) * 3); v = v + np.array(lo); e = 1e-3; n = np.stack([f(*(v + e * np.eye(3)[k]).T) - f(*(v - e * np.eye(3)[k]).T) for k in range(3)], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; flip = (np.cross(b - a, c - a) * n[t[:, 0]]).sum(1) < 0; t = t.copy(); t[flip] = t[flip][:, ::-1]; return v, n, t
out = []; head = {}
for name, sb, sw in (('fine', .045, .045), ('rough', .11, .12)):
    v, n, t = mesh(body, sb, (-2.6, .05, -1.25), (2.6, 1.7, 1.25)); w, m, s = mesh(wheels, sw, (-2., -.1, -1.15), (2., .9, 1.15))
    P = np.c_[np.vstack([v, w]), np.vstack([n, m]), np.r_[np.zeros(len(v)), np.ones(len(w))]].astype('<f4'); I = np.vstack([t, s + len(v)]).astype('<u4')
    head[name] = {'vert': [sum(len(q) for q in out), len(P)], 'index': [sum(len(q) for q in out) + P.nbytes, I.size]}; out += [P.tobytes(), I.tobytes()]; print(name, len(P), 'points', len(I), 'triangles', 'size', v.min(0).round(2), v.max(0).round(2))
open(os.path.join(DATA, 'car.mesh'), 'wb').write(b''.join(out)); json.dump(head, open(os.path.join(DATA, 'car.json'), 'w'))
