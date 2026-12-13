"""PR152 candidate whale path, Z-up metres. Requires r03 lake GLB, numpy scipy trimesh matplotlib Pillow.
Conservative oriented-box test on actual terrain triangles; not an animated mesh certification.
"""
import argparse,json,math
from pathlib import Path
import numpy as np,trimesh
from scipy.interpolate import CubicSpline
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
# Rest rig bounds, enlarged by 0.6m each side for assumed animation clearance.
HALF=np.array([11.9985,7.6485,3.1715])+.6
NAMES=['underwater','breach_approach','breach','low_approach','prompt_V','overhead_V','south_arc','turn_east','C5','C5_low_pass','C6_entry','C6_field','C7','return','climb','shaft_align','shaft_lower','shaft_upper','exit']
P=np.array([[-17,-7,-12],[-27,-18,-9],[-34,-28,0],[-45,-43,7],[-58,-56,7],[-58,-84.5,15],[-40,-94,16],[-23,-87,17],[-11.5,-71,16.5],[7,-79,15.5],[24,-65,20],[40,-43,20],[64,-8,22],[32,13,35],[4,12,60],[-7.9, -86.1+100/math.tan(math.radians(43)),100],[-7.9,-86.1+180/math.tan(math.radians(43)),180],[-7.9,-86.1+230/math.tan(math.radians(43)),230],[-7.9,-86.1+255/math.tan(math.radians(43)),255]],float)
OLD=np.array([[-52,-45,-2.4],[-34,-28,2.5],[-58,-56,5.5],[-58,-84.5,13.6],[-36,-118,15.5],[-8.4,-86,13.5],[32,-68,17.5],[56,-32,20.5],[64,-8,22],[18,-26,28],[-4,-36,36],[-7.6,19.4,94.9],[-5.7,62.7,136.2],[-6,132,200]])
PC={'E':[-72,-111,2.5],'V':[-58,-84,2.1],'A':[-23.45,-96,2.22],'B':[-7.67,-96,2.37],'C':[3.2,-95,2.45],'P0':[8.5,-86,1.95]}
def frames(p):
 t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];s=CubicSpline(t,p,axis=0,bc_type='natural');u=np.unique(np.r_[np.linspace(0,t[-1],int(t[-1]*12)+1),t]);q=s(u);d=s(u,1);d/=np.linalg.norm(d,axis=1)[:,None];v=np.cross([0,0,1],d);v/=np.linalg.norm(v,axis=1)[:,None];r=np.stack([d,v,np.cross(d,v)],axis=-1);dist=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; ix=np.unique(np.r_[np.searchsorted(dist,np.arange(0,dist[-1],.35)),np.searchsorted(u,t),len(u)-1]);return q[ix],r[ix],dist[ix],u[ix],t
# Exact triangle vs oriented box SAT, per pose. Return any touching triangle.
def collision(tris,c,r,h):
 x=(tris-c)@r; e=np.roll(x,-1,axis=1)-x; axes=np.concatenate([np.broadcast_to(np.eye(3),(len(x),3,3)),np.cross(e[:,0],e[:,1])[:,None,:],np.cross(e[:,:,None,:],np.eye(3)[None,None,:,:]).reshape(-1,9,3)],axis=1);pr=np.einsum('ntk,nak->nta',x,axes);rad=np.abs(axes)@h;return np.any(np.all((pr.min(1)<=rad+1e-8)&(pr.max(1)>=-rad-1e-8),axis=1))
def load(path):
 s=trimesh.load(path,force='scene');s.apply_transform(trimesh.transformations.rotation_matrix(math.pi/2,[1,0,0]));g={}
 for n in s.graph.nodes_geometry:
  tr,k=s.graph[n];m=s.geometry[k].copy();m.apply_transform(tr);g[n]=m
 return g
def sweep(g,p):
 q,r,d,u,t=frames(p);groups={n:m.triangles for n,m in g.items() if n!='water' and not n.startswith('cave_')};names=list(groups);tri=np.concatenate(list(groups.values()));label=np.repeat(names,[len(x) for x in groups.values()]);lo=tri.min(1);hi=tri.max(1);hits=[];gaps=[];rotsteps=[];move=[]
 for i,(c,f) in enumerate(zip(q,r)):
  # Additional isotropic clearance. AABB broad phase then SAT; lower bound via AABB for distant triangles.
  extent=np.abs(f)@HALF;gap=np.maximum(np.maximum(lo-(c+extent),(c-extent)-hi),0);mask=np.max(gap,axis=1)<=1.0
  if mask.any():
   ids=np.flatnonzero(mask)
   for name in np.unique(label[ids]):
    tt=tri[ids[label[ids]==name]]
    if collision(tt,c,f,HALF):hits.append((i,name))
   gaps.append(not collision(tri[mask],c,f,HALF+1.0))
  else:gaps.append(True)
  if i:rotsteps.append(float(np.arccos(np.clip((np.trace(r[i-1].T@f)-1)/2,-1,1))));move.append(float(np.linalg.norm(c-q[i-1])))
 return q,r,d,u,t,hits,gaps,max(move),max(rotsteps)
def light(c,r):
 # 43-degree shaft at W; sample surface/axis intersection against both aperture planes.
 slope=1/math.tan(math.radians(43));pts=c+np.array([[0,0,0],[11.9985,0,0],[-11.9985,0,0],[0,7.6485,0],[0,-7.6485,0],[0,0,2.0584],[0,0,-3.1715]])@r.T
 ok=np.ones(len(pts),bool)
 for z,half in [(190,np.array([17.75,22.])),(230,np.array([17.75,22.])*230/190)]:
  target=pts[:,:2]+(z-pts[:,2,None])*np.array([0,slope]);ok&=np.all(abs(target-np.array([-7.9,-86.1+z*slope]))<=half,axis=1)
 return int(ok.sum())
def main():
 a=argparse.ArgumentParser();a.add_argument('--lake',type=Path,required=True);a.add_argument('--out',type=Path,required=True);a=a.parse_args();a.out.mkdir(parents=True,exist_ok=True);g=load(a.lake)
 q,r,d,u,t,hits,gaps,step,angle=sweep(g,P);oq,orr,od,ou,ot,oh,og,os,oa=sweep(g,OLD)
 inds=np.searchsorted(u,t);lights=np.array([light(c,f) for c,f in zip(q,r)]);# no terrain ray test in this light function; aperture only
 phases={};time=np.zeros(len(q));speeds=np.where(u[1:]<=t[2],80,np.where(u[1:]<=t[9],75,np.where(u[1:]<=t[12],120,210)))
 time[1:]=np.cumsum(np.diff(d)/(speeds*.3048/6));start=time[inds[4]]
 for name,i in zip(NAMES,inds):phases[name]={'xyz':q[i].round(3).tolist(),'length_m':round(float(d[i]),2),'sec_from_W':round(float(time[i]),2),'sec_from_prompt':round(float(time[i]-start),2),'aperture_hits_of_7':int(lights[i])}
 ranges={}
 for k,pt in PC.items():
  eye=np.array(pt)+[0,0,1.6];local=np.einsum('nij,ni->nj',r,eye-q);dist=np.linalg.norm(np.maximum(abs(local)-HALF,0),axis=1)/.3048
  ranges[k]={n:round(float(dist[inds[NAMES.index(n)]]),1) for n in ['prompt_V','overhead_V','C5','C5_low_pass']}
  i=int(np.argmin(dist[inds[4]:inds[13]+1]))+inds[4];ranges[k].update(min_ft=round(float(dist[i]),1),sec_from_W=round(float(time[i]),1))
 result={'status':'draft','rest_box_plus_0_6m_half_axes':HALF.tolist(),'samples':len(q),'max_step_m':step,'max_rotation_step_deg':math.degrees(angle),'old_hit_poses':len(set(i for i,n in oh)),'old_hit_groups':sorted(set(n for i,n in oh)),'candidate_hit_poses':len(set(i for i,n in hits)),'candidate_hit_groups':sorted(set(n for i,n in hits)),'candidate_1m_extra_clear_poses':sum(gaps),'exit_lowest_box_z':float(q[-1,2]-(abs(r[-1,2])@HALF)),'phases':phases,'PC_box_lower_bound_ft':ranges,'length_m':float(d[-1]),'W_to_exit_sec':float(time[-1]),'prompt_to_exit_sec':float(time[-1]-start),'first_aperture_sample':{'sec':float(time[np.flatnonzero(lights)[0]]),'xyz':q[np.flatnonzero(lights)[0]].tolist()} if lights.any() else None,'collision_scope':'sampled static padded OBB vs actual lake triangles, water excluded; no real animated mesh, cave or continuous guarantee','illumination_scope':'seven representative points through two apertures at W angle only, no occlusion ray trace'}
 (a.out/'whale-verification.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
 fig,(ax,bx)=plt.subplots(1,2,figsize=(15,7),facecolor='#12202d');
 for v in [ax,bx]:v.set_facecolor('#12202d');v.tick_params(colors='#c7d5df');v.grid(alpha=.15)
 for n,m in g.items():
  if n in ['near_land','far_land','water','B_ridge','entry_ridge','cove_barrier']:
   ax.add_collection(PolyCollection(m.triangles[:,:,:2],facecolors=m.visual.face_colors/255,edgecolors='none'))
 ax.plot(oq[:,0],oq[:,1],':',color='#d86a66',lw=1.4,label='Old PR path');ax.plot(q[:,0],q[:,1],color='#f2cc83',lw=2,label='Candidate');bx.plot(oq[:,1],oq[:,2],':',color='#d86a66',lw=1.4);bx.plot(q[:,1],q[:,2],color='#f2cc83',lw=2)
 for n,i in zip(NAMES,inds):
  if n in ['breach','prompt_V','overhead_V','C5','C5_low_pass','C7','shaft_lower','exit']:
   ax.scatter(*q[i,:2],s=24,c='#fff1ca');ax.annotate(n,q[i,:2],xytext=(4,5),textcoords='offset points',color='white',fontsize=9);bx.scatter(q[i,1],q[i,2],s=20,c='#fff1ca');bx.annotate(n,(q[i,1],q[i,2]),xytext=(4,5),textcoords='offset points',color='white',fontsize=9)
 bx.axhline(190,color='#8da5b7',ls='--');bx.axhline(230,color='#8da5b7',ls='--');bx.axhline(0,color='#6baac8',lw=.8);ax.set_xlim(-105,115);ax.set_ylim(-130,210);ax.set_aspect('equal');bx.set_xlim(-135,210);bx.set_ylim(-30,280);bx.set_aspect('equal');ax.legend(loc='upper left');ax.set_title('Plan / old vs candidate',color='white');bx.set_title('Section / Y-Z / roof planes',color='white');fig.tight_layout();fig.savefig(a.out/'whale-path.webp',dpi=150,pil_kwargs={'quality':85,'method':6});plt.close(fig)
if __name__=='__main__':main()
