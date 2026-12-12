// One frame is authored in master pixels. All timings are in seconds.
const W=1672,H=941,tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
const clamp=x=>Math.max(0,Math.min(1,x));
function ramp(x){x=clamp(x);return x*x*(3-2*x)}
const span=(t,start,end,fade=.42)=>ramp((t-start)/fade)*ramp((end-t)/fade);
const cache={}, extras={};
async function decode(key){
 if(!cache[key]){
  const image=new Image();image.src=images[key];cache[key]=image;
 }
 await cache[key].decode();
}
function surface(w,h){
 const el=document.createElement('canvas');el.width=w;el.height=h;return el;
}
function pixels(img,x,y,w,h){
 const c=surface(w,h).getContext('2d',{willReadFrequently:true});
 c.drawImage(img,-x,-y);
 return [c,c.getImageData(0,0,w,h)];
}
// Generate a local coverage mask from two registered plates. Keep the paint in the foreground.
function separate(front,back,x,y,w,h,min=7,max=25){
 const [ctx,fg]=pixels(cache[front],x,y,w,h);
 const bg=back?pixels(cache[back],x,y,w,h)[1].data:null;
 for(let i=0;i<fg.data.length;i+=4){
  const d=bg?Math.max(...[0,1,2].map(k=>Math.abs(fg.data[i+k]-bg[i+k]))):fg.data[i]-31;
  fg.data[i+3]=Math.round(255*ramp((d-min)/(max-min)));
 }
 ctx.putImageData(fg,0,0);return ctx.canvas;
}
function prepare(id){
 if(extras[id])return;
 const d=extras[id]={};
 if(id==='024'){
  // Sample two clear strips of the same cliff behind the plaza's spindle.
  const sky=surface(72,78).getContext('2d');
  const wall=cache['024_M'];
  sky.drawImage(wall,1066,83,28,78,0,0,72,78);
  for(let i=0;i<72;i++){
   sky.globalAlpha=ramp(i/72);
   sky.drawImage(wall,1166+i%31,83,1,78,i,0,1,78);
  }
  d.sky=sky.canvas;
 }
 if(id==='023'){
  // Blend neighboring columns of sky across the spindle. Fade into the rail below.
  const sky=surface(224,194).getContext('2d'), m=cache['023_M'];
  sky.drawImage(m,478,264,35,194,0,0,224,194);
  const right=surface(224,194).getContext('2d');
  right.drawImage(m,688,264,35,194,0,0,224,194);
  const g=right.createLinearGradient(0,0,224,0);
  g.addColorStop(0,'transparent');g.addColorStop(1,'black');
  right.globalCompositeOperation='destination-in';right.fillStyle=g;right.fillRect(0,0,224,194);
  sky.drawImage(right.canvas,0,0);sky.globalCompositeOperation='destination-in';
  for(const [x,y,fade] of [[224,0,.13],[0,194,.045]]){
   const grad=sky.createLinearGradient(0,0,x,y);
   grad.addColorStop(0,'transparent');grad.addColorStop(fade,'black');
   grad.addColorStop(1-fade,'black');grad.addColorStop(1,'transparent');
   sky.fillStyle=grad;sky.fillRect(0,0,224,194);
  }
  // Keep the rightmost lamp on the platform.
  sky.clearRect(665-488,431-264,45,27);
  d.sky=sky.canvas;
  d.ship=separate('023_S_ship','023_M',974,525,346,151,6,23);
  d.boat=separate('023_K_skiff','023_M',1198,394,58,40,5,18);
 }
 prepareLiving(id,d);castScene(id,d);
 if(id==='015')d.petals=[210,680,1150].map(x=>separate('015_K_petal',null,x,375,320,190,9,75));
 if(id==='006'){
  const fg=surface(W,H).getContext('2d');
  fg.drawImage(separate('006_K_walker','006_M',862,480,50,79,4,13),862,480);
  cache.hiker=fg.canvas;d.hiker=skin('hiker','M862 480h50v79h-50Z',[862,480,50,79],2);
  delete cache.hiker;
 }
 if(id==='004')d.lift=separate('004_M','004_S_nocage',0,0,273,812,4,15);
 if(id==='003'){
  const [ctx,mask]=pixels(cache['003_clear'],0,0,W,H);
  const p=mask.data;
  for(let y=0;y<750;y++)for(let x=0;x<W;x++){
   const i=(y*W+x)*4;
   const inside=(x>278 && x<1482 && (y<68 || y>140) && (x<824 || y<375-(x-824)*.14)) ||
    (x<34 || x>1633);
   const a=inside ? ramp((p[i+2]-p[i]-3)/13) : 0;
   p[i+3]=255*a;
  }
  ctx.putImageData(mask,0,0);
  ctx.clearRect(0,737,W,204);
  d.mask=ctx.canvas;d.flow=surface(W,H);rig(d);
 }
}
function render(ctx,id,t,mode){
 const key=id==='015'?'010':id,d=extras[id],main=cache[key+'_M'];
 const {cue,age,clues,cover,torch,night,actor}=mode;
 ctx.save();ctx.scale(ctx.canvas.width/W,ctx.canvas.height/H);
 function layer(src,a=1,x=0,y=0,w=W,h=H){
  if(a<=0)return;
  ctx.globalAlpha=clamp(a);ctx.drawImage(typeof src==='string'?cache[src]:src,x,y,w,h);ctx.globalAlpha=1;
 }
 function patch(s,a,x,y,w,h){
  if(a<=0)return;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();layer(id+'_'+s,a);ctx.restore();
 }
 function light(x,y,w,h,a,color='#ffb35e',op='screen'){
  if(a<=0)return;
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.globalAlpha=clamp(a);ctx.globalCompositeOperation=op;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 function lamp(x,y,r,phase=0,cool=false,power=1){
  const c=cool?'#9ad6f1':'#ffb55d';
  const a=(.13+.05*sin(t*1.1+phase)+.025*sin(t*1.87+phase*4))*power;
  light(x,y,r,r,a,c);light(x,y,r*.29,r*.32,a*1.5,c);
 }
 function air(x,y,w,phase,amount=.065){
  const u=(t/26+phase)%1;
  light(x+55*sin(t*.24+phase),y+65*u,w*(.7+u*.45),29+30*u,amount*sin(u*Math.PI),'#a1bacb');
 }
 function steam(x,y,n,range,color){
  for(let i=0;i<n;i++){
   const u=(t/(range/10)+i/n)%1;
   light(x+u*(range*.26+12*sin(8*u+t*.8)),y-u*range,7+u*22,12+u*29,.058*sin(Math.PI*u),color);
  }
 }
 function rings(x,y,u,r,opacity){
  if(u<0||u>1)return;
  for(let i=0;i<2;i++){
   const a=u-.13*i;if(a<=0)continue;
   ctx.beginPath();ctx.ellipse(x,y,r*Math.sqrt(a),r*.26*Math.sqrt(a),0,0,tau);
   ctx.strokeStyle='rgba(207,233,251,'+(opacity*(1-a))+')';ctx.lineWidth=1.8;ctx.stroke();
  }
 }
 layer(id==='003'?'003_clear':main);
 d.parts?.forEach(draw=>draw(ctx,mode));
 switch(id){
 case '001':{
  patch('K_awning_b',.46-.45*cos(t*.73),24,134,397,284);
  light(832,710,475,165,.13,'#253755','multiply');
  light(1010+960*((t/60)%1),428,360,172,.14*sin(Math.PI*(t/60%1)),'#333c57','multiply');
  steam(789,265,14,129,'#e6e2d6');steam(919,365,12,113,'#e1e4e4');
  light(1510,657-55*sin(t*.15),200,77,.11,'#bdddfa');
  break;
 }
 case '003':hoist(ctx,d,mode,light,lamp,layer,patch);break;
 case '004':{
  const shift=cue==='lift'?818*ramp((age-1)/8):0;
  if(shift>0){
   patch('S_nocage',1,0,0,276,825);
   layer(d.lift,1,0,-shift,273,812);
  }
  lamp(120,375-shift,73,1,true,.65);lamp(572,379,86,0,true);lamp(1363,379,86,3,true);
  air(520,518,295,.08);air(1306,518,280,.08);
  break;
 }
 case '005':
  for(const [x,y] of [[192,518],[1420,381],[1043,439],[911,430]])lamp(x,y,93,x,true,.8);
  light(280,688,210,105,.09+.025*sin(t*.62),'#adcfca');air(841,573,431,0);
  break;
 case '006':{
  lamp(390,406,155,0,true,.36);lamp(1093,440,58,2,true,.33);
  air(854,548,480,.16,.073);
  walkRoad(ctx,d,t);
  break;
 }
 case '024':{
  ctx.drawImage(d.sky,1096,83);
  ctx.drawImage(main,1128,84,7,87,1128,84,7,87);
  const blades=[0,1,2].map(i=>{
   const a=t*tau/14+i*tau/3;
   return {x:1131+28*cos(a),z:sin(a)};
  }).sort((a,b)=>a.z-b.z);
  for(const {x,z} of blades){
   const w=2+7*Math.abs(z);
   for(const h of [104,139]){
    ctx.beginPath();ctx.moveTo(1131,h);ctx.lineTo(x,h+5*z);
    ctx.lineWidth=1.6;ctx.strokeStyle='#353739';ctx.stroke();
   }
   ctx.drawImage(main,1103,95,9,56,x-w/2,96+4*z,w,55);
  }
  lamp(171,141,168,2,false,1.42);lamp(607,276,62,1);
  lamp(798,578,87,3,false,1.25);
  light(790,634,116,27,.17+.047*sin(t*2),'#ffc46a');
  light(361,316,184,146,.084+.026*cos(2.2*t),'#ffc98b');
  steam(201,391,9,54,'#ffe3c6');steam(334,362,8,72,'#f5e1c7');
  air(1390,232,263,.2,.055);
  break;
 }
 case '023':{
  // The tower is fixed. Three straight boards orbit a vertical spindle, 120° apart.
  // Use the broad face from the 40-degree drawing on each board; depth sorts the arms.
  ctx.save();
  ctx.drawImage(d.sky,488,264);
  const blades=[0,1,2].map(i=>{
   const a=t*tau/14+1.22+i*tau/3;
   return {x:604+76*cos(a),z:sin(a)};
  }).sort((a,b)=>a.z-b.z);
  function vane({x,z}){
   const w=10+28*Math.abs(z),y=309+16*z;
   for(const h of [24,96]){
    ctx.beginPath();ctx.moveTo(604,h+309);ctx.lineTo(x,y+h);
    ctx.lineWidth=5;ctx.strokeStyle='#46464a';ctx.stroke();
    ctx.lineWidth=1.2;ctx.strokeStyle='#998572';ctx.stroke();
   }
   ctx.drawImage(cache['023_K_rotor_a40'],520,319,40,126,x-w/2,y,w,122+5*z);
  }
  blades.filter(v=>v.z<0).forEach(vane);
  ctx.drawImage(main,597,295,14,32,597,295,14,32);
  ctx.drawImage(main,600,350,10,35,600,325,10,131);
  for(const y of [333,405])ctx.drawImage(main,596,y-8,18,16,596,y-8,18,16);
  blades.filter(v=>v.z>=0).forEach(vane);ctx.restore();
  for(const x of [146,214,330,352,513,676])lamp(x,({146:448,214:468,330:504,352:483,513:572,676:452})[x],76,x,false,.84);
  light(239,508,203,77,.14+.037*sin(t*.87));
  light(1200+120*cos(t*.16),361+130*sin(t*.18),354,354,.078,'#d0e9ff');
  // Hold the middle distance clear for the DM's ship. Far traffic establishes
  // the height of the chasm before the player sees a vessel at eye level.
  const u=(t+19)%79/79;
  layer(d.boat,.87*span(u,0,1,.12),1390-584*u,381+25*sin(4*u),58,40);
  const v=(t+14)%61/61,w=(t+35)%97/97;
  layer(d.ship,.46*span(v,0,1,.17),1513-764*v,349-113*v,87-47*v,38-20*v);
  ctx.save();ctx.scale(-1,1);
  layer(d.ship,.39*span(w,0,1,.2),-785-610*w,717-229*w,66+23*w,29+10*w);
  ctx.restore();
  if(cue==='ship'&&age<12){
   const s=age/12,k=1.1-.99*ramp((s-.31)/.74);
   const x=1875-1150*s+134*s*s,y=658-255*s*s+18*sin(t*.92);
   layer(d.ship,(1-.55*s)*ramp((1-s)*6),x-173*k,y-75*k,346*k,151*k);
   // Three rotating spokes on each projected elliptical ring.
   ctx.save();ctx.translate(x-173*k,y-75*k);ctx.scale(k,k);
   ctx.globalAlpha=(1-.55*s)*ramp((1-s)*6);
   for(const [cx,cy,r,dir] of [[110,43,66,1],[259,22,70,-1]]){
    ctx.save();ctx.translate(cx,cy);ctx.scale(1,.157);
    ctx.rotate(dir*age*3.74);
    for(let i=0;i<3;i++){
     ctx.rotate(tau/3);ctx.fillStyle='#433b31cf';ctx.fillRect(5,-4,r-5,7);
     ctx.fillStyle='#c5ae86c9';ctx.fillRect(23,-4,r-24,2.3);
    }
    ctx.restore();
   }
   ctx.restore();
   lamp(x-147*k,y+39*k,37*k,1,false,(1-s)*1.7);
  }
  break;
 }
 case '017':raulDraw(ctx,d,mode,layer,light,lamp);break;
 case '019':
  lamp(235,559,92);light(493,326,423,407,.068+.05*sin(t*.36),'#f9f4e4');
  light(444,623,405,99,.055+.042*sin(t*.36),'#fff3c5');break;
 case '021':
  lamp(526,515,138);
  for(const [x,y] of [[617,240],[888,266],[772,421],[916,557],[917,697]])lamp(x,y,55,x,false,.68);
  break;
 case '027':market(ctx,d,mode,light,layer);break;
 case '028':{
  const a=cue==='lit'?ramp(age/2.4):0;
  patch('S_lit',a,1056,475,305,82);
  for(let i=0;i<11;i++)lamp(1052+i*27.9,512+i%2*9,48,i,false,i%2?a:.85);
  light(1132,499,328,312,.145+.087*a+.023*cos(t*2));
  ctx.save();ctx.globalCompositeOperation='screen';layer('L_028_stars',a*(.22+.035*sin(t*.74)));ctx.restore();
  break;
 }
 case '007v':case '008':case '009v':case '012v':cavern(ctx,id,d,mode,light,air,rings,layer);break;
 case '010':case '015':{
  const after=id==='015';
  ctx.save();ctx.globalCompositeOperation='screen';
  layer('L_lake_beam',(.114+.024*sin(t*.37))*(after?.63:1));
  layer('L_lake_rim',.042+.012*cos(t*.22));
  layer('L_lake_path',.067+.022*sin(t*.37));
  ctx.restore();
  for(let i=0;i<46;i++){
   const u=(i+.5)/46;
   const x=646+sin(87*i+t*.84)*u*111;
   light(x,187+u*509,12+48*u,1.5+2*u,(.13+.13*cos(t*(1.3+u)+i*11))*(after?.56:1),'#d8efff');
  }
  if(!after){rings(757,488,(t%42-14)/3,64,.32);break}
  ctx.fillStyle='rgba(2,13,29,.095)';ctx.fillRect(0,0,W,H);
  const petal=(x,y,w,r,i,a)=>{
   ctx.save();ctx.translate(x,y);ctx.rotate(r);layer(d.petals[i],a,-w/2,-w*.28,w,w*.56);ctx.restore();
  };
  [[755,420,24,-.21],[573,543,34,.16],[803,582,39,-.16],[867,707,54,.11]].forEach(([x,y,w,r],i)=>{
   petal(x+8*sin(t*.21+i),y+1.7*sin(t+i),w,r+.05*sin(t*.67+i),i%3,.68+i*.064);
  });
  rings(869,711,t/10,121,.4);
  const v=(t%104)-58;
  if(v>0&&v<31){
   const z=Math.min(20,v);
   petal(1200+39*sin(1.65*z),209+z*19,45,.33*cos(1.65*z),2,span(v,0,31,2)*.83);
   rings(1200+39*sin(33),589,(v-20)/3,41,.4);
  }
  if(mode.fade&&t<2.4){
   ctx.fillStyle='rgba(0,0,0,'+(1-ramp(t/2.4))+')';ctx.fillRect(0,0,W,H);
  }
  break;
 }
 }
 lichens(ctx,d,mode);
 ctx.restore();
}
