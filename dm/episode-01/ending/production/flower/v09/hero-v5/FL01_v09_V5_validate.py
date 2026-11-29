import bpy, sys, math, re, json, numpy as np
from pathlib import Path
from mathutils import Vector
d=Path(sys.argv[sys.argv.index('--')+1])
def obj(s,p):return next(o for o in s.objects if o.name.startswith(p))
for kind in ('P0','S1'):
    bpy.ops.wm.open_mainfile(filepath=str(d/f'FL01_v09_Hero_V5_{kind}.blend'))
    s=bpy.context.scene
    errors=[];samples=[];baseline=None
    for f in range(1,s.frame_end+1):
        s.frame_set(f)
        piv=[obj(s,f'Petal_{i:02d}_Pivot') for i in range(1,6)]
        if f==1:
            baseline=[o.location.copy() for o in piv]
            leaf={o.name:o.matrix_world.translation.copy() for o in s.objects if re.match(r'Leaf_\d\d\.',o.name)}
        if any((s.objects[n].matrix_world.translation-pos).length>1e-6 for n,pos in leaf.items()):errors.append(f'leaf moves {f}')
        if kind=='P0' and any((o.location-p).length>1e-6 for o,p in zip(piv,baseline)):errors.append(f'P0 disperses {f}')
        detached=0;glow=0
        if kind=='S1':
            for i,(o,p) in enumerate(zip(piv,baseline),1):
                fruit=obj(s,f'Fruit_{i:02d}.')
                moved=(o.location-p).length
                e=fruit.data.materials[0].node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value
                detached+=moved>.001;glow+=e>.0001
                if fruit.parent!=o or (fruit.location-Vector((.0022,0,-.0003))).length>1e-6:errors.append(f'pair broken {f}/{i}')
                if moved<1e-6 and e>.0001:errors.append(f'attached fruit glows {f}/{i}')
        if f in (1,45,90,110,150):
            shells=[o for o in s.objects if 'SplitHusk' in o.name]
            vals=[o.data.shape_keys.key_blocks['Opened_Curl'].value for o in shells]
            samples.append(dict(frame=f,open_husk_range=[round(min(vals),3),round(max(vals),3)],visible_sepals=sum(not obj(s,f'Sepal_{i:02d}.').hide_render for i in range(1,6)),detached=detached,glowing=glow))
    print('CHECK '+json.dumps(dict(kind=kind,errors=errors[:10],count=len(errors),samples=samples,packed=all(i.packed_file for i in bpy.data.images if i.source=='FILE' and i.users>0),external_libs=len(bpy.data.libraries))),flush=True)
    if kind=='P0':
        cam=s.camera
        for frame in (1,45):
            s.frame_set(frame)
            target=Vector((-.005,.029,.090));cam.location=target+Vector((.06,-.15,.085));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=.085
            s.render.resolution_x=900;s.render.resolution_y=900;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.filepath=str(d/f'FL01_v09_V5_bud_macro_f{frame:03d}.png');bpy.ops.render.render(write_still=True)
# 3x2 contact sheet, closed/open, flower macro / bud details, mature/dispersal
names=['P0_f001','P0_f045','P0_macro','bud_macro_f001','bud_macro_f045','S1_f110']
N=640;G=10
canvas=np.ones((2*N+G,3*N+2*G,4),dtype=np.float32);canvas[:,:,:3]=.035
for j,name in enumerate(names):
    im=bpy.data.images.load(str(d/f'FL01_v09_V5_{name}.png'),check_existing=False);im.scale(N,N)
    a=np.empty(N*N*4,dtype=np.float32);im.pixels.foreach_get(a)
    x=(j%3)*(N+G);y=(1-j//3)*(N+G);canvas[y:y+N,x:x+N]=a.reshape(N,N,4)
im=bpy.data.images.new('V5 contact sheet',width=3*N+2*G,height=2*N+G,alpha=False)
im.pixels.foreach_set(canvas.ravel());im.filepath_raw=str(d/'FL01_v09_V5_review_grid.png');im.file_format='PNG';im.save()
