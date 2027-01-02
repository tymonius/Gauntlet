"""The orchestra shared by the onboarding films: CC0 VSCO 2 Community Edition instruments, harmony and rhythm
helpers, synthesised card and token effects, and the final mix. A film's score.py imports everything and writes notes."""
import os
for k in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS"): os.environ.setdefault(k, "1")  # many short transforms: extra threads only slow them down
import sys, json, re, pathlib, functools, numpy as np, soundfile as sf
from scipy.signal import resample_poly, fftconvolve, butter, sosfilt, sosfiltfilt
V, VO, OUT = map(pathlib.Path, sys.argv[1:4]); OUT.mkdir(parents=True, exist_ok=True)
S = json.loads((pathlib.Path(sys.argv[0]).resolve().parent.parent/'script.json').read_text())  # the film whose score is running
SR = 48000; DUR = S['duration']; N = int(DUR*SR); BAR = 3.0; BEAT = .75
rng = np.random.default_rng(1776)
PC = {'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11}
def midi(n): m = re.match(r'([A-G][#b]?)(-?\d)', n); return PC[m[1]] + 12*(int(m[2])+1)

@functools.lru_cache(None)
def wav(p):
    a, sr = sf.read(p, always_2d=True); a = a.mean(1)
    if sr != SR: from math import gcd; g = gcd(sr, SR); a = resample_poly(a, SR//g, sr//g)
    i = np.flatnonzero(np.abs(a) > .012*np.abs(a).max()); return a[max(0, i[0]-120):].astype(np.float32)

def f0(a):
    x = a[int(.25*SR):int(.25*SR)+16384] if len(a) > SR*.7 else a[1200:1200+12000]; x = x - x.mean(); x = x*np.hanning(len(x))
    r = np.fft.irfft(np.abs(np.fft.rfft(x, 65536))**2)[:SR//28]; lo = SR//2400; r = r/r[0]; k = lo + np.argmax(r[lo:]); 
    c = [i for i in range(lo, len(r)-1) if r[i] > .88*r[k] and r[i] >= r[i-1] and r[i] >= r[i+1]]; return SR/(c[0] if c else k)

class Inst:
    """Nearest-sample pitched instrument. Octave numbering varies between folders, so it is calibrated by measured pitch."""
    def __init__(s, folder, soft=None, loud=None):
        fs = [p for p in sorted((V/folder).glob('*.wav')) if re.search(r'_([A-G]#?)(\d)', p.stem)]; tag = lambda p: re.search(r'_([A-G]#?)(\d)', p.stem)
        vs = sorted({re.search(r'_v(\d)', p.stem)[1] for p in fs if re.search(r'_v(\d)', p.stem)} or {'1'}); soft = soft or vs[0]; loud = loud or vs[-1]
        s.m = {0:{}, 1:{}}
        for p in fs:
            n = midi(''.join(tag(p).groups())); v = re.search(r'_v(\d)', p.stem)
            for L, w in ((0, soft), (1, loud)):
                if not v or v[1] == w: s.m[L].setdefault(n, []).append(p)
        for L in (0,1): s.m[L] = s.m[L] or s.m[1-L]
        d = [12*round((69+12*np.log2(f0(wav(q[0]))/440) - n)/12) for n, q in list(s.m[1].items())]; s.off = int(np.median(d)); print(f'{folder:38} layers {soft}/{loud}  {len(s.m[1])} zones, octave offset {s.off:+d}'); s.k = 0
    def __call__(s, n, dur, vel=.7, att=.02, rel=.25):
        n = midi(n) if isinstance(n, str) else n; L = int(vel > .55); z = min(s.m[L], key=lambda k: abs(k+s.off-n)); q = s.m[L][z]; s.k += 1
        a = wav(q[s.k % len(q)]); r = 2**((n-z-s.off)/12); need = int((dur+rel)*SR); i = np.arange(0, min(len(a)-1, need*r), r); y = np.interp(i, np.arange(len(a)), a)[:need]
        y = y/ (np.sqrt(np.mean(y[:SR]**2))+1e-6)*.1
        e = np.ones(len(y)); A = max(1, int(att*SR)); e[:A] = np.linspace(0, 1, A)[:len(e)]**.8; R = int(rel*SR); h = int(dur*SR)
        if len(e) > h: e[h:] *= np.linspace(1, 0, R)[:len(e)-h]**1.5
        else: t = min(len(e), R); e[-t:] *= np.linspace(1, 0, t)
        return y*e*vel

dry = np.zeros((2, N+SR*6), np.float32); wet = np.zeros_like(dry); fx = np.zeros_like(dry); fxw = np.zeros_like(dry)
def add(bus, y, t, g=1, pan=0, send=None, sg=.35):
    i = int(t*SR); 
    if i < 0: y = y[-i:]; i = 0
    y = y[:bus.shape[1]-i]; l, r = np.cos((pan+1)*np.pi/4), np.sin((pan+1)*np.pi/4)
    for b, k in ((bus, 1), (send, sg)):
        if b is not None: b[0, i:i+len(y)] += y*g*l*k*1.2; b[1, i:i+len(y)] += y*g*r*k*1.2
def mus(y, t, g=1, pan=0, sg=.45): add(dry, y, t, g, pan, wet, sg)

vln = Inst('Strings/Violin Section/susVib'); vla = Inst('Strings/Viola Section/susvib'); vlc = Inst('Strings/Cello Section/susvib'); cb = Inst('Strings/Solo Contrabass/SusVib')
vlnT = Inst('Strings/Violin Section/Trem'); vlcS = Inst('Strings/Cello Section/spic'); vlaS = Inst('Strings/Viola Section/spic'); vlnS = Inst('Strings/Violin Section/Spic')
hn = Inst('Brass/F Horn/sus', '1', '3'); tpt = Inst('Brass/Trumpet/sus'); tbn = Inst('Brass/Tenor Trombone/sus'); flt = Inst('Woodwinds/Flute/susvib') if (V/'Woodwinds/Flute/susvib').exists() else Inst('Woodwinds/Flute/susNV')
pz = Inst('Strings/Cello Section/pizzT'); harp = None
def perc(pat): 
    q = sorted((V/'Percussion').glob(pat)); k = [0]
    def f(vel=1, cut=None):
        a = wav(q[k[0] % len(q)]); k[0] += 1; a = a/np.abs(a).max()*vel
        if cut: n = int(cut*SR); a = a[:n]*np.linspace(1, 0, len(a[:n]))**1.5
        return a
    return f
BD = perc('BDrumNewhit_v7*'); BDs = perc('BDrumNewhit_v4*'); SN = perc('Snare2-HitSN_v7*'); SNs = perc('Snare2-HitSN_v3*'); TAP = perc('Snare2-taps_v3*'); ROLL = perc('Snare2-rollSN_v3*'); CYM = perc('susCymb1-cresc-Short*'); CYML = perc('susCymb1-cresc-Median*'); CR = perc('cymbal-crash1_mf*'); RUB = perc('bassdrum_rub2*'); TUM = perc('Tumba-HitN_v2*')
LOG = perc('LogDrumHi_MedM_v2*'); LOGL = perc('LogDrumLo_MedM_v2*'); CLV = perc('Claves1_Hit_v2*'); TRI = perc('Triangle6-HitFM_v1*')

# ---------- harmony ----------
CH = {'Dm':('D2','D3','A3','F4','A4','D5'),'Bb':('Bb1','D3','Bb3','F4','Bb4','D5'),'C':('C2','E3','C4','G4','C5','E5'),'A':('A1','E3','A3','C#4','A4','E5'),'F':('F2','F3','C4','A4','C5','F5'),'Gm':('G2','D3','Bb3','G4','Bb4','D5'),
      'D':('D2','D3','A3','F#4','A4','D5'),'G':('G2','D3','B3','G4','B4','D5'),'Bm':('B1','D3','B3','F#4','B4','D5'),'Am':('A1','E3','A3','C4','A4','E5'),'A7':('A1','G3','A3','C#4','E4','A4'),'Dsus':('D2','D3','A3','G4','A4','D5')}
def pad(ch, t, d, v=.5, g=1, hi=True, att=.35):
    b, c, a1, a2, v1, v2 = CH[ch]; r = .5
    mus(cb(b, d, v, att, r), t, .95*g, .25); mus(vlc(c, d, v, att, r), t, .7*g, .3); mus(vla(a1, d, v, att, r), t, .55*g, .1); mus(vla(a2, d, v, att, r), t, .42*g, 0)
    if hi: mus(vln(v1, d, v, att, r), t, .42*g, -.3); mus(vln(v2, d, v, att, r), t, .36*g, -.4)
def ost(ch, t, bars, v=.5, g=1, step=BEAT/2):
    b, c, a1, a2, *_ = CH[ch]; pat = [c, a1, a1, c, a2, a1, c, a1]
    for i in range(int(round(bars*BAR/step))):
        acc = 1.25 if i % 4 == 0 else .8; mus(vlcS(midi(pat[i % 8])-12*(i % 8 in (0, 3)), .22, min(1, v*acc), .002, .12), t+i*step+rng.normal(0, .004), .62*g*acc, .25, .3)
        if v > .6: mus(vlaS(pat[(i+2) % 8], .2, min(1, v*acc), .002, .12), t+i*step+rng.normal(0, .004), .34*g*acc, 0, .3)
def march(t, bars, v=.5, g=1):   # field-drum cadence, one bar = 4 beats
    pat = [(0,1),(1,.45),(1.5,.4),(1.75,.5),(2,.85),(2.5,.38),(2.75,.45),(3,.6),(3.25,.38),(3.5,.5),(3.75,.55)]
    for b in range(int(np.ceil(bars))):
        for p, a in pat:
            if b+p/4 >= bars-.001: continue
            mus((SN if a*v > .5 else SNs)(a*v, .5), t+b*BAR+p*BEAT+rng.normal(0, .005), .34*g, -.12, .35)
        mus(BDs(v, 1.4), t+b*BAR, .55*g, .05, .4); 
        if b+.5 < bars: mus(BDs(v*.7, 1.2), t+b*BAR+2*BEAT, .42*g, .05, .4)
def mel(I, notes, t, v=.7, g=1, pan=0, att=.04, tr=0):
    for n, d in notes:
        if n: mus(I(midi(n)+tr, d*BEAT*.97, v, att, .22), t, g, pan, .5)
        t += d*BEAT
def hit(t, v=1, cr=True):
    mus(BD(v, 3), t, .95, 0, .5); mus(tbn('D2', .9, v*.9, .01, .6), t, .5, .35); 
    if cr: mus(CR(v*.8, 3.2), t, .22, .2, .4)
def riser(t, g=.3, long=False):
    a = (CYML if long else CYM)(1); k = np.argmax(np.convolve(np.abs(a), np.ones(4800)/4800, 'same')); a = a[:k+int(.3*SR)]; a[-int(.3*SR):] *= np.linspace(1, 0, int(.3*SR)); mus(a, t-k/SR, g, -.2, .3)

# ---------- sound effects ----------
bp = lambda a, lo, hi, o=2: sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), a)
def noise(d): return rng.normal(0, 1, int(d*SR))
def slide(d=.4, g=.05): a = bp(noise(d), 1400, 6500); e = np.sin(np.linspace(0, np.pi, len(a)))**1.4; return a*e*g*(1+.4*bp(noise(d), 20, 60)/.05*.05)
def flick(g=.3): n = int(.09*SR); t = np.arange(n)/SR; a = bp(noise(.09), 900, 7000)*np.exp(-t*75)*g*.5; b = np.sin(2*np.pi*190*t*np.exp(-t*6))*np.exp(-t*60)*g*.55; return a+b
def turn(g=.2): a = bp(noise(.34), 700, 4200); x = np.linspace(0, 1, len(a)); return a*(np.exp(-((x-.35)/.16)**2)+.5*np.exp(-((x-.8)/.1)**2))*g*.22
def whoosh(d=.7, g=.12, lo=180, hi=1500): a = bp(noise(d), lo, hi); x = np.linspace(0, 1, len(a)); return a*np.sin(np.pi*x**1.6)**2*g*.5
def clack(g=.5):
    a = LOG(1, .22); i = np.arange(0, len(a)-1, .72); a = np.interp(i, np.arange(len(a)), a); f = flick(g*.8); y = a*g*.5; y[:len(f)] += f; return y
def dice(v=.3): a = CLV(1, .07); r = rng.uniform(.5, .74); i = np.arange(0, len(a)-1, r); return np.interp(i, np.arange(len(a)), a)*v
def F(y, t, g=1, pan=0, sg=.22): add(fx, y, t, g, pan, fxw, sg)
# ---------- room, ducking, mix ----------
def ir(rt, pre, seed, lo=180, hi=6200):
    r = np.random.default_rng(seed); n = int(rt*1.25*SR); t = np.arange(n)/SR; o = []
    for c in range(2): a = r.normal(0, 1, n)*10**(-3*t/rt)*(1-np.exp(-t*90)); a = bp(a, lo, hi, 1); o.append(np.r_[np.zeros(int(pre*SR)), a/np.sqrt((a**2).sum())])
    return o
def rev(b, rt, pre, seed): h = ir(rt, pre, seed); return np.stack([fftconvolve(b[c], h[c])[:b.shape[1]] for c in range(2)])
def finish(level=1):  # level: music gain for the film
    global music, sfx, vo
    music = dry + rev(wet, 2.3, .028, 1)*1.5; sfx = fx + rev(fxw, .9, .012, 2)*1.3
    vo = np.zeros(N+SR*6, np.float32)
    for l in S['lines']:
        a, sr = sf.read(VO/f"{l['id']}.wav"); a = resample_poly(a, SR//1000, sr//1000) if sr != SR else a; i = int(l['at']*SR); vo[i:i+len(a)] += a
    vo = sosfiltfilt(butter(2, 75, 'high', fs=SR, output='sos'), vo); vo = vo + .22*sosfilt(butter(1, [90, 220], 'band', fs=SR, output='sos'), vo) + .16*sosfilt(butter(1, 4200, 'high', fs=SR, output='sos'), vo)
    w = int(.01*SR); env = np.sqrt(np.convolve(vo**2, np.ones(w)/w, 'same')+1e-9); ref = np.percentile(env[env > .02], 80); gain = np.minimum(2.2, (np.maximum(env, 1e-3)/ref)**-.38); gain = np.where(env < .006, 1, gain); gain = np.convolve(gain, np.ones(w*3)/(w*3), 'same'); vo = vo*gain; vo *= .125/np.sqrt(np.mean(vo[env > .02]**2))
    room = rev(np.stack([vo, vo]).astype(np.float32), .7, .015, 3)*.085
    act = (env > .012).astype(float); a = np.maximum.accumulate; k = int(.35*SR); act = np.convolve(np.r_[act[int(.12*SR):], np.zeros(int(.12*SR))], np.ones(k)/k, 'same'); act = np.clip(act*2.2, 0, 1); act = np.convolve(act, np.hanning(int(.3*SR))/np.hanning(int(.3*SR)).sum(), 'same')
    music *= level*.55/np.percentile(np.abs(music), 99.7); sfx = np.tanh(sfx*.85/np.abs(sfx).max())*.5  # soft limit so light card sounds sit nearer the token impacts
    duck = 10**(-8.5*act/20); mid = np.stack([sosfilt(butter(1, [500, 3500], 'band', fs=SR, output='sos'), m) for m in music])
    # lines that land on the score's loudest moments carry an extra dip ("dip": dB in script.json)
    for l in S['lines']:
        if 'dip' in l:
            t = np.arange(music.shape[1])/SR; e = np.clip((t-l['at']+.35)/.3, 0, 1)*np.clip((l['at']+l['dur']+.35-t)/.5, 0, 1); duck = duck*10**(-l['dip']*e/20)
    M = (music - .35*act*mid)*duck; X = sfx*10**(-3*act/20)
    mix = (M + X + vo + room)[:, :N]; f = np.ones(N); e = int(1.1*SR); f[-e:] = np.linspace(1, 0, e)**1.3; mix *= f
    mix = np.tanh(mix*1.05)/1.05
    for n, b in (('mix', mix), ('stem-music', M[:, :N]*f), ('stem-effects', X[:, :N]*f), ('stem-narration', (vo+room)[:, :N])): sf.write(OUT/f'{n}.wav', b.T, SR, subtype='PCM_24')
    r = lambda b: 20*np.log10(np.sqrt(np.mean(b**2))+1e-9); m = act[:N] > .9
    print('narration over music during speech: %.1f dB' % (r((vo[:N])[m]) - r(M[:, :N][:, m])), '| music rms alone %.1f' % r(M[:, :N][:, act[:N] < .05]), '| peak', np.abs(mix).max())
