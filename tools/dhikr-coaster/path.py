"""The closed track, the ride timing and the ring positions (shared by the scene, the sound and the titles)."""
import numpy as np
FPS=24;N=768;DUR=N/FPS;RINGS=20;GAP=DUR/RINGS;HIT0=1.1
CP=np.array([(-60,-97,6),(0,-112,4),(55,-88,6),(98,-45,11),(84,2,6.5),(112,48,13),(82,94,22),(32,82,11),(-4,116,15),(-48,102,26),(-94,72,15),(-76,24,8),(-112,-14,14),(-102,-62,10)],float)
def _cat(P,u):
    n=len(P);i=np.floor(u).astype(int);t=(u-i)[:,None];p=[P[(i+k)%n] for k in(-1,0,1,2)]
    return .5*(2*p[1]+(p[2]-p[0])*t+(2*p[0]-5*p[1]+4*p[2]-p[3])*t*t+(3*p[1]-p[0]-3*p[2]+p[3])*t**3)
def _sm(a,s):  # periodic gaussian smoothing
    n=len(a);k=np.fft.fftfreq(n)*n;g=np.exp(-.5*(2*np.pi*k*s/n)**2);return np.real(np.fft.ifft(np.fft.fft(a,axis=0)*(g[:,None] if a.ndim>1 else g),axis=0))
M=3600;P=_cat(CP,np.linspace(0,len(CP),M,endpoint=False))
for _ in range(4):
    d=np.linalg.norm(np.roll(P,-1,0)-P,axis=1);s=np.r_[0,np.cumsum(d)];L=s[-1];q=np.linspace(0,L,M,endpoint=False);P=np.stack([np.interp(q,s,np.r_[P[:,k],P[:1,k]]) for k in range(3)],1)
    if _==0:P=_sm(P,M/L*5)
S=np.linspace(0,L,M,endpoint=False);ds=L/M
T=(np.roll(P,-1,0)-np.roll(P,1,0));T/=np.linalg.norm(T,axis=1)[:,None]
K=_sm((np.roll(T,-1,0)-np.roll(T,1,0))/(2*ds),M/L*4)
v=np.sqrt(np.maximum(20**2+2*9.8*.75*(13-P[:,2]),150));v=_sm(v,M/L*6);tm=np.r_[0,np.cumsum(ds/v)];v*=tm[-1]/DUR;tm*=DUR/tm[-1]
up=np.array([0,0,1.])*9.8+K*(v**2)[:,None]*.55;up-=T*(up*T).sum(1)[:,None];U=up/np.linalg.norm(up,axis=1)[:,None];U=_sm(U,M/L*4);U-=T*(U*T).sum(1)[:,None];U/=np.linalg.norm(U,axis=1)[:,None]
R=np.cross(T,U)
def at(t,A):  # value of a per-sample array at ride time t
    s=np.interp(np.mod(t,DUR),tm,np.r_[S,L]);x=s/ds;i=int(x)%M;f=x-int(x);return A[i]*(1-f)+A[(i+1)%M]*f
hits=HIT0+GAP*np.arange(RINGS)
