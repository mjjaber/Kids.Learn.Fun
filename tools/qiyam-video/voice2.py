# voice2.py <kokoro.onnx> <voices.bin> <work> : expressive young female narration that fits the existing timing.json
import sys,json,itertools,numpy as np,soundfile as sf,pyworld as pw
from kokoro_onnx import Kokoro
K=Kokoro(sys.argv[1],sys.argv[2]);wd=sys.argv[3];SR=24000;T=json.load(open(wd+'/timing.json'))['lines']
# phonemes in the notation the voice was trained on, stress placed by hand
P=["ðə hˈOl tˈWn ɪz əslˈip…","bˌʌt jˈusəf ɪz ˈʌp, fɔɹ kijˈɑm æl lˈAl!","ˌɪts ðə bˈɛst pɹˈɛɹ, ˈæftəɹ ðə fˈIv dˈAli pɹˈɛɹz.","ænd ɪn ðə lˈæst θˈɜɹd ʌv ðə nˈIt, ɑlˈɑ sˈɛz:",
"hˌu ɪz kˈɔlɪŋ ˌɔn mˈi, sˌO ˌI mˌA ˈænsəɹ hˌɪm?","wˈɛn? ˈɛni tˈIm ˈæftəɹ ɪʃˈɑ, əntˈɪl fˈʌʤəɹ.","ðə lˈæst θˈɜɹd ɪz bˈɛst!","hˌW lˈɔŋ? ʤˈʌst tˈu ɹˈʌkɑz!","əɹˈWnd fˈIv tə tˈɛn mˈɪnəts.",
"hˌW ˈɔfᵊn? ðˌɛɹz nˈO fˈɪkst mˈɪnəməm.","tɹˈI fɔɹ ˈɛvəɹi nˈIt, ˈivən ɪf ɪts ʃˈɔɹt.","ɑlˈɑ lˈʌvz stˈɛdi dˈidz, ˈivən smˈɔl wˌʌnz!","sˌO tənˈIt? ʤˈʌst tˈu ɹˈʌkɑz."]
h,b=K.get_voice_style('af_heart'),K.get_voice_style('af_bella')
def style(mixb,row):
    v=(1-mixb)*h+mixb*b
    return v if row is None else np.repeat(v[row:row+1],len(v),0)   # styles from longer sentences carry more melody
def trim(w):e=np.where(np.abs(w)>.01)[0];return w[max(0,e[0]-300):e[-1]+1400]
def f0(w):
    x=w.astype(np.float64);f,t=pw.harvest(x,SR,f0_floor=110,f0_ceil=520);return pw.stonemask(x,f,t,SR),t,x
def qlift(w,semi=4.5,span=.30):
    """Redraw only the melody of the last `span` seconds of voicing: from where it was, smoothly up like a real question."""
    f,t,x=f0(w);sp=pw.cheaptrick(x,f,t,SR);ap=pw.d4c(x,f,t,SR);v=np.where(f>0)[0];end=t[v[-1]];a=max(t[v[0]]+.06,end-span)
    pre=f[(f>0)&(t>a-.10)&(t<=a+.02)];base=np.median(pre) if len(pre) else np.median(f[v]);u=np.clip((t-a)/(end-a),0,1);tgt=base*2**((semi*u**1.6-1.0*np.sin(np.pi*np.clip(u*1.6,0,1)))/12)
    k=np.clip((t-a)/.05,0,1);g=np.where((f>0)&(t>a),f**(1-k)*tgt**k,f);y=pw.synthesize(g,sp,ap,SR)[:len(w)];y=np.pad(y,(0,len(w)-len(y)))
    n0=int(a*SR);c=np.clip((np.arange(len(w))-n0+480)/480,0,1);return (w*(1-c)+y*c).astype(np.float32)   # untouched recording before the rise
def st(f):f=f[f>0];return 12*np.log2(f)
YOUNG=1.07  # play back slightly quicker: brighter, younger voice, and room for calmer delivery
def gen(ph,m,row,sp):return trim(K.create(ph,voice=style(m,row),speed=sp,is_phonemes=True)[0])
def young(w):n=int(len(w)/YOUNG);return np.interp(np.arange(n)*YOUNG,np.arange(len(w)),w).astype(np.float32)
def rise(w):  # semitones from the dip to the end of the question, ignoring the fading last frames
    f,t,x=f0(w);e=np.array([np.sqrt((x[int(a*SR):int(a*SR)+240]**2).mean()) if int(a*SR)+240<len(x) else 0 for a in t]);v=f[(f>0)&(e>.12*e.max())]
    if len(v)<12:return -9
    v=12*np.log2(v);k=len(v);return float(np.median(v[-max(4,k//8):])-np.median(v[int(k*.45):int(k*.7)]))
# chosen (voice mix, style row) for each statement, by melody
PICK=[(0,None),(0,None),(0,None),(0,110),(0,None),(0,None),(0,None),(.35,None),(0,110),(0,None),(.35,None),(0,70),(.35,None)]
QV={5:["wˈɛn?","wˈɛn??","hwˈɛn?","wˌɛn↗?","wˈɛːn?"],7:["hˌW lˈɔŋ?","hˌW lˈɔŋ??","hˈW lˌɔŋ↗?","hˌW lˈɔːŋ?"],9:["hˌW ˈɔfᵊn?","hˌW ˈɔfᵊn??","hˈW ˌɔfᵊn↗?","hˌW ˈɔftᵊn?"],12:["tənˈIt?","sˌO tənˈIt?","sˌO, tənˈIt?","sˌO tənˈIt??","sˌO tənˈIt↗?"]}
buf=np.zeros(int((T[-1]['t1']+1.5)*SR))
for i,l in enumerate(T):
    nxt=T[i+1]['t0'] if i+1<len(T) else l['t1']+.7;cap=min(nxt-l['t0']-.10,l['t1']-l['t0']+.25);m,row=PICK[i];q=None;info=''
    body=P[i].split('? ',1)[1] if i in QV else P[i]
    if i in QV:
        C=[]
        for ph in QV[i]:
            for mm in(0,.5,1):
                for r in(None,30,90,140):
                    w=gen(ph,mm,r,1.0);d=len(w)/SR
                    if .25<d<1.0:C.append((min(rise(w),5)-14*max(0,d-(.75 if i==12 else .55)),w,ph,mm,r))
        if i==12:C=[c for c in C if c[2][0]=='s']
        C.sort(key=lambda c:-c[0]);_,q,ph,mm,r=C[0];a=rise(q);lift=4.5 if a<3 else 0;info=f'question {ph} rise {a:+.1f}st'
        if lift>.8:q=qlift(q,lift);info+=f' -> {rise(q):+.1f}st'
    if i==4:info='question'
    for sp in(.92,.96,1.0,1.05,1.1,1.16,1.22,1.3):
        w=gen(body,m,row,sp)
        if i==4:w=qlift(w,4,.34)
        S=[young(z) for z in([q,w] if q is not None else [w])];d=sum(map(len,S))/SR+(.12 if q is not None else 0)
        if d<=cap:break
    p=int(l['t0']*SR)
    for z in S:
        z=z/np.sqrt((z[np.abs(z)>.01]**2).mean())*.12;n=240;z[:n]*=np.linspace(0,1,n);z[-n:]*=np.linspace(1,0,n);buf[p:p+len(z)]+=z;p+=len(z)+int(.12*SR)
    F=np.concatenate([st(f0(z)[0]) for z in S]);qz=S[0][-int(.42*SR):] if i in QV or i==4 else None
    if qz is not None:
        c=f0(qz)[0];c=12*np.log2(c[c>0]/200);info+='  contour '+' '.join(f'{np.median(z):+.0f}' for z in np.array_split(c,7))
    print(f"{i:2} {l['text'][:42]:42} slot {l['t1']-l['t0']:.2f} got {d:.2f} speed {sp} pitch {2**(np.median(F)/12):.0f}Hz range {np.percentile(F,92)-np.percentile(F,8):.1f}st {info}",flush=True)
sf.write(wd+'/vo_f.wav',buf/np.abs(buf).max()*.85,SR)
