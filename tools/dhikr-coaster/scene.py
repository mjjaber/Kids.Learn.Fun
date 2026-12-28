import bpy,numpy as np,math,random,sys,os
from mathutils import Matrix,Vector,noise
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import path as pa,words
D=bpy.data;rg=np.random.default_rng(5);random.seed(5)
def lin(h):h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)];return tuple(x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in c)+(1,)
# ---------- noise
_p=rg.permutation(512)
def vn(x,y,s=0):
    i=np.floor(x).astype(int);j=np.floor(y).astype(int);u=x-i;w=y-j;u=u*u*u*(u*(u*6-15)+10);w=w*w*w*(w*(w*6-15)+10);h=lambda a,b:_p[(_p[(a+s*17)&511]+b)&511]/255.5-1
    return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-w)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*w
def fbm(x,y,o=5,s=0):return sum(vn(x*2**k+k*31.7,y*2**k-k*12.9,s)*.5**k for k in range(o))
def ridge(x,y,o=6,s=0):
    t=0;w=1
    for k in range(o):n=(1-np.abs(vn(x*2**k+k*9.1,y*2**k+k*4.7,s)))**2*w;t=t+n*.5**k;w=np.clip(n*1.6,0,1)
    return t/1.9
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
TP=pa.P[::6]
def tdist(x,y):
    x=np.asarray(x,float);sh=x.shape;x=x.ravel();y=np.asarray(y,float).ravel();d=np.empty(len(x));z=np.empty(len(x))
    for a in range(0,len(x),4000):q=(x[a:a+4000,None]-TP[:,0])**2+(y[a:a+4000,None]-TP[:,1])**2;i=q.argmin(1);d[a:a+4000]=np.sqrt(q[np.arange(len(i)),i]);z[a:a+4000]=TP[i,2]
    return d.reshape(sh),z.reshape(sh)
def H0(x,y):
    r=np.hypot(x,y);shore=y+58+14*np.sin(x*.018)+9*vn(x*.02,y*.02,3)+np.maximum(0,np.abs(x)-150)*.10
    land=2.2+2.2*fbm(x*.012,y*.012,4,1)+7*sst(30,130,y)+3*sst(90,200,np.abs(x))
    h=-6+(land+6)*sst(-16,16,shore)
    a=np.arctan2(y,x);m=sst(230,1050,r-70*vn(np.cos(a)*3,np.sin(a)*3,7))*(170+680*ridge(x*.00165+3,y*.00165+8,7,2))*(.62+.5*vn(np.cos(a)*2.3+9,np.sin(a)*2.3,5))
    foot=sst(170,420,r)*(16+26*(fbm(x*.006,y*.006,4,9)+.5))*sst(-10,60,shore+np.maximum(0,r-420))
    return h+foot+np.maximum(m,0)
def H(x,y):
    h=H0(x,y);d,z=tdist(x,y);cap=z-2.6-.15*vn(x*.3,y*.3);k=1-sst(5,26,d);return np.where(h>cap,h*(1-k)+cap*k,h)
# ---------- materials
class NT:
    def __init__(s,m):s.t=m.node_tree;s.t.nodes.clear()
    def n(s,k,ins={},**a):
        o=s.t.nodes.new(k)
        for q,v in a.items():setattr(o,q,v)
        for q,v in ins.items():
            i=o.inputs[q]
            if hasattr(v,'links') and hasattr(v,'node'):s.t.links.new(v,i)
            else:i.default_value=v
        return o
    def mix(s,f,a,b,mode='MIX'):
        m=s.n('ShaderNodeMix',data_type='RGBA',blend_type=mode);
        for i,v in((0,f),(6,a),(7,b)):
            if hasattr(v,'links') and hasattr(v,'node'):s.t.links.new(v,m.inputs[i])
            else:m.inputs[i].default_value=v
        return m.outputs[2]
    def rng(s,v,a,b,c=0,d=1):return s.n('ShaderNodeMapRange',{'Value':v,'From Min':a,'From Max':b,'To Min':c,'To Max':d},interpolation_type='SMOOTHSTEP').outputs[0]
    def noise(s,sc,det=4,vec=None,rough=.55):i={'Scale':sc,'Detail':det,'Roughness':rough};
    def nz(s,sc,det=4,vec=None,rough=.55):
        i={'Scale':sc,'Detail':det,'Roughness':rough}
        i['Vector']=vec if vec is not None else s.n('ShaderNodeNewGeometry').outputs['Position'];return s.n('ShaderNodeTexNoise',i).outputs[0]
    def out(s,sh,haze=False):
        if haze:
            d=s.n('ShaderNodeCameraData').outputs['View Distance'];f=s.rng(d,150,2600,0,.62);sh=s.n('ShaderNodeMixShader',{0:f,1:sh,2:s.n('ShaderNodeEmission',{'Color':lin('#9cc4ee'),'Strength':.95}).outputs[0]}).outputs[0]
        s.t.links.new(sh,s.n('ShaderNodeOutputMaterial').inputs[0])
def mat(name):m=D.materials.new(name);m.use_nodes=True;return m,NT(m)
def flat(name,col,rough=.6,metal=0,var=0,haze=False,trans=0,emit=0,coat=0,isl=False):
    m,t=mat(name);c=lin(col) if isinstance(col,str) else col
    if var:h=t.n('ShaderNodeNewGeometry').outputs['Random Per Island'] if isl else t.n('ShaderNodeObjectInfo').outputs['Random'];c=t.n('ShaderNodeHueSaturation',{'Color':c,'Hue':t.rng(h,0,1,.5-var*.12,.5+var*.12),'Value':t.rng(h,0,1,1-var,1+var)}).outputs[0]
    b=t.n('ShaderNodeBsdfPrincipled',{'Base Color':c,'Roughness':rough,'Metallic':metal,'Coat Weight':coat,'Specular IOR Level':.3})
    if emit:b.inputs['Emission Color'].default_value=lin(col);b.inputs['Emission Strength'].default_value=emit
    s=b.outputs[0]
    if trans:s=t.n('ShaderNodeMixShader',{0:trans,1:s,2:t.n('ShaderNodeBsdfTranslucent',{'Color':c}).outputs[0]}).outputs[0]
    t.out(s,haze);return m
def mesh(name,V,Fc,mats,mi=None,smooth=True,link=True):
    me=D.meshes.new(name);me.from_pydata([tuple(v) for v in V],[],Fc);[me.materials.append(m) for m in mats]
    if mi is not None:me.polygons.foreach_set('material_index',np.asarray(mi,np.int32))
    me.polygons.foreach_set('use_smooth',np.full(len(me.polygons),smooth));me.update();o=D.objects.new(name,me)
    if link:bpy.context.scene.collection.objects.link(o)
    return o
class B:  # little mesh builder
    def __init__(s):s.V=[];s.F=[];s.M=[]
    def add(s,V,F,m):k=len(s.V);s.V+=[tuple(v) for v in V];s.F+=[tuple(i+k for i in f) for f in F];s.M+=[m]*len(F)
    def box(s,c,d,m,rz=0):
        a,b=math.cos(rz),math.sin(rz);V=[]
        for z in(-1,1):
            for x,y in((-1,-1),(1,-1),(1,1),(-1,1)):x*=d[0]/2;y*=d[1]/2;V.append((c[0]+a*x-b*y,c[1]+b*x+a*y,c[2]+z*d[2]/2))
        s.add(V,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
    def lathe(s,prof,m,n=16,c=(0,0,0),jit=0):
        V=[];F=[]
        for r,z in prof:
            for k in range(n):q=r*(1+jit*random.uniform(-1,1));V.append((c[0]+q*math.cos(k*math.tau/n),c[1]+q*math.sin(k*math.tau/n),c[2]+z))
        for i in range(len(prof)-1):
            for k in range(n):F.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
        s.add(V,F,m if not callable(m) else 0)
        if callable(m):s.M[-len(F):]=[m(i,k) for i in range(len(prof)-1) for k in range(n)]
    def obj(s,name,mats,**k):return mesh(name,s.V,s.F,mats,s.M,**k)
def bake(name,src,P,Rz,Sc,var=1):
    """copies of src merged into one mesh: much faster to trace than hundreds of thousands of overlapping instances"""
    me=src.data;me.calc_loop_triangles();nv=len(me.vertices);nt=len(me.loop_triangles);v=np.empty(nv*3,np.float32);me.vertices.foreach_get('co',v);v=v.reshape(-1,3);t=np.empty(nt*3,np.int32);me.loop_triangles.foreach_get('vertices',t);mi=np.empty(nt,np.int32);me.loop_triangles.foreach_get('material_index',mi)
    P=np.asarray(P,np.float32);n=len(P);c=np.cos(Rz).astype(np.float32)[:,None];q=np.sin(Rz).astype(np.float32)[:,None];k=np.asarray(Sc,np.float32)[:,None];V=np.empty((n,nv,3),np.float32);V[...,0]=(v[:,0]*c-v[:,1]*q)*k+P[:,:1];V[...,1]=(v[:,0]*q+v[:,1]*c)*k+P[:,1:2];V[...,2]=v[:,2]*k+P[:,2:3]
    F=(t[None]+(np.arange(n,dtype=np.int32)*nv)[:,None]).ravel();m=D.meshes.new(name);m.vertices.add(n*nv);m.vertices.foreach_set('co',V.ravel());m.loops.add(len(F));m.loops.foreach_set('vertex_index',F);m.polygons.add(n*nt);m.polygons.foreach_set('loop_start',np.arange(0,len(F),3,dtype=np.int32));m.polygons.foreach_set('material_index',(np.tile(mi,(n,1))+rg.integers(0,var,n)[:,None]*(mi==0)[None]*1+(mi>0)[None]*(var-1)).astype(np.int32).ravel())
    for x in me.materials:m.materials.append(x)
    m.update(calc_edges=True);o=D.objects.new(name,m);bpy.context.scene.collection.objects.link(o);D.objects.remove(src) if 0 else None;src.hide_render=True;src.location=(0,0,-500);return o
def scatter(name,src,P,Rz,Sc):
    """instance src on points with geometry nodes"""
    me=D.meshes.new(name);me.vertices.add(len(P));me.vertices.foreach_set('co',np.asarray(P,np.float32).ravel())
    a=me.attributes.new('rz','FLOAT_VECTOR','POINT');q=np.zeros((len(P),3),np.float32);q[:,2]=Rz;a.data.foreach_set('vector',q.ravel());a=me.attributes.new('sc','FLOAT','POINT');a.data.foreach_set('value',np.asarray(Sc,np.float32))
    o=D.objects.new(name,me);bpy.context.scene.collection.objects.link(o);g=D.node_groups.new(name,'GeometryNodeTree');g.interface.new_socket('G',in_out='INPUT',socket_type='NodeSocketGeometry');g.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    N=g.nodes.new;L=g.links.new;i=N('NodeGroupInput');u=N('NodeGroupOutput');I=N('GeometryNodeInstanceOnPoints');ob=N('GeometryNodeObjectInfo');ob.inputs['Object'].default_value=src;ob.inputs['As Instance'].default_value=True
    A=N('GeometryNodeInputNamedAttribute');A.data_type='FLOAT_VECTOR';A.inputs[0].default_value='rz';E=N('FunctionNodeEulerToRotation');Z=N('GeometryNodeInputNamedAttribute');Z.data_type='FLOAT';Z.inputs[0].default_value='sc'
    M=N('GeometryNodeMeshToPoints');L(i.outputs[0],M.inputs[0]);L(M.outputs[0],I.inputs['Points']);L(ob.outputs['Geometry'],I.inputs['Instance']);L(A.outputs[0],E.inputs[0]);L(E.outputs[0],I.inputs['Rotation']);L(Z.outputs[0],I.inputs['Scale']);L(I.outputs[0],u.inputs[0])
    md=o.modifiers.new('g','NODES');md.node_group=g;src.location=(0,0,-500);return o
# ---------- land
def land():
    m,t=mat('land');c=t.n('ShaderNodeAttribute',attribute_name='col').outputs['Color'];f=t.nz(1.1,2);c=t.mix(t.rng(f,.3,.7,.0,.32),c,t.mix(1.,c,(.35,.40,.35,1),'MULTIPLY'));t.out(t.n('ShaderNodeBsdfDiffuse',{'Color':c}).outputs[0],True)
    A=lambda h:np.array(lin(h)[:3]);mx=lambda a,b,k:a*(1-k[...,None])+b*k[...,None]
    def colour(X,Y,Z):
        gy,gx=np.gradient(Z);du=np.sqrt(np.gradient(X,axis=0)**2+np.gradient(Y,axis=0)**2)+1e-6;dv=np.sqrt(np.gradient(X,axis=1)**2+np.gradient(Y,axis=1)**2)+1e-6;nz=1/np.sqrt(1+(gy/du)**2+(gx/dv)**2)
        c=mx(A('#4f9a28'),A('#86c23c'),sst(-.35,.35,fbm(X*.06,Y*.06,4,31)));w=fbm(X*.03,Y*.03,6,33);far=mx(A('#2a6530'),A('#74b344'),sst(.0,.16,w));c=mx(c,far,sst(18,55,Z));rk=mx(A('#666e7c'),A('#bfc3cb'),sst(-.4,.5,fbm(X*.02+Z*.01,Y*.02,6,35)))
        k=Z+90*fbm(X*.006,Y*.006,5,37)-190*nz;c=mx(c,rk,sst(30,75,k));sn=Z+230*nz+120*fbm(X*.011,Y*.011,6,39);c=mx(c,A('#f7faff'),sst(455,500,sn));c=mx(c,A('#ecdcab'),1-sst(.5,1.0,Z));return c
    def paint(o,c):a=o.data.attributes.new('col','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[c.reshape(-1,3),np.ones(c.size//3)].astype(np.float32).ravel())
    n=401;a=np.linspace(-330,330,n);X,Y=np.meshgrid(a,a);Z=H(X,Y);V=np.stack([X,Y,Z],-1).reshape(-1,3);i=np.arange(n*n).reshape(n,n);F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4).tolist();paint(mesh('near',V,F,[m]),colour(X,Y,Z))
    na,nr=1500,300;th=np.linspace(0,math.tau,na,endpoint=False);r=315*(2600/315)**np.linspace(0,1,nr);Rr,Th=np.meshgrid(r,th,indexing='ij');X=Rr*np.cos(Th);Y=Rr*np.sin(Th);Z=H0(X,Y)-1.2*(Rr<330);V=np.stack([X,Y,Z],-1).reshape(-1,3);i=np.arange(nr*na).reshape(nr,na);j=np.roll(i,-1,1)
    paint(mesh('far',V,np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4)[:,::-1].tolist(),[m]),colour(X,Y,Z))
    m,t=mat('water');h=t.n('ShaderNodeMath',{0:t.nz(.55,2),1:t.n('ShaderNodeMath',{0:t.nz(2.6,1),1:.35},operation='MULTIPLY').outputs[0]},operation='ADD').outputs[0];b=t.n('ShaderNodeBump',{'Strength':.35,'Distance':.5,'Height':h}).outputs[0]
    c=t.mix(t.rng(t.nz(.03,1),.35,.65),lin('#0b8f9c'),lin('#19b3b4'));t.out(t.n('ShaderNodeBsdfPrincipled',{'Base Color':c,'Roughness':.10,'Normal':b,'IOR':1.33,'Specular IOR Level':.6}).outputs[0],True)
    mesh('water',[(-2000,-2000,0),(2000,-2000,0),(2000,300,0),(-2000,300,0)],[(0,1,2,3)],[m])
# ---------- track
def track():
    red=flat('red','#c80d18',.42,0,coat=.12);steel=flat('steel','#a9c4e6',.16,1);dark=flat('dark','#39404b',.5,.3);P,T,U,R=pa.P,pa.T,pa.U,pa.R;b=B()
    def sweep(prof,off,m,step=3):
        I=np.arange(0,pa.M,step);n=len(prof);V=[];F=[]
        for i in I:
            c=P[i]+R[i]*off[0]+U[i]*off[1];V+=[c+R[i]*x+U[i]*y for x,y in prof]
        k=len(I)
        for a in range(k):
            for q in range(n):F.append((a*n+q,a*n+(q+1)%n,((a+1)%k)*n+(q+1)%n,((a+1)%k)*n+q))
        b.add(V,F,m)
    circ=[(.085*math.cos(a),.085*math.sin(a)) for a in np.linspace(0,math.tau,10,endpoint=False)]
    sweep(circ,(-.78,0),1);sweep(circ,(.78,0),1);sweep([(-.30,-.16),(.30,-.16),(.30,.16),(-.30,.16)],(0,-.42),0)
    st=int(1.15/pa.ds)
    for i in range(0,pa.M-st//2,st):
        for sg in(-1,1):
            a=P[i]+R[i]*.78*sg;c=P[i]-U[i]*.45+R[i]*.2*sg;w=T[i]*.06;h=U[i]*.06;b.add([a-w-h,a+w-h,a+w+h,a-w+h,c-w-h*1.8,c+w-h*1.8,c+w+h*1.8,c-w+h*1.8],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(0,3,2,1)],2)
    st=int(11/pa.ds);I=np.arange(0,pa.M-st//2,st);g=np.maximum(H(P[I,0],P[I,1]),-6)
    for i,z in zip(I,g):
        top=P[i]-U[i]*.6
        for sg in(-1,1):
            f=np.array([*(P[i]+R[i]*sg*(.5+.16*(P[i][2]-z)))[:2],z-.5]);dv=f-top;ax=np.cross(dv,T[i]);ax/=np.linalg.norm(ax);ay=T[i];V=[]
            for e in(top,f):V+=[e+.14*(ax*math.cos(q)+ay*math.sin(q)) for q in np.linspace(0,math.tau,8,endpoint=False)]
            b.add(V,[(k,(k+1)%8,8+(k+1)%8,8+k) for k in range(8)],2)
    o=b.obj('track',[red,steel,dark]);m=o.modifiers.new('e','EDGE_SPLIT');m.split_angle=.7
# ---------- plants
def plants():
    gv=[flat(f'grass{k}',h,.7,trans=.4) for k,h in enumerate(('#69b02c','#5aa026','#7fc03a','#4f9429'))];gm=gv[0];b=B()
    for k in range(8):
        a=random.uniform(0,6.28);r=random.uniform(0,.22);x,y=r*math.cos(a),r*math.sin(a);h=random.uniform(.22,.46);w=.027;q=random.uniform(0,6.28);dx,dy=math.cos(q)*w,math.sin(q)*w;l=random.uniform(.05,.2);lx,ly=math.cos(a)*l,math.sin(a)*l
        b.add([(x-dx,y-dy,0),(x+dx,y+dy,0),(x+dx*.7+lx*.4,y+dy*.7+ly*.4,h*.6),(x-dx*.7+lx*.4,y-dy*.7+ly*.4,h*.6),(x+lx,y+ly,h)],[(0,1,2,3),(3,2,4)],0)
    gr=b.obj('grassT',gv);n=150000;s=rg.integers(0,len(pa.P),n);off=np.abs(rg.normal(0,17,n))*rg.choice([-1,1],n);x=pa.P[s,0]+pa.R[s,0]*off;y=pa.P[s,1]+pa.R[s,1]*off;z=H(x,y);k=z>1.0;x,y,z=x[k],y[k],z[k]
    bake('grass',gr,np.c_[x,y,z-.03],rg.uniform(0,6.28,len(x)),rg.uniform(.8,1.7,len(x))*(1+.5*vn(x*.1,y*.1)),4)
    for j,(c,cc,nn) in enumerate((('#ffffff','#ffc928',20000),('#ffd21f','#f09a12',17000),('#c25be0','#ffe07a',11000),('#ff5d8f','#ffe07a',9000),('#5b7dff','#fff2b0',7500))):
        b=B();pm=flat(f'pet{j}',c,.6,trans=.3);cm=flat(f'cen{j}',cc,.6)
        for q in range(6):
            x0,y0=random.uniform(-.3,.3),random.uniform(-.3,.3);h=random.uniform(.3,.55);b.add([(x0-.008,y0,0),(x0+.008,y0,0),(x0,y0,h)],[(0,1,2)],2);tl=random.uniform(-.4,.4);r=random.uniform(.055,.085)
            f=lambda e,rr:(x0+rr*math.cos(e),y0+rr*math.sin(e),h+rr*math.sin(e)*tl+.01);b.add([f(p*math.tau/10,r*(1.08 if p%2 else .62)) for p in range(10)],[tuple(range(10))],0)
            b.add([(x0+.024*math.cos(a),y0+.024*math.sin(a),h+.02) for a in np.linspace(0,math.tau,4,endpoint=False)],[tuple(range(4))],1)
        fl=b.obj(f'fl{j}',[pm,cm,gm]);n=int(nn*2.2);s=rg.integers(0,len(pa.P),n);off=np.abs(rg.normal(0,14,n))*rg.choice([-1,1],n);x=pa.P[s,0]+pa.R[s,0]*off;y=pa.P[s,1]+pa.R[s,1]*off;k=vn(x*.09+j*7,y*.09,j+11)+.5*vn(x*.3,y*.3,j)>.12;x,y=x[k],y[k];z=H(x,y);k=z>1.3
        bake(f'flower{j}',fl,np.c_[x,y,z][k],rg.uniform(0,6.28,k.sum()),rg.uniform(.9,1.6,k.sum()))
    # conifers
    bark=flat('bark','#5b3d28',.9);Ps=[]
    for v in range(3):
        nd=flat(f'needle{v}',('#1f5a2c','#2f7433','#17502f')[v],.85,isl=False);b=B();b.lathe([(.22,0),(.1,5)],1,7);L=9;hh=10+v
        for q in range(L):
            z0=1.3+q*(hh-1.6)/L;r=2.5*(1-q/L)**.85+.25;n=22;V=[(0,0,z0+hh/L*1.35)]
            for k in range(n):e=r*(1 if k%2 else .55)*random.uniform(.82,1.12);a=(k+q*.5)*math.tau/n;V.append((e*math.cos(a),e*math.sin(a),z0-(.45 if k%2 else .05)*r*.45))
            b.add(V,[(0,1+k,1+(k+1)%n) for k in range(n)],0)
        Ps.append(b.obj(f'pine{v}',[nd,bark],smooth=False))
    b=B()
    for q in range(4):
        z0=1.2+q*2.3;R0=2.6*(1-q/4)**.8+.3;b.add([(0,0,z0+3.6)]+[(R0*(1 if k%2 else .6)*math.cos((k+q*.5)*math.tau/10),R0*(1 if k%2 else .6)*math.sin((k+q*.5)*math.tau/10),z0-(.4 if k%2 else 0)) for k in range(10)],[(0,1+k,1+(k+1)%10) for k in range(10)],0)
    lod=b.obj('pineL',[flat(f'needleL{k}',h,.85) for k,h in enumerate(('#1f5a2c','#2f7433','#17502f'))],smooth=False)
    x=rg.uniform(-330,330,60000);y=rg.uniform(-330,330,60000);d,_=tdist(x,y);z=H(x,y);f=fbm(x*.012,y*.012,3,21);r=np.hypot(x,y)
    k=(z>1.6)&(d>8)&((f>.28)|((r>190)&(f>-.05)))&(rg.random(60000)<np.where(r>190,.42,.30));x,y,z=x[k],y[k],z[k]
    a=rg.uniform(0,6.28,90000);r=rg.uniform(330,900,90000);X=r*np.cos(a);Y=r*np.sin(a);Z=H0(X,Y);k=(Z>2)&(Z<190+60*vn(X*.01,Y*.01))&(fbm(X*.008,Y*.008,4,5)>-.12);x=np.r_[x,X[k]];y=np.r_[y,Y[k]];z=np.r_[z,Z[k]];w=rg.integers(0,3,len(x));fr=tdist(x,y)[0]>60;bake('pinesL',lod,np.c_[x,y,z-.2][fr],rg.uniform(0,6.28,fr.sum()),rg.uniform(.65,1.25,fr.sum()),3)
    for v in range(3):q=(w==v)&~fr;bake(f'pines{v}',Ps[v],np.c_[x,y,z-.2][q],rg.uniform(0,6.28,q.sum()),rg.uniform(.65,1.25,q.sum()))
    # leafy trees
    lv=[flat(f'leaf{k}',h,.75,trans=.3) for k,h in enumerate(('#5fa52c','#4d9226','#7cba38'))];b=B();b.lathe([(.28,0),(.2,1.6),(.12,3.4)],1,8)
    for q in range(1000):
        c=random.choice([(0,0,4.2,1.9),(1,.3,3.6,1.3),(-1,-.2,3.7,1.35),(.1,1,3.8,1.3),(0,-1,3.6,1.25),(.2,.1,5.4,1.2)]);u=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized();p=Vector(c[:3])+u*c[3]*random.uniform(.8,1.05);e=u.orthogonal().normalized();e=Matrix.Rotation(random.uniform(0,6.28),3,u)@e;f=u.cross(e);s=random.uniform(.2,.36);e+=u*random.uniform(-.6,.6)
        b.add([p-e*s-f*s*.6,p+e*s-f*s*.6,p+e*s+f*s*.6,p-e*s+f*s*.6],[(0,1,2,3)],random.choice((0,0,2,3)))
    lt=b.obj('leafT',[lv[0],bark,lv[1],lv[2]],smooth=False);x=rg.uniform(-200,200,2600);y=rg.uniform(-120,200,2600);d,_=tdist(x,y);z=H(x,y);k=(z>1.4)&(d>7.5)&(rg.random(2600)<.13);bake('leafy',lt,np.c_[x,y,z-.1][k],rg.uniform(0,6.28,k.sum()),rg.uniform(.7,1.4,k.sum()))
    # shrubs with blossom and boulders
    rm=flat('rock','#9a9ca3',.95,var=.2);ro=mesh('rockT',[],[],[rm]);bpy.data.objects.remove(ro);import bmesh;bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1)
    for q in bm.verts:q.co*=1+.35*noise.noise(q.co*1.3);q.co.z*=.7
    me=D.meshes.new('rockT');bm.to_mesh(me);me.materials.append(rm);ro=D.objects.new('rockT',me);bpy.context.scene.collection.objects.link(ro);s=rg.integers(0,len(pa.P),520);off=rg.uniform(4,45,520)*rg.choice([-1,1],520);x=pa.P[s,0]+pa.R[s,0]*off;y=pa.P[s,1]+pa.R[s,1]*off;d,_=tdist(x,y);z=H(x,y);k=(d>4)&(z>.4);bake('rocks',ro,np.c_[x,y,z][k],rg.uniform(0,6.28,k.sum()),rg.uniform(.15,.9,k.sum())**1.3)
# ---------- buildings, cows, balloons, clouds
def village():
    ms=[flat('wall','#f6efe2',.9),flat('wood','#a5632f',.75),flat('roof','#c8321f',.7),flat('glass','#38506e',.15),flat('shut','#2f7d46',.6),flat('trim','#ffffff',.6),flat('stone','#8d9096',.9),flat('geranium','#ff2f55',.6),flat('dkwood','#6d3d1d',.8)];Ch=[]
    for v in range(3):
        b=B();w,l,h1,h2=[(8,10,2.9,2.6),(9.5,8.5,2.7,2.5),(7,9,2.8,2.4)][v];b.box((0,0,-.6),(w+.3,l+.3,1.6),6);b.box((0,0,h1/2),(w,l,h1),0);b.box((0,0,h1+h2/2),(w+.25,l+.25,h2),1);T0=h1+h2;pk=T0+w*.36
        for sy in(-1,1):b.add([(-w/2-.12,sy*(l/2+.12),T0),(w/2+.12,sy*(l/2+.12),T0),(0,sy*(l/2+.12),pk)],[(0,1,2)],1)
        ex=1.5;ov=1.6
        for sx in(-1,1):
            a=(0,pk+.22);sl=(pk-T0)/(w/2);e=(sx*(w/2+ov),T0+.22-sl*ov);V=[]
            for z in(0,-.26):V+=[(a[0],-l/2-ex,a[1]+z),(a[0],l/2+ex,a[1]+z),(e[0],l/2+ex,e[1]+z),(e[0],-l/2-ex,e[1]+z)]
            b.add(V,[(0,1,2,3),(7,6,5,4),(0,3,7,4),(1,5,6,2),(3,2,6,7)],2);
            for q in range(1,9):f=q/9;b.box((e[0]*f,0,a[1]*(1-f)+e[1]*f+.03),(.09,l+2*ex,.09),2)
        b.box((w*.22,l*.2,pk+.1),(.8,.8,1.8),6)
        for sy in(-1,1):
            for zz,nn in((h1*.55,3),(h1+h2*.5,3),(T0+w*.12,1)):
                for q in range(nn):
                    x=(q-(nn-1)/2)*w/3.3;y=sy*(l/2+(.17 if zz>h1 else .04));b.box((x,y,zz),(.95,.12,1.15),5);b.box((x,y+sy*.05,zz),(.75,.1,.95),3);b.box((x,y+sy*.07,zz),(.06,.1,.95),5)
                    for s in(-1,1):b.box((x+s*.72,y+sy*.05,zz),(.42,.08,1.15),4)
                    b.box((x,y+sy*.22,zz-.72),(1.2,.3,.22),8);[b.box((x+random.uniform(-.55,.55),y+sy*random.uniform(.1,.34),zz-.52+random.uniform(-.08,.1)),(.2,.2,.2),7,random.random()) for _ in range(9)]
            b.box((0,sy*(l/2+.75),h1+.1),(w+.2,1.3,.14),8);b.box((0,sy*(l/2+1.35),h1+.95),(w+.2,.1,.12),8);[b.box((q,sy*(l/2+1.35),h1+.5),(.16,.05,.85),1) for q in np.arange(-w/2,w/2+.1,.32)]
        for sx in(-1,1):
            for q in(-1,0,1):
                b.box((sx*(w/2+.03),q*l/3.3,h1*.55),(.12,.95,1.15),5);b.box((sx*(w/2+.08),q*l/3.3,h1*.55),(.1,.75,.95),3);b.box((sx*(w/2+.16),q*l/3.3,h1+h2*.5),(.12,.95,1.05),5);b.box((sx*(w/2+.2),q*l/3.3,h1+h2*.5),(.1,.75,.85),3)
                for s in(-1,1):b.box((sx*(w/2+.18),q*l/3.3+s*.72,h1+h2*.5),(.08,.4,1.05),4)
        Ch.append(b.obj(f'chaletT{v}',ms,smooth=False))
    pts=[]
    def place(cx,cy,sp,n,dm=10):
        t=0
        while n and t<900:
            t+=1;x,y=cx+random.gauss(0,sp),cy+random.gauss(0,sp);d=float(tdist(np.array([x]),np.array([y]))[0][0]);z=float(H(np.array([x]),np.array([y]))[0])
            if d>dm and z>1.3 and all(math.hypot(x-p[0],y-p[1])>15 for p in pts):pts.append((x,y,z));n-=1
    place(60,20,26,11);place(118,8,16,4);place(0,60,30,6);place(-60,-10,18,6);place(-40,60,22,4);place(-140,40,18,4);place(70,130,20,3);p=np.array(pts);w=np.arange(len(p))%3
    for v in range(3):q=w==v;scatter(f'chal{v}',Ch[v],p[q],rg.uniform(0,6.28,q.sum()),rg.uniform(.9,1.1,q.sum()))
    # a small white mosque with a green dome
    b=B();gd=[flat('mw','#fbf7ee',.7),flat('md','#1c8f74',.3,coat=.5),flat('mg','#ffc13a',.25,1),flat('mgl','#27566e',.2)];b.box((0,0,2.4),(10,10,6),0);b.box((0,0,5.5),(10.6,10.6,.4),0);dome=lambda r,h:[(r*math.cos(a)*(1+.10*math.sin(2*a)),h*math.sin(a)) for a in np.linspace(0,math.pi/2-.02,14)]
    b.lathe([(3.7,5.6),(3.7,6.9)],0,32);b.lathe(dome(3.8,4.4),1,32,(0,0,6.9));b.lathe([(.12,0),(.12,.5),(.32,.75),(.06,1.05),(.05,1.6)],2,10,(0,0,11.2))
    for sx in(-1,1):b.lathe([(1,0),(1,12),(1.5,12.3),(1.5,12.9),(.85,12.9),(.85,15.2),(1.1,15.4),(.9,16.2),(.05,18.6)],lambda i,k:1 if i>=6 else 0,20,(sx*6.6,4,0));b.lathe([(.06,0),(.22,.3),(.05,.6),(.04,1.1)],2,8,(sx*6.6,4,18.4))
    for q in(-1,0,1):
        for s in(-1,1):b.box((q*3,s*5.02,2.4),(1.3,.1,2.6),3);b.box((s*5.02,q*3,2.4),(.1,1.3,2.6),3)
    o=b.obj('mosque',gd);o.modifiers.new('e','EDGE_SPLIT').split_angle=.6;x,y=28,28;o.location=(x,y,float(H(np.array([x]),np.array([y]))[0]));o.rotation_euler.z=.5
    # cows
    b=B();cm=[flat('cw','#fffaf2',.8),flat('cb','#5a3420',.8),flat('cp','#f3a9a0',.7),flat('cg','#ffc13a',.3,1)]
    b.box((0,0,1.05),(.85,1.75,.85),0);b.box((.2,.35,1.12),(.5,.6,.86),1);b.box((-.25,-.45,1.2),(.42,.6,.64),1);b.box((0,1.15,1.5),(.5,.6,.55),0);b.box((0,1.48,1.38),(.42,.2,.32),2);b.box((.38,1.05,1.65),(.32,.1,.16),1);b.box((-.38,1.05,1.65),(.32,.1,.16),1);b.box((0,.93,1.02),(.2,.2,.24),3);[b.box((sx*.28,sy*.65,.32),(.22,.22,.68),0) for sx in(-1,1) for sy in(-1,1)]
    c=b.obj('cowT',cm,smooth=False);bv=c.modifiers.new('b','BEVEL');bv.width=.09;bv.segments=2;q=[]
    while len(q)<34:
        i=random.randrange(len(pa.P));o=random.uniform(6,17)*random.choice((-1,1));x,y=(pa.P[i]+pa.R[i]*o)[:2];d=float(tdist(np.array([x]),np.array([y]))[0][0]);z=float(H(np.array([x]),np.array([y]))[0])
        if d>5.5 and z>1.4 and all(math.hypot(x-p[0],y-p[1])>8 for p in pts):q.append((x,y,z))
    scatter('cows',c,q,rg.uniform(0,6.28,len(q)),rg.uniform(.9,1.15,len(q)))
def balloons():
    pal=[('#ffd338','#19a7a0'),('#a24bd6','#ffe14d'),('#ff5b3a','#ffd338'),('#27b3d8','#ffffff'),('#ff6fa5','#fff1c9'),('#5cc24a','#fff27a')];bas=flat('basket','#9a5a2a',.8);bl=[]
    for v,(a,c) in enumerate(pal):
        b=B();pr=[(.55,-4.6),(1.3,-3.6),(2.3,-2.2),(3.1,-.7),(3.4,.7),(3.2,2),(2.5,3.1),(1.4,3.8),(.05,4.05)];b.lathe(pr,lambda i,k:(i+k//2)%2,24);b.box((0,0,-6.6),(1.1,1.1,.9),2);[b.box((x*.5,y*.5,-5.4),(.05,.05,1.7),2) for x in(-1,1) for y in(-1,1)]
        bl.append(b.obj(f'balT{v}',[flat(f'b{v}a',a,.5,trans=.25),flat(f'b{v}b',c,.5,trans=.25),bas]))
    P=[]
    while len(P)<54:
        a=random.uniform(0,6.28);r=random.uniform(50,260);x,y=r*math.cos(a),r*math.sin(a);d=float(tdist(np.array([x]),np.array([y]))[0][0]);z=random.uniform(24,78)
        if d>16:P.append((x,y,z))
    P=np.array(P);w=np.arange(54)%6
    for v in range(6):scatter(f'bal{v}',bl[v],P[w==v],rg.uniform(0,6.28,(w==v).sum()),rg.uniform(.9,1.6,(w==v).sum()))
def clouds():
    import bmesh;m,t=mat('cloud');nz=t.n('ShaderNodeSeparateXYZ',{0:t.n('ShaderNodeNewGeometry').outputs['Normal']}).outputs[2];c=t.mix(t.rng(nz,-.9,.5),lin('#b9cfee'),lin('#ffffff'));t.out(t.n('ShaderNodeAddShader',{0:t.n('ShaderNodeEmission',{'Color':c,'Strength':.62}).outputs[0],1:t.n('ShaderNodeBsdfDiffuse',{'Color':(.42,.42,.42,1)}).outputs[0]}).outputs[0]);cl=[]
    for v in range(4):
        mb=D.metaballs.new(f'mb{v}');mb.resolution=.35;mb.render_resolution=.35;o=D.objects.new(f'mb{v}',mb);bpy.context.scene.collection.objects.link(o)
        mb.threshold=.25
        for q in range(30):
            e=mb.elements.new();x=random.gauss(0,3.4);x=max(-6.5,min(6.5,x));e.co=(x,random.gauss(0,1.1),abs(random.gauss(0,1.25))*max(.15,1-abs(x)/7));e.radius=random.uniform(2.2,3.3)*max(.6,1-abs(x)/14)
        bpy.context.view_layer.update();me=D.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));D.objects.remove(o);me.materials.clear();me.materials.append(m)
        for q in me.vertices:
            p=q.co;q.co=p+p.normalized()*(.42*noise.fractal(p*.8,1,2,5))
        me.polygons.foreach_set('use_smooth',np.full(len(me.polygons),True));o=D.objects.new(f'cloudT{v}',me);bpy.context.scene.collection.objects.link(o);cl.append(o)
    n=46;a=np.arange(n)*2.39996+rg.uniform(-.2,.2,n);r=rg.uniform(500,1500,n);P=np.c_[r*np.cos(a),r*np.sin(a),r*rg.uniform(.34,.80,n)+90];w=np.arange(n)%4
    for v in range(4):q=w==v;s=scatter(f'cl{v}',cl[v],P[q],a[q]+math.pi/2,r[q]*rg.uniform(.014,.030,q.sum()));s.visible_shadow=False
# ---------- rings
def rings():
    gold=flat('gold','#ffb51e',.22,1,emit=.30);gw=flat('goldw','#ffb914',.25,.85,emit=.55);m,t=mat('disc');t.out(t.n('ShaderNodeMixShader',{0:t.rng(t.n('ShaderNodeCameraData').outputs['View Distance'],5,17,0,.52),1:t.n('ShaderNodeBsdfTransparent').outputs[0],2:t.n('ShaderNodeEmission',{'Color':lin('#0a4f58'),'Strength':.7}).outputs[0]}).outputs[0]);RO=2.95
    b=B()
    def tor(R0,r,mi,n=72,k=10):
        V=[((R0+r*math.cos(q))*math.cos(a),(R0+r*math.cos(q))*math.sin(a),r*math.sin(q)) for a in np.linspace(0,math.tau,n,endpoint=False) for q in np.linspace(0,math.tau,k,endpoint=False)];b.add(V,[(i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+(j+1)%k,i*k+(j+1)%k) for i in range(n) for j in range(k)],mi)
    tor(RO,.10,0);tor(RO-.42,.028,0)
    for q in range(16):a=q*math.tau/16;b.box(((RO-.21)*math.cos(a),(RO-.21)*math.sin(a),0),(.42,.05,.05),0,a)
    b.add([(RO*math.cos(a),RO*math.sin(a),-.05) for a in np.linspace(0,math.tau,72,endpoint=False)],[tuple(range(72))],1);ringme=b.obj('ringT',[gold,m],link=False).data;wm=[]
    for i,ph in enumerate(words.PHRASES):
        c=D.curves.new(f'w{i}','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=.10;c.bevel_depth=.022;c.bevel_resolution=1
        for pl in [c for o,h in words.solid(ph,4.5,3.7,.022) for c in [o]+h]:s=c.splines.new('POLY');s.points.add(len(pl)-1);s.points.foreach_set('co',np.array([(x,y,0,1) for x,y in pl],np.float32).ravel());s.use_cyclic_u=True
        o=D.objects.new('t',c);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.update();me=D.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));D.objects.remove(o);me.materials.clear();me.materials.append(gw);wm.append(me)
    out=[]
    for k,h in enumerate(pa.hits):
        p,T,U=(pa.at(h,A) for A in(pa.P,pa.T,pa.U));z=-Vector(T).normalized();up=Vector(U)*.55+Vector((0,0,.45));x=up.cross(z).normalized();y=z.cross(x);Mx=Matrix((x,y,z)).transposed().to_4x4();Mx.translation=Vector(p)+Vector(U)*2.25;r=D.objects.new(f'ring{k}',ringme);w=D.objects.new(f'word{k}',wm[k%5])
        for o in(r,w):bpy.context.scene.collection.objects.link(o);o.matrix_world=Mx;o.visible_shadow=o is r
        out.append((r,w,Mx))
    return out
def light():
    w=D.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;w.cycles.sampling_method='NONE';t=NT(w);z=t.n('ShaderNodeSeparateXYZ',{0:t.n('ShaderNodeTexCoord').outputs['Generated']}).outputs[2];c=t.mix(t.rng(z,-.02,.22),lin('#cfe6fb'),lin('#69aeee'));c=t.mix(t.rng(z,.15,.8),c,lin('#1f66c4'));t.t.links.new(t.n('ShaderNodeBackground',{'Color':c,'Strength':1.0}).outputs[0],t.n('ShaderNodeOutputWorld').inputs[0])
    s=D.lights.new('sun','SUN');s.energy=4.6;s.angle=.012;s.color=(1,.93,.80);o=D.objects.new('sun',s);o.rotation_euler=(math.radians(48),0,math.radians(-35));bpy.context.scene.collection.objects.link(o)
def build():light();land();track();plants();village();balloons();clouds();return rings()
