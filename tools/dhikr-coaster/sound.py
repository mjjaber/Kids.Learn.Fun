"""sound.py <out.wav> : bell on every ring, train wheels, wind, water, birds, cowbells. Everything wraps round, so the video loops without a click."""
import numpy as np,soundfile as sf,sys,path as pa
SR=48000;n=int(pa.DUR*SR);t=np.arange(n)/SR;rg=np.random.default_rng(4);TAU=2*np.pi;fq=np.fft.rfftfreq(n,1/SR)
def band(lo,hi):X=np.fft.rfft(rg.normal(size=n));X*=1/(1+(lo/np.maximum(fq,.1))**4)/(1+(fq/hi)**4);y=np.fft.irfft(X,n);return y/y.std()
out=np.zeros((2,n))
def add(x,at,g,pan=0):
    i=(int(at*SR)+np.arange(len(x)))%n;np.add.at(out[0],i,x*g*np.sqrt((1-pan)/2));np.add.at(out[1],i,x*g*np.sqrt((1+pan)/2))
def bell(f,d=3.2):
    m=int(d*SR);x=np.arange(m)/SR;y=0
    for r,a,k in((.5,.30,1.0),(1,1,1.5),(1.003,.5,1.5),(2.0,.55,2.4),(2.76,.38,3.4),(4.07,.22,5),(5.42,.16,7),(8.1,.07,11)):y=y+a*np.sin(TAU*f*r*x+r)*np.exp(-x*k)
    return y*np.minimum(1,x/.0015)*np.minimum(1,(d-x)/.3)
def shimmer():
    m=int(.9*SR);x=np.arange(m)/SR;return sum(np.sin(TAU*f*x)*np.exp(-np.maximum(0,x-o)*9)*(x>=o) for f,o in((2637,.03),(3136,.09),(3951,.15),(5274,.21)))*.2
sp=np.interp(t,pa.tm[:-1],pa.v);sp=(sp-sp.min())/(np.ptp(sp));z=np.interp(t,pa.tm[:-1],pa.P[:,2]);y=np.interp(t,pa.tm[:-1],pa.P[:,1])
wind=band(180,1100)*(.35+.65*sp)*.030+band(1500,5000)*sp**2*.010;rum=band(45,170)*(.5+.5*sp)*.045;out+=wind+rum
over=1/(1+np.exp((y+58)/7));out+=np.stack([band(400,2600),band(400,2600)])*over*(.7+.3*np.sin(TAU*t*8/pa.DUR))*.016
dist=np.interp(t,pa.tm,np.r_[pa.S,pa.L]);J=int(round(pa.L/6))   # clickety-clack at the rail joints
for j in range(J):
    tt=np.interp(j*pa.L/J,np.r_[pa.S,pa.L],pa.tm)
    for o,g in((0,1),(.07,.7)):m=int(.06*SR);x=np.arange(m)/SR;add((np.sin(TAU*210*x)+.5*np.sin(TAU*640*x)+.5*rg.normal(size=m)*np.exp(-x*90))*np.exp(-x*75),tt+o,.030*g)
for _ in range(34):   # birds
    a=rg.uniform(0,pa.DUR);f=rg.uniform(2600,4300);p=rg.uniform(-.8,.8);yy=np.interp(a,t[::4800],y[::4800])
    if yy<-50 and rg.random()<.7:continue
    for q in range(rg.integers(2,6)):m=int(.075*SR);x=np.arange(m)/SR;add(np.sin(TAU*(f*x+rg.uniform(-5000,6000)*x*x))*np.sin(np.pi*x/.075)**2,a+q*.115,.016,p)
for _ in range(16):   # distant cowbells in the meadows
    a=rg.uniform(3.8,26);m=int(.5*SR);x=np.arange(m)/SR;f=rg.uniform(520,720);add((np.sin(TAU*f*x)+.6*np.sin(TAU*f*1.51*x)+.3*np.sin(TAU*f*2.6*x))*np.exp(-x*13),a,.012,rg.uniform(-.8,.8))
# each phrase has its own bell, stepping up through the five, so every round lifts and resolves
F=[523.25,587.33,659.25,783.99,880.0]
for k,h in enumerate(pa.hits):
    add(bell(F[k%5]),h-.02,.20,-.12);add(bell(F[k%5]*2,1.6),h-.02,.05,.25);add(shimmer(),h,.10,.1)
    m=int(.42*SR);x=np.arange(m)/m;w=rg.normal(size=m);W=np.fft.rfft(w);ff=np.fft.rfftfreq(m,1/SR);w=np.fft.irfft(W/(1+(500/np.maximum(ff,1))**4)/(1+(ff/3500)**4),m);w/=w.std();add(w*x**2.5*np.minimum(1,(1-x)/.12),h-.36,.045)
# open-air echo on everything, circular
m=int(1.6*SR);x=np.arange(m)/SR
for c in(0,1):
    h=np.zeros(n);h[int(.02*SR):][:m]=rg.normal(size=m)*np.exp(-x*3.6);H=np.fft.rfft(h/np.sqrt((h**2).sum()))/(1+(fq/4200)**2);out[c]=out[c]+np.fft.irfft(np.fft.rfft(out[c])*H,n)*.22
out=np.tanh(out*1.6);out*=.86/np.abs(out).max();sf.write(sys.argv[1],out.T,SR);print('peak',np.abs(out).max(),'seam',np.abs(out[:,0]-out[:,-1]).max())
