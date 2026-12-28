"""voice_ar.py <supertonic dir> <work> <cuts.json> <whisper dir> : Arabic narration (Supertonic 3, MIT, runs offline via sherpa-onnx).
Each line has a window tied to what is on screen. Several takes are made; a speech recogniser checks each one, and the liveliest that it understands is kept."""
import difflib,re,sherpa_onnx as s,numpy as np,soundfile as sf,pyworld as pw,sys,json
S,wd,cj,WH=sys.argv[1:5];WH+='/turbo-';S+='/';SID=1;cuts=json.load(open(cj))
T=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(supertonic=s.OfflineTtsSupertonicModelConfig(S+'duration_predictor.int8.onnx',S+'text_encoder.int8.onnx',S+'vector_estimator.int8.onnx',S+'vocoder.int8.onnx',S+'tts.json',S+'unicode_indexer.bin',S+'voice.bin'),num_threads=3)))
R=s.OfflineRecognizer.from_whisper(encoder=WH+'encoder.int8.onnx',decoder=WH+'decoder.int8.onnx',tokens=WH+'tokens.txt',language='ar',num_threads=3)
norm=lambda x:re.sub('[^ء-ي0-9]','',x.replace('ّ','')).translate(str.maketrans('أإآى','اااا'))
def hears(w,sr,cap):x=R.create_stream();x.accept_waveform(sr,np.pad(w,(8000,50000)));R.decode_stream(x);h=x.result.text;return difflib.SequenceMatcher(None,norm(h),norm(cap)).ratio(),h
# (start, latest end, slowest speed, caption, vowelled text for the voice)
L=[(.08,1.96,1.0,"ماذا يفوتك وأنت نائم؟","مَاذَا يَفُوتُكَ وَأَنْتَ نَائِم؟"),
(2.06,3.06,1.05,"يوسف عرف السر!","يُوسُفُ عَرَفَ السِّرّ!"),(3.12,4.64,1.05,"والآن، يقوم من أجله","وَالْآنْ، يَقُومُ مِنْ أَجْلِه."),
(4.70,6.20,1.05,"أفضل صلاة بعد الفريضة","أَفْضَلُ صَلَاةٍ بَعْدَ الْفَرِيضَة."),(6.26,7.40,1.05,"والأجمل من ذلك...","وَالْأَجْمَلُ مِنْ ذَلِكَ..."),
(7.48,9.46,1.1,"في الثلث الأخير، يقول ربنا:","فِي الثُّلُثِ الْأَخِير، يَقُولُ رَبُّنَا:"),(9.60,11.62,.95,"من يدعوني فأستجيب له؟","مَنْ يَدْعُونِي فَأَسْتَجِيبَ لَهُ؟"),(11.74,12.96,1.05,"وأنت، بماذا ستدعو؟","وَأَنْتَ، بِمَاذَا سَتَدْعُو؟"),
(13.02,13.56,.9,"متى؟","مَتَى؟"),(13.62,15.24,1.05,"من بعد العشاء حتى الفجر","مِنْ بَعْدِ الْعِشَاءِ حَتَّى الْفَجْر."),(15.36,17.08,1.05,"والثلث الأخير؟ هو الأفضل!","وَالثُّلُثُ الْأَخِير؟ هُوَ الْأَفْضَل!"),
(17.24,18.24,1.05,"هل تحتاج ساعات؟","هَلْ تَحْتَاجُ سَاعَات؟"),(18.30,19.50,1.05,"لا! ركعتان فقط","لَا، رَكْعَتَانِ فَقَط."),(19.56,21.00,1.05,"خمس دقائق، أو عشر!","خَمْسُ دَقَائِقَ، أَوْ عَشْر!"),
(21.08,21.72,1.0,"وكم مرة؟","وَكَمْ مَرَّة؟"),(21.80,22.98,1.05,"ليس لها حد أدنى","لَيْسَ لَهَا حَدٌّ أَدْنَى."),(23.08,25.46,1.1,"ابدأ بليلة، ثم ليلة، ثم ليلة!","اِبْدَأْ بِلَيْلَة، ثُمَّ لَيْلَة، ثُمَّ لَيْلَة!"),
(25.60,28.80,1.1,"أحب الأعمال إلى الله أدومها وإن قل","أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلّ."),(28.96,30.40,1.05,"الليلة، ركعتان فقط","اللَّيْلَة، رَكْعَتَانِ فَقَط."),(30.50,31.72,1.0,"فبماذا ستدعو؟","فَبِمَاذَا سَتَدْعُو؟")]
def say(t,sp):
    g=s.GenerationConfig();g.sid=SID;g.speed=sp;g.num_steps=12;g.extra={'lang':'ar'};a=T.generate(t,g);w=np.array(a.samples,np.float32);e=np.where(np.abs(w)>.008)[0];return w[max(0,e[0]-500):e[-1]+1200],a.sample_rate
def st(w,sr):f,_=pw.harvest(w.astype(np.float64),sr,f0_floor=90,f0_ceil=480);return 12*np.log2(f[f>0]/200)
SR=44100;buf=np.zeros(int((cuts[-1]/24+1)*SR));out=[]
for a,e,v,cap,ph in L:
    best=None;sp=v;good=0
    for k in range(14):
        w,sr=say(ph,sp);d=len(w)/SR
        if d>e-a+.03:sp=min(1.45,sp*max(1.02,min(1.15,d/(e-a))));continue
        F=st(w,sr)
        if len(F)<20:continue
        end=np.median(F[-9:])-np.median(F);q,h=hears(w,sr,cap);good+=q>.93
        sc=min(np.percentile(F,95)-np.percentile(F,5),13)+(1.3*np.clip(end,-4,7) if ph[-1]=='؟' else 0)-60*max(0,.97-q)-10*max(0,sp-1.25)
        if best is None or sc>best[0]:best=(sc,w,sp,end,q,h)
        if good>=3:break
    if best is None:raise SystemExit('does not fit: '+cap)
    sc,w,sp,end,q,h=best;w=w/np.sqrt((w[np.abs(w)>.01]**2).mean())*.12;n=300;w[:n]*=np.linspace(0,1,n);w[-n:]*=np.linspace(1,0,n);p=int(a*SR);buf[p:p+len(w)]+=w
    d=len(w)/SR;out.append(dict(text=cap,t0=a,t1=round(a+d-.04,3)));print(f"{a:5.2f} win {e-a:.2f} got {d:.2f} speed {sp:.2f} end {end:+.0f} score {sc:.0f} heard {q:.2f} {cap} => {h}",flush=True)
sf.write(wd+'/vo_hook_ar.wav',buf/np.abs(buf).max()*.85,SR);json.dump(dict(dur=cuts[-1]/24,quote=9.60,lang='ar',lines=out),open(wd+'/timing.json','w'),indent=1,ensure_ascii=False)
