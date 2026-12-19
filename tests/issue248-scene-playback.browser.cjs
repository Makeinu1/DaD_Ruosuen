// Smoke path through the real DM reader, with a separate player window.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.RUOSUEN_CONSOLE_URL||'http://127.0.0.1:8765';
(async()=>{
 const br=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:['--enable-unsafe-swiftshader']});
 try{
 const ctx=await br.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});const dm=await ctx.newPage();dm.setDefaultTimeout(4000);let passed=0;const errors=[];
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 await dm.goto(base+'/dm.html');
 const click=async s=>dm.locator(s).first().click();
 const [pl]=await Promise.all([dm.waitForEvent('popup'),click('#btnLaunchProj')]);
 const open=async phrase=>{
   const label=await dm.locator('#liveScriptTrigger').textContent();
   await click('#liveScriptTrigger'); const box=dm.locator('#liveScriptReader');
   assert.ok((await box.innerText()).includes(phrase),label+' ↔ '+phrase);
   assert.ok(!(await pl.locator('body').innerText()).includes(phrase));
   console.log('PASS',++passed,label);await click('#liveScriptClose');
 };
 await click('[data-jump-chap="town"]');await open('私、ベルといいます');
 await click('[data-beat-select="1"]');await open('俺からも依頼を上乗せよう');
 await click('[data-beat-select="2"]');await open('地下に潜ったことはあるかい');
 await click('[data-jump-cue-id="map_hall"]');await open('地図に線が引かれているのはここまで');
 await click('[data-beat-select="1"]');await open('今日から使ってくれ');
 await click('[data-jump-cue-id="garland_tower"]');await open('一組につき金貨五枚');
 await click('[data-beat-select="1"]');await open('代表の方のお名前');
 await click('[data-jump-cue-id="west_plaza_day"]');await open('会員証をお持ちの方は無料');
 await click('[data-jump-chap="road"]');await open('ゲートを背にすると');
 await click('[data-jump-chap="cave"]');await open('先へ進む前に');
 await click('[data-shot="008"]');await open('岩床が湿って');
 await click('[data-shot="009v"]');await open('まだこちらを見てはいません');
 await click('[data-jump-chap="lake"]');await open('暗がりの奥まで続く湖');
 for(const [id,str] of [['011a','茎は折れていません'],['011b','二つの星'],['011','さっき調べた'],['010b','岸の方へ寄って'],['011c','五輪ほど'],['012','まだ蕾に'],['012b','少しずつ細ります'],['013','ゆっくり起き上がり']]){
 await click('[data-shot="'+id+'"]');await open(str);
 }
 assert.deepEqual(errors,[]);console.log('PASS',passed,'reading cues; verified in the DM and absent on the projector.');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
