"""Cut one continuous narration take into lines, and lay them on the timeline.

script.json holds the lines in order. Lines with a `gap` (seconds of silence before them) are placed
one after another; lines without one keep their `at`, so the take must fit the existing picture. The cut
points are the silences in the take; each line is then transcribed offline and compared with
the script, so a wrong cut or a misread word stops the build. Shots are timed from these
lines, so a new take re-times the whole film.

usage: cut_read.py TAKE.wav TTS_DIR OUT_DIR [FILM_DIR]   (FILM_DIR: ../intro for the introduction)
"""
import sys, json, re, pathlib, numpy as np, soundfile as sf
from scipy.signal import resample_poly
take, tts, out = map(pathlib.Path, sys.argv[1:4]); out.mkdir(parents=True, exist_ok=True)
P = (pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else pathlib.Path(__file__).parents[1])/'script.json'; S = json.loads(P.read_text()); L = S['lines']
x, sr = sf.read(take, dtype='float32'); x = x if x.ndim == 1 else x.mean(1)
n = int(.02*sr); quiet = np.sqrt(np.convolve(x**2, np.ones(n)/n, 'same')) < .006
d = np.flatnonzero(np.diff(np.r_[0, quiet.astype(int), 0]))
gaps = [((a+b)//2, b-a) for a, b in zip(d[::2], d[1::2]) if b-a > .14*sr and a > .3*sr and b < len(x)-.1*sr]
from check_buzz import events
buzz = events(x, sr, th=5)[0]  # bursts of a fixed tone in the recording itself
import sherpa_onnx as so
w = str(tts/'sherpa-onnx-whisper-base.en/base.en-')
asr = so.OfflineRecognizer.from_whisper(encoder=w+'encoder.int8.onnx', decoder=w+'decoder.int8.onnx', tokens=w+'tokens.txt', num_threads=4)
def hear(y):
    s = asr.create_stream(); s.accept_waveform(16000, np.r_[np.zeros(3000), resample_poly(y, 16000//100, sr//100), np.zeros(6000)].astype(np.float32)); asr.decode_stream(s); return s.result.text.strip()
NUM = {'5': 'five', '6': 'six', '3': 'three', '2': 'two', 'rights': 'rites', 'right': 'rite'}
words = lambda t: [NUM.get(q, q) for q in re.sub(r"[^a-z0-9 ]", '', t.lower().replace('-', ' ')).split()]
# expected position of each line end from its share of the characters, then the best nearby silence by transcription
cuts = [0]; total = sum(len(l['text']) for l in L); bad = []
for i, l in enumerate(L):
    a = cuts[-1]; left = sum(len(q['text']) for q in L[i:]); guess = a + (len(x)-a)*len(l['text'])/left
    cand = [len(x)] if i == len(L)-1 else sorted((g for g in gaps if a+.5*sr < g[0] and abs(g[0]-guess) < 3.2*sr), key=lambda g: abs(g[0]-guess)/sr - 1.2*g[1]/sr)[:6]
    for c in cand:
        c = c if isinstance(c, int) else c[0]; h = hear(x[a:c])
        if words(h) == words(l['text']): cuts.append(c); break
    else:
        bad.append((l['id'], h)); cuts.append(cand[0] if isinstance(cand[0], int) else cand[0][0])
t = 0
for l, a, b in zip(L, cuts, cuts[1:]):
    y = x[a:b]; z = np.flatnonzero(np.abs(y) > .008); y = y[max(0, z[0]-int(.04*sr)):z[-1]+int(.12*sr)].copy()
    f = int(.015*sr); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    y = resample_poly(y, 48000//300, sr//300) if sr != 48000 else y
    sf.write(out/f"{l['id']}.wav", y, 48000); l['dur'] = round(len(y)/48000, 2); l['at'] = round(t+l['gap'], 2) if 'gap' in l else l['at']; room = l['at']-t; t = l['at']+l['dur']
    print(f"{l['id']:6} {l['at']:7.2f} {l['dur']:5.2f}  after {room:5.2f} s{'  TOO CLOSE' if t and room < .3 else ''}  {l['text'][:60]}")
S['duration'] = round(np.ceil((t+S['tail'])*24)/24, 4) if 'tail' in S else S['duration']; P.write_text(json.dumps(S, indent=2, ensure_ascii=False)+'\n')
print('duration', S['duration']);
T = {l['id']: l['text'] for l in L}  # a doubtful cut can still read correctly once trimmed, so judge the finished line
bad = [(i, h) for i, _ in bad for h in [hear(resample_poly(sf.read(out/f'{i}.wav')[0], 147, 160) if sr == 44100 else sf.read(out/f'{i}.wav')[0])] if words(h) != words(T[i])]
if buzz: print('BUZZ in the take at', [e[:2] for e in buzz], '- record those lines again')
if bad: print('CHECK', bad)
if bad or buzz: sys.exit(1)
