// Read test answers over the real DM surface; do not adjudicate a real table.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
 const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
 try {
  const ctx = await browser.newContext({viewport:{width:1024,height:600},reducedMotion:'reduce'});
  ctx.setDefaultTimeout(8000);
  const errors = [];
  ctx.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  const dm = await ctx.newPage();
  const click = sel => dm.locator(sel).first().click();
  await dm.goto(url+'/dm.html');
  const popup = ctx.waitForEvent('page');
  await click('#btnLaunchProj');
  const pl = await popup;
  await pl.setViewportSize({width:854,height:480});
  const plate = id => pl.locator('.img-layer.visible[src*="ST-'+id+'"]').waitFor();
  const shot = () => pl.evaluate(() => {
   const {imageRequest,...view}=JSON.parse(localStorage.ruosuen_e01_projector_state_v1);
   return view;
  });
  const actual = () => dm.evaluate(() => {
   const s=JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32);
   return [s.cueIndex,s.beatIndex,s.timerSec,s.elapsed,s.wolfHp,s.wolfRound,s.witness,s.flower,
           s.gem,s.settleGem,s.settleWhale,s.projectionHold];
  });
  const search = dm.locator('#qaSearch');
  for(const [chapter,media,ask,reject] of [
   ['cave','007v',[
    ['巨狼と戦わずに済むか？',/無料の先制攻撃を自動開始しない/],
    ['松明をつけたらばれる？',/入口の灯りだけで発覚しない.*原則一度、隠密DC12/],
    ['巨狼を助けた場合はどうなるか？',/動物使い.*DC13.*医術.*DC13.*友情や成功を約束しない/],
    ['魔石を吐いたあと追撃できる？',/リアクションが残れば30ft.*通常の移動リアクション15ft.*追撃だけでは買付額は変わらない/],
    ['救援はいつ来る？',/一人がHP0.*発動しない.*死亡.*全員戦闘不能/]
   ], ['松明を持ったら全員に自動で先制攻撃？']],
   ['lake','010',[
    ['空雪花を採らずに観察したらどうなるか？',/観測成果.*納品とは別.*発動は未決/],
    ['鏡で月光を反射',/反射した自然(?:の)?月光が十分.*光量・時間.*未決/],
    ['人工の光で開く？',/見るよう|よく見える.*普通の光は自然月光にならない/]
   ], ['松明だけで必ず空雪花が咲く？']],
   ['whale','010',[
    ['鯨を攻撃したり追跡したりできるか？',/実際の射程.*映像に合わせて戻さない/],
    ['質問する間タイマーを止めたい',/全員が決めたら早く終了.*罰を自動/],
    ['映画を見ないと失敗？',/上映しないことも失敗ではない/],
    ['Tasha’s Hideous Laughter',/空中に静止/],
   ], ['鯨に攻撃したら必ず命中する？']],
   ['return','016',[
    ['ラウルに会わない',/ベルは責めず.*工房を見せない.*Fin\.後/],
    ['依頼を達成せず帰ったらどうなるか？',/湖まで行かなかったなら.*花代0GP/],
    ['余った花を渡したくない',/残すと決めた花を取らない.*紙カード/]
   ], ['花がなくても報酬は絶対満額？']]
  ]) {
   await click('[data-jump-chap="'+chapter+'"]');
   if(chapter==='return') {
    // The current console serves the epilogue reference rail at the West Plaza,
    // not inside the workshop. Keep layout changes out of this text candidate.
    await click('[data-beat-select="1"]'); await click('[data-shot="016"]');
   }
   await plate(media);
   const before=await shot(), state=await actual();
   for(const [query, answer] of ask) {
    await search.fill(query);
    assert.equal(await dm.locator('.qa-count').innerText(),'1件',query);
    assert.match(await dm.locator('.qa-list .qa-a').innerText(),answer,query);
    assert.deepEqual(await actual(),state);
    assert.deepEqual(await shot(),before);
   }
   for(const query of reject) {
    await search.fill(query);
    assert.equal(await dm.locator('.qa-count').innerText(),'0件',query);
   }
   await search.press('Escape');
  }
  assert.doesNotMatch(await pl.locator('body').innerText(),/発動は未決|隠密DC12|花代0GP/);
  assert.deepEqual(errors,[]);
  console.log('PASS: 15 ordinary questions, four unsupported outcomes; decisions and PL view stayed unchanged');
 } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
