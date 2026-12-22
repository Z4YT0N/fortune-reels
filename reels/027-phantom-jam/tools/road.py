"""The roads are the FortuneCode mark: middle lines of its two bands, in metres, from assets/logo/mark.svg -> data/road.json.
   python tools/road.py"""
import json, os, numpy as np
from scipy.ndimage import gaussian_filter1d
from mark_outline import ds, parse
L = 245.0  # metres around the closed road: 21 cars, then 22
def resample(p, n, closed):
    p = np.asarray(p, float)
    if closed: p = np.vstack([p, p[:1]])
    d = np.hypot(*np.diff(p, axis=0).T); keep = np.r_[True, d > 1e-9]; p = p[keep]; d = np.hypot(*np.diff(p, axis=0).T); s = np.r_[0, np.cumsum(d)]
    u = np.linspace(0, s[-1], n, endpoint=not closed); return np.c_[np.interp(u, s, p[:, 0]), np.interp(u, s, p[:, 1])], s[-1]
def middle(a, b, closed, n):
    a, _ = resample(a, 3000, closed); b, _ = resample(b, 3000, closed); out = []
    for i, q in enumerate(a):  # the nearest point of the other edge; on an open band only near the same place along it
        d = ((b - q) ** 2).sum(1)
        if not closed: d = d + 1e9 * (np.abs(np.arange(3000) - i) > 330)
        out.append((q + b[np.argmin(d)]) / 2)
    m, _ = resample(out, 2400, closed); m = np.c_[[gaussian_filter1d(m[:, k], 9, mode='wrap' if closed else 'nearest') for k in (0, 1)]].T
    return resample(m, n, closed)
A = parse(ds[0]); outer, inner = max(A, key=lambda p: resample(p, 400, True)[1]), min(A, key=lambda p: resample(p, 400, True)[1])
a, la = middle(inner, outer, True, 1200)
B = [q for q in parse(ds[1])[0]]
# the band is one outline: left side up from the stem, a cut, right side back. Split it at the two straight cuts.
P = np.array(B[:-1] if B[0] == B[-1] else B); seg = np.hypot(*(np.roll(P, -1, 0) - P).T); print('long straight parts', [(int(i), float(seg[i]), P[i].tolist()) for i in np.argsort(-seg)[:4]])
i0, i1 = sorted(np.argsort(-seg)[:2]); s1 = P[i0 + 1:i1 + 1]; s2 = np.vstack([P[i1 + 1:], P[:i0 + 1]])[::-1]
b, lb = middle(s1, s2, False, 900)
if b[0, 1] < b[-1, 1]: b = b[::-1]
k = L / la; c = np.array([256., 242.4]); wid = np.mean([np.sqrt(((np.asarray(resample(outer, 2000, True)[0]) - q) ** 2).sum(1).min()) for q in a[::40]]) * 2
A_ = (a - c) * k; B_ = (b - c) * k
# travel: up the long diagonal, so the closed road is driven counter-clockwise on the page
d = A_[1] - A_[0]; mid = np.argmin(((A_ - np.array([(255 - 256) * k, (217 - 242.4) * k])) ** 2).sum(1)); t = A_[(mid + 5) % 1200] - A_[mid - 5]
if t[0] < 0: A_ = A_[::-1]
# the line the cars drive: the middle line with its tight corner cut
car = np.c_[[gaussian_filter1d(A_[:, j], 1200 * 3.2 / L, mode='wrap') for j in (0, 1)]].T; car, lc = resample(car, 1200, True)
D = ((car[:, None] - B_[None]) ** 2).sum(2); ia, ib = np.unravel_index(D.argmin(), D.shape)
print('units', la, lb, 'k', k, 'width m', wid * k, 'car line', lc, 'closest', ia, ib, D.min() ** .5, car[ia], B_[ib])
json.dump({'L': L, 'k': k, 'width': round(wid * k, 3), 'A': np.round(A_, 4).tolist(), 'B': np.round(B_, 4).tolist(), 'car': np.round(car, 4).tolist(), 'touchA': int(ia), 'touchB': int(ib)}, open(os.path.join(os.path.dirname(__file__), '..', 'data', 'road.json'), 'w'))
if __name__ == '__main__':
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (1000, 960), 'white'); g = ImageDraw.Draw(im); S = 8; f = lambda q: [(500 + x * S, 480 + y * S) for x, y in q]
    for q in A + parse(ds[1]): g.line(f([((x - 256) * k, (y - 242.4) * k) for x, y in q]), fill=(180, 180, 180), width=2)
    g.line(f(A_), fill=(0, 120, 0), width=2); g.line(f(car), fill=(0, 0, 220), width=2); g.line(f(B_), fill=(200, 0, 0), width=2)
    for i in range(0, 1200, 100): g.text(f([car[i]])[0], str(i), fill=0)
    for i in range(0, 900, 100): g.text(f([B_[i]])[0], str(i), fill=(200, 0, 0))
    im.save(os.path.join(os.path.dirname(__file__), '..', 'out', 'road.png'))
