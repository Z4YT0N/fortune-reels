"""Voice-over for a code-driven film (reels/019 onwards): one ElevenLabs take, word times, and a check of what was said.
  python engine/tools/say.py <text.txt> <reel folder> [take name] [--voice fahad|layan]
Writes <reel>/audio/vo/<take>.wav (48 kHz, for sample() in score.mjs), .mp3, .json ([word, start, end] in seconds)
and .heard.txt (what speech-to-text heard, with the differences). Plain Gulf text, no tashkeel, numbers as spoken words.
Voices: the two the owner picked from six samples on 2026-12-23, fahad (man, default) and layan (woman). He rejected the old clone.
Spell words correctly (صورة, أقصر, ثانية; not صوره, اقصر, ثانيه): the accepted samples were written that way.
Each reel may send 5,000 characters in all; the count is kept in audio/vo/used.txt. Never stretch a take above x1.05.
Speech-to-text proves the words, not the accent: say so in the report, only the owner's ear can pass it."""
import base64, difflib, json, os, re, subprocess, sys, urllib.error, urllib.request, uuid
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import die, secret

VOICES, MODEL, LIMIT = {'fahad': 'YCN2uLvOoKxKJtRmeub3', 'layan': 'gVzwmdZzRgBrNjXaTmi5'}, 'eleven_v3', 5000
who = 'fahad'
if '--voice' in sys.argv:
    i = sys.argv.index('--voice'); who = (sys.argv[i + 1:i + 2] or [''])[0]; del sys.argv[i:i + 2]
if who not in VOICES:
    die('voice: fahad or layan')
VOICE = VOICES[who]
if len(sys.argv) < 3:
    die(__doc__)
text = open(sys.argv[1], encoding='utf-8').read().strip()
take = sys.argv[3] if len(sys.argv) > 3 else 'a'
if not re.fullmatch(r'[\w-]+', take):
    die('take name: letters, digits, - and _ only')
if not text:
    die('the text file is empty')
if re.search('[\u064b-\u0652]', text):
    die('remove the tashkeel: the owner rejected it')
out = os.path.join(sys.argv[2], 'audio', 'vo'); os.makedirs(out, exist_ok=True)
ledger = os.path.join(out, 'used.txt'); used = int(open(ledger).read()) if os.path.exists(ledger) else 0
if used + len(text) > LIMIT:
    die(f'budget: {used} of {LIMIT} characters used, this take needs {len(text)}')
key = secret('ELEVENLABS_API_KEY'); base = os.path.join(out, take)


def post(url, data, ctype):
    try:
        return json.loads(urllib.request.urlopen(urllib.request.Request(url, data=data, headers={'xi-api-key': key, 'Content-Type': ctype}), timeout=180).read())
    except urllib.error.HTTPError as e:
        die(f'HTTP {e.code}: {e.read().decode("utf-8", "replace")[:300]}')


r = post(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192',
         json.dumps({'text': text, 'model_id': MODEL, 'language_code': 'ar', 'voice_settings': {'stability': 0.5}}).encode(), 'application/json')
open(ledger, 'w').write(str(used + len(text)))
open(base + '.mp3', 'wb').write(base64.b64decode(r['audio_base64']))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', base + '.mp3', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', base + '.wav'], check=True)
al, words, cur, st, end = r['alignment'], [], '', None, 0
for ch, s, e in zip(al['characters'] + [' '], al['character_start_times_seconds'] + [0], al['character_end_times_seconds'] + [0]):
    if ch.isspace():
        if cur:
            words.append([cur, round(st, 3), round(end, 3)]); cur, st = '', None
    else:
        st = s if st is None else st; cur += ch; end = e
json.dump(words, open(base + '.json', 'w', encoding='utf-8'), ensure_ascii=False)

b = uuid.uuid4().hex; part = f'--{b}\r\nContent-Disposition: form-data; name='
body = (f'{part}"model_id"\r\n\r\nscribe_v1\r\n{part}"language_code"\r\n\r\nara\r\n{part}"file"; filename="a.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n').encode() \
    + open(base + '.mp3', 'rb').read() + f'\r\n--{b}--\r\n'.encode()
heard = post('https://api.elevenlabs.io/v1/speech-to-text', body, f'multipart/form-data; boundary={b}')['text']
norm = lambda s: [w for w in (re.sub(r'[^\w]', '', x) for x in re.sub(r'\[[^\]]*\]', '', s).split()) if w]
A, H = norm(text), norm(heard)
diff = [f'{op}: script={A[i:j]} heard={H[k:m]}' for op, i, j, k, m in difflib.SequenceMatcher(None, A, H).get_opcodes() if op != 'equal']
open(base + '.heard.txt', 'w', encoding='utf-8').write(heard + '\n\n' + ('\n'.join(diff) or 'MATCH'))
print(f'{take} ({who}): {words[-1][2]:.2f} s, {len(words)} words, {len(words) / words[-1][2]:.2f} words/s, {len(diff)} differences, {used + len(text)}/{LIMIT} characters used')
