"""Exercise both screens of the offline console. Python Playwright is a test dependency."""
import os,sys
from playwright.sync_api import sync_playwright
base=os.getenv('RUOSUEN_CONSOLE_URL','http://127.0.0.1:18765')
width=int(sys.argv[1]) if len(sys.argv)>1 else 1366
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
  if id=='002':
   q.wait_for_selector('.img-layer.visible[src*="ST-002"]');return
  q.wait_for_selector('#e01Stage[data-scene="'+id+'"]:visible',timeout=8000)
  assert q.evaluate("document.querySelector('#stage').dataset.mode")=='image'
  print(id,end=' ',flush=True)
 def nxt():p.wait_for_timeout(520);click('#btnNext')
 def state():return p.evaluate("JSON.parse(localStorage.ruosuen_e01_dm_presenter_v32)")
 def money(v):assert '精算額 '+str(v)+' GP' in p.inner_text('.settle-total'), p.inner_text('.settle-total')
 def black():q.wait_for_selector('#stage[data-mode=blackout]',state='attached',timeout=4000)
 try:
  assets=p.request.get(base+'/api/assets').json()
  assert len(assets['bgm'])==6 and len(assets['stills'])==22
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
  click('#btnApplySuggestedBgm'); p.wait_for_selector('#bgmStatusBadge.playing')
  for _ in range(4):nxt()
  assert '非公開19' not in q.evaluate("localStorage.ruosuen_e01_projector_state_v1")
  q.frame_locator('#webappFrame').locator('#pcSpotName').get_by_text('ソラ').first.wait_for(timeout=6500)
  for _ in range(6):nxt()
  chapter('town');seen('002')
  beat(2);key('jump-cue-id','market');seen('027');key('art','cloth')
  for k,id in [('church','028'),('map_hall','019'),('garland_tower','021')]:
   p.locator('[data-beat-select]').last.click()
   key('jump-cue-id',k);seen(id)
  chapter('home');seen('003');key('art','weight');nxt();seen('023');key('art','ship')
  shot('024');assert 'ROUTE ZERO' in p.inner_text('.seq-script-stage') and not p.locator('[data-art=ship]').count()
  click('#btnPrev');seen('023');shot('024');nxt();seen('004')
  chapter('road');seen('005');nxt();seen('006')
  chapter('cave');seen('007v');shot('008');key('art','bone');key('art','trace')
  assert state()['art']['clues']==2
  shot('009v');key('art','night');key('art','floor');shot('012v')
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
  def crop(x):return q.evaluate("x=>document.querySelector('#e01Stage').getContext('2d').getImageData(x,330,540,264).data.reduce((s,n)=>s+n,0)",x)
  left,flower=crop(15),crop(1100)
  shot('013');assert left==crop(15) and flower!=crop(1100)
  assert 'DM限定' not in q.evaluate('localStorage.ruosuen_e01_projector_state_v1')
  chapter('return');shot('001')
  for branch in 'ABCD':
   chapter('whale');beat(1);key('whale-link',branch);beat(2)
   if branch in 'AB':
    click('#btnVlcBlack');black();p.keyboard.press('m');chapter('epilogue')
    assert state()['projectionHold'] and 'on' in p.get_attribute('#btnMute','class')
    click('#afterFilm');shot('015')
   else:
    assert not p.locator('#btnVlcBlack').count()
    chapter('return')
   if branch=='C':
    chapter('epilogue');seen('017');key('art','thank');click('[data-movie]');black();click('#afterFilm');seen('017')
    key('flower','none');beat(1)
    assert p.locator('[data-settle-key=settleBell]').count()==1
   else:
    q.evaluate("""window.sent=[]; window.onstorage=e=>{if(e.key==='ruosuen_e01_projector_state_v1')sent.push(JSON.parse(e.newValue).mediaId)};void 0""")
    click('[data-finish]');black();p.wait_for_timeout(110)
    assert 'E01-ST-017' not in q.evaluate('sent')
    if branch=='D':
     click('[data-movie]');black();click('#afterFilm');black()
   money(0)
  for f in ['witness','gem']:click('[data-flag='+f+']')
  for k,v in [('Route',20),('Whale',100),('Gem',40)]:
   click('[data-settle-key=settle'+k+'][data-settle-val="'+str(v)+'"]')
  money(160);click('[data-flag=witness]');money(60);click('[data-flag=gem]');money(20)
  p.reload();p.wait_for_selector('.settle-total');black();money(20)
  assert state()['notes']=='DM限定'
  assert not errs,errs[:6]
  print('PASS',width)
 except Exception:
  print('errors',errs[:6], 'state', state()['cueIndex'])
  p.screenshot(path='/tmp/failed32.jpg')
  raise
 finally:b.close()
