// Run against session-console/serve.py. No projector or real save data is required.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    const dm = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    dm.setDefaultTimeout(6000);
    const click = selector => dm.locator(selector).first().click();
    const workspace = () => dm.locator('#workspace').innerText();
    const options = () => dm.locator('[data-settle-key="settleGem"]').allTextContents();
    const total = async amount => assert.match(await dm.locator('.settle-total').innerText(), new RegExp('精算額 ' + amount + ' GP'));
    await dm.goto(base + '/dm.html');
    await click('#btnLaunchStart');
    await click('[data-jump-chap="town"]');
    await click('[data-beat-select="2"]');
    await dm.waitForTimeout(400); // Launch and Next share the 350 ms repeat guard.
    await click('#btnNext');
    await click('[data-route="market"]');
    assert.match(await workspace(), /夜目薬.*100GP.*在庫なし/);
    await click('[data-jump-cue-id="garland_tower"]');
    assert.match(await workspace(), /1組5GP.*報告.*閲覧/);
    await click('[data-beat-select="1"]');
    await click('[data-jump-cue-id="west_plaza_day"]');
    assert.match(await workspace(), /会員無料.*初回.*5GP.*復路.*再徴収なし/);

    await click('[data-jump-chap="return"]');
    await click('[data-beat-select="1"]');
    await click('[data-finish="skip"]');
    assert.deepEqual(await options(), []);
    assert.match(await dm.locator('#settleGemStatus').innerText(), /未取得（0 GP）/);
    await click('[data-flag="gem"]');
    assert.deepEqual(await options(), []);
    assert.match(await dm.locator('#settleGemStatus').innerText(), /取得済・売却不可（0 GP）/);
    await total(0);
    await click('[data-settle-key="settleColony"][data-settle-val="40"]');
    await total(40);
    await click('[data-flag="gem"]');
    assert.match(await dm.locator('#settleGemStatus').innerText(), /未取得（0 GP）/);
    await total(40);

    // Recreate legacy settleGem fields (40 / 200 GP); they normalize cleanly to 0 GP without crashing.
    async function loadLegacy(gem, settleGem) {
      await dm.evaluate(([gem, settleGem]) => {
        const key = 'ruosuen_e01_dm_presenter_v32';
        const saved = JSON.parse(localStorage.getItem(key));
        localStorage.setItem(key, JSON.stringify({ ...saved, gem, settleGem }));
      }, [gem, settleGem]);
      await dm.reload();
      await dm.locator('.settle-total').waitFor();
    }
    await loadLegacy(false, 40);
    await total(40);
    await loadLegacy(true, 200);
    await total(40);
    assert.deepEqual(await options(), []);
    assert.match(await dm.locator('#settleGemStatus').innerText(), /取得済・売却不可（0 GP）/);

    await dm.goto(base + '/field-guide.html');
    const memo = await dm.locator('#player').innerText();
    assert.match(memo, /GATE 1から3番街道へ。\s*途中で65番街道に入る。\s*レムナ谷を過ぎて下った先、GATE 1側へ折り返す短い踏み分け道。\s*その先に洞窟。湖は地図にない。/);
    assert.doesNotMatch(memo, /魔石|夜目薬|鯨|月光|カード|S34/);
    console.log('PASS: market, tower, lift, wolf sale and old saves, player route memo');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
