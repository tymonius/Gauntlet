"""Original score, sound effects and final mix for the Gauntlet introduction.
Composition is written below as note data; instruments are the public-domain (CC0)
VSCO 2 Community Edition samples. Effects are synthesised here or built from the same
CC0 percussion. usage: score.py <vsco_dir> <vo_dir> <out_dir>"""
import sys, json, re, pathlib, functools, numpy as np, soundfile as sf
from scipy.signal import resample_poly, fftconvolve, butter, sosfilt, sosfiltfilt
V, VO, OUT = map(pathlib.Path, sys.argv[1:4]); OUT.mkdir(parents=True, exist_ok=True)
S = json.loads((pathlib.Path(__file__).resolve().parent.parent/'script.json').read_text())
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

# ---------- score (bar k begins at 3k seconds) ----------
# cold open: drone, distant drum
mus(cb('D2', 9, .45, 1.6, .6), 0, .9, .2); mus(cb('A1', 8.6, .4, 2.4, .6), .4, .5, .3); mus(vlnT('D5', 4.6, .35, 1.8, .6), 1.2, .22, -.4); mus(vlnT('F5', 3.9, .4, 1.2, .3), 5.2, .24, -.4); mus(vlnT('A4', 3.9, .4, 1.2, .3), 5.2, .26, -.2)
for t, v in ((2.25,.5),(3.0,.35),(5.25,.6),(6.0,.4),(7.5,.6),(8.25,.75),(8.625,.6)): mus(BDs(v, 1.6), t, .55, 0, .6)
mel(hn, [('D3',2),('A3',2.6)], 5.25, .5, .55, -.3, .12); riser(9.0, .34, True)
# title: theme
THEME = [('D4',1.5),('A4',1.5),('G4',.5),('F4',.5),('E4',1.5),('F4',.5),('D4',2)]
THEME2 = [('F4',1.5),('C5',1.5),('Bb4',.5),('A4',.5),('G4',1),('E4',1),('A4',2.4)]
hit(9.0); pad('Dm', 9, 3, .8, 1.0, att=.05); pad('Bb', 12, 1.5, .7, .9, att=.1); pad('C', 13.5, 1.5, .7, .9, att=.1); pad('A', 15, 1.6, .6, .8, att=.1)
mel(hn, THEME, 9.0, .85, .95, -.3); mel(tbn, [('D3',3),('D3',1),('Bb2',2),('C3',2),('A2',2.2)], 9, .6, .45, .35); march(9.0, 2.5, .6, .9)
# factions: marching ostinato, a new colour for each pair
mus(ROLL(.5, 1.3), 15.9, .12, -.1)
ost('Dm', 16.5, 1, .42); ost('Dm', 19.5, 1, .5); ost('Gm', 22.5, 1, .52); ost('A', 25.5, 1, .56); march(16.5, 4, .34, .7)
pad('Dm', 19.5, 3, .35, .55, False); pad('Gm', 22.5, 3, .38, .6, False); pad('A', 25.5, 2.9, .4, .6, False)
mel(hn, [('D4',1),('F4',.5),('A4',1.5)], 19.5, .5, .42, -.3); mel(flt, [('G5',1),('Bb5',.5),('D6',1.5)], 22.5, .5, .34, .3); mel(vln, [('C#5',1),('E5',.5),('G5',1.6)], 25.5, .5, .5, -.3, .08)
riser(28.5, .2); hit(28.5, .6, False); ost('Bb', 28.5, .5, .66); ost('C', 30, .5, .66); ost('Dm', 31.5, .75, .6); march(28.5, 1.75, .5, .85); pad('Bb', 28.5, 1.5, .6, .8); pad('C', 30, 1.5, .6, .8); pad('Dm', 31.5, 2.2, .55, .75)
mel(hn, [('F4',1),('Bb4',1),('G4',1),('C5',1),('A4',2.6)], 28.5, .65, .6, -.3)
# the battlefield: the line is laid, then revealed
for i, t in enumerate(np.arange(34.5, 40.4, BEAT)): mus(pz(['D2','A2','F2','A2','Bb1','F2','C2','G2'][i % 8], .6, .55, .002, .3), t, .6, .3, .4)
pad('Dm', 34.5, 3, .32, .5, False, .8); pad('Bb', 37.5, 1.5, .4, .55, False); pad('C', 39, 1.55, .5, .65, True, .5); march(37.5, 1, .26, .6); mus(ROLL(.7, 1.5), 39.5, .2, -.1); riser(40.95, .34)
hit(40.95, .95); pad('Dm', 40.95, 2.2, .7, .9, True, .04); mel(hn, [('D4',.75),('A4',2.2)], 40.95, .8, .8, -.3)
# where you stand / who controls what
mus(cb('D2', 4.2, .4, .5, .8), 43.3, .8, .2); pad('Dm', 43.5, 3, .32, .5, True, .9); pad('Bb', 46.5, 3, .34, .55, True, .7); pad('F', 49.5, 1.5, .4, .65, True, .5); pad('C', 51, 1.5, .4, .62, True, .5); pad('Dm', 52.5, 1.9, .36, .5, True, .5)
mel(flt, [('A5',1.5),('D5',.5),('F5',2)], 43.5, .45, .3, .25); mel(flt, [('D5',1.5),('F5',.5),('Bb5',2),('A5',2),('G5',2)], 46.5, .45, .3, .25)
# your hand: warmer, in F
for b, (ch, t, d) in enumerate((('F',54,3),('C',57,3),('Dm',60,2.25),('Bb',62.25,3),('C',65.25,3))):
    pad(ch, t, d, .34, .5, b > 0, .6); c = [CH[ch][i] for i in (1,2,3,4)]; [mus(pz(c[i % 4], .5, .5, .002, .3), t+i*BEAT/2, .42, .3-.1*(i % 4), .45) for i in range(int(d/(BEAT/2)))]
mel(vln, [('C5',1.5),('F5',.5),('A5',2)], 54, .4, .4, -.3, .1); mel(hn, [('G3',1),('C4',1),('E4',2)], 57, .5, .5, -.3, .08); mel(hn, [('A3',.5),('D4',.5),('F4',2)], 60, .55, .52, -.3, .08); mel(hn, [('Bb3',1),('D4',1),('F4',2)], 62.25, .6, .58, -.3, .08); mel(vln, [('G5',1.5),('E5',.5),('C5',2)], 65.25, .45, .42, -.3, .1)
# the approach: drums close in
for i, t in enumerate(np.arange(68.25, 71.9, BEAT/2)): k = i/10; mus(TUM(.5+.5*k, .6), t, .32+.2*k, .2*(-1)**i, .35); mus(vlcS('D2', .2, min(1, .5+.5*k), .002, .1), t, .6+.3*k, .25, .3)
march(69, 1, .5, .9); mus(ROLL(.9, 1.2), 70.85, .28, -.1); mus(vlnT('D5', 3.4, .5, 2.2, .1), 68.5, .34, -.4); mus(vlnT('Eb5', 1.5, .6, 1, .1), 70.4, .32, -.3); riser(71.95, .4, True)
hit(71.95, 1.0); mus(tbn('D2', 1.0, 1, .01, .8), 71.95, .6, .3); mus(hn('D3', 1.0, 1, .01, .8), 71.95, .5, -.3); mus(hn('Eb3', .9, .9, .01, .8), 71.95, .34, -.3)
# battle: breath held
mus(cb('D2', 3.3, .6, .2, .3), 73.0, .9, .2); mus(vlnT('A5', 3.2, .5, .6, .2), 73.1, .26, -.4); mus(vlnT('Eb5', 1.9, .5, .5, .1), 74.4, .24, -.3)
for t, v in ((73.35,.8),(73.65,.8),(74.25,.5),(75.0,.6),(75.375,.5),(75.75,.7),(76.0,.6),(76.25,.8)): mus(BDs(v, 1), t, .5, 0, .5)
# victory, and time passing
pad('Gm', 76.5, 1.5, .55, .8, True, .15); pad('Dm', 78, 1.9, .6, .85, True, .1); hit(78.44, .5, False); mel(hn, [('G4',1),('D4',1),('F4',1),('A4',1.6)], 76.5, .7, .75, -.3)
pad('Bb', 80.0, 1.5, .4, .6, True, .5); pad('C', 81.5, 1.5, .48, .7, True, .4); pad('A7', 83.0, .62, .6, .8, True, .2); mel(flt, [('D5',1),('F5',1),('G5',1),('E5',1)], 80.0, .5, .34, .25); riser(83.62, .32); mus(ROLL(.7, .9), 82.8, .2, -.1)
# it turns to face you: D major
hit(83.62, .75); pad('D', 83.62, 1.4, .7, .9, True, .04); mel(hn, [('D4',.5),('A4',1.3)], 83.62, .8, .8, -.3)
ost('D', 85.0, .5, .75, 1.05); ost('G', 86.5, .5, .78, 1.05); ost('Bm', 88.0, .5, .8, 1.05); ost('A', 89.5, .18, .85, 1.05); march(85.0, 1.52, .7, 1.05)
pad('D', 85, 1.5, .65, .8, True, .08); pad('G', 86.5, 1.5, .7, .85, True, .08); pad('Bm', 88, 1.5, .75, .85, True, .08)
mel(hn, [('D4',1),('F#4',1),('G4',1),('B4',1),('D5',1),('C#5',1)], 85, .8, .8, -.3); mel(tpt, [(None,2),('D5',1),('B4',1),('F#5',1),('E5',1)], 85, .55, .3, .2)
for t in (85.57, 87.77): mus(BD(.8, 2), t, .6, 0, .5)
riser(89.55, .36); hit(89.55, 1.0)
MAJ = [('D5',1.5),('A4',.5),('B4',1),('G4',1),('A4',1.5),('F#4',.5),('D4',1.4)]
pad('D', 89.55, 1.5, .85, 1, True, .04); pad('G', 91.05, 1.5, .8, .9, True, .1); pad('A', 92.55, 1.1, .7, .85, True, .1); pad('D', 93.67, 1.5, .6, .8, True, .15)
mel(hn, MAJ, 89.55, .85, .8, -.3); mel(tpt, MAJ, 89.55, .55, .26, .2); march(89.55, 1.4, .55, .85)
# take your seat
mus(cb('D2', 3.4, .35, .8, .8), 95.2, .7, .2); pad('Dsus', 95.4, 1.9, .3, .42, True, .8); pad('D', 97.2, 1.5, .3, .42, True, .6); mel(flt, [('A5',1.5),('G5',.5),('F#5',2)], 95.5, .42, .26, .25)
riser(98.7, .16); mus(BD(.55, 3), 98.7, .6, 0, .6); pad('D', 98.7, 1.9, .55, .8, True, .08); mel(hn, [('D4',.5),('A4',2.2)], 98.7, .65, .65, -.3, .06)

# ---------- sound effects, timed to the picture ----------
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
F(whoosh(1.0, .2), 8.35)
for i, t in enumerate((19.62, 20.72, 22.6, 23.82, 25.55, 26.7)): F(turn(.55), t, 1, -.3+.6*(i % 2)); F(flick(.5), t+.47, 1, -.3+.6*(i % 2))
for i in range(6): F(slide(.5, .10), 29.15+i*.13, 1, -.6+.24*i); F(flick(.3), 29.72+i*.13, 1, -.6+.24*i)
F(whoosh(1.5, .10), 28.2)
for n in range(3):
    for s, p in ((0, .2), (.12, -.1)): t = 35.35+n*.42+s; F(slide(.6, .16), t, 1, p); F(flick(.45), t+.58, 1, p)
F(slide(1.25, .16), 38.8); F(flick(.7), 40.0); F(turn(1.0), 40.55); F(flick(1.0), 41.12); F(flick(.9), 41.15, 1, -.3)
F(clack(.95), 43.93, 1, 0, .35); F(clack(.25), 44.13); F(clack(.55), 44.58, 1, .2, .5); F(clack(.15), 44.78, 1, .2, .5)
F(whoosh(1.8, .12), 50.95)
for i in range(3): F(slide(.35, .10), 54.15+i*.13, 1, -.2+.2*i); F(slide(.4, .12), [57.0, 59.45, 62.35][i]-.1, 1, -.2+.2*i); F(flick(.2), [57.0, 59.45, 62.35][i]+.35)
F(slide(.5, .14), 67.85)
for t, p in ((69.37,-.5),(70.07,.5),(70.77,-.3),(71.4,.3)): F(clack(.8), t, 1, p, .3)
F(clack(1.3), 71.95, 1.1, 0, .5); F(clack(.9), 72.02, 1, .15, .5)
for t, p in ((73.35,-.2),(73.65,.2)): F(slide(.3, .14), t-.28, 1, p); F(flick(1.1), t, 1, p, .35)
F(turn(.6), 74.02, 1, -.2); F(turn(.6), 74.12, 1, .2); F(flick(.5), 74.44, 1, -.2); F(flick(.5), 74.54, 1, .2)
for t0, p in ((74.55,.25),(74.7,-.1)):
    for k, v in ((.0,.25),(.49,.9),(.55,.35),(.82,.6),(.87,.25),(1.02,.42),(1.08,.22),(1.13,.15)): F(dice(v*.6), t0+k+rng.normal(0,.008), 1, p, .25)
F(clack(.7), 78.44, 1, .2); F(slide(.4, .05), 79.0); F(turn(.5), 82.62); F(slide(.9, .14), 82.68); F(flick(.8), 83.58); F(clack(.9), 83.62, 1, 0, .35)
for t, p, v in ((85.57,0,.9),(85.72,.2,.6),(87.17,0,.8),(87.77,0,.9),(87.93,.2,.6),(89.55,0,1)): F(clack(v), t, 1, p, .35)
for t in (86.47, 88.77): F(turn(.5), t); F(slide(.7, .12), t); F(flick(.7), t+.72)
for i in range(3): F(slide(.5, .11), 95.75+i*.24, 1, -.25+.25*i); F(flick(.35), 96.3+i*.24, 1, -.25+.25*i)

# ---------- room, ducking, mix ----------
def ir(rt, pre, seed, lo=180, hi=6200):
    r = np.random.default_rng(seed); n = int(rt*1.25*SR); t = np.arange(n)/SR; o = []
    for c in range(2): a = r.normal(0, 1, n)*10**(-3*t/rt)*(1-np.exp(-t*90)); a = bp(a, lo, hi, 1); o.append(np.r_[np.zeros(int(pre*SR)), a/np.sqrt((a**2).sum())])
    return o
def rev(b, rt, pre, seed): h = ir(rt, pre, seed); return np.stack([fftconvolve(b[c], h[c])[:b.shape[1]] for c in range(2)])
music = dry + rev(wet, 2.3, .028, 1)*1.5; sfx = fx + rev(fxw, .9, .012, 2)*1.3
vo = np.zeros(N+SR*6, np.float32)
for l in S['lines']:
    a, sr = sf.read(VO/f"{l['id']}.wav"); a = resample_poly(a, SR//1000, sr//1000) if sr != SR else a; i = int(l['at']*SR); vo[i:i+len(a)] += a
vo = sosfiltfilt(butter(2, 75, 'high', fs=SR, output='sos'), vo); vo = vo + .22*sosfilt(butter(1, [90, 220], 'band', fs=SR, output='sos'), vo) + .16*sosfilt(butter(1, 4200, 'high', fs=SR, output='sos'), vo)
w = int(.01*SR); env = np.sqrt(np.convolve(vo**2, np.ones(w)/w, 'same')+1e-9); ref = np.percentile(env[env > .02], 80); gain = np.minimum(2.2, (np.maximum(env, 1e-3)/ref)**-.38); gain = np.where(env < .006, 1, gain); gain = np.convolve(gain, np.ones(w*3)/(w*3), 'same'); vo = vo*gain; vo *= .125/np.sqrt(np.mean(vo[env > .02]**2))
room = rev(np.stack([vo, vo]).astype(np.float32), .7, .015, 3)*.085
act = (env > .012).astype(float); a = np.maximum.accumulate; k = int(.35*SR); act = np.convolve(np.r_[act[int(.12*SR):], np.zeros(int(.12*SR))], np.ones(k)/k, 'same'); act = np.clip(act*2.2, 0, 1); act = np.convolve(act, np.hanning(int(.3*SR))/np.hanning(int(.3*SR)).sum(), 'same')
music *= .55/np.percentile(np.abs(music), 99.7); sfx = np.tanh(sfx*.85/np.abs(sfx).max())*.5  # soft limit so light card sounds sit nearer the token impacts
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
