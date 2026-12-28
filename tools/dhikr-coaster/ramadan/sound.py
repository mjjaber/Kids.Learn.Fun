"""sound.py <out.wav> : a soft, breathing tone at every ring (no bell), evening breeze, crickets, water, a gentle roll of wheels. Wraps round, so the video loops."""
import numpy as np,soundfile as sf,sys,path as pa
SR=48000;n=int(pa.DUR*SR);t=np.arange(n)/SR;rg=np.random.default_rng(9);TAU=2*np.pi;fq=np.fft.rfftfreq(n,1/SR)
def band(lo,hi):X=np.fft.rfft(rg.normal(size=n));X*=1/(1+(lo/np.maximum(fq,.1))**4)/(1+(fq/hi)**4);y=np.fft.irfft(X,n);return y/y.std()
def add(o,x,at,g,pan=0):i=(int(at*SR)+np.arange(len(x)))%n;np.add.at(o[0],i,x*g*np.sqrt((1-pan)/2));np.add.at(o[1],i,x*g*np.sqrt((1+pan)/2))
bed=np.zeros((2,n));tone=np.zeros((2,n))
def soft(f,d=3.6,det=1.):
    """rounded swell: no strike, only the lowest overtones, fading like a breath"""
    x=np.arange(int(d*SR))/SR;env=np.sin(np.clip(x/.13,0,1)*np.pi/2)**2*np.exp(-np.maximum(0,x-.13)*1.25)*np.clip((d-x)/.7,0,1)
    return env*sum(a*np.sin(TAU*f*r*det*x+p)*np.exp(-x*k) for r,a,k,p in((1,1,0,0),(1.0025,.5,0,1),(.5,.32,.2,2),(2,.20,1.2,.5),(3,.045,2.5,1)))
F=[329.63,392.0,349.23]*6   # E, G, F: small calm steps, back to the start at the loop
for k,h in enumerate(pa.hits):
    f=F[k];add(tone,soft(f),h-.09,.20,-.2);add(tone,soft(f,det=1.003),h-.07,.12,.35);add(tone,soft(f*1.5,3.0),h-.02,.045,.1)
    m=int(1.1*SR);x=np.arange(m)/m;w=rg.normal(size=m);W=np.fft.rfft(w);ff=np.fft.rfftfreq(m,1/SR);w=np.fft.irfft(W/(1+(350/np.maximum(ff,1))**4)/(1+(ff/1500)**4),m);add(tone,w/w.std()*np.sin(np.pi*x)**2,h-.5,.016)   # a breath of air through the ring
y=np.interp(t,pa.tm[:-1],pa.P[:,1]);x0=np.interp(t,pa.tm[:-1],pa.P[:,0]);sw=.75+.25*np.sin(TAU*t*3/pa.DUR)
for c in(0,1):bed[c]+=band(160,700)*sw*.016+band(45,140)*.012
over=1/(1+np.exp((np.hypot(x0/98,(y+58)/60)-1)/.08))
for c in(0,1):bed[c]+=band(350,1800)*(.15+.85*over)*(.7+.3*np.sin(TAU*t*9/pa.DUR+c))*.013
for v,(f,p,r) in enumerate(((3900,-.6,2.2),(4300,.5,1.7),(3600,.1,1.3))):   # crickets, far off
    q=int(pa.DUR*r);u=(t*q/pa.DUR+v*.3)%1;g=np.where(u<.42,np.sin(np.pi*np.clip(u/.42,0,1))*np.sin(np.pi*3*u/.42)**2,0);bed[0]+=np.sin(TAU*f*t)*g*.0045*np.sqrt((1-p)/2)*(1.2-over);bed[1]+=np.sin(TAU*f*t)*g*.0045*np.sqrt((1+p)/2)*(1.2-over)
J=int(round(pa.L/8))
for j in range(J):   # wheels, muffled
    tt=np.interp(j*pa.L/J,np.r_[pa.S,pa.L],pa.tm);m=int(.09*SR);x=np.arange(m)/SR
    for o,g in((0,1),(.09,.6)):add(bed,np.sin(TAU*120*x)*np.sin(np.clip(x/.008,0,1)*np.pi/2)*np.exp(-x*45),tt+o,.022*g)
m=int(3.2*SR);x=np.arange(m)/SR;out=bed.copy()   # a wide, soft hall round the tones
for c in(0,1):
    h=np.zeros(n);h[int(.03*SR):][:m]=rg.normal(size=m)*np.exp(-x*1.9)*np.minimum(1,x/.05);Hh=np.fft.rfft(h/np.sqrt((h**2).sum()))/(1+(fq/2200)**2);out[c]+=tone[c]+np.fft.irfft(np.fft.rfft(tone[c])*Hh,n)*.55+np.fft.irfft(np.fft.rfft(bed[c])*Hh,n)*.1
out*=.7/np.abs(out).max();sf.write(sys.argv[1],out.T,SR)
r=lambda z:20*np.log10(np.sqrt((z**2).mean()));print('tone over bed dB',r(tone)-r(bed),'seam',np.abs(out[:,0]-out[:,-1]).max())
