const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

// The first four inputs were asked without prompting in Q22 C.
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
    const staged = () => pl.evaluate(() => {
      const { imageRequest, ...view } = JSON.parse(localStorage.ruosuen_e01_projector_state_v1);
      return view;
    });
    const state = () => dm.evaluate(() => {
      const { cueIndex, beatIndex, elapsed, signed, witness, flower, settleBell } = JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32);
      return { cueIndex, beatIndex, elapsed, signed, witness, flower, settleBell };
    });
    const [before, ledger] = await Promise.all([staged(), state()]);
    const input = dm.locator('#qaSearch');
    for (const [ask, answer] of [
      ['空雪花はどうやって見分ければいい？', /白い花.*塔は任意.*実際に見た範囲.*星形.*金色の花芯.*ぎざぎざした葉/],
      ['ベル、摘んだ花はどう包めば、帰り道で傷まずに持ってこられる？', /摘んだ後も長持ち.*つぶれないよう.*普通の保護と運搬.*専用容器.*保存魔法.*破損判定は不要/],
      ['ベルさん、使える花って、どんな状態のこと？ 茎は残したほうがいい？', /生花.*実物.*茎.*決めていない.*本数.*固定しない.*10GP.*5GP.*0GP/],
      ['蕾のままでも空雪花だと分かる目印はありますか？', /開いた姿の標本.*蕾だけで確実に分かるとは言わない/],
      ['ベル、その花はどうやって持ち帰ればいい？', /摘んだ後も長持ち/],
      ['空雪花って、初めて見る僕らでも見分けがつく？', /塔は任意/],
      ['花は何輪あれば足りる？', /本数.*固定しない/],
      // Two DM query strings in the blind A simulation, distinct from table dialogue.
      ['空雪花は何時まで', /今年中.*最終便は22時が目安.*希望とは別.*自動失敗にしない/],
      ['花を持って帰るときの容れ物', /普通の保護と運搬.*専用容器・保存魔法・破損判定は不要/],
      ['花を持って帰るときの入れ物？', /つぶれないよう/],
      ['空雪花の包み方', /普通の保護と運搬/],
    ]) {
      await input.fill(ask);
      assert.equal(await dm.locator('.qa-count').innerText(), '1件', ask);
      const result = await dm.locator('.qa-a').innerText();
      assert.match(result, answer, ask);
      assert.doesNotMatch(result, /月光|年渡の鯨|ラウル|冷蔵|包み方は必須/);
      assert.deepEqual(await state(), ledger);
      assert.deepEqual(await staged(), before);
    }
    for (const ask of ['茎を切り落とさないと必ず納品失敗？','専用容器がなければ花が必ず枯れる？','塔へ行けば蕾だけで確実に判別できる？','花の契約は22時に自動失敗？','保存魔法がないと花が必ず枯れる？']) {
      await input.fill(ask);
      assert.equal(await dm.locator('.qa-count').innerText(), '0件', ask);
    }
    assert.doesNotMatch(await pl.locator('body').innerText(), /破損判定|蕾だけで確実|実物を見て/);
    assert.deepEqual(errors, []);
    console.log('PASS: four actual Q22 C questions, two from B, one retained, two A queries and two variants, five unsupported inferences; no PL or ledger change');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
