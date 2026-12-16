// Q23. Run locally with one console server per commit or a standalone #197 file.
const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const [label,root,probe] = process.argv.slice(2), wire = root?.endsWith('.html');
if(!label || (!wire && !/^http:\/\/127\.0\.0\.1:\d+$/.test(root))) throw Error('Usage: node fourway.cjs <commit> <http://127.0.0.1:PORT|wireframe.html>');
const queries = ['薬','タッカーって信用していいの？','あいさつ','地図を買わないと地下へ行けない？','狼を治療したら？','鯨に魔法をかけたい','花が無い','ラウルには会わない'];
const clock = wire ? '#fullClock':'#whaleTimerReadout', go = wire?'#whaleTimer':'#btnTimerGo';
const search = wire?'#query':'#qaSearch', reference = wire?'#qaTab':'#btnReferenceDesk';
(async()=>{
  const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:['--disable-webgl']});
  try {
    const ctx=await b.newContext({locale:'ja-JP',reducedMotion:'reduce',viewport:{width:1366,height:768}});
    await ctx.route('**/*', r => (wire ? r.request().url().startsWith('file:') : r.request().url().startsWith(root+'/'))?r.continue():r.abort());
    const dm=await ctx.newPage();
    dm.setDefaultTimeout(12000);
    const result={label,chromium:b.version(),wire};
    const tap=async selector=>{await dm.locator(selector).first().click();await dm.waitForTimeout(140);};
    let pl;
    if(wire) {
      await dm.goto(pathToFileURL(root).href); await tap('#fullNav'); await tap('#dialog [data-full-go="whale"]');
    } else {
      await dm.goto(root+'/dm.html');
      await dm.waitForSelector('#chapterTrack .chap-pill.current',{state:'attached'});
      [pl]=await Promise.all([dm.waitForEvent('popup'),tap('#btnLaunchProj')]);
      await pl.setViewportSize({width:854,height:480});
      await dm.waitForFunction(()=>document.querySelector('#projConnBadge').textContent==='接続中');
      await tap('[data-jump-chap=whale]');
    }
    await dm.locator(go).first().waitFor();
    await dm.waitForTimeout(600);
    const stage=()=>pl?.locator('#stage').getAttribute('data-mode');
    result.modeBefore=await stage();
    const layout=()=>dm.evaluate(({clock,go,reference})=>{
      const centerHit=selector=>{
        const e=document.querySelector(selector);if(!e)return null;
        const r=e.getBoundingClientRect();
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        return [Math.round(r.top),Math.round(r.bottom),!!hit && (hit===e || e.contains(hit))];
      };
      return {width:innerWidth,height:innerHeight,clock:centerHit(clock),go:centerHit(go),reference:centerHit(reference)};
    },{clock,go,reference});
    result.layout=[];
    for(const [width,height] of [[1366,768],[1024,600],[854,480]]){
      await dm.setViewportSize({width,height});await dm.waitForTimeout(300);
      result.layout.push(await layout());
    }
    await dm.setViewportSize({width:1366,height:768});await dm.waitForTimeout(200);
    if(probe==='edge') {
      await dm.setViewportSize({width:854,height:480});await dm.waitForTimeout(300);
      await tap(go);await dm.waitForTimeout(250);
      const afterStart=await layout();
      await tap(go);
      let cave=null;
      if (!wire) {
        await tap('[data-jump-chap=cave]');
        const visible=s=>pl.locator('.img-layer.visible[src*="ST-'+s+'-"]');
        await visible('007v').waitFor({timeout:12000});
        await dm.waitForTimeout(650);
        await tap('#btnNext');
        await dm.waitForTimeout(1600);
        cave={held007v:await visible('007v').isVisible(),lake010:await visible('010').isVisible(),asks:await dm.locator('#confirmCaveExit').isVisible()};
      }
      console.log(JSON.stringify({label,afterStart,cave}));return;
    }
    const read=()=>dm.locator(clock).first().innerText();
    const toggleText=()=>dm.locator(go).first().innerText();
    const initial=await read();await tap(go);
    await dm.waitForFunction(({clock,initial})=>document.querySelector(clock).innerText!==initial,{clock,initial});
    await tap(go);
    const paused=await read(),pausedLabel=await toggleText();
    await dm.waitForTimeout(1300);
    const held=await read();await tap(go);
    await dm.waitForFunction(({clock,held})=>document.querySelector(clock).innerText!==held,{clock,held});
    const resumed=await read();
    result.manual={initial,paused,pausedLabel,held,resumed};
    if(wire) await tap('#qaTab');else await dm.locator(search).first().click();
    await dm.locator(search).first().fill('薬');
    await dm.waitForTimeout(1500);
    if(wire)await tap('#stageTab');
    result.inline={before:resumed,after:await read(),label:await toggleText()};
    if(/一時停止|質問のため停止/.test(result.inline.label)) await tap(go);
    if(wire)await tap('#qaTab');
    result.hits=[];
    for(const q of queries) {
      await dm.locator(search).first().fill(q);await dm.waitForTimeout(180);
      const n=wire? parseInt(await dm.locator('#v5SearchCount').textContent(),10) : await dm.locator('#workspace .qa-item').count();
      if(!Number.isInteger(n))throw Error('count missing: '+q);
      result.hits.push(n);
    }
    result.modeAfter=await stage();
    if(!wire && await dm.locator(reference).count()){
      await dm.locator(search).first().fill('');
      await tap(go); const t0=await read();
      await dm.waitForFunction(({clock,t0})=>document.querySelector(clock).innerText!==t0,{clock,t0});
      await tap(reference);await dm.locator('#referenceDesk').waitFor();
      const atDesk=await read();
      await dm.fill('#referenceQuery','薬');await dm.waitForTimeout(1400);
      await dm.keyboard.press('Escape');await dm.waitForTimeout(200);
      result.desk={atDesk,after:await read(),label:await toggleText(),mode:await stage()};
    }
    console.log(JSON.stringify(result));
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
