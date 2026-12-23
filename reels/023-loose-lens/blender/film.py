"""«وش اللي يطق؟»: a phone cut open through its camera while it is being shaken. Blender 5.3, Cycles.
blender -b --factory-startup -P blender/film.py -- --frames 0,40 [--scale .4] [--spp 32] [--out out/st]
blender -b --factory-startup -P blender/film.py -- --range 0 119 --out out/frames     (skips frames that exist)
"""
import warnings; warnings.filterwarnings('ignore')
import bpy, bmesh, json, math, os, sys, time
import numpy as np
from mathutils import Matrix, Vector
from bpy_extras import anim_utils
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import motion as M
ROOT = os.path.dirname(HERE)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def opt(k, d=None, n=1):
    if f'--{k}' not in argv: return d
    i = argv.index(f'--{k}'); return argv[i + 1] if n == 1 else argv[i + 1:i + 1 + n]
SCALE, SPP = float(opt('scale', 1)), int(opt('spp', 48))
OUT = os.path.join(ROOT, opt('out', 'out/st')); os.makedirs(OUT, exist_ok=True)
NF = round(M.T['DURATION'] * M.FPS)
if '--range' in argv: a, z = map(int, opt('range', n=2)); FR = list(range(a, min(z, NF - 1) + 1, int(opt('step', 1))))
else: FR = [int(x) for x in opt('frames', '0').split(',')]
STEP = 0.5
KEYS = sorted({f + k * STEP for f in FR for k in (-2, -1, 0, 1, 2)})
tm = lambda f: f / M.FPS
OL = json.load(open(os.path.join(HERE, 'outlines.json'), encoding='utf8'))

scene = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
col = scene.collection

# ---- colour --------------------------------------------------------------------------------------------------------------
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1.,)
DARK, LIGHT, GREEN, DEEP = '#121416', '#F0F1F2', '#00DB33', '#006A39'

def mat(name, color, metal=0., rough=.4, emit=0., emit_color=None, coat=0., trans=0., spec=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']; I = p.inputs
    I['Base Color'].default_value = lin(color); I['Metallic'].default_value = metal; I['Roughness'].default_value = rough
    I['Emission Color'].default_value = lin(emit_color or color); I['Emission Strength'].default_value = emit
    I['Coat Weight'].default_value = coat; I['Transmission Weight'].default_value = trans; I['Specular IOR Level'].default_value = spec
    return m
def emission(name, color, strength=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; n.clear()
    o = n.new('ShaderNodeOutputMaterial'); e = n.new('ShaderNodeEmission'); e.name = 'E'
    e.inputs[0].default_value = lin(color); e.inputs[1].default_value = strength; m.node_tree.links.new(e.outputs[0], o.inputs[0]); return m

# ---- animation: every channel is a function of time, keyed on the half frame ---------------------------------------------------------
def curve(idb, path, fn, index=-1):
    ad = idb.animation_data_create()
    if not ad.action:
        ad.action = bpy.data.actions.new(idb.name); ad.action_slot = ad.action.slots.new(idb.id_type, idb.name)
    bag = anim_utils.action_ensure_channelbag_for_slot(ad.action, ad.action_slot)
    fc = bag.fcurves.new(path, index=index) if index >= 0 else bag.fcurves.new(path)
    fc.keyframe_points.add(len(KEYS)); co = np.empty(2 * len(KEYS)); co[0::2] = KEYS; co[1::2] = [fn(tm(k)) for k in KEYS]
    fc.keyframe_points.foreach_set('co', co); fc.keyframe_points.foreach_set('interpolation', [1] * len(KEYS)); fc.update()
def vec(idb, path, fn, n=3):
    cache = {}
    def g(i): return lambda t: cache.setdefault(t, fn(t))[i]
    for i in range(n): curve(idb, path, g(i), i)
def node_value(m, node, sock, fn):
    s = m.node_tree.nodes[node].inputs[sock]; curve(m.node_tree, s.path_from_id('default_value'), fn)

# ---- shapes ------------------------------------------------------------------------------------------------------------------
def obj(name, verts, faces, mats, parent=None, smooth=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in verts], [], faces); me.validate()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(smooth))
    o = bpy.data.objects.new(name, me); col.objects.link(o); o.parent = parent; return o
def rrect(hx, hy, r, k=8, cx=0, cy=0):
    out = []
    for (sx, sy, a0) in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(k + 1):
            a = math.radians(a0 + 90 * i / k); out.append((cx + sx * (hx - r) + r * math.cos(a), cy + sy * (hy - r) + r * math.sin(a)))
    return out
def on_circle(loop, r, cx=0, cy=0): return [(cx + r * math.cos(a), cy + r * math.sin(a)) for a in (math.atan2(y - cy, x - cx) for x, y in loop)]
def circ(r, n=96, cx=0, cy=0): return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
def prism(name, outer, z0, z1, mats, parent, hole=None, ch=0., smooth=35):
    """A slab with an outline and, if asked, one hole; ch softens the outer edges."""
    n = len(outer); cx = sum(p[0] for p in outer) / n; cy = sum(p[1] for p in outer) / n
    def inset(d):
        if not d: return outer
        q = []
        for i in range(n):
            (x0, y0), (x1, y1), (x2, y2) = outer[i-1], outer[i], outer[(i+1) % n]
            nx, ny = (y2 - y0), -(x2 - x0); l = math.hypot(nx, ny) or 1; q.append((x1 - nx / l * d, y1 - ny / l * d))
        return q
    rings = [(inset(ch), z0), (outer, z0 + ch), (outer, z1 - ch), (inset(ch), z1)] if ch else [(outer, z0), (outer, z1)]
    V, F = [], []
    for loop, z in rings: V += [(x, y, z) for x, y in loop]
    m = len(rings)
    for r in range(m - 1): F += [(r*n + i, r*n + (i+1) % n, (r+1)*n + (i+1) % n, (r+1)*n + i) for i in range(n)]
    if hole:
        h0 = len(V); V += [(x, y, z0) for x, y in hole] + [(x, y, z1) for x, y in hole]; h1 = h0 + n; t = (m - 1) * n
        F += [(h0 + (i+1) % n, h0 + i, h1 + i, h1 + (i+1) % n) for i in range(n)]
        F += [((i+1) % n, i, h0 + i, h0 + (i+1) % n) for i in range(n)] + [(t + i, t + (i+1) % n, h1 + (i+1) % n, h1 + i) for i in range(n)]
    else: F += [tuple(range(n - 1, -1, -1)), tuple(range((m - 1) * n, m * n))]
    return obj(name, V, F, mats, parent, smooth)
def box(name, x0, x1, y0, y1, z0, z1, mats, parent, ch=.05):
    return prism(name, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1, mats, parent, None, 0, None)
def revolve(name, prof, mats, parent, n=96, smooth=30, cx=0, cy=0):
    """Turn a closed profile [(r, z)] around z."""
    V, F, idx = [], [], []
    for r, z in prof:
        if r < 1e-6: idx.append([len(V)] * n); V.append((cx, cy, z))
        else: idx.append(list(range(len(V), len(V) + n))); V += [(cx + r * math.cos(2*math.pi*i/n), cy + r * math.sin(2*math.pi*i/n), z) for i in range(n)]
    m = len(prof)
    for j in range(m):
        a, c = idx[j], idx[(j + 1) % m]
        if a[0] == a[1] and c[0] == c[1]: continue
        for i in range(n):
            q = [a[i], a[(i+1) % n], c[(i+1) % n], c[i]]; q = [v for k, v in enumerate(q) if v not in q[:k]]
            F.append(tuple(q))
    return obj(name, V, F, mats, parent, smooth)

# ---- materials ----------------------------------------------------------------------------------------------------------------
def pair(name, color, cutc, metal=0., rough=.4, cut_emit=.16, **k):
    return [mat(name, color, metal, rough, **k), mat(name + ' cut', cutc, 0, .55, emit=cut_emit)]
back_glass = pair('back glass', '#2A3035', '#6B757C', .2, .42)
frame_m = pair('frame', '#A7AEB3', '#C3C9CD', 1, .28)
island_m = pair('island', '#2B3135', '#4A5359', .8, .34)
cover_m = pair('cover', '#0E1112', '#6B757C', 0, .12)
window_m = [mat('window', '#FFFFFF', 0, 0, trans=1), mat('window cut', '#DDE6E1', 0, .4, emit=.8)]
can_m = pair('can', '#C6CCD0', '#E3E7E9', 1, .3, cut_emit=.3)
plastic_m = pair('plastic', '#59636A', '#525C62', 0, .5)
carrier_m = pair('carrier', '#1C2225', '#525C62', 0, .5)
barrel_m = pair('barrel', '#0D0F10', '#20262A', 0, .38, cut_emit=.12)
glass_m = [mat('lens glass', '#F4FFF8', 0, 0, trans=1), mat('lens cut', '#EEF6F1', 0, .35, emit=.9)]
glass_m[0].node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.5
def coating(m, color, k):
    """The green shine of a coated lens, painted by angle: a real reflection of the lamps in clear glass is noise at this sample count."""
    N, L = m.node_tree.nodes, m.node_tree.links; lw = N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35; pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.2; mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.name = 'shine'; node_value(m, 'shine', 1, lambda t: k * M.shine(t))
    L.new(lw.outputs['Facing'], pw.inputs[0]); L.new(pw.outputs[0], mu.inputs[0]); L.new(mu.outputs[0], N['Principled BSDF'].inputs['Emission Strength']); N['Principled BSDF'].inputs['Emission Color'].default_value = lin(color)
coating(glass_m[0], '#7FE9A0', .55)
magnet_m = pair('magnet', '#AEB6BB', '#87929A', .45, .38)
for m in magnet_m: node_value(m, 'Principled BSDF', 'Emission Strength', lambda t: .16 + .75 * M.catch(t))
rubber_m = pair('rubber', '#15181A', '#2C3337', 0, .8)
pcb_m = pair('pcb', DEEP, '#0A7D47', 0, .45, cut_emit=.12)
chip_m = pair('chip', '#16191B', '#2A3136', 0, .5)
sensor_m = pair('sensor', '#0E1416', '#7F8A91', .3, .12, coat=1.)
panel_m = pair('panel', '#0A0C0D', '#14181B', 0, .1)
glass_d = pair('display glass', '#0B0D0E', '#77828A', 0, .05)
alu_m = pair('mid plate', '#868E94', '#A3ABB0', 1, .4)
cellA, cellB = pair('cell a', '#B4BBBF', '#AEB6BB', 1, .3), pair('cell b', '#23282C', '#1D2226', 0, .6)
wire_m = mat('wire', '#EDF3EF', 1, .2, emit=.35); wire_m.node_tree.nodes['Principled BSDF'].name = 'B'
line_m = emission('cut line', GREEN, 1.); node_value(line_m, 'E', 1, lambda t: 1.1 * M.cut_glow(t))

def coil_mat(name, stripes):
    """A winding: grey tin when it sleeps, green when the current is on. Dots on the cut face, threads on the outside."""
    out = []
    for cutface in (False, True):
        m = mat(name + (' cut' if cutface else ''), '#8B949A', 0 if cutface else 1, .35); nt = m.node_tree; N = nt.nodes; L = nt.links; p = N['Principled BSDF']
        tc = N.new('ShaderNodeTexCoord'); sx = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sx.inputs[0])
        def wave(sock, k):
            a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; a.inputs[1].default_value = k; L.new(sock, a.inputs[0])
            s = N.new('ShaderNodeMath'); s.operation = 'SINE'; L.new(a.outputs[0], s.inputs[0])
            q = N.new('ShaderNodeMath'); q.operation = 'ABSOLUTE'; L.new(s.outputs[0], q.inputs[0]); return q.outputs[0]
        wz = wave(sx.outputs[2], math.pi / stripes)
        if cutface:
            wx = wave(sx.outputs[0], math.pi / stripes); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(wx, mu.inputs[0]); L.new(wz, mu.inputs[1]); w = mu.outputs[0]
        else: w = wz
        r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .12; r.inputs[2].default_value = .5; L.new(w, r.inputs[0])
        g = N.new('ShaderNodeMix'); g.data_type = 'RGBA'; g.inputs[6].default_value = lin('#14181A'); g.inputs[7].default_value = lin('#A2ABB1'); L.new(r.outputs[0], g.inputs[0]); L.new(g.outputs[2], p.inputs['Base Color'])
        on = N.new('ShaderNodeMath'); on.name = 'on'; on.operation = 'MULTIPLY'; L.new(r.outputs[0], on.inputs[0])
        p.inputs['Emission Color'].default_value = lin(GREEN); L.new(on.outputs[0], p.inputs['Emission Strength'])
        node_value(m, 'on', 1, lambda t: 1.5 * M.power(t)); out.append(m)
    return out
coil_m = coil_mat('coil', .23)

# ---- the phone ------------------------------------------------------------------------------------------------------------------
PHONE = bpy.data.objects.new('PHONE', None); LENS = bpy.data.objects.new('LENS', None); col.objects.link(PHONE); col.objects.link(LENS)
cuttable = []
def C(o): cuttable.append(o); return o
HX, Y1, Y0 = 35.5, 28.5, -122.
def slab(name, inset, z0, z1, m, r=11, hole=None, ch=0):
    hy = (Y1 - Y0) / 2 - inset; o = rrect(HX - inset, hy, max(1, r - inset), 8, 0, (Y0 + Y1) / 2)
    return C(prism(name, o, z0, z1, m, PHONE, hole, ch))
def ring_hole(inset, r=11): return rrect(HX - inset, (Y1 - Y0) / 2 - inset, max(1, r - inset), 8, 0, (Y0 + Y1) / 2)
slab('display glass', .5, -2.6, -2.0, glass_d, ch=.25)
slab('panel', 1.2, -2.0, -1.62, panel_m)
slab('frame', 0, -2.35, 5.0, frame_m, hole=ring_hole(1.9), ch=1.1)
hole_sq = rrect(11.9, 11.9, 2.2, 8)
# plates with a square hole for the camera are built from the outline of the plate, sampled at the same angles
def plate(name, inset, z0, z1, m, ch=0):
    o = ring_hole(inset)
    # split the plate: the part round the camera (a frame) and the long tail, so that every loop keeps its point count
    top = rrect(HX - inset, 20.2, 9, 8, 0, Y1 - inset - 20.2)
    C(prism(name + ' a', top, z0, z1, m, PHONE, rrect(11.9, 11.9, 2.2, 8), 0))
    C(prism(name + ' b', rrect(HX - inset, 52, .01, 1, 0, Y1 - inset - 40.4 - 52), z0, z1, m, PHONE))
plate('mid plate', 1.9, -1.6, -1.15, alu_m)
plate('back glass', 1.0, 4.45, 5.2, back_glass)
# right: the battery, a roll of thin sheets. left: two boards with their chips
n = 17
for i in range(n):
    z0 = -.95 + i * 5.1 / n; box_o = rrect(9.6, 60, 1.2, 4, 22.9, -42)
    C(prism(f'cell {i}', box_o, z0, z0 + 5.1 / n * .93, cellA if i % 2 else cellB, PHONE))
C(box('board low', -33, -12.6, -40, 24, -.7, .15, pcb_m, PHONE)); C(box('board high', -33, -12.6, -40, 24, 2.1, 2.95, pcb_m, PHONE))
for i, (x0, x1, y0, y1) in enumerate([(-32, -26, -6, 8), (-24.6, -19.6, -5, 6), (-18.3, -13.6, -7, 7)]): C(box(f'chip {i}', x0, x1, y0, y1, .15, [1.25, .95, 1.4][i], chip_m, PHONE))
for i, (x0, x1, y0, y1) in enumerate([(-31, -22.6, -6, 7), (-20.8, -14.2, -7, 6)]): C(box(f'chip up {i}', x0, x1, y0, y1, 2.95, [3.95, 3.7][i], [can_m, chip_m][i], PHONE))
for i, x in enumerate((-25.4, -19.0, -13.1, -32.4)): C(box(f'post {i}', x - .22, x + .22, -20, 20, .15, 2.1, can_m, PHONE))
# the camera island
c96 = rrect(11.9, 11.9, 2.2, 8)
def disc(name, r, z0, z1, m, hole, ch=0): return C(prism(name, on_circle(c96, r), z0, z1, m, PHONE, hole, ch, 60))
def fine_disc(name, r, z0, z1, m, r_in, ch=0): return C(prism(name, circ(r), z0, z1, m, PHONE, circ(r_in), ch, 40))
fine_disc('island ring', 19.6, 5.2, 9.0, frame_m, 18.6, .5)
fine_disc('island wall', 18.6, 5.2, 8.6, island_m, 16.9)
fine_disc('cover', 18.6, 8.7, 9.5, cover_m, 6.6)
fine_disc('lens ring', 7.5, 9.5, 9.95, frame_m, 6.6, .16)
C(prism('window', circ(6.55), 8.8, 9.4, window_m, PHONE))
for (x, y, r) in ((-7.6, 13.2, 2.5), (7.6, 13.2, 1.7), (0, 14.2, 1.1)):
    o = revolve('small ring', [(r, 9.5), (r + .45, 9.5), (r + .45, 9.72), (r, 9.72)], frame_m, PHONE, 48, 40, x, y); C(o)
    C(revolve('small glass', [(0, 9.5), (r, 9.5), (r, 9.56), (0, 9.62)], cover_m if r > 1.2 else can_m, PHONE, 48, 40, x, y))

# ---- the camera module: what stays with the phone ----------------------------------------------------------------------------------
def sq(h, r=1.2, n=14):
    """A rounded square with points along the straight sides as well, so that on_circle() of it is a real circle."""
    q, out = rrect(h, h, r, 8), []
    for i in range(4):
        out += q[i * 9:i * 9 + 9]; (x0, y0), (x1, y1) = q[i * 9 + 8], q[(i * 9 + 9) % 36]
        a0, a1 = math.atan2(y0, x0), math.atan2(y1, x1); a1 += 2 * math.pi if a1 < a0 else 0
        for j in range(1, n): a = a0 + (a1 - a0) * j / n; k = h / max(abs(math.cos(a)), abs(math.sin(a))); out.append((k * math.cos(a), k * math.sin(a)))
    return out
C(prism('can wall', sq(11.6, 1.6), -1.1, 8.4, can_m, PHONE, sq(11.25, 1.3)))
C(prism('can lid', sq(11.6, 1.6), 8.4, 8.68, can_m, PHONE, on_circle(sq(11.6, 1.6), 7.2)))
C(prism('sensor board', sq(11.2), -1.1, -.42, pcb_m, PHONE))
C(box('sensor', -6.8, 6.8, -5.1, 5.1, -.42, 0, sensor_m, PHONE))
C(prism('filter holder', sq(11.2), .9, 1.75, plastic_m, PHONE, rrect(7.6, 5.9, .6, 8))); C(box('filter', -7.6, 7.6, -5.9, 5.9, 1.2, 1.45, window_m, PHONE))
C(prism('base', sq(11.2), 1.8, 2.45, plastic_m, PHONE, on_circle(sq(11.2), 6.0)))
def racetrack(name, cx, cy, w, l, z0, z1, m, parent):
    a = rrect(w, l, min(w, l) * .95, 8, cx, cy); q = rrect(w - .85, l - .85, .35, 8, cx, cy); return C(prism(name, a, z0, z1, m, parent, q))
for i, (cx, cy, w, l) in enumerate([(8.2, 0, 1.55, 4.9), (-8.2, 0, 1.55, 4.9), (0, 8.2, 4.9, 1.55), (0, -8.2, 4.9, 1.55)]): racetrack(f'shift coil {i}', cx, cy, w, l, 2.45, 3.1, coil_m, PHONE)
for s in (1, -1):
    bm_ = pair(f'bumper {s}', '#15181A', '#2C3337', 0, .8, cut_emit=0)
    for m in bm_: m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = lin(GREEN); node_value(m, 'Principled BSDF', 'Emission Strength', lambda t, s=s: 2.6 * M.side_hit(t, s))
    C(box('bumper', *sorted((s * 10.02, s * 11.25)), -8.6, 8.6, 4.7, 6.9, bm_, PHONE))

shade = obj('shade', [(x, y, 1.6) for x, y in circ(6.4)], [tuple(range(96))], [mat('shade', '#050607', 0, .9, spec=.0)], PHONE); curve(shade, 'hide_render', lambda t: 1. if t < M.b(40.1) else 0.)
# ---- what floats -----------------------------------------------------------------------------------------------------------------
C(prism('carrier', sq(8.85, .9), 6.62, 7.55, carrier_m, LENS, on_circle(sq(8.85, .9), 4.92)))
for sx in (1, -1):
    for sy in (1, -1): C(prism('cage post', rrect(1.7, 1.7, .5, 6, sx * 7.15, sy * 7.15), 3.7, 6.62, plastic_m, LENS))
C(prism('cage foot', sq(8.85, .9), 3.45, 3.72, plastic_m, LENS, on_circle(sq(8.85, .9), 5.66)))
for (x0, x1, y0, y1) in ((6.85, 8.6, -5.4, 5.4), (-8.6, -6.85, -5.4, 5.4), (-5.4, 5.4, 6.85, 8.6), (-5.4, 5.4, -8.6, -6.85)): C(box('magnet', x0, x1, y0, y1, 3.72, 6.6, magnet_m, LENS))
C(prism('focus coil', circ(6.5), 4.0, 6.1, coil_m, LENS, circ(5.72)))
C(prism('spring', sq(8.85, .9), 7.55, 7.68, can_m, LENS, on_circle(sq(8.85, .9), 6.3)))
for sx in (1, -1):
    for sy in (1, -1):
        a = [(8.2, 7.6), (9.95, 9.35), (9.35, 9.95), (7.6, 8.2)]; o = [(sx * x, sy * y) for x, y in a]
        if sx * sy < 0: o = o[::-1]
        C(prism('spring arm', o, 7.56, 7.67, can_m, LENS, None, 0, None))
C(revolve('barrel', [(5.62, 3.35), (5.62, 6.6), (4.9, 6.75), (4.9, 7.7), (4.35, 7.85), (4.35, 8.55), (2.95, 8.55), (2.8, 8.0), (2.8, 7.2), (2.95, 7.1), (2.95, 6.7), (3.1, 6.65), (3.1, 6.0), (3.4, 5.95), (3.4, 5.42), (3.8, 5.4), (3.8, 4.82), (4.3, 4.8), (4.3, 4.12), (4.8, 4.08), (4.8, 3.35)], barrel_m, LENS, 128, 25))
E = [(2.74, lambda r: 8.42 - .105 * r * r, lambda r: 7.42 - .025 * r * r), (2.88, lambda r: 7.14 - .035 * r * r, lambda r: 6.80 - .022 * r * r),
     (3.04, lambda r: 6.50 - .006 * r * r, lambda r: 6.10 - .030 * r * r), (3.34, lambda r: 5.92 - .036 * r * r, lambda r: 5.62 - .030 * r * r),
     (3.74, lambda r: 5.34 - .018 * r * r, lambda r: 5.02 - .026 * r * r), (4.24, lambda r: 4.80 - .058 * r * r + .0024 * r**4, lambda r: 4.42 - .066 * r * r + .0030 * r**4),
     (4.74, lambda r: 4.00 - .052 * r * r + .0018 * r**4, lambda r: 3.66 - .040 * r * r + .0016 * r**4)]
for i, (R, top, bot) in enumerate(E):
    k = 22; pr = [(R * j / k, top(R * j / k)) for j in range(k + 1)] + [(R * j / k, bot(R * j / k)) for j in range(k, -1, -1)]
    C(revolve(f'element {i + 1}', pr, glass_m, LENS, 128, 40))

# the four wires it hangs on
def wires(sy):
    V, F, n, k = [], [], 10, 18
    for sx in (1, -1):
        for sy in (sy,):
            b0 = len(V)
            for j in range(k + 1):
                z = 2.45 + (7.62 - 2.45) * j / k
                V += [(sx * 9.66 + .085 * math.cos(2*math.pi*i/n), sy * 9.66 + .085 * math.sin(2*math.pi*i/n), z) for i in range(n)]
            for j in range(k): F += [(b0 + j*n + i, b0 + j*n + (i+1) % n, b0 + (j+1)*n + (i+1) % n, b0 + (j+1)*n + i) for i in range(n)]
            F += [tuple(b0 + i for i in range(n - 1, -1, -1)), tuple(b0 + k*n + i for i in range(n))]
    o = obj('wires', V, F, [wire_m, wire_m], PHONE, 40); o.shape_key_add(name='Basis')
    for nm, d in (('x', 0), ('z', 2)):
        sk = o.shape_key_add(name=nm); sk.slider_min, sk.slider_max = -10, 10; sk.value = 0
        for v in sk.data:
            u = max(0, min(1, (v.co.z - 2.45) / 5.17)); v.co[d] += u * u * (3 - 2 * u) if d == 0 else u
        cache = {}
        curve(o.data.shape_keys, f'key_blocks["{nm}"].value', (lambda q: lambda t: M.lens_local(t)[q])(0 if d == 0 else 1))
    if sy < 0: curve(o, 'hide_render', lambda t: 1. if M.cut(t) > -9.6 else 0.)
wires(1); wires(-1)
# light runs up the wires once, when the word arrives
def wire_light():
    nt = wire_m.node_tree; N = nt.nodes; L = nt.links; p = N['B']; tc = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], s.inputs[0])
    r = N.new('ShaderNodeMapRange'); r.name = 'R'; L.new(s.outputs[2], r.inputs[0]); r.inputs[3].default_value = 1; r.inputs[4].default_value = 0
    node_value(wire_m, 'R', 1, lambda t: 1.4 + 7 * M.pulse(t)); node_value(wire_m, 'R', 2, lambda t: 1.7 + 7 * M.pulse(t))
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = lin('#DDE5E1'); mx.inputs[7].default_value = lin(GREEN); L.new(r.outputs[0], mx.inputs[0]); L.new(mx.outputs[2], p.inputs['Emission Color'])
    a = N.new('ShaderNodeMapRange'); L.new(r.outputs[0], a.inputs[0]); a.inputs[3].default_value = .4; a.inputs[4].default_value = 1.6; L.new(a.outputs[0], p.inputs['Emission Strength'])
wire_light()

# ---- the cut -------------------------------------------------------------------------------------------------------------------------
cutter = obj('cutter', [(x, y, z) for x in (-300, 300) for y in (-900, 0) for z in (-300, 300)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], [line_m, line_m])
for p in cutter.data.polygons: p.material_index = 1
cutter.hide_render = True
def edge_group():
    g = bpy.data.node_groups.new('cut edges', 'GeometryNodeTree'); g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N, L = g.nodes, g.links; new = lambda t: N.new(t)
    i, o = new('NodeGroupInput'), new('NodeGroupOutput'); mi = new('GeometryNodeInputMaterialIndex')
    c = new('FunctionNodeCompare'); c.data_type = 'INT'; c.operation = 'EQUAL'; ci = [s for s in c.inputs if s.enabled]; ci[1].default_value = 1; L.new(mi.outputs[0], ci[0])
    s = new('GeometryNodeSeparateGeometry'); s.domain = 'FACE'; L.new(i.outputs[0], s.inputs[0]); L.new(c.outputs[0], s.inputs[1])
    e = new('GeometryNodeInputMeshEdgeNeighbors'); c2 = new('FunctionNodeCompare'); c2.data_type = 'INT'; c2.operation = 'EQUAL'; ci = [q for q in c2.inputs if q.enabled]; ci[1].default_value = 1; L.new(e.outputs[0], ci[0])
    mc = new('GeometryNodeMeshToCurve'); L.new(s.outputs[0], mc.inputs[0]); L.new(c2.outputs[0], mc.inputs[1])
    pr = new('GeometryNodeCurvePrimitiveCircle'); pr.inputs['Resolution'].default_value = 4; pr.inputs['Radius'].default_value = .042
    cm = new('GeometryNodeCurveToMesh'); L.new(mc.outputs[0], cm.inputs[0]); L.new(pr.outputs[0], cm.inputs[1])
    sm = new('GeometryNodeSetMaterial'); sm.inputs['Material'].default_value = line_m; L.new(cm.outputs[0], sm.inputs[0])
    j = new('GeometryNodeJoinGeometry'); L.new(i.outputs[0], j.inputs[0]); L.new(sm.outputs[0], j.inputs[0]); L.new(j.outputs[0], o.inputs[0]); return g
EDGE = edge_group()
SRC = []
for o in cuttable:
    src = bpy.data.objects.new(o.name + ' src', o.data); col.objects.link(src); src.hide_render = True; SRC.append((src, o)); o.cycles.use_deform_motion = False
    m = src.modifiers.new('cut', 'BOOLEAN'); m.object = cutter; m.operation = 'DIFFERENCE'; m.solver = 'MANIFOLD'; m.material_mode = 'INDEX'
    q = src.modifiers.new('edges', 'NODES'); q.node_group = EDGE
_last = [None]
def bake(t):
    yc = round(M.cut(t), 3)
    if yc == _last[0]: return
    _last[0] = yc; cutter.location.y = yc
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    for src, o in SRC:
        ys = [v[1] for v in src.bound_box]
        if min(ys) > yc + .001 and o.data.name.endswith('whole'): continue
        me = bpy.data.meshes.new_from_object(src.evaluated_get(dg)); old = o.data; o.data = me; o.hide_render = len(me.polygons) == 0
        if min(ys) > yc + .001: me.name = o.name + 'whole'
        if old.users == 0: bpy.data.meshes.remove(old)
# the plane itself: a sheet of light that is there while it moves
def sheet():
    m = bpy.data.materials.new('sheet'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    o = N.new('ShaderNodeOutputMaterial'); mx = N.new('ShaderNodeMixShader'); mx.name = 'mix'; t = N.new('ShaderNodeBsdfTransparent'); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(GREEN); e.inputs[1].default_value = 1
    L.new(t.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0])
    mv = lambda t: max(0., min(1., (M.cut_glow(t) - .24)))
    node_value(m, 'mix', 0, lambda t: .028 * mv(t))
    w, z0, z1 = 44, -8, 17; a = obj('sheet', [(-w, 0, z0), (w, 0, z0), (w, 0, z1), (-w, 0, z1)], [(0, 1, 2, 3)], [m]); curve(a, 'location', lambda t: M.cut(t) - .06, 1)
    lm = emission('sheet edge', GREEN, 1); node_value(lm, 'E', 1, lambda t: 2.2 * mv(t)); r = .07; V, F = [], []
    # the frame of the sheet
    for (x0, x1, za, zb) in ((-w, w, z0 - r, z0 + r), (-w, w, z1 - r, z1 + r), (-w - r, -w + r, z0, z1), (w - r, w + r, z0, z1)):
        k = len(V); V += [(x0, 0, za), (x1, 0, za), (x1, 0, zb), (x0, 0, zb)]; F.append((k, k+1, k+2, k+3))
    mm = lm.node_tree; q = obj('sheet edge', V, F, [lm]); curve(q, 'location', lambda t: M.cut(t) - .06, 1)
    for ob in (a, q):
        curve(ob, 'hide_render', lambda t, f=mv: 1. if f(t) < .01 else 0.); ob.visible_shadow = False
sheet()

# ---- motion of the two bodies ----------------------------------------------------------------------------------------------------------
curve(PHONE, 'rotation_euler', lambda t: M.rock(t)[0], 1); curve(PHONE, 'location', lambda t: M.rock(t)[1], 0)
curve(LENS, 'rotation_euler', lambda t: M.lens_pose(t)[2], 1); curve(LENS, 'location', lambda t: M.lens_pose(t)[0], 0); curve(LENS, 'location', lambda t: M.lens_pose(t)[1], 2)

# ---- light through the lens: parallel rays that all end on one point of the sensor --------------------------------------------------------
def ray_mat():
    m = bpy.data.materials.new('ray'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    o = N.new('ShaderNodeOutputMaterial'); mx = N.new('ShaderNodeMixShader'); t = N.new('ShaderNodeBsdfTransparent'); e = N.new('ShaderNodeEmission'); e.name = 'E'; e.inputs[0].default_value = lin(GREEN)
    g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); c = N.new('ShaderNodeMath'); c.operation = 'GREATER_THAN'; c.name = 'front'; tl = N.new('ShaderNodeMath'); tl.operation = 'LESS_THAN'; tl.name = 'tail'; an = N.new('ShaderNodeMath'); an.operation = 'MULTIPLY'
    L.new(g.outputs['Position'], s.inputs[0]); L.new(s.outputs[2], c.inputs[0]); L.new(s.outputs[2], tl.inputs[0]); L.new(c.outputs[0], an.inputs[0]); L.new(tl.outputs[0], an.inputs[1]); L.new(an.outputs[0], mx.inputs[0]); L.new(t.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0])
    node_value(m, 'tail', 1, lambda t: 62 - 62.1 * M.smooth(M.P(t, M.b(38.2), M.b(39.4))))
    node_value(m, 'front', 1, lambda t: 42 - 42.02 * M.rays(t)); e.inputs[1].default_value = 2; return m
RAY = ray_mat(); RAYS = []
def tube(name, pts, r, m, n=8):
    V, F = [], []
    for j, p in enumerate(pts):
        a = Vector(pts[max(0, j-1)]); c = Vector(pts[min(len(pts)-1, j+1)]); d = (c - a).normalized(); u = Vector((0, 1, 0)); v = d.cross(u).normalized()
        V += [tuple(Vector(p) + u * r * math.cos(2*math.pi*i/n) + v * r * math.sin(2*math.pi*i/n)) for i in range(n)]
    for j in range(len(pts) - 1): F += [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for i in range(n)]
    o = obj(name, V, F, [m]); o.visible_shadow = False; return o
for x in (-2.4, -1.6, -.8, 0, .8, 1.6, 2.4):
    s = x / 2.4; pts = [(x, -.1, 60), (x, -.1, 8.42 - .105 * x * x), (x * .93, -.1, 7.3), (x * .97, -.1, 6.0), (x * 1.0, -.1, 5.2), (x * .93, -.1, 4.5), (x * .80, -.1, 3.6), (0, -.1, .02)]
    RAYS.append(tube('ray', pts, .055, RAY))
spark_m = emission('spark', GREEN, 1); fo = lambda t: (0 if t < M.C['focus'] else 1) * (1 - M.smooth(M.P(t, M.b(39.2), M.b(39.8))))
node_value(spark_m, 'E', 1, lambda t: fo(t) * (3.2 + 6 * math.exp(-(t - M.C['focus']) * 5)))
spark = revolve('spark', [(0, -.34), (.24, -.24), (.34, 0), (.24, .24), (0, .34)], [spark_m], None, 24, 60); spark.location = (0, -.1, .1)
vec(spark, 'scale', lambda t: (max(1e-3, fo(t) * (1 + 1.6 * math.exp(-max(0, t - M.C['focus']) * 6))),) * 3)
for o in RAYS + [spark]: curve(o, 'hide_render', lambda t: 1. if t < M.C['rays'] - .02 or t > M.b(39.9) else 0.)

# ---- a level line: it is drawn out of the lens and stays with it, so the eye can see which of the two is shaking ----------------
lv_m = emission('level', GREEN, 1.6)
for s in (1, -1):
    o = obj('level', [(s * x, -.35, 5.55 + z) for x in (0, 1) for z in (-.1, .1)], [(0, 1, 3, 2)], [lv_m]); o.visible_shadow = False
    o.data.transform(Matrix.Identity(4)); o.location.x = s * 6.1; curve(o, 'scale', lambda t: max(1e-3, 60 * M.level(t)), 0); curve(o, 'hide_render', lambda t: 1. if M.level(t) < .002 else 0.)

# ---- words ------------------------------------------------------------------------------------------------------------------------------
def flat(name, contours_groups, mats, depth, scale=1.):
    """Polygons to an extruded mesh. Every glyph is its own curve, so overlaps between joined letters stay filled."""
    obs = []
    for gs in contours_groups:
        cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = depth / 2
        for c in gs:
            sp = cu.splines.new('POLY'); sp.points.add(len(c) - 1); sp.points.foreach_set('co', [v for x, y in c for v in (x * scale, y * scale, 0, 1)]); sp.use_cyclic_u = True
        ob = bpy.data.objects.new(name, cu); col.objects.link(ob); obs.append(ob)
    dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new()
    for ob in obs: me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bm.from_mesh(me); bpy.data.meshes.remove(me)
    for f in bm.faces: f.material_index = 0 if abs(f.normal.z) > .7 else 1
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for ob in obs: bpy.data.objects.remove(ob)
    for m in mats: me.materials.append(m)
    o = bpy.data.objects.new(name, me); col.objects.link(o); return o
face_m, side_m = emission('word', LIGHT, .97), mat('word side', '#6B767D', 0, .5, emit=.05)
green_m = emission('word green', GREEN, 1.)
PXMM = M.SENSOR / M.LENS_MM / M.W
def place(px, py, y_world, t):
    """World point that is seen at pixel (px, py) at time t and lies on the plane y = y_world."""
    pos, right, up, back, d = M.cam(t); sx, sy = M.shift(t)
    v = -back + right * ((px - 540) * PXMM + sx * M.SENSOR / M.LENS_MM) + up * ((960 - py) * PXMM + sy * M.SENSOR / M.LENS_MM)
    k = (y_world - pos[1]) / v[1]; return pos + v * k, k * PXMM, right
def words(key, size, base, y_world, t_ref, ins, t_out, lead=1.2, still=False, drop=520, green=(), rise=0):
    """Lines of words standing in the scene behind the phone. A knock throws each one up; a knock takes it down again."""
    lines = OL['lines'][key]; sp = OL['space'] * .9; idx = 0
    for li, ln in enumerate(lines):
        width = sum(w['adv'] for w in ln) + sp * (len(ln) - 1); x = 510 + width * size / 2; py = base + li * lead * size
        for wi, w in enumerate(ln):
            x -= w['adv'] * size; p, mm, right = place(x, py, y_world, t_ref); s = size * mm
            o = flat(f'{key} {idx}', [g for g in w['glyphs']], [green_m if (li, wi) in green else face_m, side_m], .16, 1.)
            rot = Matrix((tuple(right), (0, 0, 1), tuple(np.cross(right, (0, 0, 1))))).transposed().to_euler(); o.rotation_euler = rot; o.scale = (s, s, s)
            t_in = ins[li] + wi * M.b(.25) if ins[li] > 0 else -1; dy = drop * mm; z_out = t_out + ((li if rise else len(lines) - 1 - li) + wi * .3) * .05; o.visible_glossy = False
            def loc(t, p=p, t_in=t_in, z_out=z_out, dy=dy, mm=mm, right=right, wi=wi, li=li):
                up = M.spring(t - t_in, 2.6, .85 if li else .62) if t_in >= 0 else 1.; sg = -1 if rise else 1; si = 1 if li else sg
                dn = M.in3(M.P(t, z_out, z_out + .2)); j = 0 if (still or t >= M.LOCK) else M.jolt(t - .012 * (wi + li)) * (11 if wi % 2 else 8) * mm
                hop = 0 if (still or t >= M.LOCK) else abs(M.jolt(t - .012 * (wi + li), .06)) * 7 * mm
                return (p[0] + right[0] * j, p[1] + right[1] * j, p[2] - si * dy * (1 - up) - sg * dy * dn + hop)
            vec(o, 'location', loc); a, z = max(0, t_in), z_out + .22
            curve(o, 'hide_render', lambda t, a=a, z=z: 1. if t < a - .01 or t > z else 0.); x -= sp * size; idx += 1
K = M.C
words('word1', 132, 366, 31.5, K['out1'], [0, 0], K['out1'], green={(1, 2)})
words('ok', 176, 520, 25, M.b(8), [K['ok']], K['okOut'])
words('lens', 128, 385, 16, M.b(12.2), [K['lens'], K['hang']], K['lensOut'], green={(1, 0)})
words('why', 172, 400, 16, M.b(18), [K['why'], K['why2']], K['whyOut'])
words('open', 158, 400, 16, M.b(22), [K['open'], K['open2']], K['openOut'])
words('quiet', 210, 540, 16, M.b(25.5), [K['quiet']], K['quietOut'], still=True)
words('magnet', 158, 400, 16, M.b(27.6), [K['magnet'], K['magnet'] + M.b(.5)], K['magnetOut'], still=True)
words('all', 160, 385, 16, M.b(31), [K['all'], K['but']], K['allOut'], still=True, green={(1, 1)})
words('hand', 140, 1200, 1.5, M.b(36.5), [K['hand'], K['photo']], K['handOut'], still=True, drop=330, rise=1)

def wiped(name, groups, color, scale, rtl, a, z, out, x0, x1):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    o = N.new('ShaderNodeOutputMaterial'); mx = N.new('ShaderNodeMixShader'); t = N.new('ShaderNodeBsdfTransparent'); e = N.new('ShaderNodeEmission'); e.inputs[1].default_value = .97
    tc = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], s.inputs[0]); w = x1 - x0
    def cmp(op, nm, fn): c = N.new('ShaderNodeMath'); c.operation = op; c.name = nm; L.new(s.outputs[0], c.inputs[0]); node_value(m, nm, 1, fn); return c.outputs[0]
    def mul(p, q, op='MULTIPLY'): c = N.new('ShaderNodeMath'); c.operation = op; L.new(p, c.inputs[0]); L.new(q, c.inputs[1]); return c.outputs[0]
    k = lambda t: M.smooth(M.P(t, a, z)); q = (lambda t: M.smooth(M.P(t, out, out + (z - a) * .7))) if out else (lambda t: 0.)
    if rtl:   # shown for x > head, gone for x > tail
        head = lambda t: x1 + .1 * w - 1.2 * w * k(t); tail = lambda t: x1 + .1 * w - 1.2 * w * q(t)
        vis = mul(cmp('GREATER_THAN', 'h', head), cmp('LESS_THAN', 'l', tail)); edge = cmp('LESS_THAN', 'e', lambda t: head(t) + .035 * w)
    else:
        head = lambda t: x0 - .1 * w + 1.2 * w * k(t); tail = lambda t: x0 - .1 * w + 1.2 * w * q(t)
        vis = mul(cmp('LESS_THAN', 'h', head), cmp('GREATER_THAN', 'l', tail)); edge = cmp('GREATER_THAN', 'e', lambda t: head(t) - .06 * w)
    c = N.new('ShaderNodeMix'); c.data_type = 'RGBA'; c.inputs[6].default_value = lin(color); c.inputs[7].default_value = lin(GREEN); L.new(edge, c.inputs[0]); L.new(c.outputs[2], e.inputs[0])
    L.new(vis, mx.inputs[0]); L.new(t.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0])
    ob = flat(name, groups, [m, m], .002, scale); ob.visible_shadow = False
    curve(ob, 'hide_render', lambda t: 1. if t < a or (out and t > out + (z - a)) else 0.); return ob

# the small line: it rides with the camera, low in the frame
CAMO = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); col.objects.link(CAMO); scene.camera = CAMO
def note():
    size, x, gr = 44, 0., []
    for w in OL['lines']['note'][0]:
        x -= w['adv']; gr += [[[(px + x, py) for px, py in c] for c in g] for g in w['glyphs']]; x -= OL['space'] * .95
    ob = wiped('note', gr, '#C9D0D4', 1., True, K['note'], K['note'] + .6, K['noteOut'], x, 0)
    d = 40.; k = d * PXMM; ob.parent = CAMO; ob.scale = (size * k,) * 3
    def loc(t): sx, sy = M.shift(t); return ((510 - x * size / 2 - 540) * k + sx * d * .36, (960 - 1428) * k + sy * d * .36, -d)
    vec(ob, 'location', loc)
note()

# ---- the picture: our mark, out of focus, then sharp ------------------------------------------------------------------------------------------
MX = [p[0] for g in OL['mark'] for c in g for p in c]; MY = [p[1] for g in OL['mark'] for c in g for p in c]; mcx, mcy = (min(MX) + max(MX)) / 2, (min(MY) + max(MY)) / 2; MS = 9.6 / (max(MY) - min(MY))
def bokeh():
    n = 72; gr = [[[(x - mcx, y - mcy) for x, y in c] for c in g] for g in OL['mark']]
    foc = lambda t: M.smooth(M.P(t, K['blur'], K['sharp'])) ** .8
    m = bpy.data.materials.new('mark blur'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    o = N.new('ShaderNodeOutputMaterial'); ad = N.new('ShaderNodeAddShader'); t = N.new('ShaderNodeBsdfTransparent'); e = N.new('ShaderNodeEmission'); e.name = 'E'; e.inputs[0].default_value = lin(GREEN)
    L.new(t.outputs[0], ad.inputs[0]); L.new(e.outputs[0], ad.inputs[1]); L.new(ad.outputs[0], o.inputs[0])
    node_value(m, 'E', 1, lambda t: (1. / n) * M.smooth(M.P(t, K['blur'], K['blur'] + .5)) * (1 + 1.6 * (1 - foc(t))))
    base = flat('mark', gr, [m, m], 0., MS)
    for i in range(n):
        ob = base if i == 0 else bpy.data.objects.new(f'mark {i}', base.data)
        if i: col.objects.link(ob)
        a = i * 2.39996; ring = math.sqrt(i / (n - 1)); ob.visible_shadow = False
        def loc(t, i=i, a=a, ring=ring):
            r = (1 - foc(t)) * 1.9 * ring; return (r * math.cos(a), r * math.sin(a), 10.02 + i * .001)
        vec(ob, 'location', loc); curve(ob, 'hide_render', lambda t: 1. if t < K['blur'] else 0.)
        vec(ob, 'scale', lambda t: (1 + .22 * (1 - foc(t)) + .05 * (1 - M.spring(t - K['sharp'], 4, .4)) * (t > K['sharp']),) * 3)
bokeh()
WX = [p[0] for g in OL['word'] for c in g for p in c]; WY = [p[1] for g in OL['word'] for c in g for p in c]; WS = 15.2 / (max(WX) - min(WX)); wcx, wcy = (min(WX) + max(WX)) / 2, (min(WY) + max(WY)) / 2
wm = wiped('wordmark', [[[(x - wcx, y - wcy) for x, y in c] for c in g] for g in OL['word']], LIGHT, WS, False, K['word'], K['final'], None, -7.6, 7.6); wm.location = (0, -11.6, 9.56)

# ---- camera, light, render ------------------------------------------------------------------------------------------------------------------------
cd = CAMO.data; cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = M.SENSOR; cd.lens = M.LENS_MM; cd.clip_start, cd.clip_end = 1, 3000
vec(CAMO, 'location', lambda t: M.cam(t)[0]); CAMO.rotation_mode = 'QUATERNION'
_q = {}
def quat(t):
    _, r, u, bk, _ = M.cam(t); q = Matrix((tuple(r), tuple(u), tuple(bk))).transposed().to_quaternion(); return tuple(q if q.w > 0 else -q)
vec(CAMO, 'rotation_quaternion', quat, 4); curve(cd, 'shift_x', lambda t: M.shift(t)[0]); curve(cd, 'shift_y', lambda t: M.shift(t)[1])
def area(name, loc, look, sx, sy, power, color=LIGHT, gloss=True):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = sx, sy; l.energy = power; l.color = lin(color)[:3]
    o = bpy.data.objects.new(name, l); col.objects.link(o); o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = gloss; return o
area('key', (-90, 30, 120), (0, 5, 5), 70, 60, 190000, gloss=False)
area('front', (25, -170, 60), (0, 0, 4), 120, 90, 300000)
area('rim r', (130, 50, 34), (0, 10, 4), 14, 110, 70000); area('rim l', (-130, 40, 30), (0, 10, 4), 12, 110, 50000)
area('strip', (10, 170, 60), (0, 12, 5), 170, 5, 3500)
area('gleam', (-14, 100, 116), (0, 5, 6), 110, 9, 16000)     # seen in the back glass only when the camera looks down at it
for o in col.objects:
    if o.type == 'LIGHT': o.visible_transmission = False       # their image deep in the lens glass is only noise
w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = lin(DARK); bg.inputs[1].default_value = 1
_n, _l = w.node_tree.nodes, w.node_tree.links; _lp = _n.new('ShaderNodeLightPath'); _mx = _n.new('ShaderNodeMix'); _mx.data_type = 'RGBA'; _mx.inputs[6].default_value = (.055, .06, .063, 1); _mx.inputs[7].default_value = lin(DARK); _l.new(_lp.outputs['Is Camera Ray'], _mx.inputs[0]); _l.new(_mx.outputs[2], bg.inputs[0])
fm = mat('floor', '#0C0E0F', 0, .14, spec=.5); FZ = -18.2
def floor_fade():
    N, L = fm.node_tree.nodes, fm.node_tree.links; p = N['Principled BSDF']; g = N.new('ShaderNodeNewGeometry'); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(g.outputs['Position'], ln.inputs[0])
    r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs[1].default_value = 30; r.inputs[2].default_value = 95; r.inputs[3].default_value = 1; r.inputs[4].default_value = 0; L.new(ln.outputs['Value'], r.inputs[0]); L.new(r.outputs[0], p.inputs['Alpha'])
floor_fade()
floor = obj('floor', [(-300, -300, FZ), (300, -300, FZ), (300, 300, FZ), (-300, 300, FZ)], [(0, 1, 2, 3)], [fm])
lit = bpy.data.collections.new('lit')
for o in list(col.objects):
    if o is not floor and o.type == 'MESH': lit.objects.link(o)
for o in col.objects:
    if o.type == 'LIGHT': o.light_linking.receiver_collection = lit
for o in list(lit.objects):
    if o.name.startswith(('window', 'element', 'filter')) and 'holder' not in o.name: lit.objects.unlink(o)
r = scene.render; r.engine = 'CYCLES'; cy = scene.cycles; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
for d in pr.devices: d.use = d.type == 'OPTIX'
cy.device = 'GPU'; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.use_denoising = True; cy.denoiser = 'OPTIX'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
cy.max_bounces = 10; cy.transmission_bounces = 10; cy.transparent_max_bounces = 90; cy.diffuse_bounces = 2; cy.glossy_bounces = 4; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 4
r.use_persistent_data = True; r.use_motion_blur = '--sharp' not in argv; r.motion_blur_shutter = .5
r.resolution_x, r.resolution_y, r.resolution_percentage = M.W, M.H, round(SCALE * 100); r.fps = M.FPS; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.compression = 15; r.dither_intensity = 1

scene.view_settings.view_transform = 'Standard'; scene.view_settings.look = 'None'; scene.frame_start, scene.frame_end = 0, NF
print(f'built, {len(cuttable)} parts, {len(FR)} frames', flush=True)
t0 = time.time(); done = 0
for f in FR:
    path = os.path.join(OUT, f'{f:04d}.png')
    if '--range' in argv and os.path.exists(path) and '--force' not in argv: continue
    bake(tm(f)); scene.frame_set(f); tmp = os.path.join(OUT, f'.{f:04d}.tmp.png'); r.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, path); done += 1
    if done % 10 == 0 or len(FR) < 30: print(f'frame {f}  {(time.time() - t0) / done:.2f} s each', flush=True)
print('done', done, f'{time.time() - t0:.0f} s', flush=True)
