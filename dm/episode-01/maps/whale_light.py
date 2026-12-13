"""PR152 supplemental ray tests; hypothetical whale glow ranges, not photometry."""
import argparse,json,math
from pathlib import Path
import numpy as np
from whale_sweep import load,frames,P,NAMES,HALF

def run(lake,out):
 g=load(lake);tri=np.concatenate([m.triangles for n,m in g.items() if n not in ('water','bathymetry') and not n.startswith('cave_')]);lo=tri.min(1);hi=tri.max(1)
 def hit(a,b):
  a=np.array(a);b=np.array(b);d=b-a;mask=np.all((hi>=np.minimum(a,b))&(lo<=np.maximum(a,b)),axis=1);tr=tri[mask];e=tr[:,1]-tr[:,0];f=tr[:,2]-tr[:,0];p=np.cross(d,f);det=np.einsum('ij,ij->i',e,p);valid=abs(det)>1e-9;inv=np.divide(1,det,out=np.zeros_like(det),where=valid);v=a-tr[:,0];u=np.einsum('ij,ij->i',v,p)*inv;q=np.cross(v,e);w=np.einsum('ij,j->i',q,d)*inv;t=np.einsum('ij,ij->i',f,q)*inv;return bool(np.any(valid&(u>=-1e-8)&(w>=-1e-8)&(u+w<=1+1e-8)&(t>1e-5)&(t<.99999)))
 q,r,d,u,t=frames(P);inds=np.searchsorted(u,t);local=np.array([[0,0,0],[11.9985,0,0],[-11.9985,0,0],[0,7.6485,0],[0,-7.6485,0],[0,0,2.0584],[0,0,-3.1715]])
 def rays(i):
  pts=q[i]+local@r[i].T;sun=np.array([0,1/math.tan(math.radians(43)),1]);return sum(not hit(p,p+(231-p[2])*sun) for p in pts)
 c5=inds[NAMES.index('C5')];first=next((i for i in range(c5+1) if rays(i)>0),None)
 # Actual land height from the mesh, matching 5m S1 lattice used by r03.
 tr=g['near_land'].triangles; a,b,c=tr[:,0],tr[:,1],tr[:,2];den=(b[:,1]-c[:,1])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,1]-c[:,1]);ok=abs(den)>1e-10;dd=np.where(ok,den,1)
 points=[]
 for x in range(40,91,5):
  for y in range(-52,31,5):
   v=((b[:,1]-c[:,1])*(x-c[:,0])+(c[:,0]-b[:,0])*(y-c[:,1]))/dd;w=((c[:,1]-a[:,1])*(x-c[:,0])+(a[:,0]-c[:,0])*(y-c[:,1]))/dd;mask=ok&(v>=-1e-7)&(w>=-1e-7)&(v+w<=1+1e-7)
   if mask.any():points.append([x,y,float((v*a[:,2]+w*b[:,2]+(1-v-w)*c[:,2])[mask][0])+.2])
 # far-land part of S1 if y>15
 tr=g['far_land'].triangles;a,b,c=tr[:,0],tr[:,1],tr[:,2];den=(b[:,1]-c[:,1])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,1]-c[:,1]);ok=abs(den)>1e-10;dd=np.where(ok,den,1)
 existing={(p[0],p[1]) for p in points}
 for x in range(40,91,5):
  for y in range(-52,31,5):
   if (x,y) in existing:continue
   v=((b[:,1]-c[:,1])*(x-c[:,0])+(c[:,0]-b[:,0])*(y-c[:,1]))/dd;w=((c[:,1]-a[:,1])*(x-c[:,0])+(a[:,0]-c[:,0])*(y-c[:,1]))/dd;mask=ok&(v>=-1e-7)&(w>=-1e-7)&(v+w<=1+1e-7)
   if mask.any():points.append([x,y,float((v*a[:,2]+w*b[:,2]+(1-v-w)*c[:,2])[mask][0])+.2])
 # sample luminous flight at <= approximately 1.1m; smallest unoccluded distance from center.
 ix=np.arange(c5,inds[NAMES.index('return')]+1,3);mins=[]
 for p in points:
  dist=np.linalg.norm(q[ix]-p,axis=1);m=None
  for j in np.argsort(dist):
   if not hit(q[ix[j]],p):m=float(dist[j]);break
  mins.append(m)
 result={'status':'draft','C5_unoccluded_rays_of_7':rays(c5),'first_unoccluded_pose_xyz':q[first].tolist() if first is not None else None,'S1_points':len(points),'S1_clear_at_hypothetical_radius_m':{str(k):sum(m is not None and m<=k for m in mins) for k in [20,25,30,40,50]},'S1_max_min_clear_distance_m':max(m for m in mins if m is not None),'S1_no_line_of_sight':sum(m is None for m in mins),'scope':'point samples, static triangle LOS, no photometry or bloom duration; center emission proxy'}
 (out/'whale-light.json').write_text(json.dumps(result,indent=2));print(result)
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--lake',type=Path,required=True);a.add_argument('--out',type=Path,required=True);v=a.parse_args();run(v.lake,v.out)
