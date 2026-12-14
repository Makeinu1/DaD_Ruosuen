"""Ruosuen massing study. Metres, +X east, +Y north, Z up.
Provisional design only. pip install numpy trimesh vtk
Run: python ruosuen_massing.py (outputs GLB and PNGs next to script).
"""
from pathlib import Path
import numpy as np
import trimesh as tm
import vtk
from vtk.util.numpy_support import numpy_to_vtk, numpy_to_vtkIdTypeArray

OUT=Path(__file__).resolve().parent
RNG=np.random.default_rng(149)
G={}
COL={'ground':(166,163,150),'cliff':(99,100,96),'water':(111,139,147),'road':(207,202,188),'plaza':(219,213,198),'wall':(194,187,169),'roof':(139,135,126),'west':(177,151,125),'east':(158,162,151),'stone':(219,213,195),'wood':(113,100,83),'green':(142,153,126),'market':(169,132,104),'tower':(184,181,165)}
def add(k,v,f):
    G.setdefault(k,[]).append(tm.Trimesh(vertices=np.array(v,float),faces=np.array(f,int),process=False))
def box(k,x,y,z,w,d,h):
    a=tm.creation.box(extents=[w,d,h]);a.apply_translation([x,y,z+h/2]);G.setdefault(k,[]).append(a)
def roof(x,y,z,w,d,h,k='roof'):
    v=[(x-w/2,y-d/2,z),(x+w/2,y-d/2,z),(x+w/2,y+d/2,z),(x-w/2,y+d/2,z),(x,y-d/2,z+h),(x,y+d/2,z+h)]
    add(k,v,[(0,1,4),(3,5,2),(0,4,5),(0,5,3),(1,2,5),(1,5,4),(0,3,2),(0,2,1)])
def shift(y):return 9*np.sin(y/220)+4*np.sin(y/90)
def edge(y,side):return shift(y)+75*side

def zground(x,y):
    # Flat HOME band; gradual north/south elevation, river terrace on west.
    yy=(max(0,y-230)/1150*15 - max(0,-y-230)/1150*10)
    xx=-20*np.clip((-x-950)/490,0,1)
    und=1.5*np.sin(x/130)*np.sin(y/145)*min(1,max(0,(abs(x)-280)/300))
    return float(yy+xx+und)

def strip(side):
    ys=np.linspace(-1550,1550,125); ts=np.linspace(0,1,68)
    v=[]
    for y in ys:
        for t in ts:
            x=edge(y,side)*(1-t)+ (1740 if side==1 else -1450)*t
            v.append((x,y,zground(x,y)))
    f=[];n=len(ts)
    for j in range(len(ys)-1):
        for i in range(n-1):
            q=j*n+i; f += [(q,q+1,q+n+1),(q,q+n+1,q+n)]
    add('ground',v,f)
    # Section of the chasm: upper rock wall; floor deliberately omitted.
    v=[]
    for y in ys:
        x=edge(y,side); z=zground(x,y)
        v.extend([(x,y,z),(x+side*5,y,-42),(x+side*38,y,-95),(x+side*120,y,-180),(x+side*175,y,-245)])
    f=[]
    for j in range(len(ys)-1):
        for i in range(4):
            q=j*5+i;f += [(q,q+1,q+6),(q,q+6,q+5)]
    add('cliff',v,f)
strip(-1);strip(1)
# River and far bank, distinct from the chasm.
box('water',-1560,0,-25,240,3100,1)
box('ground',-1740,0,-27,125,3100,4)
# Road ribbons projected on the terrain.
def road(points,width,k='road'):
    for (x1,y1),(x2,y2) in zip(points,points[1:]):
        d=np.array([x2-x1,y2-y1]); L=np.linalg.norm(d); n=np.array([-d[1],d[0]])/L*width/2
        # subdivide to follow grade
        steps=max(1,int(L/20));v=[]
        for t in np.linspace(0,1,steps+1):
            p=np.array([x1,y1])+d*t
            for s in [-1,1]:
                x,y=p+n*s;v.append((x,y,zground(x,y)+.24))
        f=[]
        for j in range(steps):f += [(2*j,2*j+1,2*j+3),(2*j,2*j+3,2*j+2)]
        add(k,v,f)
# Deliberately sparse named road skeleton; neighborhood lanes below.
for s in [-1,1]:
    for yy in [-720,-102,650]:
        road([(s*1370,yy+40),(s*1000,yy+25),(s*550,yy-10),(s*270,yy),(edge(yy,s),yy)],14)
    road([(s*290,-1450),(s*285,-750),(s*280,-100),(s*315,650),(s*340,1450)],11)
road([(-1330,-900),(-1330,-200),(-1330,700),(-1330,1120)],12)
for s in [-1,1]:
    road([(s*280,0),(s*205,0),(s*145,0)],9)
    road([(s*145,-102),(s*145,-80 if s==1 else -60)],9)
road([(275,-100),(440,-450),(610,-900),(840,-1550)],15)
# Bridges with one primary arch and bridge deck. Diagram geometry, not engineering.
def bridge(y,width):
    xl=edge(y,-1);xr=edge(y,1);z=zground(0,y)
    # masonry arch band, full span; downward curve from crown to rock abutments
    t=np.linspace(0,np.pi,35); cx=(xl+xr)/2; a=(xr-xl)/2
    v=[]
    for u in t:
        x=cx+a*np.cos(u); zz=z-35+30*np.sin(u)
        for sy in [-1,1]:
            v.extend([(x,y+sy*width/2,zz),(x,y+sy*width/2,zz+5)])
    f=[]
    for j in range(len(t)-1):
        q=j*4
        for a1,b1 in [(0,1),(2,3),(0,2),(1,3)]:f += [(q+a1,q+b1,q+4+b1),(q+a1,q+4+b1,q+4+a1)]
    add('stone',v,f)
    for x in np.linspace(xl+7,xr-7,11):
        zz=z-35+30*np.sqrt(max(0,1-((x-cx)/((xr-xl)/2))**2))
        box('stone',x,y,zz+3,6,width,max(1,z-zz-3))
    box('stone',cx,y,z-2,xr-xl+6,width,2.5)
    for sy in [-1,1]:box('stone',cx,y+sy*(width/2-.5),z+.5,xr-xl+6,1,1.5)
for y,w in [(-720,9),(-102,14),(650,9)]:bridge(y,w)
# Reserved precincts (x, y, width, depth). Used only to exclude generic blocks.
reserved=[(-145,0,80,120),(145,0,90,160),(-170,94,64,44),(-181,-89,58,45),(-143,-145,65,45),(-100,205,42,46),(330,135,112,125),(750,-1080,115,112),(-1375,200,140,420)]
def excluded(x,y,w,d):
    if abs(x-edge(y,-1 if x<0 else 1))<w/2+12:return True
    for a,b,c,e in reserved:
        if abs(x-a)<(w+c)/2+7 and abs(y-b)<(d+e)/2+7:return True
    for yy in [-720,-102,650]:
        if abs(y-yy)<d/2+25:return True
    if abs(abs(x)-290)<w/2+20:return True
    if x>0 and y<-100 and abs(x-(275+(-y-100)*.39))<w/2+20:return True
    if x<0 and abs(x+1330)<w/2+13:return True
    if 145<abs(x)<290 and abs(y)<d/2+8:return True
    return False
# Local blocks, variable density; no individual ownership or addresses.
count=0
for s in [-1,1]:
    for iy,y0 in enumerate(np.arange(-1410,1411,31)):
        for ix,xx in enumerate(np.arange(100,1420,30)):
            x=s*(xx+RNG.uniform(-4,4)+(iy//5%2)*5+12*np.sin(y0/120)+8*np.sin(y0/47));y=y0+RNG.uniform(-4,4)+13*np.sin(xx/110)+6*np.sin(xx/51)
            # irregular outskirts with small courts and open pockets
            radial=(abs(x)/1500)**4+(abs(y)/1480)**4
            if radial>1.08 or (radial>.75 and RNG.random()<.35):continue
            if ix%5==4 or iy%5==4:continue
            if RNG.random()<(.09 if s<0 else .17):continue
            w=RNG.uniform(14,23) if s<0 else RNG.uniform(15,26);d=RNG.uniform(15,24)
            if excluded(x,y,w,d):continue
            z=zground(x,y); h=RNG.uniform(7,15) if s<0 else RNG.uniform(6,13)
            box('wall' if RNG.random()<.65 else ('west' if s<0 else 'east'),x,y,z-.8,w,d,h+.8)
            roof(x,y,z+h,w+1,d+1,RNG.uniform(2.5,5))
            count+=1
# Squares, stations, recognizable massing. Temporary positions only.
for s,w,d in [(-1,80,120),(1,90,160)]:
    x=s*145; box('plaza',x,0,-.05,w,d,.35)
    box('stone',x,0,.3,32 if s<0 else 38,30,12)
    roof(x,0,12.3,35 if s<0 else 41,32,7)
    # timber headframe and cable wheel as simple massing
    for dx in [-7,7]:
        for dy in [11,19]:box('wood',x+dx,dy,0,2,2,25)
    box('wood',x,15,23,17,10,2)
    wheel=tm.creation.cylinder(radius=5,height=2,sections=12);wheel.apply_transform(tm.transformations.rotation_matrix(np.pi/2,[1,0,0]));wheel.apply_translation([x,15,22]);G.setdefault('wood',[]).append(wheel)
# Cartographic institute / inn / trading hall
for x,y,w,d,h in [(-170,94,58,36,20),(-181,-89,48,30,14),(-143,-145,57,32,14)]:
    z=zground(x,y);box('stone',x,y,z,w,d,h);roof(x,y,z+h,w+2,d+2,7)
# Market street canopies; ground road and small awnings, not a stadium plaza.
for i in range(6):
    x=-242+i*23;y=-167;z=zground(x,y);box('market',x,y,z+3,15,8,1.5)
# Garan surface pavilion only; no speculative subterranean silhouette.
x=edge(205,-1)-10;y=205;z=zground(x,y);box('stone',x,y,z,18,22,9);roof(x,y,z+9,20,24,5)
# Matenrou rectangular stacked silhouette, deliberately provisional height.
x=330;y=135;z=zground(x,y)
for w,d,h in [(85,80,22),(57,54,28),(43,43,29),(30,30,18)]:
    box('tower',x,y,z,w,d,h);z+=h;box('stone',x,y,z,w+9,d+9,2);z+=2
# workshop yards and sheds
for x,y in [(220,-56),(220,50),(235,100),(385,-110)]:
    z=zground(x,y);box('east',x,y,z,23,35,8);roof(x,y,z+8,25,37,4)
for x,y in [(174,-57),(176,-30),(182,35)]:
    z=zground(x,y);box('wood',x,y,z,5,5,3)
# Church, no iconography fixed.
x=750;y=-1080;z=zground(x,y);box('stone',x,y,z,48,38,15);roof(x,y,z+15,50,40,10)
# Harbor sheds and piers.
for y in np.arange(-50,440,65):
    z=zground(-1405,y);box('west',-1405,y,z,55,43,10);roof(-1405,y,z+10,57,45,5)
    box('wood',-1480,y,-24,92,13,2)
# Scattered small green courtyards / trees are massing proxies only.
for i in range(110):
    x=RNG.uniform(-1330,1450);y=RNG.uniform(-1450,1450)
    if abs(x)<110 or not excluded(x,y,6,6):continue
    if any(abs(x-a)<c/2 and abs(y-b)<e/2 for a,b,c,e in reserved):continue
    # avoid roads, use outer margin only for clarity
    if abs(x)<1150 and abs(y)<1200:continue
    z=zground(x,y);a=tm.creation.icosphere(subdivisions=0,radius=RNG.uniform(4,7));a.apply_translation([x,y,z+6]);G.setdefault('green',[]).append(a)
meshes={k:tm.util.concatenate(v) for k,v in G.items()}
scene=tm.Scene()
for k,m in meshes.items():
    m.visual.face_colors=np.tile([*COL[k],255],(len(m.faces),1));scene.add_geometry(m,geom_name=k,node_name=k)
# glTF convention Y-up: rotate Z-up model on export; script remains Z-up.
scene.apply_transform(tm.transformations.rotation_matrix(-np.pi/2,[1,0,0]));scene.export(OUT/'ruosuen_massing.glb')
# Render same geometry via VTK/EGL. No labels, no fabricated scale bar.
def render(filename,position,scale,target=(0,0,-35)):
    ren=vtk.vtkRenderer();ren.SetBackground(.94,.93,.90)
    # Rendering-only dark void backdrop; not a physical floor in the GLB.
    void=vtk.vtkPlaneSource();void.SetOrigin(-260,-1550,-360);void.SetPoint1(260,-1550,-360);void.SetPoint2(-260,1550,-360);vm=vtk.vtkPolyDataMapper();vm.SetInputConnection(void.GetOutputPort());va=vtk.vtkActor();va.SetMapper(vm);va.GetProperty().SetColor(.16,.18,.19);va.GetProperty().LightingOff();ren.AddActor(va)
    for k,m in meshes.items():
        p=vtk.vtkPoints();p.SetData(numpy_to_vtk(np.ascontiguousarray(m.vertices),deep=True)); c=vtk.vtkCellArray(); f=np.column_stack([np.full(len(m.faces),3),m.faces]).astype(np.int64);c.SetCells(len(f),numpy_to_vtkIdTypeArray(f.ravel(),deep=True));pd=vtk.vtkPolyData();pd.SetPoints(p);pd.SetPolys(c);mapper=vtk.vtkPolyDataMapper();mapper.SetInputData(pd);a=vtk.vtkActor();a.SetMapper(mapper);a.GetProperty().SetColor(*(np.array(COL[k])/255));a.GetProperty().SetAmbient(.46);a.GetProperty().SetDiffuse(.54);a.GetProperty().SetInterpolationToFlat();ren.AddActor(a)
    win=vtk.vtkEGLRenderWindow();win.SetOffScreenRendering(1);win.AddRenderer(ren);win.SetSize(1600,1200);win.SetMultiSamples(4)
    cam=ren.GetActiveCamera();cam.SetPosition(*position);cam.SetFocalPoint(*target);cam.SetViewUp(0,1,0);cam.ParallelProjectionOn();cam.SetParallelScale(scale);ren.ResetCameraClippingRange();win.Render();w=vtk.vtkWindowToImageFilter();w.SetInput(win);w.Update();writer=vtk.vtkPNGWriter();writer.SetFileName(str(OUT/filename));writer.SetInputConnection(w.GetOutputPort());writer.Write();win.Finalize()
render('plan.png',(0,0,5500),1650)
render('birdseye.png',(0,-3300,4200),1500)
render('center.png',(350,-1150,1100),420,(0,0,-15))
print('Generic buildings',count,'triangles',sum(len(m.faces) for m in meshes.values()))
