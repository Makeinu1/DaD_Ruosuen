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
        screen.wait_for_selector(f'#hdPixelStage[data-scene="E01-ST-{k}"]:visible, .img-layer.visible[src*="ST-{k}-"]')
    def still():
        projection = screen.evaluate('JSON.parse(localStorage.ruosuen_e01_projector_state_v1)')
        projection.pop('imageRequest', None)  # Transport id only; compare the entire visible cue.
        return projection
    def wait_cue(cue):
        screen.wait_for_function('k=>JSON.parse(localStorage.ruosuen_e01_projector_state_v1).art?.cue===k',arg=cue)
    def blank():
        screen.wait_for_selector('#stage[data-mode=blackout]',state='attached')
    def shore(k):
        if k:
            visible(k)
        else:  # Oral narration, not a blackout lock.
            screen.wait_for_selector('#stage[data-mode=portraits]',state='attached')
            assert not screen.locator('.img-layer.visible, #portraitLayer img').count()
        assert '自由行動' in dm.inner_text('.beat-card.active')
        assert not dm.locator('[data-finish], [data-shot="016"]').count()
        assert not dm.is_visible('#destination') and not dm.is_visible('#btnManualSe')
        assert dm.input_value('#bgmSelect')=='silent' and not dm.is_visible('#bgmPromptBar')
        assert not state()['projectionHold'] and not state()['blackout']
    def state():
        return dm.evaluate('JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32)')
    def new_table():
        # Rehearse mutually exclusive outcomes through the real reset. A second
        # completed screening must never be offered at the same table.
        hit('#btnSetup')
        hit('#btnPending')
        hit('#restartTable')
        dm.wait_for_selector('#confirmDialog[open]')
        with dm.expect_navigation():
            hit('#confirmOk')
        dm.wait_for_selector('#btnLaunchAudio')
        blank()
        hit('#btnLaunchAudio')
        assert not state()['screened']
    try:
        with dm.expect_popup() as pop:
            hit('#btnLaunchProj')
        screen=pop.value
        blank()
        hit('#btnLaunchAudio')

        scene('whale')
        visible('010')
        before_timer = dm.locator('#whaleCueBeforeTimer')
        assert before_timer.is_visible()
        assert all(s in before_timer.inner_text() for s in ('位置と進む向き', '水面の動きや飛沫', '退路と遮蔽物'))
        assert not dm.locator('#whaleCueBeforeFilm').count()
        assert not any(s in str(still()) for s in ('位置と進む向き', '飛沫', '退路と遮蔽物'))
        # Pausing for questions must survive a reload without restarting the clock.
        hit('#btnTimerGo')
        assert dm.is_disabled('#btnNext')
        dm.keyboard.press('ArrowRight')
        dm.wait_for_function("()=>document.querySelector('#whaleTimerReadout').innerText!=='20s'")
        dm.keyboard.press('Space')
        assert '一時停止' in dm.inner_text('#btnTimerGo') and not state()['projectionHold']
        visible('010')
        hit('#btnTimerGo')
        remaining=dm.inner_text('#whaleTimerReadout')
        assert 0 < int(remaining[:-1]) < 20
        before_search = still()
        for question, ruling in [
            ('抱腹絶倒は効く？', '空中に静止'),
            ("Tasha's Hideous Laughter", "空中に静止"),
            ("Tasha’s Hideous Laughter", "空中に静止"),
            ('鯨を拘束すると落ちる？', 'ホバー中なら落下しない'),
        ]:
            dm.fill('#qaSearch', question)
            assert dm.inner_text('.qa-count') == '1件'
            assert ruling in dm.inner_text('.qa-list')
        dm.fill('#qaSearch', '拘束しなくても落ちる？')
        assert dm.inner_text('.qa-count') == '0件'
        dm.locator('#qaSearch').press('Escape')
        assert dm.inner_text('#whaleTimerReadout') == remaining and still() == before_search
        dm.reload()
        dm.wait_for_selector('#btnTimerGo')
        blank()
        dm.keyboard.press('b')
        visible('010')
        dm.wait_for_timeout(1150)
        assert dm.inner_text('#whaleTimerReadout')==remaining and '再開' in dm.inner_text('#btnTimerGo')
        hit('#btnTimerRst')
        assert state()['timerSec']==20 and dm.inner_text('#whaleTimerReadout')=='20s'

        for link,k in zip('ABCD',['012','013','011','010']):
            if link != 'A':
                new_table()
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
            assert not dm.locator('#whaleCueBeforeTimer').count()
            before_film = dm.locator('#whaleCueBeforeFilm')
            assert before_film.is_visible()
            assert all(s in before_film.inner_text() for s in ('上映は任意', '見たいか', '自由行動を続ける'))
            assert not state()['projectionHold'] and old==still()
            assert not any(s in str(still()) for s in ('上映は任意', '映像も見たいか'))
            choose('whale-link',link)
            assert dm.is_disabled('#btnNext')
            choose('beat-select','2')
            assert not dm.locator('#whaleCueBeforeFilm').count()
            assert dm.is_enabled('#btnNext')
            assert old==still()
            assert 'on' not in (dm.get_attribute('#btnMute','class') or '').split()
            if link in 'AB':
                before=state()
                hit('#btnVlcBlack')
                blank()
                assert 'on' in (dm.get_attribute('#btnMute','class') or '').split()
                assert dm.is_disabled('#bgmSelect') and dm.is_disabled('#btnNext')
                assert '散布' in dm.inner_text('#afterFilmPetals')
                dm.keyboard.press('m')
                dm.keyboard.press('b')
                scene('epilogue')
                assert state()['projectionHold'] and dm.inner_text('#bgmStatusBadge')=='消音'
                if link=='A':
                    screen.close()
                    screen=context.new_page()
                    screen.goto(base+'/projector.html')
                    dm.reload()
                    dm.wait_for_selector('#stopFilm')
                    blank()
                    assert dm.inner_text('#bgmStatusBadge')=='消音'
                hit('#stopFilm')
                visible(k)
                assert old==still()
                after=state()
                for field in ('cueIndex','beatIndex','whaleLink','timerSec','picture','art','trail'):
                    assert before[field]==after[field],field
                assert dm.inner_text('#bgmStatusBadge')=='無音'
                hit('#btnVlcBlack')
                blank()
                hit('#afterFilm')
                shore('010')
                shot('015')
                shore('015')
                assert state()['screened']==link
            else:
                assert not dm.locator('#btnVlcBlack').count()
                hit('#skipFilm')
                shore(k)
                assert old==still()
                assert not dm.locator('[data-shot="015"]').count()
                choose('beat-select','1')
                assert not dm.locator('[data-shot="015"]').count() and old==still()
                hit('[data-finish]')
                blank()
                assert state()['whaleLink']=='D'
                assert 'Fin. 後、希望者のみ' in dm.inner_text('#workspace')
                assert not dm.locator('[data-movie], #btnVlcBlack').count()
                assert not state()['projectionHold']
                blank()
            assert state()['elapsed']==0 and not state()['witness'] and state()['settleWhale']==0

        # A skip preserves the current shore. B can be out of sight or see only the aftermath.
        for link in 'AB':
            new_table()
            scene('lake')
            shot('012')
            choose('art','moon')
            old=still()
            scene('whale')
            choose('beat-select','1')
            choose('whale-link',link)
            assert dm.is_disabled('#btnNext')
            choose('beat-select','2')
            assert dm.is_enabled('#btnNext')
            hit('#skipFilm')
            shore('012' if link=='A' else None)
            if link=='A':
                assert old==still()
            scene('whale')
            choose('beat-select','2')
            if link=='B':
                hit('#btnVlcBlack')
                hit('#afterFilmOral')
                shore(None)
                scene('whale')
                choose('beat-select','2')
                assert not dm.locator('#btnVlcBlack').count()
                new_table()
                scene('whale')
                choose('beat-select','1')
                choose('whale-link',link)
                choose('beat-select','2')
                dm.keyboard.press('m')
            hit('#btnVlcBlack')
            blank()
            hit('#afterFilmPetals')
            shore('015')
            assert not state()['witness'] and state()['settleWhale']==0
            if link=='B':
                assert dm.inner_text('#bgmStatusBadge')=='消音'
                dm.keyboard.press('m')
            dm.reload()
            dm.wait_for_selector('[data-shot="015"]')
            blank()
            dm.keyboard.press('b')
            shore('015')
            assert state()['whaleLink']==link and not state()['witness']

        new_table()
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
        assert not dm.locator('#afterFilmPetals').count()
        hit('#afterFilm')
        visible('017')
        assert state()['screened']=='C' and not dm.locator('[data-movie]').count()
        choose('flower','none')
        assert not dm.locator('[data-work=receive]').count()
        choose('work','story')
        wait_cue('listen')
        assert not dm.is_visible('.reply[open]')
        assert '年渡の鯨' not in dm.inner_text('.reading')
        choose('work','write')
        wait_cue('fold')
        dm.wait_for_timeout(400)  # The workshop route and this cue share the 350ms advance guard.
        hit('#btnNext')
        wait_cue('give')
        assert 'モグラの寝床' in dm.inner_text('.reading')
        assert 'スープ' not in str(still())
        scene('return')
        choose('beat-select','2')
        shot('016')
        hit('[data-finish]')
        blank()
        assert state()['skippedVisit']
        # Confirmed evidence and an agreed price survive later edits to the projection.
        hit('[data-flag=witness]')
        hit('[data-settle-key=settleWhale][data-settle-val="50"]')
        scene('whale')
        choose('beat-select','1')
        choose('whale-link','A')
        choose('beat-select','2')
        assert not dm.locator('#btnVlcBlack').count()
        hit('#skipFilm')
        shore('010')
        choose('beat-select','1')
        hit('[data-finish]')
        assert dm.is_checked('[data-flag=witness]') and '精算額 50 GP' in dm.inner_text('.settle-total')
        scene('epilogue')
        visible('017')
        screen.close()
        dm.wait_for_function("()=>!document.body.classList.contains('linked')")
        assert not errors,errors
        print('PASS lake hold, timer pause, VLC abort, reload, skip, A/B/C/D, visible petals vs witness, no visit, HOME, workshop without flowers')
    finally:
        browser.close()
