"""python tools/sheet.py out.png cols width a.png b.png ...  (contact sheet, with the frame number on each)"""
import sys, os
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fs = sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in fs]; h = round(w * ims[0].height / ims[0].width); rows = -(-len(ims) // cols)
S = Image.new('RGB', (cols * (w + 4), rows * (h + 4)), (70, 70, 70)); d = ImageDraw.Draw(S)
for i, (im, f) in enumerate(zip(ims, fs)):
    x, y = (i % cols) * (w + 4), (i // cols) * (h + 4); S.paste(im.resize((w, h), Image.LANCZOS), (x, y)); d.text((x + 5, y + 4), os.path.basename(f)[:-4], fill=(255, 220, 0))
S.save(out)
