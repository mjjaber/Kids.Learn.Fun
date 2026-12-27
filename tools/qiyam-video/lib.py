import bpy,math,bmesh
from mathutils import Vector as V,Matrix as M,Euler
from math import sin,cos,pi,radians as rad
D=bpy.data
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];return tuple(x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in c)+(1,)
_m={}
def mat(name,col='#ffffff',rough=.55,emit=0,sss=0,sheen=0,coat=0,metal=0,alpha=1,noise=None,ecol=None):
    if name in _m:return _m[name]
    m=D.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;p=next(x for x in n if x.type=='BSDF_PRINCIPLED');I=p.inputs
    I['Base Color'].default_value=lin(col);I['Roughness'].default_value=rough;I['Metallic'].default_value=metal;I['Alpha'].default_value=alpha
    I['Emission Color'].default_value=lin(ecol or col);I['Emission Strength'].default_value=emit
    if sss:I['Subsurface Weight'].default_value=sss;I['Subsurface Radius'].default_value=(1,.35,.2);I['Subsurface Scale'].default_value=.06
    if sheen:I['Sheen Weight'].default_value=sheen;I['Sheen Roughness'].default_value=.4
    if coat:I['Coat Weight'].default_value=coat;I['Coat Roughness'].default_value=.05
    if noise: # (scale, bump strength) soft cloth/plaster feel
        t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=noise[0];b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=noise[1];b.inputs['Distance'].default_value=.01
        c=n.new('ShaderNodeTexCoord');l.new(c.outputs['Object'],t.inputs['Vector']);l.new(t.outputs[0],b.inputs['Height']);l.new(b.outputs[0],I['Normal'])
    _m[name]=m;return m
def put(o,par=None,m=None,loc=None,rot=None,sc=None,smooth=True):
    if o.name not in bpy.context.scene.collection.objects:bpy.context.scene.collection.objects.link(o)
    if par:o.parent=par
    if m:o.data.materials.clear();o.data.materials.append(m)
    if loc is not None:o.location=loc
    if rot is not None:o.rotation_euler=rot
    if sc is not None:o.scale=(sc,)*3 if isinstance(sc,(int,float)) else sc
    if smooth and o.type=='MESH':
        for f in o.data.polygons:f.use_smooth=True
    return o
def empty(loc=(0,0,0),par=None,rot=(0,0,0),sc=1):
    return put(D.objects.new('e',None),par,None,loc,rot,sc)
def bmo(fn):
    b=bmesh.new();fn(b);me=D.meshes.new('m');b.to_mesh(me);b.free();return D.objects.new('o',me)
def sph(r,loc,m,par=None,rot=None,seg=40):
    r=(r,)*3 if isinstance(r,(int,float)) else r
    return put(bmo(lambda b:bmesh.ops.create_uvsphere(b,u_segments=seg,v_segments=seg//2,radius=1)),par,m,loc,rot,r)
def box(s,loc,m,par=None,rot=None,bev=.03,seg=3):
    o=bmo(lambda b:(bmesh.ops.create_cube(b,size=1),bmesh.ops.scale(b,vec=s,verts=b.verts)));put(o,par,m,loc,rot)
    if bev:x=o.modifiers.new('b','BEVEL');x.width=bev;x.segments=seg;x.harden_normals=False
    return o
def lathe(prof,m,par=None,loc=(0,0,0),rot=None,seg=64,a0=0,a1=2*pi,fold=0,nf=9,thick=0,sub=1):
    full=abs(a1-a0-2*pi)<1e-6;n=seg if full else seg+1;vs=[];fs=[]
    z0,z1=prof[0][1],prof[-1][1]
    for r,z in prof:
        k=max(0,1-(z-z0)/max(1e-6,(z1-z0))*1.6)
        for i in range(n):
            a=a0+(a1-a0)*i/seg;q=r*(1+fold*k*(sin(a*nf)+.5*sin(a*(nf*2-5)+1)));vs.append((q*cos(a),q*sin(a),z))
    for j in range(len(prof)-1):
        for i in range(seg):
            a=j*n+i;b=j*n+(i+1)%n;fs.append((a,b,b+n,a+n))
    me=D.meshes.new('l');me.from_pydata(vs,[],fs);o=put(D.objects.new('l',me),par,m,loc,rot)
    if thick:x=o.modifiers.new('t','SOLIDIFY');x.thickness=thick;x.offset=1
    if sub:x=o.modifiers.new('s','SUBSURF');x.levels=x.render_levels=sub
    return o
def torus(R,r,m,par=None,loc=(0,0,0),rot=None,sc=None):
    return lathe([(R+r*cos(a),r*sin(a)) for a in[2*pi*i/12 for i in range(13)]],m,par,loc,rot,sub=0) if sc is None else put(torus(R,r,m,par,loc,rot),sc=sc)
def tube(pts,r,m,par=None,loc=(0,0,0),rot=None,radii=None,res=16):
    c=D.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=6;c.use_fill_caps=True;c.resolution_u=res
    s=c.splines.new('NURBS');s.points.add(len(pts)-1);s.use_endpoint_u=True;s.order_u=min(4,len(pts))
    for i,p in enumerate(pts):s.points[i].co=(*p,1);s.points[i].radius=radii[i] if radii else 1
    o=D.objects.new('c',c);c.materials.append(m);return put(o,par,None,loc,rot)
def capsule(a,b,r,m,par=None):
    return tube([a,V(a).lerp(V(b),.5),b],r,m,par,radii=[.92,1,.8]),sph(r*.92,a,m,par,seg=16),sph(r*.8,b,m,par,seg=16)
def poly(pts,h,m,par=None,loc=(0,0,0),rot=None,bev=.02):  # extruded 2D shape in XZ, facing -Y
    c=D.curves.new('p','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=h/2;c.bevel_depth=bev;c.bevel_resolution=3
    s=c.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=True
    for i,p in enumerate(pts):s.points[i].co=(p[0],p[1],0,1)
    c.materials.append(m);o=D.objects.new('p',c);e=empty(loc,par,rot or(0,0,0));put(o,e,None,(0,0,0),(pi/2,0,0));return e
def star(R,h,m,par=None,loc=(0,0,0),rot=None,n=5,q=.5,bev=.03):
    return poly([(R*(1 if i%2==0 else q)*sin(pi*i/n),R*(1 if i%2==0 else q)*cos(pi*i/n)) for i in range(2*n)],h,m,par,loc,rot,bev)
def crescent(R,h,m,par=None,loc=(0,0,0),rot=None,bev=.04):
    p=[(R*cos(a),R*sin(a)) for a in[rad(40)+rad(280)*i/50 for i in range(51)]]
    c=V((R*.42,0));r=(V(p[0])-c).length;a0=math.atan2(p[0][1],p[0][0]-c.x);p+=[(c.x+r*cos(a),r*sin(a)) for a in[-a0-(2*pi-2*a0)*i/50 for i in range(1,50)]]
    return poly(p,h,m,par,loc,rot,bev)
def light(kind,loc,col,power,size=1,look=None,par=None):
    l=D.lights.new('L',kind);l.color=lin(col)[:3];l.energy=power
    if kind=='AREA':l.shape='DISK';l.size=size
    elif kind=='SUN':l.angle=size
    else:l.shadow_soft_size=size
    o=put(D.objects.new('L',l),par,None,loc)
    if look is not None:o.rotation_euler=(V(look)-V(loc)).to_track_quat('-Z','Y').to_euler()
    return o
def show(o,on):  # shrink instead of hide_render: toggling visibility loses transforms with persistent data
    if 'bs' not in o:o['bs']=list(o.scale)
    o.scale=o['bs'] if on else (1e-4,)*3
