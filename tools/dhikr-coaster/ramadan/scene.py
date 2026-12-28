"""Ramadan at sunset: a great mosque on a lagoon, an old town, palms, lanterns and a crescent. Shares its tools with the first ride's scene."""
import bpy,numpy as np,math,random,os,importlib.util
from mathutils import Matrix,Vector
import path as pa
_s=importlib.util.spec_from_file_location('base_scene',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','scene.py'));S=importlib.util.module_from_spec(_s);_s.loader.exec_module(S)
S.words.PHRASES=[("أستغفر","الله")]*5
D=bpy.data;lin,flat,mat,mesh,bake,scatter,NT,fbm,vn,ridge,sst,tdist=S.lin,S.flat,S.mat,S.mesh,S.bake,S.scatter,S.NT,S.fbm,S.vn,S.ridge,S.sst,S.tdist
rg=np.random.default_rng(11);random.seed(11);link=lambda o:bpy.context.scene.collection.objects.link(o)
def dirv(az,el):a,e=math.radians(az),math.radians(el);return Vector((math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e)))
SUN=dirv(4,3.5);MOON=dirv(41,19);MQ=(0,14)      # azimuths clockwise from north
# ---------- haze in the colour of the evening
def _out(s,sh,haze=False):
    if haze:
        d=s.n('ShaderNodeCameraData').outputs['View Distance'];f=s.rng(d,110,2300,0,.80);v=s.n('ShaderNodeVectorMath',{0:s.n('ShaderNodeNewGeometry').outputs['Incoming'],1:tuple(-SUN)},operation='DOT_PRODUCT').outputs['Value']
        sh=s.n('ShaderNodeMixShader',{0:f,1:sh,2:s.n('ShaderNodeEmission',{'Color':s.mix(s.rng(v,-.4,1),lin('#8a6aa8'),lin('#ff9e62')),'Strength':.9}).outputs[0]}).outputs[0]
    s.t.links.new(sh,s.n('ShaderNodeOutputMaterial').inputs[0])
NT.out=_out
def glowmat(name,col,rough=.8,up=.5,z0=2,z1=14,tint='#ffa04a',var=0):
    """a wall lit from below by warm lamps"""
    m,t=mat(name);c=lin(col)
    if var:c=t.n('ShaderNodeHueSaturation',{'Color':c,'Value':t.rng(t.n('ShaderNodeObjectInfo').outputs['Random'],0,1,1-var,1+var)}).outputs[0]
    z=t.n('ShaderNodeSeparateXYZ',{0:t.n('ShaderNodeNewGeometry').outputs['Position']}).outputs[2]
    b=t.n('ShaderNodeBsdfPrincipled',{'Base Color':c,'Roughness':rough,'Specular IOR Level':.2,'Emission Color':t.mix(1.,c,lin(tint),'MULTIPLY'),'Emission Strength':t.rng(z,z0,z1,up,up*.12)});t.out(b.outputs[0],True);return m
# ---------- ground
def H0(x,y):
    r=np.hypot(x,y);w=8*vn(x*.03,y*.03,3);lag=1-np.hypot(x/98,(y+58)/60)+w*.008;isl=1-np.hypot((x-MQ[0])/40,(y-MQ[1])/40);lake=sst(-.02,.16,lag)*(1-sst(-.06,.05,isl))
    land=2.2+1.3*fbm(x*.014,y*.014,4,1)*(1-sst(-.25,.1,isl))+3*sst(90,170,r);h=land*(1-lake)-5*lake
    dune=sst(165,420,r)*(10+46*ridge(x*.0042+3,y*.0042+(x*.0012),3,2));a=np.arctan2(y,x)
    m=sst(900,1700,r)*(60+260*ridge(np.cos(a)*2.6+5,np.sin(a)*2.6+r*.0004,5,7));return h+dune+m
S.H0=H0;H=S.H
one=lambda f,x,y:float(np.ravel(f(np.array([x]),np.array([y])))[0])
GF=lambda x,y:fbm(x*.022,y*.022,4,31)+.16+.36*(1-sst(-60,20,x))   # where the gardens are
POOL=[]   # warm pools of light on the ground: x, y, radius, strength
def land():
    m,t=mat('land');A=t.n('ShaderNodeAttribute',attribute_name='col');c=A.outputs['Color'];c=t.mix(t.rng(t.nz(1.1,2),.3,.7,0,.28),c,t.mix(1.,c,(.45,.38,.36,1),'MULTIPLY'))
    e=t.n('ShaderNodeEmission',{'Color':t.mix(1.,c,lin('#ffa347'),'MULTIPLY'),'Strength':t.n('ShaderNodeAttribute',attribute_name='glow').outputs['Fac']}).outputs[0];t.out(t.n('ShaderNodeAddShader',{0:t.n('ShaderNodeBsdfDiffuse',{'Color':c}).outputs[0],1:e}).outputs[0],True)
    C=lambda h:np.array(lin(h)[:3]);mx=lambda a,b,k:a*(1-k[...,None])+b*k[...,None]
    def colour(X,Y,Z):
        r=np.hypot(X,Y);g=sst(-.10,.25,GF(X,Y))*(1-sst(150,230,r));c=mx(C('#d9a873'),C('#eac08c'),sst(-.4,.4,fbm(X*.05,Y*.05,3,33)));c=mx(c,mx(C('#4d7a2c'),C('#7f9e3c'),sst(-.3,.4,fbm(X*.07,Y*.07,3,8))),g)
        c=mx(c,C('#f0d3a4'),1-sst(.6,1.3,Z));c=mx(c,C('#e9dcc6'),1-sst(33,36,np.hypot(X-MQ[0],Y-MQ[1])));return mx(c,C('#8d5f6e'),sst(900,1500,r))
    def put(o,c,g):
        a=o.data.attributes.new('col','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[c.reshape(-1,3),np.ones(c.size//3)].astype(np.float32).ravel());a=o.data.attributes.new('glow','FLOAT','POINT');a.data.foreach_set('value',g.astype(np.float32).ravel())
    n=481;a=np.linspace(-330,330,n);a=np.sign(a)*(np.abs(a)/330)**1.35*330;X,Y=np.meshgrid(a,a);Z=H(X,Y);G=np.zeros_like(X)
    for x,y,r,s in POOL:
        i0,i1=np.searchsorted(a,(x-3*r,x+3*r));j0,j1=np.searchsorted(a,(y-3*r,y+3*r));q=np.s_[j0:j1,i0:i1];G[q]=np.maximum(G[q],s*np.exp(-((X[q]-x)**2+(Y[q]-y)**2)/(r*r)))
    i=np.arange(n*n).reshape(n,n);put(mesh('near',np.stack([X,Y,Z],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4).tolist(),[m]),colour(X,Y,Z),G)
    na,nr=1100,220;th=np.linspace(0,math.tau,na,endpoint=False);r=315*(2900/315)**np.linspace(0,1,nr);Rr,Th=np.meshgrid(r,th,indexing='ij');X=Rr*np.cos(Th);Y=Rr*np.sin(Th);Z=H0(X,Y)-1.2*(Rr<330);i=np.arange(nr*na).reshape(nr,na);j=np.roll(i,-1,1)
    put(mesh('far',np.stack([X,Y,Z],-1).reshape(-1,3),np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4)[:,::-1].tolist(),[m]),colour(X,Y,Z),X*0)
    m,t=mat('water');h=t.n('ShaderNodeMath',{0:t.nz(.45,2),1:t.n('ShaderNodeMath',{0:t.nz(2.0,1),1:.3},operation='MULTIPLY').outputs[0]},operation='ADD').outputs[0];b=t.n('ShaderNodeBump',{'Strength':.22,'Distance':.4,'Height':h}).outputs[0]
    t.out(t.n('ShaderNodeBsdfPrincipled',{'Base Color':lin('#1d5a78'),'Roughness':.07,'Normal':b,'IOR':1.5,'Specular IOR Level':.8}).outputs[0]);mesh('water',[(-150,-160,0),(150,-160,0),(150,60,0),(-150,60,0)],[(0,1,2,3)],[m])
# ---------- building kit
class B(S.B):
    def arch(s,c,az,w,h,m,th=.12,rect=.55):
        """pointed arch panel; c = middle of the sill, az = direction it faces"""
        q=[(-w/2,0),(w/2,0)]+[(w/2*(1-u*u),h*rect+h*(1-rect)*u) for u in np.linspace(0,1,7)]+[(-w/2*(1-u*u),h*rect+h*(1-rect)*u) for u in np.linspace(1,0,7)[1:]]
        n=(math.cos(az),math.sin(az));e=(-n[1],n[0]);V=[(c[0]+e[0]*x+n[0]*d,c[1]+e[1]*x+n[1]*d,c[2]+z) for d in(0,th) for x,z in q];k=len(q);s.add(V,[tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],m)
    def crescent(s,c,r,m,th=.12,az=0,tilt=0,cut=.80,sh=.34,n=28):
        """crescent opening upwards, in a vertical plane"""
        a0=math.acos(max(-1,min(1,(1+sh*sh-cut*cut)/(2*sh))));a1=math.acos(max(-1,min(1,(1-sh*sh-cut*cut)/(2*sh*cut))));P=[]
        for u in np.linspace(-1,1,n):
            A=math.pi/2+math.pi+u*(math.pi-a0);I=math.pi/2+math.pi+u*(math.pi-a1);P.append(((math.cos(A),math.sin(A)),(cut*math.cos(I),sh+cut*math.sin(I))))
        V=[]
        for d in(-th/2,th/2):
            for o,i in P:
                for x,z in(o,i):x,z=x*math.cos(tilt)-z*math.sin(tilt),x*math.sin(tilt)+z*math.cos(tilt);V.append((c[0]+x*r*math.cos(az)-d*math.sin(az),c[1]+x*r*math.sin(az)+d*math.cos(az),c[2]+z*r))
        F=[];k=2*n
        for i in range(n-1):a=2*i;F+=[(a,a+1,a+3,a+2),(k+a,k+a+2,k+a+3,k+a+1),(a,a+2,k+a+2,k+a),(a+1,k+a+1,k+a+3,a+3)]
        s.add(V,F,m)
    def finial(s,c,k,m):s.lathe([(.10*k,0),(.10*k,.4*k),(.34*k,.75*k),(.08*k,1.1*k),(.20*k,1.35*k),(.06*k,1.6*k),(.05*k,2.0*k)],m,10,c);s.crescent((c[0],c[1],c[2]+2.55*k),.62*k,m,.14*k)
    def dome(s,c,r,h,m,n=40):s.lathe([(r*(math.cos(a)**.92)*(1+.13*math.sin(2*a)),h*(math.sin(a)*.86+.14*(a/(math.pi/2))**5)) for a in np.linspace(0,math.pi/2-.015,20)],m,n,c)
def mosque():
    ms=[glowmat('stone','#f4e3c8',.8,.85,3,30),flat('dome','#138f8c',.28,.1,coat=.5,emit=.10),flat('gold','#ffb83a',.25,1,emit=.35),flat('win','#ffb04a',.5,emit=2.1),glowmat('trim','#fff3dc',.7,1.0,3,34),flat('dome2','#0d6f78',.3,.1,coat=.5,emit=.08)];b=B();rib=lambda i,k:2 if k%5==0 else(1 if (k//5)%2 else 5);Q=[(a*math.pi/2) for a in range(4)]
    b.box((0,0,-1),(58,58,4),4);b.box((0,0,.2),(52,52,2.4),0);b.box((0,0,7),(36,36,12),0);b.box((0,0,13.2),(37.2,37.2,.7),4);b.box((0,0,16),(27,27,6),0);b.box((0,0,19.2),(28,28,.5),4)
    for a in Q:   # arcade, windows, portal
        c,s=math.cos(a),math.sin(a);W=lambda d,e,z:(c*d-s*e,s*d+c*e,z)
        for e in np.linspace(-15.2,15.2,9):
            if abs(e)<4:continue
            b.arch(W(18,e,1.6),a,3.1,7.4,4,.25);b.arch(W(18.2,e,1.6),a,2.3,6.5,3,.14);b.arch(W(18,e,10),a,1.2,2.2,3,.12)
        b.box(W(18.4,0,8.6),(3 if a%math.pi<.1 else 10.5,10.5 if a%math.pi<.1 else 3,14.5),0);b.box(W(18.4,0,16),(3.5 if a%math.pi<.1 else 11,11 if a%math.pi<.1 else 3.5,.6),4);b.arch(W(19.9,0,1.5),a,8.4,13,4,.25);b.arch(W(20.1,0,1.5),a,7.4,12,1,.14);b.arch(W(20.2,0,1.5),a,4.6,8.4,2,.12);b.arch(W(20.3,0,1.5),a,3.9,7.7,3,.12)
        for e in np.linspace(-11,11,7):b.arch(W(13.5,e,14),a,2.1,4.2,3,.15)
        for e in np.arange(-17.5,17.6,1.75):b.arch(W(18.2,e,13.5),a,1.1,1.5,4,.3,.35)
        x,y=(c-s)*13.5,(s+c)*13.5;b.lathe([(4.2,13),(4.2,15.6),(4.5,15.7),(4.5,16.1)],0,32,(x,y,0));b.dome((x,y,16.1),4.3,5.4,rib);b.finial((x,y,21.3),1.1,2);[b.arch((x+4.2*math.cos(q),y+4.2*math.sin(q),13.7),q,.9,1.6,3,.1) for q in np.arange(0,6.2,math.tau/10)]
        x,y=W(26,26,0)[:2];r=1.9;pr=[(2.5,0),(2.5,9),(2.9,9.4),(r,10),(r,24),(3.1,25.4),(3.1,26.6),(2.9,26.6),(2.9,25.8),(1.55,25.8),(1.55,38),(2.6,39.2),(2.6,40.3),(2.4,40.3),(2.4,39.6),(1.15,39.6),(1.15,45.4),(1.45,45.7),(1.5,46.4)]
        b.lathe(pr,lambda i,k:4 if i in(5,6,11,12,1,2) else 0,24,(x,y,0));b.dome((x,y,46.4),1.35,3.6,1,20);b.finial((x,y,49.7),1.0,2)
        for z,rr in((3,2.5),(13,r),(18.5,r),(29,1.55),(33.5,1.55),(41.2,1.15)):[b.arch((x+rr*.985*math.cos(q),y+rr*.985*math.sin(q),z),q,.8,2.8,3,.08) for q in np.arange(0,6.2,math.tau/4)]
        for z,rr in((26.9,3.05),(40.6,2.55)):[b.box((x+rr*math.cos(q),y+rr*math.sin(q),z),(.2,.2,.2),3) for q in np.arange(0,6.2,math.tau/14)]
    b.lathe([(11.2,19),(11.2,23.6),(11.8,23.8),(11.8,24.4)],0,60);[b.arch((11.15*math.cos(q),11.15*math.sin(q),19.9),q,1.5,3.2,3,.16) for q in np.arange(0,6.2,math.tau/20)];b.dome((0,0,24.4),11.3,14.2,rib,60);b.finial((0,0,38.2),2.3,2)
    o=b.obj('mosque',ms);o.modifiers.new('e','EDGE_SPLIT').split_angle=.55;o.location=(*MQ,2.6);o.rotation_euler.z=math.radians(-8);POOL.extend([(MQ[0]+34*math.cos(q),MQ[1]+34*math.sin(q),9,.75) for q in np.arange(0,6.28,.35)])
    P=np.array([(x,y,one(H0,x,y)-.5) for x,y in((-215,150),(190,205),(235,-60),(-250,-120),(60,275),(-90,250),(120,-235),(-125,-195),(-35,-185),(35,-190),(-178,30),(165,130))]);return scatter('mosques',o2(o),P,rg.uniform(0,1.5,len(P)),np.full(len(P),.5))
def o2(o):c=o.copy();c.data=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));c.modifiers.clear();c.location=(0,0,0);c.rotation_euler=(0,0,0);link(c);c.hide_render=True;return c
TOWN=[];CS=[]
def town():
    ms=[None,flat('hwood','#6b3f22',.8),flat('hwin','#ffb24f',.5,emit=1.9),glowmat('htrim','#f2dcb8',.8,.5),flat('hdark','#3a3350',.4),flat('hdome','#1b8a8f',.3,.1,coat=.4,emit=.08),flat('hgold','#ffb83a',.25,1,emit=.3),flat('cloth1','#c43a4a',.8),flat('cloth2','#1f7f86',.8)];T=[]
    for v,col in enumerate(('#e6bd8a','#f1dcc0','#d99f74','#ead0a4','#dcae8c')):
        b=B();boxes=[[(0,0,9,8,7),(1,.6,6.5,6,10.2)],[(0,0,8,8,6.4)],[(0,0,7.5,10,9),(0,-3,7,4,11.6)],[(0,0,10,7.5,5.6),(-2.2,0,5,6.6,9)],[(0,0,7,7,8.2)]][v]
        for n,(x,y,w,l,h) in enumerate(boxes):
            b.box((x,y,h/2-1),(w,l,h+2),0);[b.box((x+sx*(w/2-.15),y,h+.35),(.3,l,.75),3) for sx in(-1,1)];[b.box((x,y+sy*(l/2-.15),h+.35),(w,.3,.75),3) for sy in(-1,1)]
            for a in range(4):
                az=a*math.pi/2;d,e=(w/2,l) if a%2==0 else(l/2,w);z=1.4 if n==0 else boxes[0][4]+.8
                while z<h-1.8:
                    for f in np.linspace(-e/2+1.5,e/2-1.5,max(2,int(e/2.7))):
                        c=(x+math.cos(az)*d-math.sin(az)*f,y+math.sin(az)*d+math.cos(az)*f,z);b.arch(c,az,1.35,2.15,3,.10);b.arch(c,az,.95,1.8,2 if random.random()<.72 else 4,.17)
                    z+=2.9
            if n==0:   # carved balcony, door, awning
                b.box((x+w/2+.55,y+.4,4.9),(1.1,2.5,2.3),1);b.box((x+w/2+.55,y+.4,6.2),(1.3,2.8,.2),1);[b.box((x+w/2+1.12,y+.4+q,4.9),(.06,.26,1.7),2) for q in(-.85,-.28,.28,.85)];b.arch((x-w/2,y,0),math.pi,1.8,3.1,1,.2);b.add([(x-1.7,y-l/2,2.9),(x+1.7,y-l/2,2.9),(x+1.7,y-l/2-1.7,2.2),(x-1.7,y-l/2-1.7,2.2)],[(0,1,2,3)],7+v%2)
        if v in(1,4):h=boxes[0][4];b.lathe([(2.6,h),(2.6,h+1)],0,24);b.dome((0,0,h+1),2.7,3.3,5 if v==1 else 0,28);b.finial((0,0,h+4.2),.6,6)
        ms[0]=glowmat(f'wall{v}',col,.9,.55,2,13);T.append(b.obj(f'houseT{v}',ms,smooth=False))
    def place(cx,cy,sp,n,dm=11.5,gap=11.5):
        t=0
        while n and t<1500:
            t+=1;x,y=cx+random.gauss(0,sp),cy+random.gauss(0,sp);z=one(H,x,y)
            if one(lambda a,b:tdist(a,b)[0],x,y)>dm and z>1.2 and math.hypot(x-MQ[0],y-MQ[1])>50 and all(math.hypot(x-p[0],y-p[1])>gap for p in TOWN):TOWN.append((x,y,z));n-=1
    for a in((112,60,22,16),(35,88,16,9),(100,125,22,12),(0,140,22,13),(-55,72,16,8),(-115,100,20,12),(-135,20,18,8),(125,-10,16,8),(-135,-70,16,7),(60,-130,24,9),(-100,-150,20,8)):place(*a)
    for q in range(16):a=random.uniform(0,6.28);r=random.uniform(170,290);place(r*math.cos(a),r*math.sin(a),20,7)
    p=np.array(TOWN);w=np.arange(len(p))%5
    for v in range(5):q=w==v;scatter(f'house{v}',T[v],p[q],rg.integers(0,4,q.sum())*math.pi/2+rg.normal(0,.15,q.sum()),rg.uniform(.9,1.12,q.sum()))
    POOL.extend((x,y,7.5,.5) for x,y,z in TOWN)
# ---------- lanterns
LC=(('#ffb02e','#ffd98a'),('#18c7c0','#a8fff0'),('#ff4b3e','#ffc07a'),('#9a5cff','#ffd0ff'),('#39c25a','#eaffb0'))
def lanternT(v,k=1):
    """six-sided fanous hanging from its top ring (origin), about 2.6 m tall"""
    b=B();hx=lambda r:[(r,0)];n=6
    ms=[flat('lgold','#e79a2c',.3,1,emit=.22),flat(f'lg{v}',LC[v][0],.4,emit=1.25),flat(f'lh{v}',LC[v][1],.4,emit=1.9)]
    b.crescent((0,0,-.12),.17,0,.05);b.lathe([(.03,-.25),(.03,-.42),(.13,-.5),(.04,-.6),(.30,-.74),(.40,-.92),(.62,-1.02),(.66,-1.08),(.50,-1.10)],0,n);b.lathe([(.50,-1.10),(.62,-1.5)],1,n);b.lathe([(.62,-1.5),(.40,-2.1)],1,n);b.lathe([(.46,-2.08),(.50,-2.14),(.34,-2.24),(.40,-2.36),(.40,-2.44),(.02,-2.44)],0,n)
    for q in range(n):
        a=q*math.tau/n;a2=a+math.tau/n;p=lambda r,z,t:((r*math.cos(t)),(r*math.sin(t)),z)
        for A,Z in(((.51,-1.10),(.64,-1.5)),((.64,-1.5),(.42,-2.1))):
            u,w=Vector(p(*A,a)),Vector(p(*Z,a));e=Vector((-math.sin(a),math.cos(a),0))*.032;o=Vector((math.cos(a),math.sin(a),0))*.03;b.add([u-e,u+e,w+e,w-e,u-e+o,u+e+o,w+e+o,w-e+o],[(4,5,6,7),(0,4,7,3),(1,2,6,5)],0)
        u,w=Vector(p(.64,-1.5,a)),Vector(p(.64,-1.5,a2));z=Vector((0,0,.035));b.add([u-z,w-z,w+z,u+z],[(0,1,2,3)],0)
        m=(a+a2)/2;c=Vector((math.cos(m),math.sin(m),0));e=Vector((-c.y,c.x,0));k0=Vector((0,0,1));O=c*.475+k0*-1.75+c*.03;b.add([O+e*.15*math.cos(j*math.tau/16)*(1 if j%2==0 else .6)+k0*.2*math.sin(j*math.tau/16)*(1 if j%2==0 else .6)+c*(.075*math.sin(j*math.tau/16)) for j in range(16)],[tuple(range(16))],2)
    return b.obj(f'lanT{v}',ms,smooth=False)
def lanterns():
    T=[lanternT(v) for v in range(5)];P=[[] for _ in T];put=lambda x,y,z,s:P[random.randrange(5) if random.random()<.6 else 0].append((x,y,z,s))
    b=B();bulbs=B();oc=lambda c,r,m:bulbs.add([(c[0]+r,c[1],c[2]),(c[0]-r,c[1],c[2]),(c[0],c[1]+r,c[2]),(c[0],c[1]-r,c[2]),(c[0],c[1],c[2]+r*1.2),(c[0],c[1],c[2]-r*1.2)],[(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)],m)
    def wire(A,Bq,sag,n=22,lamps=(),s=1.):
        A,Bq=Vector(A),Vector(Bq);pts=[A.lerp(Bq,u)-Vector((0,0,4*sag*u*(1-u))) for u in np.linspace(0,1,n+1)];d=(Bq-A).normalized();e=d.cross(Vector((0,0,1))).normalized()*.022;z=Vector((0,0,.022))
        for i in range(n):p,q=pts[i],pts[i+1];b.add([p-e,p+z,p+e,p-z,q-e,q+z,q+e,q-z],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],0)
        for i in range(1,n):oc(pts[i]-Vector((0,0,.12)),.085,0 if i%4 else 1+(i//4)%2)
        for u in lamps:p=pts[int(round(u*n))];put(p.x,p.y,p.z-.05,s)
    def pole(x,y,z,h):b.lathe([(.2,-6 if z<1 else -.6),(.2,.5),(.085,.8),(.06,h-z),(.15,h-z+.1),(.02,h-z+.5)],0,8,(x,y,z));b.crescent((x,y,h+.75),.3,1,.07)
    prev=None
    for k,h in enumerate(pa.hits):   # garlands over the track, two between each pair of rings
        for f in(.36,.68):
            t=h+pa.GAP*f;p,T1,R=(np.array(pa.at(t,A)) for A in(pa.P,pa.T,pa.R));side=np.array([R[0],R[1],0]);side/=np.linalg.norm(side);E=[]
            for s in(-1,1):
                q=p+side*s*6.6;z=one(H,q[0],q[1]);top=p[2]+9.2;pole(q[0],q[1],z,top);E.append((q[0],q[1],top));POOL.append((q[0],q[1],4.2,1.1)) if z>.4 else None
            wire(E[0],E[1],1.6,24,(.17,.33,.67,.83),.95)
            if prev is not None:
                for s in(0,1):
                    if math.dist(prev[s],E[s])<24:wire(prev[s],E[s],1.7,24,(.33,.67),.85)
            prev=E
    # great lanterns standing in the gardens and squares, small ones on posts
    n=0
    while n<46:
        i=random.randrange(len(pa.P));o=random.uniform(9.5,30)*random.choice((-1,1));x,y=(pa.P[i]+pa.R[i]*o)[:2];z=one(H,x,y);d=one(lambda a,c:tdist(a,c)[0],x,y)
        if d<9 or z<1 or math.hypot(x-MQ[0],y-MQ[1])<40 or any(math.hypot(x-p[0],y-p[1])<8 for p in TOWN):continue
        s=random.uniform(1.4,3.0);put(x,y,z+2.44*s-.05,s);POOL.append((x,y,3.2*s,1.5));n+=1
    n=0;k=len(b.V);cs=B()   # glowing crescent and star ornaments
    while n<30:
        i=random.randrange(len(pa.P));o=random.uniform(8.5,16)*random.choice((-1,1));p=pa.P[i]+pa.R[i]*o;x,y=p[:2];z=one(H,x,y);d=one(lambda a,c:tdist(a,c)[0],x,y)
        if d<8 or z<1 or math.hypot(x-MQ[0],y-MQ[1])<42 or any(math.hypot(x-q[0],y-q[1])<7.5 for q in TOWN) or any(math.hypot(x-q[0],y-q[1])<14 for q in CS):continue
        CS.append((x,y));T1=pa.T[i];az=math.atan2(T1[1],T1[0])+math.pi/2;h=random.uniform(3.6,5.2);b.lathe([(.5,-.3),(.5,.2),(.12,.4),(.09,h)],0,8,(x,y,z));cs.crescent((x,y,z+h+1.35),1.5,0,.22,az,.9);sx,sz=.75,.75;c0=Vector((x-sx*math.cos(az),y-sx*math.sin(az),z+h+1.35+sz));e=Vector((math.cos(az),math.sin(az),0));f=Vector((-e.y,e.x,0))*.1
        V=[c0+e*(.62 if j%2==0 else .26)*math.sin(j*math.pi/5)+Vector((0,0,(.62 if j%2==0 else .26)*math.cos(j*math.pi/5)))+g*f for g in(-1,1) for j in range(10)];cs.add(V,[tuple(range(10)),tuple(range(10,20))]+[(j,(j+1)%10,10+(j+1)%10,10+j) for j in range(10)],0);POOL.append((x,y,6,1.2));n+=1
    cs.obj('ornaments',[flat('orn','#ffcf6a',.4,emit=1.7)],smooth=False)
    n=0
    while n<64:   # floating high above the town, far enough from the track to drift by
        a,r=random.uniform(0,6.28),random.uniform(30,250);x,y=r*math.cos(a),r*math.sin(a);d=one(lambda q,c:tdist(q,c)[0],x,y)
        if d>15 and math.hypot(x-MQ[0],y-MQ[1])>46:put(x,y,random.uniform(24,72),random.uniform(1.6,3.4));n+=1
    for v,q in enumerate(P):q=np.array(q);bake(f'lan{v}',T[v],q[:,:3],rg.uniform(0,6.28,len(q)),q[:,3])
    b.obj('wires',[flat('wire','#a8733a',.5,.3),D.materials['lgold']]);bulbs.obj('bulbs',[flat('bulb','#ffd27a',.5,emit=2.4),flat('bulb1','#ff9a4a',.5,emit=2.0),flat('bulb2','#7af0e0',.5,emit=1.6)],smooth=False)
    # little lights floating on the lagoon
    b=B();b.lathe([(.12,0),(.42,.02),(.5,.2)],0,8);b.lathe([(.2,.05),(.26,.35),(.02,.62)],1,6);o=b.obj('floatT',[flat('bowl','#d98a3a',.6,emit=.5),flat('flame','#ffc861',.5,emit=2.6)]);q=[]
    while len(q)<150:
        x,y=random.uniform(-95,95),random.uniform(-118,10)
        if one(H,x,y)<-1:q.append((x,y,0))
    bake('floats',o,q,rg.uniform(0,6.28,150),rg.uniform(.8,1.7,150))
# ---------- palms, cypresses, garden
def garden():
    gm=[flat(f'grass{k}',h,.7,trans=.4) for k,h in enumerate(('#6f9a34','#5b8a30','#8aa63e','#4c7a30'))];b=B()
    for k in range(8):
        a=random.uniform(0,6.28);r=random.uniform(0,.22);x,y=r*math.cos(a),r*math.sin(a);h=random.uniform(.2,.42);w=.027;q=random.uniform(0,6.28);dx,dy=math.cos(q)*w,math.sin(q)*w;l=random.uniform(.05,.2);lx,ly=math.cos(a)*l,math.sin(a)*l
        b.add([(x-dx,y-dy,0),(x+dx,y+dy,0),(x+dx*.7+lx*.4,y+dy*.7+ly*.4,h*.6),(x-dx*.7+lx*.4,y-dy*.7+ly*.4,h*.6),(x+lx,y+ly,h)],[(0,1,2,3),(3,2,4)],0)
    gr=b.obj('grassT',gm);near=lambda n,s:(lambda i,o:(pa.P[i,0]+pa.R[i,0]*o,pa.P[i,1]+pa.R[i,1]*o))(rg.integers(0,len(pa.P),n),np.abs(rg.normal(0,s,n))*rg.choice([-1,1],n))
    off=lambda x,y:np.hypot(x-MQ[0],y-MQ[1])>38
    x,y=near(210000,17);z=H(x,y);k=(z>1.2)&(GF(x,y)>-.02)&off(x,y);bake('grass',gr,np.c_[x,y,z-.03][k],rg.uniform(0,6.28,k.sum()),rg.uniform(.8,1.7,k.sum()),4)
    for j,(c,cc,n) in enumerate((('#fff6ea','#ffc928',42000),('#ff6f91','#ffe07a',26000),('#c987ff','#ffe07a',20000))):
        b=B()
        for q in range(6):
            x0,y0=random.uniform(-.3,.3),random.uniform(-.3,.3);h=random.uniform(.3,.55);b.add([(x0-.008,y0,0),(x0+.008,y0,0),(x0,y0,h)],[(0,1,2)],2);r=random.uniform(.06,.09);b.add([(x0+r*(1.08 if p%2 else .6)*math.cos(p*math.tau/10),y0+r*(1.08 if p%2 else .6)*math.sin(p*math.tau/10),h+.01) for p in range(10)],[tuple(range(10))],0);b.add([(x0+.024*math.cos(a),y0+.024*math.sin(a),h+.02) for a in(0,1.57,3.14,4.71)],[(0,1,2,3)],1)
        f=b.obj(f'fl{j}',[flat(f'pet{j}',c,.6,trans=.3,emit=.12),flat(f'cen{j}',cc,.6),gm[1]]);x,y=near(n,13);z=H(x,y);k=(z>1.3)&(vn(x*.09+j*7,y*.09,j+11)+.5*vn(x*.3,y*.3,j)>.08)&off(x,y);bake(f'flower{j}',f,np.c_[x,y,z][k],rg.uniform(0,6.28,k.sum()),rg.uniform(.9,1.6,k.sum()))
    tr=flat('trunk','#8a6242',.9);lf=[flat(f'palm{v}',h,.55,trans=.35) for v,h in enumerate(('#4f8a34','#3f7a3a','#6b9a3a'))];Ps=[]
    for v in range(3):
        b=B();hh=(8,10,6.5)[v];cx=lambda u:(.9+.5*v)*u*u;n=9;rings=26;V=[];F=[]
        for i in range(rings+1):
            u=i/rings;r=.30-.12*u+(.055 if i%2 else 0)+.16*max(0,1-u*9);V+=[(cx(u)+r*math.cos(q*math.tau/n),r*math.sin(q*math.tau/n),u*hh) for q in range(n)]
        for i in range(rings):F+=[(i*n+q,i*n+(q+1)%n,(i+1)*n+(q+1)%n,(i+1)*n+q) for q in range(n)]
        b.add(V,F,1);top=Vector((cx(1),0,hh))
        for q in range(9):a=q*.7;b.box((top.x+.35*math.cos(a),.35*math.sin(a),hh-.45-.1*(q%3)),(.22,.22,.4),2,a)
        for q in range(22):
            a=q*2.39996;lift=1.15-1.45*(q/21);L=random.uniform(3.2,4.1);p=top.copy();d=Vector((math.cos(a)*math.cos(lift),math.sin(a)*math.cos(lift),math.sin(lift)));m=13;sd=Vector((-math.sin(a),math.cos(a),0));pp=[p.copy()]
            for i in range(m):d=(d+Vector((0,0,-.105-.02*i*.3))).normalized();p=p+d*L/m;pp.append(p.copy())
            for i in range(m):
                e=pp[i+1]-pp[i];n0=sd.cross(e).normalized();b.add([pp[i]-sd*.035,pp[i]+sd*.035,pp[i+1]+sd*.03,pp[i+1]-sd*.03],[(0,1,2,3)],0)
                for s in(-1,1):
                    for f in(0,.5):o=pp[i]+e*f;l=(.35+1.0*math.sin(math.pi*min(1,((i+f)/m)*.86+.12)))*.95;tip=o+sd*s*l*.86+e.normalized()*l*.55-Vector((0,0,.28*l))+n0*.1*random.uniform(-1,1);w=e.normalized()*.085;b.add([o-w,o+w,tip],[(0,1,2)],0)
        Ps.append(b.obj(f'palmT{v}',[lf[v],tr,flat('dates','#a8501c',.6)],smooth=False))
    x=rg.uniform(-300,300,30000);y=rg.uniform(-300,300,30000);d,_=tdist(x,y);z=H(x,y);r=np.hypot(x,y);shore=np.exp(-((z-1.8)/.9)**2);k=(z>1.0)&(d>6.2)&off(x,y)&(rg.random(30000)<.05+.05*(GF(x,y)>.1)+.03*shore)
    if TOWN:q=np.array(TOWN);k&=((x[:,None]-q[:,0])**2+(y[:,None]-q[:,1])**2).min(1)>7.5**2
    x,y,z=x[k],y[k],z[k];w=rg.integers(0,3,len(x));print('palms',len(x))
    for v in range(3):q=w==v;scatter(f'palms{v}',Ps[v],np.c_[x,y,z-.2][q],rg.uniform(0,6.28,q.sum()),rg.uniform(.75,1.3,q.sum()))
    b=B();V=[]   # cypress
    for q in range(1500):u=random.random()**.8;R=.95*math.sin(math.pi*min(1,u*.93+.07))**.7*(1-.35*u);a=random.uniform(0,6.28);p=Vector((R*math.cos(a),R*math.sin(a),.4+u*7.6));t=Vector((math.cos(a)*.16,math.sin(a)*.16,.55));e=Vector((-math.sin(a),math.cos(a),0))*.13;b.add([p-e,p+e,p+t],[(0,1,2)],random.choice((0,1)))
    b.lathe([(.12,0),(.5,.6),(.75,2.5),(.6,5),(.05,7.9)],0,10);c=b.obj('cypT',[flat('cyp0','#2f5f35',.85),flat('cyp1','#3f7440',.85)],smooth=False);q=[]
    for i in range(44):a=i*math.tau/44;q.append((MQ[0]+37*math.cos(a),MQ[1]+37*math.sin(a)))
    x,y=near(500,22);q=np.array(q+[(a,c0) for a,c0 in zip(x,y) if off(a,c0)]);z=H(q[:,0],q[:,1]);d,_=tdist(q[:,0],q[:,1]);k=(z>1)&(d>6);k&=((q[:,0][:,None]-np.array(TOWN)[:,0])**2+(q[:,1][:,None]-np.array(TOWN)[:,1])**2).min(1)>49;bake('cyps',c,np.c_[q,z-.1][k][:260],rg.uniform(0,6.28,min(260,k.sum())),rg.uniform(.7,1.2,min(260,k.sum())))
# ---------- sky
def sky():
    w=D.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;w.cycles.sampling_method='NONE';t=NT(w);g=t.n('ShaderNodeTexCoord').outputs['Generated'];z=t.n('ShaderNodeSeparateXYZ',{0:g}).outputs[2];dot=lambda v:t.n('ShaderNodeVectorMath',{0:g,1:tuple(v)},operation='DOT_PRODUCT').outputs['Value'];s=dot(SUN)
    n=t.rng(s,-.8,.9);low=t.mix(n,lin('#f0a08c'),lin('#ffb052'));mid=t.mix(n,lin('#b273b4'),lin('#fb8573'));hi=t.mix(n,lin('#4a4ba6'),lin('#8558b4'));c=t.mix(t.rng(z,-.02,.17),low,mid);c=t.mix(t.rng(z,.10,.42),c,hi);c=t.mix(t.rng(z,.34,.95),c,lin('#232a72'))
    c=t.mix(t.rng(s,.90,1.0,0,.75),c,lin('#ffd27e'));c=t.mix(t.rng(s,.9975,.9984),c,(1.6,1.25,.72,1));c=t.mix(t.n('ShaderNodeMath',{0:t.rng(dot(MOON),.955,1.0,0,.80),1:3.},operation='POWER').outputs[0],c,lin('#ffcf9a'));t.t.links.new(t.n('ShaderNodeBackground',{'Color':c,'Strength':1.1}).outputs[0],t.n('ShaderNodeOutputWorld').inputs[0])
    def sun(d,e,c,sh=True):l=D.lights.new('sun','SUN');l.energy=e;l.color=c;l.angle=.02;l.use_shadow=sh;o=D.objects.new('sun',l);o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');link(o)
    sun(dirv(4,14),5.4,(1,.58,.28));sun(dirv(190,40),1.6,(.95,.72,.88),False)
    b=B();b.crescent((0,0,0),1,0,.01,cut=.86,sh=.30,n=60);m=b.obj('moon',[flat('moonm','#fff4d2',1,emit=1.6)]);m.location=MOON*4200;zv=-MOON;up=Vector((0,0,1));x=up.cross(zv).normalized();y=zv.cross(x);R=Matrix((x,y,zv)).transposed()@Matrix.Rotation(math.radians(128),3,'Z')@Matrix.Rotation(-math.pi/2,3,'X');m.matrix_world=Matrix.LocRotScale(MOON*4200,R,Vector((330,)*3))
    b=B()
    for q in range(260):
        d=dirv(random.uniform(0,360),math.degrees(math.asin(random.uniform(.36,.98))));p=d*4300;x=d.orthogonal().normalized();y=d.cross(x);r=random.uniform(4,10);b.add([p+(x*math.cos(j*math.pi/4)+y*math.sin(j*math.pi/4))*r*(1.6 if j%2==0 else .45) for j in range(8)],[tuple(range(8))],0)
    b.obj('stars',[flat('star','#fff2dc',1,emit=1.3)])
    # clouds: the first ride's shapes in evening colours, kept off the moon
    real=S.scatter
    def sc(name,src,P,Rz,Sc):d=P/np.linalg.norm(P,axis=1)[:,None];P=P.copy();P[:,2]*=.62;d=P/np.linalg.norm(P,axis=1)[:,None];k=((d@np.array(MOON))<.93)&(rg.random(len(P))<.7);return real(name,src,P[k],Rz[k],np.asarray(Sc)[k]*.85)
    S.scatter=sc;S.clouds();S.scatter=real;m=D.materials['cloud'];t=NT(m);N=t.n('ShaderNodeNewGeometry').outputs['Normal'];l=t.n('ShaderNodeVectorMath',{0:N,1:tuple(dirv(4,-8))},operation='DOT_PRODUCT').outputs['Value'];zz=t.n('ShaderNodeSeparateXYZ',{0:N}).outputs[2];c=t.mix(t.rng(l,-.7,.8),lin('#8f78bd'),lin('#ffb08a'));c=t.mix(t.rng(zz,.1,1.,0,.55),c,lin('#a78fd0'));t.out(t.n('ShaderNodeEmission',{'Color':c,'Strength':.95}).outputs[0])
# ---------- rings: an eight-pointed star of two gold squares round the word
def rings():
    R=S.rings();b=B();m=D.materials['gold']
    def bar(p,q,r,mi):
        p,q=Vector(p),Vector(q);u=(q-p).normalized().cross(Vector((0,0,1)))*r;z=Vector((0,0,r));b.add([e+o for e in(p,q) for o in(z,u,-z,-u)],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mi)
    for r,th in((3.95,.10),(3.62,.035)):
        for o in(0,math.pi/4):
            for k in range(4):f=lambda a:(r*math.cos(a),r*math.sin(a),0);bar(f(o+k*math.pi/2),f(o+(k+1)*math.pi/2),th,0)
    n=64
    b.add([(2.62*math.cos(a),2.62*math.sin(a),-.06) for a in np.linspace(0,math.tau,n,endpoint=False)],[tuple(range(n))],1)
    for k in range(8):a=k*math.pi/4;b.add([(3.95*math.cos(a)+.2*math.cos(j*math.pi/3),3.95*math.sin(a)+.2*math.sin(j*math.pi/3),z) for z in(-.16,.16) for j in range(6)],[tuple(range(6)),tuple(range(6,12))]+[(j,(j+1)%6,6+(j+1)%6,6+j) for j in range(6)],0)
    me=b.obj('starT',[m,D.materials['disc']],link=False,smooth=False).data
    for ring,word,M in R:ring.data=me
    D.materials['goldw'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.95;m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.5
    for n in D.materials['disc'].node_tree.nodes:
        if n.type=='EMISSION':n.inputs[0].default_value=lin('#2a1c5a');n.inputs[1].default_value=.8
    return R
def track():
    S.track()
    for n,c,r,e in(('red','#0d6b63',.35,.10),('steel','#f0b04a',.2,.12),('dark','#4a3547',.5,0)):
        for q in D.materials[n].node_tree.nodes:
            if q.type=='BSDF_PRINCIPLED':q.inputs['Base Color'].default_value=lin(c);q.inputs['Roughness'].default_value=r;q.inputs['Emission Color'].default_value=lin(c);q.inputs['Emission Strength'].default_value=e
def build():
    sky();track();mosque();town();lanterns();garden();land();R=rings()
    for m in D.materials:m.cycles.emission_sampling='NONE'   # the glow on the ground is painted in, so lamps need no light sampling
    return R
