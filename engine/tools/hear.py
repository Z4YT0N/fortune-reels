# hear.py <video>: speech-to-text of the finished mix, with sentence times
import os, sys, subprocess, json, uuid, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import secret
a=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-vn','-ac','1','-b:a','128k','-f','mp3','-'],capture_output=True,check=True).stdout
b=uuid.uuid4().hex; p=f'--{b}\r\nContent-Disposition: form-data; name='
body=(f'{p}"model_id"\r\n\r\nscribe_v1\r\n{p}"language_code"\r\n\r\nara\r\n{p}"file"; filename="a.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n').encode()+a+f'\r\n--{b}--\r\n'.encode()
r=json.loads(urllib.request.urlopen(urllib.request.Request('https://api.elevenlabs.io/v1/speech-to-text',data=body,headers={'xi-api-key':secret('ELEVENLABS_API_KEY'),'Content-Type':f'multipart/form-data; boundary={b}'}),timeout=90).read())
line=[];
for w in r['words']:
    if w['type']!='word':
        if w['type']=='audio_event': print('   ',w['text'])
        continue
    if line and w['start']-line[-1]['end']>.45: print(f"{line[0]['start']:5.1f}-{line[-1]['end']:5.1f}",' '.join(x['text'] for x in line)); line=[]
    line.append(w)
if line: print(f"{line[0]['start']:5.1f}-{line[-1]['end']:5.1f}",' '.join(x['text'] for x in line))
