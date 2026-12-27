// node render.cjs still <outdir> t1 t2 ...   |   node render.cjs video <out.mp4> <startFrame> <endFrame>
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const FPS=30,[,,mode,out,...a]=process.argv;let onF;
const srv=http.createServer((q,r)=>{if(q.method==='POST'){const b=[];q.on('data',d=>b.push(d));q.on('end',async()=>{await onF(Buffer.concat(b));r.end()});return}
 const f=path.join(__dirname,path.normalize(decodeURIComponent(q.url.split('?')[0])));fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',f.endsWith('html')?'text/html':f.endsWith('js')?'text/javascript':'font/ttf');r.end(d)})});
srv.listen(0,'127.0.0.1',async()=>{const url='http://127.0.0.1:'+srv.address().port;
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>{console.error(e.message);process.exit(1)});
 await p.goto(url+'/scene.html');await p.evaluate(()=>ready);
 const raw=['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r',''+FPS,'-i','-'];
 if(mode==='still'){for(const t of a){const ff=spawn('ffmpeg',[...raw,'-vf','vflip','-frames:v','1',`${out}/s${t}.png`],{stdio:['pipe','inherit','inherit']});onF=async d=>{ff.stdin.end(d);await new Promise(r=>ff.on('close',r))};const s=Date.now();await p.evaluate(async([t,u])=>{draw(t);await send(0,u)},[+t,url]);console.log(t,Date.now()-s,'ms')}}
 else{const[s,e]=a.map(Number);const ff=spawn('ffmpeg',[...raw,'-vf','vflip,scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','veryfast','-crf','10','-pix_fmt','yuv420p','-threads','1',out],{stdio:['pipe','inherit','inherit']});
  onF=d=>new Promise(r=>ff.stdin.write(d,()=>r()));const t0=Date.now();for(let i=s;i<e;i++){await p.evaluate(async([i,t,u])=>{draw(t);await send(i,u)},[i,i/FPS,url]);if((i-s)%60==59)console.log(i-s+1,'/',e-s,((Date.now()-t0)/(i-s+1)).toFixed(0),'ms/f')}
  ff.stdin.end();await new Promise(r=>ff.on('close',r))}
 await b.close();srv.close()});
