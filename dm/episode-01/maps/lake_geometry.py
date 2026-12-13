"""PR152 Lake r03 provisional Z-up metric blockout. numpy, shapely>=2.1, trimesh, matplotlib."""
from pathlib import Path
import math,json,argparse
import numpy as np,shapely,trimesh
from shapely.geometry import Polygon,Point,LineString,box
from shapely.ops import unary_union
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
P={k:np.array(v,float) for k,v in {'E':[-72,-111,2.5],'V':[-58,-84,2.1],'A':[-23.45,-96,2.22],'B':[-7.67,-96,2.37],'C':[3.2,-95,2.45],'P0':[8.5,-86,1.95],'COVE':[22,-82,0],'S1_BASE':[44.8,-58.4,2.88],'S1_CENTER':[64,-8,3.2]}.items()}
source=Path(__file__).resolve().parent.parent/'e01-02-canonical-spec.json'
if source.exists(): P={k:np.array([v['pos'][a] for a in 'xyz']) for k,v in json.loads(source.read_text())['nodes'].items()}
def shore(x):
 g=lambda a:math.exp(-a*a)
 return -68-4*math.sin((x+35)/36)-34*g((x-22)/11.5)+78*g((x-68)/28)+16*g((x+115)/38)-.14*max(0,-110-x)-.25*max(0,x-95)
water=Polygon([(x,shore(x)) for x in np.linspace(-173,157,166)]+[(169,-15),(164,85),(151,205),(110,322),(40,385),(-44,395),(-108,367),(-160,305),(-181,192),(-189,75),(-184,-20)])
outer=Polygon([(-224,-90),(-130,-111),(120,-111),(205,-100),(225,35),(211,220),(174,365),(80,440),(-65,445),(-180,402),(-219,280),(-235,100)])
land=outer.difference(water);near=land.intersection(box(-125,-111,110,15))
barrier=land.intersection(box(15,-111,29,-94));ridge=Polygon([(-5,-93.1),(-3.9,-97.8),(-1.5,-98),(-.1,-93.7),(-2.1,-91.4)]);entry=Polygon([(-64,-109.9),(-59.5,-109.8),(-55.8,-105.8),(-61,-104.6)])
main=np.array([P['E'][:2],[-69,-103],[-61,-99],[-47,-99],[-35,-97],P['A'][:2],P['B'][:2],[-7.7,-102],[-1,-103],[3.2,-101],P['C'][:2],P['P0'][:2]]);spur=np.array([[-69,-103],[-65,-98],[-62,-91],P['V'][:2]])
def base(x,y):
 h=min(2.8,.35+.08*max(0,shore(x)-y))+.35*math.sin(x*.085)*math.cos(y*.085)
 if x>36 and y>-58:h=min(3.8,h+1.15*math.exp(-((x-66)/24)**2))
 return h*min(1,Point(x,y).distance(water)/3)
keys=[k for k in P if k!='COVE'];anchors=np.array([P[k][:2] for k in keys]);r=5
coef=np.linalg.solve(np.exp(-np.sum((anchors[:,None,:]-anchors[None,:,:])**2,axis=2)/r**2),[P[k][2]-base(*P[k][:2]) for k in keys])
def ground(x,y):return max(0,base(x,y)+float(np.exp(-np.sum((anchors-[x,y])**2,axis=1)/r**2)@coef))*min(1,Point(x,y).distance(water)/.4)
foot=np.array([-7.9,-86.1]);slope=1/math.tan(math.radians(43));Z0,Z1=190.,230.;h0=np.array([17.75,22.]);h1=h0*Z1/Z0;c0=foot+[0,Z0*slope];c1=foot+[0,Z1*slope];slot0=box(*(c0-h0),*(c0+h0));slot1=box(*(c1-h1),*(c1+h1))
def roof(x,y):return 35+155*min(1,Point(x,y).distance(outer.boundary)/65)
scene=trimesh.Scene()
def mesh(v,f,col):
 m=trimesh.Trimesh(vertices=v,faces=f,process=False);m.visual.face_colors=np.tile([*col,255],(len(f),1));return m
def add(n,m):scene.add_geometry(m,node_name=n,geom_name=n)
def tess(poly,z,col,step,anchor=False):
 v=[];f=[];a,b,c,d=poly.bounds
 xx=sorted(set(np.arange(math.floor(a/step)*step,c+step,step).tolist()+([float(p[0]) for p in P.values()] if anchor else [])));yy=sorted(set(np.arange(math.floor(b/step)*step,d+step,step).tolist()+([float(p[1]) for p in P.values()] if anchor else [])))
 for x0,x1 in zip(xx,xx[1:]):
  if x1<=a or x0>=c:continue
  for y0,y1 in zip(yy,yy[1:]):
   if y1<=b or y0>=d:continue
   for pg in shapely.get_parts(poly.intersection(box(x0,y0,x1,y1))):
    if pg.geom_type!='Polygon' or pg.area<1e-8:continue
    for t in shapely.constrained_delaunay_triangles(pg).geoms:
     if t.area<1e-8:continue
     i=len(v);v.extend([(x,y,z(x,y)) for x,y in list(t.exterior.coords)[:3]]);f.append([i,i+1,i+2])
 return mesh(v,f,col)
def loft(a,b,col):
 v=[];f=[]
 for u,w,i,j in zip(a[:-1],a[1:],b[:-1],b[1:]):
  k=len(v);v.extend([u,w,j,i]);f.extend([[k,k+1,k+2],[k,k+2,k+3]])
 return mesh(v,f,col)
def crag(poly,h,col):
 ring=list(poly.exterior.coords);cent=np.array(poly.centroid.coords[0]);a=[(*p,ground(*p)) for p in ring];b=[(*(cent+.75*(np.array(p)-cent)),ground(*p)+h) for p in ring];v=np.array(b[:-1]);top=mesh(np.vstack([v,[*cent,ground(*cent)+h*1.12]]),[[i,(i+1)%len(v),len(v)] for i in range(len(v))],col);return trimesh.util.concatenate([loft(a,b,col),top])
def build(cavefile):
 add('near_land',tess(near,ground,(138,137,122),2,True));add('far_land',tess(land.difference(near),ground,(94,106,113),12));add('water',tess(water,lambda x,y:0,(46,82,110),13));add('bathymetry',tess(water,lambda x,y:-min(28,Point(x,y).distance(water.boundary)*.72),(45,52,64),10))
 for n,p,h in [('B_ridge',ridge,2.5),('entry_ridge',entry,4),('cove_barrier',barrier,9)]:add(n,crag(p,h,(83,94,103)))
 add('B_flat',crag(Polygon([(-8.9,-95.8),(-8.5,-94.6),(-7,-94.7),(-6.7,-95.7)]),.4,(148,145,132)))
 add('roof_under',tess(outer.difference(slot0),roof,(58,69,83),14));add('roof_top',tess(outer.difference(slot1),lambda x,y:roof(x,y)+40,(62,74,88),14));add('shaft_walls',loft([(*p,Z0) for p in slot0.exterior.coords],[(*p,Z1) for p in slot1.exterior.coords],(80,91,106)))
 walls=[];ring=list(shapely.segmentize(outer,6).exterior.coords)
 for a,b in zip(ring,ring[1:]):
  for seg in shapely.get_parts(LineString([a,b]).difference(box(-73.53,-111.1,-70.47,-110.9))):
   if seg.geom_type=='LineString' and seg.length>1e-7:
    a,b=list(seg.coords);walls.append(loft([(*a,ground(*a)),(*b,ground(*b))],[(*a,roof(*a)),(*b,roof(*b))],(72,82,95)))
 add('outer_walls',trimesh.util.concatenate(walls));add('portal_lintel',loft([(-73.53,-111,5.5),(-70.47,-111,5.5)],[(-73.53,-111,35),(-70.47,-111,35)],(72,82,95)))
 if cavefile:
  cave=trimesh.load(cavefile,force='scene')
  for i,n in enumerate(cave.graph.nodes_geometry):
   tr,g=cave.graph[n];m=cave.geometry[g].copy();m.apply_transform(tr);add('cave_'+str(i),m)
def verify():
 terr=scene.geometry['near_land'].triangles;a,b,c=terr[:,0],terr[:,1],terr[:,2];den=(b[:,1]-c[:,1])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,1]-c[:,1]);ok=abs(den)>1e-10;dd=np.where(ok,den,1)
 def z(x,y):
  u=((b[:,1]-c[:,1])*(x-c[:,0])+(c[:,0]-b[:,0])*(y-c[:,1]))/dd;v=((c[:,1]-a[:,1])*(x-c[:,0])+(a[:,0]-c[:,0])*(y-c[:,1]))/dd;mask=ok&(u>=-1e-7)&(v>=-1e-7)&(u+v<=1+1e-7);return float((u*a[:,2]+v*b[:,2]+(1-u-v)*c[:,2])[mask][0]) if mask.any() else None
 obs=np.concatenate([m.triangles for n,m in scene.geometry.items() if n.startswith(('near_land','far_land','B_','entry_','cove_','roof_','shaft_','outer_','portal_'))]);e1=obs[:,1]-obs[:,0];e2=obs[:,2]-obs[:,0]
 def hit(a,b):
  a=np.array(a);d=np.array(b)-a;p=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,p);valid=abs(det)>1e-9;inv=np.divide(1,det,out=np.zeros_like(det),where=valid);t=a-obs[:,0];u=np.einsum('ij,ij->i',t,p)*inv;q=np.cross(t,e1);v=np.einsum('ij,j->i',q,d)*inv;w=np.einsum('ij,ij->i',e2,q)*inv;return bool(np.any(valid&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(w>1e-5)&(w<.99999)))
 def lit(p,t):
  p=np.array(p)+[0,0,.2];d=np.array([-1.11*t/Z0,slope]);q0=p[:2]+(Z0-p[2])*d;q1=p[:2]+(Z1-p[2])*d
  return slot0.covers(Point(*q0)) and slot1.covers(Point(*q1)) and not hit(p,[*q1,Z1+.001])
 first={k:next((float(t) for t in np.arange(-45,5.01,.25) if lit(P[k],t)),None) for k in ['A','B','C','P0','S1_BASE','S1_CENTER']}
 mature=[(x,y,ground(x,y)) for x in range(40,91,5) for y in range(-52,31,5) if land.covers(Point(x,y))];s1_hits=sum(any(lit(p,t) for t in np.arange(-45,5.01,.25)) for p in mature)
 visibility={k:{j:{str(h):not hit(P[k]+[0,0,h],P[j]+[0,0,.2]) for h in [1.,1.6,2.]} for j in ['A','B','C'] if j!=k} for k in ['E','B']}
 nav=near.difference(unary_union([barrier,ridge,entry]));route={}
 for k,path in [('main',main),('V_spur',spur)]:
  l=LineString(path);ss=np.linspace(0,l.length,math.ceil(l.length/.25)+1);zs=[z(l.interpolate(t).x,l.interpolate(t).y) for t in ss];route[k]={'length_m':round(l.length,2),'centerline_clear':nav.buffer(.0001).covers(l),'max_grade_pct':round(float(max(abs(np.diff(zs)))/(ss[1]-ss[0])*100),2) if None not in zs else None}
 connected=any(g.buffer(.001).covers(Point(*P['C'][:2])) and g.buffer(.001).covers(Point(*P['S1_BASE'][:2])) for g in shapely.get_parts(nav))
 return {'status':'draft','node_surface_error_m':{k:round(z(*P[k][:2])-P[k][2],6) for k in keys if z(*P[k][:2]) is not None},'routes':route,'visibility':visibility,'local_south_shelf_C_to_S1_connected':connected,'first_direct_min_from_W':first,'mature_field_grid_points':len(mature),'mature_field_lit_before_W_plus5':s1_hits,'aperture_bottom_center':[*c0,Z0],'aperture_top_center':[*c1,Z1],'breach_water_clearance_m':water.boundary.distance(Point(-34,-28)),'breach_depth_m_provisional':min(28.,water.boundary.distance(Point(-34,-28))*.72),'water_bounds_m':water.bounds,'cavern_bounds_m':outer.bounds,'whale_sweep_certified':False}
def render(out):
 fig=plt.figure(figsize=(15,8),facecolor='#111b26');ax=fig.add_subplot(121);a3=fig.add_subplot(122,projection='3d');ax.set_facecolor('#111b26');a3.set_facecolor('#111b26')
 for n,m in scene.geometry.items():
  if n.startswith(('roof','shaft','bathymetry','outer','portal')):continue
  rgb=m.visual.face_colors[:,:3]/255;tri=m.triangles;cl=rgb*(.55+.45*np.abs(m.face_normals@np.array([-.3,.4,.866])))[:,None]
  ax.add_collection(PolyCollection(tri[:,:,:2],facecolors=cl,edgecolors='none'));a3.add_collection3d(Poly3DCollection(tri,facecolors=cl,edgecolors='#33424a',linewidths=.10))
 for path in [main,spur]:ax.plot(*path.T,'--',lw=1.8,color='#f4da9e')
 for k,p in P.items():ax.scatter(*p[:2],s=20,c='#f1d8a4');ax.annotate(k,p[:2],xytext=(4,4),textcoords='offset points',color='white',fontsize=9)
 ax.set_xlim(-130,112);ax.set_ylim(-167,36);ax.set_aspect('equal');ax.grid(alpha=.12);ax.tick_params(colors='#9eacb9');ax.set_title('South shore / DM plan (m)',color='white');a3.set_xlim(-235,225);a3.set_ylim(-165,445);a3.set_zlim(-10,60);a3.set_box_aspect((460,610,90));a3.view_init(48,-85);a3.set_axis_off();a3.set_title('Full basin / roof removed',color='white');fig.suptitle('RUOSUEN E01-02 | PR #152 Lake r03 — DRAFT',color='white',fontsize=20);fig.tight_layout();fig.savefig(out/'lake_r03.webp',dpi=155,pil_kwargs={'quality':85,'method':6});plt.close(fig)
 fig,ax=plt.subplots(figsize=(10,7),facecolor='#131e2a');ax.set_facecolor('#131e2a');clip=box(-125,-111,29,30)
 for n in ['near_land','water','entry_ridge','B_ridge','B_flat','cove_barrier']:
  m=scene.geometry[n];tris=[];cols=[]
  for t,col in zip(m.triangles,m.visual.face_colors):
   for p in shapely.get_parts(Polygon(t[:,:2]).intersection(clip)):
    if p.geom_type=='Polygon' and not p.is_empty and p.area>1e-9:tris.append(list(p.exterior.coords));cols.append(col[:3]/255)
  ax.add_collection(PolyCollection(tris,facecolors=np.asarray(cols).reshape(-1,3),edgecolors='none'))
 ax.set_xlim(-125,29);ax.set_ylim(-111,30);ax.set_aspect('equal');ax.set_axis_off();fig.tight_layout(pad=0);fig.savefig(out/'lake_pl_r03.webp',dpi=155,pil_kwargs={'quality':85,'method':6});plt.close(fig)
def main_run():
 p=argparse.ArgumentParser();p.add_argument('--out',type=Path,default=Path(__file__).parent);p.add_argument('--cave',type=Path);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True);build(a.cave);r=verify();(a.out/'verification.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2),flush=True);render(a.out)
 for name,exclude in [('lake_full_r03.glb',()),('lake_cutaway_r03.glb',('roof_','shaft_','outer_','portal_','bathymetry'))]:
  s=trimesh.Scene()
  for n,m in scene.geometry.items():
   if not n.startswith(exclude):s.add_geometry(m.copy(),geom_name=n,node_name=n)
  s.apply_transform(trimesh.transformations.rotation_matrix(-math.pi/2,[1,0,0]));s.export(a.out/name)
if __name__=='__main__':main_run()
