"""Shape every line of copy.json with HarfBuzz and flatten it, with the logo, to polygons: outlines.json.
Run with the system Python (uharfbuzz, fontTools). One em = 1 unit. Words stay separate, so each can move alone."""
import json, os, re
import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.svgLib.path import parse_path

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, '../assets/fonts/IBMPlexSansArabic-Bold.ttf')
FONT_S = os.path.join(HERE, '../assets/fonts/IBMPlexSansArabic-SemiBold.ttf')

class Flat(BasePen):
    def __init__(self, n=10):
        super().__init__(None); self.c = []; self.n = n
    def _moveTo(self, p): self.c.append([p])
    def _lineTo(self, p): self.c[-1].append(p)
    def _curveToOne(self, a, b, c):
        p = self.c[-1][-1]
        for i in range(1, self.n + 1):
            t = i / self.n; u = 1 - t
            self.c[-1].append(tuple(u**3*p[k] + 3*u*u*t*a[k] + 3*u*t*t*b[k] + t**3*c[k] for k in (0, 1)))
    def _qCurveToOne(self, a, c):
        p = self.c[-1][-1]
        for i in range(1, self.n + 1):
            t = i / self.n; u = 1 - t
            self.c[-1].append(tuple(u*u*p[k] + 2*u*t*a[k] + t*t*c[k] for k in (0, 1)))
    def _closePath(self): pass
    def _endPath(self): pass

def clean(contours):
    out = []
    for c in contours:
        q = [c[0]]
        for p in c[1:]:
            if abs(p[0]-q[-1][0]) + abs(p[1]-q[-1][1]) > 1e-6: q.append(p)
        if len(q) > 1 and abs(q[0][0]-q[-1][0]) + abs(q[0][1]-q[-1][1]) < 1e-6: q.pop()
        if len(q) > 2: out.append([[round(x, 5), round(y, 5)] for x, y in q])
    return out

def shaper(path):
    face = hb.Face(hb.Blob.from_file_path(path)); font = hb.Font(face); em = face.upem
    def shape(text):
        buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
        hb.shape(font, buf, {'kern': True, 'liga': True})
        x = 0; glyphs = []
        for gi, gp in zip(buf.glyph_infos, buf.glyph_positions):
            pen = Flat(); font.draw_glyph_with_pen(gi.codepoint, pen)
            cs = [[((px + x + gp.x_offset)/em, (py + gp.y_offset)/em) for px, py in c] for c in pen.c]
            if cs: glyphs.append(clean(cs))
            x += gp.x_advance
        return {'text': text, 'adv': x/em, 'glyphs': glyphs}
    return shape

bold, semi = shaper(FONT), shaper(FONT_S)
copy = json.load(open(os.path.join(HERE, 'copy.json'), encoding='utf8'))
out = {'space': bold(' ')['adv'], 'lines': {}}
for k, lines in copy.items():
    f = semi if k == 'note' else bold
    out['lines'][k] = [[f(w) for w in ln.split(' ')] for ln in lines]

svg = open(os.path.join(HERE, '../assets/logo/logo-white.svg'), encoding='utf8').read()
mark, word = [], []
for cls, d in re.findall(r'<path class="(cls-\d)" d="([^"]+)"', svg):
    pen = Flat(14); parse_path(d, pen)
    (mark if cls == 'cls-2' else word).append(clean([[(x/103.9, -y/103.9) for x, y in c] for c in pen.c]))
out['mark'], out['word'] = mark, word
json.dump(out, open(os.path.join(HERE, 'outlines.json'), 'w', encoding='utf8'))
for k, v in out['lines'].items(): print(k, [[round(w['adv'], 2) for w in ln] for ln in v])
print('mark', len(mark), 'word', len(word))
