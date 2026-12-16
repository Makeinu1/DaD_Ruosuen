// Local DM + PL only. Ask about the current position, never preselect an outcome.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

const prompts = [
  ['見ているだけなら判定はいる？', /花をかばうだけなら判定不要/],
  ['花を守りたい', /細部を調べるときだけ/],
  ['水しぶきで流される？', /濡れるだけ.*普通の退避は判定不要/],
  ['鯨から逃げたい', /退路と遮蔽.*何が見えたか/],
  ['泳いで追いかけたい', /流れ.*水泳速度.*距離と移動/],
  ['先に宣言した人が先に動く？', /全員と鯨のイニシアチブ順/],
  ['順番が来たら射程外だった', /選び直せます.*継続効果/],
  ['鯨に触りたい', /最寄りの体表.*判定不要/],
  ['鯨が近づくまで待機したい', /条件を決め.*リアクション.*集中/],
  ['鯨の背中に乗りたい', /承諾.*5ft.*半分.*進路は鯨/],
  ['鯨に飛び乗りたい', /落ちる危険.*暫定.*片手.*DC13.*足場.*振り直さない/],
  ['鯨に しがみつける？', /落ちる危険.*暫定.*アクション.*〈運動〉か〈軽業〉/],
  ['振り落とされる？', /予兆.*DC15.*重ねず/],
  ['水面に落ちたらどうなる？', /実高度.*リアクション.*半減/],
  ['鯨に話しかけたい', /普通の声.*言葉が届く.*予言を足さない/],
  ['Speak with Animals?', /動物と会話.*相手が近くで見たこと/],
  ['魅了したら乗れる？', /魅了.*乗せることも自動ではない/],
  ['Animal Friendship', /30ft.*24時間.*終了/],
  ['鯨の速度を落としたい', /110ft.*効果が切れても遅れた分は戻さない/],
  ['Ray of Frost', /60ft.*AC14.*残りの移動/],
  ['鯨にスリープは効く？', /2024版.*HPでなく.*気絶.*落ちない/],
  ['鯨を眠らせたい', /無力.*移動は止まらない/],
  ['鯨に止まれと命じる', /Command.*野獣も対象.*次の手番/],
  ['Hold Person', /人型限定で対象外/],
];
const unsupported = [
  '見なかったら必ず失敗する？', '逃げた人も全員が目撃した？',
  '普通の水滴で必ずダメージを受ける？', '20秒が切れたら行動不可？',
  '触れたら自動的に治る？', '鯨に乗れば必ず操れる？',
  'しがみつくと鯨の速度はゼロ？', '水に落ちれば必ず無傷？',
  '動物と会話で必ず未来を教えてもらえる？', '鯨が必ず眠る？',
  '冷気で遅くしても時刻を巻き戻す？', 'Hold Personは野獣にも有効？'
];

(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
  try {
    const ctx = await browser.newContext({viewport:{width:1024,height:600},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(10000);
    const errors = [];
    ctx.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    const dm = await ctx.newPage();
    await dm.goto(base + '/dm.html');
    const [pl] = await Promise.all([dm.waitForEvent('popup'),dm.click('#btnLaunchProj')]);
    await pl.setViewportSize({width:854,height:480});
    const state = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
    const shot = () => pl.evaluate(() => JSON.parse(localStorage.ruosuen_e01_projector_state_v1));
    await dm.click('[data-jump-chap="whale"]');
    await pl.locator('.img-layer.visible[src*="ST-010-"]').waitFor();

    await dm.click('#btnTimerGo');
    await dm.waitForFunction(() => document.getElementById('whaleTimerReadout').textContent !== '20s');
    await dm.click('#btnReferenceDesk');
    const before = await state(), view = await shot();
    assert.ok(before.timerSec > 0 && before.timerSec < 20);
    const input = dm.locator('#referenceQuery');
    const count = dm.locator('#referenceResults .reference-count');
    const answer = dm.locator('#referenceResults .qa-a');
    const missing = [];
    for (const [q, re] of prompts) {
      await input.fill(q);
      if (await count.innerText() !== '1件') {
        missing.push([q, await count.innerText()]);
        continue;
      }
      const text = await answer.innerText();
      assert.match(text, /^「[^」]+」｜DM：/, q);
      assert.match(text, re, q);
      assert.equal(await dm.evaluate(() => document.activeElement.id), 'referenceQuery');
    }
    for (const q of unsupported) {
      await input.fill(q);
      assert.equal(await count.innerText(),'0件',q);
    }
    await input.press('ArrowLeft');
    await dm.click('#btnReturnToStage');
    await dm.waitForTimeout(1100);
    assert.deepEqual(await state(),before);
    assert.deepEqual(await shot(),view);
    assert.equal(await dm.evaluate(() => document.activeElement.id), 'btnTimerGo');
    assert.match(await dm.locator('#btnTimerGo').innerText(),/再開/);
    assert.doesNotMatch(await pl.locator('body').innerText(), /DC13|暫定|セーヴ|予言|しがみつく/);
    assert.deepEqual(errors,[]);
    console.log('Whale reference: ' + (prompts.length - missing.length) + '/' + prompts.length +
      ' one-hit, ' + unsupported.length + ' unsupported excluded, paused timer/focus/PL preserved');
    assert.deepEqual(missing,[]);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
