"""Projector timing, interrupted decodes and emergency cut. Run against serve.py."""
import os
from playwright.sync_api import sync_playwright

base = os.getenv("RUOSUEN_CONSOLE_URL", "http://127.0.0.1:8765")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("RUOSUEN_CHROMIUM", "/usr/bin/chromium"),
                                 args=["--disable-webgl"])
    screen = browser.new_page()
    errors = []
    screen.on("pageerror", lambda error: errors.append(str(error)))
    screen.goto(base + "/projector.html")
    screen.evaluate("""async () => {
      const {stageCue} = await import('/paint.js');
      const stage = document.querySelector('#stage');
      stage.dataset.mode = 'image';
      const canvas = document.querySelector('#e01Stage'), old = canvas.nextElementSibling;
      let time = 1000, tick, serial = 0;
      performance.now = () => time;
      window.requestAnimationFrame = cb => {tick = cb; return 1};
      window.cancelAnimationFrame = () => {tick = null};
      const sounds = [];
      const show = (id, cue='', motion=true) => stageCue({
        mode:'image', mediaId:'E01-ST-'+id, art:{cue, repeat:++serial}, motion
      }, name => sounds.push(name));
      const at = ms => {time = 1000+ms; tick?.(time)};
      const check = (ok, msg) => {if(!ok)throw Error(msg)};
      await show('003','fuel');
      at(302);
      await show('003','fuel');
      at(500);
      await show('003','weight');
      at(2350);
      at(2690);
      at(2790);
      check(sounds.join() === 'scoop,chain,grate','Lost or repeated contacts '+sounds);
      await show('003','weight',false);
      check(!tick && old.hidden,'Movement left running in still mode');
      const decode = Image.prototype.decode;
      let resume;
      const held = new Promise(resolve => resume=resolve);
      Image.prototype.decode = async function(){
        if(this.src.includes('017_reference'))await held;
        return decode.call(this);
      };
      const delayed = show('017');
      check(canvas.dataset.scene==='003' && !canvas.hidden,'Lost the outgoing frame');
      await stageCue({mode:'blackout'});
      resume();
      await delayed;
      check(canvas.hidden && old.hidden && !tick,'Delayed response exposed the workshop');
      Image.prototype.decode = decode;
      await show('017');
      const sample = c => c.getContext('2d').getImageData(890,130,300,440).data.reduce((n,x)=>n+x,0);
      const face = sample(canvas);
      await show('017','fold');
      check(!old.hidden && sample(old)===face && sample(canvas)!==face,'Wrong cutaway');
      await show('017','give');
      check(!old.hidden && old.getAnimations().length===1,'Overlapping transitions');
      await stageCue({mode:'blackout'});
      check(canvas.hidden && old.hidden && !tick,'Blackout during transition failed');
      await show('012');
      await show('013');
      check(old.hidden && canvas.dataset.scene==='013','Bloom must remain a registered cut');
    }""")
    assert not errors, errors
    browser.close()
    print("PASS overlapping lift cues, paused frame, stale assets, workshop closeup, blackout, registered bloom")
