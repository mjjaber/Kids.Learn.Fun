from yusuf import *
from random import Random
import os
HERE=os.path.dirname(os.path.abspath(__file__))
cl=lambda x,a=0,b=1:min(b,max(a,x))
def ss(a,b,x):x=cl((x-a)/(b-a));return x*x*(3-2*x)
def pop(a,x,d=.45):  # overshooting pop-in
    u=cl((x-a)/d);return 0 if u<=0 else 1+2.4*(u-1)**3+1.4*(u-1)**2
mix=lambda a,b,u:a+(b-a)*u
vmix=lambda a,b,u:tuple(mix(p,q,u) for p,q in zip(a,b))
AR=os.environ.get('QLANG')=='ar'  # Arabic: labels are mirrored here because these two scenes are flipped to run right to left
def arabic(s):
    import arabic_reshaper,unicodedata
    from fontTools.ttLib import TTFont
    c=TTFont(HERE+'/fonts/Lalezar.ttf').getBestCmap();return ''.join(x if ord(x) in c else unicodedata.normalize('NFKC',x) for x in arabic_reshaper.reshape(s))[::-1]
def text(s,size,m,loc,par=None,ex=.05,rot=(pi/2,0,0),bev=.004):
    f=D.fonts.load(HERE+'/fonts/'+('Lalezar.ttf' if AR else 'FredokaBold.ttf'),check_existing=True);c=D.curves.new('t','FONT');c.body=arabic(s) if AR else s;c.font=f;c.size=size;c.extrude=ex;c.bevel_depth=bev;c.bevel_resolution=2;c.space_character=1.0 if AR else 1.05;c.align_x='CENTER';c.align_y='CENTER';c.materials.append(m)
    return put(D.objects.new('t',c),par,None,loc,rot,(-1.55,1.55,.45) if AR else None)
def world(bottom,mid,top,amb,strength):
    """Camera sees a vertical gradient, everything else gets a flat ambient colour."""
    S=bpy.context.scene;w=S.world=D.worlds.new('w');w.use_nodes=True;n=w.node_tree.nodes;l=w.node_tree.links;n.clear()
    o=n.new('ShaderNodeOutputWorld');mx=n.new('ShaderNodeMixShader');lp=n.new('ShaderNodeLightPath');a=n.new('ShaderNodeBackground');b=n.new('ShaderNodeBackground')
    a.inputs[0].default_value=lin(amb);a.inputs[1].default_value=strength;r=n.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].color=lin(bottom);e[1].color=lin(top);k=e.new(.45);k.color=lin(mid)
    t=n.new('ShaderNodeTexCoord');x=n.new('ShaderNodeSeparateXYZ');l.new(t.outputs['Window'],x.inputs[0]);l.new(x.outputs['Y'],r.inputs[0]);l.new(r.outputs[0],b.inputs[0]);b.inputs[1].default_value=1.0
    l.new(lp.outputs['Is Camera Ray'],mx.inputs[0]);l.new(a.outputs[0],mx.inputs[1]);l.new(b.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],o.inputs[0]);return r
def cam(lens=50):
    c=D.cameras.new('c');c.lens=lens;c.sensor_fit='VERTICAL';c.sensor_height=36;o=put(D.objects.new('c',c));bpy.context.scene.camera=o
    def aim(p,q,roll=0,fs=None):
        o.location=p;o.rotation_euler=((V(q)-V(p)).to_track_quat('-Z','Y').to_matrix()@M.Rotation(roll,3,'Z')).to_euler()
    return o,aim
def dots(n,seed,area,r,m,par=None):
    R=Random(seed)
    def f(b):
        for _ in range(n):
            p=[R.uniform(*a) for a in area];q=bmesh.ops.create_icosphere(b,subdivisions=2,radius=r*.8*(.4+R.random()**3*1.6))['verts'];bmesh.ops.translate(b,vec=p,verts=q)
    return put(bmo(f),par,m)
def cloud(loc,s,m,seed=0,par=None):
    R=Random(seed);e=empty(loc,par,sc=s)
    for i in range(7):
        x=(i-3)*.32;h=.42-.024*(i-3)**2+R.uniform(-.05,.07);sph((h,h*.8,h),(x,R.uniform(-.1,.1),h*.55),m,e,seg=28)
    return e
def archpts(w,h,n=14):  # pointed arch outline, base centred at origin
    s=h-w*.72;P=[(-w/2,0),(-w/2,s)]
    for i in range(1,n+1):
        u=i/n;P.append(((1-u)**2*-w/2+2*u*(1-u)*(-w/2*.98),(1-u)**2*s+2*u*(1-u)*(s+w*.46)+u*u*h))
    return P+[(-x,y) for x,y in P[-2::-1]]
def prism(pts,d,m,par=None,loc=(0,0,0)):  # mesh prism in XZ, depth along y
    n=len(pts);vs=[(x,-d/2,z) for x,z in pts]+[(x,d/2,z) for x,z in pts];fs=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    me=D.meshes.new('pr');me.from_pydata(vs,[],fs);o=D.objects.new('pr',me);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);return put(o,par,m,loc,smooth=False)
def cut(o,c):
    x=o.modifiers.new('c','BOOLEAN');x.operation='DIFFERENCE';x.object=c;x.solver='EXACT';c.hide_render=True
def outline(pts,r,m,par,loc,closed=False):
    P=[(x,0,z) for x,z in pts]+([(pts[0][0],0,pts[0][1])] if closed else [])
    c=D.curves.new('ol','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=4;s=c.splines.new('POLY');s.points.add(len(P)-1)
    for i,p in enumerate(P):s.points[i].co=(*p,1)
    c.materials.append(m);return put(D.objects.new('ol',c),par,None,loc)
def lantern(loc,s,par=None,power=18,chain=3):
    e=empty(loc,par,sc=s);g=mat('gold');gl=mat('lamp','#ffb24a',.3,emit=5,ecol='#ff9a30')
    tube([(0,0,0),(0,0,-chain*.5),(0,0,-chain)],.012,g,e);b=empty((0,0,-chain),e)
    lathe([(.02,0),(.06,-.03),(.10,-.12),(.20,-.20),(.23,-.24),(.21,-.26)],g,b,seg=8,sub=0);lathe([(.17,-.26),(.21,-.42),(.17,-.62)],gl,b,seg=8,sub=0);lathe([(.19,-.61),(.22,-.64),(.18,-.70),(.06,-.76),(.001,-.80)],g,b,seg=8,sub=0)
    for i in range(8):a=2*pi*i/8;tube([(.178*cos(a),.178*sin(a),-.26),(.222*cos(a),.222*sin(a),-.42),(.178*cos(a),.178*sin(a),-.62)],.012,g,b)
    light('POINT',(0,-.45,-.45),'#ffa84d',power*s*s,.2,par=b);return e

def town():
    world('#3b3a8c','#232a6e','#0c1240','#4a5cc8',.55);C,aim=cam(42);R=Random(5)
    cols=['#5a6fc0','#7a6cc4','#4d86b8','#9a78bd','#5f93b3','#6b62b5'];roofs=['#3a3f8f','#58409a','#2f5a90']
    dkw=mat('wd','#1b2050',.3,coat=.6);trim=mat('trim','#c9cff5',.7);wood=mat('wood','#7a4c33',.6);g=mat('gold','#f5b942',.28,metal=.85);green=mat('leaf','#2d8a6b',.6);street=mat('street','#4650a0',.85)
    box((60,60,.2),(0,10,-.1),street,bev=0)
    def house(x,y,w,h,d,c,dome):
        m=mat('h'+c,c,.85,noise=(14,.35));box((w,d,h),(x,y,h/2),m,bev=.09);box((w+.16,d+.16,.14),(x,y,h),trim,bev=.05)
        if dome:lathe([(w*.36,0),(w*.38,.1),(w*.34,w*.24),(w*.18,w*.42),(.001,w*.52)],mat('r'+dome,dome,.45,coat=.3),loc=(x,y,h+.05));sph(.06,(x,y,h+w*.52+.1),g,seg=16)
        for i in(-1,1):
            for z in([h*.62] if h<2.4 else [h*.34,h*.72]):
                prism(archpts(w*.2,w*.34),.06,dkw,loc=(x+i*w*.24,y-d/2-.01,z-w*.17));outline(archpts(w*.2,w*.34),.028,trim,None,(x+i*w*.24,y-d/2-.03,z-w*.17),True)
    for i,(x,y,w,h) in enumerate([(-3.1,1.0,2.3,2.3),(3.15,.8,2.3,2.7),(-5.6,2.4,2.4,3.1),(5.7,2.6,2.4,2.2),(-1.7,4.2,2.4,3.9),(1.9,4.6,2.5,4.3),(-4.3,5.4,2.5,3.5),(4.7,5.6,2.6,3.6),(-7,7,3,4.2),(7.2,7.4,3,4.5),(-2.8,8.6,2.8,4.6),(3,9,2.8,5.0),(-3.4,-2.4,2.2,1.7),(3.6,-2.6,2.2,1.5)]):house(x,y,w,h,2,cols[i%6],roofs[i%3] if i%2==0 else None)
    # mosque behind
    mq=mat('mq','#aab4ee',.7);teal=mat('teal','#2aa39a',.35,coat=.5);box((4.4,3,4.6),(0,14,2.3),mq,bev=.1);lathe([(1.7,0),(1.85,.3),(1.75,1.0),(1.1,1.9),(.35,2.5),(.001,2.9)],teal,loc=(0,14,4.6))
    crescent(.34,.06,mat('goldE','#ffd36b',.3,emit=1.2),loc=(0,14,8.0))
    for sg in(-1,1):
        lathe([(.42,0),(.40,6.3),(.62,6.5),(.62,6.75),(.34,6.8),(.32,8.0),(.45,8.1),(.40,8.3),(.18,9.1),(.001,9.6)],mq,loc=(sg*3.3,13.2,0),seg=24);torus(.60,.05,mat('goldE'),loc=(sg*3.3,13.2,6.78))
    # hero house
    hm=mat('hero','#e9a679',.85,noise=(14,.35));W=box((2.9,2,3.2),(0,0,1.6),hm,bev=.10);A=archpts(1.25,1.45);k=prism(A,1.9,hm,loc=(0,-.35,1.33));cut(W,k)
    box((3.1,2.2,.16),(0,0,3.2),trim,bev=.05);lathe([(.95,0),(1.02,.15),(.93,.6),(.5,1.05),(.001,1.35)],teal,loc=(0,0,3.25));sph(.08,(0,0,4.68),g,seg=16);outline(A,.06,trim,None,(0,-1.03,1.33),True);box((1.6,.36,.12),(0,-1.15,1.28),trim,bev=.04)
    inner=mat('inner','#ffcf8a',.8,emit=.0,ecol='#ffb45c')
    for sg in(-1,1):
        box((.42,.07,1.02),(sg*.90,-1.07,1.86),mat('shut','#1f8f86',.6),bev=.03,rot=(0,0,-sg*.25))
        for j in range(4):box((.32,.03,.05),(sg*.90,-1.12,1.52+j*.22),mat('shut2','#38b5a5',.6),bev=.012,rot=(0,0,-sg*.25))
    for i in range(9):sph((.10,.10,.09),(-.66+i*.165,-1.24,1.42),green,seg=14);
    for i in range(7):sph(.045,(-.58+i*.19,-1.33,1.48+.03*(i%2)),mat('fl'+str(i%2),['#ff7fa8','#ffd76b'][i%2],.6),seg=12)
    dp=archpts(.75,1.12);prism(dp,.08,wood,loc=(0,-1.0,0));outline(dp,.05,trim,None,(0,-1.04,0));sph(.035,(.22,-1.07,.5),g,seg=12)
    yl=light('POINT',(0,-.55,2.45),'#ffb765',0,.25);spill=light('AREA',(0,-1.3,2.0),'#ffa64d',0,.9,(0,-5,0))
    y=Yusuf(empty((0,-.30,.92),sc=.62))
    for x,yy,s in((-1.9,-1.7,1),(1.95,-1.5,1.15)):
        lathe([(.20,0),(.25,.05),(.27,.32),(.30,.36)],mat('pot','#c8694a',.7),loc=(x,yy,0));[sph((.26*s,.26*s,.30*s),(x+dx,yy,.55+dz),green,seg=20) for dx,dz in((-.12,0),(.13,.03),(0,.22))]
    crescent(1.55,.25,mat('moon','#fff0c2',.5,emit=1.7,ecol='#ffe7a8'),loc=(3.1,22,12.8),rot=(0,-.5,0));dots(170,3,((-14,14),(24,25),(3,24)),.05,mat('star','#ffffff',.5,emit=3))
    cm=mat('cloudn','#7f86d8',.9);cl1=[cloud((-5,17,9.2),2.0,cm,1),cloud((5.4,18,7.6),2.2,cm,2),cloud((-3,20,14.5),1.7,cm,4)]
    light('SUN',(5,-6,12),'#a9b8ff',2.0,.12,(0,2,0));light('AREA',(-6,-9,7),'#ff9ed0',260,5,(0,0,1))
    def fr(t,T):
        u=ss(-.4,T+.3,t);aim(vmix((.7,-15.5,5.6),(.05,-6.3,2.35),u),vmix((0,2,4.9),(0,0,2.02),u));on=ss(1.95,2.12,t)
        yl.data.energy=34*on;spill.data.energy=30*on;inner.node_tree.nodes
        s=ss(2.0,2.5,t);st=ss(2.3,2.8,t)*(1-ss(3.35,3.75,t));w=ss(3.45,3.8,t)
        f=lambda sg:vmix((sg*.40,-.05,.60),(sg*.50,-.12,1.62),st);e=lambda sg:vmix((sg*.40,.02,.80),(sg*.56,0,1.28),st)
        L=(f(1),e(1),(pi*(1-st),0,0),'fist');Rr=(f(-1),e(-1),(pi*(1-st),0,0),'fist')
        if w>.02:
            wv=sin((t-3.45)*13)*.28*w;L=(vmix((.40,-.05,.60),(.50,-.22,1.12),w),vmix((.4,.02,.8),(.44,-.05,.82),w),(pi*(1-w),wv,0),'open')
        y.root.location.z=-1.65*(1-s);y.pose(L=L,R=Rr,blink=max(st,.0) if t<3.5 else ss(3.95,4.0,t)-ss(4.05,4.1,t),mouth='open' if .3<st or w>.4 else 'smile',talk=.6+.5*st,head=(-.18*st,.05*w,0),brow=.4+.6*w)
        for i,c in enumerate(cl1):c.location.x+=.004*(1 if i%2 else -1)
    return fr

def room(mode):
    dawn=mode=='end'
    world('#141a4a','#141a4a','#141a4a','#5a62c0',.42);C,aim=cam(50)
    wall=mat('wall','#35479c',.9,noise=(9,.4));gold=mat('gold','#f5b942',.28,metal=.85);trim=mat('trimr','#f1dcb4',.6);wood=mat('plank','#8a5534',.45,coat=.25);wood2=mat('plank2','#7a482b',.45,coat=.25)
    for i in range(16):box((.56,9,.1),(-4.2+i*.56,-1.5,-.05),wood if i%2 else wood2,bev=.012,seg=2)
    B=box((9,.3,6),(0,2.3,3),wall,bev=0);A=archpts(2.2,3.25);k=prism(A,1.2,wall,loc=(0,2.3,.95));cut(B,k);outline(A,.07,trim,None,(0,2.13,.95),True);outline(archpts(2.44,3.5),.03,gold,None,(0,2.13,.85),True);box((2.7,.5,.12),(0,2.1,.90),trim,bev=.04);box((9,.08,.24),(0,2.12,.12),trim,bev=.03)
    # sky outside
    sk=D.materials.new('sky');sk.use_nodes=True;n=sk.node_tree.nodes;l=sk.node_tree.links;n.clear();o=n.new('ShaderNodeOutputMaterial');e=n.new('ShaderNodeEmission');r=n.new('ShaderNodeValToRGB');tc=n.new('ShaderNodeTexCoord');sx=n.new('ShaderNodeSeparateXYZ');l.new(tc.outputs['Generated'],sx.inputs[0]);l.new(sx.outputs['Z'],r.inputs[0]);l.new(r.outputs[0],e.inputs[0]);l.new(e.outputs[0],o.inputs[0]);e.inputs[1].default_value=1
    q=r.color_ramp.elements;q[0].position=.18;q[0].color=lin('#ff9d7a' if dawn else '#4a56c4');q[1].position=.8;q[1].color=lin('#1c2a78' if dawn else '#0f1650');q.new(.42).color=lin('#8a62b8' if dawn else '#2a3596')
    put(bmo(lambda b:bmesh.ops.create_cube(b,size=1)),None,sk,(0,9,4),None,(16,.1,12),smooth=False)
    mo=crescent(.62,.12,mat('moon','#fff0c2',.5,emit=2.2,ecol='#ffe7a8'),loc=(.35,7.6,4.75),rot=(0,-.5,0));dots(110,8,((-5,5),(8.4,8.6),(1,9)),.022,mat('star','#ffffff',.5,emit=3.5))
    cloud((-1.7,7.8,1.5),.9,mat('cloudr','#e79ab8' if dawn else '#6c78d8',.9,emit=.25),3);cloud((1.9,8,1.1),1.0,mat('cloudr'),5);dk=mat('sil','#25307f',.9)
    lathe([(.7,0),(.78,.2),(.7,.6),(.35,.95),(.001,1.25)],dk,loc=(-.55,7.4,1.5));box((1.8,.5,1.8),(-.55,7.5,.65),dk,bev=.03);lathe([(.13,0),(.13,2.2),(.2,2.25),(.2,2.35),(.1,2.4),(.1,2.8),(.001,3.2)],dk,loc=(.75,7.4,.6),seg=20)
    # rug
    rug=empty((0,0,0));rm=mat('rug','#12806f',.95,sheen=.6,noise=(120,.6));cr=mat('rugc','#f3dfae',.95,sheen=.5,noise=(120,.5));rd=mat('rugr','#b8433f',.95,sheen=.5,noise=(120,.5))
    rw,rl=1.75,3.1;box((rw,rl,.03),(0,0,.015),rm,rug,bev=.012);box((rw-.16,rl-.16,.03),(0,0,.021),cr,rug,bev=.004);box((rw-.24,rl-.24,.03),(0,0,.026),rd,rug,bev=.004);box((rw-.46,rl-.46,.03),(0,0,.031),cr,rug,bev=.004);box((rw-.52,rl-.52,.03),(0,0,.036),rm,rug,bev=.004)
    ap=prism(archpts(.95,2.1),.012,cr,rug,(0,.95,.054));ap.rotation_euler=(pi/2,0,0);ap2=prism(archpts(.85,1.96),.012,mat('rugd','#0c5f58',.95,sheen=.5),rug,(0,.90,.060));ap2.rotation_euler=(pi/2,0,0)
    for i in range(26):
        for sg in(-1,1):capsule((-rw/2+.035+i*.0672,sg*rl/2,.014),(-rw/2+.035+i*.0672,sg*(rl/2+.11),.010),.010,cr,rug)
    # furniture
    lamps=[lantern((-1.12,.9,5.4),1.0,power=26,chain=2.3),lantern((1.18,1.3,5.6),.8,power=22,chain=2.0),lantern((-.75,1.7,5.6),.6,power=14,chain=1.7)]
    sh=mat('shelf','#6b3f2a',.5,coat=.2);box((1.0,.42,.75),(1.95,1.75,.38),sh,bev=.04);cs=['#e8685a','#f2b64c','#3fb6a8','#8d7be0','#f08bb0']
    for i in range(5):box((.10,.26,.34+.05*(i%3)),(1.6+i*.125,1.72,.93+.025*(i%3)),mat('bk%d'%i,cs[i],.6),bev=.012,rot=(0,.12 if i==4 else 0,0))
    leaf=mat('leaf','#2f9a72',.5,coat=.2);lathe([(.20,0),(.26,.06),(.28,.36),(.31,.42),(.27,.42)],mat('pot','#d9794f',.7),loc=(-1.75,1.55,0))
    for i in range(11):
        a=i*2.4;L=.55+.35*((i*7)%5)/5;d=(cos(a)*.42,sin(a)*.3);P=[(0,0,0),(d[0]*.3,d[1]*.3,L*.6),(d[0],d[1],L)];tube(P,.012,leaf,loc=(-1.75,1.55,.4));sph((.10,.025,.19),(-1.75+d[0],1.55+d[1],.42+L),leaf,rot=(0,cos(a)*.8,a*.2),seg=20)
    motes=[sph(.014+.012*((i*37)%7)/7,(0,0,0),mat('mote','#ffd27a',.5,emit=9,ecol='#ffc25a'),seg=10) for i in range(34)]
    light('AREA',(.9,5.6,5.4),'#8fa8ff' if not dawn else '#ffb09a',620,1.6,(0,-.4,.3));key=light('AREA',(-2.6,-3.6,3.4),'#ffd0a0',250,2.2,(0,0,.9));light('AREA',(3,-3,2),'#c9a4ff',90,3,(0,0,1))
    y=Yusuf()
    if mode=='sujood':
        rug.rotation_euler=(0,0,pi/2+.30-pi);y.root.rotation_euler=(0,0,-pi/2+.30);y.root.location=(.10,.0,.045);rug.location=(-.0,.0,0)
    else:y.root.location=(0,-.05 if mode=='dua' else .1,.05)
    def fr(t,T):
        for i,l in enumerate(lamps):l.rotation_euler=(.02*sin(t*1.3+i),.035*sin(t*1.1+i*2),0)
        for i,m in enumerate(motes):
            u=(i*.618+t*(.10+.05*((i*13)%5)/5))%1;a=i*2.399+t*.35;r=.55+.75*((i*29)%11)/11;m.location=(r*cos(a),r*sin(a)*.7-.1,.15+u*3.2);m.scale=(max(.0005,sin(pi*u)*(.0055+.0065*((i*37)%7)/7)*(1 if mode!='end' else .7)),)*3
        u=t/T
        if mode=='sujood':y.sujood(sin(t*2.4));aim(vmix((.9,-6.0,1.75),(-.35,-5.1,1.35),ss(-.2,1.2,u)),(-.02,.35,1.22))
        elif mode=='dua':
            b=sin(t*1.8)*.008;L=lambda sg:((sg*.098,-.43,.93+b),(sg*.37,-.20,.76),(-.72,0,pi-sg*.22),'open');up=ss(2.5,3.1,t)
            y.pose(kneel=1,blink=1-up if up<.5 else 1-up,L=L(1),R=L(-1),head=(-.10-.12*up,0,.03*sin(t)),look=(.0,.75*up),brow=.5+.5*up,body=(0,0,b))
            aim(vmix((.35,-5.6,1.5),(0,-4.1,1.42),ss(-.1,1.1,u)),vmix((0,.3,1.52),(0,.3,1.40),ss(0,1,u)))
        else:
            j=abs(sin((t-.05)*7))*.06*(1-ss(1.0,1.3,t));w=ss(.05,.35,t);two=t>1.05;wv=sin(t*12)*.25
            R=(vmix((-.40,-.05,.60),(-.50,-.24,1.10),w),vmix((-.4,.02,.8),(-.45,-.06,.80),w),(0,.0 if two else -wv,0),'two' if two else 'open')
            y.pose(R=R,head=(0,.09*ss(1,1.3,t),.10*sin(t*1.5)),mouth='open',talk=.8+.3*abs(sin(t*9)) if t<2 else .9,blink=ss(2.18,2.24,t)-ss(2.30,2.36,t),brow=.7,body=(0,0,j));aim(vmix((.3,-6.6,1.7),(0,-5.5,1.62),ss(-.1,1,u)),(0,.2,1.62))
    return fr

def stage(mode):
    pal={'when':('#5b3fa8','#2f3596','#0e1450'),'long':('#1f7f9a','#25519f','#131a5c'),'often':('#b0528f','#5a3da0','#1b1c62')}[mode]
    world(*pal,'#7d84e0',.55);C,aim=cam(50);gold=mat('gold','#f5b942',.28,metal=.85);cr=mat('cream','#fff1d6',.6);goldE=mat('goldE','#ffc94d',.35,emit=1.1,ecol='#ffb52e');cm=mat('cl','#c9c4ff',.95,sss=.0);dim=mat('dim','#4d57b8',.5,coat=.4)
    lathe([(.001,.0),(1.42,.0),(1.46,-.03),(1.46,-.20),(1.42,-.24),(.001,-.24)],cr,sub=0,seg=96);torus(1.46,.028,gold,loc=(0,0,-.115));lathe([(.001,-.24),(1.85,-.24),(1.90,-.28),(1.90,-.5),(.001,-.5)],mat('pod','#6a62d0',.6),sub=0,seg=96);torus(1.90,.028,gold,loc=(0,0,-.38))
    cs=[cloud((-1.9,1.1,-.9),1.25,cm,1),cloud((1.9,.9,-1.0),1.35,cm,2),cloud((0,-1.55,-1.45),1.2,cm,3),cloud((-2.3,3.6,2.0),.9,cm,4),cloud((2.4,3.9,3.1),.95,cm,5),cloud((-1.5,-1.7,-1.9),1.1,cm,6),cloud((1.6,-1.8,-1.9),1.1,cm,7)]
    dots(90,11,((-6,6),(7,9),(-3,9)),.024,mat('star','#ffffff',.5,emit=3));hang=[]
    for i,(x,z,s) in enumerate([(-1.75,4.9,.15),(1.72,5.05,.13),(-1.45,3.0,.10),(1.62,2.55,.11)]):
        e=empty((x,1.6,9));tube([(0,0,0),(0,0,(z-9)/2),(0,0,z-9)],.006,gold,e);star(s,.05,goldE,e,(0,0,z-9-s*.8));hang.append(e)
    light('AREA',(-3,-4.5,5),'#ffd2a0',430,2.4,(0,0,1.6));light('AREA',(3.6,2.6,4),'#86a4ff',420,2,(0,0,1.6));light('AREA',(3.2,-4,1.4),'#ff8fc8',110,3,(0,0,1.4));y=Yusuf();idle=lambda t:dict(blink=max(0,1-abs(t%2.3-1.4)/.09))
    up=lambda sg,w,z=1.12,x=.50:(vmix((sg*.40,-.05,.60),(sg*x,-.18,z),w),vmix((sg*.4,.02,.8),(sg*.47,-.02,.84),w))
    def base(t):
        for i,h in enumerate(hang):h.rotation_euler=(0,.02*sin(t*1.4+i*1.7),0)
        for i,c in enumerate(cs):c.location.x+=.0022*(1 if i%2 else -1)
    if mode=='when':
        o=empty((0,.55,2.42));R0,R1=1.12,1.40;segs=[]
        for i in range(3):
            a1=pi-i*pi/3-.03;a0=pi-(i+1)*pi/3+.03;P=[(R1*cos(a),R1*sin(a)) for a in[mix(a0,a1,k/24) for k in range(25)]]+[(R0*cos(a),R0*sin(a)) for a in[mix(a1,a0,k/24) for k in range(25)]]
            m=[mat('seg0','#7a6be6',.4,coat=.5),mat('seg1','#5a7cf0',.4,coat=.5),mat('seg2','#ffc13b',.35,coat=.5,emit=.0,ecol='#ffae2b')][i];segs.append(poly(P,.14,m,o,bev=.03))
        g2=mat('seg2').node_tree.nodes;pb=next(x for x in g2 if x.type=='BSDF_PRINCIPLED')
        mk=empty(par=o);sph(.215,(0,-.12,0),mat('mk','#1d2470',.4,coat=.6),mk);crescent(.13,.05,mat('moon','#fff0c2',.5,emit=1.8,ecol='#ffe7a8'),mk,(-.01,-.34,0),(0,-.5,0),bev=.015)
        for x,s in((-1.18,'العشاء' if AR else 'ISHA'),(1.18,'الفجر' if AR else 'FAJR')):text(s,.27,mat('txt','#ffffff',.4,emit=.25),(x,-.1,-.24),o)
        st=star(.30,.10,goldE,o,(0,-.05,.42));
        def fr(t,T):
            base(t);o.scale=(max(.001,pop(.0,t,.5)),)*3;g=ss(.75,2.35,t);h=ss(2.65,3.0,t);a=pi-mix(.0,pi*.835,g*.8+h*.2)
            mk.location=(1.26*cos(a),-.05,1.26*sin(a));pb.inputs['Emission Strength'].default_value=1.3*h*(.75+.25*sin(t*7));segs[2].scale=(1+.07*h*abs(sin(t*5)),)*3;s=max(.001,pop(2.65,t));st.scale=(s,)*3;st.rotation_euler=(0,.3*sin(t*3),0)
            w=ss(.25,.6,t)*(1-ss(2.3,2.6,t));w2=ss(2.4,2.75,t);Lp=up(1,w2,1.28);Rp=up(-1,w,1.18)
            y.pose(R=(*Rp,(pi*(1-w),-.25*w,0),'open' if w>.3 else 'fist'),L=(*Lp,(pi*(1-w2),.3*w2,0),'open' if w2>.3 else 'fist'),head=(-.10,0,mix(-.22,.28,ss(.8,2.9,t))),look=(mix(-.7,.8,ss(.7,2.6,t)),.8),mouth='open' if h>.3 or t<.6 else 'smile',talk=.85,brow=.6+.4*h,**idle(t))
            aim((mix(-.35,.35,t/T),-8.4,2.4),(0,.2,2.12))
    elif mode=='long':
        o=empty((0,.55,3.22));lathe([(.001,0),(.98,0),(1.02,.03),(1.02,.18),(.98,.22),(.001,.22)],mat('teal2','#23b3a3',.4,coat=.5),o,rot=(pi/2,0,0),sub=0,seg=96);torus(1.0,.075,gold,o,(0,-.20,0),(pi/2,0,0));sph((.86,.03,.86),(0,-.22,0),cr,o,seg=64)
        for i in range(12):a=pi/2-i*pi/6;box((.045 if i%3 else .07,.03,.10 if i%3 else .16),(.70*cos(a),-.265,.70*sin(a)),mat('tick','#2b3180',.5),o,(0,-a+pi/2,0),bev=.01)
        for sg in(-1,1):sph((.26,.18,.20),(sg*.66,-.05,.93),gold,o,(0,sg*.62,0));capsule((sg*.55,0,-.85),(sg*.75,0,-1.12),.07,gold,o)
        wed=[prism([(0,0)]+[(.60*sin(a),.60*cos(a)) for a in[mix(0,k/30*pi/3,j/8) for j in range(9)]],.02,mat('wedge','#ffb52e',.5,emit=.5),o,(0,-.262,0)) for k in range(1,31)]
        hd=empty((0,-.30,0),o);capsule((0,0,0),(0,0,.60),.032,mat('hand','#e8504a',.4,coat=.5),hd);sph(.07,(0,-.02,0),gold,hd,seg=20)
        def fr(t,T):
            base(t);s=max(.001,pop(.0,t,.5));o.scale=(s,)*3;o.rotation_euler=(0,.05*sin(t*22)*(1-ss(.4,.9,t)),0);g=ss(1.75,3.1,t);k=int(g*30);hd.rotation_euler=(0,g*pi/3,0)
            for i,x in enumerate(wed):x.hide_render=i!=k-1
            w=ss(.65,.95,t);p=up(-1,w,1.14);j=.10*abs(sin(cl((t-.7)/.45)*pi));w2=ss(1.8,2.2,t);l=up(1,w2,1.24)
            y.pose(R=(*p,(pi*(1-w),-.08*w+.06*sin(t*6)*w,0),'two' if w>.3 else 'fist'),L=(*l,(pi*(1-w2),.25*w2,0),'open' if w2>.3 else 'fist'),body=(0,0,j),squash=.05*sin(cl((t-1.1)/.35)*pi),head=(-.05*w2,.10*w*(1-w2),.12*w2),look=(.4*w2,.6*w2),mouth='open' if .7<t<1.9 or t>2.6 else 'smile',talk=.9,brow=.7,**idle(t+.3));aim((mix(.4,-.3,t/T),-8.4,2.4),(0,.2,2.12))
    else:
        tiles=[];off=mat('tile','#5a54bc',.65);on=mat('tileon','#17a08e',.6)
        for i,d in enumerate(['السبت','الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'] if AR else ['MON','TUE','WED','THU','FRI','SAT','SUN']):
            r=0 if i<4 else 1;x=(i-1.5)*.70 if r==0 else (i-5)*.70;e=empty((x,.5,3.72-r*.80));a=empty(par=e);b=empty(par=e)
            box((.60,.14,.68),(0,0,0),off,a,bev=.07,seg=5);text(d,.155,mat('txtd','#aeb0ff',.5),(0,-.08,.19),a,.01);sph((.13,.03,.13),(0,-.065,-.09),mat('hole','#353088',.6),a,seg=24)
            box((.60,.14,.68),(0,0,0),on,b,bev=.07,seg=5);text(d,.155,mat('txt','#ffffff',.4,emit=.25),(0,-.08,.19),b,.01);cn=crescent(.17,.05,goldE,b,(0,-.12,-.10),(0,-.5,0),bev=.015);tiles.append((e,a,b,cn))
        hearts=[star(.10,.04,goldE,None,(0,0,0),bev=.015) for _ in range(10)]
        def fr(t,T):
            base(t)
            for i,(e,a,b,cn) in enumerate(tiles):
                s=pop(.10+i*.06,t,.4);t1=2.45+i*.25;f=ss(t1,t1+.32,t);e.scale=(max(.001,s)*(1+.16*sin(pi*cl((t-t1)/.4))),)*3;e.rotation_euler=(0,0,f*2*pi if f<1 else 0);show(a,f<.5);show(b,f>=.5);cn.scale=(1+.05*sin(t*4+i),)*3
                hop=sin(pi*cl((t-5.0-i*.12)/.4))*.12;e.location.z=3.72-(0 if i<4 else 1)*.80+hop
            c=ss(4.95,5.1,t);bt=cl((t-5.0)/2.4)*4;j=abs(sin(bt*pi))*.17 if 0<bt<4 else 0
            sg0=ss(.35,.7,t)*(1-ss(2.0,2.35,t));k=ss(2.4,2.7,t);both=ss(4.8,5.05,t);swing=mix(-.4,.5,ss(2.5,4.3,t))
            L=up(1,max(sg0,k),mix(1.02,1.45,both),mix(.55,.60,both));R=up(-1,max(sg0,both),mix(1.02,1.45,both),mix(.55,.60,both))
            y.pose(L=(*L,(pi*(1-max(sg0,k)),.45*sg0+.25*k,0),'open' if max(sg0,k)>.3 else 'fist'),R=(*R,(pi*(1-max(sg0,both)),-.45*sg0-.25*both,0),'open' if max(sg0,both)>.3 else 'fist'),head=(-.12*k*(1-both),.10*sg0*sin(t*3)+.08*both*sin(bt*pi),.25*swing*k*(1-both)),look=(swing*k*(1-both),.8*k*(1-both)),mouth='open' if both>.4 or .3<t<1.8 else 'smile',talk=.7+.3*abs(sin(t*8)),brow=.4+.6*max(sg0,both),body=(0,0,j),squash=.07*max(0,-cos(bt*2*pi)*-1)*(1 if 0<bt<4 else 0),**idle(t+.6))
            for i,h in enumerate(hearts):
                u=(t-5.0-i*.07)/1.5;a=i*pi*2/10;q=cl(u);h.location=(1.15*sin(a)*q**.5,-.5,1.35+1.0*cos(a)*q**.5-.5*q*q);h.scale=(max(.001,sin(pi*q))*(1 if 0<u<1 else .001),)*3;h.rotation_euler=(0,u*4+i,0)
            aim((mix(-.4,.4,t/T),mix(-8.6,-8.1,t/T),2.4),(0,.2,2.12))
    return fr
