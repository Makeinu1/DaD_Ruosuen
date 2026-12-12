// Cut local performance cels on soft mattes, leaving the architectural plate still.
function matte(frame,path,feather=12){
 const c=surface(W,H).getContext('2d');
 c.filter='blur('+feather+'px)';c.fill(new Path2D(path));
 c.filter='none';c.globalCompositeOperation='source-in';c.drawImage(cache[frame],0,0,W,H);
 return c.canvas;
}
function prepareLiving(id,d){
 cultivate(id,d);if(id==='027')prepareCrowd(d);
 if(id==='008'){
  d.bones=matte('008_find','M394 678 Q692 614 959 699 L933 900 H378Z',12);
  d.traces=matte('008_find','M124 233H474V485L394 700H142Z',12);
 }
 if(id==='017')prepareRaul(d);
 if(!['007v','008','009v','012v'].includes(id))return;
 // Derive the residual light of the lichen from the actual new painting.
 const [c,im]=pixels(cache[id+'_M'],0,0,W,H);
 const [g,m]=pixels(cache[id+'_M'],0,0,W,H);
 for(let i=0;i<im.data.length;i+=4){
  const p=im.data, r=p[i],v=p[i+1],b=p[i+2],y=.26*r+.59*v+.15*b;
  const moss=id==='007v'?0:ramp((v-r-12)/27)*ramp((v-b+3)/14);
  const k=13+(.26*y)*(r>b?.47:1);
  p[i]=k*.72+moss*16;p[i+1]=k*.86+moss*51;p[i+2]=k*1.17+moss*49;
  m.data[i+3]=255*moss;
 }
 c.putImageData(im,0,0);d.dusk=c.canvas;
 g.putImageData(m,0,0);d.moss=g.canvas;
 if(id==='009v'){
  const [c,im]=pixels(cache[id+'_M'],0,0,W,H),p=im.data;
  for(let i=0;i<p.length;i+=4){
   const l=13+Math.pow((p[i]*.23+p[i+1]*.68+p[i+2]*.09)/255,.62)*137;
   p[i]=l*.96;p[i+1]=l;p[i+2]=l*1.04;
  }
  c.putImageData(im,0,0);d.grey=c.canvas;
 }
}
// Independent wisps of steam passing through different depth planes.
function plume(t,x,y,h,light,wind,opacity){
 for(let i=0;i<18;i++){
  const r=t*.147+i/18,u=r%1;
  const dx=h*(wind*u+.082*sin(u*9+t*1.7+i*.06)*u);
  light(x+dx,y-h*u,h*(.035+.146*u),h*(.08+.1*u),opacity*sin(u*Math.PI),'#fff3d8');
 }
}
function market(ctx,d,mode,light,layer){
 const {cue,t,age}=mode;
 hawker(ctx,d,mode,layer);const trade=span(t%15.4,.34,3.18,.72);
 const gust=sin(t*.61)+.35*sin(t*1.72);
 plume(t,456,367,187,light,-.23+gust*.11,.088);
 plume(t+1.45,485,368,148,light,-.23+gust*.11,.072);
 // Dappled moving sun from overhead awnings; stationary shadows anchor the figures.
 const x=902+sin(t*.39)*168;
 light(x,735,693,196,.23+.068*gust,'#502f27','multiply');
 light(1325,418+41*gust,327,284,.14+.064*sin(t*.84),'#483c3e','multiply');
 light(245,418,244,257,.092+.05*trade,'#ffa14c');
 light(1581,518,147,153,.12+.08*sin(.9*t),'#ffbc60');
 light(962,309,310,365,.095+.064*sin(t*.41),'#ffdea7');
 light(692,60,446,226,.2+.11*sin(t*.61),'#5d341e','multiply');
 // Kettle reflections follow the flicker of the stove.
 light(475,437,58,19,.26+.12*sin(t*5)+.08*sin(t*8.2),'#ffa451');
}

function cavern(ctx,id,d,m,light,air,rings,layer){
 const {clues,cover,t,night,torch}=m;
 const gust=id==='007v'?0:span((t+15)%33,21,24,1.15);
 const beam=({'007v':[1290,440],'008':[368,423],'009v':[1220,504],'012v':[1361,389]})[id];
 if(id==='008'){
  if(clues>0)layer(d.bones,m.boneAlpha??1);
  if(clues===2)layer(d.traces,m.traceAlpha??1);
 }
 const fl= torch?.104*sin(t*8)+.065*sin(t*14.11)+.048*sin(t*3.21):.058*sin(t*2.12)+.026*sin(t*4.78);
 const low=clamp((torch?.253:.192)+fl+.19*gust);
 layer(d.dusk,low+(1-low)*cover);
 if(night)layer(d.grey);
 const intensity=night?0:1-cover;
 const sway=sin(t*.66)+.22*sin(t*2.63);
 light(beam[0]+48*sway,beam[1]+16*cos(t*.81),445,331,intensity*(.109-.35*fl),'#ffb450');
 if(id!=='007v'){
  air(723,547,526,.09,.089+.078*gust);
  if(!night){
   ctx.save();ctx.globalCompositeOperation='screen';
   layer(d.moss,.33+.24*sin(t*.57)+.08*sin(t*.87));ctx.restore();
  }
 }
 if(id==='008'){
  light(615,765,330,157,clues?intensity*.178:0,'#ffc97c');
  if(clues===2)light(319,388,237,169,intensity*.125,'#ffd79e');
  for(const x of [1054,1092,1099,1135])light(x+sway*6,490+(x-1050)*.415,36,3,intensity*.16*(1+sin(t*2.2+x)),'#ffb85c');
 }
 if(id==='009v'){
  if(m.floor&&!night){
   light(812,762,701,276,intensity*(.37-fl),'#ff9235');
   light(1425,310,571,530,.47,'#1d2738','multiply');
  }
  for(let i=0;i<12;i++)light(1116+83*sin(i*28)+12*sway,674+11*i,42,3,intensity*.125*(1+sin(i+t*1.85)),'#ffce87');
  if(!night)light(310,418,311,179,.06+.034*sin(t*.42),'#5896bd');
 }
 if(id==='012v'){
  for(const [x,y,len] of [[1040,676,56],[1292,798,61]]){
   for(let j=0;j<13;j++){
    const u=(t*1.03+j*.39)%1;
    light(x+j*8+15*u,y+u*len*.61,2+u*1.5,7, (.075+.155*intensity)*sin(u*3.142),'#bee4ed');
   }
   for(let j=0;j<20;j++){
    const u=(t*.58+j*.162)%1;
    light(x+46+41*sin(j*7)+u*38,y+len*.63+u*23,12+7*u,1.9,(.12+.08*intensity)*sin(u*3.14159),'#b2ebfa');
   }
  }
  const v=t%12-3;
  if(v>0&&v<.52)light(1195,259+379*(v/.52)**2,4,11,intensity*.76,'#fff2d5');
  rings(1195,638,(v-.52)/1.84,49,intensity*.46);
  light(590,500,317,219,.102+.055*cos(t*.55),'#558ea7');
 }
}
