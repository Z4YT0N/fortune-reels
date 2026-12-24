import sys
from PIL import Image
out,cols,w,*fs=sys.argv[1:]; cols=int(cols); w=int(w); h=w*16//9
s=Image.new('RGB',(cols*(w+8),((len(fs)+cols-1)//cols)*(h+8)),(255,0,90))
for i,f in enumerate(fs): s.paste(Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS),((i%cols)*(w+8),(i//cols)*(h+8)))
s.save(out)
