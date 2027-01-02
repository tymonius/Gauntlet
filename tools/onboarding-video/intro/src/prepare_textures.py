"""Build render textures from OFFICIAL v0.7.2 release faces.

Each released face (400x560) is enlarged 3x. Inside its illustration window only,
the fine detail lost at TTS resolution is added back from the original repository
painting: the painting is registered to the released window by template matching,
then just its high-frequency component is added. Layout, text, frame, crop and
colour remain those of the released face. Nothing is redrawn.

usage: prepare_textures.py <repo> <release_cache> <out>
"""
import sys, json, pathlib, numpy as np, cv2
repo, cache, out = map(pathlib.Path, sys.argv[1:4]); out.mkdir(parents=True, exist_ok=True)
K = 3
A = 'images/artwork/cards/'
CARDS = {'supplies':149,'forced-march':120,'rallying-cry':132,'consolidation':109,'stand-ground':147,'new-recruits':127}
TERR = {'arena-no-quarter':(5001,'arena-no-quarter.png'),"king-s-road":(5013,'king-s-road.png'),'smuggler-s-run':(5020,'smuggler-s-run.png'),
        'refuge':(5018,'refuge.png'),'supply-depot':(5021,'supply-depot.jpg'),'command-tent':(5004,'command-tent.png')}
LEAD = {'military-general':'general','military-commandant':'commandant','diplomats-ambassador':'ambassador','diplomats-senator':'senator',
        'financiers-banker':'banker','financiers-executive':'executive','intelligence-ranger':'ranger','intelligence-spymaster':'spymaster',
        'mystics-alchemist':'alchemist','mystics-spirit-walker':'spirit walker','inquisition-grand-inquisitor':'grand inquisitor','inquisition-witch-hunter':'witch hunter'}
rd = lambda p: cv2.imread(str(p), cv2.IMREAD_COLOR)
g = lambda a: cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32)

def cell(kind, tid):
    m = json.loads((cache/kind).read_text())
    for s in m['sheets']:
        for c in s['cards']:
            if c['ttsCardId'] == tid:
                im = rd(cache/s['faceFile']); h, w = im.shape[0]//s['numHeight'], im.shape[1]//s['numWidth']
                y, x = divmod(c['index'], s['numWidth']); return im[y*h:(y+1)*h, x*w:(x+1)*w].copy()

def enhance(face, art, patch):
    """patch = (x0,y0,x1,y1) known to sit inside the illustration window."""
    x0,y0,x1,y1 = patch; p = g(face)[y0:y1, x0:x1]; best = (-1,)
    def probe(s):
        a = cv2.resize(art, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        if a.shape[0] < p.shape[0] or a.shape[1] < p.shape[1]: return None
        r = cv2.matchTemplate(g(a), p, cv2.TM_CCOEFF_NORMED); _, v, _, l = cv2.minMaxLoc(r); return v, s, l
    for s in np.arange(.15, .62, .004):
        r = probe(s); best = max(best, r) if r else best
    for s in np.arange(best[1]-.006, best[1]+.006, .0005):
        r = probe(s); best = max(best, r) if r else best
    v, s, (lx, ly) = best
    H, W = face.shape[:2]
    up = cv2.resize(face, (W*K, H*K), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    # light unsharp for frame and type, which have no higher-resolution source
    up = np.clip(up + .55*(up - cv2.GaussianBlur(up, (0,0), 2.2)), 0, 255)
    if v < .80: print('   ! weak registration, face left as released', round(v,3)); return up.astype(np.uint8), v
    # affine from K-scaled face to art; refined by ECC
    M = np.float32([[1/(s*K), 0, (lx-x0)/s], [0, 1/(s*K), (ly-y0)/s]])
    warp = lambda M: cv2.warpAffine(cv2.GaussianBlur(art,(0,0),.01+max(0,.35/(s*K)-.3)), M, (W*K, H*K), flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
    a = warp(M).astype(np.float32)
    low = lambda z: cv2.GaussianBlur(z, (0,0), K*.62)
    fl, al = low(cv2.resize(face,(W*K,H*K),interpolation=cv2.INTER_CUBIC).astype(np.float32)), low(a)
    # window mask: where released face and registered art agree locally (row/col extents)
    fg, ag = fl.mean(2), al.mean(2); k=(0,0); S=9
    mu=lambda z: cv2.GaussianBlur(z,k,S); cf=mu(fg*ag)-mu(fg)*mu(ag); cc=cf/np.sqrt(np.maximum(1,(mu(fg*fg)-mu(fg)**2)*(mu(ag*ag)-mu(ag)**2)))
    cx, cy = (x0+x1)//2*K, (y0+y1)//2*K
    def ext(prof, c, th=.55):
        i=c
        while i>0 and prof[i]>th: i-=1
        j=c
        while j<len(prof)-1 and prof[j]>th: j+=1
        return i,j
    X = ext(np.median(cc[y0*K:y1*K],0), cx); Y = ext(np.median(cc[:,x0*K:x1*K],1), cy)
    m = np.zeros((H*K,W*K),np.float32); q=11; m[Y[0]+q:Y[1]-q, X[0]+q:X[1]-q]=1; m=cv2.GaussianBlur(m,(0,0),5)[...,None]
    # local contrast gain keeps the injected detail in the released face's tonality
    gain = np.clip(np.sqrt((mu(fg*fg)-mu(fg)**2+4)/(mu(ag*ag)-mu(ag)**2+4)), .4, 1.6)[...,None]
    hi = np.clip((a-al)*gain, -70, 70); base = cv2.resize(face,(W*K,H*K),interpolation=cv2.INTER_CUBIC).astype(np.float32)
    lowpassed = low(base)
    res = up*(1-m) + (lowpassed + hi)*m
    print(f'   registered r={v:.3f} scale={s:.4f} window={X[0]//K}-{X[1]//K} x {Y[0]//K}-{Y[1]//K}')
    return np.clip(res,0,255).astype(np.uint8), v

def save(n, im): cv2.imwrite(str(out/f'{n}.jpg'), im, [cv2.IMWRITE_JPEG_QUALITY, 95])
def main():
    for n, tid in CARDS.items():
        print(n); f = cell('Card_Manifest.json', tid); save('card-'+n, enhance(f, rd(repo/A/'neutral'/f'{n}.png'), (50,80,350,250))[0])
    for n, (tid, a) in TERR.items():
        print(n); f = cv2.rotate(cell('Territory_Manifest.json', tid), cv2.ROTATE_90_COUNTERCLOCKWISE)
        save('terr-'+n, enhance(f, rd(repo/A/'territories'/a), (60,70,500,160))[0])
    for n, a in LEAD.items():
        print(n); save('leader-'+n, enhance(rd(cache/'leaders'/f'{n}.png'), rd(repo/'images'/f'{a}.png'), (50,120,350,270))[0])
    for n in ['military','diplomats','financiers','intelligence','mystics','inquisition']:
        b = rd(cache/'backs'/f'{n}.png'); b=cv2.resize(b,None,fx=K,fy=K,interpolation=cv2.INTER_LANCZOS4).astype(np.float32); save('back-'+n, np.clip(b+.5*(b-cv2.GaussianBlur(b,(0,0),2.2)),0,255).astype(np.uint8))
    for n,f in {'tracker-command':'supplementals/trackers/military-command-tracker.png','tracker-influence':'supplementals/trackers/diplomats-influence-tracker.png','universal-reference':'supplementals/fronts/universal-reference.png','diplomats-reference':'supplementals/fronts/diplomats-reference.png','proposals':'supplementals/reverses/diplomats-proposal-de-escalation.png'}.items():
        b = rd(cache/f); save(n, cv2.resize(b,None,fx=2,fy=2,interpolation=cv2.INTER_LANCZOS4))
    t = rd(cache/'environment/campaign-map-table.png'); t=cv2.resize(t,(4096,3072),interpolation=cv2.INTER_CUBIC).astype(np.float32)
    t = np.clip(t + .8*(t-cv2.GaussianBlur(t,(0,0),4)),0,255); save('table', t.astype(np.uint8))
    # parchment grain (neutral card stock) as a seamless detail map
    d = g(rd(repo/'images/artwork/card-backgrounds/neutral-parchment-v2.png')[150:1174, 30:1054]); d = d-cv2.GaussianBlur(d,(0,0),28); d=(d-d.mean())/d.std()
    r=np.linspace(0,1,1024,np.float32); w=np.minimum(1,np.minimum(r,1-r)*8); wx,wy=np.meshgrid(w,w); W=wx*wy
    d=(d*W+np.roll(d,(512,512),(0,1))*(1-W))/np.sqrt(W**2+(1-W)**2); f=d+.75*np.roll(np.tile(cv2.resize(d,(256,256),interpolation=cv2.INTER_AREA),(4,4)),97,1)*1.6; f/=f.std(); save('grain', np.clip(128+f*27,0,255).astype(np.uint8))
    pano = rd(cache/'environment/command-tent-panorama.png'); save('pano', pano)
    h = cv2.imread(str(repo/'images/artwork/site/homepage-hero-three-leaders.webp'), cv2.IMREAD_UNCHANGED); cv2.imwrite(str(out/'hero.png'), h)
    w = cv2.imread(str(repo/'images/branding/Gauntlet.png'), cv2.IMREAD_UNCHANGED); w=cv2.resize(w,(1950,515),interpolation=cv2.INTER_AREA); w[...,:3]=255; cv2.imwrite(str(out/'wordmark.png'), w)

if __name__ == '__main__': main()
