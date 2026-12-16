const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||process.env.RUOSUEN_CHROMIUM,args:['--disable-webgl']});
  try {
      for (const mode of ['normal','off','reduce']) {
      const c=await b.newContext({viewport:{width:1320,height:820}});
      const errors=[];
      c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
      c.on('request',r=>{
        if (/\/hd-pixel\/002\//.test(r.url()) && !/official_tuckerT[0135]\.webp/.test(r.url())) errors.push(r.url());
      });
      const d=await c.newPage();
      await d.goto((process.env.RUOSUEN_CONSOLE_URL||"http://127.0.0.1:8765")+'/dm.html');
      const pop=d.waitForEvent('popup');
      await d.click('#btnLaunchProj');
      const v=await pop;
      await v.setViewportSize({width:1280,height:720});
      v.setDefaultTimeout(7000);
      await d.waitForFunction(()=>document.querySelector('#projConnBadge').textContent==='接続中');
      await d.click('#btnLaunchAudio');
      await d.waitForTimeout(450);
      await d.click('#btnLaunchStart');
      const op=v.frameLocator('#webappFrame');
      const pose=n=>op.locator('#innTucker[data-pose="'+n+'"]').waitFor({state:'attached'});
      const next=async()=>{await d.waitForTimeout(420);await d.click('#btnNext')};
      await next();
      await op.locator('#regionalOverlay.on').waitFor();
      await d.click('#legacyOp'); // This suite exercises the original manual cue positions.
      await d.waitForTimeout(1400);
      await next();
      await pose('reach');
      await op.locator('#innLiving img[src="/media/stills/E01-ST-002-r01.webp"]').waitFor();
      await op.locator('#innGuests:not([hidden])').waitFor();
      const guest=await op.locator('#innGuests').boundingBox();
      assert.ok(Math.abs(guest.x-1280*500/1672)<2 && Math.abs(guest.y-720*400/941)<2);
      for(let i=3;i<=5;i++)await next();
      assert.equal(await op.locator('.taken-slip').count(),0);
      if(mode!=='normal') {
        if(mode==='off') await d.locator('#motionEnabled').evaluate(x=>x.click());
        else await v.emulateMedia({reducedMotion:'reduce'});
        await op.locator('#innGuests').waitFor({state:'detached'});
        await next();
        await d.waitForTimeout(350);
        assert.equal(await op.locator('#innTucker').getAttribute('data-pose'),'3');
        await op.locator('.taken-slip').waitFor();
        await next();
        await op.locator('#advBell.on').waitFor();
        await pose('null');
        assert.deepEqual(errors,[]);
        await c.close();
        console.log(mode+' OK');
        continue;
    }
    await next();
    await pose('1');
    await op.locator('.taken-slip').waitFor();
    await pose('3');
    console.log('A2 + guests + take OK');
    await v.reload();
    await pose('3');
    await op.locator('.taken-slip').waitFor();
    await d.click('#btnPrev');
    await d.waitForTimeout(650);
    await pose('3');
    await next();
    await d.waitForTimeout(1650);
    await pose('3');
    await next();
    await pose('5');
    await op.locator('#advBell.on').waitFor();
    await pose('null');
    await next();
    await op.locator('#advTucker.on').waitFor();
    await pose('null');
    console.log('reload + rewind + handoff OK');
    await d.click('[data-jump-chap=town]');
    await v.locator('#stillPlane .taken-slip').waitFor();
    await v.locator('#stillPlane #innGuests:not([hidden])').waitFor();
    await d.click('#btnBlackout');
    await v.locator('#stillPlane .taken-slip').waitFor({state:'detached'});
    await d.click('#btnBlackout');
    await v.locator('#stillPlane .taken-slip').waitFor();
    console.log('ordinary inn + blackout OK');
    assert.deepEqual(errors,[]);
    await c.close();
    }
  } finally {await b.close()}
})();
