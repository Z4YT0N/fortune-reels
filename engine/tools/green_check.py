# green_check.py <video>[@t1,t2,...] ...: decode frames as a phone does (BT.709) and print the commonest green; brand green must be near (0, 219, 51)
import subprocess, sys, numpy as np
# Decode a few frames as a phone does (BT.709) and report the commonest saturated green.
for spec in sys.argv[1:]:
    f, *ts = spec.split('@'); ts = ts[0].split(',') if ts else ['5','12','20']
    best=None
    for t in ts:
        raw=subprocess.run(['ffmpeg','-v','error','-ss',t,'-i',f,'-frames:v','1','-vf','scale=540:960:in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24','-f','rawvideo','-'],capture_output=True).stdout
        a=np.frombuffer(raw,np.uint8)
        if a.size==0: continue
        a=a.reshape(-1,3).astype(int)
        m=(a[:,1]>150)&(a[:,0]<60)&(a[:,2]<110)
        if m.sum()<200: continue
        g=a[m]; q=g//4; u,c=np.unique(q,axis=0,return_counts=True)
        i=c.argmax(); sel=g[(q==u[i]).all(1)].mean(0).round().astype(int)
        if best is None or c[i]>best[0]: best=(int(c[i]),t,tuple(int(x) for x in sel))
    p=subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,nb_frames,color_space,color_primaries,color_transfer','-of','csv=p=0',f],capture_output=True,text=True).stdout.strip()
    print(f.split('/')[-1], p, 'green', best)
