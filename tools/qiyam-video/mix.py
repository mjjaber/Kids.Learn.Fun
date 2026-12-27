# mix.py <workdir> <cuts.json> <out.wav> : narration + night ambience + soft effects (no musical instruments)
import sys,json,numpy as np,soundfile as sf
wd=sys.argv[1];cut=[c/24 for c in json.load(open(sys.argv[2]))];SR=48000;n=int(cut[-1]*SR);rng=np.random.default_rng(3);t=np.arange(n)/SR;TAU=2*np.pi
v,sr=sf.read(wd+'/vo.wav');v=np.interp(np.arange(int(len(v)*SR/sr))/SR,np.arange(len(v))/sr,v)[:n];v=np.pad(v,(0,n-len(v)))
def band(m,lo,hi):
    f=np.fft.rfftfreq(m,1/SR);X=np.fft.rfft(rng.normal(size=m))/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4)/np.sqrt(np.maximum(f,20));x=np.fft.irfft(X,m);return x/np.abs(x).max()
out=np.stack([band(n,90,500),band(n,90,500)])*.028
for c,(fr,rt,ph) in enumerate([(4150,2.1,0),(3720,1.7,.9)]):  # crickets
    tr=np.clip(np.sin(TAU*rt/2*t+ph),0,1)**3*(.5+.5*np.sin(TAU*28*t));out[c]+=np.sin(TAU*fr*t)*tr*.008;out[1-c]+=np.sin(TAU*fr*t)*tr*.003
def add(s,at,g):
    i=int(at*SR);e=min(n,i+len(s));out[:,i:e]+=s[:e-i]*g
def whoosh(d=.42):m=int(d*SR);return band(m,400,3000)*np.sin(np.pi*np.arange(m)/m)**2
def popp(f=520):m=int(.13*SR);x=np.arange(m)/SR;return np.sin(TAU*(f*x+f*1.8*x*x*3))*np.exp(-x*34)*np.minimum(1,x/.002)
def click(f=1900):m=int(.05*SR);x=np.arange(m)/SR;return (np.sin(TAU*f*x)+.5*np.sin(TAU*f*2.3*x))*np.exp(-x*160)
for c in cut[1:-1]:add(whoosh(),c-.2,.10)
add(click(1500),1.97,.22);add(popp(330),1.99,.10)
add(popp(480),cut[3]+.08,.13);add(popp(700),cut[3]+2.7,.14)
add(popp(480),cut[4]+.08,.13);[add(click(2100+200*(i%2)),cut[4]+1.75+i*.17,.07) for i in range(8)]
for i in range(7):add(popp(480),cut[5]+.12+i*.06,.05);add(popp(470+45*i),cut[5]+2.6+i*.25,.13);add(popp(620),cut[5]+5.1+i*.12,.05)
add(popp(560),cut[6]+.1,.13);add(popp(700),cut[6]+1.0,.13)
f=np.minimum(1,(cut[-1]-t)/.4)*np.minimum(1,t/.15);out=(out+v*.80)*f;out*=.9/np.abs(out).max();sf.write(sys.argv[3],out.T,SR)
