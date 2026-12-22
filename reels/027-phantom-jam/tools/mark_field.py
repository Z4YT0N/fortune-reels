"""Distance to the edge of the FortuneCode mark, and its outlines, in the road's metres: the road is cut from the logo itself.
   python tools/mark_field.py  ->  data/mark.field (float32, N x N, inside negative; second plane: 0 band A, 1 band B), data/outline.json"""
import json, os, numpy as np
from scipy.spatial import cKDTree
from mark_outline import ds, parse
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '..', 'data'); k = json.load(open(os.path.join(DATA, 'road.json')))['k']; c = np.array([256., 242.4]); N = 1536; R = 66.
def dense(p, n):
    p = np.vstack([p, p[:1]]); d = np.hypot(*np.diff(p, axis=0).T); q = p[np.r_[True, d > 1e-9]]; s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; u = np.linspace(0, s[-1], n, endpoint=False); return np.c_[np.interp(u, s, q[:, 0]), np.interp(u, s, q[:, 1])]
def cover(loops, g):  # even-odd rule, exact at every sample: where each row crosses the outline
    m = np.zeros((len(g), len(g)), bool); a = np.vstack([p for p in loops]); b = np.vstack([np.roll(p, -1, 0) for p in loops])
    for j, y in enumerate(g):
        h = (a[:, 1] <= y) != (b[:, 1] <= y); x = np.sort(a[h, 0] + (y - a[h, 1]) / (b[h, 1] - a[h, 1]) * (b[h, 0] - a[h, 0])); m[j] = np.searchsorted(x, g) % 2 == 1
    return m
g = (np.arange(N) + .5) / N * 2 * R - R; X, Y = np.meshgrid(g, g); pts = np.c_[X.ravel(), Y.ravel()]; F = []; outs = []
for d in ds:
    loops = [(np.asarray(p) - c) * k for p in parse(d)]; inside = cover(loops, g).ravel()
    E = np.vstack([dense(p, 24000) for p in loops]); dist = cKDTree(E).query(pts, workers=2)[0]; F.append(np.where(inside, -dist, dist).reshape(N, N)); outs.append([np.round(dense(p, 1000), 3).tolist() for p in loops]); print(len(loops), 'outlines', inside.mean())
A, B = F; road = json.load(open(os.path.join(DATA, 'road.json'))); L = road['L']
sa = cKDTree(np.array(road['car'])).query(pts, workers=2)[1] / len(road['car']) * 2 * np.pi; Bl = np.array(road['B']); lb = np.r_[0, np.cumsum(np.hypot(*np.diff(Bl, axis=0).T))]; sb = lb[cKDTree(Bl).query(pts, workers=2)[1]].reshape(N, N)
# r: distance to the edge; g: 0 on band A, 1 + metres from the foot of the stem on band B; b, a: place on the closed road as cosine and sine
np.stack([np.minimum(A, B), np.where(B < A, 1 + sb, 0), np.cos(sa).reshape(N, N), np.sin(sa).reshape(N, N)], -1).astype('<f4').tofile(os.path.join(DATA, 'mark.field')); json.dump({'N': N, 'R': R, 'A': outs[0], 'B': outs[1]}, open(os.path.join(DATA, 'outline.json'), 'w'))
