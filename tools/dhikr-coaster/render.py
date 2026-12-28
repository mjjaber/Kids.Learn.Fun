"""render.py <out dir> [--spp n] [--size w] [--frames 0,48,..] [--part i/n]   renders the ride; finished frames are skipped, so it can be resumed"""
import sys,os,time,math,json
if os.environ.get('RIDE'):sys.path.insert(0,os.path.abspath(os.environ['RIDE']))  # another ride's folder: its own path.py and scene.py
import bpy,numpy as np
from mathutils import Matrix,Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
import scene as S,path as pa
a=sys.argv;out=a[1];os.makedirs(out,exist_ok=True);g=lambda k,d:a[a.index(k)+1] if k in a else d
t0=time.time();R=S.build();print(sorted([(len(o.data.polygons)//1000,o.name) for o in bpy.data.objects if o.type=='MESH' and not o.hide_render])[-9:]);print('built',round(time.time()-t0,1),flush=True)
sc=bpy.context.scene;cd=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',cd);sc.collection.objects.link(cam);sc.camera=cam;cd.sensor_fit='VERTICAL';cd.angle=math.radians(84);cd.clip_end=6000;cd.clip_start=.05
def camM(t):
    p,U=pa.at(t,pa.P),pa.at(t,pa.U);e=Vector(p)+Vector(U)*1.55;q=Vector((0,0,0))
    for d,w in((.45,.4),(.75,.35),(1.05,.25)):q+=w*(Vector(pa.at(t+d,pa.P))+Vector(pa.at(t+d,pa.U))*1.0)
    z=(e-q).normalized();up=Vector(U)*.6+Vector((0,0,.4));x=up.cross(z).normalized();y=z.cross(x);M=Matrix((x,y,z)).transposed().to_4x4();M.translation=e;return M
w=int(g('--size',720));r=sc.render;r.engine='CYCLES';r.resolution_x=w;r.resolution_y=w*16//9;r.fps=24;c=sc.cycles;c.device='CPU';c.samples=int(g('--spp',12));c.use_adaptive_sampling=False;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.denoising_input_passes='RGB_ALBEDO_NORMAL';c.denoising_prefilter='FAST';c.max_bounces=3;c.diffuse_bounces=1;c.glossy_bounces=1;c.transparent_max_bounces=6;c.transmission_bounces=1;c.use_fast_gi=True;c.fast_gi_method='REPLACE';c.ao_bounces_render=1;sc.world.light_settings.distance=6;sc.world.light_settings.ao_factor=.75;c.sample_clamp_indirect=4;c.caustics_reflective=False;c.caustics_refractive=False;r.use_persistent_data=True;r.use_motion_blur=True;r.motion_blur_shutter=.45;r.image_settings.file_format='PNG';r.image_settings.compression=30;sc.view_settings.view_transform='Standard';sc.view_settings.look='Medium High Contrast' if 0 else 'None';sc.view_settings.exposure=-.12;r.threads_mode='FIXED';r.threads=os.cpu_count()
# everything is keyframed and rendered as animations: Cycles then keeps the scene in memory between frames
cam.rotation_mode='QUATERNION';prev=None
for f in range(-1,pa.N+1):
    cam.matrix_world=camM(f/pa.FPS)
    if prev and prev.dot(cam.rotation_quaternion)<0:cam.rotation_quaternion.negate()
    prev=cam.rotation_quaternion.copy();cam.keyframe_insert('location',frame=f+10);cam.keyframe_insert('rotation_quaternion',frame=f+10)
def scale(k,t):  # the word bursts into light just before the train reaches it, and is back for the next lap
    u=(t-pa.hits[k])%pa.DUR;u=u-pa.DUR if u>pa.DUR/2 else u;return 1 if u<-.20 else max(.001,1-(u+.20)/.12) if u<-.08 else .001 if u<4 else 1
for k,(ring,word,M) in enumerate(R):
    b=word.scale.copy();last=None
    for f in range(pa.N):
        s=scale(k,f/pa.FPS)
        if s!=last or scale(k,(f+1)/pa.FPS)!=s:word.scale=b*s;word.keyframe_insert('scale',frame=f+10)
        last=s
fr=[int(x) for x in g('--frames','').split(',') if x] or list(range(pa.N));i,n=map(int,g('--part','0/1').split('/'))
fr=fr[i::n]
st=[time.time()];new=lambda f:f'{out}/f{f:04d}.png'
def done(sc,*a):
    f=sc.frame_current-10;os.replace(f'{out}/tmp{f+10:04d}.png',new(f));print('FRAME',f,round(time.time()-st[0],1),flush=True);st[0]=time.time()
bpy.app.handlers.render_write.append(done)
todo=[f for f in fr if not os.path.exists(new(f))];r.filepath=out+'/tmp####'
while todo:  # runs of evenly spaced frames
    q=[todo.pop(0)];step=todo[0]-q[0] if todo else 1
    while todo and todo[0]-q[-1]==step:q.append(todo.pop(0))
    sc.frame_start=q[0]+10;sc.frame_end=q[-1]+10;sc.frame_step=step;bpy.ops.render.render(animation=True)
