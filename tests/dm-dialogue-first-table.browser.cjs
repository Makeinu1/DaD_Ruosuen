const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

// The first three questions are verbatim from the four-seat Q22 A roleplay.
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    const desk = await browser.newContext({ viewport: { width: 1024, height: 600 }, reducedMotion: 'reduce' });
    desk.setDefaultTimeout(8000);
    const errors = [];
    desk.on('page', page => page.on('pageerror', error => errors.push(error.message)));
    const dm = await desk.newPage();
    await dm.goto(url + '/dm.html');
    const [pl] = await Promise.all([dm.waitForEvent('popup'), dm.locator('#btnLaunchProj').click()]);
    await pl.setViewportSize({ width: 854, height: 480 });
    await dm.locator('[data-jump-chap="town"]').click();
    await pl.locator('.img-layer.visible[src*="ST-002-"]').waitFor();
    const dmLedger = () => dm.evaluate(() => {
      const { cueIndex, beatIndex, elapsed, signed, paid, gem, witness } = JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32);
      return { cueIndex, beatIndex, elapsed, signed, paid, gem, witness };
    });
    const plView = () => pl.evaluate(() => {
      const { imageRequest, ...view } = JSON.parse(localStorage.ruosuen_e01_projector_state_v1);
      return view;
    });
    const [ledger, view] = await Promise.all([dmLedger(), plView()]);
    const input = dm.locator('#qaSearch');
    for (const [ask, answer, exclude] of [
      ['ベル、花はいつまでに持ち帰れば間に合うんだい？', /今日のうち.*今年中.*最終便は22時.*別.*失敗/, /24時|深夜|翌朝/],
      ['タッカー、その湖まで往復するのに、一人いくらかかる？', /非会員.*一人金貨五枚.*会員は無料.*帰りも金はかからない.*リフト代/],
      ['ベルさん、その人にとって空雪花って、どんな花なの？', /毎年.*年始のお便り.*今年も.*喜んで/, /ラウル|昔の仲間|月光|鯨|病|死/],
      ['花は今日中に持ち帰るの？', /今年中.*22時/],
      ['地下まで往復いくら？', /一人金貨五枚.*帰りも金はかからない/],
      ['どうして空雪花を届けたいの？', /年始のお便り/],
      ['会員じゃなくて、リフト代が足りないんだけど？', /分担.*前渡し.*自動適用しない/],
      ['塔 観測の約束', /一組5GP.*帰還後.*代表者.*原本や複製は渡さない/, /翌朝|罰金/],
      ['塔の閲覧料を払わずに報告で見たい', /一組5GP.*約束/]
    ]) {
      await input.fill(ask);
      assert.equal(await dm.locator('.qa-count').innerText(), '1件', ask);
      const result = await dm.locator('.qa-a').innerText();
      assert.match(result, answer, ask);
      if (exclude) assert.doesNotMatch(result, exclude, ask);
      assert.deepEqual(await dmLedger(), ledger);
      assert.deepEqual(await plView(), view);
    }
    for (const ask of ['花は22時を過ぎたら自動失敗？', '帰りもさらに一人5GPかかる？', '空雪花で病気は治る？', '報告せずに資料の複製を持ち帰れる？']) {
      await input.fill(ask);
      assert.equal(await dm.locator('.qa-count').innerText(), '0件', ask);
    }
    assert.doesNotMatch(await pl.locator('body').innerText(), /最終便は22時|お花があったら|リフト代|DM：/);
    assert.deepEqual(errors, []);
    console.log('PASS actual trial questions, tower contract variants, unsupported inferences and unchanged DM/PL ledgers');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
