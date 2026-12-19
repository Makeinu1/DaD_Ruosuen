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
      // A2 plates own the lift, lamp and flower cuts. Only the cave exit still
      // runs through the older paint.js canvas. It must relinquish the stage.
      let tick, serial = 0;
      window.requestAnimationFrame = cb => {tick = cb; return 1};
      window.cancelAnimationFrame = () => {tick = null};
      const sounds = [];
      const show = (id, cue='', motion=true) => stageCue({
        mode:'image', mediaId:'E01-ST-'+id, art:{cue, repeat:++serial}, motion
      }, name => sounds.push(name));
      const check = (ok, msg) => {if(!ok)throw Error(msg)};
      const clear = () => canvas.hidden && old.hidden && !tick && !canvas.dataset.scene;
      for (const cue of ['fuel','fuel','weight']) {
        await show('003',cue);
        check(clear() && !sounds.length,'Obsolete lift or doubled contacts');
      }
      const decode = Image.prototype.decode;
      let resume, blocked = false;
      const held = new Promise(resolve => resume=resolve);
      Image.prototype.decode = async function(){
        if(this.src.includes('012v_M')) {blocked=true;await held;}
        return decode.call(this);
      };
      const delayed = show('012v');
      check(blocked,'The interrupted load must reach the actual exit plate');
      await stageCue({mode:'blackout'});
      resume();
      await delayed;
      check(clear(),'Delayed cave exit exposed after blackout');
      Image.prototype.decode = decode;
      await show('012v');
      check(canvas.dataset.scene==='012v' && !canvas.hidden && tick,'Missing live cave exit');
      const stale = tick;
      await show('012v','',false);
      check(!canvas.hidden && !tick,'Movement left running in still mode');
      for (const [id,cue] of [['017','fold'],['017','give'],['012',''],['013','']]) {
        await show(id,cue);
        stale(performance.now()+500);
        check(clear(),'Obsolete stage or delayed frame covered '+id);
      }
      check(!sounds.length,'Obsolete cue played');
    }""")
    assert not errors, errors
    browser.close()
    print("PASS no duplicate lift, real cave exit, paused frame, stale decodes and callbacks, blackout, A2 and bloom")
