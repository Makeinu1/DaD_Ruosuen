// DM-only dialogue and decision aids; Playwright reads both real windows.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
 const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
 try {
  const c = await browser.newContext({viewport:{width:1024,height:600},reducedMotion:'reduce'});
  c.setDefaultTimeout(8000);
  const errors = [];
  c.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  const dm = await c.newPage();
  const click = selector => dm.locator(selector).first().click();
  await dm.goto(url+'/dm.html');
  const pop = c.waitForEvent('page');
  await click('#btnLaunchProj');
  const pl = await pop;
  await pl.setViewportSize({width:854,height:480});
  const plate = id => pl.locator('.img-layer.visible[src*="ST-'+id+'"]').waitFor();
  const projection = () => pl.evaluate(() => {
   const {imageRequest,...view}=JSON.parse(localStorage.ruosuen_e01_projector_state_v1);
   return view;
  });
  const state = () => dm.evaluate(() => {
   const s=JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32);
   return [s.cueIndex,s.beatIndex,s.elapsed,s.signed,s.gem,s.witness,s.paid];
  });
  await click('[data-jump-chap="town"]'); await plate('002');
  const initial = await projection(), ledger = await state();
  const input = dm.locator('#qaSearch');
  const cases = [
   ['タッカーは信用できるのか？', /何を買うか、何にいくら払うか/],
   ['ベルは一緒に来ないの？', /地下の詳しい道は、私には分からなくて.*同行しない/],
   ['一人10GPもらえる？', /一行分/],
   ['地図院に登録しなければいけない？', /入会は自由.*20GP.*紹介.*10GP/],
   ['地図を持っていなくても地下に入れる？', /道案内メモ.*作中で貸したことにはしない/],
   ['伽藍の塔に寄らず地下へ行ける？', /寄らずに出ても大丈夫.*現地で観察し発見/],
   ['夜目薬を買う', /完成品を切らしています.*100GP.*3時間/],
   ['地下で迷ったらどうなるか？', /最後に分かっていた地点.*戻る.*勝手に別の地点へ動かさない/],
   ['HOMEの最終便に間に合わなかったらどうなるか？', /夜十時.*運用は未決.*追加料金.*確定しない/],
   ['誰も依頼を受けない', /理由を聞く.*勝手に受注させない/]
  ];
  for (const [query, answer] of cases) {
   await input.fill(query);
   assert.equal(await dm.locator('.qa-count').innerText(), '1件', query);
   assert.match(await dm.locator('.qa-list .qa-a').innerText(),answer,query);
   assert.deepEqual(await projection(),initial);
   assert.deepEqual(await state(),ledger);
  }
  for (const query of ['タッカーを信用しないと進めない？','地図院に入らなかったら罰金？','最終便を逃したら必ず有料の臨時便？']) {
   await input.fill(query);
   assert.equal(await dm.locator('.qa-count').innerText(),'0件',query);
  }
  await input.press('Escape');
  await click('[data-beat-select="2"]');
  await click('#btnNext');
  await click('[data-route="west_plaza_day"]');
  await plate('029'); // No registration or tower visit required.
  await click('[data-jump-chap="road"]'); await plate('005');
  assert.doesNotMatch(await pl.locator('body').innerText(), /DM：|運用は未決|入会は自由|台詞/);
  assert.deepEqual(errors,[]);
  console.log('PASS: 10 ordinary questions and 3 unsupported variants; DM ledger / PL unchanged, direct optional-free departure works');
 } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
