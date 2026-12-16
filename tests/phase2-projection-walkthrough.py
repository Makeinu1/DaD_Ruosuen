"""Exercise both screens of the offline console. Python Playwright is a test dependency."""
import os,sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.getenv('RUOSUEN_CONSOLE_URL','http://127.0.0.1:8765')
width=int(sys.argv[1]) if len(sys.argv)>1 else 1366
out=Path(os.environ['AUDIT_DIR'])
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("RUOSUEN_CHROMIUM","/usr/bin/chromium"),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':width,'height':round(width*9/16)})
 errs=[]
 def watch(q):
  q.on('pageerror',lambda e:errs.append(str(e)))
  q.on('console',lambda e:errs.append(e.text) if e.type=='error' else None)
  q.on('response',lambda r:errs.append(str(r.status)+' '+r.url) if r.status>=400 else None)
 p.context.on('page',watch)
 watch(p);p.set_default_timeout(8500)
 p.goto(base+'/dm.html')
 def click(sel):p.locator(sel).first.click()
 def key(k,v):click('[data-'+k+'="'+v+'"]')
 def chapter(k):key('jump-chap',k)
 def beat(n):key('beat-select',str(n))
 def shot(id):key('shot',id);seen(id)
 def seen(id):
  q.wait_for_selector('#stage[data-mode=image]',state='attached')
  q.wait_for_selector(f'.img-layer.visible[src*="ST-{id}-"]')
  print(id,end=' ',flush=True)
 def nxt():p.wait_for_timeout(520);click('#btnNext')
 def state():return p.evaluate("JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32)")
 def capture(k):
  if q.locator('#stage[data-mode=image]').count():
   q.wait_for_function("()=>{const i=document.querySelector('.img-layer.visible'); return i?.complete && i.naturalWidth>0 && parseFloat(getComputedStyle(i).opacity)>0.97}")
  elif q.locator('#stage[data-mode=webapp]').count():
   q.wait_for_function("()=>{const i=document.getElementById('webappFrame'); return parseFloat(getComputedStyle(i).opacity)>0.97}")
  q.screenshot(path=str(out/(k+'.jpg')),type='jpeg',quality=83,timeout=9000)
  payload=q.evaluate("JSON.parse(localStorage.ruosuen_e01_projector_state_v1)")
  print("\nFRAME",k,{a:payload.get(a) for a in ('mode','mediaId','opCue','motion','cameraTransform')})
  assert not any(x in q.locator('body').inner_text() for x in ('DM限定','非公開19','裁定・','精算額'))
  return payload
 def money(v):assert '精算額 '+str(v)+' GP' in p.inner_text('.settle-total'), p.inner_text('.settle-total')
 def black():q.wait_for_selector('#stage[data-mode=blackout]',state='attached',timeout=4000)
 try:
  assets=p.request.get(base+'/api/assets').json()
  assert len(assets['bgm'])==6 and len(assets['stills'])==24
  for url in assets['bgm'].values():
   assert p.request.get(base+url,headers={'Range':'bytes=0-123'}).status==206
   assert p.evaluate("""url=>new Promise(res=>{const a=new Audio();a.onloadedmetadata=()=>res(a.duration>100);a.onerror=()=>res(false);a.src=url})""",url)
  with p.expect_popup() as pop:click('#btnLaunchProj')
  q=pop.value;q.set_default_timeout(8500);q.wait_for_load_state();black()
  click('#btnLaunchAudio');click('#btnParty')
  for k,v in [('name','ソラ'),('intro','谷から来ました'),('pp','非公開19')]:
   p.locator('[data-pc-field="'+k+'"]').nth(2).fill(v)
  click('#btnCloseParty');click('#btnLaunchStart')
  q.wait_for_selector('#webappFrame.visible')
  capture('01-opening')
  click('#btnApplySuggestedBgm'); p.wait_for_selector('#bgmStatusBadge.playing')
  for _ in range(4):nxt()
  assert '非公開19' not in q.evaluate("localStorage.ruosuen_e01_projector_state_v1")
  q.frame_locator('#webappFrame').locator('#pcSpotName').get_by_text('ソラ').first.wait_for(timeout=6500)
  for cue in range(5,11):
   nxt()
   assert q.evaluate('JSON.parse(localStorage.ruosuen_e01_projector_state_v1).opCue')==cue
  nxt();seen('002');capture('02-inn')
  beat(2);key('jump-cue-id','market');seen('027');key('art','cloth');capture('03-town-market')
  for k,id in [('church','028'),('map_hall','019'),('garland_tower','021')]:
   p.locator('[data-beat-select]').last.click()
   key('jump-cue-id',k);seen(id)
  beat(1);key('jump-cue-id','west_plaza_day');seen('029');nxt();seen('003');key('art','weight');nxt();seen('023');key('art','ship')
  capture('04-descent-cavern');shot('024');assert 'ROUTE ZERO' in p.inner_text('.seq-script-stage') and not p.locator('[data-art=ship]').count()
  click('#btnPrev');seen('023');shot('024');nxt();seen('004')
  for sec,roll in zip('ABC',['37','16','83']):
   nxt();seen('005' if sec=='A' else '006')
   assert 'on' in p.get_attribute(f'[data-rsec="{sec}"]','class').split()
   p.fill('#roadRollInp',roll)
   assert p.is_visible('.d100-result')
  capture('05-road');nxt();seen('007v');capture('06-cave-approach');shot('008');key('art','bone');key('art','trace')
  assert state()['art']['clues']==2
  shot('009v');key('art','night');key('art','floor');capture('07-wolf-hall');shot('012v')
  key('cave-tab','combat')
  for dmg,outcome,hp in [('52','吐き出し',1),('104','即死',0)]:
   p.fill('#wolfDmgInput',dmg);click('#btnWolfApplyDmg')
   assert state()['wolfResult']==outcome and state()['wolfHp']==hp
   click('#btnWolfUndo');assert state()['wolfHp']==52
  key('result','回避')
  click('.journal summary');p.fill('#fiction','20:54');key('mins','5')
  assert '20:59' in p.inner_text('.journal summary')
  p.fill('#lognote','DM限定');chapter('lake');seen('010')
  shot('011');shot('012')
  # Same framing, only the flower region changes on the adopted A2 stills.
  def lake():
   return q.locator('.img-layer.visible').evaluate("""async img=>{
    await img.decode();
    const c=document.createElement('canvas');
    c.width=img.naturalWidth; c.height=img.naturalHeight;
    const ctx=c.getContext('2d');
    ctx.drawImage(img,0,0);
    const sum=x=>ctx.getImageData(x,306,550,326).data.reduce((s,n)=>s+n,0);
    return [sum(0),sum(809)];
   }""")
  left,flower=lake()
  capture('08-1-lake-buds');shot('013');capture('08-2-lake-bloom');opened=lake();assert left==opened[0] and flower!=opened[1]
  assert 'DM限定' not in q.evaluate('localStorage.ruosuen_e01_projector_state_v1')
  for branch in 'ABCD':
   if branch!='A':chapter('lake');shot('013')
   chapter('whale');beat(1);key('whale-link',branch);beat(2)
   if branch=='A':capture('09-1-whale-before-choice')
   if branch in 'AB':
    click('#btnVlcBlack');black();p.keyboard.press('m');chapter('epilogue')
    if branch=='A':capture('09-2-whale-blackout')
    assert state()['projectionHold'] and 'on' in p.get_attribute('#btnMute','class')
    click('#afterFilm');seen('010')
    shot('015')
   else:
    assert not p.locator('#btnVlcBlack').count()
    click('#skipFilm');seen('013')
   assert '自由行動' in p.inner_text('.beat-card.active') and not p.locator('[data-finish]').count()
   assert not state()['witness']
   beat(1);nxt();click('#confirmReturn');seen('006')
   beat(2);shot('016');key('beat-cast','2')
   if branch=='A':
    q.locator('#portraitLayer img[data-id=bell][data-position=right].on-stage').wait_for();capture('10-return-night')
   if branch=='C':
    nxt();key('route','workshop');seen('017');key('work','story');click('[data-movie]');black();click('#afterFilm');seen('017')
    key('flower','none');capture('11-1-workshop');beat(1)
    if p.locator('#btnFinale').count():
     click('#btnFinale');q.locator('#finMark').wait_for();capture('11-2-finale');click('#btnFinale')
    assert p.locator('[data-settle-key=settleBell]').count()==1
   else:
    q.evaluate("""window.sent=[]; window.onstorage=e=>{if(e.key==='ruosuen_e01_projector_state_v1')sent.push(JSON.parse(e.newValue).mediaId)};void 0""")
    click('[data-finish]');black();p.wait_for_timeout(110)
    assert 'E01-ST-017' not in q.evaluate('sent')
    if branch=='D':
     assert 'Fin. 後、希望者のみ' in p.inner_text('#workspace')
     assert not p.locator('[data-movie], #btnVlcBlack').count()
     assert not state()['projectionHold']
   money(0)
   if branch!='D' and state()['blackout']:p.keyboard.press('b')
  assert not state()['witness'] and not state()['gem']
  for f in ['witness','gem']:
   click('[data-flag='+f+']');money(0)
  for k,v in [('Route',20),('Whale',100),('Gem',200)]:
   click('[data-settle-key=settle'+k+'][data-settle-val="'+str(v)+'"]')
  money(320);click('[data-flag=witness]');money(220);click('[data-flag=gem]');money(20)
  p.reload();p.wait_for_selector('.settle-total');black();money(20)
  assert state()['notes']=='DM限定'
  assert state()['rolls']=={'A':'37','B':'16','C':'83'},state()['rolls']
  # Follow the DM's existing guide link. Each print action must expose only its own sheet.
  with p.expect_popup() as page:
   click('#btnSetup');click('#btnPending')
   click('a[href="/field-guide.html"]')
  guide=page.value
  guide.wait_for_load_state()
  guide.evaluate('window.print=()=>{}')  # Do not open a native print dialog.
  for label,role in [('進行表','dm'),('依頼メモ','player'),('リハーサル票','rehearsal')]:
   guide.get_by_role('button',name=label+'だけ印刷').click()
   guide.emulate_media(media='print')
   assert guide.locator('article:visible').evaluate_all('xs=>xs.map(x=>x.id)')==[role]
   if role=='player':
    assert all(word not in guide.inner_text('body') for word in ('リハーサル','鯨','魔石','DM限定','非公開19'))
   guide.emulate_media(media='screen')
   guide.evaluate('window.onafterprint()')
  assert sum(map(int,guide.locator('#rehearsal tbody td:nth-child(2)').all_inner_texts()))==210
  assert not errs,errs[:6]
  print('PASS',width)
 except Exception:
  print('errors',errs[:6], 'state', state()['cueIndex'])
  if os.getenv('AUDIT_DIR'):p.screenshot(path=os.path.join(os.environ['AUDIT_DIR'],'failed-rehearsal.jpg'))
  raise
 finally:b.close()
