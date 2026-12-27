from lib import *
class Yusuf:
    """Procedural character. Faces -Y, feet at z=0, about 2 units tall."""
    def __init__(s,par=None):
        skin=mat('skin','#d99a6c',.48,sss=.22);blush=mat('blush','#d9805f',.6,sss=.2);cloth=mat('thobe','#fff3dc',.8,sheen=.35,noise=(60,.25));vest=mat('vest','#0f7f6c',.75,sheen=.5,noise=(90,.35))
        gold=mat('gold','#f5b942',.28,metal=.85);hair=mat('hair','#1c0f0a',.45,coat=.2);white=mat('eye','#ffffff',.12,coat=1);iris=mat('iris','#6b3412',.2,coat=1);dark=mat('dark','#0b0504',.12,coat=1);glint=mat('glint','#ffffff',.2,emit=2.2)
        lipc=mat('lip','#8a3a2a',.5);mouth=mat('mouth','#5a1218',.5);tongue=mat('tongue','#e8695f',.5);teeth=mat('teeth','#ffffff',.3);kuf=mat('kufi','#fffaf0',.75,sheen=.4,noise=(70,.4));shoe=mat('shoe','#7a4a2a',.5)
        s.root=empty(par=par);s.body=empty(par=s.root);s.torso=empty(par=s.body);s.sh=[(-.195,0,.99),(.195,0,.99)]
        # thobe, vest
        s.skirt=lathe([(.02,.05),(.40,.05),(.415,.08),(.385,.25),(.33,.5),(.295,.72),(.285,.85),(.27,.97),(.215,1.07),(.13,1.13),(.10,1.16)],cloth,s.torso,fold=.028)
        lathe([(.345,.50),(.325,.60),(.312,.72),(.305,.85),(.292,.97),(.236,1.075),(.165,1.125)],vest,s.torso,a0=-pi/2+.38,a1=1.5*pi-.38,thick=.018,sub=1)
        for sg in(-1,1):
            a=-pi/2+sg*.38;pr=[(.352,.50),(.332,.60),(.320,.72),(.313,.85),(.300,.97),(.243,1.075),(.17,1.13)]
            tube([(r*cos(a),r*sin(a),z) for r,z in pr],.013,gold,s.torso)
        for i in range(4):sph(.017,(0,-.302+.012*i+(.01 if i==3 else 0),.70+.10*i),gold,s.torso,seg=16)
        torus(.118,.03,cloth,s.torso,(0,0,1.125))
        s.feet=[sph((.105,.17,.07),(x,-.13,.06),shoe,s.torso,seg=24) for x in(-.15,.15)]
        # head
        s.neck=empty((0,0,1.13),s.body);h=s.head=empty((0,0,.40),s.neck)
        sk=sph((.455,.42,.415),(0,0,.02),skin,h,seg=64);jaw=sph((.40,.365,.28),(0,-.028,-.145),skin,h,seg=64)
        ob=sk;j=ob.modifiers.new('j','BOOLEAN');j.operation='UNION';j.object=jaw;j.solver='EXACT';jaw.hide_render=True
        rm=ob.modifiers.new('r','REMESH');rm.mode='VOXEL';rm.voxel_size=.045;rm.use_smooth_shade=True;sm=ob.modifiers.new('s','SMOOTH');sm.factor=.8;sm.iterations=9;ob.modifiers.new('ss','SUBSURF').render_levels=1
        for sg in(-1,1):
            sph((.055,.075,.105),(sg*.445,.02,-.05),skin,h,(0,sg*.2,0),seg=24);sph((.03,.05,.065),(sg*.478,-.018,-.05),blush,h,seg=20)
            sph((.070,.010,.046),(sg*.262,-.330,-.135),blush,h,(.12,0,sg*.66),seg=24)
        sph((.050,.05,.043),(0,-.418,-.075),skin,h,seg=24)
        # hair under the kufi
        def hr(b):
            bmesh.ops.create_uvsphere(b,u_segments=56,v_segments=36,radius=1);bmesh.ops.scale(b,vec=(.478,.445,.44),verts=b.verts)
            n=V((0,.62,.78)).normalized();bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=n*.055,plane_no=n,clear_inner=True)
        o=put(bmo(hr),h,hair,(0,.005,.03));x=o.modifiers.new('t','SOLIDIFY');x.thickness=.03;x.offset=-1
        for i in range(7):  # little fringe
            a=-pi/2+(i-3)*.21;sph((.05,.03,.062),(.435*cos(a),.402*sin(a)+.005,.225-.012*abs(i-3)),hair,h,(0,(i-3)*.12+.25,a+pi/2),seg=20)
        # kufi
        k=empty((0,.015,.21),h,(.10*-1,0,0));lathe([(.430,0),(.443,.02),(.436,.10),(.415,.21),(.385,.265),(.30,.305),(.16,.325),(.001,.33)],kuf,k)
        torus(.443,.013,gold,k,(0,0,.035));torus(.429,.011,gold,k,(0,0,.15))
        for i in range(22):
            a=2*pi*i/22;box((.05,.016,.05),(.440*cos(a),.440*sin(a),.092),mat('emer','#0f7f6c',.5) if i%2 else gold,k,(M.Rotation(a+pi/2,3,'Z')@M.Rotation(pi/4,3,'Y')).to_euler(),bev=.006)
        # face
        s.eyes=[];s.look=[];s.closed=[];s.brow=[]
        for sg in(-1,1):
            e=empty((sg*.165,-.345,.015),h,(0,0,sg*.30));s.eyes.append(e);sph((.098,.052,.122),(0,0,0),white,e,seg=40)
            g=empty((0,-.026,0),e);s.look.append(g);sph((.071,.034,.088),(0,0,-.004),iris,g);sph((.048,.030,.061),(0,-.0075,-.003),dark,g);sph((.021,.012,.025),(.024,-.034,.034),glint,g,seg=20);sph((.010,.008,.012),(-.024,-.033,-.032),glint,g,seg=16)
            tube([(-.100,-.022,.052),(-.06,-.045,.108),(0,-.052,.130),(.06,-.045,.108),(.103,-.022,.052)],.0115,hair,e,rot=(0,sg*.20,0),radii=[.5,1,1.15,1,.5])
            c=empty((sg*.165,-.358,.0),h,(0,0,sg*.30));s.closed.append(c);tube([(-.092,.010,.012),(-.05,-.034,-.032),(0,-.044,-.045),(.05,-.034,-.032),(.092,.010,.012)],.0125,hair,c,radii=[.5,1,1.1,1,.5])
            b=empty((sg*.168,-.372,.178),h,(0,sg*.16,sg*.36));s.brow.append(b);tube([(-.082,.012,-.012),(-.03,-.006,.014),(.03,-.006,.014),(.082,.012,-.012)],.019,hair,b,radii=[.55,1,1,.55])
        s.smile=empty((0,-.383,-.185),h);tube([(-.082,.024,.022),(-.045,.0,-.012),(0,-.008,-.022),(.045,.0,-.012),(.082,.024,.022)],.0115,lipc,s.smile,radii=[.7,1,1,1,.7])
        s.open=empty((0,-.372,-.178),h)
        def half(b):
            bmesh.ops.create_uvsphere(b,u_segments=40,v_segments=24,radius=1);bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=(0,0,.25),plane_no=(0,0,1),clear_outer=True);bmesh.ops.holes_fill(b,edges=[e for e in b.edges if e.is_boundary])
        put(bmo(half),s.open,mouth,(0,0,0),(-.1,0,0),(.095,.035,.085));sph((.055,.018,.03),(0,-.022,-.052),tongue,s.open,seg=24);sph((.066,.014,.014),(0,-.026,.008),teeth,s.open,seg=24)
        # arms (curves re-posed every frame) and hands
        s.cloth,s.skin,s.gold=cloth,skin,gold;s.arm=[];s.hand=[]
        for sg in(-1,1):
            s.arm.append(tube([(0,0,0)]*4,.092,cloth,s.body,radii=[.95,1,1.02,1.12]));H={}
            r=empty(par=s.body);s.hand.append((r,H));torus(.088,.012,gold,r,(0,0,-.055))
            sph(.070,(0,0,-.03),skin,r,seg=20)
            for kind in('open','two','fist'):
                e=empty(par=r);H[kind]=e;sph((.072,.040,.078),(0,0,.045),skin,e,seg=28)
                for i in range(4):
                    x=(-.049,-.017,.017,.049)[i]
                    up=kind=='open' or(kind=='two' and i in(1,2))
                    if up:spread=(i-1.5)*(.10 if kind=='open' else .55);L=(.078,.10,.095,.075)[i];capsule((x,0,.095),(x+spread*L*1.3,-.004,.095+L),.0195,skin,e)
                    else:capsule((x,-.012,.10),(x,-.050,.072),.021,skin,e)
                if kind=='open':capsule((-sg*.058,-.012,.035),(-sg*.118,-.026,.090),.021,skin,e)
                else:capsule((-sg*.058,-.03,.045),(sg*.012,-.062,.075),.021,skin,e)
        s.knees=empty(par=s.root)
        for sg in(-1,1):sph((.225,.40,.155),(sg*.165,-.16,.13),cloth,s.knees,(0,0,sg*.10));
        sph((.40,.36,.19),(0,.10,.14),cloth,s.knees)
        s.pose();
    def armto(s,i,wrist,elbow,hrot,kind):
        sh=V(s.sh[i]);w=V(wrist);e=V(elbow);P=[sh,sh.lerp(e,.75),e.lerp(w,.35),w]
        for p,q in zip(s.arm[i].data.splines[0].points,P):p.co=(*q,1)
        r,H=s.hand[i];r.location=w;r.rotation_euler=hrot
        for k in H:show(H[k],k==kind)
    def pose(s,kneel=0,head=(0,0,0),blink=0,look=(0,0),brow=0,mouth='smile',L=None,R=None,lean=0,body=(0,0,0),squash=0,talk=1):
        """L/R: (wrist, elbow, hand euler, hand kind); R is the character's right (screen left)."""
        s.body.location=(body[0],body[1],body[2]-(.44 if kneel else 0));s.body.rotation_euler=(lean,0,0);s.body.scale=(1+squash*.5,1+squash*.5,1-squash)
        show(s.knees,bool(kneel));show(s.torso,True)
        for f in s.feet:show(f,not kneel)
        s.neck.rotation_euler=head
        shut=blink>.72
        for e,c,g,b in zip(s.eyes,s.closed,s.look,s.brow):
            show(e,not shut);show(c,shut);e.scale=(1e-4,)*3 if shut else (1+.06*blink,1,max(.05,1-blink*.9));g.location=(look[0]*.026,-.026+abs(look[0])*.004,look[1]*.028);b.location.z=.178+brow*.035-blink*.012
        show(s.smile,mouth=='smile');show(s.open,mouth=='open');s.open.scale=(1,1,talk) if mouth=='open' else (1e-4,)*3
        down=lambda sg:((sg*.40,-.05,.60),(sg*.40,.02,.80),(pi,0,sg*.0),'fist')
        for i,a in((0,R),(1,L)):s.armto(i,*(a or down((-1,1)[i])))

    def sujood(s,breath=0):
        """Forehead, nose, palms, knees and toes on the ground."""
        if not hasattr(s,'suj'):
            g=s.suj=empty(par=s.root)
            def blob(L,m,v=.035):
                def f(b):
                    for r,p in L:
                        q=bmesh.ops.create_uvsphere(b,u_segments=32,v_segments=20,radius=1)['verts'];bmesh.ops.scale(b,vec=r,verts=q);bmesh.ops.translate(b,vec=p,verts=q)
                o=put(bmo(f),g,m);x=o.modifiers.new('r','REMESH');x.mode='VOXEL';x.voxel_size=v;x.use_smooth_shade=True;y=o.modifiers.new('s','SMOOTH');y.factor=.8;y.iterations=12;return o
            blob([((.25,.26,.20),(0,-.10,.47)),((.29,.32,.25),(0,.16,.55)),((.35,.36,.35),(0,.48,.53)),((.34,.30,.16),(0,.28,.18)),((.33,.40,.13),(0,.60,.13))],s.cloth)
            blob([((.275,.24,.225),(0,-.08,.485)),((.312,.30,.27),(0,.14,.565)),((.335,.18,.30),(0,.30,.58))],mat('vest'))
            for sg in(-1,1):sph((.075,.10,.13),(sg*.15,1.0,.12),s.skin,g,(.5,0,0),seg=24)
        s.pose(blink=1);show(s.torso,False);show(s.suj,True);s.suj.scale=(1+breath*.01,1,1+breath*.025)
        R=M.Rotation(rad(72),3,'X');s.neck.rotation_euler=R.to_euler();s.neck.location=V((0,-.56,.435))-R@V((0,0,.40))
        s.sh=[(-.21,-.14,.47),(.21,-.14,.47)]
        for i,sg in((0,-1),(1,1)):s.armto(i,(sg*.46,-.56,.075),(sg*.56,-.10,.30),(rad(90),0,-sg*.12),'open')
