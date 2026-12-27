# Loopable soundtrack: calm water, breeze, wooden bead clicks. No instruments.
import numpy as np, sys, wave
SR=48000;DUR=35.8;BEAT=.95;T0=1.4;N=33;OCEAN=.32;n=int(SR*DUR);rng=np.random.default_rng(7);t=np.arange(n)/SR;TAU=2*np.pi
f=np.fft.rfftfreq(n,1/SR)
def noise(shape):  # circular FFT filtering makes it loop without a seam
    m=shape(np.maximum(f,1.));x=np.fft.irfft(m*np.exp(1j*rng.uniform(0,TAU,f.size)),n);return x/np.sqrt((x**2).mean())
bp=lambda lo,hi,sl:lambda f:(f**sl)/(1+(lo/f)**4)/(1+(f/hi)**3)
per=lambda k,ph=0:.5+.5*np.sin(TAU*k*t/DUR+ph)   # k whole cycles per loop
out=np.zeros((2,n))
swA=per(4)**2.2;swB=per(3,2.1)**2.2
for c in(0,1):
    out[c]+=.050*noise(bp(35,190,-.9))                                   # warm deep bed
    out[c]+=noise(bp(140,900,-.7))*(.016+.050*(swA if c else swB)+.028*(swB if c else swA))  # slow swells
    out[c]+=noise(bp(900,4200,-.6))*(.0025+.011*(swA if c else swB)**1.6)  # foam
    out[c]+=noise(bp(260,700,-.4))*.012*per(2,c*1.3)                      # breeze
out*=OCEAN
def add(sig,at,pan=0.,g=1.):
    i=(int(at*SR)+np.arange(sig.size))%n
    out[0][i]+=sig*g*np.sqrt(.5*(1-pan));out[1][i]+=sig*g*np.sqrt(.5*(1+pan))
def click(r):
    L=int(.35*SR);x=np.arange(L)/SR;s=np.zeros(L);d=r.uniform(.96,1.04)
    for fr,a,dc in((610,1,38),(1180,.55,60),(2050,.28,95),(3300,.10,150)):s+=a*np.sin(TAU*fr*d*x)*np.exp(-dc*x)
    s+=.55*np.sin(TAU*150*x)*np.exp(-22*x);s*=np.minimum(1,x/.0012);return s
wet=np.zeros((2,n))
for k in range(N):
    at=T0+k*BEAT;c=click(rng);add(c,at,rng.uniform(-.08,.08),.17*rng.uniform(.9,1.05));add(click(rng),at-.055,-.15,.045)
    L=int(.9*SR);x=np.arange(L)/SR;i=(int(at*SR)+np.arange(L))%n                      # soft air as the light lifts off
    air=np.fft.irfft(np.fft.rfft(rng.normal(size=L))*np.exp(-((np.fft.rfftfreq(L,1/SR)-2600)/1300)**2),L);wet[k%2][i]+=air*.020*np.sin(np.pi*np.minimum(1,x/.9))**2
out+=wet
# small room tail on everything (circular convolution)
ir=np.zeros((2,n));m=int(1.6*SR);x=np.arange(m)/SR
for c in(0,1):ir[c,:m]=np.convolve(rng.normal(size=m),np.ones(9)/9,'same')*np.exp(-x*4.2);ir[c]/=np.sqrt((ir[c]**2).sum())
out+=.22*np.fft.irfft(np.fft.rfft(out)*np.fft.rfft(ir),n)
L=int(2.8*SR);x=np.arange(L)/SR;i=int((T0+(N-1)*BEAT+.6)*SR)+np.arange(L);ok=i<n        # one long wave when the arch completes
for c in(0,1):out[c][i[ok]]+=(noise(bp(90,1100,-.8))[:L]*.075*OCEAN*np.sin(np.pi*x/2.8)**2)[ok]
out*=1.435
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out.T*32767).astype('<i2').tobytes());w.close()
