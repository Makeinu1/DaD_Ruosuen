import bpy, math, sys, random, re, json, hashlib
from pathlib import Path
from mathutils import Vector
src=Path(sys.argv[sys.argv.index("--")+1])
out=src.parent
def curves(id):
    a=id.animation_data
    if not a or not a.action:return []
    ac=a.action
    if hasattr(ac,'fcurves'):return list(ac.fcurves)
    return [f for l in ac.layers for st in l.strips for b in st.channelbags if b.slot_handle==a.action_slot.handle for f in b.fcurves]
def obj(s,prefix):
    return next(o for o in s.objects if o.name.startswith(prefix))
def set_vis(o,frames):
    o.animation_data_clear()
    for f,h in frames:
        o.hide_render=h; o.hide_viewport=h
        o.keyframe_insert(data_path='hide_render',frame=f)
        o.keyframe_insert(data_path='hide_viewport',frame=f)
    for fc in curves(o):
        for k in fc.keyframe_points:k.interpolation='CONSTANT'
def refine(s):
    # Open geometry only: leave the closed morph target intact.
    for i in range(1,6):
        for part in ('Sepal','Petal'):
            o=obj(s,f'{part}_{i:02d}.')
            kb=o.data.shape_keys.key_blocks
            basis=kb[0]
            L=max(v.co.x for v in basis.data)
            for v in basis.data:
                x,y,z=v.co
                t=max(0,min(1,x/L))
                taper=1-(0.15 if part=='Sepal' else 0.11)*t*t
                v.co.y=y*taper
                v.co.z=z*(0.88 if part=='Sepal' else 0.94)+0.00030*math.sin(t*math.pi)*math.sin(i*2.3)*t
            o.data.update()
    # Subtle, non-emissive ivory, lower plastic-like clear coat, transmitted light.
    for name,mix in [('FL09V3_Ivory',0.15),('FL09V3_Inner_Pearl',0.20)]:
        m=bpy.data.materials[name];nt=m.node_tree; n=nt.nodes.get('Principled BSDF')
        n.inputs['Coat Weight'].default_value=0.055
        n.inputs['Subsurface Weight'].default_value=0.075
        n.inputs['Emission Strength'].default_value=0
        nt.nodes.get('Mix Shader').inputs[0].default_value=mix
        tex=nt.nodes.get('Image Texture'); tone=nt.nodes.new('ShaderNodeHueSaturation')
        tone.name='V4 Ivory tone';tone.label='Subtle ivory / pearl, no emission'
        tone.inputs['Saturation'].default_value=0.78
        tone.inputs['Value'].default_value=1.035
        nt.links.new(tex.outputs['Color'],tone.inputs['Color'])
        nt.links.new(tone.outputs['Color'],n.inputs['Base Color'])
        nt.links.new(tone.outputs['Color'],nt.nodes.get('Translucent BSDF').inputs['Color'])
    # Keep forest green and reduce harsh plastic sheen on the cuticle.
    m=bpy.data.materials['FL09V3_Deep_Olive'];nt=m.node_tree;n=nt.nodes.get('Principled BSDF')
    n.inputs['Coat Weight'].default_value=0.015
    tone=nt.nodes.new('ShaderNodeHueSaturation');tone.name='V4 deep green';tone.inputs['Saturation'].default_value=0.90;tone.inputs['Value'].default_value=0.93
    nt.links.new(nt.nodes.get('Image Texture').outputs['Color'],tone.inputs['Color']);nt.links.new(tone.outputs['Color'],n.inputs['Base Color'])
    # Pollen is plant tissue, not a polished metal.
    m=bpy.data.materials['FL09V3_Gold_Pollen'];n=m.node_tree.nodes.get('Principled BSDF')
    n.inputs['Metallic'].default_value=0.0;n.inputs['Roughness'].default_value=0.48;n.inputs['Emission Strength'].default_value=0.0
    # Stagger existing frost exposure; never scale up the immature buds.
    for o in s.objects:
        if o.name.startswith('Juvenile_Frost'):
            rng=random.Random(o.name);f=rng.randint(25,38)
            set_vis(o,[(1,True),(f-1,True),(f,False),(150,False)])
        elif o.name.startswith('SideBud_GoldFleck'):
            o.scale*=0.55
    # Separate biological cases; timings remain review parameters.
def configure(s,kind):
    s.frame_set(40 if kind=='P0' else 85)
    for o in s.objects:
        if o.name.startswith(('Stamen_','FL09V2_Stamen_','Central_Gold_Cluster')):
            for fc in curves(o):
                if fc.data_path in ('location','scale','rotation_euler'):
                    v=fc.evaluate(40 if kind=='P0' else 85)
                    for k in fc.keyframe_points:
                        delta=v-k.co.y;k.co.y=v;k.handle_left.y+=delta;k.handle_right.y+=delta
                    fc.update()
    for i in range(1,6):
        pivot=obj(s,f'Petal_{i:02d}_Pivot')
        fruit=obj(s,f'Fruit_{i:02d}.')
        m=fruit.data.materials[0]
        if kind=='P0':
            loc=pivot.location.copy();rot=pivot.rotation_euler.copy()
            pivot.animation_data_clear();pivot.location=loc;pivot.rotation_euler=rot
            bpy.data.objects.remove(fruit,do_unlink=True)
        else:
            # The fruit is already mature before opening and moves only with its paired pivot.
            fruit.location=(0.0022,0,-0.0003)
            set_vis(fruit,[(1,True),(16,True),(17,False),(150,False)])
            for fc in curves(m.node_tree):
                for k in fc.keyframe_points:
                    if k.co.y>0:
                        v=0.21 if k.co.x<149 else 0.07; delta=v-k.co.y;k.co.y=v;k.handle_left.y+=delta;k.handle_right.y+=delta
                fc.update()
            n=m.node_tree.nodes.get('Principled BSDF')
            n.inputs['Emission Color'].default_value=(1.0,0.83,0.53,1.0)
    s.name='FL01_v09_Hero_V4_'+kind
    s.frame_end=90 if kind=='P0' else 150
    s['FL01_canon']='v0.9: outer sepals 5 / inner petals 5; leaf/root stable; light opens; only detached fruit emits.'
    s['FL01_case']=('Young P0, no dispersal, no mature fruit' if kind=='P0' else 'Previously mature S1, five paired petal-fruit dispersal units')
    s['FL01_review_timing']='Review timing only; no biological growth or cinematic timing implied.'
    s.frame_set(40)
def snapshot(s):
    return dict(scene=s.name,objects=len(s.objects),faces=sum(len(o.data.polygons) for o in s.objects if o.type=='MESH'),fruit=sum(bool(re.match(r'Fruit_\d\d\.',o.name)) for o in s.objects),sepals=sum(bool(re.match(r'Sepal_\d\d\.',o.name)) for o in s.objects),petals=sum(bool(re.match(r'Petal_\d\d\.',o.name)) for o in s.objects),images=[(i.name,bool(i.packed_file)) for i in bpy.data.images if i.source=='FILE' and i.users>0],frames=[s.frame_start,s.frame_end])
for kind in ['P0','S1']:
    bpy.ops.wm.open_mainfile(filepath=str(src))
    s=bpy.context.scene
    refine(s);configure(s,kind)
    dst=out/f'FL01_v09_Hero_V4_{kind}.blend'
    assert not dst.exists(),str(dst)
    bpy.ops.wm.save_as_mainfile(filepath=str(dst),compress=True)
    print('V4_RESULT '+json.dumps(dict(path=str(dst),size=dst.stat().st_size,**snapshot(s)),ensure_ascii=False),flush=True)
