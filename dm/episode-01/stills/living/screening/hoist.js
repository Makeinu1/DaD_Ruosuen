// Fiducials in the 1672 x 941 plate. The floor, parapet and guides ride with us.
function travel(t){
 const u=Math.max(0,t-.28);
 return 82*(u<2 ? u*u*.25 : u-1);
}
function rig(d){
 const main=cache['003_M'];
 d.cords=[[201,17,187,199],[229,16,145,203],[1560,16,40,246],[1580,16,30,222]].map(([x,w,y,h])=>{
  const c=surface(w,h).getContext('2d');
  c.drawImage(main,x,y,w,h,0,0,w,h);
  // A single dark serving on each length keeps the travel visible at small sizes.
  c.fillStyle='#211911a0';c.fillRect(1,32,w-2,6);
  c.fillStyle='#bd8958ac';c.fillRect(1,33,w-2,1.8);
  return c.canvas;
 });
 prepareLift(d);
 const mat=d.mask.getContext('2d');
 d.lamps=[
  [325,138,243,'M320 138H330L334 195 360 226 354 235 351 282 336 291 329 303 318 303 311 290 297 283 293 229 290 223 313 195Z'],
  [979,136,242,'M972 136H986V200L1003 223 997 266 982 278 970 273 960 265 956 222 972 198Z']
 ].map(([x,y,cy,path])=>{
   const p=new Path2D(path);
   mat.fillStyle='white';mat.fill(p);
   const c=surface(88,175).getContext('2d');
   c.translate(44-x,-y);c.clip(p);c.drawImage(main,0,0);
   return {x,y,cy,img:c.canvas};
 });
 // Warm, braided surface of the drum in unrolled coordinates.
 const n=720;
 const tape=surface(87,n).getContext('2d');
 tape.fillStyle='#241e1c';tape.fillRect(0,0,87,n);
 for(let j=0;j<6;j++){
  const x=14*j;
  for(let k=-1;k<=60;k++){
   tape.save();tape.translate(x+7,12*k+(j*31%12));tape.rotate(.34);
   const g=tape.createLinearGradient(-6,-4,5,4);
   for(const [v,c] of [[0,'#352721'],[.28,'#997a5d'],[.46,'#b99f80'],[.67,'#735c49'],[1,'#241f1b']])g.addColorStop(v,c);
   tape.fillStyle=g;tape.beginPath();tape.ellipse(0,0,5.5,8.7,.32,0,tau);tape.fill();
   tape.restore();
  }
 }
 d.tape=tape.canvas;
 d.metal=surface(252,252);
 const gear=d.metal.getContext('2d');
 // Bearings and guide stay fixed while the rim and spokes rotate together.
 gear.translate(126,126);
 for(let i=0;i<42;i++){
  gear.rotate(tau/42);gear.fillStyle='#48362d';gear.fillRect(-4,104,8,16);
  gear.fillStyle='#705440';gear.fillRect(-4,118,8,2);
 }
 gear.strokeStyle='#403531';gear.lineWidth=18;gear.beginPath();gear.arc(0,0,101,0,tau);gear.stroke();
 gear.strokeStyle='#78604a';gear.lineWidth=1.3;
 gear.beginPath();gear.arc(0,0,108,0,tau);gear.stroke();
 gear.beginPath();gear.arc(0,0,93,0,tau);gear.stroke();
 for(let i=0;i<6;i++){
  gear.rotate(tau/6);gear.fillStyle='#44332a';gear.fillRect(-8,0,16,97);
  gear.fillStyle='#705948';gear.fillRect(-9,0,1.4,95);
  gear.fillStyle='#281e1a';gear.beginPath();gear.arc(0,101,3.6,0,tau);gear.fill();
  gear.fillStyle='#8d7257';gear.beginPath();gear.arc(0,100,2,0,tau);gear.fill();
 }
 const metal=gear.getImageData(0,0,252,252);
 for(let i=0;i<metal.data.length;i+=4){
  const tarnish=9*sin(4.34*i)+7*cos(.034*i)+4*sin(i*.0041);
  for(let k=0;k<3;k++)metal.data[i+k]+=tarnish;
 }
 gear.putImageData(metal,0,0);
}
function hoist(ctx,d,mode,light,lamp,layer,patch){
 const {t,cue,age}=mode,main=cache['003_M'],distance=travel(t);

 const f=d.flow.getContext('2d'),y=-(distance%3760);
 f.globalCompositeOperation='source-over';
 f.drawImage(cache['003_X_rockwall'],0,y);f.drawImage(cache['003_X_rockwall'],0,y+3760);
 f.globalCompositeOperation='destination-in';
 f.drawImage(d.mask,0,0);
 layer(d.flow);
 // Keep the corners of the floor clear of the moving rock.
 for(const x of [0,1633]){
  const edge=ctx.createLinearGradient(x,669,x,737);
  edge.addColorStop(0,'#15182000');edge.addColorStop(1,'#171a20');
  ctx.fillStyle=edge;ctx.fillRect(x,669,x?39:34,68);
 }
 light(814,145,770,538,.32*(1-ramp(t/11)),'#bcd5fb');
 const weight=mode.weightAge??(cue==='weight'?age:t-14);
 const beat=weight>=0&&weight<6?Math.sin(weight*Math.PI/6)**6:0;
 const jerk=.076*sin(t*3.67)*Math.exp(-.62*t)+.013*sin(1.22*t)+beat*.032*sin(t*5);
 for(const {x,y,cy,img} of d.lamps){
  const a=jerk*(x>600?.8:1);
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.drawImage(img,-44,0);ctx.restore();
  lamp(x-(cy-y)*sin(a),cy,149,x,false,1.4);
 }
 // Rope circulation behind both handrails, behind the gearbox and above the deck.
 const openings=['M200 0H247V564L200 568Z M200 592L247 588V650L200 656Z M200 676L247 672V739L200 745Z',
 'M1558 0H1599V486L1580 455 1558 423Z'];
 for(let i=0;i<4;i++){
  const cord=d.cords[i],x=[201,229,1560,1580][i];
  const rise=(distance+i*43)%cord.height;
  ctx.save();ctx.clip(new Path2D(openings[i>>1]));
  for(let v=-rise;v<750;v+=cord.height)ctx.drawImage(cord,x,v,cord.width,cord.height+.8);
  ctx.restore();
 }
 // Project the same moving rope onto a cylinder. Its pitch foreshortens at the edges.
 const rad=111,angle=distance/rad;
 ctx.save();ctx.clip(new Path2D('M1417 410 Q1362 418 1345 499 Q1334 561 1357 609 L1414 609 Q1407 472 1475 405 Z'));
 for(let row=406;row<610;row+=2){
  const theta=Math.asin(Math.min(1,(520-row)/115)),z=cos(theta);
  const sx=1340+66*(1-z)+Math.max(0,theta-1)*16;
  const source=(distance-rad*theta+720)%720;
  ctx.globalAlpha=(.35+.38*z)*(.92-.25*(row-406)/204);
  ctx.drawImage(d.tape,0,source,86,Math.min(7,2/z),sx,row,88,2.5);
 }
 const shade=ctx.createLinearGradient(0,407,0,609);
 shade.addColorStop(0,'#100d1094');shade.addColorStop(.32,'#dbac7308');shade.addColorStop(.62,'#29181840');shade.addColorStop(1,'#11141ae8');
 ctx.globalAlpha=1;ctx.fillStyle=shade;ctx.fillRect(1330,404,150,210);ctx.restore();
 ctx.save();ctx.clip(new Path2D('M1584 443V677H1500Q1444 646 1444 556Q1444 470 1519 438Z'));
 ctx.fillStyle='#211f22';ctx.fillRect(1444,438,144,246);
 for(let j=16;j>=0;j-=2){
  ctx.save();ctx.translate(1551-j,560);ctx.scale(.755,1);ctx.rotate(angle);
  ctx.drawImage(d.metal,-126,-126);if(j){ctx.globalCompositeOperation='source-atop';ctx.fillStyle='#120f1166';ctx.beginPath();ctx.arc(0,0,108,0,tau);ctx.fill()}ctx.restore();
 }
 const tint=ctx.createLinearGradient(1450,440,1510,675);
 tint.addColorStop(0,'#feb35e1f');tint.addColorStop(1,'#10141b88');
 ctx.fillStyle=tint;ctx.fillRect(1444,438,144,246);
 ctx.beginPath();ctx.ellipse(1557,559,31,34,0,0,tau);ctx.clip();
 ctx.drawImage(main,1526,521,62,74,1526,521,62,74);ctx.restore();
 if(weight>=0&&weight<6.7){
  ctx.save();ctx.clip(new Path2D('M127 110L180 137V553L127 557Z M127 593L180 589V652L127 657Z M127 684L180 679V747L127 752Z'));
  const top=755-weight*164;
  for(let u=top-60;u>32;u-=59)ctx.drawImage(cache['003_K_counterweight'],141,154,27,58,141,u,27,60);
  ctx.drawImage(cache['003_K_counterweight'],127,149,52,348,127,top,52,348);ctx.restore();
 }
 crew(ctx,d,mode,light);
 light(852,40,1210,886,.19*ramp(t/9),'#152437','multiply');
}
