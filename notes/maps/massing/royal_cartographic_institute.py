"""Ruosuen Royal Cartographic Institute concept. Metres, X east, Y north, Z up.
Requires numpy, trimesh, vtk, Pillow. Generates model and orthographic views.
Author-approved exterior massing (2026-12-15); not construction drawings. See world/underground/terminal-geography.md §11.7.
"""
from pathlib import Path
import math
import numpy as np
import trimesh as tm
import vtk
from vtk.util.numpy_support import numpy_to_vtk, numpy_to_vtkIdTypeArray
from PIL import Image
OUT=Path(__file__).resolve().parent
parts=[]
P={'stone':'#c5b397','stone2':'#b5a68e','trim':'#dfcdb0','base':'#a09380','slate':'#607480','slate2':'#6d818c','dark':'#35464a','glass':'#536a73','wood':'#715d46','brass':'#9b8357','ground':'#cfc5b2','court':'#e0d3b9','earth':'#a99a7d','tree':'#77664d'}
def rgb(c): return tuple(int(P.get(c,c).lstrip('#')[i:i+2],16)/255 for i in (0,2,4))
def add(m,c,name):
    m.visual.face_colors=tuple(int(v*255) for v in rgb(c))+(255,)
    parts.append((m,c,name)); return m
def box(x,y,z,w,d,h,c='stone',name='block'):
    m=tm.creation.box(extents=(w,d,h));m.apply_translation((x,y,z+h/2));return add(m,c,name)
def prism(poly,depth,c,name,axis='y',pos=0):
    # convex cross-section; coordinates horizontal, vertical
    n=len(poly); V=[]
    for s in (pos-depth/2,pos+depth/2):
        for a,b in poly: V.append((a,s,b) if axis=='y' else (s,a,b))
    F=[]
    for i in range(1,n-1):F.extend([(0,i+1,i),(n,n+i,n+i+1)])
    for i in range(n):j=(i+1)%n;F.extend([(i,j,n+j),(i,n+j,n+i)])
    m=tm.Trimesh(vertices=V,faces=F,process=True);m.fix_normals();return add(m,c,name)
def roof(x,y,z,w,d,h,axis='x',c='slate'):
    if axis=='x':
        # ridge parallel x
        prism([(y-d/2,z),(y+d/2,z),(y,z+h)],w,'stone','gable end',axis='x',pos=x)
        for sign in [-1,1]:
            yy=y+sign*d/2; poly=[(y,z+h+.18),(yy,z+.18),(yy,z-.12),(y,z+h-.12)]
            prism(poly,w+.5,c,'slate plane',axis='x',pos=x)
        box(x,y,z+h+.1,w+.55,.24,.18,'slate2','ridge')
    else:
        prism([(x-w/2,z),(x+w/2,z),(x,z+h)],d,'stone','gable end',axis='y',pos=y)
        for sign in [-1,1]:
            xx=x+sign*w/2;prism([(x,z+h+.18),(xx,z+.18),(xx,z-.12),(x,z+h-.12)],d+.5,c,'slate plane',axis='y',pos=y)
        box(x,y,z+h+.1,.24,d+.55,.18,'slate2','ridge')
def arch(u,plane,z,w,h,axis='y',facing=-1,c='glass',rim=.42,depth=.16,name='arched window',mullion=True):
    # front of a wall: dark panel bounded by stone ring; no false claim of actual hollow interior
    r=w/2; spring=z+h-r; p=plane+facing*.085
    poly=[(u-r,z),(u+r,z)]+[(u+r*math.cos(a),spring+r*math.sin(a)) for a in np.linspace(0,math.pi,13)]
    prism(poly,.14,c,name,axis,p)
    def rect(uu,zz,ww,hh,col):
        if axis=='y':box(uu,plane+facing*.19,zz,ww,depth,hh,col,name+' trim')
        else:box(plane+facing*.19,uu,zz,depth,ww,hh,col,name+' trim')
    for sign in [-1,1]:rect(u+sign*(r+rim/2),z,rim,spring-z,'trim')
    for j in range(12):
        a=j*math.pi/12+.012;b=(j+1)*math.pi/12-.012
        poly=[(u+R*math.cos(t),spring+R*math.sin(t)) for R,t in [(r,a),(r+rim,a),(r+rim,b),(r,b)]]
        prism(poly,depth,'trim',name+' voussoir',axis,plane+facing*.19)
    rect(u,z-.21,w+rim*2+.16,.21,'trim')
    if mullion:
        
        for q in [-1,1]:rect(u+q*w*.19,z,.11,spring-z+r*.78,'wood')
        for q in [.34,.65]:rect(u,z+(spring-z)*q,w,.11,'wood')
def belt(x,y,z,w,d):box(x,y,z,w,d,.30,'trim','stringcourse')
# ground; institute courtyard opens south
box(0,-3,-.35,78,56,.35,'ground','ground')
box(0,0,0,56,38,.42,'base','continuous plinth')
box(0,-9,.42,27.9,18,.18,'court','forecourt')
# foundation plinth under building sections, z=.6
# central civic hall with elevated reading room; main core spans x +/-28, y -2..18
box(0,8,.42,56,20,18.2,'stone','north spine')
box(0,8,18.62,29,20,3.4,'stone','raised central hall')
roof(0,8,18.62,57,21,5.5,'x')
# central front bay stone, lower recessed-looking entry and 3 large upper windows
box(0,-2.65,.42,26,1.3,21.6,'stone','central facade')
# broad hipped reading-hall roof, with a practical continuous roof lantern
# four planar roof surfaces; no tower, dome or cathedral gable
verts=[(-15,-3.9,22.15),(15,-3.9,22.15),(15,19,22.15),(-15,19,22.15),(-9,7.55,27.0),(9,7.55,27.0)]
faces=[(0,1,5),(0,5,4),(1,2,5),(2,3,4),(2,4,5),(3,0,4),(0,3,2),(0,2,1)]
m=tm.Trimesh(vertices=verts,faces=faces,process=True);m.fix_normals();add(m,'slate','hipped reading hall roof')
# low continuous clerestory along the ridge, 16m long, north/south windows
box(0,7.55,25.9,16.6,3.1,2.15,'stone2','roof lantern base')
for y in [5.94,9.16]:
    box(0,y,27.1,16.0,.16,1.50,'glass','long roof lantern glazing')
    for x in range(-7,8,2):box(x,y,27.1,.16,.26,1.5,'wood','roof lantern mullion')
roof(0,7.55,28.6,17.5,4.3,1.15,'x')
box(0,-3.3,21.7,30.3,.65,.45,'trim','wide cornice')
belt(0,-2.75,8.4,26.6,1.7);belt(0,-2.75,21.45,26.6,1.7)
arch(0,-3.3,.65,6.5,7.3,c='dark',rim=.65,name='public entry',mullion=False)
for x in [-8,8]:arch(x,-3.3,1.2,3.2,5.5,rim=.4,name='ground floor side portal',mullion=False)
for x in [-8,0,8]:
    arch(x,-3.3,10.0,4.7,8.6,rim=.48,name='reading room window',mullion=False)
    for dx in [-1.16,0,1.16]:box(x+dx,-3.52,10.0,.13,.12,6.23 if dx else 8.4,'wood','window vertical muntin')
    for z in [12.2,14.5,16.1]:box(x,-3.52,z,4.65,.12,.14,'wood','window horizontal muntin')
# squared pilasters to emphasize three bays
for x in [-13,-4,4,13]:
    box(x,-3.55,.42,.8,.65,21.1,'stone2','facade pier');box(x,-3.55,.42,1.15,.9,.8,'trim','pier foot')
# wings x +/-21, y -10..-1, 14x18; open U, gable ends facing south
for s in [-1,1]:
    x=s*21
    box(x,-10,.42,14,18,17.6,'stone','south wing')
    roof(x,-10,18.02,14.8,19,5.6,'y')
    for z in [6.3,12.0,17.4]:belt(x,-10,z,14.45,18.4)
    # prominent twin end fronts: one lower broad arched doorway / 2 pairs windows
    arch(x,-19,.65,4.5,5.0,c='dark',rim=.48,name='wing entrance',mullion=False)
    for dx in [-3.5,3.5]:
        for z in [7.3,12.6]:arch(x+dx,-19,z,2.55,3.95,rim=.30)
    # inside court facing facades, arcaded lower floor, upper paired windows
    inner=x-s*7
    for y in [-15,-9,-3.5]:
        arch(y,inner,1.0,3.5,4.7,axis='x',facing=-s,c='dark',rim=.4,name='court arcade',mullion=False)
        for z in [7.2,12.5]:arch(y,inner,z,2.65,4.1,axis='x',facing=-s,rim=.3)
    outer=x+s*7
    for y in [-15,-9,-3.5]:
        for z in [2,7.5,13]:arch(y,outer,z,2.5,3.7,axis='x',facing=s,rim=.3)
    for xx in [x-6.5,x+6.5]:box(xx,-19.17,.42,.75,.55,17.6,'stone2','wing corner pier')
# side / rear spine fenestration
for s in [-1,1]:
    for y in [3,9,15]:
        for z in [2,7.5,13]:arch(y,s*28,z,2.65,4,axis='x',facing=s,rim=.3)
for x in [-23,-16,-8,0,8,16,23]:
    for z in [2,7.5,13]:arch(x,18,z,2.65,4,facing=1,rim=.3)
# front steps at courtyard threshold, not monumental
for j in range(3):box(0,-19.9+j*.48,.0,24, .56,.20*(j+1),'trim','court entry step')
# central path is plain stone; geometric incised paving stripe not a heraldic symbol
box(0,-10,.60,5.5,17.5,.025,'trim','central paving path')
for x in [-9.6,9.6]:
    for y in [-14,-7]:
        box(x,y,.61,5.2,4.4,.30,'base','low rectangular planting bed')
        box(x,y,.91,4.7,3.9,.03,'earth','planting soil')
        # bare simple tree, low-poly trunks/branches
        def branch(a,b,r):
            v=np.array(b)-np.array(a); m=tm.creation.cylinder(radius=r,height=np.linalg.norm(v),sections=6);m.apply_transform(tm.geometry.align_vectors([0,0,1],v));m.apply_translation((np.array(a)+np.array(b))/2);add(m,'tree','bare tree')
        branch((x,y,.94),(x,y,4.4),.18)
        for k in range(5):
            ang=k*2.4; branch((x,y,2.9+k*.25),(x+1.15*np.cos(ang),y+1.15*np.sin(ang),4.5+k*.16),.065)
# export metric scene, no hidden animation or interior
scene=tm.Scene()
for i,(m,c,n) in enumerate(parts):scene.add_geometry(m,node_name=f'{i:04d}_{n}',geom_name=f'{i:04d}_{n}')
# glTF convention Y-up
scene.apply_transform(tm.transformations.rotation_matrix(-math.pi/2,[1,0,0]));scene.export(OUT/'institute.glb')
# VTK rendering from the same geometry
ren=vtk.vtkRenderer();ren.SetBackground(.93,.92,.89);ren.SetBackground2(.80,.84,.85);ren.GradientBackgroundOn()
for m,c,n in parts:
    pts=vtk.vtkPoints();pts.SetData(numpy_to_vtk(np.asarray(m.vertices,dtype=np.float64),deep=True));f=np.asarray(m.faces,dtype=np.int64);cells=np.column_stack([np.full(len(f),3),f]).ravel();ca=vtk.vtkCellArray();ca.SetCells(len(f),numpy_to_vtkIdTypeArray(cells,deep=True));pd=vtk.vtkPolyData();pd.SetPoints(pts);pd.SetPolys(ca)
    mapper=vtk.vtkPolyDataMapper();mapper.SetInputData(pd);act=vtk.vtkActor();act.SetMapper(mapper);act.GetProperty().SetColor(*rgb(c));act.GetProperty().SetAmbient(.45);act.GetProperty().SetDiffuse(.55);act.GetProperty().SetInterpolationToFlat();ren.AddActor(act)
ren.AutomaticLightCreationOff()
for pos,inten in [((-65,-90,100),.85),((80,30,60),.35)]:
    l=vtk.vtkLight();l.SetLightTypeToSceneLight();l.SetPosition(*pos);l.SetFocalPoint(0,0,8);l.SetIntensity(inten);ren.AddLight(l)
rw=vtk.vtkRenderWindow();rw.SetOffScreenRendering(1);rw.AddRenderer(ren);rw.SetSize(1500,1050);rw.SetMultiSamples(8)
cam=ren.GetActiveCamera();cam.ParallelProjectionOn()
for name,pos,target,up,scale in [('front',(0,-120,18),(0,0,13),(0,0,1),25),('oblique',(88,-122,76),(0,-1,11),(0,0,1),31),('plan',(0,0,180),(0,0,0),(0,1,0),32)]:
    cam.SetPosition(*pos);cam.SetFocalPoint(*target);cam.SetViewUp(*up);cam.SetParallelScale(scale);ren.ResetCameraClippingRange();rw.Render();w=vtk.vtkWindowToImageFilter();w.SetInput(rw);w.Update();writer=vtk.vtkPNGWriter();writer.SetFileName(str(OUT/f'{name}.png'));writer.SetInputConnection(w.GetOutputPort());writer.Write()
print('parts',len(parts),'triangles',sum(len(m.faces) for m,_,_ in parts))