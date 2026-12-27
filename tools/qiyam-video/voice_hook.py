# voice_hook.py <kokoro.onnx> <voices.bin> <work> : retention-first script. Every line has a window tied to what is on screen
import sys,json,itertools,numpy as np,soundfile as sf,pyworld as pw
from kokoro_onnx import Kokoro
K=Kokoro(sys.argv[1],sys.argv[2]);wd=sys.argv[3];SR=24000;
# (start, latest end, caption, phonemes)   a trailing ? gets a real rising question
L=[(.08,1.97,"What are you sleeping through every single night?","wˌʌt ɑɹ ju slˈipɪŋ θɹˌu, ˈɛvəɹi sˈɪŋɡᵊl nˈIt?"),
(2.10,2.98,"Yusuf found out.","jˈusəf fˌWnd ˈWt."),(3.05,4.38,"And now, he gets up for it.","ænd nˈW, hi ɡˌɛts ˈʌp fɔɹ ɪt!"),
(4.52,6.42,"It's the best prayer after your daily five.","ɪts ðə bˈɛst pɹˈɛɹ, ˈæftəɹ jʊɹ dˈAli fˈIv."),(6.50,7.48,"And it gets better...","ænd ɪt ɡˌɛts bˈɛɾəɹ…"),
(7.60,9.44,"In the last third of the night, Allah asks:","ɪn ðə lˈæst θˈɜɹd ʌv ðə nˈIt, ɑlˈɑ ˈæsks:"),(9.58,11.96,"Who is calling upon Me, that I may answer him?","hˌu ɪz kˈɔlɪŋ əpˌɑn mˈi, ðæt ˌI mˌA ˈænsəɹ hˌɪm?"),(12.02,12.98,"What would you ask for?","wˌʌt wʊd jˈu ˈæsk fɔɹ?"),
(13.06,13.66,"So, when?","sˌO wˈɛn?"),(13.74,15.52,"Any time after Isha, until Fajr.","ˈɛni tˈIm ˈæftəɹ ɪʃˈɑ, əntˈɪl fˈʌʤəɹ."),(15.62,16.42,"But the last third?","bˌʌt ðə lˈæst θˈɜɹd?"),(16.46,17.14,"That's golden!","ðˌæts ɡˈOldᵊn!"),
(17.28,18.26,"Think it takes hours?","θˈɪŋk ɪt tˌAks ˈWəɹz?"),(18.34,19.36,"Nope! Two rak'ahs.","nˈOp! tˈu ɹˈʌkɑz."),(19.42,20.92,"Five to ten minutes. That's it!","fˈIv tə tˈɛn mˈɪnəts. ðˌæts ˈɪt!"),
(21.12,21.92,"And how often?","ænd hˌW ˈɔfᵊn?"),(21.98,23.38,"There's no fixed minimum.","ðˌɛɹz nˈO fˈɪkst mˈɪnəməm."),(23.46,25.92,"Start with one night. Then another. Then another!","stˈɑɹt wɪð wˈʌn nˈIt. ðˌɛn ənˈʌðəɹ. ðˌɛn ənˈʌðəɹ!"),(25.98,28.82,"Allah loves most the deeds you keep doing, even if they're small.","ɑlˈɑ lˈʌvz mˈOst, ðə dˈidz ju kˈip dˈuɪŋ, ˈivən ɪf ðɛɹ smˈɔl."),
(28.96,30.56,"So tonight, just two rak'ahs.","sˌO tənˈIt, ʤˈʌst tˈu ɹˈʌkɑz."),(30.64,31.86,"What will you ask for?","wˌʌt wɪl jˈu ˈæsk fɔɹ?")]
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
cuts=json.load(open(sys.argv[4]));buf=np.zeros(int(cuts[-1]/24*SR)+SR);out=[]
for a,e,cap,ph in L:
    Qn=ph.endswith('?');best=None;W=e-a
    for m,row in((0,None),(.35,None),(0,90),(.6,60)):
        lo=None
        for sp in(.95,1.0,1.05,1.1,1.15,1.2,1.26,1.33,1.4):
            w=young(gen(ph,m,row,sp))
            if len(w)/SR<=W:lo=(w,sp);break
        if lo is None:continue
        w,sp=lo;F=st(f0(w)[0]);sd=np.percentile(F,92)-np.percentile(F,8);r=rise(w) if Qn else 0
        sc=min(sd,12)-14*max(0,sp-1.1)+(1.2*min(r,4) if Qn else 0)
        if best is None or sc>best[0]:best=(sc,w,sp,m,row,sd,r)
    if best is None:raise SystemExit('does not fit: '+cap)
    _,w,sp,m,row,sd,r=best
    if Qn and r<2.5:w=qlift(w,4.2,min(.32,len(w)/SR*.45))
    F=f0(w)[0];F=12*np.log2(F[F>0]/200);n=240;w=w/np.sqrt((w[np.abs(w)>.01]**2).mean())*.12;w[:n]*=np.linspace(0,1,n);w[-n:]*=np.linspace(1,0,n);p=int(a*SR);buf[p:p+len(w)]+=w;d=len(w)/SR
    out.append(dict(text=cap,t0=a,t1=round(a+d-.04,3)));print(f"{a:5.2f} win {W:.2f} got {d:.2f} sp {sp} mix {m} row {row} range {sd:.1f} "+('Q '+' '.join(f'{np.median(z):+.0f}' for z in np.array_split(F[-34:],6)) if Qn else '')+' '+cap,flush=True)
sf.write(wd+'/vo_hook.wav',buf/np.abs(buf).max()*.85,SR);json.dump(dict(dur=cuts[-1]/24,quote=9.58,lines=out),open(wd+'/timing.json','w'),indent=1)
