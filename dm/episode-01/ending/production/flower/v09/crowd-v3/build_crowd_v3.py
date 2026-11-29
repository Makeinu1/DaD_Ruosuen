
import bpy, sys, re, json, math
from pathlib import Path
from mathutils import Vector
d=Path(sys.argv[sys.argv.index('--')+1])
out=d/'crowd_v3'
# Triangle budgets, per anatomical group. Geometry is sampled from Hero V5.
budgets={1:{'head':850,'leaves':330,'branches':200,'side':280,'juvenile':650,'center':170},2:{'head':220,'leaves':90,'branches':55,'side':65,'juvenile':110,'center':35},3:{'head':120,'leaves':60,'branches':24,'side':24,'juvenile':28,'center':12}}
states={'P0':[(1,'closed'),(23,'opening'),(45,'open')],'S1':[(1,'closed'),(23,'opening'),(45,'open'),(110,'partial'),(150,'spent')]}
def group(o):
 n=o.name
 if n.startswith(('Petal_','Sepal_')):return 'head'
 if n.startswith('Leaf_'):return 'leaves'
 if n.startswith(('Stem_Main','SideBud_Branch','Juvenile_MainBranch','Juvenile_Twig')):return 'branches'
 if n.startswith(('SideBud_DarkShell','SideBud_Pearl','SideBud_Bract')):return 'side'
 if n.startswith(('Juvenile_DarkShell','Juvenile_Pearl')):return 'juvenile'
 if n.startswith(('Receptacle','Central_Gold_Cluster','Fruit_')):return 'center'
 return None
def chosen(o,lod):
 n=o.name
 if lod==1:return True
 if n.startswith('SideBud_Bract'):return lod==2 and ('_0.' in n or '_1.' in n)
 if n.startswith(('Juvenile_DarkShell','Juvenile_Pearl','Juvenile_Twig')):
  a=re.search(r'_(\d+)\.',n)
  if not a:return False
  ix=int(a.group(1));extra='_extra_' in n
  if lod==2:return not extra and ix in (0,2,4,6,8,10,12,14)
  return not extra and ix in (1,5,9)
 return True
def data_for(o,dg):
 e=o.evaluated_get(dg);m=e.to_mesh();mw=e.matrix_world
 v=[tuple(mw@x.co) for x in m.vertices]
 m.calc_loop_triangles();uv=m.uv_layers.active
 f=[tuple(t.vertices) for t in m.loop_triangles]
 mats=[m.materials[m.polygons[t.polygon_index].material_index].name if len(m.materials) else None for t in m.loop_triangles]
 u=[tuple(tuple(uv.data[l].uv) for l in t.loops) if uv else ((0,0),(0,0),(0,0)) for t in m.loop_triangles]
 e.to_mesh_clear();return v,f,mats,u
def mesh_from(name,chunks):
 vs=[];fs=[];ms=[];us=[]
 for v,f,m,u in chunks:
  n=len(vs);vs.extend(v);fs.extend(tuple(i+n for i in t) for t in f);ms.extend(m);us.extend(u)
 # Drop zero-area triangles (duplicate sphere-pole vertices or collapsed strips).
 valid=[i for i,t in enumerate(fs) if len(set(t))==3 and (Vector(vs[t[1]])-Vector(vs[t[0]])).cross(Vector(vs[t[2]])-Vector(vs[t[0]])).length*.5>1e-12]
 fs=[fs[i] for i in valid];ms=[ms[i] for i in valid];us=[us[i] for i in valid]
 used=sorted({i for t in fs for i in t});remap={v:i for i,v in enumerate(used)};vs=[vs[i] for i in used];fs=[tuple(remap[i] for i in t) for t in fs]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
 unique=[]
 for m in ms:
  if m and m not in unique:unique.append(m)
 for m in unique:mesh.materials.append(bpy.data.materials[m])
 uv=mesh.uv_layers.new(name='UVMap')
 for poly,mat,uvs in zip(mesh.polygons,ms,us):
  if mat:poly.material_index=unique.index(mat)
  poly.use_smooth=True
  for loop,xy in zip(poly.loop_indices,uvs):uv.data[loop].uv=xy
 return mesh
def simplify(chunk,budget,scene):
 mesh=mesh_from('TempLOD',chunk)
 ob=bpy.data.objects.new('TempLOD',mesh);scene.collection.objects.link(ob)
 if len(mesh.polygons)>budget:
  mod=ob.modifiers.new('Triangle budget','DECIMATE');mod.ratio=budget/len(mesh.polygons);mod.use_collapse_triangulate=True
  bpy.context.view_layer.update()
 result=data_for(ob,bpy.context.evaluated_depsgraph_get())
 bpy.data.objects.remove(ob,do_unlink=True)
 if not mesh.users:bpy.data.meshes.remove(mesh)
 return result
def pivot(s,i):return next(o for o in s.objects if o.name.startswith(f'Petal_{i:02d}_Pivot'))

def material(name,color,back=None):
 m=bpy.data.materials.get(name)
 if m:return m.name
 m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;bs=nt.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=.68
 if back:
  n=nt.nodes.new('ShaderNodeNewGeometry');mix=nt.nodes.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(*color,1);mix.inputs[2].default_value=(*back,1);nt.links.new(n.outputs['Backfacing'],mix.inputs[0]);nt.links.new(mix.outputs[0],bs.inputs['Base Color'])
 return m.name
def surface(o,data,lod,state):
 v,fs,ms,uv=data;n=o.name;leaf=n.startswith('Leaf_');sepal=n.startswith('Sepal_')
 rows=33 if leaf else 25;cols=13
 assert len(v)==rows*cols*2,(n,len(v))
 if leaf:
  rr=([0,3,6,9,12,15,18,21,24,27,30,32] if lod==1 else ([0,6,12,18,24,32] if lod==2 else [0,9,19,32]))
  cc=[0,3,6,9,12] if lod==1 else [0,6,12]
 else:
  rr=([0,3,6,9,12,15,18,21,24] if lod==1 else ([0,6,12,18,24] if lod==2 else [0,10,18,24]))
  cc=[0,3,6,9,12] if lod==1 else [0,6,12]
 verts=[v[r*cols+c] for r in rr for c in cc];faces=[];mats=[];uvs=[]
 mat=o.data.materials[0].name
 if sepal:mat=material('Crowd_Sepal_Closed',(.083,.065,.043)) if state=='closed' else material('Crowd_Sepal_Open',(.79,.76,.66),(.115,.087,.053))
 if lod==3 and leaf:mat=material('Crowd_Leaf_Far',(.055,.095,.026))
 if lod==3 and not leaf and not sepal:mat=material('Crowd_Petal_Far',(.83,.80,.71))
 w=len(cc);uvlookup=[(c/12,r/(rows-1)) for r in rr for c in cc]
 for j in range(len(rr)-1):
  for i in range(w-1):
   a=j*w+i;b=(j+1)*w+i
   for tri in ((a,b,b+1),(a,b+1,a+1)):
    faces.append(tri);mats.append(mat);uvs.append(tuple(uvlookup[k] for k in tri))
 return verts,faces,mats,uvs
def simple_bud(o,data,lod,state):
 # Use source world bounds and local axes; closed husk is opaque, opening pearl is an independent cap.
 import math
 v,fs,ms,uv=data;mw=o.matrix_world;inv=mw.inverted();local=[inv@Vector(x) for x in v]
 mn=[min(x[i] for x in local) for i in range(3)];mx=[max(x[i] for x in local) for i in range(3)]
 c=Vector([(a+b)/2 for a,b in zip(mn,mx)]);rad=[max((b-a)/2,1e-5) for a,b in zip(mn,mx)]
 is_shell='DarkShell' in o.name;cup=is_shell and state!='closed';axis=max(range(3),key=lambda i:rad[i])
 # Use the long local axis as the bud axis, retaining its world orientation.
 axes=[i for i in range(3) if i!=axis];rings=4 if lod==1 else (3 if lod==2 else 2);sides=8 if lod==1 else (6 if lod==2 else 4)
 lo=-math.pi/2;hi=(-.15 if cup else math.pi/2)
 vs=[];ff=[];mm=[];uu=[]
 mat=material('Crowd_Bud_Dark',(.10,.076,.045)) if is_shell else material('Crowd_Bud_Pearl',(.78,.75,.65))
 for j in range(rings+1):
  t=lo+(hi-lo)*j/rings
  for i in range(sides):
   a=2*math.pi*i/sides;pt=c.copy();pt[axis]+=rad[axis]*math.sin(t);pt[axes[0]]+=rad[axes[0]]*math.cos(t)*math.cos(a);pt[axes[1]]+=rad[axes[1]]*math.cos(t)*math.sin(a);vs.append(tuple(mw@pt))
 for j in range(rings):
  for i in range(sides):
   a=j*sides+i;b=j*sides+(i+1)%sides;z=(j+1)*sides+i;y=(j+1)*sides+(i+1)%sides
   for tri in ((a,b,y),(a,y,z)):ff.append(tri);mm.append(mat);uu.append(((0,0),(0,0),(0,0)))
 return vs,ff,mm,uu

summary=[]
for kind,items in states.items():
 bpy.ops.wm.open_mainfile(filepath=str(d/f'FL01_v09_Hero_V5_{kind}.blend'),use_scripts=False)
 s=bpy.context.scene
 src=list(s.objects)
 for o in src:
  for m in o.modifiers:m.show_viewport=False
 s.frame_set(1);baseline=[pivot(s,i).location.copy() for i in range(1,6)]
 parent=bpy.data.collections.new('FL01_Crowd_V3');s.collection.children.link(parent)
 keep=[]
 for frame,state in items:
  s.frame_set(frame);bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
  detached={i for i in range(1,6) if (pivot(s,i).location-baseline[i-1]).length>.001}
  source=[]
  for o in src:
   if o.type!='MESH' or o.hide_render:continue
   k=group(o)
   if not k:continue
   if state=='closed' and o.name.startswith(('SideBud_Pearl','Juvenile_Pearl')):continue
   if k in ('head','center') and o.name.startswith(('Petal_','Fruit_')):
    match=re.match(r'(?:Petal|Fruit)_(\d+)',o.name)
    if match and int(match.group(1)) in detached:continue
   source.append((o,k,data_for(o,dg)))
  for lod,b in budgets.items():
   name=f'FL01_{kind}_{state}_LOD{lod}'
   pieces=[]
   for k,limit in b.items():
    items2=[(o,data) for o,g,data in source if g==k and chosen(o,lod)]
    if k in ('head','leaves'):
     pieces.extend(surface(o,data,lod,state) for o,data in items2)
    elif k in ('side','juvenile'):
     buds=[simple_bud(o,data,lod,state) for o,data in items2 if 'DarkShell' in o.name or 'Pearl' in o.name]
     other=[data for o,data in items2 if 'DarkShell' not in o.name and 'Pearl' not in o.name]
     if buds:pieces.append(simplify(buds,limit,s))
     if other and lod==1:pieces.append(simplify(other,60,s))
    else:
     chunks=[]
     for o,data in items2:
      if o.name.startswith('Fruit_'):
       data=(data[0],data[1],[material('Crowd_AttachedFruit',(.41,.29,.10))]*len(data[1]),data[3])
      chunks.append(data)
     if chunks:pieces.append(simplify(chunks,limit,s))
   mesh=mesh_from(name,pieces);mesh.calc_loop_triangles()
   coll=bpy.data.collections.new(name);parent.children.link(coll)
   o=bpy.data.objects.new(name,mesh);coll.objects.link(o);o.asset_mark();o['source']='FL01 v0.9 Hero V5';o['source_frame']=frame;o['lod']=lod;o['stage']=state;o['detached_petal_ids']=','.join(map(str,sorted(detached)))
   keep.append((coll,o))
   coords=[v.co for v in mesh.vertices];dims=[max(v[a] for v in coords)-min(v[a] for v in coords) for a in range(3)]
   rec=dict(name=name,triangles=len(mesh.loop_triangles),vertices=len(mesh.vertices),materials=len(mesh.materials),bounds_m=[round(x,6) for x in dims],detached=sorted(detached));summary.append(rec);print('LOD',json.dumps(rec),flush=True)
 for o in src:bpy.data.objects.remove(o,do_unlink=True)
 for coll in list(s.collection.children):
  if coll!=parent:s.collection.children.unlink(coll)
 for coll,o in keep:
  lc=bpy.context.view_layer.layer_collection.children[parent.name].children[coll.name]
  lc.exclude=not (o['lod']==1 and o['stage']=='open')
 s.name=f'FL01_Crowd_V3_{kind}'
 s.frame_set(1);s.render.filepath='//'
 bpy.data.orphans_purge(do_local_ids=True,do_linked_ids=True,do_recursive=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(out/f'FL01_Crowd_V3_{kind}.blend'),compress=True)
(out/'crowd_qa.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
