// Ruosuen / original artwork space. Body height is independent of yMax: never
// move the original neck or upper-body transform just to reveal more cloth.
const RAD=Math.PI/180;
// 'Near' vs 'far' is the face of the hand, not a rotation of the old cutout.
const handFaces=Object.freeze({explain:'palm-up',hip:'back',wave:'palm-front',surprise:'palm-front'});
const HAND_X=132,HAND_Y=244,HAND_W=264,HAND_H=288;
const captions={idle:'待機',explain:'説明',think:'思案',hip:'腰に手',wave:'呼びかけ',surprise:'驚き'};
const steps = (a,b,x) => {const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
function canvas(width,height) {
  const c=document.createElement('canvas');c.width=width;c.height=height;return c.getContext('2d');
}
function palmLayer(atlas, spec, mirror) {
  const c=canvas(HAND_W,HAND_H);
  const [x,y,w,h]=spec.rect,[px,py]=spec.pivot;
  c.translate(HAND_X,HAND_Y);
  c.scale(spec.scale[0]*(mirror?-1:1),spec.scale[1]);
  c.rotate(-spec.spriteAngle*RAD);
  c.drawImage(atlas,x,y,w,h,x-px,y-py,w,h);
  return c.canvas;
}
function reach(S,E,W,Q,side) {
  const a=Math.hypot(E[0]-S[0],E[1]-S[1]), b=Math.hypot(W[0]-E[0],W[1]-E[1]);
  const d=Math.min(a+b-.01,Math.max(Math.abs(a-b)+.01,Math.hypot(Q[0]-S[0],Q[1]-S[1])));
  const theta=Math.atan2(Q[1]-S[1],Q[0]-S[0]);
  const upper=theta-side*Math.acos((a*a+d*d-b*b)/(2*a*d));
  const Jx=S[0]+Math.cos(upper)*a, Jy=S[1]+Math.sin(upper)*a;
  return [
    (upper-Math.atan2(E[1]-S[1],E[0]-S[0]))/RAD/side,
    (Math.atan2(Q[1]-Jy,Q[0]-Jx)-Math.atan2(W[1]-E[1],W[0]-E[0]))/RAD/side
  ];
}
export async function setupBodyRig({model,name,base,bodyT,body}) {
  const dir='hands/'+name+'/';
  const res=await fetch(dir+'hands.json');
  if(!res.ok) throw Error('hands.json '+res.status);
  const cfg=await res.json();
  if(cfg.rig!=='shoulder-v1') throw Error('unknown rig');
  const raw=new Image();raw.src=dir+cfg.source;await raw.decode();
  const art=cfg.wristArt, atlas=art?new Image():null;
  let artReady=false;
  if(atlas){
    atlas.src=dir+art.source;
    try{await atlas.decode();artReady=true;}catch(e){console.warn('手首の差分なし。待機・思案のみ',e);}
  }
  const W=raw.naturalWidth,H=raw.naturalHeight,{ox,oy,s}=model.fit,k=s*3;
  const [sx,sy]=cfg.shoulder,[ex,ey]=cfg.elbow;
  const X=u=>ox+u*k,Y=v=>oy+v*k;
  const positions=new Float64Array(cfg.idle);
  let target='idle',shown='idle',last=null,age=0,wear=0,speed=0;
  let turn=0;
  const active=(i,p)=>artReady&&Object.hasOwn(handFaces,p)&&(i===1||p==='surprise');
  const local=new Path2D(cfg.side);
  const right=new Path2D();right.addPath(local,new DOMMatrix([-1,0,0,1,W,0]));
  // Reuse L005 exactly over the neck where the production attachment is
  // masked. The rest is the artist's original, in the model's fit space.
  const sheet=canvas(W,H);
  sheet.save();sheet.beginPath();sheet.rect(0,0,W,cfg.switchY);sheet.clip();
  sheet.drawImage(base.img,(base.x-ox)/k,(base.y-oy)/k,base.w/k,base.h/k);
  sheet.restore();
  sheet.drawImage(raw,0,cfg.switchY,W,H-cfg.switchY,0,cfg.switchY,W,H-cfg.switchY);
  const torso=canvas(W,H);
  const trunk=new Path2D(cfg.torso);
  torso.save();torso.clip(trunk);torso.drawImage(sheet.canvas,0,0);
  torso.restore();
  torso.globalCompositeOperation='destination-out';
  // The clean outer path removes old finger outlines; the shifted mask
  // separates both arms without turning the satchel into another wrist.
  torso.fill(local);torso.fill(right);
  // Original wrist crosses the satchel. Finish only its hidden edge, behind
  // the source art: never paint over the strap, clasp, piping, or pocket.
  const under=new Path2D(cfg.leftUnder);
  // Use a generous overlap from the same artwork behind both sleeves.
  // A tiny destination-out edge alone will show the backdrop when the two
  // meshes breathe or compress by different fractions of a pixel.
  torso.globalCompositeOperation="destination-over";
  const lining=new Path2D(name==='ruosuen_bell'
    ?'M306 741 Q276 789 289 885 L302 1022 L314 1055 L340 1040 L340 763 Z'
    :'M260 624 Q266 678 288 747 L314 871 L335 890 L356 847 L350 653 Z');
  const other=new Path2D();other.addPath(lining,new DOMMatrix([-1,0,0,1,W,0]));
  for(const seam of [lining,other]){
    torso.save();torso.clip(seam);torso.drawImage(sheet.canvas,0,0);torso.restore();
    torso.strokeStyle=name==='ruosuen_bell'?'#354447':'#622626';
    torso.lineWidth=4;torso.stroke(seam);
  }
  torso.fillStyle=cfg.pouch;torso.strokeStyle=cfg.dark;torso.lineWidth=4;
  torso.save();torso.clip(under);
  // Sample a clear piece of the original leather under the overlapping wrist.
  if(name==='ruosuen_bell')torso.drawImage(sheet.canvas,217,1230,36,190,104,1193,165,282);
  else torso.drawImage(sheet.canvas,314,1130,25,195,179,1080,106,264);
  torso.restore();torso.stroke(under);torso.fill(under);
  const layers=[];
  const layer=(name,img,x,y,w,h,deform,cell=36,alpha)=> {
    layers.push({...base,name,x:X(x),y:Y(y),w:w*k,h:h*k,img,rigDeform:{cell,deform,alpha}});
  };
  layer('胴と裾',torso.canvas,0,0,W,H,(x,y,o)=>{
    const a=steps(Y(cfg.switchY+170),Y(1490),y),b=steps(50,650,Math.abs(x-1500));
    bodyT(x+a*wear*(0.35+0.65*b),y,o);
  },47);
  const arms=[];
  // Adjust only corrected gestures. Approved idle/think retain their original
  // mesh, full forearm texture, pivots, breath/roll response and draw order.
  for (let i=0;i<2;i++){
    const sig=i?1:-1;
    const axis=u=>i?W-u:u, S=[X(axis(sx)),Y(sy)],E=[X(axis(ex)),Y(ey)];
    const ax=axis(ex),ay=ey, r=cfg.radius;
    const mask=i?right:local;
    // Two overlapping rounded hinges prevent a hole at the elbow.
    const xx=i?W-354:0, rectW=354;
    const upper=canvas(rectW,ey+r-cfg.top),lower=canvas(rectW,1460-ey+r);
    function clip(c,top,isUpper){
      c.translate(-xx,-top);
      c.clip(mask);
      c.beginPath();
      if(isUpper){
        c.moveTo(xx,cfg.top);c.lineTo(xx+rectW,cfg.top);c.lineTo(xx+rectW,ey-152);
        c.lineTo(ax+r,ay-19);c.bezierCurveTo(ax+r,ay+71,ax-r,ay+71,ax-r,ay-19);c.lineTo(xx,ey-152);
      }else{
        c.moveTo(xx,1460);c.lineTo(xx+rectW,1460);c.lineTo(xx+rectW,ey+79);
        c.lineTo(ax+r,ay+14);c.bezierCurveTo(ax+r,ay-76,ax-r,ay-76,ax-r,ay+14);c.lineTo(xx,ey+79);
      }
      c.closePath();c.clip();
      c.drawImage(sheet.canvas,0,0);
    }
    clip(upper,cfg.top,true);clip(lower,ey-r,false);
    const u={ca:1,sa:0,cb:1,sb:0,x:0,y:0,wx:0,wy:0,handAngle:0};
    const W0=art?[X(art.wrist[i][0]),Y(art.wrist[i][1])]:E;
    const wristLen=Math.max(1,Math.hypot(W0[0]-E[0],W0[1]-E[1]));
    if(i===1&&artReady)cfg.hip.splice(2,2,...reach(S,E,W0,[X(art.hipContact[0]),Y(art.hipContact[1])],sig));
    function setAngles(a,b){
      u.ca=Math.cos(a);u.sa=Math.sin(a);u.cb=Math.cos(b);u.sb=Math.sin(b);
      u.x=S[0]+(E[0]-S[0])*u.ca-(E[1]-S[1])*u.sa;
      u.y=S[1]+(E[0]-S[0])*u.sa+(E[1]-S[1])*u.ca;
      u.wx=u.x+(W0[0]-E[0])*u.cb-(W0[1]-E[1])*u.sb;
      u.wy=u.y+(W0[0]-E[0])*u.sb+(W0[1]-E[1])*u.cb;
      u.cuffX=u.wx-(u.wx-u.x)*k*23/wristLen;u.cuffY=u.wy-(u.wy-u.y)*k*23/wristLen;
    }
    arms.push({setAngles,sig,u});
    layer(i?'左上腕':'右上腕',upper.canvas,xx,cfg.top,rectW,upper.canvas.height,(x,y,o)=>{
      const a=steps(Y(cfg.top+6),Y(sy+128),y),dx=x-S[0],dy=y-S[1];
      bodyT(x+a*(dx*(u.ca-1)-dy*u.sa),y+a*(dx*u.sa+dy*(u.ca-1)),o);
    },26);
    const bend=(x,y,o)=>{
      const dx=x-E[0],dy=y-E[1];bodyT(u.x+dx*u.cb-dy*u.sb,u.y+dx*u.sb+dy*u.cb,o);
    };
    layer(i?'左前腕':'右前腕',lower.canvas,xx,ey-r,rectW,lower.canvas.height,bend,36,()=>active(i,shown)?0:1);
    if(!artReady)continue;
    const sleeve=canvas(rectW,lower.canvas.height);
    sleeve.save();sleeve.translate(-xx,-(ey-r));sleeve.clip(new Path2D(art.cut[i]));
    sleeve.drawImage(lower.canvas,xx,ey-r);
    sleeve.restore();
    for(const [gesture,spec] of Object.entries(art.sprites)){
      if(i===0&&gesture!=='surprise')continue;
      const part=palmLayer(atlas,spec,i===1&&(gesture==='wave'||gesture==='surprise'));
      // Absolute wrist roll is a separate degree of freedom. It does not turn
      // the inside of a hand into the back when the sleeve rotates.
      layer((i?'左':'右')+'手_'+gesture,part,0,0,HAND_W,HAND_H,(x,y,o)=>{
        const a=u.handAngle,cs=Math.cos(a),sn=Math.sin(a);
        const wide=1-.39*turn;
        const dx=(x-X(HAND_X))*wide,dy=y-Y(HAND_Y);
        // 23px of insertion under the cuff keeps the seam watertight through flexion.
        bodyT(u.cuffX+dx*cs-dy*sn,u.cuffY+dx*sn+dy*cs,o);
      },32,()=>shown===gesture?1:0);
    }
    layer(i?'左袖口':'右袖口',sleeve.canvas,xx,ey-r,rectW,sleeve.canvas.height,bend,36,()=>active(i,shown)?1:0);
  }
  const valid=n=>Object.hasOwn(captions,n)&&(!Object.hasOwn(handFaces,n)||!art||artReady);
  function pose(n,freeze=false){
    if(!valid(n))return false;
    age=0;target=n;
    if(freeze){positions.set(cfg[n]);shown=n;}
    return true;
  }
  function advance(ms) {
    const dt=last===null?0:Math.max(0,Math.min(.08,(ms-last)/1000));last=ms;
    age+=dt;
    const changes=target!==shown;
    if(changes&&age>=.097)shown=target;
    // Narrow a hand toward edge-on while changing which face we draw.
    turn=Object.hasOwn(handFaces,shown)&&age<.194?Math.sin(Math.PI*age/.194):0;
    const impulse=(body.sway||0)*.2+(body.roll||0)*250+(body.breath||0)*1.8+(body.act||0)*.052+rise*8;
    const accel=120*(impulse-wear)-16*speed;
    speed+=accel*dt;wear=Math.max(-31,Math.min(31,wear+speed*dt));
    for(let i=0;i<4;i++)positions[i]+=(cfg[target][i]-positions[i])*(1-Math.exp(-dt*16));
    for(let i=0;i<2;i++) {
      const a=arms[i], onHip=target==='hip'&&artReady&&i===1;
      const swing=onHip?0:cfg.amp*((body.breath||0)*.3+wear*.06);
      const wave=target==='wave'&&i===1?Math.sin(age*12)*Math.min(age*4,1)*9:0;
      a.setAngles(RAD*a.sig*(positions[i*2]+swing*.5),RAD*a.sig*(positions[i*2+1]+swing+wave));
      if(active(i,shown)){
        const spec=art.sprites[shown];
        const outward=(shown==='wave'||shown==='surprise')?a.sig:1;
        a.u.handAngle=RAD*(outward*spec.angle+wave*.56);
      }
    }
  }
  let rise=0, safeBottom=Y(H), floor=0, occupied=0;
  const xy=[0,0];
  const camera=(wide)=>{
    const top=name==='ruosuen_bell'?-410:-635;
    const bottom=Y(H)-(name==='ruosuen_bell'?145:335);
    return wide ? {cx:1500,cy:(top+bottom)/2,half:(bottom-top)/2} : {cx:1500,cy:830,half:1060/.7};
  };
  // Test fixture: lift the measured view itself, not the original body pivot.
  // Limit camera travel by the *deformed* garment edge under roll and yaw.
  function frame(cy,half){
    safeBottom=Infinity;
    for(const x of [188,278,510,745,839]){
      bodyT(X(x)+wear,Y(H-4),xy);
      safeBottom=Math.min(safeBottom,xy[1]);
    }
    const usable=Math.min(half,camera(true).half);
    const y=Math.min(cy+rise*usable*.063,safeBottom-usable-10);
    floor=y+usable;occupied=safeBottom-floor;
    return {cy:y,half:usable};
  }
  function probe(v){ rise=Number.isFinite(v)?Math.min(1,Math.max(0,v)):0; }
  return {layers,advance,pose,valid,captions,frame,camera,probe,state:()=>({name:target,rise,safeBottom,floor,occupied,wear,angles:[...positions],limit:Y(H),anchor:model.yMax,shown,artReady,
    wrists:arms.map(({u},i)=>({at:[(u.wx-ox)/k,(u.wy-oy)/k],face:active(i,shown)?handFaces[shown]:null,
      side:i?'left':'right',rotation:u.handAngle/RAD}))})};
}
