"""Original score, sound effects and final mix for "The Six Factions".
Every section starts on a picture cut and every effect on a narration cue, so a new recording
re-times the music too. Each faction has its own colour: field drums and horns for the Military,
warm strings and flute for the Diplomats, a counting pizzicato for the Financiers, low strings and
claves for Intelligence, flute over a drone for the Mystics, and low brass for the Inquisition.
usage: score.py <vsco_dir> <vo_dir> <out_dir> <cuts.txt>   (cuts.txt: render.mjs --film=factions --cuts)"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]/'intro'/'src'))
from orchestra import *  # first: it also sets the numerical library's thread count

CUT = {k: (float(a), float(b)) for k, a, b in (l.split() for l in open(sys.argv[4]))}
LN = {l['id']: l for l in S['lines']}; A = lambda i: LN[i]['at']; E = lambda i: LN[i]['at']+LN[i]['dur']
def W(i, p): l = LN[i]; return l['at']+l['dur']*l['text'].index(p)/len(l['text'])
a = lambda k: CUT[k][0]; z = lambda k: CUT[k][1]
CH.update({'Ab':('Ab1','C3','Ab3','Eb4','Ab4','C5'),'Eb':('Eb2','Eb3','Bb3','G4','Bb4','Eb5'),'Em':('E2','E3','B3','G4','B4','E5'),'Dm9':('D2','A2','F3','E4','A4','D5')})
def seq(t, end, chords, v=.38, g=.55, hi=True, att=.5):
    """chords as (name, bars); the last one is stretched or cut to finish with the section"""
    for i, (c, b) in enumerate(chords):
        if t >= end-.3: break
        d = min(b*BAR, end-t) if i < len(chords)-1 else end-t; pad(c, t, d+.1, v, g, hi, att); t += b*BAR
def plucks(t, end, ch, v=.5, g=.5, step=BEAT, pat=(0,2,1,3)):
    i = 0
    while t+i*step < end-.2: c = CH[ch(t+i*step) if callable(ch) else ch]; mus(pz(c[1+pat[i % len(pat)] % 4], .5, v, .002, .3), t+i*step, g, .3-.12*(i % 4), .45); i += 1
def at(t, table):  # chord in force at time t, table = [(start, chord)...]
    return [c for s, c in table if t >= s-1e-3][-1]

# ---------- opening ----------
mus(cb('D2', 8.6, .45, 1.6, .6), 0, .85, .2); mus(vlnT('A4', 5, .35, 2, .6), 1.0, .22, -.3); mus(vlnT('D5', 4, .38, 1.5, .5), 4.6, .24, -.4)
for t, v in ((1.5,.4),(2.25,.5),(4.5,.5),(6.0,.45),(7.5,.6),(8.1,.5)): mus(BDs(v, 1.6), t, .5, 0, .6)
mel(hn, [('D4',1.5),('A4',1.5),('G4',2)], 3.2, .5, .42, -.3, .12)
t = a('same-ground'); riser(t, .26, True); hit(t, .55, False); seq(t, z('same-ground'), [('Dm',1),('Bb',1)], .45, .7); ost('Dm', t, 1, .45, .8); ost('Bb', t+3, (z('same-ground')-t-3)/BAR, .48, .8); mel(hn, [('D4',1.5),('A4',1.5),('G4',.5),('F4',.5),('E4',2)], t, .6, .55, -.3)
t = a('five-rise'); f5 = W('open3', 'five of them'); seq(t, z('five-rise'), [('Gm',1),('C',1)], .42, .62); mel(flt, [('G5',1.5),('Bb5',.5),('A5',2),('G5',1),('E5',2)], t+.2, .45, .3, .25)
for i in range(6): mus(pz(['D3','F3','A3','Bb3','D4','F4'][i], .6, .6, .002, .4), t+.25+i*.24+.5, .6, -.4+.16*i, .5)
mus(ROLL(.5, 1.3), z('five-rise')-1.0, .14, -.1)

# ---------- Military ----------
t, e = a('hero-military'), z('mil-march'); riser(t, .3); hit(t, .85); march(t, (e-t-.5)/BAR, .55, .95)
mc = [(t,'Dm'),(t+3,'Bb'),(a('mil-command'),'Gm'),(a('mil-march'),'Dm'),(a('mil-march')+3,'A')]
for (s, c), nx in zip(mc, [s for s, _ in mc[1:]]+[e]): pad(c, s, nx-s+.05, .5, .68, True, .1); ost(c, s, (nx-s)/BAR, .56, .9)
mel(hn, [('D4',1.5),('A4',1.5),('G4',.5),('F4',.5),('E4',1)], t, .8, .8, -.3); mel(tbn, [('G3',1),('Bb3',1),('D4',2)], a('mil-command')+.75, .55, .36, .3); mel(hn, [('D4',1),('F4',1),('A4',1.5),('C#5',1),('A4',1.6)], a('mil-march')+.75, .75, .7, -.3)
h1 = a('mil-win')+.5; h2 = a('mil-march')+1.77
for h in (h1, h2): mus(BD(.9, 2.5), h, .8, 0, .5); mus(CR(.5, 2.4), h, .14, .2, .4)

# ---------- Diplomats ----------
t, e = a('hero-diplomats'), z('dip-treaty'); dc = [(t,'F'),(t+3,'C'),(a('dip-terms'),'Dm'),(a('dip-accept'),'Bb'),(a('dip-refuse'),'A'),(a('dip-treaty'),'Bb'),(a('dip-treaty')+2.2,'C'),(W('dip4','and you win')-.1,'F')]
for (s, c), nx in zip(dc, [s for s, _ in dc[1:]]+[e]): pad(c, s, nx-s+.1, .36, .58, True, .45)
plucks(t+.05, a('dip-refuse'), lambda x: at(x, dc), .5, .42, BEAT, (0,2,3,2)); mel(flt, [('A5',1.5),('C6',.5),('G5',2),('E5',1),('F5',1),('G5',1.5)], t+.2, .45, .32, .25); mel(vln, [('D5',1.5),('F5',.5),('E5',1),('D5',2)], a('dip-terms')+.3, .45, .4, -.3, .1); mel(hn, [('D4',1),('F4',1.5)], a('dip-accept')+.2, .5, .45, -.3, .08)
r0 = a('dip-refuse'); mus(BD(.7, 2), r0+.25, .75, 0, .5); mus(vlnT('E5', 1.6, .55, .3, .2), r0, .3, -.4); mus(tbn('A2', 1.3, .7, .02, .4), r0+.25, .4, .3)
plucks(a('dip-treaty'), e-.6, lambda x: at(x, dc), .55, .45, BEAT/2, (0,1,2,3,2,1)); mel(hn, [('F4',1),('Bb4',1),('G4',1),('C5',1),('A4',2.4)], a('dip-treaty')+.4, .65, .6, -.3); riser(W('dip4','and you win')+.15, .2)

# ---------- Financiers ----------
t, e = a('hero-financiers'), z('fin-own'); w = W('fin3','and you win')+.2; fc = [(t,'Gm'),(t+3,'Eb'),(a('fin-treasury'),'Bb'),(a('fin-deeds'),'Gm'),(a('fin-own'),'Eb'),(a('fin-own')+1.5,'F'),(w,'Bb')]
for (s, c), nx in zip(fc, [s for s, _ in fc[1:]]+[e]): pad(c, s, nx-s+.1, .36 if s < w else .6, .5 if s < w else .8, s >= t+3, .35)
plucks(t+.05, e-.8, lambda x: at(x, fc), .6, .6, BEAT/2, (0,3,1,2,0,2,3,1))
i = 0
while t+.75+i*1.5 < e-1: mus(TRI(.35, .9), t+.75+i*1.5, .10, .35, .4); i += 1
mel(vlc, [('G3',1.5),('D4',.5),('C4',1),('Bb3',1),('G3',2)], t+.2, .55, .6, .2, .08); mel(hn, [('D4',1),('F4',1),('Bb4',2)], a('fin-treasury')+.1, .55, .48, -.3); mel(hn, [('G4',1),('A4',1),('Bb4',2.6)], a('fin-own')+.2, .7, .66, -.3); hit(w, .5, False); riser(w, .2)

# ---------- Intelligence ----------
t, e = a('hero-intelligence'), z('int-special'); k = W('int4','and win')+.2
mus(cb('G1', e-t-1, .42, 1.2, 1.2), t, .8, .2); mus(vlnT('D5', 4.5, .34, 1.5, .8), t+.4, .2, -.4); mus(vlnT('Eb5', 4, .36, 1.2, .8), t+5.2, .2, -.3); mus(vlnT('D5', 4.4, .38, 1.2, .5), a('int-uncover'), .22, -.4); mus(vlnT('F#5', k-a('int-special')-.2, .45, 1.6, .2), a('int-special')+.2, .24, -.35)
i = 0
for x in np.arange(t+.05, k-.3, BEAT/2):
    if i % 8 in (0,3,6): mus(pz(['G2','Bb2','D3','C#3','G2','D3','Eb3','D3'][(i//3) % 8], .5, .5, .002, .3), x, .62, .2, .4)
    if i % 8 == 4: mus(CLV(.5, .2), x, .10, -.4, .7)
    if x > a('int-uncover') and i % 2 == 0: mus(vlcS('G2', .2, .5, .002, .1), x, .42, .25, .3)
    i += 1
mel(vla, [('G3',2),('Bb3',1),('A3',1),('F#3',2.4)], t+1.2, .5, .5, .1, .12); mel(vla, [('D4',1.5),('Eb4',.5),('D4',1),('C#4',2)], a('int-uncover')+.3, .5, .46, .1, .1)
riser(k, .32); hit(k, .7, False); pad('Gm', k, e-k, .55, .8, True, .05); mel(hn, [('G3',.5),('D4',2.4)], k, .7, .7, -.3)

# ---------- Mystics ----------
t, e = a('hero-mystics'), z('mys-ascend'); b = a('mys-ascend')+.97; won = W('mys4','and you win')
mus(cb('D2', b-t, .4, 1.5, .8), t, .8, .2); mus(vlc('A2', b-t, .34, 2.0, .8), t, .42, .3)
mc = [(a('mys-sacrifice'),'Dm9'),(a('mys-rites'),'Bb'),(a('mys-rites')+2.6,'Gm'),(a('mys-ritual'),'Dm'),(W('mys3','and you can')-.1,'Bb'),(a('mys-ascend'),'A7')]
for (s, c), nx in zip(mc, [s for s, _ in mc[1:]]+[won]): pad(c, s, nx-s+.1, .34, .46, True, .8)
mel(flt, [('D5',1.5),('F5',.5),('E5',1),('A4',2),(None,.5),('D5',1),('C5',.5),('A4',1.5)], t+.5, .5, .42, .25, .1); mel(flt, [('Bb5',1),('A5',.5),('F5',1.5),('D5',1),('G5',1),('F5',1.5)], a('mys-rites')+.4, .45, .36, .25, .1); mel(vln, [('A4',1),('D5',1),('F5',1),('A5',2.2)], a('mys-ritual')+.5, .5, .44, -.3, .12)
for i, x in enumerate(np.arange(t+.05, b-.4, BEAT)):
    if i % 4 in (0, 3): mus((LOGL if i % 4 == 0 else LOG)(.5, .8), x, .16, -.2, .8)
    if i % 8 == 0: mus(BDs(.45, 1.8), x, .42, 0, .6)
riser(b, .28); mus(BD(.9, 2.5), b, .85, 0, .5); mus(vlnT('E5', won-b, .5, .6, .2), b, .26, -.4)
for x in np.arange(b+.3, won-.2, BEAT/2): mus(TUM(.6, .6), x, .28, .2, .4)
riser(won-.05, .34); hit(won-.05, .9); pad('D', won-.05, e-won+.1, .75, .95, True, .05); mel(hn, [('D4',.5),('A4',2.4)], won-.05, .8, .8, -.3)

# ---------- Inquisition ----------
t, e = a('hero-inquisition'), z('inq-empty'); ic = [(t,'Dm'),(t+3,'A'),(a('inq-cards'),'Bb'),(a('inq-grave'),'Gm'),(a('inq-conviction'),'Dm'),(a('inq-conviction')+2.6,'Bb'),(a('inq-empty'),'A')]
for (s, c), nx in zip(ic, [s for s, _ in ic[1:]]+[e-1.0]): pad(c, s, nx-s+.1, .42, .6, False, .4); mus(tbn(CH[c][1], min(nx-s, 3), .5, .15, .6), s, .34, .35, .6); mus(tbn(CH[c][2], min(nx-s, 3), .45, .2, .6), s, .24, .25, .6)
for i, x in enumerate(np.arange(t, a('inq-empty'), 1.5)): mus(BD(.55, 2.4), x, .6, 0, .7)
mel(vlc, [('D3',2),('F3',1),('E3',1),('C#3',2.6)], t+.2, .6, .6, .2, .08); mel(hn, [('D4',1),('C#4',1),('D4',1),('F4',1),('E4',2)], a('inq-conviction')+.3, .6, .52, -.3, .06); ost('Dm', a('inq-conviction'), (a('inq-empty')-a('inq-conviction'))/BAR, .45, .6)
mus(cb('A1', e-a('inq-empty'), .4, .4, 1.2), a('inq-empty'), .8, .2); mus(vlnT('E5', 3.4, .4, 1.4, .8), a('inq-empty')+.3, .22, -.4); mus(BD(.8, 3), W('inq4','you win')+.1, .9, 0, .7); mus(tbn('D2', 1.6, .7, .02, .9), W('inq4','you win')+.1, .45, .35)

# ---------- close ----------
t, e = a('twelve'), a('your-seat'); riser(t+.1, .26, True); cc = [(t,'D'),(t+3,'G'),(e-1.4,'A')]
for (s, c), nx in zip(cc, [3+t, e-1.4, e]): pad(c, s, nx-s+.1, .5, .75, True, .2); ost(c, s, (nx-s)/BAR, .55, .85)
march(t, (e-t)/BAR, .42, .75); mel(hn, [('D4',1.5),('A4',1.5),('G4',.5),('F#4',.5),('E4',1),('D4',1),('E4',1.5)], t+.1, .7, .7, -.3)
r = E('end2')+.25; L_ = a('your-seat')+1.5; pad('Bm', e, 1.55, .45, .7, True, .3); pad('G', e+1.5, r-e-1.5+.05, .42, .62, True, .4); mel(flt, [('D5',1),('F#5',1),('G5',1),('A5',1)], e+.2, .42, .26, .25)
riser(r, .34); hit(r, .9); MAJ = [('D5',1.5),('A4',.5),('B4',1),('G4',1),('A4',3)]; pad('D', r, 1.5, .78, .95, True, .04); pad('G', r+1.5, 1.5, .7, .85, True, .1); pad('D', r+3, S['duration']-r-3, .5, .7, True, .2); mel(hn, MAJ, r, .8, .78, -.3); mel(tpt, MAJ, r, .5, .22, .2)

# ---------- sound effects, mirroring the cues in shots.js ----------
def turnover(t, g=.55, p=0): F(turn(g), t, 1, p); F(flick(g), t+.47, 1, p)
def land(t, g=.45, p=0): F(slide(.45, .13), t-.42, 1, p); F(flick(g), t, 1, p)
for i in range(6): turnover(a('five-rise')+.25+i*.24, .4, -.5+.2*i)
F(whoosh(.9, .12), f5-.1)
for f in ('military','diplomats','financiers','intelligence','mystics','inquisition'): s = a('hero-'+f); land(s+.58, .7, -.25); land(s+.96, .7, .25)
F(clack(1.2), h1, 1, 0, .5); F(clack(.6), h1+.62, 1, .2); F(slide(.7, .15), a('mil-command')+.35); F(slide(.7, .15), W('mil3','spends')+.1)
F(clack(.8), a('mil-march')+.77); F(clack(1.2), h2, 1, 0, .5); F(clack(.6), h2+.67, 1, .2)
F(clack(.8), a('dip-terms')+.57, 1, .2); F(clack(.9), a('dip-terms')+1.57, 1, .1, .4); F(slide(.7, .17), W('dip2','you can offer')-.1, 1, .3); F(flick(.5), W('dip2','you can offer')+.5, 1, .3)
F(clack(.6), a('dip-accept')+.92, 1, -.3); F(clack(.6), a('dip-accept')+1.04, 1, .3); F(clack(1.1), r0+.25, 1, 0, .4)
def roll(t0, p, n=8):
    for k_, v in ((.0,.25),(.46,.9),(.52,.35),(.77,.6),(.82,.25),(.96,.42),(1.02,.22),(1.07,.15))[:n]: F(dice(v*.6), t0+k_+rng.normal(0,.008), 1, p, .25)
roll(r0+.1, -.1); roll(r0+.2, .2)
t0 = a('dip-treaty')+.45; st = (W('dip4','and you win')+.15-t0-.5)/5
for i in range(6): turnover(t0+i*st, .65, -.5+.2*i); F(clack(.35), t0+i*st+.5, 1, -.5+.2*i)
for i in range(3): land(a('fin-treasury')+.15+i*.5+.42, .6, -.2+.2*i)
F(slide(1.3, .07), a('fin-treasury')+.55)
for s in (a('fin-deeds')+.45, a('fin-deeds')+1.35, a('fin-deeds')+2.2, a('fin-own')+.3, a('fin-own')+.95, W('fin3','and you win')-.35): land(s+.42, .8, .25)
m0 = W('int2','and the more')+.25; land(a('int-mission')+.7, .55, .2); turnover(m0, .55, .2); F(slide(.5, .14), m0+.55); F(slide(.6, .14), m0+1.1)
turnover(W('int3','uncover')+.1, .6); F(slide(.7, .16), W('int3','disrupt')+.1, 1, .2); land(a('int-special')+.8, .55, .2); turnover(W('int4','and win')-.1, .7, .1); F(slide(.55, .12), W('int4','and win')+.4)
F(slide(.6, .15), a('mys-sacrifice')+.15); F(flick(.8), a('mys-sacrifice')+.75); F(slide(.9, .15), W('mys2','three Rites')-.15); turnover(W('mys2','you complete'), .65, -.2); turnover(a('mys-ritual')+.25, .65); turnover(a('mys-ritual')+.8, .65, .2)
s = W('mys3','and you can')-.1; land(s+.55, .8)
for i in range(3): land(s+1.0+i*.28, .5, -.2+.2*i)
F(clack(1.2), b, 1, 0, .5); roll(b+.15, -.3); roll(b+.25, -.1); F(clack(.7), won-.03, 1, .2)
for i in range(2): turnover(a('inq-cards')+.35+i*.25, .55, -.1+.2*i); land(a('inq-grave')+.7+i*.5, .9, .1)
g = W('inq3','Conviction')-.3; F(slide(.8, .15), g); F(slide(.55, .13), W('inq3','and you spend')+.25); F(slide(.7, .17), W('inq3','Purge')+.05, 1, .2)
for i in range(4): F(slide(.45, .13), a('inq-empty')+.1+i*.38, 1, -.2)
F(whoosh(1.5, .10), a('inq-empty')+1.3)
F(slide(1.3, .10), a('your-seat')+.15, 1, .2); F(flick(.9), L_, 1, .2); F(clack(.35), L_, 1, .2)
finish(.78)  # denser writing than the introduction: sits the same distance under the voice
