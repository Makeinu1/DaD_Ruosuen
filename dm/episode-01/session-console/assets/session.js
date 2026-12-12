// E01 session policy. Only the selected painting and its visible effects reach the projector.
export function fresh(){
 return {minutes:null,elapsed:0,art:{},picture:'',witness:false,gem:false,flower:'unknown',
  paid:0,goods:0,notes:'',wolfResult:'',signed:false,projectionHold:false,displayBloom:false,
  settleBell:0,settleRoute:0,settleColony:0,settleWhale:0,settleGem:0};
}
const towns=[['inn','宿'],['map_hall','王立地図院'],['garland_tower','伽藍の塔'],['market','年末市場'],['church','星路教会']];
export function arrange(op,main,state){
 op.forEach((c,i)=>{
  c.bgm=i===0?'waltz':i<7?'theme':'plaza';
  if(i>=2&&i<=5){
   const pc=state.party[i-2];
   c.title=`相席　${pc.name||'冒険者 '+(i-1)}`;
   c.speeches=[{speaker:pc.role,lines:[pc.intro||'この店で今、どんなふうに過ごしていますか？']}];
  }
 });
 const town=(cueId,id,title,speaker,points)=>({
  cueId,sceneId:'intro',mode:'roleplay',chapter:'town',group:'01. 街の寄り道',title,
  kind:'image',mediaId:'E01-ST-'+id,bgm:'plaza',seNote:'',portraitChoices:[speaker,'mob_citizen'],
  guide:points[0],beats:[{title,points,cast:{id:speaker,position:'left',label:'話し相手を出す'}}]
 });
 main.splice(3,0,town('market','027','年末市場','mob_innkeeper',[
  '「今年のうちに地下へ？　なら、灯と縄は足りてるかい？」',
  '干物、携行灯、縄。何を探すか聞く。月視薬の完成品は品切れ。買うかどうかは一行に任せる。']),
  town('church','028','星路教会','mob_citizen',[
  '真鍮の線を目で追うと、祭壇の手前でふつりと途切れます。後陣の星図にも、漆喰の剥がれた跡があります。',
  '足を止めた理由を尋ねる。由来や失われた星路の行き先は断定しない。']));
 for(const c of main){
  if(c.chapter==='town'){
   c.bgm='plaza';
   c.beats.at(-1).choices=[{targetCueId:'home_descent',label:'地下へ出発',primary:true},
    ...towns.filter(([id])=>id!==c.cueId).map(([targetCueId,label])=>({targetCueId,label}))];
  }
  if((c.chapter==='home'&&c.mediaId!=='E01-ST-003')||c.chapter==='road')c.bgm='underfield';
  if(c.chapter==='cave'){c.bgm='dungeon';c.mediaId='E01-ST-007v';c.title='洞窟　灯りと隊列';}
  if(c.chapter==='lake'){
   Object.assign(c,{title:'地底湖　白い花を探す',kind:'image',mediaId:'E01-ST-010',bgm:'underfield',guide:'探索した場所だけを手動で映す。'});
   c.beats=[
    ['岸に着く','水面に光の道が一本、細く伸びています。さて、どうしますか？'],
    ['A　最初の一輪','水際を調べれば判定なしで発見。早着や遅着なら実際の開花状況を優先。'],
    ['B　平たい岩','同じ葉と閉じた蕾。見た場所を覚えてもらう。再訪時に光が届いていれば同じ構図の開花後を映す。'],
    ['C　採集','推理が止まっても光が届けば自然に開く。生花と蕾を区別し、使える量を記録。'],
    ['W　水面の異変','影の出現を描写。距離と退路を伝え、低空接近までの行動を解決してから一度だけ20秒を始める。']
   ].map(([title,line])=>({title,points:[line]}));
  }
  if(c.chapter==='epilogue'){c.bgm='theme';c.cueId='workshop'}
 }
 main.splice(-1,0,{
  chapter:'return',sceneId:'lake',cueId:'return',mode:'roleplay',group:'帰還',title:'静寂から街へ',
  kind:'blackout',mediaId:null,bgm:'silent',seNote:'',guide:'現在地を優先',portraitChoices:['bell','mob_explorer'],
  beats:[
   {title:'最後の自由行動',points:['数秒待つ。実際に見えている情景を一言だけ伝え、「さて、どうしますか？」','生花・蕾・散布体を区別。経路、目撃者、負傷と未解決の危険をメモ。']},
   {title:'帰り道を選ぶ',points:['「ここまで通った道を戻りますか？」既知の安全な道なら短く。危険が残っていれば先に扱う。']},
   {title:'宿でベルに会う',points:['「あっ、皆さん！　お帰りなさい！」　花の有無を確かめる。タッカーはここには出さない。','工房へ行くかどうかを聞く。会わない場合は下の「面会なし」を選ぶ。'],cast:{id:'bell',position:'left',label:'ベルを出す'}}
  ]});
 return [...op,...main];
}
export function totals(s){
 const bell=s.flower==='none'?0:s.settleBell;
 const buy=s.settleRoute+s.settleColony+(s.witness?s.settleWhale:0);
 const goods=Math.min(buy,s.goods),paid=Math.min(bell+buy-goods,s.paid);
 return {gross:bell+buy+(s.gem?s.settleGem:0),sum:bell+buy+(s.gem?s.settleGem:0)-goods-paid,goods,paid};
}
const cues={
 '003':[['weight','釣合錘'],['fuel','炉にくべる']], '023':[['ship','魔導船を通す']],
 '004':[['lift','昇降床を戻す']], '027':[['cloth','棚に布を掛ける']], '028':[['lit','祈りの灯']],
 '017':[['look','顔を上げる'],['listen','聞き入る'],['thank','うなずく'],['fold','手元へ'],['give','顔に戻る'],['absent','工房だけ']],
 '008':[['none','発見前'],['bone','骨と抜け毛'],['trace','壁の痕跡・革紐']],
 '009v':[['night','暗視'],['floor','灯を足元に置く']]
};
const shots={cave:[['007v','入口'],['008','接近通路'],['009v','広間'],['012v','湖への道']],
 lake:[['010','到着'],['011','最初の一輪'],['012','閉じた蕾'],['013','開花後']],
 return:[['015','波紋'],['010','湖面'],['006','街道'],['001','地上'],['002','宿']]};
export function action(s,k){
 const art=s.art;
 if(k==='night'||k==='floor'){art[k]=!art[k];art[k==='night'?'floor':'night']=false;if(k==='night')art.cover=0}
 else if(k==='torch'){art.torch=!art.torch;art.night=false}
 else if(k==='cover'){art.cover=art.cover?0:1;art.night=false}
 else if(k==='mossOff')s.mossOff=!s.mossOff;
 else if(['bone','trace','none'].includes(k))art.clues={bone:1,trace:2,none:0}[k];
 else {art.cue=k;art.repeat=(art.repeat||0)+1}
}
export function clock(s){
 if(s.minutes===null)return '+'+s.elapsed+'分';
 const t=s.minutes+s.elapsed;
 return (t>=1440?'翌日 ':'')+String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
}
const button=(key,value,label,on=false)=>`<button type="button" data-${key}="${value}" aria-pressed="${on}">${label}</button>`;
export function take(s,c,esc){
 if(c.chapter==='op')return '';
 const id=(s.pinnedMediaId||s.picture||c.mediaId||'').slice(7);
 let options=[...(cues[id]||[])];
 if(['007v','008','009v','012v'].includes(id))options.push(['cover','覆う'],['torch','松明']);
 if(['004','005','006','007v','008','009v','012v'].includes(id))options.push(['mossOff',s.mossOff?'光苔を戻す':'追加の光苔を消す']);
 const art=s.art;
 const active=k=>k==='mossOff'?s.mossOff:k==='none'?!art.clues:k==='bone'?art.clues===1:k==='trace'?art.clues===2:!!art[k]||art.cue===k;
 const choices=(shots[c.chapter]||[]).map(([v,t])=>button('shot',v,t,v===id)).join('');
 const acts=options.map(([k,t])=>button('art',k,t,active(k))).join('');
 const w=s.minutes===null?'':clock(s).split(' ').at(-1);
 const tools=`<details class="journal"><summary>作中 ${clock(s)}　·　記録</summary>
 <div class="log-body"><div>時刻はDMが指定。並行行動は最長の時間だけ加算。</div>
 <label>現在 <input type="time" id="fiction" value="${w}"></label>
 ${[-5,1,5,10,15].map(v=>button('mins',v,(v>0?'+':'')+v+'分')).join('')}
 <label><input type="checkbox" data-flag="signed" ${s.signed?'checked':''}> 塔と後払い契約</label>
 <textarea id="lognote" rows="3" placeholder="出発時刻・契約・光源・目撃者・生花と蕾・残った危険">${esc(s.notes)}</textarea>
 </div></details>`;
 const film=c.chapter==='return'?`<span>${({A:'直接目撃した範囲だけ描写',B:'退避した位置から再開',C:'回想は工房で',D:'過去の映像は卓外で'})[s.whaleLink]}</span>${button('finish','skip','面会なし・精算へ')}`:'';
 return `<div class="take">${tools}${film}${choices||acts?`<fieldset ${s.blackout?'disabled':''}>${choices?'<b>投影</b>'+choices:''}${acts?'<b>演出</b>'+acts:''}</fieldset>`:''}</div>`;
}
export function outcomes(s){
 return `<div class="take"><b>結果を記録</b>${['回避','撤退','異物除去','吐き出し','討伐','即死'].map(v=>button('result',v,v,s.wolfResult===v)).join('')}
 <label><input type="checkbox" data-flag="gem" ${s.gem?'checked':''}> 魔石を取得</label></div>`;
}
export function evidence(s){
 return `<div class="take"><label><input type="checkbox" data-flag="witness" ${s.witness?'checked':''}> PCが実際に鯨を目撃</label>
 <label><input type="checkbox" data-flag="gem" ${s.gem?'checked':''}> 魔石を取得</label>
 ${s.signed?'塔の報告契約を確認。':''} 売却に同意した分だけ。上映のみの知識は除外。</div>`;
}
export function gifts(s){
 const help={unknown:'依頼に使える花と譲ってよい余剰を確認。',none:'「わざわざ行ってくれたんだな。ありがとう」紙カードは任意。',paper:'依頼分は確保。余りなし、または譲渡なし。紙カードを渡す。',few:'余剰の数だけ花付きにし、残りは紙カード。',all:'各自に一輪を添えたカード。読む間を置く。'};
 return `<div class="gift"><div class="take"><b>贈れる花</b>${[['none','採集なし'],['paper','余剰なし'],['few','1〜3輪'],['all','4輪以上']].map(([k,v])=>button('flower',k,v,s.flower===k)).join('')}</div>${help[s.flower]}</div>`;
}
export function account(s){
 const t=totals(s);
 return `<div class="take"><label>合意済みの現物払い <input data-amount="goods" type="number" value="${s.goods}" min="0" step="0.01"></label>
 <label>前渡し <input data-amount="paid" type="number" value="${s.paid}" min="0" step="0.01"></label>GP
 <span>差し引き ${(t.paid+t.goods).toFixed(2)} GP　既払い経費の再控除なし</span></div>`;
}
