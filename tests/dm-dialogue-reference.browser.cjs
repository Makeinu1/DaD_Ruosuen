// Use the same runtime as the console. Read only visible controls and browser storage.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const data = require('../dm/episode-01/session-console/data/episode01-data.json');
const url = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
const prompts = [
  ['タッカーって信用していいの？', /信頼できると断言せず.*依頼とは別.*自由/],
  ['地図を買わなくても地下に行ける？', /加入は任意/],
  ['狼を治療したら？', /安全に近づく方法.*友情や成功を約束しない/],
  ['鯨に魔法をかけたい', /対象・射程・視界.*継続効果.*成功や無効を先に決めず/],
  ['ラウルには会いたくない', /工房を見せない/],
  ['口頭でも経路を報告できる？', /未記載区間.*10GP.*20GP.*口頭・略図.*重ねない/],
  ['先に店を出たい', /受注を強制しない/],
  ['塔の報告は翌日でもいい？', /翌朝の扱いは未決/],
  ['市場で魔法の巻物は買える？', /魔法の品はポーション類だけ/],
  ['PORTに寄り道したい', /ポートはもう閉まっています.*再開時刻は未決.*広場での質問や観察は自由/],
  ['魔導船に乗りたい', /閉鎖.*乗船を約束しない/],
  ['狼の魔石はいくら？', /取得して売却に同意したときだけ200GP/],
  ['蕾を摘んで月光に当てる', /自然の月光.*未決/],
  ['花を採ったけど渡したくない', /贈らない選択.*情報買付は別/]
];
const unsupported = [
  'あいさつ', 'あいさつをしたい', '狼は治療しません', '印刷機に魔法をかけたい',
  '全員がミラの割引になる？', '翌朝でも絶対に受付が開いてる？',
  '地図院に入れば必ず港で乗船できる？', '討伐しただけで200GP？',
  '鯨にはどんな魔法も効かない？', '会わないと全部の買付を失う？'
];
(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
  try {
    const ctx = await browser.newContext({viewport:{width:1024,height:600}, reducedMotion:'reduce'});
    ctx.setDefaultTimeout(10000);
    const errors = [];
    ctx.on('page', page => page.on('pageerror', e => errors.push(e.message)));
    const dm = await ctx.newPage();
    const click = selector => dm.locator(selector).first().click();
    await dm.goto(url + '/dm.html');
    const [pl] = await Promise.all([dm.waitForEvent('popup'),click('#btnLaunchProj')]);
    await pl.setViewportSize({width:854,height:480});
    await click('[data-jump-chap="town"]');
    await pl.locator('.img-layer.visible[src*="ST-002-"]').waitFor();
    // The actual conversation rail must follow §4, independently of the reference desk.
    const role = dm.locator('.beat-card.active .beat-script-details');
    await role.locator('summary').click();
    assert.match(await role.innerText(), /また君のおせっかいかい？/);
    assert.doesNotMatch(await role.innerText(), /年渡の鯨|ラウル|50GP|100GP/);
    await click('[data-beat-select="1"]');
    await role.locator('summary').click();
    assert.match(await role.innerText(), /まだ地図に載っていない道/);
    assert.doesNotMatch(await role.innerText(), /道が少し変わった/);
    const output = () => pl.evaluate(() => JSON.parse(localStorage.ruosuen_e01_projector_state_v1));
    const state = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
    const before = await state(), view = await output();
    await click('#btnReferenceDesk');
    const input = dm.locator('#referenceQuery');
    const count = dm.locator('#referenceResults .reference-count');
    const reply = dm.locator('#referenceResults .qa-a');
    for (const [q, answer] of prompts) {
      await input.fill(q);
      assert.equal(await count.innerText(), '1件', q);
      assert.match(await reply.innerText(), answer, q);
    }
    for (const q of unsupported) {
      await input.fill(q);
      assert.equal(await count.innerText(), '0件', q);
    }
    await input.fill('');
    // All branches are reference-only, including checking later material out of order.
    for (const scene of data.scenes) {
      await dm.selectOption('#referenceScene',scene.id);
      for (const section of scene.scripts) {
        const name = dm.locator('#referenceResults').getByText(section.speaker,{exact:true});
        const fallback = dm.locator('.reference-script:not([open]) > summary');
        if (!(await name.isVisible()) && await fallback.count() === 1) await fallback.click();
        if (await name.evaluate(el => el.matches('summary') && !el.parentElement.open)) await name.click();
        for (const line of section.lines) {
          assert.ok(await dm.locator('#referenceResults p').filter({hasText:line}).first().isVisible(),line);
        }
      }
      assert.equal(await dm.evaluate(() => document.documentElement.scrollWidth),1024);
    }
    await dm.keyboard.press('Escape');
    await dm.locator('#referenceDesk').waitFor({state:'hidden'});
    assert.deepEqual(await state(),before);
    assert.deepEqual(await output(),view);
    assert.doesNotMatch(await pl.locator('body').innerText(),/魔石|ポートはもう|閉鎖|DC13|未決|おせっかい/);
    assert.deepEqual(errors,[]);
    console.log('PASS DM-only script reference: all 7 groups; §4, '+prompts.length+
      ' questions, '+unsupported.length+' unsupported; unchanged ledger and projection');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
