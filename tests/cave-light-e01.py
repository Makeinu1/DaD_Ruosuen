"""Two-window A2 light regression. Start session-console/serve.py; requires Playwright and Pillow."""
from io import BytesIO
import os
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

base = os.getenv('RUOSUEN_CONSOLE_URL', 'http://127.0.0.1:8765')
def mean(frame):
    return ImageStat.Stat(frame.convert('L')).mean[0]

def diff(a, b):
    return mean(ImageChops.difference(a, b))

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('RUOSUEN_CHROMIUM', '/usr/bin/chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    ctx = browser.new_context(viewport={'width':1280, 'height':720})
    errors = []
    ctx.on('page', lambda page: page.on('pageerror', lambda err: errors.append(str(err))))
    ctx.set_default_timeout(8500)
    dm = ctx.new_page()
    dm.goto(base+'/dm.html')
    def tap(selector):
        dm.locator(selector).first.click()

    def visible(scene):
        screen.wait_for_selector(f'#stage[data-mode=image] .img-layer.visible[src*="ST-{scene}"]')
        screen.wait_for_function("""() => [...document.querySelectorAll('.img-layer')].every(
            el => getComputedStyle(el).opacity === (el.classList.contains('visible') ? '1' : '0'))""")

    def frame(name=''):
        screen.wait_for_timeout(100)
        # Caption, image, and portrait dissolves finish independently of the DM
        # click. Let finite transitions finish but do not stop the live torch.
        screen.wait_for_function("""() => !document.getAnimations().some(a =>
            a.playState === 'running' && Number.isFinite(a.effect.getComputedTiming().endTime))""")
        image = Image.open(BytesIO(screen.screenshot())).convert('RGB')
        if name and os.getenv('AUDIT_DIR'):
            image.save(os.path.join(os.environ['AUDIT_DIR'], 'cave-'+name+'.png'))
        return image

    def act(name):
        tap(f'[data-art={name}]')
        assert dm.locator('[data-art]:is([data-art=night],[data-art=floor],[data-art=cover],[data-art=torch])[aria-pressed=true]').count() <= 1

    def toggle_motion():
        tap('#btnSetup')
        tap('#motionEnabled')
        tap('#btnSetup')

    try:
        with dm.expect_popup() as pop:
            tap('#btnLaunchProj')
        screen = pop.value
        screen.set_viewport_size({'width':480, 'height':270})
        tap('#btnLaunchAudio')
        if dm.is_checked('#motionEnabled'):
            toggle_motion()
        tap('[data-jump-chap=cave]')
        for scene in ('008', '009v'):
            tap(f'[data-shot="{scene}"]')
            visible(scene)
            lamp = frame(scene+'-lamp')
            if scene == '008':
                act('bone')
                screen.wait_for_selector('#projCaption.on.op-top')
                assert '骨' in screen.inner_text('#projCaption')
                assert screen.locator('#portraitLayer [data-id=cave_traces]').count() == 1
                act('trace')
                screen.wait_for_selector('#projCaption.on:not(.op-top)')
                assert '革紐' in screen.inner_text('#projCaption')
                assert 'clues' not in screen.evaluate('localStorage.ruosuen_e01_projector_state_v1')
                act('none')
                screen.wait_for_selector('#projCaption.on, #portraitLayer img', state='detached')
                screen.wait_for_function("getComputedStyle(document.querySelector('#projCaption')).opacity==='0'")
                assert diff(frame(), lamp) == 0, 'clearing the public discovery must restore the original painting'
            act('cover')
            art = dm.evaluate('JSON.parse(localStorage.ruosuen_e01_projector_state_v1).art')
            assert art['cover'] and not {'clues','beforeCover'}.intersection(art)
            covered = frame(scene+'-covered')
            assert 20 < mean(covered) < mean(lamp)-8
            act('cover')
            assert diff(frame(), lamp) == 0
            act('torch')
            torch = frame(scene+'-torch')
            assert mean(torch) > mean(lamp)+2
            act('night')
            night = frame(scene+'-night')
            assert mean(ImageChops.difference(night.getchannel('R'), night.getchannel('B'))) < 1
            assert diff(night, covered) > 8
            assert diff(frame(), night) == 0
            print(scene, 'lamp / covered / torch / night', [round(mean(im),1) for im in (lamp,covered,torch,night)])
            act('night')
        act('floor')
        floor = frame('009v-floor')
        assert mean(floor.crop((175,205,305,260))) > mean(lamp.crop((175,205,305,260)))
        act('cover')
        act('cover')
        assert diff(frame(), floor) < 1.5  # Chromium may resample a fresh layer slightly.
        dm.keyboard.press('b')
        screen.wait_for_selector('#stage[data-mode=blackout]', state='attached')
        assert mean(frame()) == 0
        dm.keyboard.press('b')
        visible('009v')
        assert diff(frame(), floor) < 1.5  # Chromium may resample a fresh layer slightly.
        screen.reload()
        visible('009v')
        assert diff(frame(), floor) < 1.5  # Chromium may resample a fresh layer slightly.
        tap('#btnPrev')
        visible('008')
        toggle_motion()
        act('torch')
        start = frame()
        screen.wait_for_timeout(800)
        assert diff(frame(), start) > 0
        screen.emulate_media(reduced_motion='reduce')
        steady = frame()
        screen.wait_for_timeout(800)
        assert diff(frame(), steady) == 0
        act('cover')
        assert mean(frame()) < mean(steady) - 8
        act('cover')
        assert diff(frame(), steady) < 1.5
        tap('[data-jump-chap=lake]')
        visible('010')
        assert not screen.locator('.img-layer.visible').evaluate("el=>el.style.filter")
        assert not screen.locator('#stillPlane canvas:visible').count()
        assert not errors, errors
        print('PASS: controls, blackout, reconnect, back, reduced motion, exit')
    finally:
        browser.close()
