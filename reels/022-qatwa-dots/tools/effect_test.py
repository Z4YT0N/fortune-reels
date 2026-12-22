"""Does the illusion survive the codec? Reads frames from an encoded file and asks two questions with the baked cat as the key:
  still : can one frame tell the cat from the ground? (brightness, contrast, sharpness, at the size of a paw)   0.50 = no
  motion: can two frames tell them apart? (what changed between them)                                            1.00 = yes
usage: python tools/effect_test.py out/film.mp4 [--save out/dir]    numbers are AUC, per frame and in the mean"""
import subprocess, sys, os, numpy as np
from PIL import Image, ImageDraw
args = sys.argv[1:]
buf = open('assets/data/cat.dots', 'rb').read(); ng, nf, nt, frain = np.frombuffer(buf, '<i4', 4)
idx = np.frombuffer(buf, '<i4', nf + 1, 16 + ng * 10); cd = np.frombuffer(buf, np.dtype([('x', '<i2'), ('y', '<i2'), ('s', 'u1'), ('r', 'u1'), ('f', 'u1'), ('b', 'u1'), ('id', '<u2')]), nt, 16 + ng * 10 + (nf + 1) * 4)
mp4 = args[0]; save = args[args.index('--save') + 1] if '--save' in args else None
w, h = map(int, subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', mp4], text=True).strip().split('x')); k = w / 1080
def grab(f, n=1): # frame f and the next ones, luma
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', '%.4f' % max(0, (f - 0.4) / 30), '-i', mp4, '-frames:v', str(n), '-f', 'rawvideo', '-pix_fmt', 'gray', '-']); return np.frombuffer(raw, 'u1').reshape(-1, h, w).astype(np.float32)
blur = lambda a, r: box(a[: h // 4 * 4, : w // 4 * 4].reshape(h // 4, 4, w // 4, 4).mean((1, 3)), r)
def box(a, r):
    r = max(1, int(round(r))); p = np.pad(a, r, mode='edge'); c = np.pad(p.cumsum(0).cumsum(1), ((1, 0), (1, 0))); n = 2 * r + 1; return (c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]) / n / n
def auc(v, m):
    a, q = v[~m], v[m]; r = np.random.default_rng(3); return float((r.choice(a, 40000) < r.choice(q, 40000)).mean() + 0.5 * (r.choice(a, 40000) == r.choice(q, 40000)).mean())
def key(f):
    im = Image.new('1', (1080, 1920)); d = ImageDraw.Draw(im)
    for q in cd[idx[f]:idx[f + 1]]: x, y = q['x'] / 16, q['y'] / 16; d.ellipse([x - 11, y - 11, x + 11, y + 11], fill=1)
    return np.asarray(im.resize((w // 4, h // 4), Image.NEAREST))
R = 34 * k / 4; rows = []; null = []; pct = []; rng = np.random.default_rng(5)
for f in [6, 40, 75, 110, 140, 160, 240, 262, 280, 300, 345, 400]:
    a = grab(f, 3); m = key(f); x = a[0]; yy, xx = np.mgrid[0:h // 4, 0:w // 4]; area = (yy * 4 / k > 560) & (yy * 4 / k < 1500) & (xx * 4 / k > 60) & (xx * 4 / k < 1020)
    gx = np.abs(np.diff(x, axis=1, append=x[:, -1:])) + np.abs(np.diff(x, axis=0, append=x[-1:])); mean = blur(x, R); con = np.sqrt(np.maximum(0, blur(x * x, R) - mean ** 2)); shp = blur(gx, R); mov = blur(np.abs(a[2] - a[0]), R) if len(a) > 2 else mean * 0
    pct.append([100 * (v[area & m].mean() / v[area & ~m].mean() - 1) for v in (mean, con, shp)])
    rows.append([f] + [auc(v[area], m[area]) for v in (mean, con, shp, mov)])
    for i in range(8): z = np.roll(m, (int(rng.integers(-40, 40) * k), int(rng.choice([-1, 1]) * rng.integers(60, 130) * k)), (0, 1)); null.append([auc(v[area], z[area]) for v in (mean, con, shp)]) # the same shape laid where she is not
    if save and f in (40, 110, 280): os.makedirs(save, exist_ok=True); Image.fromarray(x.astype('u1')).save(f'{save}/f{f}.png'); Image.fromarray(np.clip(mov * 6, 0, 255).astype('u1')).resize((w // 2, h // 2)).save(f'{save}/f{f}-motion.png')
print(f'{mp4}  {w}x{h}\nframe  brightness contrast sharpness | motion'); [print('%5d  %.2f       %.2f     %.2f      | %.2f' % tuple(r)) for r in rows]
r = np.array(rows); mv = r[r[:, 0] < 290]; print('mean   %.2f       %.2f     %.2f      | %.2f (moving frames)' % (*r[:, 1:4].mean(0), mv[:, 4].mean()))
q = np.percentile(np.array(null), [5, 95], axis=0); print('a cat-shaped mask laid beside her gives, by chance (5-95 %%): brightness %.2f-%.2f, contrast %.2f-%.2f, sharpness %.2f-%.2f' % tuple(q.T.ravel()))
p = np.array(pct); print('how much she differs from the ground in one frame: brightness %+.1f %% (worst %.1f), contrast %+.1f %% (worst %.1f), sharpness %+.1f %% (worst %.1f)' % tuple(np.stack([p.mean(0), np.abs(p).max(0)], 1).ravel()))
