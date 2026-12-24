# Flow pictures -> textures of the room: neutral colours (the brand has no beige), sizes that mipmap well.
from PIL import Image, ImageFilter
import numpy as np, os
D=os.path.dirname(os.path.abspath(__file__))+'/'
def cool(im,k,tint=(.985,1.0,1.02)):
    a=np.asarray(im.convert('RGB')).astype(float)/255; g=a.mean(-1,keepdims=True); a=(g+(a-g)*k)*np.array(tint); return Image.fromarray((a.clip(0,1)*255+.5).astype('uint8'))
g=Image.open(D+'garden.png').convert('RGB').resize((1024,1024),Image.LANCZOS); a=np.asarray(g).astype(float)/255; r=(a[...,0]-a[...,2])[...,None]; gr=np.clip((a[...,1]-np.maximum(a[...,0],a[...,2]))*8,0,1)[...,None]
m=a.mean(-1,keepdims=True); b=np.where(r>0, m+(a-m)*(.35+.65*gr), a); Image.fromarray((b.clip(0,1)*255).astype('uint8')).save(D+'../assets/flow/garden.jpg',quality=93)
cool(Image.open(D+'floor.png').resize((2048,2048),Image.LANCZOS),.25).save(D+'../assets/flow/floor.jpg',quality=93)
p=Image.open(D+'../.cache/plant.png'); b=p.getbbox(); p=p.crop(b); print('plant',p.size); w,h=p.size; k=1024/h; p=p.resize((round(w*k),1024),Image.LANCZOS); c=Image.new('RGBA',(512,1024)); c.paste(p.resize((min(512,p.width),1024)),((512-min(512,p.width))//2,0)); c.save(D+'../assets/flow/plant.png'); print('w/h',w/h)
