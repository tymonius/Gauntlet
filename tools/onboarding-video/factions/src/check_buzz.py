"""Find the recording fault Tymon heard: short bursts of one fixed tone (about 662 Hz) with harmonics at 2x, 3x, 4x and 6x, all equally steady.
Speech harmonics are spaced by the voice's pitch (90-180 Hz), so they also fill the gaps between these. usage: check_buzz.py FILE...
cut_read.py runs this on every take. Used first on 2027-01-02, when one ElevenLabs take had six of these bursts."""
import sys,numpy as np,soundfile as sf
def events(x,sr,th=9,win=2048,hop=441):
    w=np.hanning(win);f=np.fft.rfftfreq(win*2,1/sr);o=[]
    for i in range(0,len(x)-win,hop):
        s=x[i:i+win]
        if np.sqrt((s**2).mean())<.004:o.append(-99);continue
        P=20*np.log10(np.abs(np.fft.rfft(s*w,win*2))+1e-5);best=-99
        for f0 in np.arange(652,676,2.):
            v=[]
            for k in(1,2,3,4,6):
                c=k*f0;t=P[abs(f-c)<12*max(1,k/2)].max();g=P[(abs(f-c)>80)&(abs(f-c)<300)].max();v.append(t-g)
            best=max(best,sorted(v)[1])   # the second-weakest of five harmonics must still stand out
        o.append(best)
    o=np.array(o);ev=[];i=0
    while i<len(o):
        if o[i]>th:
            j=i
            while j+1<len(o) and o[j+1:j+5].max()>th:j+=1
            ev.append((round(i*hop/sr,2),round((j*hop+win)/sr,2),round(float(o[i:j+1].max()),1)));i=j+1
        else:i+=1
    return ev,round(float(np.percentile(o[o>-99],99)),1)
if __name__=='__main__':
    for p in sys.argv[1:]:
        x,sr=sf.read(p);x=x if x.ndim==1 else x.mean(1);print(p,*events(x,sr,th=5),flush=True)
