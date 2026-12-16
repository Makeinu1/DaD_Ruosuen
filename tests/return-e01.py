"""Run against session-console/serve.py: lake decisions, VLC, HOME and optional workshop."""
import os
from playwright.sync_api import sync_playwright

base = os.getenv('RUOSUEN_CONSOLE_URL', 'http://127.0.0.1:8765')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('RUOSUEN_CHROMIUM','/usr/bin/chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    context = browser.new_context(viewport={'width':1280,'height':720})
    errors = []
    context.on('page',lambda page:page.on('pageerror',lambda err:errors.append(str(err))))
    context.set_default_timeout(12000)
    dm = context.new_page()
    dm.goto(base+'/dm.html')
    def hit(k):
        dm.locator(k).first.click()
    def choose(attr,value):
        hit(f'[data-{attr}="{value}"]')
    def scene(k):
        choose('jump-chap',k)
    def shot(k):
        choose('shot',k)
        visible(k)
    def visible(k):
        screen.wait_for_selector('#stage[data-mode=image]', state='attached')
        screen.wait_for_selector(f'#hdPixelStage[data-scene="E01-ST-{k}"]:visible, .img-layer.visible[src*="ST-{k}"]')
    def still():
        projection = screen.evaluate('JSON.parse(localStorage.ruosuen_e01_projector_state_v1)')
        projection.pop('imageRequest', None)  # Transport id only; compare the entire visible cue.
        return projection
    def wait_cue(cue):
        screen.wait_for_function('k=>JSON.parse(localStorage.ruosuen_e01_projector_state_v1).art?.cue===k',arg=cue)
    def blank():
        screen.wait_for_selector('#stage[data-mode=blackout]',state='attached')
    def state():
        return dm.evaluate('JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32)')
    try:
        with dm.expect_popup() as pop:
            hit('#btnLaunchProj')
        screen=pop.value
        blank()
        hit('#btnLaunchAudio')

        scene('whale')
        visible('010')
        for link,k in zip('ABCD',['012','013','011','010']):
            scene('lake')
            shot(k)
            if k=='012':choose('art','moon')
            old=still()
            scene('whale')
            visible(k)
            assert old==still(),(old,still())
            assert not dm.locator('[data-art=moon]').count()
            hit('#btnTimerGo')
            choose('beat-select','1')
            choose('whale-link',link)
            choose('beat-select','2')
            assert old==still()
            assert 'on' not in (dm.get_attribute('#btnMute','class') or '').split()
            if link in 'AB':
                hit('#btnVlcBlack')
                blank()
                assert 'on' in (dm.get_attribute('#btnMute','class') or '').split()
                if link=='A':
                    screen.close()
                    screen=context.new_page()
                    screen.goto(base+'/projector.html')
                    blank()
                hit('#stopFilm')
                visible(k)
                assert old==still()
                hit('#btnVlcBlack')
                blank()
                hit('#afterFilm')
                shot('015')
            else:
                assert not dm.locator('#btnVlcBlack').count()
                scene('return')
                assert not dm.locator('[data-shot="015"]').count()
                hit('[data-finish]')
                blank()
                assert state()['whaleLink']=='D'
                hit('[data-movie]')
                hit('#afterFilm')
                blank()
            assert state()['elapsed']==0 and not state()['witness']
        scene('whale')
        choose('beat-select','1')
        choose('whale-link','C')
        scene('return')
        shot('010')
        choose('beat-next','1')
        choose('beat-next','2')
        for k in ['010','006']:
            if k=='006':
                shot(k)
                choose('beat-select','2')
            assert not dm.locator('[data-beat-cast="2"],.portrait-host [data-value="bell"]').count()
            assert still()['mediaId']=='E01-ST-'+k and not still()['portraits']
        shot('016')
        assert still()['mediaId']=='E01-ST-016'
        assert 'HOME地上出口' in dm.inner_text('#workspace')
        dm.keyboard.press('b')
        blank()
        hit('[data-finish]')
        assert not state()['skippedVisit'] and state()['blackout']
        assert '投影復帰' in dm.inner_text('#toast')
        dm.keyboard.press('b')
        visible('016')
        assert not dm.is_visible('[data-living-moment=epi_return_party]')
        choose('beat-cast','2')
        assert still()['portraits'][0]['id']=='bell'
        hit('#btnNext')
        choose('route','workshop')
        visible('017')
        assert not dm.is_visible('[data-living-moment=epi_return_party]')
        assert '今年は花なし' not in dm.inner_text('#workspace')
        hit('[data-movie]')
        blank()
        hit('#afterFilm')
        visible('017')
        choose('flower','none')
        assert not dm.locator('[data-work=receive]').count()
        choose('work','story')
        wait_cue('listen')
        assert not dm.is_visible('.reply[open]')
        assert '年渡の鯨' not in dm.inner_text('.reading')
        choose('work','write')
        wait_cue('fold')
        hit('#btnNext')
        wait_cue('give')
        assert 'モグラの寝床' in dm.inner_text('.reading')
        assert 'スープ' not in str(still())
        scene('return')
        shot('016')
        hit('[data-finish]')
        blank()
        assert state()['skippedVisit']
        scene('epilogue')
        visible('017')
        screen.close()
        dm.wait_for_function("()=>!document.body.classList.contains('linked')")
        assert not errors,errors
        print('PASS lake hold, VLC abort and completion, A/B/C/D, no visit, HOME, workshop without flowers')
    finally:
        browser.close()
