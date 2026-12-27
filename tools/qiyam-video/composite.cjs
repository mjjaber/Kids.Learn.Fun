// node composite.cjs <workdir> <framesdir> <audio.wav> <out.mp4> [--still f1 f2..]  : adds titles + captions and encodes
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const [,,wd,fd,au,out,flag,...fr]=process.argv;let onF;const T=JSON.parse(fs.readFileSync(wd+'/timing.json')),cuts=JSON.parse(fs.readFileSync(fd+'/cuts.json'));
const near=f=>{for(let i=f;i>=0;i--){const p=`${fd}/f${String(i).padStart(4,'0')}.png`;if(fs.existsSync(p))return p}throw Error('no frame '+f)};
const srv=http.createServer((q,r)=>{if(q.method==='POST'){const b=[];q.on('data',d=>b.push(d));q.on('end',async()=>{await onF(Buffer.concat(b));r.end()});return}
 const u=q.url;const f=u.startsWith('/frame/')?near(+u.slice(7)):path.join(__dirname,path.normalize(u));fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',f.endsWith('html')?'text/html':f.endsWith('png')?'image/png':'font/ttf');r.end(d)})});
srv.listen(0,'127.0.0.1',async()=>{const url='http://127.0.0.1:'+srv.address().port,b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>{console.error(e.message);process.exit(1)});await p.goto(url+'/overlay.html');await p.evaluate(([t,c])=>init(t,c),[T,cuts]);
 const raw=['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r','24','-i','-'];const go=f=>p.evaluate(async([f,u])=>{await draw(f,u+'/frame/'+f);await send(u)},[f,url]);
 if(flag==='--still'){for(const f of fr){const ff=spawn('ffmpeg',[...raw,'-frames:v','1',`${out}/o${f}.png`],{stdio:['pipe','inherit','inherit']});onF=async d=>{ff.stdin.end(d);await new Promise(r=>ff.on('close',r))};await go(+f)}}
 else{const n=cuts.at(-1);for(let f=0;f<n;f++)if(!fs.existsSync(`${fd}/f${String(f).padStart(4,'0')}.png`))throw Error('missing frame '+f);
  const ff=spawn('ffmpeg',[...raw,'-i',au,'-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','medium','-crf','17','-maxrate','14M','-bufsize','28M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});onF=d=>new Promise(r=>ff.stdin.write(d,()=>r()));for(let f=0;f<n;f++)await go(f);ff.stdin.end();await new Promise(r=>ff.on('close',r))}
 await b.close();srv.close()});
