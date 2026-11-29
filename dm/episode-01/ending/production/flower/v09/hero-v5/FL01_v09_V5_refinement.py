import bpy, math, random, re, sys, json, hashlib
from pathlib import Path
from mathutils import Vector, Quaternion
d=Path(sys.argv[sys.argv.index('--')+1])
def obj(s,p): return next(o for o in s.objects if o.name.startswith(p))
def ramp(m,colors):
    for e,c in zip(next(n for n in m.node_tree.nodes if n.type=='VALTORGB').color_ramp.elements,colors):e.color=(*c,1)
def shape_shell(s,old,pearl,count):
    rng=random.Random(old.name)
    ext=[max(abs(v.co[j]) for v in old.data.shape_keys.key_blocks[0].data) for j in range(3)]
    rx,ry,rz=ext
    verts=[];opened=[];faces=[];mats=[]
    nu,nv=9,12
    for l in range(count):
        mid=2*math.pi*(l+0.5)/count
        phase=rng.uniform(-.09,.09)
        base=len(verts)
        for side in range(2):
            for j in range(nv+1):
                t=j/nv
                lat=-math.pi/2+.025+(math.pi-.05)*t
                for k in range(nu+1):
                    u=k/nu
                    phi=mid+(u-.5)*(2*math.pi/count-.035)+.025*math.sin(math.pi*t)*math.sin(l*2.3)
                    thick=1 if side==0 else .964
                    r=math.cos(lat)*thick*(1+.012*math.cos(u*math.pi*4)*math.sin(math.pi*t))
                    x=rx*r*math.cos(phi);y=ry*r*math.sin(phi);z=rz*math.sin(lat)*thick
                    verts.append((x,y,z))
                    # Split the shell into persistent, curling lobes. Bottom quarter remains attached.
                    a=max(0,(t-.24)/.76)
                    a=a*a*(3-2*a)
                    rho=math.hypot(x,y)
                    # distribute the original upper surface into curled segments around the base
                    out_r=rho*(1-.40*a)+(0.74+phase)*min(rx,ry)*a
                    out_z=z*(1-a)+(-.22-.48*a)*rz*a
                    opened.append((math.cos(phi)*out_r,math.sin(phi)*out_r,out_z))
        stride=(nu+1)*(nv+1)
        for side in range(2):
            b=base+side*stride
            for j in range(nv):
                for k in range(nu):
                    q=b+j*(nu+1)+k; f=(q,q+1,q+nu+2,q+nu+1)
                    faces.append(f if side==0 else f[::-1]);mats.append(side)
        for j in range(nv):
            for k in (0,nu):
                q=base+j*(nu+1)+k
                faces.append((q,q+nu+1,q+nu+1+stride,q+stride));mats.append(0)
        for j in (0,nv):
            for k in range(nu):
                q=base+j*(nu+1)+k
                faces.append((q,q+1,q+1+stride,q+stride));mats.append(0)
    mesh=bpy.data.meshes.new(old.name+'_V5_ShellMesh');mesh.from_pydata(verts,[],faces);mesh.update()
    mesh.materials.append(old.data.materials[0]);mesh.materials.append(bpy.data.materials['FL05V5_Husk_Interior'])
    for p,mi in zip(mesh.polygons,mats):p.material_index=mi;p.use_smooth=True
    new=bpy.data.objects.new(old.name+'_SplitHusk',mesh);s.collection.objects.link(new)
    new.parent=old.parent;new.matrix_parent_inverse=old.matrix_parent_inverse.copy();new.location=old.location.copy();new.rotation_euler=old.rotation_euler.copy()
    new.shape_key_add(name='DarkClosed');k=new.shape_key_add(name='Opened_Curl')
    for v,co in zip(k.data,opened):v.co=co
    # Preserve exposure timing with modest offsets between buds.
    delay=rng.randint(0,4)
    for f,val in [(1,0),(10+delay,0),(18+delay,.23),(32+delay,.90),(40+delay,1),(150,1)]:
        k.value=val;k.keyframe_insert(data_path='value',frame=f)
    new['V5_note']='persistent splitting husk; lobe count is visual only, not biological canon'
    bpy.data.objects.remove(old,do_unlink=True)
def add_pollen(s):
    parent=obj(s,'Central_Gold_Cluster')
    rng=random.Random(501)
    vs=[];fs=[]
    for i in range(54):
        phi=i*math.pi*(3-math.sqrt(5)); z=(i+.5)/54*.92+.06
        r=math.sqrt(1-z*z)
        c=Vector((.00286*r*math.cos(phi),.00286*r*math.sin(phi),.00217*z))
        size=rng.uniform(.00012,.00025)
        b=len(vs)
        for a in [(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]:
            vs.append(tuple(c+Vector((a[0]*size,a[1]*size,a[2]*size*.78))))
        fs.extend(tuple(b+j for j in f) for f in [(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)])
    me=bpy.data.meshes.new('V5_PollenMicrograinMesh');me.from_pydata(vs,[],fs);me.update();me.materials.append(bpy.data.materials['FL09V3_Gold_Pollen'])
    o=bpy.data.objects.new('V5_PollenMicrograins',me);s.collection.objects.link(o);o.parent=parent
    for f,h in [(1,True),(20,True),(21,False),(150,False)]:
        o.hide_render=h;o.hide_viewport=h;o.keyframe_insert(data_path='hide_render',frame=f);o.keyframe_insert(data_path='hide_viewport',frame=f)
def refine(s):
    # Dark, dry fibrous husk; white pearl tissue remains non-emissive.
    for m in [m for m in bpy.data.materials if m.name.startswith('FL09V3_Dark_Calyx')]:
        ramp(m,[(.017,.009,.005),(.059,.035,.016)])
        n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Roughness'].default_value=.82
    inner=bpy.data.materials.new('FL05V5_Husk_Interior');inner.use_nodes=True
    n=inner.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(.17,.10,.047,1);n.inputs['Roughness'].default_value=.76
    m=bpy.data.materials['FL09V3_Pearl_Bud'];ramp(m,[(.30,.20,.095),(.72,.62,.44),(.92,.88,.77)])
    n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Coat Weight'].default_value=.065;n.inputs['Roughness'].default_value=.43
    m=bpy.data.materials['FL09V3_Gold_Pollen'];ramp(m,[(.42,.235,.045),(.88,.56,.12)])
    # Break perfectly uniform anther shapes without moving the attachment points.
    for o in list(s.objects):
        if o.type=='MESH' and ('Stamen_Anther' in o.name or 'Stamen_Outer_Anther' in o.name):
            rng=random.Random(o.name);o.data=o.data.copy()
            sx,sy,sz=[rng.uniform(.82,1.12) for _ in range(3)]
            for v in o.data.vertices:
                x,y,z=v.co;v.co=(x*sx,y*sy,z*sz)
        elif o.name.startswith('Juvenile_Frost') and o.type=='MESH':
            rng=random.Random(o.name)
            for v in o.data.vertices:
                x,y,z=v.co;v.co=(x*.62,y*.65,z*1.45)
            # Small projections point away from their own bud, not all straight upward.
            prefix=o.name.replace('Juvenile_Frost','Juvenile_Pearl').rsplit('.',1)[0].rsplit('_',1)[0]
            b=next((q for q in s.objects if q.name.startswith(prefix+'.')),None)
            if b:
                direction=o.location-b.location
                if direction.length>1e-7:o.rotation_mode='QUATERNION';o.rotation_quaternion=direction.to_track_quat('Z','Y')
    s.frame_set(40)
    for old in list(s.objects):
        if old.name.startswith(('SideBud_DarkShell','Juvenile_DarkShell')):
            name=old.name.replace('DarkShell','Pearl')
            pearl=s.objects.get(name)
            if pearl:shape_shell(s,old,pearl,5 if old.name.startswith('SideBud') else 4)
    add_pollen(s)
    s['V5_note']='Macro candidate; split husks, microscopic pollen, radial frost; V4 flower orientation preserved'
    s.frame_set(45)
def render(s,path,frame,macro=False):
    s.frame_set(frame);cam=s.camera; old=(cam.location.copy(),cam.rotation_euler.copy(),cam.data.ortho_scale)
    if macro:
        head=obj(s,'Flower_Head_Hinge');target=head.matrix_world.translation+Vector((0,-.002,.007))
        cam.location=target+Vector((.045,-.18,.13));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=.052
    s.render.resolution_x=900;s.render.resolution_y=900;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
    cam.location,cam.rotation_euler,cam.data.ortho_scale=old
for kind in ['P0','S1']:
    src=d/f'FL01_v09_Hero_V4_{kind}.blend';dst=d/f'FL01_v09_Hero_V5_{kind}.blend'
    assert not dst.exists()
    bpy.ops.wm.open_mainfile(filepath=str(src));s=bpy.context.scene
    refine(s);s.name='FL01_v09_Hero_V5_'+kind
    bpy.ops.wm.save_as_mainfile(filepath=str(dst),compress=True)
    print('RESULT '+json.dumps(dict(kind=kind,objects=len(s.objects),polygons=sum(len(o.data.polygons) for o in s.objects if o.type=='MESH'),split_husks=sum('SplitHusk' in o.name for o in s.objects),bytes=dst.stat().st_size,packed=all(i.packed_file for i in bpy.data.images if i.source=='FILE' and i.users>0)),ensure_ascii=False),flush=True)
    for f in ([1,45] if kind=='P0' else [45,110]):
        render(s,d/f'FL01_v09_V5_{kind}_f{f:03d}.png',f)
    if kind=='P0':render(s,d/'FL01_v09_V5_P0_macro.png',45,True)
