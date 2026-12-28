"""Narration with Kokoro (Apache 2.0), run locally. Usage: python tts.py <folder with kokoro-v1.0.onnx and voices-v1.0.bin>"""
import json, sys, wave, numpy as np
from kokoro_onnx import Kokoro
k = Kokoro(sys.argv[1] + '/kokoro-v1.0.onnx', sys.argv[1] + '/voices-v1.0.bin'); t = 0; out = []
for l in json.load(open('script.json')):
    x, sr = k.create(l['text'], voice='af_heart', speed=l.get('speed', 1.04), lang='en-us')
    loud = np.where(np.abs(x) > .01)[0]; x = x[max(0, loud[0] - 400): loud[-1] + 1600]; x = x / np.sqrt((x[np.abs(x) > .02] ** 2).mean()) * .11
    with wave.open(f"work/{l['id']}.wav", 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.tanh(x) * 32767).astype(np.int16).tobytes())
    t += l['gap']; d = len(x) / sr; out.append({**l, 's': round(t, 3), 'e': round(t + d, 3)}); t += d
segs = []
for l in out:
    if not segs or segs[-1]['name'] != l['seg']: segs.append({'name': l['seg'], 'from': 0 if not segs else round(l['s'] - min(.35, l['gap'] * .6), 3)})
total = round(t + 3.2, 2)
for i, s in enumerate(segs): s['to'] = segs[i + 1]['from'] if i + 1 < len(segs) else total
json.dump({'lines': out, 'segs': segs, 'duration': total}, open('work/timeline.json', 'w'), indent=1)
f = lambda s: '%02d:%02d:%02d,%03d' % (s // 3600, s % 3600 // 60, s % 60, round(s % 1 * 1000) % 1000)
open('../docs/wrongverse-demo.srt', 'w').write('\n'.join(f"{i + 1}\n{f(l['s'])} --> {f(l['e'] + .2)}\n{l['text']}\n" for i, l in enumerate(out)))
print('duration', total); print(' '.join(f"{l['id']}:{l['s']:.1f}-{l['e']:.1f}" for l in out))
