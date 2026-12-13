#!/usr/bin/env python3
"""PR #152 Plan C metric blockout; draft only. Python 3.10+, numpy, shapely>=2.1, matplotlib, trimesh."""
import argparse, json, math, re
from pathlib import Path
from collections import deque
import numpy as np
import shapely
from shapely.geometry import Point, LineString, box
from shapely.ops import unary_union
import trimesh
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d.art3d import Poly3DCollection

FT=0.3048; S=5*FT; W=16*S; H=14*S
# The PR's grid is the authoritative tactical topology. In repo, read its actual Markdown.
GRID_TEXT='''###LL.......####
LLLLL.........##
#LLLL..........#
#..PP..........#
#..PP..........#
#..............#
#..........PP..#
#..........PP..#
#..~...........#
#..~.PP........#
#....PP........#
......P.......##
......P......###
###########..###'''
GRID=GRID_TEXT.splitlines()

def bent(a,b,length,sign=1):
    a,b=np.array(a,float),np.array(b,float); d=b-a; norm=np.linalg.norm(d)
    assert length>=norm
    normal=np.array([-d[1],d[0],0.]); normal/=np.linalg.norm(normal)
    mid=(a+b)/2+sign*normal*math.sqrt((length/2)**2-(norm/2)**2)
    return np.array([a,mid,b])

# Local hall datum: southwest corner at (0,0); +Y north. Z is lake-relative.
# Exact 3-D centerline lengths, not straight-line distances or estimated room crossing.
A=bent((-37,3.048,4.8),(-14,3.048,3.8),25,-1)
B=bent(A[-1],(0,3.048,3.4),15,1)
D=bent((12*S,0,3.4),(30,-25,2.5),30,1)
LOOP=bent(B[1],(0,H-1.5*S,5.9),18,1)
ALC=bent(A[-1],(-14,-5.5,3.7),9,-1)
PATHS={'A':A,'B':B,'D':D,'loop':LOOP,'alcove':ALC}
WIDTH={'A':3.2,'B':3.1,'D':3.05,'loop':1.35,'alcove':2.0}
CEIL={'A':2.5,'B':3.5,'D':3.0,'loop':2.4,'alcove':2.5}
# Rotate 180 degrees so the cave extends behind the southern shore. No atlas registration.
E=np.array([-72.,-111.,2.5]); ROT=np.diag([-1.,-1.,1.]); OFFSET=E-D[-1]@ROT.T
def world(v): return np.asarray(v)@ROT.T+OFFSET
HALL=box(0,0,W,H)

def cell(r,c): return box(c*S,(13-r)*S,(c+1)*S,(14-r)*S)
def cell_at(x,y):
    c=int(x//S); r=13-int(y//S)
    return GRID[r][c] if 0<=c<16 and 0<=r<14 else '#'

def shapes():
    hall=unary_union([cell(r,c) for r,row in enumerate(GRID) for c,k in enumerate(row) if k not in '#P'])
    zones={n:LineString(p[:,:2]).buffer(WIDTH[n]/2,quad_segs=3,cap_style="flat" if n in ("A","D") else "round").difference(HALL) for n,p in PATHS.items()}
    return hall,zones,unary_union([hall,*zones.values()])

def nearest_path(x,y):
    best=(float('inf'),None,0.)
    for n,p in PATHS.items():
        for a,b in zip(p,p[1:]):
            d=b[:2]-a[:2]; t=np.clip(np.dot(np.array([x,y])-a[:2],d)/np.dot(d,d),0,1)
            dist=np.linalg.norm(np.array([x,y])-a[:2]-t*d)
            if dist<best[0]: best=(dist,n,float(a[2]+t*(b[2]-a[2])))
    return best

def floor(x,y,kind=None):
    if kind in ('L','.', '~'): return 5.9 if kind=='L' else 3.4
    return nearest_path(x,y)[2]

def triangles(poly):
    if poly.is_empty: return []
    if poly.geom_type=='Polygon': return list(shapely.constrained_delaunay_triangles(poly).geoms)
    if hasattr(poly,'geoms'): return [t for p in poly.geoms for t in triangles(p)]
    return []

def build():
    hall,zones,walk=shapes(); parts={}; colors={'floor':(133,126,111),'ledge':(186,159,108),'rubble':(122,104,84),'wall':(71,81,89),'roof':(63,73,83),'A':(125,132,136),'B':(125,132,136),'D':(104,135,148),'loop':(133,150,112),'alcove':(154,124,109)}
    def add(name,coords): parts.setdefault(name,[]).append(np.array(coords,float))
    def surface(poly,name,zfn):
        for t in triangles(poly):
            xy=list(t.exterior.coords)[:3]; add(name,[(x,y,zfn(x,y)) for x,y in xy])
    # Grid cells give exact tactical dimensions and holes, including four pillar clusters.
    for r,row in enumerate(GRID):
        for c,k in enumerate(row):
            if k in '#P': continue
            poly=cell(r,c); name={'L':'ledge','~':'rubble'}.get(k,'floor')
            surface(poly,name,lambda x,y,k=k:floor(x,y,k))
            surface(poly,'roof',lambda x,y:10.4)
            if k=='L':
                for dr,dc in [(1,0),(-1,0),(0,1),(0,-1)]:
                    rr,cc=r+dr,c+dc
                    if 0<=rr<14 and 0<=cc<16 and GRID[rr][cc] in '.~':
                        e=poly.boundary.intersection(cell(rr,cc).boundary)
                        if e.geom_type=='LineString':
                            a,b=list(e.coords); add('wall',[(*a,3.4),(*b,3.4),(*b,5.9)]);add('wall',[(*a,3.4),(*b,5.9),(*a,5.9)])
    # Subdivide corridor polygons; avoid overlapping junction surfaces by precedence.
    done=hall
    for n,poly in zones.items():
        poly=poly.difference(done); done=done.union(poly)
        x0,y0,x1,y1=poly.bounds
        for x in np.arange(math.floor(x0),math.ceil(x1),1.0):
            for y in np.arange(math.floor(y0),math.ceil(y1),1.0):
                q=poly.intersection(box(x,y,x+1,y+1))
                surface(q,n,lambda x,y:floor(x,y))
                surface(q,'roof',lambda x,y:floor(x,y)+CEIL[nearest_path(x,y)[1]])
    # Vertical boundary surfaces, including internal pillar holes. Portal ends are left open.
    portals=[Point(*A[0,:2]),Point(*D[-1,:2])]
    polygons=[walk] if walk.geom_type=='Polygon' else list(walk.geoms)
    for poly in polygons:
        for ring in [poly.exterior,*poly.interiors]:
            for a,b in zip(ring.coords,list(ring.coords)[1:]):
                m=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
                if any(m.distance(p)<1.8 for p in portals): continue
                def levels(v):
                    if HALL.buffer(1e-6).covers(Point(*v)):
                        return 3.4,10.4
                    z= floor(*v); return z,z+CEIL[nearest_path(*v)[1]]
                za,ta=levels(a);zb,tb=levels(b)
                add('wall',[(*a,za),(*b,zb),(*b,tb)]); add('wall',[(*a,za),(*b,tb),(*a,ta)])
    return parts,colors,walk

def verify(walk):
    valid={(r,c) for r in range(13) for c in range(15) if all(GRID[r+i][c+j] not in '#PL' for i in (0,1) for j in (0,1))}
    seen={(4,8)}; q=deque(seen)
    while q:
        r,c=q.popleft()
        for n in [(r+1,c),(r-1,c),(r,c+1),(r,c-1)]:
            if n in valid and n not in seen: seen.add(n);q.append(n)
    lengths={n:float(np.linalg.norm(np.diff(p,axis=0),axis=1).sum()) for n,p in PATHS.items()}
    expected={'A':25,'B':15,'D':30,'loop':18,'alcove':9}
    assert all(abs(lengths[n]-v)<1e-8 for n,v in expected.items())
    assert walk.geom_type=='Polygon',walk.geom_type
    assert np.linalg.norm(world(D[-1])-E)<1e-8
    assert seen==valid
    path_inside={n:walk.buffer(1e-6).covers(LineString(p[:,:2])) for n,p in PATHS.items()}
    assert all(path_inside.values()),path_inside
    return {'status':'draft; exact centerlines and static topology only','length_m':lengths,'lake_E':E.tolist(),'local_to_lake_rotation':ROT.tolist(),'local_to_lake_translation_m':OFFSET.tolist(),'hall_m':[W,H],'wolf_2x2_valid':len(valid),'wolf_2x2_reached':len(seen),'path_centers_inside':path_inside,'max_centerline_grade_pct':{n:float(100*max(abs(d[2])/np.linalg.norm(d[:2]) for d in np.diff(p,axis=0))) for n,p in PATHS.items()},'centerlines_local_m':{n:p.tolist() for n,p in PATHS.items()}}

def render(parts,colors,walk,out):
    fig=plt.figure(figsize=(14,8),facecolor='#101820'); ax=fig.add_subplot(121); a3=fig.add_subplot(122,projection='3d')
    ax.set_facecolor('#101820');a3.set_facecolor('#101820')
    for n,faces in parts.items():
        rgb=np.array(colors[n])/255
        if n not in ('wall','roof'):
            from matplotlib.collections import PolyCollection
            ax.add_collection(PolyCollection([f[:,:2] for f in faces],facecolors=[rgb],edgecolors='#28323a',linewidths=.15))
        if n!='roof':
            shade=[]
            for f in faces:
                normal=np.cross(f[1]-f[0],f[2]-f[0]); normal/=max(np.linalg.norm(normal),1e-9)
                shade.append(np.clip(rgb*(.63+.37*abs(normal@np.array([.4,-.4,.824]))),0,1))
            display=faces
            if n=='wall':
                display=[]
                for f in faces:
                    q=f.copy()
                    # Cut wall tops for the preview only; actual GLB retains full height.
                    for i,(x,y,z) in enumerate(q):
                        base=3.4 if HALL.buffer(1e-6).covers(Point(x,y)) else floor(x,y)
                        q[i,2]=min(z,base+0.9)
                    display.append(q)
            a3.add_collection3d(Poly3DCollection(display,facecolors=shade,edgecolors='#23303a',linewidths=.16))
    for n,p in PATHS.items():
        ax.plot(p[:,0],p[:,1],ls='--',lw=1.5,color='#d4e6ed'); ax.text(*p[1,:2],n,fontsize=10,color='white',ha='center',va='bottom')
    ax.scatter([9*S],[H-5*S],s=60,c='#dd716a');ax.text(9*S,H-5*S+1,'Wolf',color='white',ha='center',fontsize=9)
    ax.set_aspect('equal');ax.set_xlim(-42,35);ax.set_ylim(-29,25); ax.tick_params(colors='#b3c3cb');ax.grid(alpha=.12);ax.set_title('Plan C / metric plan (m)',color='white')
    a3.set_xlim(-42,35);a3.set_ylim(-29,25);a3.set_zlim(0,12);a3.set_box_aspect((77,54,15),zoom=1.3);a3.view_init(48,-75);a3.set_axis_off();a3.set_title('Cutaway preview / wall tops clipped',color='white')
    fig.suptitle('RUOSUEN E01-02 | PLAN C r03 — DRAFT',color='white',fontsize=18);fig.tight_layout();fig.savefig(out/'plan_c_r03.webp',dpi=150,pil_kwargs={'quality':85,'method':6});plt.close(fig)

def export(parts,colors,out):
    for roof in (False,True):
        scene=trimesh.Scene()
        for n,f in parts.items():
            if n=='roof' and not roof: continue
            v=world(np.array(f).reshape(-1,3)); mesh=trimesh.Trimesh(vertices=v,faces=np.arange(len(v)).reshape(-1,3),process=False);mesh.visual.face_colors=(*colors[n],255);scene.add_geometry(mesh,node_name=n)
        scene.export(out/('plan_c_full_r03.glb' if roof else 'plan_c_cutaway_r03.glb'))

def main():
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,default=Path(__file__).parent/'r03-output');args=p.parse_args();args.out.mkdir(parents=True,exist_ok=True)
    # Reject silent divergence from candidate grid if running in the repository.
    md=Path(__file__).resolve().parent.parent/'cave-dungeon-v01.md'
    if md.exists(): assert GRID_TEXT in md.read_text(encoding='utf-8'),'Tactical grid changed; review required'
    parts,colors,walk=build(); result=verify(walk);(args.out/'verification.json').write_text(json.dumps(result,indent=2));render(parts,colors,walk,args.out);export(parts,colors,args.out);print(json.dumps(result,indent=2))
if __name__=='__main__':main()
