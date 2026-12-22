import json,subprocess,re,sys
sys.stdout.reconfigure(encoding='utf8')
for k in sys.argv[2:]:
    p=f'{sys.argv[1]}/audio/vo/{k}'
    print(k,' '.join(f'{w[0]}[{w[1]:.2f}-{w[2]:.2f}]' for w in json.load(open(p+'.json',encoding='utf8'))))
    o=subprocess.run(['ffmpeg','-hide_banner','-i',p+'.wav','-af','silencedetect=n=-38dB:d=0.12','-f','null','-'],capture_output=True,text=True).stderr
    s=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',o)]; e=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',o)]
    print('  sound:',[(round(a,2),round(b,2)) for a,b in zip([0]+e,s+[99])])
