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
    assert.match(await dm.locator('#workspace').innerText(), /広間Cから接近通路Bへ.*原則.*追わない/);
    await click('[data-cave-tab="combat"]');
    assert.match(await dm.locator('#workspace').innerText(), /初めてPCが死亡.*全員が戦闘不能/);
    assert.match(await dm.locator('#workspace').innerText(), /劣勢だけでは乱入しない/);

    // Check the printed bounds; reaction use remains manual and no extra movement is applied.
    const retreat = dm.locator('.alert-banner.flee');
    const damage = async () => {
      await dm.locator('#wolfDmgInput').fill('52');
      await click('#btnWolfApplyDmg');
    };
    const escape = async () => {
      assert.match(await hp(), /HP 1 \/ 52/);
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
    assert.match(await hp(), /HP 52 \/ 52/);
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
    for (const secret of ['荒ぶる足取り', '機会攻撃', '救援', '接近通路B', 'HP 52']) {
      assert.ok(!payload.includes(secret), secret);
      assert.ok(!(await pl.locator('body').textContent()).includes(secret), secret);
    }

    // A cave outcome describes the wolf; the separate checkbox records the party's loot.
    const gem = () => dm.locator('[data-flag="gem"]').isChecked();
    const sell = () => dm.locator('[data-settle-key="settleGem"][data-settle-val="200"]');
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
    assert.match(await total(), /精算額 0 GP/);
    await click('[data-jump-chap="cave"]');
    await outcome('異物除去');
    await click('[data-flag="gem"]'); // Explicitly picked up after treatment.
    await settlement();
    assert.match(await total(), /精算額 0 GP/);
    await sell().click(); // A separate agreement.
    assert.match(await total(), /精算額 200 GP/);
    await click('[data-jump-chap="cave"]');
    for (const result of ['撤退', '回避']) {
      await outcome(result);
      assert.equal(await gem(), true, 'later cave outcome must not erase acquired loot: ' + result);
    }
    await settlement();
    await dm.reload();
    assert.equal(await gem(), true);
    assert.match(await total(), /精算額 200 GP/);
    await click('[data-flag="gem"]');
    assert.match(await total(), /精算額 0 GP/);
    await click('[data-flag="gem"]');
    assert.match(await total(), /精算額 0 GP/);
    assert.deepEqual(errors, []);
    console.log('PASS: DM-only wolf reaction timing, normal/escape opportunity attacks, retreat/rescue references, damage/Undo, retained explicit loot and sale');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
