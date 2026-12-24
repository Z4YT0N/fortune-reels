"""Google Flow without a browser on this laptop: asks the flow-api service on our server (reference: fortune-next/deploy/vps/flow-api/README.md).
  python engine/tools/flow_api.py status
  python engine/tools/flow_api.py upload <image>                                    prints the media id
  python engine/tools/flow_api.py image <prompt.txt> <out.png> [--ref id ...] [--aspect 9:16]    prints the media id
Images are free (max_credits 0). 1530x2720 for 9:16. The service leaves 20 to 45 s between jobs, 20 an hour.
If it answers service_paused, stop: do not retry."""
import json, os, sys, time
import subprocess as sp
HEAD = 'T=$(grep -h ^FLOW_API_TOKEN= /etc/flow-api.env | cut -d= -f2-); curl -s -m 150 -H "Authorization: Bearer $T" '
URL = 'http://127.0.0.1:8791/v1/'


def call(args, data=None):
    for wait in (2, 5, 0):
        r = sp.run(['ssh', '-o', 'ConnectTimeout=15', 'hostinger-vps', HEAD + args], input=data or b'', capture_output=True)
        if r.returncode != 255 or data or not wait:  # only a lost connection of a read is tried again
            break
        time.sleep(wait)
    if r.returncode:
        sys.exit(f'ssh or curl failed ({r.returncode}): {r.stderr.decode("utf-8", "replace")[-300:]}')
    return r.stdout


def finish(j):
    while j.get('status') in ('queued', 'running'):
        j = json.loads(call(f'"{URL}jobs/{j["id"]}?wait=100"'))
    if j.get('status') != 'succeeded':
        sys.exit('FAILED ' + json.dumps(j.get('error') or j, ensure_ascii=False)[:500])
    return j


if len(sys.argv) < 2:
    sys.exit(__doc__)
cmd, a = sys.argv[1], sys.argv[2:]
if cmd == 'status':
    print(call(f'{URL}status').decode())
elif cmd == 'upload':
    kind = {'.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp'}[os.path.splitext(a[0])[1].lower()]
    print(finish(json.loads(call(f'-H "Content-Type: image/{kind}" --data-binary @- {URL}uploads', open(a[0], 'rb').read())))['outputs'][0]['id'])
elif cmd == 'image':
    prompt, out = open(a[0], encoding='utf-8').read().strip(), a[1]
    aspect = a[a.index('--aspect') + 1] if '--aspect' in a else '9:16'
    refs = [x for x in a[a.index('--ref') + 1:] if not x.startswith('--') and x != aspect] if '--ref' in a else []
    body = {'prompt': prompt, 'aspect': aspect, 'max_credits': 0, **({'references': refs} if refs else {})}
    j = finish(json.loads(call(f'-H "Content-Type: application/json" --data-binary @- {URL}images', json.dumps(body, ensure_ascii=False).encode())))
    o = j['outputs'][0]
    open(out, 'wb').write(call(f'http://127.0.0.1:8791{o["url"]}' if o['url'].startswith('/') else o['url']))
    print(o['id'], f'{o.get("width")}x{o.get("height")}', 'cost', j.get('cost'))
else:
    sys.exit(__doc__)
