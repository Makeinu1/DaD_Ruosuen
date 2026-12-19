// Drive the actual DM/PL windows. No seeded saves, hidden test routes or fake art.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
(async () => {
 const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
 try {
  const ctx = await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  const errors=[]; ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  const dm = await ctx.newPage(); dm.setDefaultTimeout(8000);
  const click = s=>dm.locator(s).first().click();
  const pick = (k,v)=>click('[data-'+k+'="'+v+'"]');
  const state=()=>dm.evaluate(()=>JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32));
  const next=async()=>{await dm.waitForTimeout(355); await click('#btnNext');};
  await dm.goto(base+'/dm.html');
  const [pl]=await Promise.all([dm.waitForEvent('popup'),click('#btnLaunchProj')]);
  const still=id=>pl.locator('.img-layer.visible[src*="ST-'+id+'-"]').waitFor();
  const cast=id=>pl.locator('#portraitLayer img.on-stage[data-id="'+id+'"]').waitFor();
  const noCast=()=>pl.waitForFunction(()=>!document.querySelector('#portraitLayer .on-stage'));
  await pick('jump-chap','town'); await still('002'); await cast('bell'); await cast('tucker');
  const inn=await state();
  await next(); await click('#toggleTownMap');
  await pl.locator('.img-layer.visible[src="/media/maps/west-plaza.webp"]').waitFor(); await noCast();
  const map=await state(); assert.equal(map.cueIndex,inn.cueIndex); assert.deepEqual(map.visitedCues,inn.visitedCues);
  assert.equal(map.elapsed,inn.elapsed); assert.equal(map.beatIndex,inn.beatIndex);
  assert.deepEqual(map.portraits,inn.portraits);
  const back=()=>click('#btnPrev'); await back(); await still('002'); await cast('bell'); await cast('tucker');
  await next(); await pick('route','garland_tower'); await still('021'); await cast('mob_scholar');
  await next(); await pick('route','inn'); await still('002'); await cast('bell'); await cast('tucker');
  await pick('jump-chap','lake'); await still('010');
  const lake=['010','011a','011b','010b','011','012','012b','013','011c'];
  assert.deepEqual(await dm.locator('[data-shot]').evaluateAll(els=>els.map(el=>el.dataset.shot)),lake);
  for(const id of lake.slice(1)){await next();await still(id);}
  assert.equal((await state()).witness,false); assert.equal((await state()).flower,'unknown');
  await back();await still('013');await pick('shot','011c');await still('011c');
  await next();await dm.locator('[data-jump-chap="whale"].current').waitFor();await still('011c');
  assert.deepEqual(errors,[]);
  console.log('PASS: town map + restore + inn/tower cues, nine lake shots via Next, back, manual route, no automatic harvest or sighting');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
