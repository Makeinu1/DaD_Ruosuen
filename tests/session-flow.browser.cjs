// Run against session-console/serve.py with Playwright. The projector is a passive second window.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
const key = 'ruosuen_e01_projector_state_v1';
(async () => {
 const b = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:['--enable-unsafe-swiftshader']});
 try {
  const c = await b.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});const errors=[];
  c.on('page',p=>{p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});});
  const d=await c.newPage();d.setDefaultTimeout(8000);await d.goto(base+'/dm.html');
  const popup=c.waitForEvent('page');await d.locator('#btnLaunchProj').click();const v=await popup;
  await d.waitForFunction(()=>document.querySelector('#projConnBadge').textContent==='接続中');
  const click=(q)=>d.locator(q).first().click(), next=async()=>{await d.waitForTimeout(400);await click('#btnNext')};
  const jump=id=>click('[data-jump-chap="'+id+'"]');
  const waitScene=(mode,keyValue,expected)=>v.waitForFunction(({key,mode,k,want})=>{const x=JSON.parse(localStorage.getItem(key)||'{}');return x.mode===mode&&(!k||x[k]===want)},{key,mode,k:keyValue,want:expected},{timeout:7000});
  await click('#btnLaunchAudio');await click('#btnLaunchStart');
  await waitScene('webapp','opCue',0);
  await next();await waitScene('webapp','opCue',1);
  await click('#legacyOp');
  assert.match(await d.locator('#workspace').innerText(), /レウナ/);
  assert.match(await d.locator('#workspace').innerText(),/迷宮/);
  await v.waitForFunction(()=>Array.from(document.querySelectorAll('iframe')).some(f=>{try {return Array.from(f.contentDocument.images).some(im=>im.naturalWidth>0&&/regional|overview|city/i.test(im.src))}catch{return false}}),null,{timeout:7000});
  await next();await waitScene('webapp','opCue',2);
  for(let i=3;i<=7;i++){await next();await waitScene('webapp','opCue',i);}
  await jump('town');await waitScene('image','mediaId','E01-ST-002');
  await d.locator('[data-beat-select="2"]').click();
  assert.match(await d.locator('#workspace').innerText(),/西広場/);
  await next();
  assert.match(await d.locator('#destination').innerText(),/年末市場/);
  await waitScene('image','mediaId','E01-ST-002');
  await click('#cancelRoute');
  await waitScene('image','mediaId','E01-ST-002');
  await jump('home');await waitScene('image','mediaId','E01-ST-003');
  await next();await waitScene('image','mediaId','E01-ST-023');
  await next();await waitScene('image','mediaId','E01-ST-024');
  await next();await waitScene('image','mediaId','E01-ST-004');
  assert.match(await d.locator('#workspace').innerText(),/携行図|改訂04/);
  const input = d.getByRole('textbox', {name:'D100の出目'});
  const physicalRoll = async (section, value, title) => {
    assert.match(await d.locator('[data-rsec="'+section+'"]').getAttribute('class'),/\bon\b/);
    assert.equal(await input.inputValue(),'');
    assert.equal(await d.locator('.d100-result').count(),0); // No automatic roll on arrival.
    await input.fill(value);
    assert.match(await d.locator('.d100-result-title').innerText(),title);
  };
  assert.equal(await input.count(),0); // GATE is not a roll point.
  await next();await waitScene('image','mediaId','E01-ST-005');
  await physicalRoll('A','３７',/竜骨亭の船材/);
  await next();await waitScene('image','mediaId','E01-ST-006');
  await physicalRoll('B','16',/陽気な珍獣ハンター/);
  await next();await waitScene('image','mediaId','E01-ST-006');
  await physicalRoll('C','83',/濡れた斜面/);
  await next();await waitScene('image','mediaId','E01-ST-007v');
  assert.equal(await input.count(),0); // No fourth roll on the unmaintained stretch.
  await click('#btnPrev');await waitScene('image','mediaId','E01-ST-006');
  assert.equal(await input.inputValue(),'83');

  // Reload starts on a safe black screen. The three entered results remain, with no reroll.
  await d.reload();
  await waitScene('blackout');
  await click('#btnBlackout');
  await waitScene('image','mediaId','E01-ST-006');
  for (const [section,result] of [['A','37'],['B','16'],['C','83']]) {
    await click('[data-rsec="'+section+'"]');
    assert.equal(await input.inputValue(),result);
  }
  await next();await waitScene('image','mediaId','E01-ST-007v');
  const visible = id => v.locator('.img-layer.visible[src*="ST-'+id+'-"]').waitFor({timeout:7000});
  const silent = async () => {
    assert.equal(await d.locator('#bgmSelect').inputValue(),'silent');
    assert.equal(await d.locator('#bgmStatusBadge').innerText(),'無音');
    assert.equal(await d.locator('#bgmPromptBar').isVisible(),false);
  };
  const resumeRoadMusic = async () => {
    await click('#btnApplySuggestedBgm');
    await d.waitForSelector('#bgmStatusBadge.playing');
    assert.equal(await d.locator('#bgmSelect').inputValue(),'underfield');
  };
  await jump('lake');await waitScene('image','mediaId','E01-ST-010');
  await resumeRoadMusic();
  await click('[data-shot="013"]');await waitScene('image','mediaId','E01-ST-013');
  await click('[data-beat-select="4"]'); // Looking ahead at W is not the sound cue.
  assert.equal(await d.locator('#bgmSelect').inputValue(),'underfield');
  await click('#btnManualSe');await silent(); // The score stops, not a global mute.
  await jump('whale');await waitScene('image','mediaId','E01-ST-013');
  await click('[data-beat-select="2"]');await click('#btnVlcBlack');await waitScene('blackout');
  await click('#stopFilm');await waitScene('image','mediaId','E01-ST-013');
  await click('[data-beat-select="2"]');await click('#btnVlcBlack');await waitScene('blackout');
  await click('#afterFilm');await waitScene('image','mediaId','E01-ST-010');
  await visible('010');await silent();
  assert.equal(await d.locator('#btnManualSe').count(),0);
  assert.match(await d.locator('.beat-card.active').innerText(),/自由行動/);

  // Reading ahead, Next or Space cannot take the party straight to the workshop.
  await click('[data-beat-select="1"]');
  await next();
  assert.equal(await d.locator('#destination [data-route]').count(),0);
  await click('#cancelRoute');await visible('010');await silent();
  await d.waitForTimeout(400); // 350ms advance guard
  await d.locator('#btnNext').press('Space');
  await click('#confirmReturn');await visible('006');
  assert.equal(await input.count(),0); // The same painting on the return does not show D100.
  assert.equal(await d.locator('#bgmSelect').inputValue(),'silent');
  await resumeRoadMusic();
  await click('#btnPrev');await visible('010');await silent();
  await click('[data-beat-select="2"]');await visible('010');
  await click('[data-shot="016"]');await waitScene('image','mediaId','E01-ST-016');
  assert.match(await d.locator('#workspace').innerText(),/昇降機|HOME/);
  assert.match(await d.locator('#workspace').innerText(),/ベル/);
  await click('[data-beat-cast="2"]');
  await v.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).portraits.some(p=>p.id==='bell'),key,{timeout:7000});
  await next();assert.match(await d.locator('#destination').innerText(),/工房/);
  assert.deepEqual(errors,[]);
  console.log('PASS: 導入映像・依頼後西広場・GATE改訂04・街道A/B/C・鯨暗転中断と復帰・湖畔待機と帰還確認・復路選曲・HOME出迎え');
 } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
