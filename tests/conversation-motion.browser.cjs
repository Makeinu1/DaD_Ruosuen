// #185 • Keshin2D remains silent during live reading, including when a stage is replaced.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({
    executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args:['--enable-unsafe-swiftshader','--mute-audio']
  });
  try {
    const context=await browser.newContext({viewport:{width:960,height:540},locale:'ja-JP',reducedMotion:'no-preference'});
    context.setDefaultTimeout(45000);
    const errors = [];
    context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    const dm=await context.newPage();
    const click=q=>dm.locator(q).first().click();
    const jump=chapter=>click('[data-jump-chap="'+chapter+'"]');
    await dm.goto(base+'/dm.html');
    const [pl]=await Promise.all([dm.waitForEvent('popup'),click('#btnLaunchProj')]);
    const actors=async expected=>{
      await pl.waitForFunction(expected=>{
        const frames=[...document.querySelectorAll('#portraitLayer .live-actor.on-stage')];
        return frames.length===Object.keys(expected).length && frames.every(frame=>{
          const id=frame.dataset.actor;
          const model=frame.contentWindow;
          const [pose,expr,speaker] = expected[id] || [];
          return pose && model?.__ready && model.__bodyRig?.().shown===pose &&
            model.__state().expr===expr && frame.classList.contains('speaker')===speaker &&
            +getComputedStyle(frame).opacity===1 &&
            +getComputedStyle(document.querySelector('#portraitLayer img[data-id="'+id+'"]')).opacity===0;
        });
      },expected);
      const props=await pl.locator('#portraitLayer iframe').evaluateAll(frames=>frames.map(f=>{
        const model=f.contentWindow;
        return [model.__state().life.vol,model.__state().life.mq,model.__bodyRig().artReady,f.inert,
          f.getAttribute('allow').includes("microphone 'none'"),f.tabIndex,getComputedStyle(f).pointerEvents];
      }));
      for (const row of props) assert.deepEqual(row,[0,0,true,true,true,-1,'none']);
    };
    const noActors=()=>pl.waitForFunction(()=>!document.querySelector('#portraitLayer iframe, #portraitLayer .rigged'));
    const stills=()=>pl.waitForFunction(()=>document.querySelectorAll('#portraitLayer img.on-stage').length===2 &&
      [...document.querySelectorAll('#portraitLayer img')].every(i=>i.naturalWidth && +getComputedStyle(i).opacity===1));
    await click('#btnGuidedStart'); await jump('town');
    await actors({tucker:['idle','通常',false],bell:['explain','通常',true]});
    await click('#btnNext');
    await actors({tucker:['explain','通常',true],bell:['idle','通常',false]});
    await click('.portrait-cast [data-value=bell]');
    await click('.portrait-faces [data-value=bell_smile]');
    await actors({tucker:['idle','通常',false],bell:['idle','笑顔',true]});
    await pl.locator('.live-actor[data-actor=bell]').evaluate(frame => {
      frame.contentDocument.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
    });
    await pl.waitForFunction(() => {
      const bell = document.querySelector('#portraitLayer img[data-id=bell][data-face=bell_smile]');
      return bell?.naturalWidth && +getComputedStyle(bell).opacity===1 &&
        !document.querySelector('.live-actor[data-actor=bell]') &&
        !!document.querySelector('.live-actor[data-actor=tucker].on-stage');
    });
    console.log('PASS lost actor context restores the same smiling still and preserves the other actor');
    const payload=await dm.evaluate(()=>JSON.parse(localStorage.ruosuen_e01_projector_state_v1));
    assert.doesNotMatch(JSON.stringify(payload),/支払|台本|beatIndex|[0-9]GP|報告済|whaleSelected/);
    await click('#btnSetup'); await dm.locator('#motionEnabled').uncheck();
    await noActors(); await stills();
    await dm.locator('#motionEnabled').check();
    await click('#btnSetup'); await click('#btnBlackout');
    await noActors();
    assert.equal(await pl.locator('#portraitLayer img').count(),0);
    await click('#btnBlackout');
    console.log('PASS live Bell and Tucker, speaking order, manual expression, mute, motion OFF, blackout');

    await jump('return'); await click('[data-shot="016"]');
    await actors({bell:['wave','通常',true]});
    await jump('epilogue'); await actors({bell:['explain','通常',true]});
    await pl.locator('#portraitLayer img[data-id=raul].on-stage').waitFor();
    await click('[data-work-cast=bell-toggle]'); await noActors();
    await jump('cave'); await noActors();
    console.log('PASS return and workshop, Raul composition, exit without stale model');

    // Simulate an unavailable optional rig, including a late answer from the old scene.
    let failed=0;
    await pl.route('**/k2d/index.html*',r=>{
      failed++;
      return r.fulfill({contentType:'text/html',body:'<script>window.__loading={err:true}</script>'});
    });
    await jump('town'); await stills(); await noActors();
    assert.equal(failed,2);
    await dm.emulateMedia({reducedMotion:'reduce'});
    await jump('return'); await click('[data-shot="016"]');
    await pl.locator('#portraitLayer img[data-id=bell].on-stage').waitFor();
    await noActors();
    assert.equal(failed,2);
    assert.deepEqual(errors,[]);
    console.log('PASS failed optional models and reduced motion keep the stills');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
