const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {encounters,portraits}=require('../dm/episode-01/session-console/data/episode01-data.json');
const base=process.env.RUOSUEN_CONSOLE_URL||'http://127.0.0.1:8765';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
 try {
  const ctx=await b.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  ctx.setDefaultTimeout(8000);
  const dm=await ctx.newPage();await dm.goto(base+'/dm.html');
  const click=s=>dm.locator(s).first().click();
  const pick=(k,v)=>click('[data-'+k+'="'+v+'"]');
  const [pl]=await Promise.all([dm.waitForEvent('popup'),click('#btnLaunchProj')]);
  const still=id=>pl.locator('.img-layer.visible[src*="ST-'+id+'-"]').waitFor();
  const cast=async(ids)=>{
    await pl.waitForFunction(wanted=>{
      const list=[...document.querySelectorAll('#portraitLayer img.on-stage')].filter(e=>e.complete&&e.naturalWidth&&getComputedStyle(e).visibility!=='hidden');
      return list.length===wanted.length && wanted.every(id=>list.some(e=>e.dataset.id===id));
    },ids);
  };
  const next=async()=>{await dm.waitForTimeout(360);await click('#btnNext');};
  await pick('jump-chap','town');await still('002');await cast(['tucker','bell']);
  let release;const held=new Promise(r=>release=r);
  const route='**/E01-ST-019-r01.webp';
  await pl.route(route,async r=>{await held;await r.continue();});
  const requested=pl.waitForRequest(route,{timeout:8000});
  await next();await pick('route','map_hall');await requested;
  await still('002');await cast([]); // No map official standing inside the tavern.
  release();await still('019');await cast(['map_scholar']);await pl.unroute(route);
  await next();await pick('route','west_plaza_day');await still('029');await cast(['station_guide']);
  // A chapter command intentionally skips the west plaza and starts at the lift.
  await pick('jump-chap','home');await still('003');await cast([]);
  await next();await still('023');await next(); // release the descent if its hold is live
  if (!(await dm.locator('.scene-head').innerText()).includes('中央広場')) await next();
  await still('024');await cast(['route_guide']);
  await pick('jump-chap','cave');await still('007v');await cast([]);
  await pick('shot','008');await still('008');await cast([]);
  await pick('art','bone');await cast(['cave_traces']);
  await pl.locator('#projCaption.op-top.on').waitFor();
  assert.match(await pl.locator('#projCaption').innerText(),/骨/);
  await pick('art','trace');await cast([]);
  await pl.locator('#projCaption.on:not(.op-top)').waitFor();
  await pick('shot','009v');await still('009v');await cast([]);
  await pick('art','wolf');await cast(['great_wolf']);
  await pick('art','wolf');await cast([]);
  await pick('shot','012v');await still('012v');await cast([]);
  await pick('jump-chap','road');await still('005');await cast([]);
  for(const [section,rows] of Object.entries(encounters)){
    assert.equal(rows.every(row=>row.portraitIds.every(id=>portraits[id])),true,section+' unresolved actor');
    await pick('rsec',section);
    const input=dm.locator('#roadRollInp');await input.fill('');await input.press('Enter');await cast([]);
    const entry=rows.find(row=>row.portraitIds.length===2) || rows.find(row=>row.hi>=10 && row.portraitIds.length);
    assert.ok(entry,'no encounter actor: '+section);
    const roll=String(Math.max(entry.lo,10));
    await input.pressSequentially(roll);await cast([]); // Only DM sees the preview.
    await input.press('Enter');await cast(entry.portraitIds);
    await click('[data-encounter-cast]');await cast([]);await click('[data-encounter-cast]');await cast(entry.portraitIds);
    const none=rows.find(row=>!row.portraitIds.length);assert.ok(none);
    await input.fill(String(none.lo));await input.press('Tab');await cast([]);
    const pub=await pl.evaluate(()=>JSON.parse(localStorage.ruosuen_e01_projector_state_v1));
    assert.ok(!JSON.stringify(pub).includes(entry.ruling));
    // Check every authored placement, including explicit empty results and paired roles.
    for(const row of rows){
      await input.fill(String(row.lo));await input.press('Enter');await cast(row.portraitIds);
    }
  }
  console.log('PASS real city and cave casts + all 55 confirmed D100 placements; no cross-scene actors, no early rolls, no encounter rulings on PL screen');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
