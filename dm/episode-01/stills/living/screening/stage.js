// Camera-facing painted surfaces. Joint rotations operate in local 3D coordinates;
// the rest pose projects exactly back to the source. The painted backplate stays fixed.
const bell=(x,y,cx,cy,w,h)=>Math.exp(-1*((x-cx)/w)**2-((y-cy)/h)**2);
const lens=(x,y,cx,cy,w,h,z)=>z*Math.sqrt(Math.max(0,1-((x-cx)/w)**2-((y-cy)/h)**2));
function turn(x,y,z,px,py,pz,roll,pitch=0,yaw=0){
 const a=x-px,b=y-py,c=z-pz;
 const v=b*cos(pitch)-c*sin(pitch),u=c*cos(pitch)+b*sin(pitch);
 const h=a*cos(yaw)+u*sin(yaw),k=u*cos(yaw)-a*sin(yaw);
 const s=1900/(1900-(k-c));
 return [px+s*(h*cos(roll)-v*sin(roll)),py+s*(h*sin(roll)+v*cos(roll)),k-c];
}
// Reuse one WebGL surface. Headless projection also supports a software triangle path.
let stage;
function makeStage(){
 const canvas=surface(W,H),gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true});
 if(!gl)return {};
 const prog=gl.createProgram();
 function shader(type,code){
  const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(prog,s);
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 position;
 layout(location=1) in vec2 uv;
 out vec2 v;
 void main(){v=uv;gl_Position=vec4(position.x/836.-1.,1.-position.y/470.5,position.z/1024.,1.);}`);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec2 v;uniform sampler2D tex;out vec4 color;
 void main(){color=texture(tex,v);}`);
 gl.linkProgram(prog);gl.useProgram(prog);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 return {gl,canvas};
}
function skin(src,path,box,step=10,offset=[0,0]){
 const [x,y,w,h]=box,cols=Math.ceil(w/step),rows=Math.ceil(h/step);
 const art=surface(w,h),c=art.getContext('2d');
 c.translate(-x,-y);c.save();c.translate(...offset);c.clip(new Path2D(path));c.translate(-offset[0],-offset[1]);
 c.drawImage(cache[src],0,0,W,H);c.restore();
 const verts=new Float32Array((cols+1)*(rows+1)*5),indices=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const k=j*(cols+1)+i;
  verts[5*k+3]=i/cols;verts[5*k+4]=j/rows;
  if(j<rows&&i<cols)indices.push(k,k+1,k+cols+1,k+cols+1,k+1,k+cols+2);
 }
 if(!stage)stage=makeStage();
 const {gl,canvas}=stage;
 let vb,ib,tex,buffer,rgba;
 if(gl){
  vb=gl.createBuffer();ib=gl.createBuffer();tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
 }else{
  buffer=surface(w+256,h+256).getContext('2d');rgba=new Uint32Array(c.getImageData(0,0,w,h).data.buffer);
 }
 return (ctx,pose,overlay)=>{
  for(let k=0;k<verts.length;k+=5){
   const a=pose(x+verts[k+3]*w,y+verts[k+4]*h);
   verts[k]=a[0];verts[k+1]=a[1];verts[k+2]=a[2]||0;
  }
  if(overlay){
   c.save();overlay(c);c.restore();
   if(gl){
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,art);
   }else rgba=new Uint32Array(c.getImageData(0,0,w,h).data.buffer);
  }
  if(gl&&!gl.isContextLost()){
   gl.clear(gl.COLOR_BUFFER_BIT);gl.bindBuffer(gl.ARRAY_BUFFER,vb);
   gl.bufferData(gl.ARRAY_BUFFER,verts,gl.DYNAMIC_DRAW);
   for(let j=0;j<2;j++){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,j?2:3,gl.FLOAT,false,20,j*12)}
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
   const l=Math.max(0,x-125),top=Math.max(0,y-125),ww=Math.min(W-l,w+250),hh=Math.min(H-top,h+250);
   ctx.drawImage(canvas,l,top,ww,hh,l,top,ww,hh);
  }else if(buffer){
   const image=buffer.createImageData(w+256,h+256),dest=new Uint32Array(image.data.buffer);
   for(let k=0;k<indices.length;k+=3){
    const a=indices[k]*5,b=indices[k+1]*5,e=indices[k+2]*5;
    const ax=verts[a],ay=verts[a+1],bx=verts[b]-ax,by=verts[b+1]-ay,ex=verts[e]-ax,ey=verts[e+1]-ay;
    const det=bx*ey-by*ex;if(det<.01)continue;
    const u0=verts[a+3],v0=verts[a+4],ub=verts[b+3]-u0,vb=verts[b+4]-v0,ue=verts[e+3]-u0,ve=verts[e+4]-v0;
    for(let j=Math.floor(ay+Math.min(0,by,ey));j<ay+Math.max(0,by,ey);j++)
     for(let i=Math.floor(ax+Math.min(0,bx,ex));i<ax+Math.max(0,bx,ex);i++){
      const dx=i+.5-ax,dy=j+.5-ay,B=(dx*ey-dy*ex)/det,E=(dy*bx-dx*by)/det;
      if(B>=-.0001&&E>=-.0001&&B+E<=1.0001)dest[(j-y+128)*(w+256)+i-x+128]=rgba[Math.floor((v0+B*vb+E*ve)*h)*w+Math.floor((u0+B*ub+E*ue)*w)];
     }
   }
   buffer.putImageData(image,0,0);ctx.drawImage(buffer.canvas,x-128,y-128);
  }else ctx.drawImage(art,x,y);
 };
}
function prepareRaul(d){
 // E01-ST-017-r02. The cheek stays balanced on the knuckles.
 d.raul=skin('017_reference','M68 435L80 408L84 390L93 384L97 367L116 357L115 345L126 325L140 279L151 269L167 253L188 242L204 210L181 212L190 198L169 191L177 173L163 167L180 152L160 149L179 132L184 108L195 92L213 67L232 49L249 43L278 39L309 42L341 60L355 77L383 91L373 97L398 111L379 113L394 132L375 132L386 154L367 150L380 178L404 182L423 198L451 207L476 217L501 228Q552 232 570 291L631 384L636 404L636 433L649 451L636 478L638 500L593 506L310 497L131 497L126 480L80 471Z',[666,118,630,507],7,[620,100]);
 d.tool=skin('017_work','M88 -3L279 -3L273 15L323 56L357 99L386 214L378 222L405 247L419 277L399 268L337 210L315 217L287 203L264 192L245 156L242 125L177 112L128 106L107 79Z'.replace(/\d+/g,n=>2*Number(n)),[152,0,718,590],10);
}
function raulDraw(ctx,d,m,layer,light,lamp){
 const {t,cue,age}=m;
 if(cue==='fold'){
  layer('017_paper');
  // Two strokes with different pressure. The bookbinder rests his wrist after the crease.
  const run=age<4.8?age:(age-4.8)*1.16;
  const stroke=(ramp(run/1.19)-ramp((run-1.67)/1.6))*(age<4.8?1:.64);
  const lift=span(run,1.32,3.54,.53);
  const dx=94*(stroke-.57),dy=116*(stroke-.57)-12*lift;
  light(693+dx,424+dy,182,69,.56-.17*lift,'#431e13','multiply');
  d.tool(ctx,(x,y)=>{
   const w=ramp((x-210)/485);
   const p=turn(x,y,lens(x,y,594,242,174,195,59),482,203,0,-.035*lift,.052*lift,0);
   return [p[0]+dx*w,p[1]+dy*w,p[2]];
  });
  light(785,579,349,190,.14+.025*sin(t*4),'#ffb955');
  return;
 }
 // Let the last gesture settle while the next one starts.
 function gesture(key,duration,fade){
  const previous=m.prior?.cue===key?span(t-m.prior.start,0,duration,fade)*(1-ramp(age/.48)):0;
  return Math.max(previous,cue===key?span(age,0,duration,fade):0);
 }
 const a=gesture('listen',5.2,.83),b=gesture('thank',2,.74);
 const c=gesture('look',2,.51),soft=gesture('give',2.7,.96);
 const breath=sin(1.47*t+.18*sin(.52*t))+.19*sin(t*2.94+.45);
 // Eyes find the visitor first, then the chin dips and gently settles.
 const dip=cue==='thank'?span(age,.13,1.1,.42)-.16*span(age,.83,1.76,.38):0;
 const focus=cue==='give'?span(age,0,1.14,.37):cue==='listen'?span(age,.7,4.87,.72):0;
 const smile=span(age,.25,2.84,.83)*(cue==='thank'||cue==='give'?1:0);
 const ease=cue==='thank'?span(age,.52,2.08,.71):0;
 if(cue!=='absent'){
  const nod=.072*focus+.075*b+.10*dip+.082*a-.117*c+.09*soft+.021*sin(.97*t);
  const gaze=.113*a+.024*sin(.73*t)+.016*sin(1.64*t)-.049*c;
  const roll=.037*ease+.010*b-.061*c+.02*sin(.82*t)+.009*breath;
  const z0=(t+.28*sin(t*.37))%8.73,blink=Math.max(span(z0,2.7,2.91,.079),span(z0,6.45,6.63,.075),
    cue==='thank'?span(age,.36,.91,.115):0);
  d.raul(ctx,(x,y)=>{
   const w=ramp((406-y)/95)*ramp((x-786)/93)*ramp((1045-x)/91);
   const chest=ramp((y-280)/100)*ramp((595-y)/130)*ramp((x-800)/119);
   const z=lens(x,y,905,250,114,126,87)+lens(x,y,900,265,21,24,14);
   const p=turn(x,y,z,866,307,42,roll*w,-nod*w,gaze*w);
   // A smile starts at the cheeks. Leave the heel of his supporting palm at rest.
   const cheek=bell(x,y,937,279,18,14)+bell(x,y,895,294,14,13);
   const brow=bell(x,y,921,218,29,10)+bell(x,y,868,242,21,11);
   const contact=1-.86*bell(x,y,845,301,42,36);
   return [x+contact*(p[0]-x)+chest*breath*1.54,
    y+contact*(p[1]-y-breath*(2.9*chest+1.25*w))-2.4*smile*cheek-2.8*(c+.43*a)*brow,p[2]];
  },pen=>{
   pen.drawImage(cache['017_reference'],838,215,111,64,838,215,111,64);
   for(const [x,y,rot] of [[872,259,-.45],[928,234,-.33]]){
    pen.save();pen.translate(x,y);pen.rotate(rot);
    const glance=cue==='give'?span(age,0,.85,.13):cue==='listen'?span(age,.46,3.48,.13):0;
    if(glance>0){
     pen.save();pen.beginPath();pen.ellipse(0,0,8.4,3.8,0,0,tau);pen.clip();
     pen.translate(-1.46*glance,1.2*glance);pen.rotate(-rot);
     pen.drawImage(cache['017_reference'],x-15,y-12,30,24,-15,-12,30,24);pen.restore();
    }
    if(blink>0){
     pen.globalAlpha=blink;pen.fillStyle='#bc7e53';
     pen.beginPath();pen.ellipse(0,-.3,12.25,5.8,0,0,tau);pen.fill();
     pen.strokeStyle='#432516';pen.lineWidth=1.65;pen.beginPath();
     pen.moveTo(-12,0);pen.quadraticCurveTo(-1,6,11,0);pen.stroke();
    }
    pen.restore();
   }
  });
  light(937,283,121,156,.035+.023*sin(t*1.85),'#ffd39b');
 }
 lamp(176,595,269,1,false,1.18);lamp(1373,83,132,3);
 light(1244,670,291,88,.053+.16*b+.029*sin(t*1.73),'#ffcf82');
 light(189,211,248,322,.086+.045*sin(t*.64),'#578ede');
 plume(t,1332,546,133,light,-.13,.046);
}
function prepareCrowd(d){
 // Integrate the hanging load at a fixed rate so a slow projector cannot change its swing.
 const hz=120,period=15.4,count=Math.round(period*hz);
 const motion=t=>.018*sin(t*tau*5/period)-.197*span(t,.34,3.11,.67)+.408*span(t,3.18,8.22,1.17);
 const pivot=t=>turn(343,288,28,291,350,0,motion((period+t)%period),0,-motion((period+t)%period)*.38);
 const angles=new Float32Array(count);
 let angle=0,velocity=0;
 for(let i=-count;i<count;i++){
  const t=i/hz,x=pivot(t)[0],ax=(pivot(t+1/hz)[0]+pivot(t-1/hz)[0]-2*x)*hz*hz;
  velocity+=(ax*cos(angle)/94-31*sin(angle)-3.18*velocity)/hz;
  angle+=velocity/hz;
  if(i>=0)angles[i]=angle;
 }
 d.sale=t=>{
  const u=(t%period)*hz,i=Math.floor(u);
  return [motion(t%period),angles[i]+(angles[(i+1)%count]-angles[i])*(u-i)];
 };
 d.vacant=matte('027_clear','M278 325L301 183L376 189 411 385 388 466 312 462 286 387Z',5);
 d.arm=skin('027_M','M273 223L292 207L311 186 316 177 313 162 319 144 327 151 334 142 346 149 355 156 361 174 356 187 345 196 332 233 312 275 284 257Z',[259,230,128,180],4,[0,105]);
 d.fish=skin('027_M','M343 180L369 209 388 252 394 304 381 309 372 282 372 314 360 331 348 309 346 282 338 322 323 335 317 301 320 251 339 212Z',[296,274,111,181],4,[0,105]);
 d.cloth=matte('027_trade','M1455 241L1681 201V445L1590 429 1541 480 1464 485Z',5);
}
function hawker(ctx,d,m,layer){
 layer(d.vacant);
 const t=m.t;
 const [a,hang]=d.sale(t);
 const hand=turn(343,288,28,291,350,0,a,0,-a*.38);
 d.fish(ctx,(x,y)=>{
  const p=turn(x,y,12,343,288,12,hang,0,0);
  return [p[0]+hand[0]-343,p[1]+hand[1]-288,p[2]];
 });
 d.arm(ctx,(x,y)=>turn(x,y,28,291,350,0,a,0,-a*.38));
 if(m.cue==='cloth'){
  const h=ramp(m.age/.72)*287;
  ctx.save();ctx.beginPath();ctx.rect(1433,202,239,h);ctx.clip();layer(d.cloth);ctx.restore();
 }
}
function prepareLift(d){
 d.woman=skin('003_M','M396 436L410 416L427 413L446 425L444 451L435 461L463 476L472 501L481 536L474 552L496 665L475 669L458 672L449 713L460 724L440 731L400 732L398 724L403 668L373 662L386 552L370 550L367 526L378 496L373 488L396 462Z',[350,395,165,350],5);
 d.man=skin('003_M','M620 416L630 397L657 399L662 421L656 435L682 453L706 492L718 538L704 548L712 591L699 596L695 649L688 693L701 706L677 714L663 704L663 666L651 602L643 666L642 702L611 713L618 689L604 590L614 543L587 543L580 516L592 474L601 450L622 434Z',[570,381,177,357],5);
 d.ore=skin('003_K_eng_3','M360 229L366 218L379 213L385 208L391 208L404 216L416 227L415 232L393 237L369 233Z',[1175,536,69,46],3,[820,336]);
 d.worker=skin('003_K_eng_3','M65 160L65 133L110 88L135 81L150 59L147 48L164 35L180 37L194 53L188 85L198 128L215 157L239 180L263 188L270 198L326 211L354 221L372 229L391 233L417 231L416 234L394 240L370 237L354 232L329 218L273 203L259 214L231 204L181 191L177 219L209 298L190 302L185 350L218 376L214 387L166 388L153 337L147 301L125 303L110 355L113 384L80 385L85 314L75 298L101 201L109 177L80 185Z',[870,357,383,383],5,[820,336]);
}
function crew(ctx,d,m,light){
 const t=m.t;
 for(const [x,y] of [[427,724],[655,703],[966,721]])light(x,y,104,21,.66,'#201914','multiply');
 // Balance begins at the ankles, the head follows the eyes, then the coat settles.
 const weight=m.weightAge??(m.cue==='weight'?m.age:t-14);
 const look=span(t,1.76,8.3,1.42),tilt=span(t,1.38,7.84,.88);
 const check=span(weight,1.34,3.68,.67);
 const rise=u=>u<0?0:sin(5.35*u)*Math.exp(-1.48*u);
 const sway=rise(t-.31)+.44*rise(t-2.24);
 d.woman(ctx,(x,y)=>{
  const feet=ramp((703-y)/146),neck=ramp((466-y)/25);
  const hem=ramp((y-546)/96)*ramp((683-y)/20);
  const a=(.095*look+.022*sway+.009*sin(t*1.87))*feet;
  const p=turn(x,y,lens(x,y,425,479,58,81,47),422,617,0,a,-a,0);
  const head=turn(x,y,34,420,459,0,.087*tilt*neck,-.23*tilt*neck,-.34*check*neck);
  return [p[0]+head[0]-x+hem*3*rise(t-2.86),p[1]+head[1]-y+1.9*feet*look,p[2]+head[2]];
 });
 d.man(ctx,(x,y)=>{
  const a=span(t,3.3,10,2),neck=ramp((450-y)/21);
  const feet=ramp((682-y)/135),watch=span(t,2.79,9.35,1.3);
  const p=turn(x,y,lens(x,y,644,452,69,96,44),650,575,0,(-.057*a+.009*sin(t*1.51)-.018*sway)*feet,-.044*a*feet);
  const head=turn(x,y,31,641,437,0,-.065*neck*watch,-.14*watch*neck,.24*neck*watch);
  return [p[0]+head[0]-x,p[1]+head[1]-y,p[2]+head[2]];
 });
 const q=m.fuelAge??(m.cue==='fuel'?m.age:t%72-7);
 const dip=.086*span(q,0,1.15,.49);
 const pour=span(q,.84,4.73,1.42),tip=span(q,2.3,3.19,.34);
 const shift=span(q,.46,4.58,1.12);
 const pose=(x,y)=>{
  const arm=ramp((660-y)/60)*ramp((y-420)/61)*ramp((x-988)/54)*Math.max(ramp((573-y)/44),ramp((x-1030)/38));
  const wt=Math.max(ramp((708-y)/181),ramp((x-1030)/38)*ramp((660-y)/60));
  const body=turn(x,y,30,959,622,0,(.092*shift+.011*sin(t*1.68))*wt,-.062*shift*wt);
  const neck=ramp((447-y)/34)*span(q,.12,3.9,.85);
  const gaze=turn(x,y,29,990,425,0,-.13*neck,.08*neck,.19*neck);
  const p=turn(x,y,30,1026,509,0,arm*(.331+dip-.582*pour+.058*tip),.052*arm*pour);
  return [body[0]+p[0]+gaze[0]-2*x,body[1]+p[1]+gaze[1]-2*y,body[2]+p[2]];
 };
 d.worker(ctx,pose);
 // The load is hidden by the lip as it tips into the grate. Refill down at the pile.
 if(q<2.84||q>4.52){
  const drop=ramp((q-2.37)/.47);
  ctx.save();
  if(drop>0&&q<2.84){ctx.beginPath();ctx.rect(1140,499,99,65);ctx.clip()}
  d.ore(ctx,(x,y)=>{
   const p=pose(x,y);
   if(q>4.52)return [p[0],p[1]+(1-ramp((q-4.52)/.48))*12,p[2]];
   const u=turn(p[0],p[1],8,1217,541,0,.41*drop,-.62*drop,.52*drop);
   return [u[0]+44*drop,u[1]+19*drop*drop,u[2]];
  });
  ctx.restore();
 }
 const fire=span(q,2.58,7.26,1.18),flash=span(q,2.66,3.42,.17);
 light(1216,544,161,146,.095+.3*fire+.17*flash,'#87d8fc');
 if(fire){
  light(1208,547,47,41,.45*flash+.24*fire,'#cef8ff');
  light(1158,644,119,46,.17*fire,'#84c5e6');
  light(1051,503,107,150,.092*fire,'#84c5e6');
  for(let i=0;i<13;i++){
   const u=q-2.69-(i*19%13)*.031;
   if(u<=0||u>.8)continue;
   const x=1208+sin(i*38)*(12+66*u)-24*u,y=548-(77+47*cos(i*5))*u+98*u*u;
   light(x,y,2.3,3.3,.88*span(u,0,.8,.24),'#d6fbff');
  }
 }
}

// Small performances for figures in the distance. Each joint has a centre of
// rotation and an ellipsoid. The stonework and furniture at the edges stay put.
const cast={
 '024':[[1055,377,154,151,[1114,431,39,41,1110,459,-.093,1],[1184,460,26,28,1161,488,-.246,1]],
        [1199,295,145,199,[1266,366,44,45,1271,392,-.116,2],[1224,430,21,27,1241,451,.28,2]],
        [247,364,232,174,[350,441,59,54,378,478,.128,3]]],
 // A call from the seller, then an answer from the shopper's raised hand.
 '027':[[132,239,162,172,[231,323,50,61,197,343,-.099,1],[256,353,29,33,226,327,.12,3]],
        [273,428,112,140,[329,496,36,48,353,536,.22,2]]],
 '001':[[490,516,164,155,[566,567,29,31,579,582,-.15,1],[573,598,24,25,594,582,.09,2]]],
 '004':[[296,384,161,307,[380,444,48,50,369,472,-.134,1],[388,514,46,60,383,550,.05,2]]],
 '005':[[211,472,247,239,[316,539,59,55,342,571,-.118,1],[277,648,53,36,312,630,-.095,2]]],
 '019':[[843,265,150,216,[938,319,38,40,940,350,.099,1],[902,319,22,27,923,346,.071,2]]],
 '021':[[232,228,191,290,[314,294,59,56,302,341,.113,1],[377,397,35,67,335,461,-.068,2]]],
 '028':[[559,466,247,317,[665,521,41,40,637,577,.067,1],[706,676,77,122,664,574,.067,2]],
        [861,385,197,246,[970,435,44,46,961,466,.119,3],[1024,508,29,33,984,490,.09,3]]]
};
function castScene(id,d){
 d.parts=cast[id]?.map(([x,y,w,h,...joints])=>{
  const draw=skin(id+'_M','M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',[x,y,w,h],6);
  return (ctx,m)=>{
   const pulse=lag=>{
    const t=m.t-lag;
    if(id==='027')return span(t%15.4,.18,2.79,.56)+.65*span(t%15.4,3.76,5.7,.79);
    if(id==='028')return span(t%23,2,9,1)*sin(t*3.2);
    if(id==='005')return span(t%16,1,6,1.5)*(.77+.22*sin(5*t));
    return span(t%19,1.4,6.8,1.34)+.36*span(t%19,8.8,11,.9);
   };
   const a=[0,pulse(.04)+.086*sin(m.t*1.43),pulse(.48),m.cue==='lit'?span(m.age,0,3,1):0];
   if(id==='024'){
    const t=m.t%28;
    a[1]=span(t,.28,2.38,.59)+.21*span(t,.76,1.89,.31)*sin(9*t);
    a[2]=span(t,1.14,3.33,.61)+.24*span(t,1.51,2.78,.37)*sin(8*t);
    a[3]=span(t,3.35,7.84,1.43)+.4*span(t,17,19,.7);
   }
   if(id==='027'){
    const t=m.t%15.4;
    a[2]=span(t,1.41,3.62,.74)-.44*span(t,4.18,6.85,.88);
    a[3]=span(t,.32,2.42,.39)*(.56+.39*sin(12*t)+.15*cos(t*19));
   }
   draw(ctx,(u,v)=>{
    const edge=ramp(Math.min(u-x,x+w-u,v-y,y+h-v)/19);
    let dx=0,dy=0,dz=0;
    for(const [cx,cy,rx,ry,px,py,r,i] of joints){
     const k=bell(u,v,cx,cy,rx,ry)*edge*r*a[i];
     const p=turn(u,v,lens(u,v,cx,cy,rx,ry,rx*.72),px,py,0,k,k*.56,k*.42);
     dx+=p[0]-u;dy+=p[1]-v;dz+=p[2];
    }
    return [u+dx,v+dy,dz];
   });
  };
 });
}
// A traveller heading into the dark. Alternate support legs at a fixed cadence,
// reduce the projected stride as the figure recedes.
function walkRoad(ctx,d,t){
 const u=t%76/14;if(u>=1)return;
 const k=1/(1+1.57*u),r=(1-k)/.611,phase=t*5.73;
 ctx.save();ctx.globalAlpha=span(u,0,1,.125);
 ctx.translate(889-44*r,553-77*r);ctx.scale(k,k);ctx.translate(-887,-548);
 d.hiker(ctx,(x,y)=>{
  const side=Math.tanh((x-886.5)*.57);
  const foot=ramp((y-529)/18);
  const push=sin(phase)*side;
  const p=turn(x,y,lens(x,y,886,515,14,18,9),887,533,0,.044*cos(phase)*ramp((541-y)/16),.29*push*foot,.107*sin(phase));
  return [p[0]+foot*push*1.17,p[1]-(1-foot)*1.36*sin(phase)**2-foot*4.4*Math.max(0,push),p[2]];
 });
 ctx.restore();
}
