"""Record narration locally. No network or paid API.
A Kokoro voice reads a short passage; Pocket TTS then speaks the script in that (synthetic) voice, which
sounds more natural than Kokoro alone. Every sentence is transcribed by Whisper and retaken until it matches.
usage: narrate.py <model_dir> <out_dir> [voice] [line,line,...]
model_dir: kokoro-v1.0.onnx, voices-v1.0.bin, sherpa-onnx-pocket-tts-int8-2026-01-26/, sherpa-onnx-whisper-base.en/"""
import json, re, sys, pathlib, numpy as np, soundfile as sf, sherpa_onnx as so
from kokoro_onnx import Kokoro
from scipy.signal import resample_poly
here = pathlib.Path(__file__).resolve().parent.parent; m, out = map(pathlib.Path, sys.argv[1:3]); out.mkdir(parents=True, exist_ok=True)
S = json.loads((here/'script.json').read_text()); voice = sys.argv[3] if len(sys.argv) > 3 else S['voice']['voice']; only = sys.argv[4].split(',') if len(sys.argv) > 4 else None
k = Kokoro(str(m/'kokoro-v1.0.onnx'), str(m/'voices-v1.0.bin')); st = k.get_voice_style
STYLE = {'george': st('bm_george'), 'lewis-george': st('bm_lewis')*.55+st('bm_george')*.45, 'fable-george': st('bm_fable')*.55+st('bm_george')*.45, 'daniel': st('bm_daniel')}[voice]
REF = 'The winter had been long, and the men were tired of waiting. When the order finally came, nobody spoke. They took up their packs, looked once at the river behind them, and began to walk.'
ref, rsr = k.create(REF, voice=STYLE, speed=.9, lang='en-gb'); ref = ref.astype(np.float32)
p = str(m/'sherpa-onnx-pocket-tts-int8-2026-01-26')+'/'; w = str(m/'sherpa-onnx-whisper-base.en')+'/base.en-'
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=2, pocket=so.OfflineTtsPocketModelConfig(lm_flow=p+'lm_flow.int8.onnx', lm_main=p+'lm_main.int8.onnx', encoder=p+'encoder.onnx', decoder=p+'decoder.int8.onnx', text_conditioner=p+'text_conditioner.onnx', vocab_json=p+'vocab.json', token_scores_json=p+'token_scores.json'))))
asr = so.OfflineRecognizer.from_whisper(encoder=w+'encoder.int8.onnx', decoder=w+'decoder.int8.onnx', tokens=w+'tokens.txt', num_threads=2)
words = lambda t: re.sub('[^a-z ]', '', t.lower().replace('-', ' ').replace('3', 'three').replace('6', 'six').replace('2', 'two')).split()
def hear(x, sr):
    s = asr.create_stream(); s.accept_waveform(16000, np.r_[np.zeros(4000), resample_poly(x, 16000, sr), np.zeros(6000)].astype(np.float32)); asr.decode_stream(s); return words(s.result.text)
def after_lead(x, sr):   # the model garbles the first sound of a take, so each starts with "..." and that blip is cut
    n = int(.01*sr); q = np.sqrt(np.convolve(x**2, np.ones(n)/n, 'same')) < .006; run = 0
    for i in range(min(len(x), int(1.1*sr))):
        run = run+1 if q[i] else 0
        if run > .09*sr:
            while i < len(x)-1 and q[i]: i += 1
            return x[max(0, i-int(.03*sr)):]
def take(t):
    best = None
    for n in range(8):
        c = so.GenerationConfig(); c.reference_audio = ref; c.reference_sample_rate = rsr; c.num_steps = 8; c.extra['seed'] = 100+n*7
        o = tts.generate('... '+t, c); sr = o.sample_rate; x = after_lead(np.array(o.samples, np.float32), sr)
        if x is None or len(x) < .35*sr: continue
        z = np.flatnonzero(np.abs(x) > .01); x = x[max(0, z[0]-int(.02*sr)):z[-1]+int(.12*sr)]; a, b = hear(x, sr), words(t); err = len(set(a) ^ set(b))+abs(len(a)-len(b))
        if best is None or err < best[0]: best = (err, x, sr, a)
        if err == 0: break
    return best
for l in S['lines']:
    if only and l['id'] not in only: continue
    parts = []
    for s in re.findall(r'[^.?]+[.?]', l['text']):
        err, x, sr, a = take(s.strip()); parts += [x, np.zeros(int(S['voice'].get('pause', .32)*sr), np.float32)]
        if err: print('  check by ear:', l['id'], '->', ' '.join(a))
    sf.write(out/f"{l['id']}.wav", np.concatenate(parts[:-1]), sr)
dur = {l['id']: round(sf.info(str(out/f"{l['id']}.wav")).duration, 2) for l in S['lines']}
(out/'durations.json').write_text(json.dumps(dur, indent=1))
for l in S['lines']: l['dur'] = dur[l['id']]
if voice == S['voice']['voice']: (here/'script.json').write_text(json.dumps(S, indent=2, ensure_ascii=False))
print(voice, round(sum(dur.values()), 1), 's of speech')
