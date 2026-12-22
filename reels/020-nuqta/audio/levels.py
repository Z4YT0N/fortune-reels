# Level of the score at every beat, in dB, plus the moments that must be quiet or loud. usage: python audio/levels.py [out/music.wav]
import sys, wave
import numpy as np
w = wave.open(sys.argv[1] if len(sys.argv) > 1 else 'out/music.wav'); n = w.getnframes(); r = w.getframerate(); raw = w.readframes(n)
b = np.frombuffer(raw, np.uint8).reshape(-1, 3).astype(np.int32) if w.getsampwidth() == 3 else None
x = (((b[:, 0] | b[:, 1] << 8 | b[:, 2] << 16) << 8) >> 8) / 8388608 if b is not None else np.frombuffer(raw, '<i2') / 32768
m = x.reshape(-1, 2).mean(1); B = .6
db = lambda a, z: 20 * np.log10(np.sqrt((m[int(a * r):int(z * r)] ** 2).mean()) + 1e-9)
print(' '.join(f'{k}:{db(k * B, (k + 1) * B):.0f}' for k in range(44)))
print(f'hush {db(20.7 * B, 20.97 * B):.1f}  burst {db(21 * B, 21 * B + .3):.1f}  before blow {db(29.5 * B, 29.75 * B):.1f}  blow {db(30 * B, 30 * B + .25):.1f}  loudest other {max(db(t, t + .25) for t in np.arange(0, 26, .05) if not 17.7 < t < 18.7):.1f}')
