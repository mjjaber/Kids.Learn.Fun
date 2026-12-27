// Deterministic renderer: draw(t) paints the frame at time t (seconds).
const W=1080,H=1920,HZ=1560,N=100;
const BEAT=1.68,T0=3.0,DUR=179,TLAST=T0+(N-1)*BEAT;   // count n lands at T0+(n-1)*BEAT
const tc=n=>T0+(n-1)*BEAT;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,x)=>a+(b-a)*x;
const hash=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)};
const cv=document.getElementById('c'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});
gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');

const HEAD=`#version 300 es
precision highp float;out vec4 o;const float W=1080.,H=1920.,HZ=1560.,TAU=6.2831853,DUR=${DUR.toFixed(2)};
uniform float t,D;uniform vec2 res;
#define PX vec2(gl_FragCoord.x/res.x*W,H-gl_FragCoord.y/res.y*H)
vec4 at(sampler2D s,vec2 p){return texture(s,vec2(p.x/W,1.-p.y/H));}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
mat2 R2=mat2(.8,.6,-.6,.8);
float fbm(vec2 p,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*ns(p);p=R2*p*2.03+7.1;a*=.5;}return s;}
float W0(float w){return floor(w*DUR/TAU+.5)*TAU/DUR*t;} // loop-safe phase
`;
const VS=`#version 300 es
in vec2 a;uniform vec4 box;void main(){vec2 p=mix(box.xy,box.zw,a);gl_Position=vec4(p.x/540.-1.,1.-p.y/960.,0,1);}`;
function prog(fs,vs=VS){const p=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,vs===VS?HEAD+fs:fs]]){const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h)+'\n'+fs.slice(0,200));gl.attachShader(p,h)}
 gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const f=gl.getActiveUniform(p,i);u[f.name]=[gl.getUniformLocation(p,f.name),f.type]}return{p,u}}
const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
const vq=gl.createVertexArray();gl.bindVertexArray(vq);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
function tex(w,h,f=gl.RGBA16F){const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texStorage2D(gl.TEXTURE_2D,1,f,w,h);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);x.w=w;x.h=h;return x}
function fbo(w,h){const x=tex(w,h),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);return{f,x,w,h}}
let G={},dst=null;
function to(d){dst=d;gl.bindFramebuffer(gl.FRAMEBUFFER,d?d.f:null);gl.viewport(0,0,d?d.w:W,d?d.h:H)}
function setU(P,U){gl.useProgram(P.p);let k=0;const all={...G,res:[dst?dst.w:W,dst?dst.h:H],...U};for(const n in P.u){const[l,ty]=P.u[n],v=all[n];if(v===undefined)throw Error('uniform '+n);
 if(ty===gl.SAMPLER_2D){gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(l,k++)}else if(ty===gl.FLOAT)gl.uniform1f(l,v);else gl['uniform'+v.length+'fv'](l,v)}}
function run(P,U={},box=[0,0,W,H]){setU(P,{box,...U});gl.bindVertexArray(vq);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}

const pNeb=prog(`void main(){vec2 p=PX/W;vec2 dr=vec2(cos(TAU*t/DUR),sin(TAU*t/DUR))*.55;
 vec2 q=p*2.1;vec2 w=vec2(fbm(q+dr,4),fbm(q*1.1+4.7-dr.yx,4));
 float a=fbm(q*.85+w*1.35+dr*.6,6),b=fbm(q-w*1.1+9.2-dr*.5,5);
 float band=dot(p-vec2(.5,.52),normalize(vec2(.55,.83)));float mw=exp(-pow((band+(w.x-.5)*.35)*3.4,2.));
 vec3 navy=mix(vec3(.007,.014,.032),vec3(.022,.026,.075),D),teal=vec3(.035,.20,.235),rust=mix(vec3(.36,.125,.055),vec3(.55,.19,.13),D),vio=vec3(.17,.07,.24);
 vec3 c=navy+teal*smoothstep(.44,.80,b)*1.0+vio*smoothstep(.5,.8,1.-a)*.45*(.6+D);
 c+=rust*mw*smoothstep(.36,.72,a)*1.15;c+=vec3(.5,.34,.24)*mw*pow(smoothstep(.45,.8,a),3.)*.8;
 c*=mix(.42,1.,smoothstep(.27,.55,fbm(q*2.+w*3.+dr,5)));
 float y=PX.y/HZ;c+=mix(vec3(.03,.045,.06),vec3(.36,.15,.17),D)*pow(y,3.5)*.8+vec3(.75,.32,.10)*D*pow(y,9.)*.7;
 c*=mix(.30,.36,D);c+=vec3(.0015,.003,.007);o=vec4(c,mw);}`);
const pStar=prog(`void main(){vec2 p=PX;vec3 c=vec3(0);float ph=0.,m=0.;
 float band=dot(p/W-vec2(.5,.52),normalize(vec2(.55,.83)));float mw=exp(-pow(band*3.6+(fbm(p/250.,4)-.5)*1.4,2.));
 for(int L=0;L<4;L++){float s=L==0?9.:L==1?21.:L==2?52.:150.;vec2 g=p/s,i=floor(g);float r=h1(i+float(L)*71.);
  float th=L==0?mix(.93,.42,mw):L==1?mix(.88,.62,mw):L==2?.78:.74;if(r<th)continue;
  vec2 cc=(i+.2+.6*vec2(h1(i+3.3+float(L)),h1(i+8.1+float(L))))*s;vec2 d=p-cc;float b=pow(h1(i+5.7),L==0?3.:2.);
  float R=L==0?.62:L==1?.85:L==2?1.2:1.7;float e=exp(-dot(d,d)/(R*R))*(L==0?.35:L==1?.7:L==2?1.3:2.6)*(.15+b);
  if(L==3)e+=(exp(-abs(d.x)/9.-abs(d.y)*1.6)+exp(-abs(d.y)/9.-abs(d.x)*1.6))*.45*b;
  vec3 tint=mix(vec3(1.,.74,.55),vec3(.68,.88,1.),h1(i+1.9));c+=e*tint;if(e>m){m=e;ph=h1(i+2.2);}}
 o=vec4(c,ph);}`);
const pSky=prog(`uniform sampler2D neb,star,sil;uniform vec4 met;uniform vec2 sun;
 void planet(inout vec3 c,vec2 p,vec2 cc,float r,vec3 col,float ring){vec2 d=p-cc;float l=length(d);
  vec2 rd=mat2(.94,.34,-.34,.94)*d;float re=length(rd*vec2(1.,3.6))/r;float rm=ring*smoothstep(1.45,1.55,re)*smoothstep(2.35,2.2,re)*(.6+.4*sin(re*22.));
  if(rm>0.&&rd.y<0.)c=mix(c,col*.75+vec3(.12),rm*.65);
  if(l<r+1.){vec2 q=d/r;float z=sqrt(max(0.,1.-dot(q,q)));vec3 n=vec3(q,z);vec3 L=normalize(vec3((sun-cc)/220.,.55));float df=smoothstep(-.15,1.,dot(n,L));
   float bd=.75+.35*sin(rd.y/r*9.+ns(rd/r*3.)*3.);vec3 s=col*bd*(df*1.5+.05)+col*pow(1.-z,3.)*df;c=mix(c,s,smoothstep(r+.8,r-.8,l));}
  if(rm>0.&&rd.y>=0.)c=mix(c,col*.75+vec3(.12),rm*.65);}
 void main(){vec2 p=PX;if(p.y>HZ+130.){o=vec4(.004,.004,.006,1);return;}vec4 nb=at(neb,p);vec3 c=nb.rgb;vec4 s=at(star,p);
 float tw=.72+.38*sin(W0(1.3+s.a*1.6)+s.a*60.);c+=s.rgb*tw*mix(1.,.55,D*smoothstep(700.,1500.,p.y))*smoothstep(HZ+20.,HZ-420.,p.y);
 // aurora veils, breathing slowly
 float ax=p.x/W;float av=0.;for(int i=0;i<2;i++){float f=float(i);float y0=1010.+f*190.+90.*sin(ax*4.+W0(.16)+f*2.)+45.*sin(ax*9.-W0(.23)+f);float dd=(y0-p.y);
  av+=smoothstep(-24.,18.,dd)*exp(-max(dd,0.)/(190.+60.*f))*(.5+.5*ns(vec2(p.x/26.+f*9.+sin(W0(.2))*2.,f+W0(.1))));}
 c+=av*mix(vec3(.007,.050,.048),vec3(.05,.022,.045),D)*(.55+.45*sin(ax*3.14))*.75;
 // rising sun
 vec2 d=p-sun;float l=length(d),an=atan(d.y,d.x);float up=.42+.58*D;
 vec3 sc=mix(vec3(1.,.30,.08),vec3(1.,.55,.20),D);
 float ray=l>1100.?.8:.55+.45*ns(vec2(an*7.+sin(W0(.05))*2.,W0(.08)))+.35*ns(vec2(an*17.-sin(W0(.07))*2.,3.));
 c+=sc*up*(exp(-l/85.)*.50+ray*exp(-l/230.)*.20+exp(-l/520.)*.055);
 c=mix(c,mix(vec3(1.5,.42,.10),vec3(1.7,.80,.27),D)*(1.-.35*l/112.),smoothstep(113.,110.,l));
 // orbits + planets (the lake completes the ellipses)
 for(int i=0;i<4;i++){float f=float(i),R=250.+f*125.+f*f*7.;vec2 e=vec2(R,R*.27);vec2 dd=p-vec2(540.,HZ-8.);float k=length(dd/e);float w=fwidth(k);
  c+=vec3(1.,.72,.5)*smoothstep(w*1.4,0.,abs(k-1.))*.12*(.5+.5*D);
  float a=2.1+f*1.75+TAU*t/DUR*(i==0?3.:i==1?2.:1.);vec2 cc=vec2(540.,HZ-8.)+e*vec2(cos(a),sin(a));
  if(sin(a)<.12)planet(c,p,cc,i==0?10.:i==1?17.:i==2?25.:14.,i==0?vec3(.8,.55,.4):i==1?vec3(.32,.66,.68):i==2?vec3(.85,.52,.33):vec3(.4,.5,.75),i==2?1.:0.);}
 // meteor: met.xy head, zw tail vector, D-independent
 if(met.z!=0.){vec2 v=met.zw;float u=clamp(dot(p-met.xy,v)/dot(v,v),0.,1.);float q=length(p-met.xy-v*u);c+=vec3(.9,.95,1.)*exp(-q*q/(2.5*(1.2-u)))*pow(1.-u,2.)*1.8;}
 // layered hills, skyline, mist
 vec4 m=at(sil,p);vec3 far=mix(vec3(.010,.018,.027),vec3(.10,.040,.042),D)+sc*up*.10*exp(-l/300.);
 c=mix(c,far,m.g*.85);
 float fog=p.y<1340.?0.:fbm(vec2(p.x/210.+sin(W0(.05))*2.2,p.y/70.),4);float fy=exp(-pow((p.y-(HZ-28.))/52.,2.));
 c+=mix(vec3(.012,.026,.032),vec3(.16,.065,.040),D)*fog*fy*.6;
 c=mix(c,mix(vec3(.002,.004,.007),vec3(.012,.005,.008),D),m.r);c+=vec3(1.5,.75,.25)*m.b;
 c+=mix(vec3(.010,.022,.026),vec3(.14,.055,.030),D)*smoothstep(.35,.8,fog)*exp(-abs(p.y-HZ+4.)/16.)*.6;
 o=vec4(c,1);}`);
const pWater=prog(`uniform sampler2D sky;uniform vec2 sun;uniform float pulse;void main(){vec2 p=PX;if(p.y<HZ){o=texture(sky,gl_FragCoord.xy/res);return;}
 float d=(p.y-HZ)/(H-HZ),z=1./(d+.045);vec2 w=vec2((p.x-540.)/W*z*2.6,z*3.2);
 float n1=ns(w*vec2(1.6,1.)+vec2(W0(.5)*.0+sin(W0(.22))*1.4,sin(W0(.12))*7.))-.5,n2=ns(w*vec2(4.,2.3)+vec2(sin(W0(.3))*1.6,-cos(W0(.17))*6.))-.5;
 float wv=n1*.65+n2*.35;float amp=d*78.+3.;
 float rd=length(vec2((p.x-540.)/W*z*1.2,z*.55-1.2));float rp=sin((rd-pulse*2.4)*11.)*exp(-abs(rd-pulse*2.4)*3.)*exp(-pulse*1.7);wv+=rp*.28;
 vec3 c=vec3(0);for(int i=0;i<5;i++){float k=float(i)/4.-.5;float my=HZ-(p.y-HZ)*1.05-wv*amp*2.6-k*amp*.9;c+=at(sky,vec2(p.x+wv*amp*.75+k*wv*14.,min(my,HZ-1.))).rgb;}
 c*=.2;float fr=mix(.92,.42,smoothstep(0.,.9,d));c=c*fr+mix(vec3(.002,.010,.014),vec3(.03,.012,.02),D)*d;
 vec2 gw=vec2((p.x-540.)/W*z*9.,z*13.);gw.x+=ns(gw*.7)*1.6;float g1=ns(gw*vec2(1.,1.3)+vec2(sin(W0(.4))*1.5,cos(W0(.21))*7.)),g2=ns(R2*gw*1.7+vec2(cos(W0(.33))*1.5,sin(W0(.19))*7.));float gl=pow(smoothstep(.36,.8,g1*g2*1.35),1.5)*smoothstep(1.05,.25,d)*exp(-pow((p.x-540.)/(90.+260.*d),2.));
 c+=mix(vec3(1.,.4,.13),vec3(1.,.66,.32),D)*gl*(.55+.6*D);
 c+=mix(vec3(.02,.03,.03),vec3(.18,.08,.04),D)*exp(-d*70.)*.6;o=vec4(c,1);}`);
const pBead=prog(`uniform sampler2D sky;uniform vec3 b;uniform float lit,roll,kind,flash,seed;
 void main(){vec2 q=(PX-b.xy)/b.z;float l=length(q);float aa=1.6/b.z;
 vec3 warm=vec3(1.,.42,.11),cool=vec3(.12,.46,.52);
 if(l>1.){float halo=exp(-(l-1.)*3.6)*(lit*.075+flash*.28);o=vec4(mix(cool,warm,lit)*halo*smoothstep(2.,1.5,l),0.);if(l>1.+aa)return;}
 vec4 ho=l>1.?o:vec4(0);
 float z=sqrt(max(0.,1.-min(1.,l*l)));vec3 n=vec3(q,z);
 vec3 ref=at(sky,vec2(540.-q.x*420.*(.4+l*l),1330.-q.y*330.*(.4+l*l))).rgb;
 vec3 R=reflect(vec3(0,0,-1),n);vec3 rf=at(sky,vec2(540.+R.x*700.,900.+R.y*640.)).rgb;float fr=.05+.95*pow(1.-z,3.2);
 vec3 tint=mix(mix(cool,vec3(1.,.55,.24),lit*.9),vec3(1.,.36,.10),kind);
 float cr=cos(roll),sr=sin(roll);vec3 em=vec3(0);float tr=1.;
 for(int i=0;i<7;i++){float zz=mix(z,-z,(float(i)+.5)/7.);vec3 s=vec3(q*.96,zz);s.xz=mat2(cr,sr,-sr,cr)*s.xz;float r=length(s);
  float tw=r*2.6+seed;s.xy=mat2(cos(tw),sin(tw),-sin(tw),cos(tw))*s.xy;
  float dn=n3(s*3.1+seed*7.);dn=dn*.65+n3(s*6.6+seed*3.)*.35;float v=smoothstep(.46,.74,dn)*smoothstep(1.,.55,r);
  float core=exp(-r*r*9.);
  vec3 e=mix(cool*.75,mix(vec3(.95,.24,.04),vec3(1.,.58,.20),dn),max(lit,kind))*v*(.40+.35*lit+.35*kind);
  e+=mix(cool*.35,vec3(1.,.52,.17)*1.5,lit)*core*(.55+flash*2.6);
  em+=e*tr*.30;tr*=1.-v*.22;}
 vec3 L=normalize(vec3(-.45,-.72,.55));float df=max(0.,dot(n,L));
 vec3 c=ref*tint*2.2*(.35+.65*z)+tint*(.045+.30*pow(df,1.4)+.10*kind)*(1.-.25*lit)+em;
 // light gathers on the side opposite the key, as in real glass
 c+=tint*pow(max(0.,dot(n,normalize(vec3(.42,.70,.42)))),5.)*.65;
 c+=rf*fr*1.6+vec3(.55,.75,.8)*fr*.16*smoothstep(.6,-.8,q.y)+vec3(1.,.45,.16)*fr*.42*smoothstep(-.1,.9,q.y)*(.4+D);
 vec2 hl=q-vec2(-.34,-.47);hl=mat2(.82,-.57,.57,.82)*hl;c+=vec3(1.,.98,.94)*smoothstep(1.,.15,length(hl/vec2(.25,.135)))*.95;
 c+=vec3(1.)*exp(-dot(q-vec2(.40,.52),q-vec2(.40,.52))*150.)*.45;
 c*=1.-.30*smoothstep(.8,1.,l)*(1.-fr*.5);c+=warm*flash*.18*z;
 float a=smoothstep(1.+aa*.5,1.-aa*.5,l);o=vec4(c*a+ho.rgb*(1.-a),a);}`);
const pLine=prog(`uniform vec4 seg;void main(){vec2 v=seg.zw-seg.xy;float u=clamp(dot(PX-seg.xy,v)/dot(v,v),0.,1.);float d=length(PX-seg.xy-v*u);float a=smoothstep(2.6,1.2,d);o=vec4(mix(vec3(.55,.38,.22),vec3(.95,.75,.5),smoothstep(1.,-1.,PX.y-seg.y))*a,a)*.9;}`);
const pTas=prog(`uniform vec3 b;uniform float sway;void main(){vec2 p=(PX-b.xy)/b.z;float y=p.y-1.02;o=vec4(0);if(y<0.)return;
 float sx=p.x-sway*y*y*.16;float c=0.;vec3 col=vec3(0);
 // gold cap + knot
 float w=y<.42?.20+.05*sin(y*22.):0.;if(y<.42&&abs(sx)<w){float n=sx/w;col=vec3(1.,.62,.24)*(.18+1.0*pow(max(0.,1.-abs(n+.3)),2.))+vec3(1.,.9,.6)*pow(max(0.,1.-abs(n+.35)*2.4),4.)*.6;c=smoothstep(1.,.9,abs(n));}
 else if(y>=.42&&y<1.97){float k=(y-.42)/1.55;float ww=mix(.19,.44,pow(k,.65));float n=sx/ww;if(abs(n)<1.){float st=n*11.+.35*sin(y*3.+n*8.);float f=.5+.5*cos(st*6.283);float len=.90+.1*h1(vec2(floor(st),4.));
  col=mix(vec3(.55,.13,.03),vec3(1.,.42,.13),f)*(.38+.75*(1.-n*n))*(1.15-.45*k);c=smoothstep(len,len-.03,k)*(.55+.45*f)*smoothstep(1.,.93,abs(n));}}
 o=vec4(col*c,c);}`);
// glow points (motes, flying lights, arch)
const pPt=prog(`#version 300 es
precision highp float;in vec4 v;in float vh;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float l=length(d);float g=exp(-l*l*7.)*.45+exp(-l*l*60.)*1.6;g+=vh*(exp(-abs(d.x)*7.-abs(d.y)*46.)+exp(-abs(d.y)*7.-abs(d.x)*46.))*.8;g*=smoothstep(1.,.7,l);o=vec4(v.rgb*v.a*g,0);}`,
`#version 300 es
layout(location=0)in vec4 a;layout(location=1)in vec4 c;out vec4 v;out float vh;void main(){v=c;vh=a.w;gl_Position=vec4(a.x/540.-1.,1.-a.y/960.,0,1);gl_PointSize=a.z;}`);
const pBuf=gl.createBuffer(),vp=gl.createVertexArray();gl.bindVertexArray(vp);gl.bindBuffer(gl.ARRAY_BUFFER,pBuf);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}
const pRing=prog(`uniform vec4 b;void main(){vec2 d=PX-b.xy;float l=length(d);float q=b.z;float e=exp(-pow((l-q)/2.6,2.))*.8+exp(-pow((l-q)/16.,2.))*.28*step(l,q+40.);o=vec4(vec3(1.,.66,.36)*e*b.w,0);}`);
const pDown=prog(`uniform sampler2D s;uniform float th;void main(){vec2 u=gl_FragCoord.xy/res,e=.5/res;vec3 c=vec3(0);for(int i=0;i<4;i++)c+=texture(s,u+e*vec2(i%2==0?-1.:1.,i<2?-1.:1.)).rgb*.25;float m=max(c.r,max(c.g,c.b));c=min(c,vec3(5.));o=vec4(c*smoothstep(th,th+.7,m),1);}`);
const pBlur=prog(`uniform sampler2D s;uniform vec2 dir;void main(){vec2 u=gl_FragCoord.xy/res;vec3 c=vec3(0);float w=0.;for(int i=-7;i<=7;i++){float g=exp(-float(i*i)/18.);c+=texture(s,u+dir*float(i)/res).rgb*g;w+=g;}o=vec4(c/w,1);}`);
const pFin=prog(`uniform sampler2D s,b1,b2,txt,glow,dyn;uniform float beat,sweep,glowUp;
 void main(){vec2 u=gl_FragCoord.xy/res,p=PX;vec3 c=texture(s,u).rgb;
 float sh=exp(-pow((p.x-540.)/330.,2.)-pow((p.y-520.)/230.,2.));c*=1.-.45*sh;
 c+=texture(b1,u).rgb*.24+texture(b2,u).rgb*.26;
 vec4 T=at(txt,p),g=at(glow,p);float sw=exp(-pow((p.x-sweep+ (p.y-450.)*.25)/85.,2.));
 vec3 gc=mix(vec3(.36,.72,.80),vec3(1.,.62,.30),.35+.65*glowUp);
 c+=gc*g.a*(.07+.24*beat+.05*glowUp);
 c=c*vec3(1.02,1.,.99);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
 c*=1.-.32*pow(length((p-vec2(540.,900.))/vec2(900.,1350.)),2.4);
 vec3 tc=T.rgb/max(T.a,1e-3);tc=mix(tc,vec3(1.,.86,.66),sw*.75*step(p.y,622.));c=mix(c,tc,T.a);
 if(p.y>880.&&p.y<1400.){vec4 d=texture(dyn,vec2(p.x/W,1.-(p.y-880.)/520.));c=c*(1.-d.a)+d.rgb;}
 c+=(h1(gl_FragCoord.xy)+h1(gl_FragCoord.yx+37.)-1.)/255.*1.1;o=vec4(c,1);}`);

const FN=fbo(540,960),FS=fbo(W,H),FK=fbo(W,H),FM=fbo(W,H),SM=fbo(270,480),A1=fbo(270,480),A2=fbo(270,480),B1=fbo(68,120),B2=fbo(68,120);
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})};
function up(x,c){gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.bindTexture(gl.TEXTURE_2D,x);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,c)}
const tTxt=tex(W,H,gl.RGBA8),tGl=tex(W,H,gl.RGBA8),tSil=tex(W,H,gl.RGBA8),tDyn=tex(W,520,gl.RGBA8),dy=mk(W,520);

function silhouette(){const c=mk(W,H);c.globalCompositeOperation='lighter';c.fillStyle='#000';c.fillRect(0,0,W,H);
 const ridge=(col,base,amp,s,dip)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,HZ);for(let x=0;x<=W;x+=2){let y=0;for(let o=0;o<6;o++)y+=Math.sin(x/(190/(1.9**o))+s*(o+1)*3.7)/(1.75**o);const e=Math.abs(x-540)/540;c.lineTo(x,HZ-Math.max(1,(base+amp*y)*(dip+(1-dip)*e**1.3)))}c.lineTo(W,HZ);c.fill()};
 ridge('#0f0',92,20,1.3,.35);ridge('#f00',30,10,2.6,.25);
 c.fillStyle='#f00';const X=540,b=HZ+1;const rect=(x,y,w,h)=>c.fillRect(X+x-w/2,b-y-h,w,h);
 const dome=(x,y,r,k=1.12)=>{c.beginPath();c.moveTo(X+x-r,b-y);c.bezierCurveTo(X+x-r*1.18,b-y-r*.75*k,X+x-r*.35,b-y-r*1.05*k,X+x,b-y-r*1.42*k);c.bezierCurveTo(X+x+r*.35,b-y-r*1.05*k,X+x+r*1.18,b-y-r*.75*k,X+x+r,b-y);c.fill();return b-y-r*1.42*k};
 const moon=(x,y,s)=>{c.fillRect(X+x-1,y-s*1.2,2,s*1.4);c.lineWidth=s*.24;c.strokeStyle='#f00';c.beginPath();c.arc(X+x,y-s*1.9,s*.55,-.9,Math.PI+.9);c.stroke()};
 rect(0,0,330,34);rect(0,34,170,20);rect(0,54,92,14);moon(0,dome(0,66,48),11);
 for(const s of[-1,1]){rect(s*66,50,34,8);dome(s*66,56,19);dome(s*112,33,20);dome(s*147,33,12);
  for(const[q,h,w]of[[182,142,11],[104,118,8]]){rect(s*q,0,w,h);rect(s*q,h*.62,w+8,4);rect(s*q,h*.86,w+7,4);c.beginPath();c.moveTo(X+s*q-w/2-1,b-h);c.lineTo(X+s*q,b-h-26);c.lineTo(X+s*q+w/2+1,b-h);c.fill();moon(s*q,b-h-24,5)}}
 c.fillStyle='#00f';for(let i=-9;i<=9;i++){if(Math.abs(i)<1)continue;const x=X+i*16.5;c.globalAlpha=.55;c.beginPath();c.arc(x,b-17,2.6,Math.PI,0);c.rect(x-2.6,b-17,5.2,9);c.fill()}
 c.globalAlpha=.9;c.beginPath();c.arc(X,b-20,7,Math.PI,0);c.rect(X-7,b-20,14,20);c.fill();for(let i=-3;i<=3;i++){c.globalAlpha=.5;c.fillRect(X+i*11-1.5,b-63,3,6)}
 up(tSil,c.canvas)}
function texts(){const paint=(c)=>{c.textAlign='center';c.fillStyle='#fff';c.direction='rtl';c.font='158px Amiri';c.fillText('أَسْتَغْفِرُ ٱللَّٰهَ',540,540);c.direction='ltr';
  c.font='62px Marcellus';c.letterSpacing='3px';c.fillText('Astaghfirullah',541,722);c.letterSpacing='.6px';c.font='500 31px Mont';c.fillStyle='rgba(255,255,255,.82)';c.fillText('I seek forgiveness from Allah',540,772);
  let g=c.createLinearGradient(350,0,730,0);g.addColorStop(0,'rgba(255,214,170,0)');g.addColorStop(.5,'rgba(255,214,170,.9)');g.addColorStop(1,'rgba(255,214,170,0)');c.fillStyle=g;c.fillRect(350,644,380,2);c.save();c.translate(540,645);c.rotate(Math.PI/4);c.fillStyle='#ff8a3c';c.fillRect(-8,-8,16,16);c.restore()};
 let c=mk(W,H);c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=18;paint(c);up(tTxt,c.canvas);const s=mk(W,H);paint(s);c=mk(W,H);c.filter='blur(34px)';c.drawImage(s.canvas,0,0);c.filter='blur(12px)';c.globalAlpha=.7;c.drawImage(s.canvas,0,0);up(tGl,c.canvas)}

// strand geometry
function pos(s){const X=150*s/(1+.088*(Math.sqrt(s*s+.25)-.5)),e=1e-2,f=q=>150*q/(1+.088*(Math.sqrt(q*q+.25)-.5));const sp=(f(s+e)-f(s-e))/(2*e);return[540+X,1012-.00047*X*X,sp*.445]}
// arch: 50 slots each side, base -> apex
const arch=(()=>{const P=[];for(let i=0;i<=60;i++)P.push([112,836-i*(836-530)/60]);for(let i=1;i<=240;i++){const u=i/240,v=1-u;P.push([v*v*v*112+3*v*v*u*112+3*v*u*u*400+u*u*u*540,v*v*v*530+3*v*v*u*318+3*v*u*u*276+u*u*u*192])}
 const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const tot=L.at(-1);const at=d=>{let i=1;while(i<L.length-1&&L[i]<d)i++;const u=cl((d-L[i-1])/(L[i]-L[i-1]));return[mix(P[i-1][0],P[i][0],u),mix(P[i-1][1],P[i][1],u)]};return{tot,at}})();
const slot=n=>{const j=Math.ceil(n/2),p=arch.at((j-.5)/50*(arch.tot-14));return n%2?p:[W-p[0],p[1]]};
const FLY=1.5;

function progress(t){ // strand position with a soft settle on each count
 const mv=(a,b)=>{const x=cl((t-a)/(b-a));return x*x*x*(x*(x*6-15)+10)};
 if(t<T0)return mv(T0-.85,T0);if(t>TLAST+.5)return 100+mv(DUR-2.3,DUR-.6);
 const k=Math.floor((t-T0)/BEAT);return 1+k+(k<99?mv(T0+(k+1)*BEAT-.85,T0+(k+1)*BEAT):0)}

function dynText(t,n,beatAge){const c=dy;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,520);c.setTransform(1,0,0,1,0,-880);c.textAlign='center';c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=14;
 const intro=Math.max(1-ss(T0-.9,T0-.3,t),ss(DUR-.8,DUR-.05,t));
 if(intro>0){c.globalAlpha=intro;c.fillStyle='#fff';c.font='50px Marcellus';c.letterSpacing='1px';c.fillText('Say it with every bead',540,1290);c.letterSpacing='.5px';c.font='500 32px Mont';c.fillStyle='#ffc795';c.fillText('Stay for all 100',540,1342)}
 const cn=ss(T0-.4,T0,t)*(1-ss(TLAST+1.1,TLAST+1.7,t));
 if(cn>0){c.globalAlpha=cn;const x=540,y=1216,r=88,fr=(Math.max(0,n-1)+(n?ss(0,.5,beatAge):0))/100;
  c.shadowBlur=0;c.fillStyle='rgba(6,12,20,.55)';c.beginPath();c.arc(x,y,r+6,0,7);c.fill();c.lineWidth=7;c.strokeStyle='rgba(255,255,255,.14)';c.beginPath();c.arc(x,y,r,0,7);c.stroke();
  const a0=-Math.PI/2,a1=a0+fr*Math.PI*2;const g=c.createConicGradient(a0,x,y);g.addColorStop(0,'#79d3d8');g.addColorStop(.5,'#ffb06a');g.addColorStop(1,'#ffe2b0');c.strokeStyle=g;c.lineCap='round';if(fr>0){c.shadowColor='#ffa050';c.shadowBlur=16;c.beginPath();c.arc(x,y,r,a0+.03,a1+.001);c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(x+r*Math.cos(a1),y+r*Math.sin(a1),6.5,0,7);c.fill()}
  c.shadowBlur=0;const pop=1+.16*Math.exp(-beatAge*7)*(n?1:0);c.save();c.translate(x,y+4);c.scale(pop,pop);c.fillStyle='#fff';c.font='700 78px Mont';c.letterSpacing='-2px';c.textBaseline='middle';c.fillText(n,-1,-8);c.restore();c.letterSpacing='1px';c.fillStyle='rgba(255,255,255,.72)';c.font='500 25px Mont';c.fillText('/ 100',x,y+56);c.shadowBlur=14;c.shadowColor='rgba(0,0,0,.6)'}
 for(const[k,s]of[[33,'Keep going'],[50,'Halfway there'],[75,'Nearly there'],[90,'Ten more']]){const a=ss(0,.5,t-tc(k))*(1-ss(2.7,3.3,t-tc(k)));if(a>0){c.globalAlpha=a;c.fillStyle='#ffe0bd';c.font='34px Marcellus';c.letterSpacing='1px';c.fillText(s,540,1349)}}
 if(n&&beatAge<1.1){c.globalAlpha=ss(0,.12,beatAge)*(1-ss(.5,1.1,beatAge));c.fillStyle='#ffa35c';c.font='700 38px Mont';c.letterSpacing='0px';c.fillText('+1',648,932-beatAge*34)}
 const h=ss(TLAST+1.7,TLAST+2.4,t)*(1-ss(DUR-2.6,DUR-2,t));if(h>0){c.globalAlpha=h;c.fillStyle='#fff';c.font='42px Marcellus';c.letterSpacing='.5px';c.fillText('“I seek forgiveness from Allah',540,1262);c.fillText('a hundred times a day.”',540,1311);c.font='500 26px Mont';c.fillStyle='#ffe3c6';c.fillText('Prophet Muhammad (peace be upon him)  ·  Sahih Muslim 2702',540,1351)}
 c.globalAlpha=1;c.shadowBlur=0;up(tDyn,dy.canvas)}

window.draw=t=>{
 const n=t<T0?0:Math.min(100,Math.floor((t-T0)/BEAT+1e-6)+1),age=n?t-tc(n):9,p=progress(t),fin=ss(TLAST,TLAST+2.2,t),out=ss(DUR-3,DUR-.1,t);
 const D=(ss(0,1,cl((t-T0)/(TLAST-T0)))*.82+.18*fin)*(1-out);G={t,D};
 const flash=n?Math.exp(-age*3.2)*ss(0,.06,age):0,sun=[540,HZ+34-125*D];
 gl.disable(gl.BLEND);
 to(FN);run(pNeb);
 let met=[0,0,0,0];for(const[k,x,y]of[[12,900,300],[27,260,240],[41,980,900],[58,700,180],[71,300,860],[86,940,240],[100,860,200]]){const u=(t-tc(k)-.7)/.9;if(u>0&&u<1){const s=x>540?-1:1,q=1-(1-u)**2;met=[x+s*420*q,y+190*q,-s*190*Math.sin(u*Math.PI),-86*Math.sin(u*Math.PI)]}}
 to(FK);run(pSky,{neb:FN.x,star:FS.x,sil:tSil,met,sun});
 to(SM);run(pDown,{s:FK.x,th:-1});to(FM);run(pWater,{sky:FK.x,sun,pulse:age});
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 // points behind beads: arch, flying lights, drifting motes
 const V=[],pt=(x,y,s,h,r,g,b,a)=>{if(a>.002)V.push(x,y,s,h,r,g,b,a)};
 const lift=out;for(let k=1;k<=100;k++){const[x,y]=slot(k),la=t-tc(k)-FLY;const on=ss(-.1,.25,la)*(1-lift);pt(x,y,14,0,.6,.8,.85,.10*(1-on)*(1-.0*lift));
  if(on>0){const pop=Math.exp(-Math.max(0,la)*2.5),tw=.85+.15*Math.sin(t*2+k*1.7),wave=fin*Math.exp(-((((t-TLAST-1.6)*42-Math.ceil(k/2))/7)**2));const ly=y-lift*(120+hash(k)*160);pt(x,ly,30+34*pop+30*wave+8*fin,.5+.5*pop,1,.76,.48,on*(.85*tw+1.6*pop+1.6*wave+.25*fin))}
  const u=(t-tc(k))/FLY;if(u>0&&u<1.25){const side=k%2?-1:1,bx=540+side*(330+60*hash(k)),by=930;for(let i=0;i<26;i++){const q=u-i*.013;if(q<=0||q>=1)continue;const e=q*q*(3-2*q),v=1-e;pt(v*v*540+2*v*e*bx+e*e*x,v*v*1012+2*v*e*by+e*e*y,i?22-i*.6:62,i?0:1,1,.72,.42,(i?.42*(1-i/26):1.7)*ss(0,.12,q))}}}
 // glowing thread joining finished lights
 const thr=cl((t-T0-FLY)/BEAT/2+.2,0,50)/50*(arch.tot-14);if(t>T0+FLY)for(let d=0;d<thr;d+=5){const[x,y]=arch.at(d),a=(.10+.22*fin)*(1-lift);pt(x,y,9,0,1,.66,.38,a);pt(W-x,y,9,0,1,.66,.38,a)}
 if(fin>0){const a=ss(TLAST+1.6,TLAST+2.8,t)*(1-lift);pt(540,188,150,1,1,.8,.5,a*1.3)}
 for(let i=0;i<70;i++){const sp=Math.max(1,Math.round(DUR/(16+hash(i)*22))),u=(hash(i+50)+t*sp/DUR)%1,x=hash(i+9)*W+30*Math.sin(u*9+i),y=1600-u*1500;const big=hash(i+77)>.88;pt(x,y,big?46:11+9*hash(i+3),0,1,.72+.1*hash(i),.48,Math.sin(u*Math.PI)*(big?.10:.30)*(.4+.6*D))}
 if(n)for(let m=Math.max(1,n-1);m<=n;m++){const a=t-tc(m);for(let i=0;i<22;i++){const L=1.1+hash(i+m*31)*1.2,u=a/L;if(u>=1)continue;const an=hash(i*3+m*7)*6.283,r=60+110*hash(i+m)*(1-Math.exp(-u*4));const cx=p-m;const c0=pos(-cx);pt(c0[0]+Math.cos(an)*r,c0[1]+Math.sin(an)*r*.8-u*u*150,10+14*hash(i+5),0,1,.7,.4,(1-u)**1.5*1.1)}}
 const pts=()=>{if(!V.length)return;gl.bindVertexArray(vp);gl.bindBuffer(gl.ARRAY_BUFFER,pBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.DYNAMIC_DRAW);gl.useProgram(pPt.p);gl.drawArrays(gl.POINTS,0,V.length/8)};pts();
 // beads: k=0 and k=101 are the leader bead, which makes the loop seamless
 const press=n?Math.exp(-age*5)*Math.sin(Math.min(age*9,Math.PI))*9:0,B=[];
 for(let k=Math.ceil(p-9);k<=p+9;k++){const s=k-p,b=pos(s);if(b[0]<-150||b[0]>W+150)continue;const lead=k===0||k===101;b[1]+=press*Math.exp(-s*s*.8)+3*Math.sin(t*TAU_(.9)+k*.5);
  const lit=lead?0:k<0?1:k>101?0:ss(-.05,.14,t-tc(k));B.push({k,s,b,lead,lit})}
 for(let i=1;i<B.length;i++){const a=B[i-1].b,b=B[i].b;run(pLine,{seg:[a[0],a[1],b[0],b[1]]},[a[0],Math.min(a[1],b[1])-5,b[0],Math.max(a[1],b[1])+5])}
 for(const q of B)if(q.lead){const r=q.b[2]*1.1;run(pTas,{b:[q.b[0],q.b[1],r],sway:Math.sin(t*TAU_(1.4))*.5+(p%1>0&&p%1<1?Math.sin((p%1)*Math.PI)*1.1:0)},[q.b[0]-r*1.6,q.b[1]+r*.9,q.b[0]+r*1.6,q.b[1]+r*4])}
 B.sort((a,b)=>Math.abs(b.s)-Math.abs(a.s));
 for(const q of B){const f=q.k===n&&!q.lead?flash:0,r=q.b[2]*(q.lead?1.1:1)*(1+.05*f);run(pBead,{sky:SM.x,b:[q.b[0],q.b[1],r],lit:q.lit,roll:-q.s*1.15+t*TAU_(.18),kind:q.lead?1:0,flash:f,seed:hash(((q.k%101)+101)%101)*6},[q.b[0]-r*2,q.b[1]-r*2,q.b[0]+r*2,q.b[1]+r*2])}
 if(n&&age<1.5)for(const dl of[0,.16]){const a=age-dl;if(a>0){const R=66+190*(1-Math.exp(-a*2.4));run(pRing,{b:[540,1012,R,Math.exp(-a*3.2)*(dl?.4:.7)]},[540-R-50,1012-R-50,540+R+50,1012+R+50])}}
 gl.disable(gl.BLEND);
 to(A1);run(pDown,{s:FM.x,th:.45});for(let i=0;i<1;i++){to(A2);run(pBlur,{s:A1.x,dir:[1,0]});to(A1);run(pBlur,{s:A2.x,dir:[0,1]})}
 to(B1);run(pDown,{s:A1.x,th:-1});to(B2);run(pBlur,{s:B1.x,dir:[1,0]});to(B1);run(pBlur,{s:B2.x,dir:[0,1]});
 dynText(t,n,age);
 const beat=n?ss(0,.25,age)*(1-ss(.45,1.45,age)):0;
 to(null);run(pFin,{s:FM.x,b1:A1.x,b2:B1.x,txt:tTxt,glow:tGl,dyn:tDyn,beat:Math.max(beat,fin*(1-out)*.8),sweep:n?mix(1000,60,cl(age/1.25)):-900,glowUp:D});
};
function TAU_(w){return Math.round(w*DUR/6.2831853)*6.2831853/DUR}
window.ready=(async()=>{await Promise.all(['172px Amiri','62px Marcellus','500 31px Mont','700 78px Mont'].map(f=>document.fonts.load(f,'Aأ ﷺ')));silhouette();texts();G={t:0,D:0};to(FS);run(pStar);return true})();
const buf=new Uint8Array(W*H*4);
window.send=async(i,url)=>{gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,buf);await fetch(url+'/f/'+i,{method:'POST',body:buf})};
