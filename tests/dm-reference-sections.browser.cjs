// Each measurement is from a fresh, real DM reference interruption; no edits to state.
const assert = require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
  try {
    for (const [width,height] of [[1024,600],[854,480]]) {
      const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
      ctx.setDefaultTimeout(10000);
      const errors=[];
      ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
      const dm=await ctx.newPage();
      await dm.goto(url+'/dm.html');
      const click=s=>dm.locator(s).first().click();
      const [pl]=await Promise.all([dm.waitForEvent('popup'),click('#btnLaunchProj')]);
      await pl.setViewportSize({width:854,height:480});
      const input=dm.locator('#referenceQuery');
      const opened=dm.locator('#referenceResults .reference-script[open]');
      const stage=()=>dm.evaluate(()=>[
        localStorage.ruosuen_e01_dm_presenter_v32, localStorage.ruosuen_e01_projector_state_v1,
        document.querySelector('.stage-primary>.scroll-pane')?.scrollTop, document.activeElement.id
      ]);
      for (const [chapter,sel,phrase] of [
        ['town','[data-beat-select="1"]','ふむ……。どうだい、あんたら'],
        ['cave','[data-cave-tab="combat"]','巨狼は大きく咳き込み'],
        ['lake','[data-beat-select="2"]','水際を調べたら'],
        ['whale',null,'静かだった湖の水面に'],
        ['return','[data-beat-select="2"]','リフトの扉が開きます'],
        ['epilogue',null,'ベルに案内され、夜の街を']
      ]) {
        await click('[data-jump-chap="'+chapter+'"]');
        if (sel) await click(sel);
        if (chapter==='return') await click('[data-shot="016"]');
        const focusTarget=dm.locator('#workspace button:visible:not(:disabled)').first();
        await focusTarget.focus();
        const before=await stage();
        await dm.keyboard.press('r');
        await input.waitFor();
        assert.equal(await opened.count(),1,chapter);
        const p=opened.locator('p').filter({hasText:phrase}).first();
        await p.waitFor();
        const fits=await p.evaluate(el=>{
          const parent=document.getElementById('referenceResults');
          const a=parent.getBoundingClientRect(),b=el.getBoundingClientRect();
          return b.top>=a.top && b.bottom<=a.bottom+1 && b.bottom<=innerHeight &&
            parent.scrollWidth<=parent.clientWidth;
        });
        assert.ok(fits,chapter+' '+width+': current line needs extra scrolling');
        await input.fill('塔観測の約束');
        assert.equal(await opened.count(),0);
        assert.equal(await dm.locator('#referenceResults .reference-count').innerText(),'1件');
        await input.fill('');
        await p.waitFor();
        assert.equal(await dm.evaluate(()=>document.activeElement.id),'referenceQuery');
        await dm.keyboard.press('Escape');
        await dm.locator('#referenceDesk').waitFor({state:'hidden'});
        const after=await stage();
        assert.ok(after.slice(0,3).every((v,i)=>v===before[i]),chapter+': stage or projection changed');
        assert.ok(await focusTarget.evaluate(el=>el===document.activeElement),chapter);
      }
      assert.deepEqual(errors,[]);
      console.log('PASS: '+width+'×'+height+' — current lines, scope, keyboard recovery, DM / PL unchanged');
      await ctx.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
