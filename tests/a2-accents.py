"""Against session-console/serve.py: python3 tests/a2-accents.py (Playwright + Pillow)."""
from io import BytesIO
import os

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright


def guests(dm, screen):
    # Sample the transparent guest plane, not flicker from the hearth below it.
    screen.wait_for_selector('.img-layer.visible[src*="ST-002"]')
    regions = screen.evaluate("""async () => {
      const turns = [], until = performance.now() + 11500;
      while (performance.now() < until && turns.length < 3) {
        await new Promise(r => setTimeout(r, 65));
        const layer = document.querySelector('#innGuests:not([hidden])');
        if (!layer) continue;
        const ctx = layer.getContext('2d');
        const has = (x,w) => ctx.getImageData(x,0,w,180).data.some((v,i)=>i%4===3 && v>0);
        const actors = [[450,200],[0,131],[157,93]].map(([x,w])=>has(x,w));
        if (has(250,200) || actors.filter(Boolean).length !== 1) throw Error('overlapping guest motion');
        const actor = actors.indexOf(true);
        if (turns.at(-1) !== actor) turns.push(actor);
      }
      return turns;
    }""")
    assert regions == [0, 1, 2], regions
    assert screen.locator('#hdPixelStage').is_hidden()
    screen.emulate_media(reduced_motion='reduce')
    screen.wait_for_selector('#innGuests', state='detached')
    screen.emulate_media(reduced_motion='no-preference')
    screen.wait_for_selector('#innGuests')
    dm.click('#btnSetup')
    dm.uncheck('#motionEnabled')
    screen.wait_for_selector('#innGuests', state='detached')
    dm.check('#motionEnabled')
    dm.click('#btnSetup')
    screen.wait_for_selector('#innGuests')
    dm.click('#btnBlackout')
    screen.wait_for_selector('#innGuests', state='detached')
    dm.click('#btnBlackout')
    screen.reload()
    screen.wait_for_selector('#innGuests')
    print('002 PASS: dragonborn, elf, toast; motion, blackout, reconnect')


def measure(dm, screen, scene, bounds, peak):
    screen.wait_for_selector(f'#stillPlane[data-accent="E01-ST-{scene}"]')
    screen.wait_for_function("""() => [...document.querySelectorAll('.img-layer')].every(
        el => getComputedStyle(el).opacity === (el.classList.contains('visible')?'1':'0'))""")

    def frame(phase=None):
        if phase is not None:
            screen.evaluate("""p => {
              const a = document.querySelector('#stillPlane').getAnimations({subtree:true})
                  .find(a => ['pot-steam','desk-lamp'].includes(a.animationName));
              a.pause(); a.currentTime = p * a.effect.getTiming().duration;
            }""", phase)
        return Image.open(BytesIO(screen.screenshot())).convert('RGB')

    base, bright = frame(0), frame(peak)
    delta = ImageChops.difference(base, bright)
    box = delta.getbbox()
    x, y, right, bottom = bounds
    assert box and x <= box[0] < box[2] <= right and y <= box[1] < box[3] <= bottom, box
    red, green, blue = delta.crop(box).split()
    changed = sum(ImageChops.lighter(red, ImageChops.lighter(green, blue)).histogram()[1:])
    print(scene, 'pixels changed, bounds, peak RGB delta:', changed, box, delta.getextrema())
    screen.emulate_media(reduced_motion='reduce')
    reduced = frame()
    screen.emulate_media(reduced_motion='no-preference')
    dm.click('#btnSetup')
    dm.uncheck('#motionEnabled')
    screen.wait_for_selector('#stillPlane[data-accent]', state='detached')
    off = frame()
    assert ImageChops.difference(reduced, off).getbbox() is None
    assert ImageChops.difference(bright, off).getbbox()
    screen.wait_for_timeout(500)
    assert ImageChops.difference(frame(), off).getbbox() is None
    dm.check('#motionEnabled')
    dm.click('#btnSetup')
    screen.wait_for_selector('#stillPlane[data-accent]')
    dm.click('#btnBlackout')
    screen.wait_for_selector('#stage[data-mode=blackout]', state='attached')
    assert not screen.locator('#stillPlane[data-accent]').count()
    dm.click('#btnBlackout')
    screen.reload()
    screen.wait_for_selector(f'#stillPlane[data-accent="E01-ST-{scene}"]')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('RUOSUEN_CHROMIUM','/usr/bin/chromium'))
    dm = browser.new_page(viewport={'width':1366,'height':768})
    dm.set_default_timeout(6500)
    dm.goto(os.getenv('RUOSUEN_CONSOLE_URL','http://127.0.0.1:8765') + '/dm.html')
    with dm.expect_popup() as popup:
        dm.click('#btnLaunchProj')
    screen = popup.value
    screen.set_default_timeout(6500)
    screen.set_viewport_size({'width':1672,'height':941})
    dm.click('#btnLaunchAudio')
    dm.click('[data-jump-chap=town]')
    guests(dm, screen)
    dm.click('[data-beat-select="2"]')
    dm.click('[data-jump-cue-id=market]')
    screen.wait_for_selector('#innGuests', state='detached')
    measure(dm, screen, '027', (409, 239, 482, 375), .29)
    dm.click('[data-jump-chap=epilogue]')
    # The ensemble room (017-C) has the left desk lamp at 13% x 38.8%.
    screen.wait_for_selector('#stage[data-workshop="ensemble"]')
    measure(dm, screen, '017', (216, 364, 318, 509), .18)
    dm.click('[data-jump-chap=lake]')
    screen.wait_for_selector('.img-layer.visible[src*="ST-010"]')
    assert not screen.locator('#stillPlane[data-accent]').count()
    browser.close()
