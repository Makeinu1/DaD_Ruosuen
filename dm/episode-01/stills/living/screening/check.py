"""Chromium smoke test for the single-file DM screening. No network or repository writes."""
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1]).read_bytes()
url = 'https://screening.invalid/'
requests = []
errors = []

def serve(route):
    requests.append(route.request.url)
    if route.request.url.split('#')[0] == url:
        route.fulfill(body=html, content_type='text/html; charset=utf-8')
    else:
        route.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    context = browser.new_context(viewport={'width': 1366, 'height': 850}, reduced_motion='reduce')
    context.route('**/*', serve)
    context.on('weberror', lambda e: errors.append(str(e.error)))
    desk = context.new_page()
    desk.goto(url)
    desk.wait_for_function('ready && state.paused')
    with desk.expect_popup() as popup:
        desk.click('#project')
    screen = popup.value
    screen.wait_for_load_state()
    screen.wait_for_function('ready && state.paused')
    assert not screen.locator('header, nav, button, p, footer').evaluate_all(
        'els=>els.some(e=>e.getClientRects().length)')
    assert screen.evaluate('canvas.width===1920 && canvas.height===1080')
    desk.click('#black')
    screen.wait_for_function("state.black && ctx.getImageData(960,540,1,1).data[0]===0")
    desk.click('#black')
    desk.click('#mono')
    screen.wait_for_function('!state.black')
    assert 'grayscale' not in screen.locator('canvas').evaluate('e=>e.style.filter')
    desk.click('#mono')
    scenes = desk.evaluate('sequence')
    assert len(scenes) == 17
    frames = "canvas.toDataURL('image/jpeg',.6)"
    for scene in scenes:
        desk.click(f'nav [data-id="{scene}"]')
        desk.wait_for_function('ready')
        screen.wait_for_function('id=>ready && state.id===id', arg=scene)
        assert screen.evaluate('state.clues===0 && !state.floor && !state.cue')
        # Compare two deterministic instants before selecting actions like full darkness.
        a, b = desk.evaluate("([a,b])=>[a,b].map(t=>{state.t=t;draw();return " + frames + "})", [8,12])
        assert a != b, scene
        if scene in ['004','005','006','007v','008','009v','012v']:
            assert desk.evaluate('''()=>{
              const orig=state.mossOff;
              state.mossOff=false;draw();const a=canvas.toDataURL();
              state.mossOff=true;draw();const b=canvas.toDataURL();
              state.mossOff=orig;draw();return a!==b;
            }'''),scene
        if scene=='003':
            # Test the actual cable cores, excluding changes to the passing wall.
            ratios=desk.evaluate("""()=>{
             const rects=[[204,178,11,165],[231,178,11,165],[1563,69,10,289],
                          [1582,69,10,289],[1367,468,43,95],[1480,482,91,137]];
             function sample(t){
              state.t=t;draw();return rects.map(box=>ctx.getImageData(
                 ...box.map(x=>Math.round(x*1920/1672))).data)
             }
             const ref=sample(3.21);
             return sample(3.67).map((pixels,k)=>{
               let n=0;
               for(let i=0;i<pixels.length;i+=4)if(Math.abs(pixels[i]-ref[k][i])>=10)n++;
               return n*4/pixels.length;
             })
            }""")
            print('Hoist motion by region',ratios)
            assert min(ratios)>.1
        if scene=='008':
            checks=desk.evaluate("""()=>{
              const regions=[[200,300,208,138],[203,607,145,81],[491,727,336,117]];
              function read(clues){
                state.clues=clues;draw();return regions.map(box=>ctx.getImageData(
                  ...box.map(x=>Math.round(x*1920/1672))).data)
              }
              const empty=read(0),first=read(1),last=read(2);
              state.clues=0;draw();
              return first.map((a,k)=>[empty[k],last[k]].map(arr=>a.some((x,i)=>Math.abs(x-arr[i])>14)))
            }""")
            assert checks[0]==checks[1]==[False,True] and checks[2][0],checks
        if scene=='017':
            assert desk.evaluate("""()=>{
              const unique=new Set();
              for(const cue of ['','look','listen','thank','fold','give']){
                state.cue=cue;state.start=state.t-.62;draw();
                const p=ctx.getImageData(827,127,563,575).data;
                let sum=0;for(let j=0;j<p.length;j+=36)sum+=p[j];
                unique.add(sum)
              }
              state.cue='';state.start=0;draw();return unique.size===6;
            }""")
        for key in desk.locator('#acts button').evaluate_all('bs=>bs.map(b=>b.dataset.key)'):
            if key == 'open':
                continue
            desk.click(f'[data-key="{key}"]')
            screen.wait_for_function("s=>ready && JSON.stringify(state)===s",
                                     arg=desk.evaluate("JSON.stringify(state)"))
            assert screen.evaluate(frames) == desk.evaluate('draw();'+frames), (scene,key)
    desk.click('[data-id="003"]')
    desk.click('[data-key="open"]')
    screen.wait_for_function("state.id==='023' && ready")
    desk.click('#pause')
    screen.wait_for_function('state.t>.4')
    desk.click('#pause')
    screen.wait_for_function('state.paused')
    t = screen.evaluate('state.t')
    screen.wait_for_timeout(150)
    assert t == screen.evaluate('state.t')
    desk.set_viewport_size({'width':390, 'height':840})
    assert desk.evaluate('document.body.scrollWidth<=innerWidth')
    assert not errors, errors
    assert all(r.split('#')[0] == url for r in requests), requests
    print('OK — 17 scenes, motion, controls, projection, blackout, pause, mobile width, isolated HTML')
    browser.close()
