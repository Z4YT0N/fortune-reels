"""Does a still frame give the cat away? Compares the dots on her with the dots of the ground, frame by frame.
usage: python tools/still_test.py [out.png frame...]"""
import sys, numpy as np
from PIL import Image, ImageDraw
buf = open('assets/data/cat.dots', 'rb').read()
ng, nf, nt, frain = np.frombuffer(buf, '<i4', 4)
gd = np.frombuffer(buf, np.dtype([('x', '<i2'), ('y', '<i2'), ('b', '<i2'), ('d', '<i2'), ('r', 'u1'), ('_', 'u1')]), ng, 16)
idx = np.frombuffer(buf, '<i4', nf + 1, 16 + ng * 10)
cd = np.frombuffer(buf, np.dtype([('x', '<i2'), ('y', '<i2'), ('s', 'u1'), ('r', 'u1'), ('f', 'u1'), ('b', 'u1'), ('id', '<u2')]), nt, 16 + ng * 10 + (nf + 1) * 4)
def frame(f):
    g = gd[(gd['b'] <= f) & (gd['d'] > f)]; c = cd[idx[f]:idx[f + 1]]
    return np.r_[g['x'], c['x']] / 16, np.r_[g['y'], c['y']] / 16, np.r_[np.zeros(len(g)), np.ones(len(c))], np.r_[g['r'], c['r']]
def nn(x, y, k=6):
    P = np.c_[x, y]; out = np.empty((len(x), k)); 
    for a in range(0, len(x), 800):
        d = ((P[a:a + 800, None] - P[None]) ** 2).sum(-1); d.sort(1); out[a:a + 800] = np.sqrt(d[:, 1:k + 1])
    return out
acc = {0: [], 1: []}
for f in range(4, frain, 45):
    x, y, c, r = frame(f); ins = (x > 40) & (x < 1040) & (y > 40) & (y < 1880); d = nn(x, y)
    for k in (0, 1): m = ins & (c == k); acc[k].append(np.c_[d[m, 0], d[m, 1:4].mean(1), d[m, 5], r[m]])
A, B = np.concatenate(acc[0]), np.concatenate(acc[1])
print('dots compared: ground %d, cat %d' % (len(A), len(B)))
for i, n in enumerate(['nearest neighbour px', 'neighbours 2-4 px', 'sixth neighbour px', 'size code']):
    a, q = A[:, i], B[:, i]; s = np.sqrt((a.var() + q.var()) / 2); u = np.random.default_rng(1); auc = (u.choice(a, 60000) < u.choice(q, 60000)).mean()
    print('%-22s ground %.2f ± %.2f   cat %.2f ± %.2f   effect %.2f sd   AUC %.3f' % (n, a.mean(), a.std(), q.mean(), q.std(), (q.mean() - a.mean()) / s, auc))
if len(sys.argv) > 2:
    fs = [int(v) for v in sys.argv[2:]]; S = 2; im = Image.new('RGB', (1080 * len(fs), 1920), (18, 20, 22)); dr = ImageDraw.Draw(im)
    for i, f in enumerate(fs):
        x, y, c, r = frame(f)
        for a, q, k, e in zip(x, y, c, r): R = 3.6 + 2.2 * e / 255; dr.ellipse([i * 1080 + a - R, q - R, i * 1080 + a + R, q + R], fill=(214, 217, 220))
    im.save(sys.argv[1])
