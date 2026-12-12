// Each seam is a short polyline following a damp ledge in a specific painting.
// The seeded geometry stays still, only the amount of light slowly changes.
const seams={
 '004':[[.58,729,559,785,582,824,588],[.47,1100,593,1155,574,1210,553],[.37,897,239,947,246,986,265]],
 '005':[[.43,28,701,86,676,153,648],[.56,980,536,1053,550,1112,565],[.39,1188,515,1262,529,1302,532]],
 '006':[[.64,358,660,406,643,472,616],[.46,1057,525,1106,536,1156,539],[.46,1281,544,1321,514,1366,474]],
 '007v':[[.63,155,508,198,545,244,560],[.38,482,536,505,533,537,521],[.58,794,561,842,532,911,518]],
 '008':[[.86,1117,629,1178,571,1278,536,1346,482],[.7,1327,370,1446,339,1527,281],[.7,532,585,617,553,681,523],[.49,865,455,930,463,1018,451],[.5,926,201,988,168,1071,160]],
 '009v':[[1,9,437,75,478,122,497,166,506],[.78,136,577,172,586,219,641],[.46,343,442,409,484,475,501],[.42,559,543,627,552,706,533],[.84,805,592,877,518,922,437,951,370],[.72,1013,255,1036,191,1041,99],[.98,1389,600,1498,619,1576,612,1668,549],[.6,1432,284,1479,329,1533,343]],
 '012v':[[.75,74,364,161,379,255,421],[.87,233,451,301,485,371,573],[.61,587,460,678,426,742,362],[.88,871,563,1002,591,1110,637],[.98,1222,693,1320,724,1448,753],[.63,1244,364,1336,339,1436,263]]
};
function cultivate(id,d){
 if(!seams[id])return;
 d.gardens=seams[id].map(([scale,...line],j)=>{
  let seed=parseInt(id)*3321+17833*j+301;
  function rand(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
  const xs=line.filter((_,i)=>!(i%2)),ys=line.filter((_,i)=>i%2);
  const x=Math.min(...xs)-85,y=Math.min(...ys)-85,w=Math.max(...xs)-x+85,h=Math.max(...ys)-y+85;
  const ctx=surface(w,h).getContext('2d');
  ctx.translate(-x,-y);
  function bloom(x,y,r,a){
   const g=ctx.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'rgba(74,204,176,'+a+')');g.addColorStop(.48,'rgba(28,136,125,'+a*.47+')');
   g.addColorStop(1,'rgba(14,100,92,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function tuft(px,py,s){
   bloom(px,py,s*25,.145);
   const tilt=rand()*.5-.25;
   for(let k=0;k<18;k++){
    const dx=(rand()-.5)*21*s;
    const bx=px+dx,by=py+(rand()-.5)*5*s+tilt*dx;
    const len=(2+rand()*9)*s,ax=bx+len*(tilt*2+dx/23),ay=by-len;
    ctx.strokeStyle=['#23645e','#287c72','#4eac94','#3f9080'][k%4];
    ctx.lineWidth=.45+1.43*s*rand();ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(bx,by);ctx.quadraticCurveTo(bx,ay+1,ax,ay);ctx.stroke();
    ctx.fillStyle=['#94dac0','#62ccb0','#6cbbac','#b6f6d3'][k%4];
    ctx.beginPath();ctx.ellipse(ax,ay,s*(.46+rand()*.69),s*(.74+rand()*1.43),tilt+dx*.076,0,tau);ctx.fill();
   }
  }
  for(let n=1;n<xs.length;n++){
   const dx=xs[n]-xs[n-1],dy=ys[n]-ys[n-1],length=Math.hypot(dx,dy);
   let v=rand()*6;
   while(v<length){
    const px=xs[n-1]+v*dx/length,py=ys[n-1]+v*dy/length+sin(v/11)*3.4;
    const size=scale*(.38+rand()*.97);
    tuft(px,py,size);
    if(size>.7){bloom(px,py,size*56,.083);tuft(px-6,py+4,size*.48)}
    v+=2+7*rand()+(rand()<.22?rand()*34:0);
   }
  }
  return {x,y,w,h,src:ctx.canvas,phase:rand()*tau,period:16+rand()*19};
 });
}
function lichens(ctx,d,m){
 if(!d.gardens||m.night||m.mossOff)return;
 ctx.save();ctx.globalCompositeOperation='screen';
 for(const g of d.gardens){
  const pulse=.86+.115*sin(m.t*tau/g.period+g.phase)+.024*sin(.65*m.t+g.phase);
  ctx.globalAlpha=pulse*(m.cover*.18+(isCave(m.id)?.78:.54));
  ctx.drawImage(g.src,g.x,g.y);
 }
 ctx.restore();
}
