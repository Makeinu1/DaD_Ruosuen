const $=id=>document.getElementById(id);
const scenes={
 '001':['年の瀬のルオスエン','無雪の冬晴れ。店先の荷造りと東岸の雲影を、街の会話の背後に。'],
 '019':['王立地図院','横に続く窓と巻図棚。右は立ち絵用に空けています。'],
 '021':['伽藍の塔','標本を確かめる手元から、吹き抜けの奥の灯へ。'],
 '027':['年末市場','左で干物を売る声。旅人の向こうに松明と縄。右の空いた棚を尋ねられたら、店主に合図を。',['cloth','棚に布を掛ける']],
 '028':['星路教会','祈りが始まるとき、蝋燭が揃い、欠けた星図が浮かびます。',['lit','祈りの灯を揃える']],
 '003':['HOME 地下への降下','動き始めてから乗客が身を乗り出し、機関士が炉へ。釣合錘は約14秒で通過します。語りの区切りで大空洞へ。',['weight','釣合錘が通過'],['fuel','魔石屑を入れる'],['open','大空洞へ →']],
 '023':['ファーストライト大空洞','視界が開き、三枚の浮羽が回る。間を取ってから近くの魔導船を一度だけ通します。',['ship','魔導船を通す']],
 '004':['NODE:GATE 分岐','左は縄柵の街道、右は軌道のある道。相談中は分岐を隠しません。',['lift','昇降床を戻す']],
 '005':['アルデン大街道 R3','灯守の手元と往来。道を支える人がいることを見せます。'],
 '006':['文明の外縁 R65','二つの灯の間に長い暗がり。行き先の目印は点灯しません。'],
 '007v':['洞窟の入口','隊列と明かりを相談する場面。岩の継ぎ目に光苔がわずかに残っています。'],
 '008':['接近通路','警戒して調べたときに骨と抜け毛を開示。壁の跡と革紐は追加の調査に成功した場合だけ。',['bone','骨と抜け毛'],['trace','壁の跡・革紐'],['none','発見前']],
 '009v':['岩柱の広間','敵の位置と状態は卓上で示します。暗視のときは色を抑えます。',['night','暗視'],['floor','灯を足元に置く']],
 '012v':['湖への通路','増えた光苔と滴る水が奥を示します。湖面はまだ見せません。'],
 '010':['地底湖・到着','静かな水面と月の道だけ。映像の前後は暗転を使い、上映後の場面を手動で選んでください。'],
 '015':['地底湖・上映後','上映後専用。目撃と散布の状況に合わせて使用。最後の波紋が消えたら自由行動へ。'],
 '017':['ラウルの工房','頬杖のまま話を聞きます。「手元へ」で製本の手元に寄り、「卓へ戻る」で顔に戻して実物を手渡してください。',['look','顔を上げる'],['listen','耳を傾ける'],['thank','うなずく'],['fold','手元へ'],['give','卓へ戻る'],['absent','工房だけ']]

};
const canvas=$('painting'),ctx=canvas.getContext('2d',{alpha:false});
const output=location.hash==='#screen';
if(output){document.body.className='show';document.title='ルオスエン';canvas.ondblclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();}
if(location.protocol==='file:'||output)$('download').hidden=true;
const sequence=Object.keys(scenes);
let state={id:'003',t:0,cue:'',start:0,mossOff:false,paused:matchMedia('(prefers-reduced-motion: reduce)').matches,black:false,boost:true,night:false,torch:false,floor:false,prior:null,clues:0,cover:0,covered:false};
let win,stamp=performance.now(),ready=false,version=0,last=0,dirty=true;
const under=['003','004','005','006','007v','008','009v','012v','010','015'];
const isCave=id=>['007v','008','009v','012v'].includes(id);
const peerOrigin=location.protocol==='file:'?'null':location.origin;
const trusted=origin=>origin===peerOrigin||(location.protocol==='file:'&&origin==='file://');
function send(){
 if(win&&!win.closed)win.postMessage({view:state},peerOrigin==='null'?'*':peerOrigin);
}
async function loadScene(){
 const id=state.id,v=++version;
 ready=false;
 const keys=Object.keys(images).filter(k=>k.startsWith(id+'_')||
   (id==='015'&&k==='010_M')||
   (id==='028'&&k==='L_028_stars')||
   (['010','015'].includes(id)&&k.startsWith('L_lake_')));
 try{
  await Promise.all(keys.map(decode));if(v!==version)return;
  prepare(id);ready=true;dirty=true;stamp=performance.now();draw();
 }catch(e){if(!output)$('hint').textContent='画像を読み込めませんでした。';console.error(e)}
}
function draw(){
 if(state.black){canvas.style.filter='none';dirty=false;ctx.fillStyle='black';ctx.fillRect(0,0,1920,1080);return}
 if(!ready)return;
 const {id,t}=state;
 canvas.style.filter=(state.boost&&under.includes(id)?'brightness(1.14) contrast(.99) ':'')+
   (!output&&$('mono').ariaPressed==='true'?'grayscale(1)':'');
 render(ctx,id,t,{...state,age:t-state.start});
 dirty=false;
}
function tick(now){
 const dt=Math.max(0,(now-stamp)/1000);stamp=now;
 if(ready&&!state.paused&&!state.black){
  state.t+=dt;state.cover=clamp(state.cover+(state.covered?dt/1.2:-dt/1.5));
  if(now-last>=32){dirty=true;last=now}
 }
 if(dirty)draw();
 requestAnimationFrame(tick);
}
function choose(id){
 Object.assign(state,{id,fade:id==='015'&&!state.paused,t:0,cue:'',start:0,night:false,torch:false,floor:false,prior:null,clues:0,cover:0,covered:false});
 $('hint').textContent='';update();send();loadScene();
}
function action(k){
 if(k==='mossOff'){state.mossOff=!state.mossOff;dirty=true;send();update();return}
 if(k==='open'){choose('023');return}
 if(['bone','trace','none'].includes(k))state.clues=({none:0,bone:1,trace:2})[k];
 else if(k==='covered'||k==='torch'||k==='night'||k==='floor'){
  if(k==='night'){state.covered=false;state.cover=0;state.floor=false}else state.night=false;
  state[k]=!state[k];
  if(state.paused)state.cover=Number(state.covered);
 }
 else{state.prior=state.id==='017'&&!state.paused&&state.cue?{cue:state.cue,start:state.start}:null;
  state.cue=k;state.start=state.t;
  if(state.paused)state.start-=({look:.64,listen:1,thank:.64,fold:1,give:1,lit:3,cloth:2,lift:10,weight:3,ship:5,fuel:4})[k]||0;
 }
 dirty=true;send();update();
}
function update(){
 const [title,note,...actions]=scenes[state.id];
 $('name').textContent=title;$('num').textContent=state.id;$('note').textContent=note;
 $('pause').textContent=state.paused?'再生':'一時停止';
 $('black').textContent=state.black?'暗転を解除':'暗転';
 $('lift').ariaPressed=String(state.boost);
 $('acts').replaceChildren();
 for(const b of $('choices').children)b.ariaPressed=String(b.dataset.id===state.id);
 if(seams[state.id])actions.push(['mossOff',state.mossOff?'追加の光苔を戻す':'追加の光苔を消す']);
 if(isCave(state.id))actions.push(['covered','灯を覆う'],['torch','松明']);
 for(const [k,label] of actions){

  const b=document.createElement('button');b.textContent=label;b.dataset.key=k;
  const on=(state.id==='017'&&state.cue===k)||state[k]===true||k==='bone'&&state.clues===1||k==='trace'&&state.clues===2||k==='none'&&state.clues===0;
  b.ariaPressed=String(on);b.onclick=()=>action(k);$('acts').append(b);
 }
}
if(output){
 addEventListener('message',e=>{
  if(!opener||!trusted(e.origin)||e.source!==opener||!e.data?.view||!sequence.includes(e.data.view.id))return;
  const change=state.id!==e.data.view.id||!ready;
  state=e.data.view;stamp=performance.now();dirty=true;if(!change||state.black)draw();
  if(change)loadScene();
 });
 opener?.postMessage('ready','*');
}else{
 for(const id of sequence){
  const b=document.createElement('button');b.dataset.id=id;
  b.innerHTML='<span>'+id+'</span>'+scenes[id][0].replace('ファーストライト','').replace('NODE:GATE ','').replace('アルデン大','大');
  b.onclick=()=>choose(id);$('choices').append(b);
 }
 $('project').onclick=()=>{
  if(win&&!win.closed){win.focus();send();return}
  win=window.open(location.href.split('#')[0]+'#screen','_blank','popup,width=1280,height=720');
  if(!win)$('hint').textContent='投影窓を開くにはポップアップを許可してください。';
 };
 addEventListener('message',e=>{if(trusted(e.origin)&&e.source===win&&e.data==='ready')send()});
 $('reset').onclick=()=>choose(state.id);
 for(const [el,key] of [['pause','paused'],['black','black'],['lift','boost']]){
  $(el).onclick=()=>{state[key]=!state[key];update();dirty=true;send()};
 }
 $('mono').onclick=()=>{$('mono').ariaPressed=String($('mono').ariaPressed!=='true');dirty=true};
 const entry = new URLSearchParams(location.search).get('scene');
 choose(sequence.includes(entry)?entry:'003');
}
requestAnimationFrame(tick);
