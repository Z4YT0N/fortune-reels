"""Does the codec tint her? Reads the colour planes of single encoded frames and compares the cat with the ground (levels out of 255).
usage: python tools/chroma_test.py out/film.mp4 [...] [--map out/map.png]"""
import subprocess, sys, numpy as np
from PIL import Image, ImageDraw
buf = open('assets/data/cat.dots', 'rb').read(); ng, nf, nt, _ = np.frombuffer(buf, '<i4', 4); idx = np.frombuffer(buf, '<i4', nf + 1, 16 + ng * 10)
src = [l for l in open('tools/effect_test.py', encoding='utf-8').read().split('\n') if l.startswith('idx =')][0]; exec(src)
args = sys.argv[1:]; out = args[args.index('--map') + 1] if '--map' in args else None; files = [a for a in args if a.endswith('.mp4')]
def key(f, w, h):
    im = Image.new('1', (1080, 1920)); d = ImageDraw.Draw(im)
    for q in cd[idx[f]:idx[f + 1]]: x, y = q['x'] / 16, q['y'] / 16; d.ellipse([x - 11, y - 11, x + 11, y + 11], fill=1)
    return np.asarray(im.resize((w, h), Image.NEAREST))
maps = []
for mp4 in files:
    w, h = map(int, subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', mp4], text=True).strip().split('x')); r = []
    for f in [30, 75, 110, 262, 320, 345, 400]:
        raw = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', '%.4f' % ((f - 0.4) / 30), '-i', mp4, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-']), 'u1').astype('f4')
        u = raw[w * h:w * h * 5 // 4].reshape(h // 2, w // 2) - 128; v = raw[w * h * 5 // 4:].reshape(h // 2, w // 2) - 128; m = key(f, w // 2, h // 2); yy, xx = np.mgrid[0:h // 2, 0:w // 2]; k = w / 2160
        g = (np.abs(u) > 9) | (np.abs(v) > 9); g = np.asarray(Image.fromarray(g).resize((w // 40, h // 40), Image.BOX).resize((w // 2, h // 2))) > 0; a = (yy > 560 * k) & (yy < 1500 * k) & ~g
        r.append((f, u[a & m].mean(), u[a & ~m].mean(), v[a & m].mean(), v[a & ~m].mean()))
        if out and f in (30, 320): maps.append(np.clip(128 + np.asarray(Image.fromarray(-u).resize((270, 480), Image.BOX)) * 14, 0, 255).astype('u1'))
    print(mp4); [print('  frame %3d  blue: cat %+.2f ground %+.2f   red: cat %+.2f ground %+.2f' % q) for q in r]
if out: Image.fromarray(np.hstack(maps)).save(out)
