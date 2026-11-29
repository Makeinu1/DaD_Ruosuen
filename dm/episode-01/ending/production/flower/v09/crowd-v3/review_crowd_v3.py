
import bpy, sys, random, math, json
from pathlib import Path
from mathutils import Vector
d=Path(sys.argv[sys.argv.index('--')+1]);bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
def load(kind,names):
 with bpy.data.libraries.load(str(d/f'FL01_Crowd_V3_{kind}.blend'),link=False) as (a,b):
  assert set(names)<=set(a.objects)
  b.objects=names
 return {o.name:o for o in b.objects}
def new_scene(name):
 s=bpy.data.scenes.new(name);bpy.context.window.scene=s;return s
def setup(s,w,h,cam,target,ortho):
 s.render.engine='BLENDER_EEVEE';s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100
 s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=85
 s.world=bpy.data.worlds.new(s.name+'_World');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.10,.14,.19,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.35
 s.view_settings.view_transform='AgX'
 ca=bpy.data.cameras.new('Review camera');co=bpy.data.objects.new('Review camera',ca);s.collection.objects.link(co);co.location=cam;co.rotation_euler=(Vector(target)-co.location).to_track_quat('-Z','Y').to_euler();ca.type='ORTHO';ca.ortho_scale=ortho;s.camera=co
def area(s,name,loc,target,power,size,col):
 l=bpy.data.lights.new(name,'AREA');l.energy=power;l.shape='DISK';l.size=size;l.color=col;o=bpy.data.objects.new(name,l);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def ground(s,size):
 m=bpy.data.meshes.new('Ground');m.from_pydata([(-size,-size,-.001),(size,-size,-.001),(size,size,-.001),(-size,size,-.001)],[],[(0,1,2,3)]);o=bpy.data.objects.new('Ground',m);s.collection.objects.link(o);mat=bpy.data.materials.new('Dark slate');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.018,.024,.03,1);bs.inputs['Roughness'].default_value=.94;m.materials.append(mat)
def add(s,o,loc,rot=0,scale=1):
 n=bpy.data.objects.new(o.name,o.data);s.collection.objects.link(n);n.location=loc;n.rotation_euler.z=rot;n.scale=(scale,)*3;return n
pnames=[f'FL01_P0_{stage}_LOD{lod}' for stage in ['closed','open'] for lod in (1,2,3)]
snames=[f'FL01_S1_{stage}_LOD{lod}' for stage in ['open','partial','spent'] for lod in (1,2,3)]
assets={**load('P0',pnames),**load('S1',snames)}
s.name='LOD Comparison'
setup(s,1200,800,(0,-.64,.62),(0,0,.04),.69);ground(s,2)
area(s,'Key',(-.35,-.4,.6),(0,0,0),5.5,.55,(.84,.91,1))
area(s,'Rim',(.3,.35,.4),(0,0,0),3,.4,(1,.86,.68))
for row,(kind,stage) in enumerate([('P0','closed'),('P0','open'),('S1','spent')]):
 for lod in (1,2,3):
  o=assets[f'FL01_{kind}_{stage}_LOD{lod}']
  add(s,o,((lod-2)*.21,(1-row)*.19,0),0)
s.render.filepath=str(d/'LOD_comparison_front.jpg')
bpy.ops.render.render(write_still=True)
s2=new_scene('Crowd 480 test')
setup(s2,1200,760,(.50,-2.4,1.0),(0,0,.02),2.6);ground(s2,10)
area(s2,'Moon',(-.8,-1.5,1.7),(0,0,0),70,1.3,(.80,.88,1))
area(s2,'Whale reflection',(1.1,.4,1.1),(.3,0,0),28,.9,(1,.86,.62))
rng=random.Random(11129);counts={};faces=0
for iy in range(20):
 for ix in range(24):
  x=(ix-11.5)*.085+rng.uniform(-.025,.025);y=(iy-9.5)*.075+rng.uniform(-.025,.025)
  lod=1 if y<-.45 else (2 if y<.32 else 3)
  if x<-.27:kind,stage='P0','closed'
  else:
   kind='S1' if rng.random()<.7 else 'P0'
   stage=(rng.choice(['open','open','partial','spent']) if kind=='S1' else 'open')
  name=f'FL01_{kind}_{stage}_LOD{lod}';o=assets[name];add(s2,o,(x,y,0),math.radians(rng.uniform(-35,35)),rng.uniform(.8,1.2));counts[name]=counts.get(name,0)+1
  o.data.calc_loop_triangles();faces+=len(o.data.loop_triangles)
print('FIELD_QA',json.dumps(dict(instances=sum(counts.values()),unique_meshes=len(counts),expanded_triangles=faces,counts=counts)),flush=True)
s2.render.filepath=str(d/'Crowd_480_preview_front.jpg')
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(d/'FL01_Crowd_V3_review_front.blend'),compress=True)
