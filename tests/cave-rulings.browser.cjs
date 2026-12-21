// Browser regression for adopted E01 cave references. Start session-console/serve.py first.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1024, height: 600 }, reducedMotion: 'reduce' });
    const errors = [];
    context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
    const dm = await context.newPage();
    dm.setDefaultTimeout(8000);
    const click = selector => dm.locator(selector).first().click();
    await dm.goto(base + '/dm.html');
    const [pl] = await Promise.all([dm.waitForEvent('popup'), click('#btnLaunchProj')]);
    const projected = () => pl.locator('.img-layer.visible[src*="ST-007v-"]').waitFor();
    const hp = () => dm.locator('.hp-txt').innerText();
    const footwork = () => dm.locator('.action-item').filter({ hasText: '荒ぶる足取り' }).innerText();
    const reaction = () => dm.locator('#btnWolfRea').textContent().then(value => value.trim());
    await click('#btnLaunchAudio');
    await click('[data-jump-chap="cave"]');
    await projected();
    await click('[data-cave-tab="combat"]');
    const before = await footwork();
    assert.match(before, /他者のターン終了時.*1R1回.*15ft.*通常の機会攻撃/);
    assert.doesNotMatch(before, /被弾時|機会攻撃なし|30ft/);
    await click('[data-cave-tab="avoid"]');
    const approach = await dm.locator('.avoid-chip').filter({ hasText: '隠密 DC12' }).innerText();
    assert.doesNotMatch(approach, /無灯火暗視は不発覚|南壁沿い風下|最小5ft/);
    assert.match(approach, /覆いランタン・暗視・遮蔽.*実際の位置/);
    assert.match(approach, /視線・光・音で発見が明白なら振らない.*不確かな接近だけ原則1回/);
    assert.doesNotMatch(await pl.locator('body').textContent(), /不確かな接近だけ/);
    await projected();
    assert.match(await dm.locator('#workspace').innerText(), /広間Cから接近通路Bへ.*原則.*追わない/);
    await click('[data-cave-tab="combat"]');
    assert.match(await dm.locator('#workspace').innerText(), /初めてPCが死亡.*全員が戦闘不能/);
    assert.match(await dm.locator('#workspace').innerText(), /劣勢だけでは乱入しない/);

    // Check the printed bounds; reaction use remains manual and no extra movement is applied.
    const retreat = dm.locator('.alert-banner.flee');
    const damage = async () => {
      await dm.locator('#wolfDmgInput').fill('85');
      await click('#btnWolfApplyDmg');
    };
    const escape = async () => {
      assert.match(await hp(), /HP 1 \/ 85/);
      assert.match(await retreat.innerText(), /直後.*リアクションが残っていれば30ft.*使用済みなら即時移動なし/);
      assert.match(await retreat.innerText(), /逃走中の狼への機会攻撃は不利/);
      assert.match(await retreat.innerText(), /自身のターン.*離脱または早足.*北東の裂け目/);
      assert.doesNotMatch(await footwork(), /30ft|機会攻撃なし/);
      assert.equal(await dm.locator('[data-flag="gem"]').isChecked(), false);
      await projected();
    };
    await damage();
    await escape();
    assert.equal(await reaction(), '未使用');
    await click('#btnWolfUndo');
    assert.match(await hp(), /HP 85 \/ 85/);
    assert.equal(await retreat.count(), 0);
    await click('#btnWolfRea');
    await damage();
    await escape();
    assert.equal(await reaction(), '使用済');
    await click('#btnWolfUndo');
    assert.equal(await reaction(), '使用済');
    await click('#btnWolfNextR');
    assert.equal(await reaction(), '未使用');
    assert.equal(await retreat.count(), 0);

    const payload = await pl.evaluate(() => localStorage.getItem('ruosuen_e01_projector_state_v1'));
    for (const secret of ['荒ぶる足取り', '機会攻撃', '救援', '接近通路B', 'HP 85']) {
      assert.ok(!payload.includes(secret), secret);
      assert.ok(!(await pl.locator('body').textContent()).includes(secret), secret);
    }

    // A cave outcome describes the wolf; the separate checkbox records the party's priceless blue stone (non-sellable).
    const gem = () => dm.locator('[data-flag="gem"]').isChecked();
    const sell = () => dm.locator('[data-settle-key="settleGem"]');
    const gemStatus = () => dm.locator('#settleGemStatus').innerText();
    const total = () => dm.locator('.settle-total').innerText();
    const outcome = result => click(`[data-result="${result}"]`);
    const settlement = async () => {
      await click('[data-jump-chap="epilogue"]');
      await click('[data-beat-select="1"]');
    };
    for (const result of ['回避', '撤退', '異物除去']) {
      await outcome(result);
      assert.equal(await gem(), false);
    }
    await settlement();
    assert.equal(await sell().count(), 0);
    assert.match(await gemStatus(), /未取得（0 GP）/);
    assert.match(await total(), /精算額 0 GP/);
    await click('[data-jump-chap="cave"]');
    await outcome('異物除去');
    await click('[data-flag="gem"]'); // Explicitly picked up after treatment.
    await settlement();
    assert.equal(await sell().count(), 0);
    assert.match(await gemStatus(), /取得済・売却不可（0 GP）/);
    assert.match(await total(), /精算額 0 GP/);
    await click('[data-jump-chap="cave"]');
    for (const result of ['撤退', '回避']) {
      await outcome(result);
      assert.equal(await gem(), true, 'later cave outcome must not erase acquired loot: ' + result);
    }
    await settlement();
    await dm.reload();
    assert.equal(await gem(), true);
    assert.match(await gemStatus(), /取得済・売却不可（0 GP）/);
    assert.match(await total(), /精算額 0 GP/);
    await click('[data-flag="gem"]');
    assert.match(await gemStatus(), /未取得（0 GP）/);
    assert.match(await total(), /精算額 0 GP/);
    await click('[data-flag="gem"]');
    assert.match(await gemStatus(), /取得済・売却不可（0 GP）/);
    assert.match(await total(), /精算額 0 GP/);

    // Cancel is safe, and confirming a battle reset cannot erase recorded loot.
    await click('[data-flag="witness"]');
    await click('#btnBlackout');
    await click('[data-jump-chap="cave"]');
    await click('[data-cave-tab="combat"]');
    await click('[data-dmg="5"]');
    await click('#btnWolfNextR');
    await click('#btnWolfRea');
    const pending = dm.locator('#wolfDmgInput');
    await pending.fill('17');
    const state = () => dm.evaluate(() => JSON.parse(localStorage.getItem('ruosuen_e01_dm_presenter_v32')));
    const damaged = await state();
    const reset = dm.locator('#btnWolfReset');
    await reset.click();
    await dm.locator('#confirmDialog[open]').waitFor();
    const confirmMsg = await dm.locator('#confirmMessage').innerText();
    assert.match(confirmMsg, /初期化.*魔石.*精算/);
    await dm.locator('#confirmCancel').click();
    await dm.waitForFunction(() => !document.getElementById('confirmDialog')?.open);
    assert.equal(await reset.innerText(), '巨狼戦を初期化');
    assert.deepEqual(await state(), damaged);
    assert.equal(await pending.inputValue(), '17');
    await projected();

    const approve = async () => {
      await reset.click();
      await dm.locator('#confirmDialog[open]').waitFor();
      await dm.locator('#confirmOk').click();
      await projected();
      assert.match(await hp(), /HP 85 \/ 85/);
      const cleared = await state();
      assert.equal(cleared.wolfRound, 1);
      assert.equal(cleared.wolfResult, '');
      assert.equal(await reaction(), '未使用');
      assert.equal(await pending.inputValue(), '');
      assert.equal(await dm.locator('#btnWolfUndo').isDisabled(), true);
      assert.equal(await gem(), true);
      assert.equal(cleared.witness, true);
    };
    await approve();
    assert.equal((await state()).settleGem, 0);

    // Only the last combat edit is undone. Reading, projection and loot have their own state.
    await pl.setViewportSize({ width: 854, height: 480 });
    const undo = dm.locator('#btnWolfUndo');
    const next = dm.locator('#btnWolfNextR');
    const focus = () => dm.evaluate(() => document.activeElement.id);
    const checkCombat = async (round, used, curHp) => {
      const s = await state();
      assert.deepEqual([s.wolfRound, s.wolfReactionUsed, s.wolfHp], [round, used, curHp]);
      assert.deepEqual([s.witness, s.gem, s.settleGem], [true, true, 0]);
      assert.equal(await reaction(), used ? '使用済' : '未使用');
      assert.match(await dm.locator('.box-title').first().innerText(), new RegExp('Round ' + round));
      assert.equal(await pending.inputValue(), '17');
    };
    const output = () => pl.evaluate(() => localStorage.getItem('ruosuen_e01_projector_state_v1'));
    for (const [width, height] of [[1024, 600], [1366, 768]]) {
      await dm.setViewportSize({ width, height });
      const view = await output();
      await pending.fill('17');
      await next.click();
      await click('[data-dmg="-5"]'); // full HP: no extra Undo step
      assert.equal(await undo.isEnabled(), true, 'next round with no HP edit must be reversible');
      await undo.click();
      await checkCombat(1, false, 85);
      assert.equal(await focus(), 'wolfDmgInput');
      await click('[data-dmg="5"]');
      await click('#btnWolfRea');
      const script = dm.locator('.beat-script-details').first();
      await script.locator('summary').click();
      await next.focus();
      const offset = () => dm.locator('.stage-primary>.scroll-pane').evaluate(p => p.scrollTop);
      const top = await offset();
      await dm.keyboard.down('Enter');
      await dm.keyboard.down('Enter'); // held key is not a second command
      await dm.keyboard.up('Enter');
      await checkCombat(2, false, 80);
      assert.equal(await focus(), 'btnWolfNextR');
      assert.match(await undo.innerText(), /R1/);
      assert.equal(await script.evaluate(el => el.open), true);
      assert.equal(await offset(), top);
      assert.ok(await undo.evaluate(el => {
        const a = el.getBoundingClientRect(), b = document.getElementById('btnWolfNextR').getBoundingClientRect();
        return Math.abs(a.y - b.y) < 2 && a.right <= innerWidth && a.left >= b.right;
      }), 'undo and next round stay side by side');
      const query = dm.locator('#qaSearch');
      await query.click();
      const ime = await context.newCDPSession(dm);
      await ime.send('Input.imeSetComposition', { text: 'おおかみ', selectionStart: 4, selectionEnd: 4 });
      await ime.send('Input.insertText', { text: '巨狼' });
      assert.equal(await query.inputValue(), '巨狼');
      await dm.locator('.qa-list .qa-item').first().waitFor();
      await ime.detach();
      await query.press('Escape');
      await undo.click();
      await checkCombat(1, true, 80);
      assert.equal(await focus(), 'btnWolfUndo');
      assert.match(await undo.innerText(), /反応/);
      await undo.press('Space');
      await checkCombat(1, false, 80);
      assert.match(await undo.innerText(), /HP/);
      await undo.click();
      await checkCombat(1, false, 85);
      assert.equal(await undo.isDisabled(), true);
      assert.equal(await output(), view);
      await script.locator('summary').click();
      await projected();
    }
    await click('#btnWolfRea');
    await next.click();
    assert.match(await dm.locator('[data-result="異物除去"]').first().innerText(), /非戦闘/);
    assert.match(await dm.locator('[data-result="吐き出し"]').first().innerText(), /戦闘・HP1/);
    await outcome('吐き出し');
    await outcome('吐き出し'); // repeated confirmation must not bury the round edit
    assert.match(await undo.innerText(), /結果/);
    await undo.click();
    await checkCombat(2, false, 85);
    await click('#btnBlackout');
    await pl.locator('#stage[data-mode="blackout"]').waitFor({ state: 'attached' });
    await undo.click();
    await checkCombat(1, true, 85);
    await pl.locator('#stage[data-mode="blackout"]').waitFor({ state: 'attached' });
    await click('#btnBlackout');
    await projected();
    await next.click();
    await dm.reload();
    await undo.waitFor();
    await undo.click();
    const restored = await state();
    assert.deepEqual([restored.wolfRound, restored.wolfReactionUsed, restored.wolfHp], [1, true, 85]);
    assert.equal(await pending.inputValue(), '', 'uncommitted damage is not a saved action');
    await click('#btnBlackout');
    await approve();
    console.log('PASS: round / reaction / HP / result Undo, IME, blackout, reload');

    // A lethal overkill must not be followed by another "first" 0 -> 1.
    const impact = async value => {
      await pending.fill(String(value));
      await pending.press('Enter');
    };
    const fallen = async (result, spent) => {
      const s = await state();
      assert.deepEqual([s.wolfResult, s.wolfHp, s.wolfRelentlessUsed], [result,0,spent]);
      assert.equal(await dm.locator('.alert-banner.flee,[data-result]').count(), 0);
      for (const selector of ['[data-dmg="1"]','[data-dmg="-5"]','#btnWolfApplyDmg','#wolfDmgInput','#btnWolfRea','#btnWolfNextR'])
        assert.ok(await dm.locator(selector).isDisabled(), selector);
      assert.ok(await undo.isEnabled());
    };
    await impact(170);
    await fallen('即死',false);
    await dm.reload();
    await undo.waitFor();
    await fallen('即死',false);
    await click('#btnBlackout');
    await undo.click();
    await impact(169);
    assert.equal((await state()).wolfHp,1);
    assert.equal((await state()).wolfAc,16);
    await impact(1);
    await fallen('討伐',true);
    await undo.click();
    assert.equal((await state()).wolfResult,'吐き出し');
    assert.equal(await dm.locator('.alert-banner.flee').count(),1);
    await undo.click();
    assert.equal((await state()).wolfHp,85);
    await click('[data-cave-tab="avoid"]');
    await outcome('即死');
    await undo.click();
    assert.equal((await state()).wolfHp,85);
    await click('[data-cave-tab="combat"]');
    console.log('PASS: lethal thresholds, no resurrection or flight after defeat, two-step undo');

    // Simulate loading a legacy save with settleGem: 40; it normalizes safely to 0 GP (non-sellable).
    await dm.evaluate(() => {
      const key = 'ruosuen_e01_dm_presenter_v32';
      const saved = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({ ...saved, settleGem: 40 }));
    });
    await dm.reload();
    await click('#btnBlackout');
    await approve();
    await settlement();
    assert.match(await total(), /精算額 0 GP/);
    assert.deepEqual(errors, []);
    console.log('PASS: DM-only wolf reaction timing, normal/escape opportunity attacks, retreat/rescue references, damage/Undo, retained explicit loot and sale, reset confirmation');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
