"""Q21: use the actual direct-to-localhost DM and its real projector popup, not a seeded save."""
import os
import time
from playwright.sync_api import sync_playwright

def test(browser):
    context = browser.new_context(viewport={"width":1024,"height":600}, reduced_motion="reduce")
    context.set_default_timeout(10000)
    errors=[]
    context.on('page',lambda page:page.on('pageerror',lambda e:errors.append(str(e))))
    dm=context.new_page()
    dm.goto(os.environ['E01_BASE']+'/dm.html')
    def click(q): dm.locator(q).first.click()
    def pick(k,v):click(f'[data-{k}="{v}"]')
    def go(v):pick("jump-chap",v)
    def choose(l):
        pick("beat-select","1");pick("whale-link",l);pick("beat-next","2")
    def state():return dm.evaluate("JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32)")
    def decisions():return tuple(state().get(k) for k in ('witness','flower','settleWhale','settleBell','minutes','elapsed','gem'))
    with dm.expect_popup() as opening:click("#btnLaunchProj")
    p=opening.value
    p.set_viewport_size({"width":854,"height":480});dm.bring_to_front()
    def proj():return p.evaluate("JSON.parse(localStorage.ruosuen_e01_projector_state_v1)")
    def mode(m):p.locator(f'#stage[data-mode="{m}"]').wait_for(state='attached')
    def still(i):
        p.wait_for_function("id=>[...document.querySelectorAll('.img-layer.visible')].some(el=>el.src.includes('ST-'+id+'-')&&el.naturalWidth>0)",arg=i)
    def private():
        assert "仮の宣言" not in str(proj()) and p.locator('#whaleSeatNotes').count()==0
    print('Runtime',browser.version)
    go('lake');still('010');pick('shot','012');still('012');go('whale');still('012')
    click('#whaleSeatNotes > summary')
    field=dm.locator('[data-seat="0"] [data-whale-note="intent"]')
    field.fill('仮の宣言：影を追う。自分の位置をまだ変えない')
    before=decisions()
    click('#btnTimerGo')
    dm.wait_for_function("JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32).timerSec < 20")
    click('#btnReferenceDesk');pause=state()['timerSec']
    dm.locator('#referenceQuery').fill('退避した');dm.keyboard.press("Escape")
    dm.wait_for_timeout(1200);assert pause==state()['timerSec']
    click('#btnBlackout');mode('blackout');dm.reload();mode('blackout');click('#btnBlackout');still('012')
    assert pause==state()['timerSec'] and before==decisions(),state()
    print('PASS question / Esc / blackout / reload',pause)
    click('#btnTimerGo')
    if not dm.locator('#whaleSeatNotes').evaluate('x=>x.open'):click('#whaleSeatNotes > summary')
    field.focus()
    dm.wait_for_function("JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32).timerSec===0",timeout=26000)
    assert dm.evaluate('document.activeElement.dataset.whaleNote')=='intent'
    assert state()['beatIndex']==0 and not state()['projectionHold'] and dm.locator('#btnNext').is_disabled()
    assert decisions()==before;private();still('012')
    print('PASS time zero no penalty / note focus')
    choose('B');click('#btnVlcBlack');mode('blackout')
    assert state()['projectionHold'] and dm.locator('#btnPrev').is_disabled()
    click('#btnReferenceDesk');click('#btnReturnToStage');mode('blackout')
    p.reload();mode('blackout')
    assert state()['projectionHold']
    click('#stopFilm');dm.wait_for_timeout(500)
    print('OBSERVE B interrupt:', proj().get('mode'),proj().get('mediaId'),state()['beatIndex'])
    assert not state()['projectionHold'] and decisions()==before
    choose('D');assert dm.locator('#btnVlcBlack').count()==0
    click('#btnBlackout');mode('blackout');click('#skipFilm')
    assert state()['beatIndex']==2 and state()['blackout']
    click('#btnBlackout');still('012');click('#skipFilm');still('012')
    assert dm.locator('[data-shot="015"],[data-shot="016"]').count()==0
    click('#btnNext');dm.locator('#cancelRoute').wait_for();dm.keyboard.press('Escape')
    still('012');assert decisions()==before;private()
    print('PASS B hold/reconnect -> D / skip blocked during blackout / Esc at return')
    click('#btnPrev');still('012');assert state()['whaleLink']=='D'
    choose('C');click('#skipFilm');still('012')
    assert dm.locator('[data-shot="015"]').count()==0 and not state()['projectionHold']
    go('epilogue')
    click('[data-movie]');mode('blackout');click('#stopFilm')
    assert state()['whaleLink']=='C' and not state()['projectionHold']
    pick('beat-next','1')
    offer='[data-settle-key="settleWhale"][data-settle-val="100"]'
    assert dm.locator(offer).count()==0 and decisions()==before
    click('[data-flag="witness"]');click(offer);assert state()['settleWhale']==100
    click('[data-flag="witness"]');assert decisions()==before
    private()
    print('PASS C workshop / no payment for film / revoke sight resets sale')
    go('lake');still('010');go('whale');still('010');choose('A')
    click('#btnVlcBlack');mode('blackout');dm.reload();mode('blackout')
    click('#afterFilm');still('010')
    assert state()['whaleLink']=='A' and not state()['projectionHold'] and decisions()==before
    print('PASS A handoff / DM reload / no forced scattering')
    print('Witness after:',state()['witness'],'console errors',errors)
    assert not errors
    context.close()

with sync_playwright() as pw, pw.chromium.launch(executable_path=os.environ["RUOSUEN_CHROMIUM"],args=["--enable-unsafe-swiftshader","--mute-audio"]) as browser:
    test(browser)
