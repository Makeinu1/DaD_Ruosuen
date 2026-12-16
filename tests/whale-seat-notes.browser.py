"""Q21: Run with the local console and Chromium. All actions originate in the real DM UI.
E01_BASE and RUOSUEN_CHROMIUM are required. No test clock, state seeding or production audio.
"""
import os
from playwright.sync_api import sync_playwright

base=os.environ["E01_BASE"]
seat_notes=[
 {"intent":"輪郭を観察、位置はそのまま","effect":"なし","seen":"輪郭だけ"},
 {"intent":"盾で隣をかばう & <記録>","effect":"隣が離れるまで保持","seen":"飛沫のみ"},
 {"intent":"洞窟側へ退避","effect":"遮蔽を出ると変更","seen":"通過は見えず、水音だけ"},
 {"intent":"効果を保つ","effect":"集中。次の自分のターンで確認","seen":"未確認"},
]
fields=("cueIndex","beatIndex","picture","flower","witness","gem","settleWhale","settleBell","minutes","elapsed","whaleLink","projectionHold")
sel="#whaleSeatNotes"
def test(browser,storage):
  context=browser.new_context(viewport={"width":854,"height":480},reduced_motion="reduce")
  if storage: context.add_init_script("Object.defineProperty(globalThis,'BroadcastChannel',{value:undefined,configurable:true});")
  errors=[]
  context.on("page", lambda p:p.on("pageerror", lambda e:errors.append(str(e))))
  dm=context.new_page();dm.set_default_timeout(9000);dm.goto(base+"/dm.html")
  def click(s):dm.locator(s).first.click()
  def pick(key,value):click(f'[data-{key}="{value}"]')
  def state():return dm.evaluate("JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32)")
  with dm.expect_popup() as opener:click("#btnLaunchProj")
  p=opener.value;p.set_default_timeout(9000);p.set_viewport_size({"width":854,"height":480});dm.bring_to_front()
  def projection():return p.evaluate("JSON.parse(localStorage.ruosuen_e01_projector_state_v1)")
  def shown(ident):
    p.wait_for_function("""ident=>[...document.querySelectorAll('.img-layer.visible')].some(i=>i.getAttribute('src').includes('ST-'+ident+'-')&&i.naturalWidth>0)""",arg=ident)
  def black():p.locator('#stage[data-mode="blackout"]').wait_for(state="attached")
  def active_whale():
    pick("jump-chap","lake");shown("010")
    pick("shot","013");shown("013")
    pick("jump-chap","whale");shown("013")
  def field(i,key):return dm.locator(f'{sel} [data-seat="{i}"] [data-whale-note="{key}"]')
  def note_values():
    return [{key:field(i,key).input_value() for key in values} for i,values in enumerate(seat_notes)]
  def projection_clean(proj=None):
    assert not any(v in str(proj or projection()) for v in ("輪郭だけ","水音だけ","飛沫のみ","<記録>"))
    assert p.locator(sel).count()==0
  def go_pick(k):
    pick("beat-select","1");pick("whale-link",k);pick("beat-next","2")
  def business():return {k:state().get(k) for k in ("flower","witness","gem","settleWhale","settleBell","minutes","elapsed")}
  try:
    active_whale()
    panel=dm.locator(sel)
    assert panel.count()==1,"expected an optional DM-only seat memo panel"
    assert panel.locator("input").count()==12 and not panel.evaluate("x=>x.open")
    click(sel+" > summary")
    assert all(not k for row in note_values() for k in row.values())
    pre,picture=state(),projection()
    for i,values in enumerate(seat_notes):
      for key,val in values.items():
        control=field(i,key);control.fill(val)
        assert dm.evaluate("document.activeElement.getAttribute('data-whale-note')")==key
    assert note_values()==seat_notes
    assert state()["whaleSeatNotes"]==seat_notes
    assert {k:state()[k] for k in fields}=={k:pre[k] for k in fields}
    assert projection()==picture
    projection_clean()
    assert dm.evaluate("document.documentElement.scrollWidth<=innerWidth")
    click("#btnTimerGo")
    dm.wait_for_function("document.getElementById('whaleTimerReadout').textContent!=='20s'")
    f=field(3,"effect");f.focus()
    if storage:
      # Live expiry, unmocked. Keep focus and scene, not even an automatic beat change.
      dm.wait_for_function("JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32).timerSec===0",timeout=26000)
      assert state()["beatIndex"]==0 and state()["cueIndex"]==pre["cueIndex"],state()
      assert dm.evaluate("document.activeElement.getAttribute('data-whale-note')")=="effect"
    else:
      click("#btnReferenceDesk")
      paused=state()["timerSec"]
      dm.wait_for_timeout(1100)
      assert state()["timerSec"]==paused and paused<20
      click("#btnReturnToStage")
    assert business()=={k:pre.get(k) for k in business()} and projection()==picture
    assert note_values()==seat_notes
    # Repeated physical clicks still toggle play/pause, and reset is explicit.
    click("#btnTimerRst")
    assert state()["timerSec"]==20 and state()["beatIndex"]==0
    click("#btnTimerGo");click("#btnTimerGo")
    stopped=state()["timerSec"]
    dm.wait_for_timeout(1100)
    assert state()["timerSec"]==stopped and state()["beatIndex"]==0
    assert note_values()==seat_notes and projection()==picture
    # Explicit DM transition; refresh saves, not film/setting state; HTML characters survive safely.
    pick("beat-next","1")
    assert state()["beatIndex"]==1
    dm.reload();dm.locator(sel).wait_for()
    black()  # existing startup guard: never put a saved scene back on screen automatically
    click("#btnBlackout");shown("013")
    if not panel.evaluate("x=>x.open"):click(sel+" > summary")
    assert note_values()==seat_notes and state()["beatIndex"]==1
    projection_clean()
    for mode in ("A","B","C","D"):
      if state()["whaleLink"]!=mode or state()["beatIndex"]!=1:active_whale()
      go_pick(mode)
      assert note_values()==seat_notes
      projection_clean()
      before=business()
      if mode in ("A","B"):
        click("#btnVlcBlack");black()
        assert state()["projectionHold"]
        if mode=="A":
          click("#stopFilm");shown("013")
          assert state()["beatIndex"]==2 and note_values()==seat_notes
          click("#btnVlcBlack");black()
          click("#afterFilm");shown("010")
        else:
          click("#afterFilmOral");p.locator('#stage[data-mode="portraits"]').wait_for(state="attached")
          assert "自由行動" in dm.locator(".beat-card.active").first.inner_text()
      else:
        assert dm.locator("#btnVlcBlack").count()==0
        assert ("工房" if mode=="C" else "Fin.") in dm.locator("#workspace").inner_text()
        click("#skipFilm");shown("013")
      assert not state().get("projectionHold") and business()==before
      assert state()["whaleSeatNotes"]==seat_notes and state()["whaleLink"]==mode
    # Explicit clearing a field never clears other seats, incl. after four alternative rehearsals.
    active_whale()
    if not panel.evaluate("x=>x.open"):click(sel+" > summary")
    assert note_values()==seat_notes
    field(1,"seen").fill("")
    assert state()["whaleSeatNotes"][1]["seen"]==""
    assert state()["whaleSeatNotes"][3]==seat_notes[3]
    projection_clean()
    assert not errors, errors
    print(f"PASS Q21 {'Storage' if storage else 'BC'}: optional 4-seat notes, reload, {'real 20s zero/focus unchanged' if storage else 'question pause'}, A/B/C/D/skip, scene and clock, private projection",flush=True)
  finally:context.close()

with sync_playwright() as pw,pw.chromium.launch(executable_path=os.environ["RUOSUEN_CHROMIUM"],
args=["--enable-unsafe-swiftshader","--mute-audio"]) as b:
  for storage in (False,True):test(b,storage)
