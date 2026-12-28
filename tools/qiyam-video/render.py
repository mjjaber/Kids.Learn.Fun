# render.py <timing.json> <outdir> [--still shot:t ...] [--part i/n] [--scale pct]
import sys,os,json,time;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,lib,sets
FPS=24;a=sys.argv[1:];T=json.load(open(a[0]));out=a[1];pct=int(a[a.index('--scale')+1]) if '--scale' in a else 100;SAMP=int(a[a.index('--spp')+1]) if '--spp' in a else 14
first={};[first.setdefault(l['shot'],l['t0']) for l in T['lines']];cut=[0]+[round((first[s]-.17)*FPS) for s in range(2,8)]+[round(T['dur']*FPS)]
B={1:sets.town,2:lambda:sets.room('sujood'),3:lambda:sets.room('dua'),4:lambda:sets.stage('when'),5:lambda:sets.stage('long'),6:lambda:sets.stage('often'),7:lambda:sets.room('end')}
json.dump(cut,open(out+'/cuts.json','w'))
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True);lib._m.clear();S=bpy.context.scene;R=S.render;R.engine='CYCLES';c=S.cycles;c.samples=SAMP;c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.denoising_prefilter='ACCURATE';c.denoising_quality='FAST';c.max_bounces=3;c.diffuse_bounces=1;c.glossy_bounces=2;c.transmission_bounces=1;c.sample_clamp_indirect=3;c.caustics_reflective=False;c.seed=1
    R.use_persistent_data=True;R.resolution_x=720;R.resolution_y=1280;R.resolution_percentage=pct;S.view_settings.view_transform='Khronos PBR Neutral';S.view_settings.exposure=.12;R.image_settings.file_format='PNG';R.image_settings.compression=15
def bake():  # freeze modifiers so nothing is rebuilt per frame
    dg=bpy.context.evaluated_depsgraph_get();L=[o for o in bpy.data.objects if o.type=='MESH' and len(o.modifiers)]
    new=[(o,bpy.data.meshes.new_from_object(o.evaluated_get(dg))) for o in L]
    for o,m in new:o.modifiers.clear();o.data=m
    for m in bpy.data.materials:m.cycles.emission_sampling='NONE'
def go(shot,jobs):
    setup();fr=B[shot]();bake();L=(cut[shot]-cut[shot-1])/FPS
    for f,t,p in jobs:
        if os.path.exists(p):continue
        s=time.time();fr(t,L);bpy.context.scene.render.filepath=p+'.tmp.png';bpy.ops.render.render(write_still=True);os.replace(p+'.tmp.png',p);print('FRAME',shot,f,round(time.time()-s,1),flush=True)
if '--still' in a:
    for x in a[a.index('--still')+1:]:
        if x.startswith('--'):break
        s,t=x.split(':');go(int(s),[(0,float(t),f'{out}/st_{s}_{t}.png')])
else:
    i,n=map(int,a[a.index('--part')+1].split('/'))
    for s in (map(int,a[a.index('--shots')+1].split(',')) if '--shots' in a else range(1,8)):
        j=[(f,(f-cut[s-1])/FPS,f'{out}/f{f:04d}.png') for f in range(cut[s-1],cut[s]) if (f*n)//cut[-1]==i]
        if j:go(s,j)
