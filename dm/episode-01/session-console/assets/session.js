// E01 session policy. Only the selected painting and its visible effects reach the projector.
export function fresh(){
 return {trail:[],rolls:{},workshopStep:'door',skippedVisit:false,minutes:null,elapsed:0,art:{},picture:'',witness:false,gem:false,flower:'unknown',
  paid:0,goods:0,notes:'',wolfResult:'',signed:false,reported:false,latePickup:false,
  projectionHold:false,screened:'',scattered:false,displayBloom:false,
  settleBell:0,settleRoute:0,settleColony:0,settleWhale:0,settleGem:0};
}
const towns=[['inn','酒場（モグラの寝床）'],['map_hall','王立地図院'],['garland_tower','伽藍の塔'],['market','年末市場'],['church','星路教会']];
export function arrange(op,main,state){
 op.forEach((c,i)=>{
  c.bgm=i===0?'waltz':i<7?'theme':'plaza';
  if(i>=2&&i<=5){
   const pc=state.party[i-2];
   c.guide=`${pc.name||'冒険者 '+(i-1)}のプレイヤーに聞く。話し終わるまで、次の人に移らない。`;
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
  '何を探すか聞く。魔法の品はポーション類のみ。夜目薬（100GP、暗視60ft・3時間）は完成品の在庫なし。']),
  town('church','028','星路教会','mob_citizen',[
  '目で線を追い、奥も調べたときに、後陣の星図の漆喰が剥がれていると伝える。',
  '足を止めた理由を尋ねる。由来や失われた星路の行き先は断定しない。']));
 for(const c of main){
  if(c.chapter==='town'){
   c.bgm='plaza';
   c.beats.at(-1).choices=[{targetCueId:'west_plaza_day',label:'地下へ出発',primary:true},
    ...towns.filter(([id])=>id!==c.cueId||id==='inn').map(([targetCueId,label])=>({targetCueId,label}))];
  }
  if((c.chapter==='home'&&!['E01-ST-003','E01-ST-029'].includes(c.mediaId))||c.chapter==='road')c.bgm='underfield';
  if(c.chapter==='cave'){c.bgm='dungeon';c.mediaId='E01-ST-007v';c.title='洞窟　灯りと隊列';}
  if(c.chapter==='lake'){
   Object.assign(c,{title:'地底湖　白い花を探す',kind:'image',mediaId:'E01-ST-010',bgm:'underfield',guide:'紙地図は使わず「次へ」で湖の絵を送る。探索先が変わったら、該当する絵を直接選ぶ。'});
   c.beats=[
    ['岸に着く（L0）','「さて、どこから花を探しますか？」　最初は花探しに集中させるため、010ではまだ青い石を反応させない。'],
    ['A　最初の一輪・B初回','Bの閉蕾（011a）で違和感を置き、Aの単輪（011b）で月光の一輪→青い石の第1の想い→PCが石を月光にかざして銀白に目覚めさせる。蕾へかざす発想はPCに委ねる。'],
    ['B再訪・月光移動（裏安全弁）','石を持たない一行や発想が出ない場合の自然開花ルート。光が右岸寄りへずれたら010b、B再訪で011（1輪開花）。'],
    ['C　採集・L3→L4','青い石の銀白光や鏡・盾反射（または012→012b→013自然開花）で開花。Cへ進んだら採集できる十輪ほどの群れ（011c）。生花と蕾を区別して記録。'],
    ['W　水面の異変','011cから既存010（湖全景）へ戻し2秒無音→水鏡の満月・第2の想い・グロム暗視120ft・三つ巴→投擲/安全弁→水面の輪と影。距離と退路を伝え20秒へ。']
   ].map(([title,line])=>({title,points:[line]}));
  }
  if(c.chapter==='epilogue'){c.bgm='theme';c.cueId='workshop'}
 }
 main.splice(-1,0,{
  chapter:'return',sceneId:'lake',cueId:'return',mode:'roleplay',group:'帰還',title:'静寂から街へ',
  kind:'blackout',mediaId:null,bgm:'silent',seNote:'',guide:'現在地を優先',portraitChoices:['bell','mob_explorer'],
  beats:[
   {title:'最後の自由行動',points:['2〜5秒、発言があればそちらを優先。実際に見えている情景を一言だけ伝え、「さて、どうしますか？」','散布があり、安全に拾えるものは判定不要。採集した生花・蕾とは別に記録。','帰ると決めたら、経路、目撃者、負傷と未解決の危険を確認。']},
   {title:'帰り道を選ぶ',points:['「ここまで通った道を戻りますか？」既知の安全な道なら短く。危険が残っていれば先に扱う。']},
   {title:'HOME地上出口でベルに会う',points:['時計から顔を上げたベルが「お帰りなさい！」。返事を待つ。生花を見せたときだけ「……空雪花！　採れたんですね！」。タッカーはここには出さない。','「ラウルさんのところ、一緒に行きませんか？」。花なしでも誘える。会わない場合は「面会なし」を選ぶ。'],cast:{id:'bell',position:'right',label:'ベルを右に出す'}}
  ]});
 return [...op,...main];
}
export const noDelivery = s => ["none","kept"].includes(s.flower);
// An explicitly covered question takes precedence over a mention in another
// answer. Keep broad keyword matches, but don't guess at negated statements.
export function findQuestions(items, query) {
 const normalize = value => value.normalize("NFKC").toLowerCase().trim();
 const phrase = value => normalize(value).replace(/\s+/g, "").replace(/\?+$/, "");
 const key = phrase(query);
 if (key) {
  const exact = items.filter(item => phrase(item.q) === key ||
    item.aliases?.some(alias => phrase(alias) === key));
  if (exact.length) return exact;
 }
 const word = normalize(query);
 return items.filter(item => normalize(item.q).includes(word) || normalize(item.a).includes(word));
}
export function bellAmounts(s) {
 if (noDelivery(s)) return [0];
 if (s.flower==="partial") return [0,5];
 if (s.flower==="unknown") return s.guided && !s.settleBell ? [0] : [0,5,10];
 return [0,10];
}
export const wolfStonePrice=0;
export function totals(s){
 const bell=bellAmounts(s).includes(s.settleBell)?s.settleBell:0;
 const buy=s.settleRoute+s.settleColony+(s.witness?s.settleWhale:0);
 const goods=Math.min(buy,s.goods),paid=Math.min(bell+buy-goods,s.paid);
 // The blue stone is priceless and non-sellable; never add settleGem to cash totals.
 const gross=bell+buy;
 return {gross,sum:gross-goods-paid,goods,paid};
}
const cues={
 '012':[['moon','岩の影の変化を説明']],
 '003':[['weight','釣合錘（描写のみ）'],['fuel','炉にくべる（描写のみ）']], '023':[['ship','汽笛で通過を描写']],
 '004':[['lift','昇降床を戻す（音と描写のみ）']], '027':[['cloth','棚に布を掛ける（音と描写のみ）']],
 '008':[['none','発見前'],['bone','骨と抜け毛'],['trace','壁の痕跡・革紐'],['alcove','Z2 伏線窪み'],['night','暗視']],
 '009v':[['wolf','巨狼を見せる／隠す'],['night','暗視'],['floor','灯を足元に置く']]
};
const shots={cave:[['007v','入口'],['008','接近通路'],['009v','広間（狼は発見後に表示）'],['012v','湖への道']],
 lake:[['010','① 到着（L0）'],['011a','② 閉蕾（B初）'],['011b','③ 単輪（A）'],['010b','④ 月光移動'],['011','⑤ 開花（B再訪）'],['012','⑥ 閉蕾（L3）'],['012b','⑦ 月光の縁'],['013','⑧ 開花後（L4）'],['011c','⑨ 十輪ほどの群生（C）']],
 return:[['015','散布が見える → 花びら'],['010','湖面'],['006','帰還 → 街道'],['016','HOME地上出口（西の広場・夜）']]};
export function nextLakeShot(picture){
 const index=shots.lake.findIndex(([id])=>'E01-ST-'+id===picture);
 return index<0?null:shots.lake[index+1]||null;
}
export function action(s,k){
 const art=s.art;
 if(['night','floor','torch','cover'].includes(k)){
  const on=!art[k];
  const restore=k==='cover'&&!on?art.beforeCover:null;
  art.beforeCover=k==='cover'&&on?(art.torch?'torch':art.floor?'floor':null):null;
  Object.assign(art,{night:false,floor:false,torch:false,cover:0});
  if(on)art[k]=true;
  else if(restore==='floor'||restore==='torch')art[restore]=true;
 }
 else if(k==='wolf')art.wolf=!art.wolf;
 else if(k==='mossOff')s.mossOff=!s.mossOff;
 else if(['bone','trace','alcove','none'].includes(k))art.clues={bone:1,trace:2,alcove:3,none:0}[k];
 else {art.cue=k;art.repeat=(art.repeat||0)+1}
}
export function clock(s){
 if(s.minutes===null)return '+'+s.elapsed+'分';
 const t=s.minutes+s.elapsed;
 return (t>=1440?'翌日 ':'')+String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
}
const button=(key,value,label,on=false)=>`<button type="button" data-${key}="${value}" aria-pressed="${on}">${label}</button>`;
// Looking ahead in the DM's notes must not move the party away from the shore.
export function atReturnLake(s,c){
 return c.chapter==='return'&&!['E01-ST-006','E01-ST-004','E01-ST-024','E01-ST-029','E01-ST-016'].includes(s.picture);
}
// Leaving the lake doesn't by itself establish scattering; 015 is an explicit DM choice.
export function returnShotAllowed(s, shot){
 if(shot==='015')return s.returnOrigin==='whale'&&['A','B'].includes(s.whaleLink);
 if(shot==='010')return ['lake','whale'].includes(s.returnOrigin);
 return true;
}
export function take(s,c,esc){
 if(c.chapter==='op')return '';
 const id=(s.pinnedMediaId||s.picture||c.mediaId||'').slice(7);
 let options=[...(cues[id]||[])];
 if(['007v','008','009v','012v'].includes(id))options.push(['cover',s.art.cover?'灯を戻す':'灯を覆う'],['torch','松明']);
 if(['007v','008','009v','012v'].includes(id))options.push(['mossOff',s.mossOff?'光苔を戻す':'追加の光苔を消す']);
 const art=s.art;
 const active=k=>k==='mossOff'?s.mossOff:k==='none'?!art.clues:k==='bone'?art.clues===1:k==='trace'?art.clues===2:k==='alcove'?art.clues===3:!!art[k]||art.cue===k;
 const home=[];
 const tower=c.cueId==='garland_tower'&&!s.pinnedMediaId?[['021','伽藍の塔'],['tower-flower-sketch','空雪花スケッチ']]:[];
 const atShore=atReturnLake(s,c);
 const shoreCard=atShore&&!s.beatIndex;
 const rescuing=c.chapter==='cave' && s.rescue?.phase && s.rescue.phase!=='done';
 const shortcut = c.chapter==='return' && s.guided && !atShore
    ? [['006','街道'],['004','ゲート'],['024','乗り場'],['016','西広場・夜'],['029','西広場・昼']]
    : shots[c.chapter];
 const choices=(rescuing?[]:shortcut||(home.length?home:tower))
  .filter(([v])=>c.chapter!=='return'||returnShotAllowed(s,v))
  .filter(([v])=>!shoreCard||v!=='016')
  .map(([v,t])=>button('shot',v,atShore&&v==='016'?'帰還 → 西の広場・夜':t,v===id)).join('');
 if(s.pinnedMediaId||c.chapter==='whale'||rescuing)options=[];
 if(s.rescue?.phase==='done')options=options.filter(([action])=>action!=='wolf');
 const acts=options.map(([k,t])=>button('art',k,t,active(k))).join('');
 const w=s.minutes===null?'':clock(s).split(' ').at(-1);
 const tools=`<details class="journal"><summary>作中 ${clock(s)}　·　記録</summary>
 <div class="log-body"><div>時刻はDMが指定。並行行動は最長の時間だけ加算。</div>
 <label>現在 <input type="time" id="fiction" value="${w}"></label>
 ${[-5,1,5,10,15].map(v=>button('mins',v,(v>0?'+':'')+v+'分')).join('')}
 <label><input type="checkbox" data-flag="signed" ${s.signed?'checked':''}> 塔と観測報告の約束</label>
 ${['whale','return','epilogue'].includes(c.chapter) ? `<label><input type="checkbox" data-flag="scattered" ${s.scattered?'checked':''}> 今回、実際に散布が起きた</label>
 <span>映像　${s.screened ? "上映済み（"+esc(s.screened)+"）" : "未上映"} ／ PCの目撃と売却は精算で確認。</span>` : ""}
 <textarea id="lognote" rows="3" placeholder="出発時刻・契約・光源・目撃者・生花と蕾・残った危険">${esc(s.notes)}</textarea>
 <details class="reply"><summary>判断に迷ったら　·　救援からPC同士の対立まで</summary>
 <ul>
 <li>巨狼戦で全員が戦闘不能、または初めて死亡したら「戦闘」の4席を確認。複数死亡・1分超・蘇生辞退は搬送。</li>
 <li>自力撤退は広間Cを出て通路Bで攻撃をやめたら原則追跡終了。消耗を維持。</li>
 <li>反射や健全な蕾の移動、本物の月光を宿した青い石でも、自然の月光が十分なら開く。普通の灯りは不可。損傷は実際の範囲だけ。</li>
 <li>未採集でも相談が落ち着いたらDMが異変へ。休憩で鯨は消えない。最終便に遅れたら二人が迎えに来る。</li>
 <li>鯨への干渉は射程・効果を通常処理。上映と、実際の目撃・散布・売却は別に確認。</li>
 <li>依頼は個別に断れる。虚偽は発覚時だけ反応。前渡し分は合意に沿って精算。</li>
 <li>対立時は確定前に卓外で相談。対人判定でPCの意思を強制しない。分割は同意があり進行が成立する時だけ。</li>
 </ul></details>
 </div></details>`;
 const film=c.chapter==='return'?`${s.returnOrigin!=='whale'?'':`<span>${({A:'直接目撃した範囲だけ描写',B:'退避した位置から再開',C:'回想は工房で任意',D:'Fin.後に希望者だけ鑑賞'})[s.whaleLink]}</span>`}${shoreCard?'':button('finish','skip',atShore?'帰還 → 面会なし・精算':'面会なし・精算へ')}`:'';
 const pickup=c.chapter==='return' && (id==='024'||(!s.guided&&id==='006')) && !s.pinnedMediaId?
   `<button type="button" id="latePickup" aria-pressed="${s.latePickup}">${s.latePickup?'迎えを取り消す':'22時の便を逃した → 二人の迎え'}</button>`:'';
 const delivered=c.chapter==='return' && id==='016' && s.beatIndex===2 && !s.pinnedMediaId && !s.blackout;
 return `<div class="take">${tools}${film}${choices||acts?`<fieldset ${s.blackout?'disabled':''}>${choices?'<b>投影</b>'+choices:''}${pickup}${acts?'<b>'+(id==='008'?'調査・照明':'演出')+'</b>'+acts:''}</fieldset>`:''}</div>${delivered?gifts(s):""}`;
}
export function outcomes(s){
 const fallen = s.wolfHp === 0;
 const result = ['即死','討伐'].includes(s.wolfResult) ? '・'+s.wolfResult : '';
 const results = s.wolfRelentlessUsed ? ['吐き出し','討伐','即死'] : ['回避','撤退','異物除去','吐き出し','討伐','即死'];
 const edit = !fallen && !s.wolfRelentlessUsed ? '' : s.caveTab !== 'combat' && s.wolfHistory?.length
   ? '<button type="button" id="btnWolfUndo">↩ 直前の操作を戻す</button>' : '訂正は戦闘欄の「戻す」から。';
 return `<div class="take"><b id="wolfOutcome" tabindex="-1">${fallen ? '巨狼 HP0'+result : '結果を記録'}</b>${fallen ? '' : results.map(v=>button('result',v,({異物除去:'異物除去（非戦闘）',吐き出し:'吐き出し（戦闘・HP1）'})[v]||v,s.wolfResult===v)).join('')}${edit}
 <label><input type="checkbox" data-flag="gem" ${s.gem?'checked':''}> 青い石を取得（売却不可）</label></div>`;
}
export function evidence(s){
 return `<div class="take"><label><input type="checkbox" data-flag="witness" ${s.witness?'checked':''}> PCが実際に鯨を目撃</label>
 <label><input type="checkbox" data-flag="gem" ${s.gem?'checked':''}> 青い石を取得（値がつけられない・売却不可）</label>
 ${s.signed?`<label><input type="checkbox" data-flag="reported" ${s.reported?'checked':''}> 塔に正直に報告済み</label>${s.latePickup?'翌朝でも履行。':''}未発見も報告可。`:''} 売却に同意した分だけ。上映のみの知識は除外。
 ${s.gem?'青い石は値がつけられない特別な品のため精算の売却対象外（返還・保持・湖での処遇はメモ欄に記録）。':''}</div>`;
}
export function gifts(s){
 const help={unknown:'使える生花と、譲る余剰を一行に確認。蕾・散布体だけなら通常0GP。',none:'花なし・0GP。紙カードは任意。',kept:'手元に残す・0GP。前渡しがあれば返還方法を相談。',partial:'少量・5GP。花便りに優先し、カードは紙で。',paper:'十分・10GP。余剰なし、または譲渡なし。紙カードで。',few:'十分・10GP。余剰の数だけ花付き、残りは紙カード。',all:'十分・10GP。各自に一輪を添えたカード。'};
 const delegated=s.skippedVisit && ['partial','paper','few','all'].includes(s.flower);
 return `<div class="gift" role="group" aria-label="花の受け渡し" tabindex="-1"><div class="take"><b>花の受け渡し</b>${[['none','花なし'],['kept','渡さない'],['partial','少量を渡す'],['paper','十分・余剰なし'],['few','余剰1〜3輪'],['all','余剰4輪以上']].map(([k,v])=>button('flower',k,v,s.flower===k)).join('')}</div>${delegated?'ベルに預けたら「お花は私からしっかりお届けしておきますね！」':s.skippedVisit?'実際にベルに渡した分だけ。面会なしでも精算可。':help[s.flower]}</div>`;
}
export function account(s){
 const t=totals(s);
 return `<div class="take"><label>合意済みの現物払い <input data-amount="goods" type="number" value="${s.goods}" min="0" step="0.01"></label>
 <label>前渡し <input data-amount="paid" type="number" value="${s.paid}" min="0" step="0.01"></label>GP
 <span>差し引き ${(t.paid+t.goods).toFixed(2)} GP　既払い経費の再控除なし</span></div>`;
}

// Optional lines for the DM. Nothing in this section is sent to the audience.
export function voice(s,c){
 const id=(s.picture||c.mediaId||'').slice(7);
 if(s.blackout||s.pinnedMediaId||c.chapter==='op'||c.chapter==='epilogue')return null;
 if(c.chapter==='whale')return s.beatIndex===0?['一行へ','「どうしますか？」','距離と退路を伝え、低空接近で一度だけ20秒。質問中は止める。']:null;
 if(c.chapter==='return'){
  if(id==='024' && s.latePickup)return ['ベル','「あっ、皆さん！　よかった、会えました！」','タッカーと一緒に迎えに来た。その夜のうちに地上へ。'];
  if(id==='024')return ['語り','「見覚えのあるリフトの扉があります」','乗り込むかを確認。最終便は22時。'];
  if(id==='004')return ['一行へ','「ここから、そのまま地上へ戻りますか？」','復路の再徴収なし。'];
  if(id==='029')return ['一行へ','「地上で、まずどこへ向かいますか？」','ベルとの合流を決めつけない。'];
  if(id==='016' && s.latePickup)return ['ベル','「ここまで来たら、もう地上です。少し休んで行きませんか？」','二人は夜間便で一緒に戻ってきた。塔への正直な報告は翌朝でもよい。'];
  if(s.beatIndex===2 && id!=='016')return ['投影','「HOME地上出口（西の広場・夜）」を選ぶとベルを出せます。','時刻に合わなければ口頭で。'];
  if(s.beatIndex===2)return ['ベル','「あっ、皆さん！　お帰りなさい！」','扉が開き、時計から顔を上げる。返事を待ち、花は見せてもらってから。'];
  if(s.beatIndex>0)return ['一行へ','「ここまで通った道を戻りますか？」',s.wolfResult?'往路の巨狼　'+s.wolfResult+'。帰路の安全を確認。':'残る危険を先に解決。安全な既知の道なら短く。'];
  return ['自由行動','「さて、どうしますか？」','発言を待ち、今いる場所から。映像を見ただけでは目撃にしない。'];
 }
 if(c.chapter==='cave' && (s.wolfResult || s.rescue?.phase))return null;
 if(c.chapter==='cave' && s.caveTab==='combat')return ['巨狼戦','「誰から動きますか？」','移動・救助・死亡セーヴは通常どおり。撤退は通路Bまで。'];
 if(c.cueId==='inn')return [
  ['ベル','「花便りに使えるくらい、持ち帰っていただけませんか？」','報酬は一行全体の額。引き受ける理由を一人ずつ聞く。'],
  ['タッカー','「十枚か。四人で地下へ潜るには少々厳しいねえ」','追加の買付は選べる。経路と群生を別々に相談。'],
  ['一行へ','「出発する前に、寄っておきたいところはありますか？」','紙の街地図で宿と西広場の大昇降機を指す。選んだ先だけ映す。']
 ][s.beatIndex];
 const lines={
  '019':['地図院','「この先を、地図の上でたどってみましょうか」','地図の所持と利用権を分ける。登録を強制しない。'],
  '021':['語り','机の上に標本。顔を上げると、吹き抜けのずっと上まで灯が続いています。','閲覧は1組5GPか報告の約束。標本・記録や「空雪花スケッチ」は見せるだけ。'],
  'tower-flower-sketch':['伽藍の塔　閲覧スケッチ','乳白色の二重の星形に金色の花芯、幅広くぎざぎざした葉。','文字や閉蕾・月光条件は描かれていない。書き写し・質問は自由。'],
  '027':['年末市場の客','「おい、チョーク白しかねえのか？　赤もくれよ」','気にしたら「白は前の連中の印と混ざってわけわかんなくなるんだ」。'],
  '028':['語り','床の真鍮の線が、祭壇の手前でふつりと途切れています。','足を止めた理由を聞く。祈りが始まるなら、灯を揃える。'],
  '004':['一行へ','「昇降機を降りると、道は二手です。どちらへ進みますか？」','携行図（改訂04・GATE 1）を卓へ。隊列・光源・暗視を確認し、「作中」に出発時刻を記録。'],
  '005':['語り','荷車の車輪が光苔の縁をかすめます。向こうから、年の瀬の帰り客です。','GATEからの最初の区間。一人にD100を渡す。'],
  '006':['語り','すれ違う人も、ひとつ先の灯りも、ずいぶん遠くなりました。','地図を開いてもらう。近道の目印は尋ねられた分だけ。'],
  '007v':['一行へ','「このままの灯りと並びで、中へ入りますか？」','奥の様子は警戒や探索に応じて。'],
  '008':s.art.clues===2?['語り','壁に残る痕のそばに、革紐が引っかかっています。','何を確かめたいかを聞く。']:s.art.clues===1?
   ['語り','濃い獣の臭い。噛み砕かれた骨に、太い灰色の毛が絡んでいます。','耳を澄ませたら「奥の息遣い」。壁の痕跡は捜査か自然 DC12。']:
   ['一行へ','「先頭の人は、何に気をつけて進みますか？」','素通りなら情報を増やさない。'],
  '009v':['一行へ','「岩柱の向こうを、どうやって確かめますか？」','卓上で位置を確認。気づかれたら隠密通過は不可。威嚇・餌・会話・撤退も選べる。'],
  '012v':['語り','水の落ちる音が、今までよりもずっと長く響きます。','一度、話すのをやめる。奥へ進んだら湖へ。'],
  '010':['語り','水面に、細い光の道が一本、伸びています。','紙地図なし。どこへ向かうか聞いてから、調べた場所だけを投影差分で映す。'],
  '011a':['語り','平たい岩の向こう側にも草がまとまって生えています。まだ薄暗く、白い花は見当たりません。','「枯れ草？」の違和感を先に作る。近くで見れば同じ葉と閉じた蕾。'],
  '011b':['語り','水際の岩のそばに、淡く照らされた小さな白い花が一輪あります。','「たくさん咲いている」という話との違和感を待つ。判定不要、摘んでもよい。'],
  '011':['語り','平たい岩のそばに、白い花が一輪見えます。','011aと同一構図。「さっきは確かになかった」という反応を待ち、原因は先出ししない。'],
  '010b':['比較','天井の裂け目から差す月光と水面の反射が、少しずつ右の岸辺側へ移っています。','違いを考える任意判定（自然/捜査/知覚 DC10案）や比較のヒントに。'],
  '011c':['語り','さらに光が届いた岸の一角に、いくつもの白い花が開いています。','手の届く若齢十輪ほど（お便り用＋自分たちの分に余裕あり）。普通の採集は自動成功。生花と蕾・余剰を分けて記録。'],
  '012':s.art.cue==='moon'?['比較','「さっきと、何か違うところはありますか？」','待機や調査で時間が経った分だけ。開く時機はDMが決める。']:['語り','平たい岩のそばにも、同じ形の葉と閉じた蕾があります。','比較に時間をかけたら影の変化を返す。まだ開花は映さない。'],
  '012b':['語り','岸辺の岩に落ちていた影が移り、月光の縁が閉じた蕾の左縁にそっと触れます。','ひと呼吸置いてから013（開花後）へ切り替える。'],
  '013':['間をとる','……','気づくまで待つ。必要なら「さっき見た、あの平たい岩です」。']
 };
 return lines[id];
}

function workshopSteps(s){
 const steps=[['door','扉','look']];
 if(noDelivery(s)){
  steps.push(['empty','話を聞く','listen']);
 }else if(!s.guided || s.flower!=='unknown')steps.push(['receive','花を渡す','thank']);
 return [...steps,['story','昔の話','listen'],['write','製本の手元','fold'],['gift','手渡し','give']];
}
export function validateWorkshopStep(s){
 if(!workshopSteps(s).some(([key])=>key===s.workshopStep)){
  s.workshopStep='door';
  s.art={};
 }
}
export function nextWork(s){
 const steps=workshopSteps(s);
 return steps[steps.findIndex(([key])=>key===s.workshopStep)+1];
}
export function workshop(s){
 const empty=noDelivery(s),page=s.workshopStep;
 const steps=workshopSteps(s);
 const i=Math.max(0,steps.findIndex(([id])=>id===page));
 const move=([key,label,gesture])=>`<button type="button" data-work="${key}" data-gesture="${gesture}" aria-pressed="${key===page}" ${s.blackout?'disabled':''}>${label}</button>`;
 const words={
  door:['工房の扉','「おや、ベル。今日は何か届く予定だったかな？」',empty?'花を受け取ったことにしない。ベルから事情を伝える。':'ベル「今日は、お手紙じゃないんです！」　ここで待つ。誰が何を渡すかは一行が決める。'],
  empty:['ラウル',s.flower==='none'?'「今年は花なしだな。まあ、手紙は送れるさ」':'「そうか。……話を聞かせてくれて、ありがとう」','渡さなかった花は使わない。'],
  receive:s.flower==='partial'?['ラウル','「おっ、ちゃんと届けてくれたのか。ありがとうな」','花便りに優先。余剰なしなら紙のカード。']:['ラウル','「……空雪花？」','花をしばらく眺めて、顔を上げる。「今年は花なしで送るつもりだったんだが……参ったな。ありがとう」'],
  story:['ラウル','「昔、あの湖でね。仲間と一緒に、白い花びらが空に舞い上がるのを見たんだ」','「まるで、空に向かって雪が降っているみたいだったよ」　ここで黙って反応を待つ。'],
  write:['ラウル','「……そうだ。ちょっと待っていてくれるかい？」','厚紙を切る様子を語り、作中の約15分を短く描写。依頼分と手元に残す花は使わない。'],
  gift:['ラウル','「いつもは、昔の仲間に送るんだがね。今年は君たちにも」','カードを手渡し、読み終わるのを待つ。ラウル「よいお年を」　ベル「また、お会いしましょうね！」　卓が望めば精算前に一言だけ。「モグラの寝床の同じ卓に、今度は人数分の湯気の立つスープが並びます」']
 };
 const [who,line,note]=words[steps[i][0]];
 const detail=page==='story'?`<details class="reply"><summary>PCから鯨の話題が出たときだけ</summary>
 ${s.witness?'「……おや。君たちも、あの鯨を見たのかい？」':'目撃したとは決めつけない。'}
 「年渡の鯨というんだ。あれを見た一行には、翌年、幸運が訪れると言われていてね」</details>`:
 page==='receive'?'宛名入りの封筒を見せる。「昔、一緒に潜っていた連中にね。毎年、この花を添えて手紙を送っているんだ」':'';
 return `<div class="work-nav">${steps.map(a=>move(a)).join('')}</div>
 <div class="reading"><b>${who}</b><p>${line}</p>${note}</div>${detail}`;
}

// A cue describes the *next deliberate press*, never an inferred PC decision.
// Both the dock and the keyboard use this plan. Branches stay on the existing
// controls so their confirmation, projection, clock and undo rules still apply.
export function playbackStep(s, c, study = false) {
 if (!s.guided || s.blackout || s.manualBlackout || s.projectionHold || s.skippedVisit) return null;
 const step = (action, label, hint, value) => ({action, label, hint, value});
 if (s.pinnedMediaId) return step('unpin','元の場面に戻る','差し込み中・進行はそのまま');
 const image = (s.picture || c.mediaId || '').replace(/^E01-ST-/,'');
 if (c.chapter === 'town') {
  if (c.cueId === 'garland_tower') {
   if (image === 'tower-flower-sketch') return step('shot','塔の絵に戻す','スケッチをしまう','021');
   if (!s.beatIndex && !study) return step('study','合意したので標本を映す','閲覧料または報告に合意した時だけ');
   if (study && !s.signed) return step('route','行き先を選ぶ','報告の約束は台本の上で記録');
  }
  const next = c.beats[s.beatIndex + 1];
  if (next) return step('beat', next.title.split('（')[0], '返事を待って次の台本へ', s.beatIndex + 1);
 }
 if (c.chapter === 'cave' && (s.caveTab !== 'combat' || s.wolfResult)) {
  if (image === '007v') return step('shot','接近通路へ','灯りと隊列を確認したら','008');
  if (image === '008') return step('shot','角を回って広間へ','調査は上の「調査・照明」から','009v');
  if (image === '009v' && !s.art.wolf && !s.wolfResult)
   return step('wolf','発見した巨狼を映す','一行が姿を捉えた時だけ');
  if (image === '009v') return step('shot','通れることを確認 → 湖への道','戦闘や交渉が続く間は進めない','012v');
 }
 if (c.chapter === 'lake') {
  if (s.beatIndex === 4) return step('whale','低空接近へ','位置と退路を伝えたら・時計はまだ開始しない');
  if (image === '011c') return step('beat','湖の全景へ → 水面の異変','採集や相談が一段落したら',4);
 }
 if (c.chapter === 'return') {
  if (image === '006') return step('shot','ゲートに戻る','既知の帰路は再抽選なし','004');
  if (image === '004') return step('shot','リフト乗り場へ','街へ戻ると決まったら','024');
  if (image === '024') {
   if (!s.latePickup && s.minutes !== null && s.minutes+s.elapsed > 22*60)
    return step('checkLift','最終便を確認する','作中22時を過ぎています。迎えと到着先を選ぶ');
   return step('shot',s.latePickup?'二人と夜の地上へ':'通常便で西の広場へ','夜に帰着・昼の帰還は「西広場・昼」','016');
  }
 }
 if (c.chapter === 'epilogue' && !s.beatIndex && s.workshopStep === 'door' && s.flower === 'unknown')
  return step('flowers','花の受け渡しを選ぶ','実際に渡す分だけ確認');
 return null;
}
