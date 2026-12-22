"""python tools/tile.py out.png cols width file...   puts pictures side by side, for looking"""
import sys; from PIL import Image
o, c, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); im = [Image.open(f).convert('RGB') for f in sys.argv[4:]]; h = round(w * im[0].height / im[0].width); r = -(-len(im) // c); s = Image.new('RGB', (c * (w + 6), r * (h + 6)), 'white')
for i, m in enumerate(im): s.paste(m.resize((w, h), Image.LANCZOS), ((i % c) * (w + 6), (i // c) * (h + 6)))
s.save(o)
