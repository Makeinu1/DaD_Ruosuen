// Q23: node replay.cjs <label> <http://127.0.0.1:port|wireframe.html>
// Serve console variants separately with their own session-console/serve.py --port N.
const {chromium}=require("playwright"),{pathToFileURL}=require("node:url");
const questions=["薬","タッカーって信用していいの？","あいさつ","地図を買わないと地下へ行けない？","狼を治療したら？","鯨に魔法をかけたい","花が無い","ラウルには会わない"];
const extra=["地図を買わなくても地下に行ける？","狼は治療しません","ラウルには会いたくない","あいさつをしたい","印刷機に魔法をかけたい"];
const [label,base]=process.argv.slice(2),proto=base.endsWith(".html");
if(!proto&&!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw Error("loopback only");
(async()=>{
 const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:["--disable-webgl"]});
 try {
 const c=await b.newContext({viewport:{width:1366,height:768},locale:"ja-JP",reducedMotion:"reduce"});
 const d=await c.newPage();d.setDefaultTimeout(7500);
 const hit=async s=>{await d.locator(s).first().click();await d.waitForTimeout(150)};
 let pl,shot=()=>pl.locator("#stage").getAttribute("data-mode"),start;
 if(proto){await d.goto(pathToFileURL(base).href);await hit("#fullNav");await hit('#dialog [data-full-go="whale"]');await hit("#qaTab");}
 else{
 await d.goto(base+"/dm.html");await d.locator("#chapterTrack .chap-pill.current").first().waitFor({state:"attached"});
 [pl]=await Promise.all([d.waitForEvent("popup"),hit("#btnLaunchProj")]);
 await pl.setViewportSize({width:854,height:480});
 await d.waitForFunction(()=>document.querySelector("#projConnBadge").textContent==="接続中");
 await hit("[data-jump-chap=whale]");await d.waitForTimeout(650);start=await shot();
 }
 const input=d.locator(proto?"#query":"#qaSearch");await input.fill("");await input.focus();
 const cd=await c.newCDPSession(d);
 for(const text of ["か","かが","かがみ","鏡"]){await cd.send("Input.imeSetComposition",{text,selectionStart:text.length,selectionEnd:text.length});await d.waitForTimeout(80)}
 await cd.send("Input.insertText",{text:"鏡"});await cd.detach();
 const ime=await input.inputValue(),sample=[];
 for(const query of ["鏡",...questions,...extra]){
 await input.fill(query);await d.waitForTimeout(125);
 const count=proto?parseInt(await d.locator("#v5SearchCount").textContent(),10):await d.locator("#workspace .qa-item").count();
 const top=(!proto&&count)?(await d.locator("#workspace .qa-item summary").first().innerText()).replace(/\s+/g," "):undefined;
 sample.push({query,count,top});
 }
 const stageMode=proto?undefined:[start,await shot()];
 let interruption;
 if(!proto&&label!=="caba583"){
   await d.keyboard.press("Escape");
   await hit("[data-jump-chap=town]");
   await pl.locator('.img-layer.visible[src*="ST-002-"]').waitFor();
   await hit("#btnNext");await d.locator("#destination").waitFor();
   await d.locator('#destination [data-route="garland_tower"]').focus();
   const take=()=>d.evaluate(()=>[localStorage.ruosuen_e01_dm_presenter_v32,localStorage.ruosuen_e01_projector_state_v1]);
   const before=await take();
   await d.keyboard.press("r");await d.waitForTimeout(200);
   const opened=await d.locator("#referenceDesk").isVisible();
   let towerHits=null;
   if(opened){
     await d.fill("#referenceQuery","標本を見るにはいくらかかる");await d.waitForTimeout(150);
     towerHits=await d.locator("#referenceResults .qa-item").count();
     await d.keyboard.press("Enter");await d.keyboard.press("Escape");await d.waitForTimeout(100);
   }
   const after=await take();
   interruption={opened,towerHits,routeVisible:await d.locator("#destination").isVisible(),focusOnTower:await d.evaluate(()=>document.activeElement.dataset.route==="garland_tower"),sameDM:before[0]!=null&&before[0]===after[0],samePL:before[1]!=null&&before[1]===after[1],still002:await pl.locator('.img-layer.visible[src*="ST-002-"]').isVisible()};
 }
 console.log(JSON.stringify({label,chromium:b.version(),ime,sanity:sample[0],hits:sample.slice(1,9).filter(x=>x.count>0).length,questions:sample.slice(1,9),supplement:sample.slice(9),stageMode,interruption}));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
