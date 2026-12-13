'''PR152 r05 camera previs; geometry is a draft, not original art.'''
import argparse,json,math,hashlib
from pathlib import Path
import numpy as np,trimesh
from numba import njit
from PIL import Image,ImageDraw,ImageFont
P={k:np.array(v,float) for k,v in {'E':[-72,-111,2.5],'V':[-58,-84,2.1],'A':[-23.45,-96,2.22],'B':[-7.67,-96,2.37],'C':[3.2,-95,2.45],'P0':[8.5,-86,1.95]}.items()}
def load(path):
 s=trimesh.load(path,force='scene');s.apply_transform(trimesh.transformations.rotation_matrix(np.pi/2,[1,0,0]));g={}
 for n in s.graph.nodes_geometry:
  t,k=s.graph[n];m=s.geometry[k].copy();m.apply_transform(t);g[n]=m
 return g
def mesh(v,f,c):
 m=trimesh.Trimesh(vertices=v,faces=f,process=False);m.visual.face_colors=np.tile([*c,255],(len(f),1));return m
def rib(p,w,d,h,seed):
 rng=np.random.default_rng(seed);v=[];f=[]
 for z,s,shift in [(0,1,0),(h*.2,.95,-.12),(h*.47,.8,.06),(h*.75,.6,-.05),(h,.2,.1)]:
  for i in range(9):
   a=i*2*np.pi/9;rad=rng.uniform(.78,1.13);v.append([p[0]+w*(s*rad*np.cos(a)+shift),p[1]+d*s*rad*np.sin(a),p[2]+z+rng.uniform(-.02,.02)*h])
 for j in range(4):
  for i in range(9):
   a=j*9+i;b=j*9+(i+1)%9;f.extend([[a,b,b+9],[a,b+9,a+9]])
 f.extend([[36,36+i,37+i] for i in range(1,8)]);return mesh(v,f,(80,91,107))
def flower(p,opened):
 v=[];f=[];cs=[]
 def face(a,b,c,col):
  i=len(v);v.extend([a,b,c]);f.append([i,i+1,i+2]);cs.append([*col,255])
 def tube(a,b,rad,col):
  d=b-a;d/=np.linalg.norm(d);u=np.cross(d,[0,1,0]);u/=np.linalg.norm(u);w=np.cross(d,u);ring=[rad*(np.cos(i*np.pi/3)*u+np.sin(i*np.pi/3)*w) for i in range(6)]
  for i in range(6):
   j=(i+1)%6;face(a+ring[i],a+ring[j],b+ring[j],col);face(a+ring[i],b+ring[j],b+ring[i],col)
 root=p+[0,0,.003];joint=p+[0,0,.13];top=p+([0,-.018,.242] if opened else [0,-.045,.197]);tube(root,joint,.003,(68,91,65));tube(joint,top,.003,(68,91,65))
 for a in [.2,2.3,4.5]:
  d=np.array([np.cos(a),np.sin(a),0]);s=np.array([-d[1],d[0],0]);r=p+[0,0,.035];tip=r+d*.13+[0,0,.04]
  for i in range(8):
   q=i/8;t=(i+1)/8;ra=r+(tip-r)*q;rb=r+(tip-r)*t;wa=.028*np.sin(np.pi*q)*(1 if i%2==0 else .75);wb=.028*np.sin(np.pi*t)*(1 if i%2 else .75)
   for sign in [-1,1]:face(ra,ra+sign*wa*s,rb+sign*wb*s,(50,76,58));face(ra,rb+sign*wb*s,rb,(55,81,61))
 for i,(xx,yy,zz) in enumerate([(.019,-.009,.147),(-.017,.004,.111)]):
  root=p+[0,0,zz-.025];tip=p+[xx,yy,zz];tube(root,tip,.0018,(68,91,65));b=trimesh.creation.icosphere(subdivisions=1,radius=1);b.vertices*=np.array([.006,.008,.012]);b.vertices+=tip
  for t in b.triangles:face(*t,(172,177,164) if opened else (77,65,52))
 if opened:
  n=np.array([0,-.85,.527]);u=np.array([1.,0,0]);w=np.cross(n,u)
  for j,(rad,col) in enumerate([(.038,(207,215,210)),(.025,(232,232,220))]):
   center=top+n*.002*j
   for i in range(5):
    a=2*np.pi*i/5+j*np.pi/5;d=u*np.cos(a)+w*np.sin(a);s=-u*np.sin(a)+w*np.cos(a);tip=center+rad*d+n*.006;left=center+rad*.48*d+s*rad*.21;right=center+rad*.48*d-s*rad*.21;mid=center+rad*.47*d+n*.006
    face(center,left,mid,col);face(left,tip,mid,col);face(center,mid,right,col);face(right,mid,tip,col)
  for i in range(5):
   a=2*np.pi*i/5;c=top+n*.007+.003*(u*np.cos(a)+w*np.sin(a));face(c,c+u*.003+w*.001,c+w*.004,(178,155,89))
 else:
  b=trimesh.creation.icosphere(subdivisions=1,radius=1);b.vertices*=np.array([.013,.019,.024]);b.vertices+=top+[0,-.008,-.006]
  for t in b.triangles:face(*t,(82,65,55))
 m=trimesh.Trimesh(vertices=v,faces=f,process=False);m.visual.face_colors=np.array(cs);return m
@njit(cache=True)
def raster(verts,cols,ids,W,H,bg,ortho):
 im=np.empty((H,W,3),np.uint8);im[:]=bg;zb=np.full((H,W),1e10);ib=np.full((H,W),-1,np.int16)
 for i in range(len(verts)):
  a,b,c=verts[i];minx=max(0,int(np.floor(min(a[0],b[0],c[0]))));maxx=min(W-1,int(np.ceil(max(a[0],b[0],c[0]))));miny=max(0,int(np.floor(min(a[1],b[1],c[1]))));maxy=min(H-1,int(np.ceil(max(a[1],b[1],c[1]))));den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
  if abs(den)<1e-9:continue
  for y in range(miny,maxy+1):
   for x in range(minx,maxx+1):
    u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den;v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den;w=1-u-v
    if min(u,v,w)<-1e-7:continue
    z=u*a[2]+v*b[2]+w*c[2] if ortho else 1/(u/a[2]+v/b[2]+w/c[2]);
    if z<zb[y,x]:
     zb[y,x]=z;ib[y,x]=ids[i]
     for k in range(3):im[y,x,k]=cols[i,k]
 return im,zb,ib

def clip(t):
 o=[]
 for a,b in zip(t,np.roll(t,-1,axis=0)):
  ia=a[2]>=.045;ib=b[2]>=.045
  if ia:o.append(a)
  if ia!=ib:o.append(a+(b-a)*(.045-a[2])/(b[2]-a[2]))
 return [np.array([o[0],o[i],o[i+1]]) for i in range(1,len(o)-1)] if len(o)>=3 else []
def ground_fn(g):
 tr=g['near_land'].triangles;a,b,c=tr[:,0],tr[:,1],tr[:,2];den=(b[:,1]-c[:,1])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,1]-c[:,1]);ok=abs(den)>1e-10;dd=np.where(ok,den,1)
 def z(x,y):
  u=((b[:,1]-c[:,1])*(x-c[:,0])+(c[:,0]-b[:,0])*(y-c[:,1]))/dd;v=((c[:,1]-a[:,1])*(x-c[:,0])+(a[:,0]-c[:,0])*(y-c[:,1]))/dd;mask=ok&(u>=-1e-7)&(v>=-1e-7)&(u+v<=1+1e-7);return float((u*a[:,2]+v*b[:,2]+(1-u-v)*c[:,2])[mask][0]) if mask.any() else None
 return z
def render(g,eye,target,hfov,mode,output):
 eye=np.array(eye,float);f=np.array(target)-eye;f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);M=np.array([r,u,f]).T;W,H=1920,1080;focal=W/2/math.tan(math.radians(hfov/2));vs=[];cs=[];ids=[];bg=np.array([39,51,70],np.uint8);sun=np.array([0,.731,.682])
 for n,m in g.items():
  if n.startswith(('bathymetry','cave_','roof_top')):continue
  t=(m.triangles-eye)@M;cent=m.triangles_center;dist=np.linalg.norm(cent-eye,axis=1);norm=m.face_normals;noise=(np.sin(cent[:,0]*.19+cent[:,1]*.073+cent[:,2]*.29)+np.cos(cent[:,1]*.25-cent[:,2]*.12))*.045
  if n=='water':col=np.tile([52.,71,93],(len(t),1));idx=1
  elif n.startswith('flower'):
   col=m.visual.face_colors[:,:3].astype(float)*(.66+.34*np.abs(norm@sun))[:,None];idx=2
   if n=='flower_B' and mode=='closed':col[np.asarray(m.visual.face_colors[:,0])>75]*=.72
  elif n.startswith('grass'):col=m.visual.face_colors[:,:3].astype(float)*(.68+.28*np.abs(norm@sun))[:,None];idx=3
  elif n=='sky':col=np.tile([172.,186,196],(len(t),1));idx=4
  else:
   if n.startswith(('roof','shaft')):base=np.array([67.,78,97]);shade=.64+.36*np.abs(norm@sun)
   elif n in ('near_land','B_flat'):base=np.array([100.,101,102]);shade=.64+.36*np.abs(norm@sun)
   elif n.startswith(('entry','B_ridge','cove','portal')):base=np.array([76.,83,94]);shade=.67+.33*np.abs(norm@sun)
   else:base=np.array([88.,100.,118.]);shade=.42+.58*np.abs(norm@sun)
   layer=.07*np.sin(cent[:,2]*.26+cent[:,0]*.035);col=base[None,:]*(shade+noise+layer)[:,None];idx=0
  fog=np.clip(1-np.exp(-dist/365),0,.79) if idx!=4 else np.zeros(len(t));col=np.clip(col*(1-fog[:,None])+bg*fog[:,None],0,255).astype('uint8')
  for tri,c in zip(t,col):
   if tri[:,2].max()<.045:continue
   for cl in clip(tri):vs.append(np.column_stack([W/2+cl[:,0]*focal/cl[:,2],H/2-cl[:,1]*focal/cl[:,2],cl[:,2]]));cs.append(c);ids.append(idx)
 im,zbuf,ib=raster(np.array(vs),np.array(cs),np.array(ids,dtype=np.int16),W,H,bg,False)
 yy,xx=np.mgrid[:H,:W];ray=np.stack([(xx+.5-W/2)/focal,-(yy+.5-H/2)/focal,np.ones((H,W))],-1)@M.T;wx=eye[0]+ray[:,:,0]*zbuf;wy=eye[1]+ray[:,:,1]*zbuf
 mask=ib==1;glint=np.exp(-((wx+7.9)/17)**2)*np.clip((wy+78)/100,0,1);rip=(.5+.5*np.sin(wy*.9+np.sin(wx*.31)*2))**6;glint*=.35+.65*rip
 arr=im.astype(float);arr[mask]+=glint[mask,None]*np.array([67,77,83])
 # surface modulation is anchored in world coordinates, never screen random noise.
 wz=eye[2]+ray[:,:,2]*zbuf;rock=ib==0;detail=(np.sin(wx*19.2+wy*7.3)*np.sin(wy*13.1+wz*11.3)+.55*np.sin(wx*49.7-wy*32.5+wz*16))*np.exp(-zbuf/9)
 strata=np.sin(wz*18+wx*1.4+wy*.6)*np.exp(-zbuf/35)
 arr[rock]+= (detail[rock]*5.5+strata[rock]*3.2)[:,None]*np.array([1,.98,.92])
 # local illumination, restricted to B inspection pair. Same mesh, root, leaves and camera.
 local=(ib==0)&((wx-P['B'][0])**2+(wy-P['B'][1])**2<.18**2)&(abs(wz-P['B'][2])<.14)
 if mode=='b_open':
  fall=np.clip(1-((wx-P['B'][0])**2+(wy-P['B'][1])**2)/.18**2,0,1)**2
  arr[local]+=fall[local,None]*np.array([25,28,29])
 if mode=='after':
  rad=np.hypot(wx+28,wy+12);rings=(.5+.5*np.cos(rad*1.25))**10*np.exp(-((rad-15)/10)**2);arr[mask]+=rings[mask,None]*np.array([7,10,14])
 # Irregular visual silhouette within the verified rectangular aperture; does not edit the physical aperture.
 sy,sx=np.where(ib==4)
 if len(sx):
  X=(xx-sx.min())/max(1,sx.max()-sx.min());Y=(yy-sy.min())/max(1,sy.max()-sy.min());edge=(X<.06+.06*np.sin(Y*17))|(X>.94-.07*np.cos(Y*13))|(Y<.08+.05*np.sin(X*21))|(Y>.94-.06*np.cos(X*15));arr[(ib==4)&edge]=[48,62,80]
 arr=np.clip(arr,0,255).astype(np.uint8)
 Image.fromarray(arr).save(output);return arr,ib,local

def main():
 a=argparse.ArgumentParser();a.add_argument('--lake',type=Path,required=True);a.add_argument('--out',type=Path,required=True);v=a.parse_args();v.out.mkdir(parents=True,exist_ok=True);g=load(v.lake);z=ground_fn(g)
 for i,(p,w,d,h) in enumerate([((-190,250,0),19,24,54),((-177,306,0),24,27,75),((-139,375,0),19,23,62),((-74,414,0),23,17,90),((28,423,0),26,18,70),((107,404,0),18,20,75),((164,349,0),19,25,84),((192,260,0),18,24,55),((-205,60,0),22,30,70),((-213,128,0),26,29,115),((-208,190,0),24,35,92),((198,70,0),24,30,80),((198,148,0),26,35,105)]):g['art_rib_'+str(i)]=rib(p,w,d,h,i+14)
 g['sky']=mesh([[-35,130,231.2],[20,130,231.2],[20,195,231.2],[-35,195,231.2]],[[0,1,2],[0,2,3]],(172,186,196))
 rng=np.random.default_rng(12)
 for k in ['A','B','C','P0']:
  for i in range(28):
   p=P[k].copy();p[:2]+=rng.uniform(-1.6,1.6,2);zz=z(*p[:2]);
   if zz is None or np.linalg.norm(p[:2]-P[k][:2])<.17:continue
   p[2]=zz;verts=[];faces=[]
   for _ in range(5):
    aa=rng.uniform(0,2*np.pi);d=np.array([np.cos(aa),np.sin(aa),0]);s=np.array([-d[1],d[0],0]);h=rng.uniform(.07,.22);j=len(verts);verts.extend([p+s*.006,p-s*.006,p+d*h*.48+[0,0,h]]);faces.append([j,j+1,j+2])
   g[f'grass_{k}_{i}']=mesh(verts,faces,(104,100,79))
 # Small foreground rocks outside the walking centerline; art-only props, not navigation solids.
 for i,(x,y,w,d,h) in enumerate([(-78,-107,2.7,2.3,4.8),(-65.5,-109,1.1,1.6,3.0),(-77,-102,1.7,1.6,1.9),(-51,-71,1.2,1.1,.8)]):
  zz=z(x,y)
  if zz is not None:g['art_fore_'+str(i)]=rib((x,y,zz),w,d,h,55+i)
 for j in ['A','B']:
  for i in range(30):
   dx,dy=rng.uniform(-.68,.68,2);x,y=P[j][:2]+[dx,dy];zz=z(x,y)
   if zz is None or dx*dx+dy*dy<.09**2:continue
   rr=rng.uniform(.015,.065);g[f'art_pebble_{j}_{i}']=rib((x,y,zz-.008),rr,rr*rng.uniform(.65,1.3),rr*rng.uniform(.45,1),i+90)
 cameras={'010':([-72,-109,4.10],[-7.9,117.65,53],102),'011':(P['A']+[0,-.63,.23],P['A']+[0,-.005,.16],53),'012':(P['B']+[-.12,-.67,.24],P['B']+[0,-.005,.17],54),'013':(P['B']+[-.12,-.67,.24],P['B']+[0,-.005,.17],54),'015':([-50,-76,z(-50,-76)+1.6],[-7.9,117.65,75],110)}
 arrays={};ids={};localmask={}
 for k,(eye,target,fov) in cameras.items():
  gg=dict(g)
  for j in ['A','B','C','P0']:gg['flower_'+j]=flower(P[j],(k=='011' and j=='A') or (k in ('012','013') and j=='A') or (k=='013' and j=='B') or k=='015')
  if k=='015':
   # Optional visible residual young plants, noncanonical staging anchors on near shore.
   for i,(x,y) in enumerate([(-50.4,-71.2),(-49.85,-71.6)]):
    zz=z(x,y)
    if zz is not None:gg['flower_residual_'+str(i)]=flower(np.array([x,y,zz]),True)
  ar,ib,lm=render(gg,eye,target,fov,{'012':'closed','013':'b_open','015':'after'}.get(k,'open'),v.out/(k+'.png'));arrays[k]=ar;ids[k]=ib;localmask[k]=lm;Image.fromarray(ar).save(v.out/(k+'.webp'),quality=85,method=6);print('render',k,flush=True)
 diff=np.any(arrays['012']!=arrays['013'],axis=2);ys,xs=np.where(diff);mask=(ids['012']==2)|(ids['013']==2)|localmask['012']|localmask['013'];outside=int(np.count_nonzero(diff&~mask));Image.fromarray((mask*255).astype(np.uint8)).save(v.out/'012-013-mask.png')
 sheet=Image.new('RGB',(1280,1170),(24,33,46));d=ImageDraw.Draw(sheet);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',23);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17);d.text((24,12),'RUOSUEN | LAKE r05 / CAMERA PREVIS (NOT FINAL ART)',font=font,fill='#dce5ed')
 for i,k in enumerate(cameras):
  x=20+(i%2)*630;y=55+i//2*370;sheet.paste(Image.fromarray(arrays[k]).resize((610,343)),(x,y));d.text((x,y+344),k+'  '+{'010':'Arrival','011':'First bloom','012':'Closed bud','013':'Same camera, bloom','015':'After the whale'}[k],font=small,fill='#dce5ed')
 sheet.save(v.out/'contact.webp',quality=88,method=6)
 # Export actual optional rock layer separately; no camera tricks in the collision geometry.
 art=trimesh.Scene()
 for n,m in g.items():
  if n.startswith(('art_rib','art_fore','art_pebble')):art.add_geometry(m.copy(),node_name=n,geom_name=n)
 art.apply_transform(trimesh.transformations.rotation_matrix(-math.pi/2,[1,0,0]));art.export(v.out/'art-rock-layer.glb')
 result={'status':'art previs only','source_glb_sha256':hashlib.sha256(v.lake.read_bytes()).hexdigest(),'camera':{k:{'eye':np.asarray(e).tolist(),'target':np.asarray(t).tolist(),'horizontal_fov_deg':f} for k,(e,t,f) in cameras.items()},'fixed_pair':{'changed_pixels':int(diff.sum()),'outside_local_change_mask':outside,'bbox':[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1] if len(xs) else None},'residual_015_visual_only_xy':[[-50.4,-71.2],[-49.85,-71.6]],'added_ribs':{n:m.bounds.tolist() for n,m in g.items() if n.startswith('art_rib')},'limitations':'no original art; no photometry; plants proxy; sky card and glint visual only; unchanged existing terrain meshes; new distant ribs not yet sweep tested; near props and aperture silhouette are visual-only; B lighting is local artistic modulation'}
 (v.out/'previs.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
if __name__=='__main__':main()
