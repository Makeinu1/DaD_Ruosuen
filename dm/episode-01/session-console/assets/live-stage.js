// Commit the first full frame before fading the old painting. Neither a blank
// workshop nor an unlit cave should flash while the layers decode.
const canvas=document.getElementById('e01Stage'),ctx=canvas.getContext('2d',{alpha:false});
const outgoing=surface(canvas.width,canvas.height);
outgoing.className='living-canvas';
outgoing.setAttribute('aria-hidden','true');
outgoing.hidden=true;
canvas.after(outgoing);
const isCave=id=>['007v','008','009v','012v'].includes(id);
const isHdPixel=id=>['002','027'].includes(id);
const shore=id=>['011','012','013'].includes(id);
const warmNext={'003':'023','023':'024','007v':'008','008':'009v','009v':'012v','012v':'010'};
const loadPlate=id=>Promise.all(Object.keys(images).filter(k=>k.startsWith(id+'_')||
 (id==='015'&&k==='010_M')||(id==='028'&&k==='L_028_stars')||
 (['010','015'].includes(id)&&k.startsWith('L_lake_'))).map(decode));
let movement=null,shutter=0,previousClues=0,clocks={},fadeOut;
let generation=0,last='',started=0,current='',cueTime=0,frame=0,prev=0;

function clearCut(){
 fadeOut?.cancel();
 fadeOut=null;
 outgoing.hidden=true;
}
function resetStage(){
 clearCut();
 current='';canvas.hidden=true;
 delete canvas.dataset.scene;
}
function cutTo(id,cue,motion){
 const old=canvas.dataset.scene;
 const insert=old==='017'&&id===old&&(movement?.cue==='fold')!==(cue==='fold');
 const match=['012','013'].includes(id)&&['012','013'].includes(old);
 const duration=insert?215:old==='003'&&id==='023'?165:330;
 if(!motion||match||!old||canvas.hidden||cue==='absent'){clearCut();return}
 if(id===old&&!insert)return;
 clearCut();
 outgoing.getContext('2d').drawImage(canvas,0,0);
 outgoing.style.filter=canvas.style.filter;
 outgoing.hidden=false;
 const anim=outgoing.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-in-out'});
 fadeOut=anim;
 anim.onfinish=()=>{if(anim===fadeOut)clearCut()};
}
export async function stageCue(p,onSound){
 const id=p.mode==='image'?p.mediaId?.slice(7):'';
 const key=JSON.stringify([id,p.motion,p.art,!!p.portraits?.some(a=>a.id==='raul')]);
 if(key===last)return;
 last=key;
 const token=++generation;
 cancelAnimationFrame(frame);
 if(!id||isHdPixel(id)||!(images[id+'_M']||id==='015'||shore(id))){resetStage();return}
 if(!p.motion)clearCut();
 // Hold black on the first reveal after blackout until the cast is ready.
 if(canvas.hidden){
  ctx.fillStyle='black';ctx.fillRect(0,0,canvas.width,canvas.height);canvas.hidden=false;
 }
 try{
  if(shore(id)){
   await lakeshore(id,token,p);
   if(token===generation)current=id;
   return;
  }
  await loadPlate(id);
  if(token!==generation)return;
  prepare(id);
  const art=p.art||{},cue=id==='017'&&p.portraits?.some(a=>a.id==='raul')?'absent':art.cue||'';
  cutTo(id,cue,p.motion);
  cueTime=performance.now();prev=0;
  if(current!==id){
   movement=null;previousClues=0;shutter=isCave(id)&&art.cover?1:0;
   started=cueTime;current=id;clocks={};
   if(warmNext[id])loadPlate(warmNext[id]).catch(()=>{});
  }
  const prior=id==='017'&&p.motion?movement:null;
  movement={cue,start:(cueTime-started)/1000};
  if(id==='003'&&p.motion&&(cue==='fuel'||cue==='weight')){
   // These two actions may overlap. Ignore taps in the middle of a physical stroke.
   const start=clocks[cue]??(cue==='fuel'?7:14);
   const elapsed=movement.start-start;
   if(elapsed<0||elapsed>(cue==='fuel'?5:6.7))clocks[cue]=movement.start;
  }
  const target=Number(art.cover||0);
  const found=previousClues;previousClues=art.clues||0;
  const mode={id,prior,fade:id==='015'&&p.motion,clues:0,night:false,floor:false,torch:false,cover:0,...art,cue};
  canvas.style.filter=/^00[3-9]|^01[025]/.test(id)?'brightness(1.12)':'none';
  // Send contact sounds on the first *displayed* frame of contact. Do not
  // queue missed impacts when the projector wakes from a suspended tab.
  const contact=(name,time,at)=>{
   const age=time-at;
   if(age<0||age>.32)return;
   const instant=mode.t-age;
   if(Math.abs((clocks[name]??-99)-instant)<.5)return;
   clocks[name]=instant;
   onSound?.(name);
  };
  function draw(now){
   if(token!==generation)return;
   if(now-prev>=32||prev===0){
    const dt=prev?Math.max(0,now-prev)/1000:0;
    prev=now;
    shutter=p.motion&&!art.night?clamp(shutter+(target?dt/1.2:-dt/1.5)):target;
    mode.cover=shutter;
    mode.t=p.motion?(now-started)/1000:3;
    mode.age=p.motion?(now-cueTime)/1000:({weight:3,fuel:2.5,ship:5,lift:10,lit:3,cloth:2}[cue]||.75);
    if(id==='003'&&p.motion){
      mode.fuelAge=clocks.fuel==null?mode.t%72-7:mode.t-clocks.fuel;
      mode.weightAge=mode.t-(clocks.weight??14);
    }
    if(id==='008'){
      const reveal=p.motion?ramp(mode.age/.62):1;
      mode.boneAlpha=found>=1?1:reveal;
      mode.traceAlpha=found===2?1:reveal;
    }
    render(ctx,id,mode.t,mode);
    canvas.hidden=false;
    canvas.dataset.scene=id;
    if(p.motion&&id==='003'){
      contact('scoop',mode.fuelAge,.28);
      contact('grate',mode.fuelAge,2.67);
      contact('chain',mode.weightAge,1.82);
    }
   }
   if(p.motion)frame=requestAnimationFrame(draw);
  }
  draw(performance.now());
 }catch(e){if(token===generation){resetStage();last='';console.error('背景を静止画に切替',id,e)}}
}
// Lock the plate between visits. Only the bloom and its immediate leaves change.
async function lakeshore(id,token,p){
 const load=async key=>{
   const still=new Image();
   still.src='/media/stills/E01-ST-'+key+'-r01.webp';
   await still.decode();
   return still;
 };
 const [base,bloom]=await Promise.all([load(id==='011'?'011':'012'),id==='013'?load(id):null]);
 if(token!==generation)return;
 cutTo(id,"",p.motion);
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 ctx.drawImage(base,0,0,1920,1080);
 if(bloom){
   const layer=surface(1920,1080), brush=layer.getContext('2d');
   brush.drawImage(bloom,0,0,1920,1080);
   const mask=brush.createRadialGradient(1354,459,150,1354,459,198);
   mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0');
   brush.globalCompositeOperation='destination-in';brush.fillStyle=mask;
   brush.fillRect(0,0,1920,1080);
   ctx.drawImage(layer,0,0);
 }
 canvas.style.filter='none';canvas.dataset.scene=id;canvas.hidden=false;
 if(id==='012'&&p.art?.cue==='moon')castLight(base,token,p.motion);
}

// A short observation of the moving light. The artwork and flower stay still.
// Project light on a slanted front, retaining the shadows painted into the stone.
function castLight(base,token,motion){
 const start=performance.now();
 let stamp=-Infinity;
 function illuminate(now){
  if(token!==generation)return;
  const t=motion?Math.max(0,(now-start)/1000):6;
  if(now-stamp>=40||t>=6){
   stamp=now;
   const u=ramp(t/6);
   ctx.drawImage(base,0,0,1920,1080);
   ctx.save();
   ctx.translate(442+827*u,525-53*u);
   ctx.transform(1,-.06,.74,1,0,0);
   const beam=ctx.createLinearGradient(-440,0,264,0);
   for(const [pos,alpha] of [[0,0],[.28,.08],[.72,.25],[.85,.21],[.98,.018],[1,0]]){
    beam.addColorStop(pos,'rgba(213,224,230,'+alpha*ramp(t/.85)+')');
   }
   ctx.globalCompositeOperation='color-dodge';
   ctx.fillStyle=beam;ctx.fillRect(-440,-920,704,1800);
   ctx.restore();
   // Tiny moving highlights follow the water only while the light travels.
   if(t<6){
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let j=0;j<60;j++){
     const y=22+(j*47)%332;
     const x=736+sin(j*175+t*.72)*135+sin(52*j)*148*u;
     ctx.globalAlpha=sin(Math.PI*u)*(.12+.118*cos(2.8*t+j*7));
     ctx.fillStyle='#d7eeff';ctx.beginPath();
     ctx.ellipse(x,y,8+14*(1+sin(t*2+j)),1.1+y*.003,.035*cos(j),0,tau);ctx.fill();
    }
    ctx.restore();
   }
  }
  if(t<6)frame=requestAnimationFrame(illuminate);
 }
 illuminate(start);
}
