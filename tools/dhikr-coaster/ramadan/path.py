"""Ramadan ride: the closed track, the ride timing and the ring positions (shared by the scene, the sound and the titles)."""
import numpy as np
FPS=24;N=810;DUR=N/FPS;RINGS=18;GAP=DUR/RINGS;HIT0=1.1
# calmer than the first ride: 20.3 m/s on average (was 23.9, so 15% slower), lower hills, softer banking
CP=np.array([(-20,-135,7),(0,-95,6.5),(28,-58,8),(70,-35,12),(88,10,10),(66,54,7.5),(74,100,12),(28,124,17),(-20,96,13),(-62,102,10),(-98,64,13),(-82,15,9),(-108,-30,9),(-92,-85,13),(-60,-130,11)],float)
SPEED=765/32*.85
def _cat(P,u):
    n=len(P);i=np.floor(u).astype(int);t=(u-i)[:,None];p=[P[(i+k)%n] for k in(-1,0,1,2)]
    return .5*(2*p[1]+(p[2]-p[0])*t+(2*p[0]-5*p[1]+4*p[2]-p[3])*t*t+(3*p[1]-p[0]-3*p[2]+p[3])*t**3)
def _sm(a,s):  # periodic gaussian smoothing
    n=len(a);k=np.fft.fftfreq(n)*n;g=np.exp(-.5*(2*np.pi*k*s/n)**2);return np.real(np.fft.ifft(np.fft.fft(a,axis=0)*(g[:,None] if a.ndim>1 else g),axis=0))
CP[:,:2]*=.93
M=3600;P=_cat(CP,np.linspace(0,len(CP),M,endpoint=False))
for _ in range(4):
    d=np.linalg.norm(np.roll(P,-1,0)-P,axis=1);s=np.r_[0,np.cumsum(d)];L=s[-1];q=np.linspace(0,L,M,endpoint=False);P=np.stack([np.interp(q,s,np.r_[P[:,k],P[:1,k]]) for k in range(3)],1)
    if _==0:P=_sm(P,M/L*5)
_k=SPEED*DUR/L;P=P*np.array([_k,_k,1]);d=np.linalg.norm(np.roll(P,-1,0)-P,axis=1);L=d.sum()
S=np.linspace(0,L,M,endpoint=False);ds=L/M
T=(np.roll(P,-1,0)-np.roll(P,1,0));T/=np.linalg.norm(T,axis=1)[:,None]
K=_sm((np.roll(T,-1,0)-np.roll(T,1,0))/(2*ds),M/L*4)
v=np.sqrt(np.maximum(20**2+2*9.8*.45*(13-P[:,2]),150));v=_sm(v,M/L*6);tm=np.r_[0,np.cumsum(ds/v)];v*=tm[-1]/DUR;tm*=DUR/tm[-1]
up=np.array([0,0,1.])*9.8+K*(v**2)[:,None]*.24;up-=T*(up*T).sum(1)[:,None];U=up/np.linalg.norm(up,axis=1)[:,None];U=_sm(U,M/L*4);U-=T*(U*T).sum(1)[:,None];U/=np.linalg.norm(U,axis=1)[:,None]
R=np.cross(T,U)
def at(t,A):  # value of a per-sample array at ride time t
    s=np.interp(np.mod(t,DUR),tm,np.r_[S,L]);x=s/ds;i=int(x)%M;f=x-int(x);return A[i]*(1-f)+A[(i+1)%M]*f
hits=HIT0+GAP*np.arange(RINGS)
