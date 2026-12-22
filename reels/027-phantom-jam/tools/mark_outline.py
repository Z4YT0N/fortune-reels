from PIL import Image,ImageDraw
import re
import os; s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','logo','mark.svg')).read()
ds=re.findall(r' d="([^"]+)"',s)
def parse(d):
    tok=re.findall(r'[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?',d); i=0; cur=(0,0); subs=[]; cmd=None; last=None
    def n():
        nonlocal i; v=float(tok[i]); i+=1; return v
    while i<len(tok):
        if tok[i].isalpha(): cmd=tok[i]; i+=1
        if cmd in 'zZ': subs[-1].append(subs[-1][0]); cur=subs[-1][0]; last=None; continue
        rel=cmd.islower(); ox,oy=cur if rel else (0,0); c=cmd.upper()
        if c=='M': cur=(ox+n(),oy+n()); subs.append([cur]); cmd='l' if rel else 'L'; last=None
        elif c=='L': cur=(ox+n(),oy+n()); subs[-1].append(cur); last=None
        elif c=='H': cur=(ox+n(),cur[1]); subs[-1].append(cur); last=None
        elif c=='V': cur=(cur[0],oy+n()); subs[-1].append(cur); last=None
        elif c in 'CS':
            if c=='C': a=(ox+n(),oy+n())
            else: a=(2*cur[0]-last[0],2*cur[1]-last[1]) if last else cur
            b=(ox+n(),oy+n()); e=(ox+n(),oy+n())
            for k in range(1,25):
                t=k/24; q=1-t; subs[-1].append(tuple(q**3*cur[j]+3*q*q*t*a[j]+3*q*t*t*b[j]+t**3*e[j] for j in (0,1)))
            last=b; cur=e
    return subs
