"""Branch, visibility, and timing checks for both rehearsal windows."""
import os
from playwright.sync_api import sync_playwright

base = os.getenv('RUOSUEN_CONSOLE_URL', 'http://127.0.0.1:8765')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('RUOSUEN_CHROMIUM','/usr/bin/chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    context = browser.new_context(viewport={'width':1280,'height':720})
    errors = []
    context.on('page',lambda page:page.on('pageerror',lambda err:errors.append(str(err))))
    context.set_default_timeout(9500)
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
        if k=='002':
            screen.wait_for_selector('.img-layer.visible[src*="ST-002"]')
            return
        screen.wait_for_selector(f'#e01Stage[data-scene="{k}"]:visible')
    def still():
        return screen.evaluate('JSON.parse(localStorage.ruosuen_e01_projector_state_v1)')
    def blank():
        screen.wait_for_selector('#stage[data-mode=blackout]',state='attached')
    def capture(name):
        if os.getenv('AUDIT_DIR'):
            dm.screenshot(path=os.path.join(os.environ['AUDIT_DIR'],name+'.jpg'))
    try:
        with dm.expect_popup() as pop:
            hit('#btnLaunchProj')
        screen=pop.value
        blank()
        hit('#btnLaunchAudio')
        scene('town')
        assert not dm.is_visible('#bgmPromptMissingBadge')
        choose('beat-select','2')
        hit('#btnNext')
        capture('choose')
        assert still()['mediaId']=='E01-ST-002'
        choose('route','market')
        visible('027')
        hit('#btnPrev')
        assert still()['mediaId']=='E01-ST-002' and dm.is_visible('[data-jump-cue-id=church]')
        choose('jump-cue-id','church')
        visible('028')
        hit('#btnNext')
        dm.keyboard.press('b')
        blank()
        dm.keyboard.press('b')
        visible('028')
        scene('road')
        for sec,value in [('A','１３'),('B','97'),('C','100')]:
            choose('rsec',sec)
            dm.fill('#roadRollInp',value)
            assert dm.is_visible('.d100-result')
        choose('rsec','B')
        assert dm.input_value('#roadRollInp')=='97'
        dm.fill('#roadRollInp','101')
        assert dm.is_visible('[role=alert]') and not dm.is_visible('.d100-result')
        scene('home')
        visible('003')
        def sample():
            return screen.evaluate("""()=>[232,1555].map(x=>document.querySelector('#e01Stage')
                .getContext('2d').getImageData(x,120,64,296).data.reduce((s,v,i)=>s+(i%61)*v,0))""")
        a=sample()
        screen.wait_for_timeout(1100)
        assert a!=sample()
        scene('cave')
        visible('007v')
        assert not dm.is_visible('#btnManualSe')
        shot('008')
        choose('art','bone')
        assert '12' in dm.inner_text('.sense')
        hit('#btnManualSe')
        choose('art','cover')
        shot('009v')
        assert still()['art']['cover']==1
        hit('#btnPrev')
        visible('008')
        assert still()['art']['clues']==1
        assert all(token not in str(still()) for token in ['受動','冒険者','捜査','DC12'])
        scene('lake')
        shot('012')
        choose('art','moon')
        screen.wait_for_timeout(3100)
        capture('moon')
        if os.getenv('AUDIT_DIR'):
            screen.screenshot(path=os.path.join(os.environ['AUDIT_DIR'],'light.jpg'))
        assert still()['mediaId']=='E01-ST-012'
        choose('beat-select','4')
        assert still()['mediaId']=='E01-ST-012'
        dm.keyboard.press('b')
        blank()
        screen.wait_for_timeout(3600)
        assert not screen.is_visible('#e01Stage')
        dm.keyboard.press('b')
        visible('012')
        shot('013')
        hit('#btnPrev')
        visible('012')
        scene('return')
        shot('001')
        assert not dm.is_visible('[data-living-moment=epi_return_party]')
        hit('#btnNext')
        choose('route','workshop')
        visible('017')
        assert not dm.is_visible('[data-living-moment=epi_return_party]')
        assert '今年は花なし' not in dm.inner_text('#workspace')
        choose('flower','none')
        assert not dm.locator('[data-work=receive]').count()
        hit('#btnNext')
        assert not dm.is_visible('.reply[open]')
        assert '年渡の鯨' not in dm.inner_text('.reading')
        assert still()['art']['cue']=='listen'
        capture('story')
        choose('work','write')
        assert still()['art']['cue']=='fold'
        dm.wait_for_timeout(400)
        hit('#btnNext')
        assert still()['art']['cue']=='give'
        screen.close()
        dm.wait_for_function("()=>!document.body.classList.contains('linked')")
        assert not errors,errors
        print('PASS routes, mode changes, D100, lift, clues, mask, moon, blackout, workshop, disconnect')
    finally:
        browser.close()
