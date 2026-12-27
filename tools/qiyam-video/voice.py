# voice.py <kokoro.onnx> <voices.bin> <outdir> : narration, one wav per phrase + timing.json
import sys,json,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
K=Kokoro(sys.argv[1],sys.argv[2]);out=sys.argv[3];SR=24000
P={'Yusuf':'jˈuːsʊf','Qiyam al-Layl':'kiːjˈɑːm ællˈeɪl','Isha':'ɪʃˈɑː','Fajr':'fˈʌdʒɚ','rakahs':'ɹˈʌkɑːz','Allah':'ɑːlˈɑː'}
# (shot, text, pause after)
L=[(1,"The whole town is asleep.",.25),(1,"But Yusuf is up, for Qiyam al-Layl.",.45),
(2,"It's the best prayer, after the five daily prayers.",.35),(3,"And in the last third of the night, Allah says:",.2),(3,"Who is calling on Me, so I may answer him?",.6),
(4,"When? Any time after Isha, until Fajr.",.2),(4,"The last third is best.",.45),
(5,"How long? Just two rakahs.",.2),(5,"Around five to ten minutes.",.45),
(6,"How often? There's no fixed minimum.",.2),(6,"Try for every night, even if it's short.",.2),(6,"Allah loves steady deeds, even small ones.",.45),
(7,"So tonight? Just two rakahs.",1.3)]
t=.35;T=[];A=[]
for i,(s,x,g) in enumerate(L):
    y=x
    for j,k in enumerate(P):y=y.replace(k,f'zq{j}zq')
    # phonemise the plain stretches, keep Arabic words hand-written
    import re
    ph=''
    for part in re.split(r'(zq\dzq)',y):
        m=re.fullmatch(r'zq(\d)zq',part)
        if m:ph+=list(P.values())[int(m[1])]
        elif part.strip(' .,?:'):
            a=' ' if part[0]==' ' else '';b=' ' if part[-1]==' ' else '';q=K.tokenizer.phonemize(part.strip(),'en-us').strip();ph+=a+q+b
        else:ph+=part
    w,_=K.create(ph.strip(),voice='am_michael',speed=1.1,is_phonemes=True)
    e=np.where(np.abs(w)>.008)[0];w=w[max(0,e[0]-400):e[-1]+1200]
    A.append((t,w));T.append(dict(shot=s,text=x,t0=round(t,3),t1=round(t+len(w)/SR,3)));print(T[-1],ph);t+=len(w)/SR+g
buf=np.zeros(int(t*SR)+1)
for a,w in A:i=int(a*SR);buf[i:i+len(w)]+=w
sf.write(out+'/vo.wav',buf/np.abs(buf).max()*.85,SR);json.dump(dict(dur=round(t,3),lines=T),open(out+'/timing.json','w'),indent=1);print('total',t)
