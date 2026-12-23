"""Every movement of the film as a pure function of time (seconds). No Blender in here."""
import json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf8'))
C, BEAT, FPS, W, H = T['CUE'], T['BEAT'], T['FPS'], T['W'], T['H']
b = lambda n: n * BEAT
KT = np.array([k['t'] for k in T['KNOCKS']]); KV = np.array([k['v'] for k in T['KNOCKS']]); KS = np.array([k['side'] for k in T['KNOCKS']])
LOCK = C['lock']

clamp = lambda x, a=0., z=1.: max(a, min(z, x))
def P(t, a, z): return clamp((t - a) / (z - a))
def smooth(x): x = clamp(x); return x * x * (3 - 2 * x)
def smoother(x): x = clamp(x); return x**3 * (x * (6 * x - 15) + 10)
def out3(x): x = clamp(x); return 1 - (1 - x)**3
def in3(x): x = clamp(x); return x**3
def spring(t, f=3.2, z=.55):
    """0 to 1 with overshoot, t in seconds since the push."""
    if t <= 0: return 0.
    w = 2 * math.pi * f; wd = w * math.sqrt(1 - z * z)
    return 1 - math.exp(-z * w * t) * (math.cos(wd * t) + z / math.sqrt(1 - z * z) * math.sin(wd * t))

def pchip(xs, ys):
    xs = np.asarray(xs, float); ys = np.asarray(ys, float); h = np.diff(xs); d = np.diff(ys) / h; m = np.zeros(len(xs))
    for i in range(1, len(xs) - 1):
        if d[i-1] * d[i] > 0:
            w1 = 2 * h[i] + h[i-1]; w2 = h[i] + 2 * h[i-1]; m[i] = (w1 + w2) / (w1 / d[i-1] + w2 / d[i])
    m[0] = d[0]; m[-1] = d[-1]
    def f(x):
        if x <= xs[0]: return float(ys[0])
        if x >= xs[-1]: return float(ys[-1])
        i = int(np.searchsorted(xs, x) - 1); i = max(0, min(len(h) - 1, i)); u = (x - xs[i]) / h[i]
        a = 2*u**3 - 3*u*u + 1; bb = u**3 - 2*u*u + u; c = -2*u**3 + 3*u*u; e = u**3 - u*u
        return float(a * ys[i] + bb * h[i] * m[i] + c * ys[i+1] + e * h[i] * m[i+1])
    return f

# ---- the shake ---------------------------------------------------------------------------------------------------------
_t = np.concatenate([[-.22, -.09], KT, [LOCK]]); _k = np.arange(len(_t)) - 2.0
_phi = pchip(_t, _k)                                         # an integer at every knock
_env = pchip(np.concatenate([[-.22], KT, [LOCK]]), np.concatenate([[1], np.minimum(KV, 1.0), [.35]]))
A0 = math.radians(5.0)      # how far the phone rocks
D = 1.10                    # free play of the lens, mm (drawn about ten times too large: the film says so)
TX = 1.3                    # the hand also moves sideways, mm

def rock(t):
    """(angle of the phone, sideways shift) before the lock; a slower, wider rock after it."""
    if t < LOCK:
        e = _env(t); s = math.cos(math.pi * _phi(t)) * e     # side +1 at even knocks
        return A0 * s, TX * s
    u = t - LOCK
    s0 = math.cos(math.pi * _phi(LOCK)) * .35
    amp = math.radians(6.0) * smooth(P(u, 0, b(1.2))) * (1 - smoother(P(t, b(38), b(41.5))))
    ang = A0 * s0 * math.exp(-u * 9) + amp * math.sin(2 * math.pi * u / b(1) )
    return ang, TX * s0 * math.exp(-u * 9)

def lens_rel(t):
    """Where the loose lens is inside the phone, in mm; +1.1 is the right wall. Only means something before the lock."""
    p = _phi(min(t, LOCK)); k = math.floor(p); u = p - k
    e = _env(min(t, LOCK)) ** .6; s = 1 if k % 2 == 0 else -1
    go = (max(0., u - .16) / .84) ** 1.55                    # carried by the wall, then thrown across
    back = .16 * math.exp(-u * 9) * math.sin(min(u * 9, math.pi)) # a small bounce after the hit
    return D * e * s * (1 - 2 * go - back)

def lens_pose(t):
    """World pose of the lens: (x, z, angle)."""
    a, tx = rock(t)
    if t < LOCK - 1e-6:
        r = lens_rel(t); return (tx + r * math.cos(a), -r * math.sin(a), a)
    u = t - LOCK; a0, tx0 = rock(LOCK - 1e-4); r = lens_rel(LOCK - 1e-4)
    k = 1 - spring(u, 7.5, .42)                              # the magnets catch it
    return ((tx0 + r) * k, 0., a0 * k)

def lens_local(t):
    """How far the lens has moved against the phone (for the wires): dx, dz at height z = 7.7."""
    a, tx = rock(t); x, z, la = lens_pose(t); h = 7.7
    wx, wz = x + h * math.sin(la) - tx, z + h * math.cos(la)
    return wx * math.cos(a) - wz * math.sin(a), wx * math.sin(a) + wz * math.cos(a) - h

def jolt(t, tau=.085):
    """The last knock, felt by everything near it: -1..1."""
    i = int(np.searchsorted(KT, t + 1e-9) - 1)
    if i < 0 or t >= LOCK + .5: return 0.
    u = t - KT[i]; return float(KS[i] * KV[i] * math.exp(-u / tau) * math.cos(u * 34))

# ---- the cut: the plane y = cut(t). Everything in front of it is gone. ------------------------------------------------------------
_cut = pchip([b(x) for x in (0, 1.5, 3.2, 5, 9.4, 9.75, 11.5, 13.5, 15.9, 17.2, 19, 24, 31, 38.5, 41, 42.2, 46.5)],
             [-3.2, -.8, .9, 0, 0, -.2, -10.66, -10.66, -10.66, .5, 0, 0, 0, 0, -26, -60, -60])
def cut(t): return _cut(t)
def cut_glow(t):
    v = abs(cut(t + .04) - cut(t - .04)) / .08
    return clamp(.22 + v * .085 + .9 * math.exp(-t * 2.2), 0, 1.5) * (1 - smooth(P(t, b(41), b(42))))

# ---- the camera: target, width of the picture in mm, azimuth, pitch ----------------------------------------------------------
CAM = [ # beat   tx    ty    tz    W    az   pitch
    (-1,   0,    5.0,  3.2,  68,  -19,  49),
    (0,    0,    4.8,  3.2,  66.5,-18,  48),
    (5.3,  0,    3.0,  3.4,  53,  -11,  41),
    (8.4,  0,    0,    4.3,  31,  -5,   22),
    (11.3, 0,    -2,   4.4,  28.5, 4,   15),
    (15.6, 0,    -2,   4.4,  27,   12,  13),
    (18,   0,    0,    4.4,  29,   13,  19),
    (23.4, 0,    0,    4.6,  26.5, -6,  17),
    (24.6, 0,    0,    4.6,  24,   -6,  14),
    (32,   0,    0,    4.6,  25.5, 5,   14),
    (34.4, 0,    0,    4.6,  30,   1,   17),
    (38.3, 0,    0,    4.6,  28.5, -3,  19),
    (41.7, 0,    -2.6, 9.6,  27,   0,   90),
    (46.5, 0,    -2.6, 9.6,  25,   0,   90),
]
_cam = [pchip([b(k[0]) for k in CAM], [(math.log(k[i]) if i == 4 else k[i]) for k in CAM]) for i in range(1, 7)]
LENS_MM, SENSOR = 100., 36.
TEST = [float(x) for x in os.environ['CAM'].split(',')] if os.environ.get('CAM') else None   # W, az, pitch, ty: for tests
def cam(t):
    tx, ty, tz, lw, az, pi = (f(t) for f in _cam); w = math.exp(lw)
    if TEST: w, az, pi, ty = TEST
    if t >= LOCK: w *= 1 - .035 * math.exp(-(t - LOCK) * 5) * min(1, (t - LOCK) * 25)
    az, pi = math.radians(az), math.radians(pi); d = w * LENS_MM / SENSOR
    tgt = np.array([tx, ty, tz]); right = np.array([math.cos(az), math.sin(az), 0])
    back = np.array([math.sin(az) * math.cos(pi), -math.cos(az) * math.cos(pi), math.sin(pi)])
    up = np.cross(back, right)
    jx = jolt(t) * .0016 * w if t < LOCK else 0
    pos = tgt + back * d + right * jx
    return pos, right, up, back, d
_cy = pchip([b(x) for x in (0, 5.3, 9, 11.4, 15.8, 18, 23.5, 25, 32.6, 34.5, 38.5, 41.7)], [1080, 1060, 1010, 935, 935, 1030, 1050, 1090, 1090, 760, 760, 860])
def shift(t): return (540 - 510) / W, (_cy(t) - 960) / W      # the target sits at pixel (510, _cy)

power = lambda t: 0. if t < LOCK else min(1.25, .2 + 1.3 * out3((t - LOCK) / .12)) - .3 * smooth(P(t, LOCK + .1, LOCK + .7)) + .7 * catch(t)
def side_hit(t, side):
    """The wall on this side lights up when it is hit; clearly in slow motion, barely in the fast rattle."""
    if t >= LOCK + .4: return 0.
    v = 0.
    for k, kv, ks in zip(KT, KV, KS):
        if ks == side and 0 <= t - k < .5: v = max(v, kv * (1. if b(10.8) < k < b(16) else .1) * math.exp(-(t - k) / .11))
    return v
shine = lambda t: smooth(P(_cam[5](t), 24, 44))               # the coating of the glass is seen from above only
level = lambda t: out3(P(t, C['but'] + .08, C['but'] + .5)) * (1 - in3(P(t, C['allOut'] - .1, C['allOut'] + .25)))
catch = lambda t: 0. if t < C['magnet'] else out3(P(t, C['magnet'], C['magnet'] + .12)) * (.3 + .7 * math.exp(-(t - C['magnet']) * 2.2)) * (1 - smooth(P(t, b(33), b(34))))
pulse = lambda t: P(t, C['hang'] + .05, C['hang'] + 1.1)      # light runs up the wires once
rays = lambda t: smooth(P(t, C['rays'], C['focus']))
