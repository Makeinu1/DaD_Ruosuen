// Run with session-console/serve.py and Chromium. Uses fresh, disposable saves.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
const records = [
 '湖畔に多数の空雪花が咲いていた。',
 '同じ湖畔を調査したが、空雪花は発見できなかった。',
 '湖畔の一部でのみ開花を確認した。'
];
const escaped = /月光|鯨|散布|閉蕾|座標|若齢満開|非公開のテスト記録|5\s*GP|契約|代表者/;

async function check(browser, storageOnly) {
 const width = storageOnly ? 854 : 1024, height = storageOnly ? 480 : 576;
 const c = await browser.newContext({viewport: {width, height}, reducedMotion: 'reduce'});
 c.setDefaultTimeout(8000);
 try {
  if (storageOnly) await c.addInitScript(() => { window.BroadcastChannel = undefined; });
  const dm = await c.newPage();
  const warnings = [];
  c.on('page', p => p.on('pageerror', err => warnings.push(err.message)));
  const state = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
  const requested = () => dm.evaluate(() => JSON.parse(localStorage.ruosuen_e01_projector_state_v1));
  const click = s => dm.locator(s).first().click();
  const actor = '#portraitLayer [data-id="mob_scholar"]';
  const study = '#towerStudyFrame';
  const control = '#btnTowerStudy';
  await dm.goto(url+'/dm.html');
  const popup = c.waitForEvent('page');
  await click('#btnLaunchProj');
  const pl = await popup;
  await pl.setViewportSize({width,height});
  if (storageOnly) await c.route('**/media/tower-specimen/bloom.png', route => route.abort());
  const still = n => pl.locator(`.img-layer.visible[src*="ST-${n}"]`).waitFor();
  const controlHidden = async () => assert.equal(await dm.locator(control).count(), 0);
  const frameHidden = () => pl.locator(study).waitFor({state:'hidden'});
  const black = async () => {
   await pl.locator('#stage[data-mode="blackout"]').waitFor({state:'attached'});
   await frameHidden();
   assert.equal(await pl.locator('.img-layer.visible,.visible#webappFrame,#portraitLayer img').count(),0);
  };
  await black();
  await click('[data-jump-chap="town"]');
  await still('002');
  await click('.pin-drawer > summary');
  await click('[data-pin-media="E01-ST-021"]');
  await still('021');
  await controlHidden();
  assert.ok(!(await state()).visitedCues.includes('garland_tower'));
  await frameHidden();
  await click('#btnClearPin');
  await still('002');

  await click('[data-beat-select="2"]');
  await click('#btnNext');
  await click('[data-route="garland_tower"]');
  await still('021'); // Merely visiting is not the reveal.
  await frameHidden();
  assert.ok((await state()).visitedCues.includes('garland_tower'));
  await click('[data-beat-cast="0"]');
  await pl.locator(actor).waitFor({state:'attached'});
  await click('.journal > summary');
  await dm.locator('#lognote').fill('非公開のテスト記録');
  await click('[data-mins="5"]');
  await dm.selectOption('#bgmSelect', 'plaza');
  await dm.waitForFunction(() => document.querySelector('#bgmStatusBadge').textContent === '再生');
  const before = await state();

  const show = async (art) => {
   const view = pl.frameLocator(study);
   await pl.locator(study+':visible').waitFor();
   await view.locator('h2').getByText('採集記録',{exact:true}).waitFor();
   const {imageRequest, ...visible} = await requested();
   assert.ok(Number.isFinite(imageRequest));
   assert.deepEqual(visible, {mode:'tower-study'});
   assert.deepEqual(await view.locator('ol > li').allTextContents(), records);
   assert.doesNotMatch(await view.locator('body').innerText(), escaped);
   assert.equal(await view.locator('a, button, input, script, iframe').count(),0);
   assert.equal(await pl.locator('.img-layer.visible, #portraitLayer img').count(),0);
   const geometry = await view.locator('ol').evaluate(el => {
    const box = el.getBoundingClientRect();
    const main = document.querySelector('main');
    const picture = document.querySelector('figure').getBoundingClientRect();
    return {top: box.top,bottom: box.bottom,left: box.left,right: box.right,
     size: parseFloat(getComputedStyle(el).fontSize),height: innerHeight,width:innerWidth,
     scrollHeight:main.scrollHeight,pictureTop: picture.top,pictureBottom:picture.bottom};
   });
   assert.equal(geometry.width,width);
   assert.equal(geometry.height,height);
   assert.ok(geometry.top >= 0 && geometry.bottom <= geometry.height &&
    geometry.left >= 0 && geometry.right <= geometry.width && geometry.size >= 23 &&
    geometry.pictureTop>=0 && geometry.pictureBottom <= geometry.height &&
    geometry.scrollHeight <= geometry.height, JSON.stringify(geometry));
   const plates = view.locator('svg .plate-source');
   assert.equal(await plates.count(), 2);
   assert.match(await plates.first().evaluate(el => getComputedStyle(el).backgroundImage), /\/media\/tower-specimen\/bloom\.png/);
   if (art) {
    assert.equal(art.ok(),true);
    assert.equal(art.headers()['content-type'],'image/png');
    assert.equal(require('node:crypto').createHash('sha256').update(await art.body()).digest('hex'),
     'e199dfb2e1d7a75a5c88b4e206b390437ac3ae8cbe6feaa8c31d2981a8c3fda0');
   }
  };

  const art = storageOnly ? pl.waitForEvent('requestfailed',r=>r.url().endsWith('/media/tower-specimen/bloom.png')) :
   pl.waitForResponse('**/media/tower-specimen/bloom.png');
  await click(control);
  const load = await art;
  await show(storageOnly ? null : load);
  assert.deepEqual(await state(),before);
  assert.equal(await dm.inputValue('#bgmSelect'),'plaza');
  assert.equal(await dm.innerText('#bgmStatusBadge'),'再生');
  const screenshot = storageOnly ? process.env.RUOSUEN_TOWER_MISSING_SCREENSHOT : process.env.RUOSUEN_TOWER_SCREENSHOT;
  if (screenshot) await pl.screenshot({path:screenshot, animations:'disabled'});
  await pl.reload();
  await show(null); // The DM still authorizes its display.
  await click('#btnPrev');
  await still('021');
  await frameHidden();
  await pl.locator(actor).waitFor({state:'attached'});
  assert.deepEqual(await state(),before);

  await click(control);
  await show(null);
  await click('[data-beat-next="1"]');
  await still('021');
  await frameHidden();
  await controlHidden();
  await click('[data-beat-select="0"]');
  await frameHidden();
  await click(control);
  await show(null);
  await click('[data-jump-chap="road"]');
  await still('005'); // The old viewer cannot reappear while moving between chapters.
  await frameHidden();
  await controlHidden();
  await click('#btnPrev');
  await still('021');
  await frameHidden();
  await click(control);
  await show(null);
  await click('#btnBlackout');
  await black();
  await pl.reload(); await black();
  assert.equal(await dm.locator(control).isDisabled(),true);
  await click('#btnBlackout');
  await still('021');
  await frameHidden();

  await click(control);
  await show(null);
  await dm.reload();
  await black();
  await click('#btnBlackout');
  await still('021');
  await frameHidden();
  assert.ok((await state()).notes.includes('非公開のテスト記録'));
  assert.deepEqual(warnings,[]);
  console.log('PASS tower', width+'x'+height, storageOnly ? 'storage / specimen unavailable' : 'BroadcastChannel / original specimen');
 } finally {
  await c.close();
 }
}
(async () => {
 const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
 try { await check(browser,false); await check(browser,true); }
 finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
