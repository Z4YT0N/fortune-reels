"""Where does every line of text sit on the screen for as long as it is shown? Reads the words(...) calls of film.py.
   python tools/safe.py      safe zone: x 60-960, y 230-1440"""
import json, os, re, sys
import numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path.insert(0, os.path.join(R, 'blender'))
import motion as M
OL = json.load(open(os.path.join(R, 'blender/outlines.json'), encoding='utf8')); K = M.C; PX = M.SENSOR / M.LENS_MM / M.W; F = M.SENSOR / M.LENS_MM
def place(px, py, yw, t):
    pos, right, up, back, d = M.cam(t); sx, sy = M.shift(t)
    v = -back + right * ((px - 540) * PX + sx * F) + up * ((960 - py) * PX + sy * F); k = (yw - pos[1]) / v[1]; return pos + v * k, k * PX, right
def see(p, t):
    pos, right, up, back, d = M.cam(t); sx, sy = M.shift(t); v = p - pos; z = -v @ back
    return 540 + (v @ right / z - sx * F) / PX, 960 - (v @ up / z - sy * F) / PX
bad = 0
def words(key, size, base, yw, t_ref, ins, t_out, lead=1.2, **k):
    global bad
    sp = OL['space'] * .9; box = []
    for li, ln in enumerate(OL['lines'][key]):
        x = 510 + (sum(w['adv'] for w in ln) + sp * (len(ln) - 1)) * size / 2; py = base + li * lead * size
        for w in ln:
            x -= w['adv'] * size; p, mm, right = place(x, py, yw, t_ref); s = size * mm
            q = np.array([c for g in w['glyphs'] for r in g for c in r]); t0 = max(0, ins[li])
            for t in np.linspace(t0 + (.25 if ins[li] else 0), t_out, 12):
                for a in (q[:, 0].min(), q[:, 0].max()):
                    for b in (q[:, 1].min(), q[:, 1].max()): box.append((*see(p + right * a * s + np.array([0, 0, b * s]), t), t))
            x -= sp * size
    b = np.array(box); ok = b[:, 0].min() >= 60 and b[:, 0].max() <= 960 and b[:, 1].min() >= 230 and b[:, 1].max() <= 1440; bad += not ok
    print(f"{'ok ' if ok else 'OUT'} {key:7} x {b[:,0].min():5.0f}-{b[:,0].max():5.0f}  y {b[:,1].min():5.0f}-{b[:,1].max():5.0f}  size on screen at the start {size * (place(510, base, yw, t_ref)[1] / place(510, base, yw, max(0, ins[0]))[1]):.0f}")
for l in open(os.path.join(R, 'blender/film.py'), encoding='utf8'):
    if re.match(r"words\('", l): eval(l)
sys.exit(bad > 0)
