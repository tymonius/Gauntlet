"""Record narration locally with Kokoro (Apache-2.0). No network or paid API.
usage: narrate.py <model_dir> <out_dir> [voice]"""
import json, sys, pathlib, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
here = pathlib.Path(__file__).resolve().parent.parent
mdl, out = map(pathlib.Path, sys.argv[1:3]); out.mkdir(parents=True, exist_ok=True)
S = json.loads((here/'script.json').read_text()); v = S['voice']
k = Kokoro(str(mdl/'kokoro-v1.0.onnx'), str(mdl/'voices-v1.0.bin'))
voice = sys.argv[3] if len(sys.argv) > 3 else v['voice']
dur = {}
for l in S['lines']:
    a, sr = k.create(l.get('phonemes', l['text']), is_phonemes='phonemes' in l, voice=voice, speed=l.get('speed', v['speed']), lang='en-gb' if voice[0]=='b' else 'en-us')
    n = np.flatnonzero(np.abs(a) > 0.008); a = a[max(0, n[0]-int(.02*sr)):n[-1]+int(.12*sr)]
    sf.write(out/f"{l['id']}.wav", a, sr); dur[l['id']] = round(len(a)/sr, 2)
(out/'durations.json').write_text(json.dumps(dur, indent=1)); print(dur, sum(dur.values()))
