#!/usr/bin/env python3
"""Letterpress-style folded paper. 1 SVG unit = 1 mm. Original vectors; no external images."""
import math, random, subprocess
from pathlib import Path
from xml.sax.saxutils import escape
from math import sin, cos, pi
OUT=Path(__file__).resolve().parent
INK='#26413e'; BR='#966f3b'; GOLD='#af874a'; LT='#d1b985'; TEAL='#204651'; IV='#fffdf3'
def fmt(x):
    if isinstance(x,str):return x
    return ('%.3f'%x).rstrip('0').rstrip('.') or '0'
def g(s,t='',attrs=''):
    return '<g'+(' transform="'+t+'"' if t else '')+attrs+'>'+s+'</g>'
def p(d,f='none',s='none',w=.18,attrs=''):
    return f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{fmt(w)}"{attrs}/>'
def el(x,y,rx,ry,f,s='none',w=.17):
    return f'<ellipse cx="{fmt(x)}" cy="{fmt(y)}" rx="{fmt(rx)}" ry="{fmt(ry)}" fill="{f}" stroke="{s}" stroke-width="{fmt(w)}"/>'
def dot(x,y,r,f):return el(x,y,r,r,f)
def rect(x,y,w,h,f,s='none',sw=.18):
    return f'<rect x="{fmt(x)}" y="{fmt(y)}" width="{fmt(w)}" height="{fmt(h)}" fill="{f}" stroke="{s}" stroke-width="{fmt(sw)}"/>'
def line(x,y,u,v,s,w=.18):
    return p(f'M{fmt(x)} {fmt(y)}L{fmt(u)} {fmt(v)}','none',s,w)
def txt(x,y,t,size=3.4,c=INK,align='middle',space=0,fam='Noto Serif CJK JP'):
    return f'<text x="{x}" y="{y}" fill="{c}" font-family="{fam}" font-size="{size}" letter-spacing="{space}" text-anchor="{align}">{escape(t)}</text>'
def tiny(x,y,s,size=3,c=INK,align='start'):
    return txt(x,y,s,size,c,align,0,'DejaVu Sans, Noto Sans CJK JP')
def defs():
    return '''<defs>
<linearGradient id="leaf" x1="0" x2="0.9" y1="1" y2="0"><stop stop-color="#204134"/><stop offset=".45" stop-color="#44604b"/><stop offset="1" stop-color="#7f8858"/></linearGradient>
<linearGradient id="calyx" x1="0" x2=".8" y1="1" y2="0"><stop stop-color="#b59766"/><stop offset=".56" stop-color="#eadbb8"/><stop offset="1" stop-color="#fffbeb"/></linearGradient>
<linearGradient id="ivory" x1=".4" x2=".6" y1="1" y2="0"><stop stop-color="#cbaa75"/><stop offset=".56" stop-color="#f9edd4"/><stop offset="1" stop-color="#fffef6"/></linearGradient>
<linearGradient id="night" x1=".08" x2=".8" y1=".08" y2="1"><stop stop-color="#324f6c"/><stop offset=".53" stop-color="#3d6476"/><stop offset="1" stop-color="#617f78"/></linearGradient>
<radialGradient id="pearl" cx=".32" cy=".27" r=".78"><stop stop-color="#fffdf1"/><stop offset=".6" stop-color="#ebdfc3"/><stop offset="1" stop-color="#b69a6e"/></radialGradient>
</defs>'''
def svg(w,h,s):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}mm" height="{h}mm" viewBox="0 0 {w} {h}" stroke-linecap="round" stroke-linejoin="round">{defs()}{s}</svg>'
def save(name,w,h,s,pdf=True,png=0,keep=True):
    q=OUT/name;q.parent.mkdir(exist_ok=True,parents=True)
    v=q.with_suffix('.svg');v.write_text(svg(w,h,s),encoding='utf-8')
    for suffix,options in ([('.pdf',[])] if pdf else [])+([('.png',[f'--export-width={png}'])] if png else []):
        subprocess.run(['inkscape',str(v),'--export-filename='+str(q.with_suffix(suffix)),*options],check=True,stdout=subprocess.DEVNULL)
    if not keep:v.unlink()
def turn(s,x,y,a=0,k=1,v=None):
    return g(s,f'translate({fmt(x)} {fmt(y)}) rotate({fmt(a)}) scale({fmt(k)} {fmt(k if v is None else v)})')
def botanical_leaf():
    d='M0 0 C3 -3 5 -6 7 -9 Q9 -7 14 -10.2 L14.2 -9.2 Q17 -10 20 -10 L19.6 -9 Q22 -9 24 -7 L24 -8.5 Q26 -6 28 -3.5 L29 -4.7 Q29 -2 34 1 Q30 .5 27 4 L27 2.7 Q24 4.3 22.2 8.5 L21.7 6.7 Q18 8 15 10.8 L15 8.9 Q10.5 8.5 7.4 9.9 L7.2 8.4 Q2 5 0 0Z'
    a=p(d,'url(#leaf)','#30483c',.33)
    a+=p('M0 0 C8 3 16 -8 34 1 Q25 -4 19 1 Q11 5 0 0Z','#7f8b58')
    a+=p('M0 0 C8 3 16 -8 34 1','none','#d8c681',.39)
    for x,y,k,m in [(5,.3,7,-8),(9,-.7,14,-9),(12,-1.75,20,-9),(17,-2.7,24,-7),(22,-2.9,28,-3.5),(4,.5,7.4,9),(8,.1,15,10),(13,-2,22,8),(17,-2.5,27,3.4)]:
        a+=p('M%s %s Q%s %s %s %s'%(x,y,x+3,y+(m-y)*.22,k,m),'none','#ccb978',.235)
    for i in range(8):
        a+=p(f'M{4+i*2} {1.3-i*.41} q2.2 1.3 2.5 {2.5+sin(i)}','none','#97a278',.2)
    return a
def flower():
    """FL-01 v0.9 motif. Newly drawn as a letterpress cut; not the specimen plate."""
    a=''
    stem='M0 77 C-2 65 5 50 0 33 M1 49 Q-10 48 -15 23 M0 38 Q3 25 7 16 M1 54 Q11 42 20 22'
    for color,w in [('#3e4f37',1.76),('#887b43',.91),('#beab70',.32)]:a+=p(stem,'none',color,w)
    blade=botanical_leaf()
    for x,y,r,u,v in [(-1,39,195,.88,-.85),(-1,48,166,1.0,-.86),(1,59,152,.83,-.85),(1,47,-9,1,1),(1,55,21,.95,1),(0,38,-58,.75,.64)]:
        a+=turn(blade,x,y,r,u,v)
    for x,y,r,k in [(-16,19,-27,.92),(5,13,9,1.04)]:
        bud=p('M0 8 C-8 6 -6 -4 -1 -7 Q0 -7.5 1 -7 C6 -4 8 6 0 8Z','url(#pearl)','#ae8956',.26)
        bud+=p('M0 8 Q-5 7 -6 3 Q-3 5 -1 6 L0 3 Q1 8 5 4 Q3 8 0 8Z','#667449','#47593f',.19)
        bud+=p('M-2 -4 Q-4 -1 -3 1 M-1 -4 Q-2 2 -1 3','none','#fff6da',.29)
        for t in range(11):bud+=dot(1.75*cos(t*2.4),-6.45+(t%3)*.52,.33+sin(t)*.105,'#b17b27')
        a+=turn(bud,x,y,r,k)
    for j,(x,y) in enumerate([(23,4),(19,6.7),(26,8),(16.5,11),(22,10.7),(25,14.4),(18,15),(21,18.7),(27,18.1),(17.5,21.2),(22,23.5),(26,22.7)]):
        a+=line(19,25,x,y,'#82793f',.61)
        a+=el(x,y,1.9,2.1,'url(#pearl)','#ab8d57',.22)
        for i in range(9):
            a+=dot(x+1.68*cos(i*2*pi/9),y+1.85*sin(i*2*pi/9),.35,'#ceb990' if i%2 else '#faf2d6')
        a+=dot(x-.4,y-.65,.44,'#fffcf0')
        a+=dot(x+.5,y+.4,.2,BR)
    b=''
    for row,k,r in [(0,1,-2),(1,.693,34)]:
        for i in range(5):
            pt=p('M0 1 C-4 -2 -9 -7 -6 -13 Q-5 -16 0 -21 Q3 -18 5.3 -15 C9 -9 6 -2 0 1Z','url(#ivory)' if row else 'url(#calyx)','#9a825d',.27)
            pt+=p('M0 0 Q2 -7 0 -21 Q2.2 -12 3 -11 Q3 -5 0 0Z','#fdf5e1')
            pt+=p('M0 -1 Q.5 -8 0 -19 M-.4 -3 Q-5 -10 -2 -16 M1 -4 Q5 -9 2.7 -15','none','#cbb692',.18)
            for t in (1,-1):pt+=p(f'M{t*2} -4 Q{t*7} -9 {t*4} -13','none','#fff8e6',.3)
            b+=turn(pt,0,0,r+i*72,k*(1+sin(i)*.04),k*(1+cos(i)*.022))
    for i in range(24):
        j=i*2.4;rr=4.85+1.29*sin(i*3.1)+.5*sin(i);x=rr*cos(j);y=rr*sin(j)
        b+=line(0,0,x,y,'#86601f',.31)+el(x,y,.53,.73,'#c98e2c','#906721',.21)+dot(x-.15,y-.3,.22,'#fff6b5')
    b+=dot(0,0,2.85,'#975d22')
    for i in range(15):
        x=2.35*cos(i*2.4)*math.sqrt((i+.3)/15);y=2.35*sin(i*2.4)*math.sqrt((i+.3)/15)
        b+=dot(x,y,.64,'#dfac44')+dot(x-.14,y-.17,.29,'#fcda76')
    a+=turn(b,-1,34,5)
    return turn(a,0,-1.55,0,1.05,1.055)
def lozenge(x,y,k=1,c=GOLD):
    return turn(p('M0 -2.8 Q.3 -.4 1.55 0 Q.26 .5 0 2.8 Q-.28 .45 -1.55 0 Q-.5 -.3 0 -2.8Z',c),x,y,0,k)
def flourish(x,y,w,c=GOLD):
    r=p(f'M-4 0 H{-w} M4 0 H{w}','none',c,.19)
    return turn(r+lozenge(0,0,.85,c)+dot(2.45,0,.36,c)+dot(-2.45,0,.36,c),x,y)
def needle():
    """Three stitched folios, a quiet bookbinder's tool at the head."""
    a=p('M0 0 Q-6 -5 -12 -3 L-10 .5 Q-7 -1 0 2 Q7 -1 10 .5 L12 -3 Q6 -5 0 0Z','none',GOLD,.25)
    a+=p('M-11 -1.5 Q-7 -2.4 0 .7 Q7 -2.4 11 -1.5 M-9 1.6 Q-6 .8 0 3 Q6 .8 9 1.6','none',GOLD,.18)
    a+=lozenge(0,-2.1,.9,BR)
    return a
def cscene():
    b=p('M8 126 V48 C8 22 28 9 55 9 C82 9 102 22 102 48 V126 Q55 134 8 126Z','url(#night)')
    # lit cuts: restrained mist engraved along the cave lip
    rng=random.Random(117)
    for i in range(56):
        x=rng.uniform(13,98);y=rng.uniform(19,110)
        if 41<y<98 and abs(x-55)<35:continue
        if y<41 and ((x-55)/45)**2+((y-48)/38)**2>.87: continue
        b+=dot(x,y,rng.uniform(.11,.38),'#a8c3bc')
    for j in range(86):
        y=23+j*1.18;d=43*math.sqrt(max(.01,1-((y-47)/36)**2)) if y<48 else 45
        x0=55-d+rng.uniform(3,9)
        x1=55+d-rng.uniform(3,10)
        b+=p(f'M{x0:.2f} {y:.2f} Q{(x0+x1)*.49:.2f} {y-3.5+0.8*sin(j*.09):.2f} {x1:.2f} {y-.4:.2f}','none','#577884',.125)
    for j in range(15):
        d=14-j*.51
        b+=p(f'M{8+d} {45-j*.9} q{-d+3} 12 {-d+2} {36+j*1.5}','none','#6b8b89',.145)
        b+=p(f'M{102-d} {47-j*.8} q{d-3} 12 {d-2} {26+j*1.3}','none','#5f8590',.14)
    for i in range(46):
        w=rng.uniform(7,39);x=rng.uniform(13,98-w);y=rng.uniform(111,125.7)
        b+=p(f'M{x} {y} q{w*.42} -.7 {w} -.05','none','#7b9c9c',rng.uniform(.12,.23))
    for j in range(4):
        w=4+j*1.7
        b+=el(56,119,w,1.1+j*.49,'none','#aac2c0',.175)
    for i in range(50):
        t=i/49
        xc=55+34*sin(t*2.43*pi)+rng.uniform(-6,6)
        yc=113-t*92+rng.uniform(-1.8,1.8)
        if yc<35:xc=55+(xc-55)*.71
        if 39<yc<98 and abs(xc-55)<25:continue
        k=rng.choice([.45,.6,.85,1.1])
        a=p('M0 0 Q-2 -1 -1 -3 Q-.6 -4 .5 -4.45 Q2 -2.6 0 0Z','#f9f3dc')
        a+=p('M0 0 Q0 -2 .5 -4.45 Q2 -2.6 0 0Z','#b6cdd0')
        b+=turn(a,xc,yc,rng.uniform(-78,107),k)

    b+=p('M8 126 Q55 134 102 126 M11 127.9 Q55 135.2 99 127.9','none',GOLD,.22)
    # When used without a stem the scattered pieces still have a continuous upward sweep.
    for x,y,a,k in [(68,96,-40,.59),(82,81,-39,.50),(70,76,-42,.87),(58,73,-63,.65),(47,70,-72,1.09),(42,65,-31,.46),(36,63,-48,.43),(30,60,-15,.73),(39,40,52,.83),(47,37,69,.67),(52,35,53,.44),(60,31,73,.55)]:
        b+=turn(p('M0 .05 Q-2 -1 -1 -3 Q-.6 -4 .5 -4.45 Q2 -2.6 0 .05Z','#faf5e5')+p('M0 .05 Q0 -2 .5 -4.45 Q2 -2.6 0 .05Z','#bdced1'),x,y,a,k)
    return b
def corner():
    return p('M0 11 Q0 2 11 0 Q4 2 3 4 Q1.8 6 0 11Z',GOLD)+p('M2 8 Q2 6.5 6 4 Q8 3 9 3 M3 6 C8 2 9 7 6 6 Q3 5 6 3','none',GOLD,.24)+dot(5,8,.44,GOLD)
def card(style,mode='art',paper=False):
    """110 × 170. Mount only bare stem. Actual widths and relief must be checked."""
    b=rect(0,0,110,170,IV) if paper else ''
    if style=='A':
        for x,y,r in [(7,7,0),(103,7,90),(103,163,180),(7,163,270)]:b+=turn(corner(),x,y,r,1.05)
        b+=rect(6.2,6.2,97.6,157.6,'none',GOLD,.24)
        b+=p('M10 24 V146 M100 24 V146 M23 10 H87 M23 160 H87','none',LT,.17)
        b+=turn(needle(),55,18,0,1.07)
        b+=flourish(55,117,18)+flourish(55,153,7)
        for x,y in ((10,85),(100,85)):b+=lozenge(x,y,1.4,BR)+dot(x,y-6,.44,BR)+dot(x,y+6,.44,BR)
    else:
        b+=cscene()
        b+=p('M6 148 V48 C6 21 26 7 55 7 C84 7 104 21 104 48 V148 M6 150 V162 H104 V150','none',GOLD,.26)
        b+=turn(needle(),55,155,0,.75)
    top={'A':28,'C':30}[style]
    if mode!='bare':
        b+=turn(flower(),55,top)
    if mode=='mock':
        # A narrow loop of paper below the leaves.
        b+=loop(55,top+75.5)
    y={'A':130,'C':139}[style]
    b+=txt(55.85,y,'来年も、',5.35,INK,'middle',.75)+txt(55.85,y+10.4,'よい冒険を。',5.35,INK,'middle',.75)
    return b
LABELS={'A':'花便り','C':'白い花びら'}
def loop(cx,cy):
    # Bent paper bridge seen above the stem: no print, just rim and shadow.
    s=p('M-4.4 .15 L-2.7 -.15 Q0 -1.45 2.7 -.15 L4.4 .15 V2.4 L2.7 2.1 Q0 .9 -2.7 2.1 L-4.4 2.4Z','#d6c6a4','#baaa86',.15)
    s+=p('M-4.4 -.12 L-2.7 -.4 Q0 -1.75 2.7 -.4 L4.4 -.12 V2.02 L2.7 1.75 Q0 .45 -2.7 1.75 L-4.4 2.02Z','#f1e8d3','#bbac8e',.13)
    return turn(s,cx,cy)
def study(w,h,mode='mock',paper=True):
    k=w/110; z=h/170
    o=rect(0,0,w,h,IV) if paper else ''
    for x,y,r in [(6,6,0),(w-6,6,90),(w-6,h-6,180),(6,h-6,270)]:o+=turn(corner(),x,y,r,k)
    o+=rect(5.3,5.3,w-10.6,h-10.6,'none',GOLD,.23)
    o+=p(f'M8 22 V{h-22} M{w-8} 22 V{h-22} M21 8 H{w-21} M21 {h-8} H{w-21}','none',LT,.17)
    o+=turn(needle(),w/2,15*z+.2,0,k*.9)
    top={90:16,100:21,110:28,120:32}[w]
    if mode!='bare':o+=turn(flower(),w/2,top)
    if mode=='mock':o+=loop(w/2,top+75.5)
    o+=flourish(w/2,top+84,15)+flourish(w/2,h-12,7)
    y={90:106,100:115,110:129,120:137}[w]
    o+=txt(w/2+1,y,'来年も、',5*k,INK,'middle',.6)+txt(w/2+1,y+9.2*k,'よい冒険を。',5*k,INK,'middle',.6)
    for x in (8,w-8):o+=lozenge(x,h/2,k,BR)
    return o

SIZES=[(90,130),(100,150),(110,170),(120,180)]
def cross(w,h):
    s=''
    for x,dx in ((0,-1),(w,1)):
        for y,dy in ((0,-1),(h,1)):
            s+=line(x+dx*1.5,y,x+dx*4.5,y,'#4a4b49',.14)
            s+=line(x,y+dy*1.5,x,y+dy*4.5,'#4a4b49',.14)
    return s
def scale50(x,y):
    t=line(0,0,50,0,INK,.22)
    for z in (0,50):t+=line(z,-1,z,1,INK,.22)
    return turn(tiny(55,1,'50 mm',3.2,INK)+t,x,y)
def make_card(st,w,mode,paper=False):
    return card(st,mode,paper) if w==110 else study(w,150,mode,paper)
def impose(st,w,mode):
    h={110:170,100:150}[w]
    tag=st+str(w)+'-'+mode
    cat='AC'
    s=make_card(st,w,mode)
    # Keep the cartouche and greeting live. Avoid all print in the narrow stem area.
    save('source/'+tag,w,h,s,False,0,True)
    a=''
    for x in ((33.5,153.5) if w==110 else (43.5,153.5)):
        a+=turn(s+cross(w,h),x,(210-h)/2)
    # All identifiers, scale checks and size print outside both cards.
    a+=scale50(34,12)
    a+=tiny(264,13,f'{st}  /  {w} × {h} mm    100%    '+('台紙' if mode=='bare' else '絵入り'),3.25,INK,'end')
    save('print/'+cat+'/'+tag+'-A4',297,210,a,True,0,False)
def pair(st):
    sheet=rect(0,0,414,264,'#e7dfd1')+txt(14,17,st+'　'+LABELS[st],7,INK,'start',.2)
    sheet+=tiny(400,16,'作者用　／　組み立てと紙だけの比較　　'+'実花・袋は寸法を仮定した模式図',3.65,INK,'end')
    for i,mode in enumerate(['mock','art']):
        x=14+120*i
        sheet+=rect(x+1.2,48.2,110,170,'#cabba6')+turn(card(st,mode,True),x,47)
    sheet+=txt(69,230,'花を留めたところ',4.4)+txt(189,230,'絵入りの紙カード',4.4)
    # Uncoloured translucent viewing model. Does NOT assume a real transparent bag.
    x=255;y=22;h=230
    bag=rect(0,0,150,h,'#f5f1e7','#a9957f',.34)
    bag+=p('M0 2 L9 10 V214 L0 230 M150 2 L141 10 V214 L150 230 M0 230 L11 217 H139 L150 230 M0 6 H150 M0 9 H150','none','#ab997d',.24)
    bag+=rect(21.6,34.1,110,170,'#d6c8b9')+turn(card(st,'mock',True),20,32)
    bag+=p('M5 12 L12 12 L18 212 L6 186Z M140 15 L133 15 L141 202 L144 196Z','#e2dccb')
    bag+=p('M.5 9.3 H149.5 V229.5 H.5Z','#d9d7c5','none',0,' opacity=".13"')
    bag+=p('M8 31 L60 7 H88 L5 52Z M13 111 L48 85 L11 136Z M139 42 L126 154 L137 126Z M85 218 L123 188 L100 218Z','#ffffff','none',0,' opacity=".21"')
    bag+=tiny(75,21,'外形の想定　150 × 230 mm',3.25,INK,'middle')
    bag+=tiny(75,211,'マチ・厚さ・袋の開口は現物合わせ',3.25,INK,'middle')
    sheet+=turn(bag,x,y)
    sheet+=tiny(14,245,'台紙 110 × 170 mm　／　茎を紙帯で緩く包む。葉や花びらには掛けない。',3.65)
    sheet+=tiny(14,252,'包装は中が見えるよう透視した図。袋の材質・内寸・実際の花の形状は未確認。',3.65)
    save('proof/'+st+'-pair',414,264,sheet,True,1450,False)
def study_sizes():
    s=rect(0,0,493,260,'#e9e2d6')+txt(15,18,'花を変えず、紙の大きさを比べる',7,INK,'start',.55)
    s+=tiny(478,17,'同一縮尺　／　葉込み全長 約80 mm。幅は約72 mm と仮定した比較図。',3.75,INK,'end')
    x=15
    for i,(w,h) in enumerate(SIZES):
        y=118-h/2
        s+=rect(x+1,y+1,w,h,'#c9bcaa')+turn(card('A','mock',True) if w==110 else study(w,h),x,y)
        s+=txt(x+w/2,219,['旧寸法','小型','中型　第一候補','大型'][i],4.5)
        s+=tiny(x+w/2,228,f'{w} × {h} mm',3.6,INK,'middle')
        s+=tiny(x+w/2,236,f'外形差　横 {150-w} / 縦 {230-h} mm',3.4,INK,'middle')
        s+=tiny(x+w/2,244,['帯から本文までが窮屈','袋口が狭いときの予備','葉の左右と文面の余白を両立','横の余裕が最小'][i],3.7,INK,'middle')
        x+=w+14
    s+=tiny(15,255,'横・縦の差は袋の公称寸法から台紙を引いた値です。内側の余裕や、通ることの保証ではありません。',3.25,'#6e5b42')
    save('proof/size',493,260,s,True,1700,False)
def gauge():
    s=txt(17,18,'花と袋口の試し合わせ',6.2,INK,'start',.25)+tiny(17,27,'A4縦・片面・100%で印刷。大きい枠から一つずつ切り、袋を広げず確かめる。',3.65)
    s+=scale50(17,36)
    y0=138
    for i,(w,h) in enumerate(SIZES):
        col=[INK,'#6b806c',BR,'#567484'][i];x=105-w/2;y=y0-h/2
        s+=rect(x,y,w,h,'none',col,.25)
        s+=tiny(105,y+4.5,f'{w} × {h} mm',3.1,col,'middle')
    # The top of the flower is nominally 28 mm below the upper edge of A110.
    y=53+28
    s+=p(f'M65 {y} h80 v80 h-80 Z','none','#b8a780',.24,' stroke-dasharray="1.6 1.5"')
    s+=tiny(105,109,'花の仮置き　80 × 80 mm',3.9,INK,'middle')
    s+=tiny(105,117,'実花の幅・厚さは測ってください',3.2,INK,'middle')
    s+=tiny(105,142,'中型 A　／　裸の茎の位置に合わせて調整',3.05,INK,'middle')
    for tx in (100.5,109.5):
        s+=line(tx,155,tx,159,BR,.44)
    s+=tiny(105,170,'縦線２本は紙帯の通し穴の仮位置',3.25,INK,'middle')
    s+=tiny(105,179,'本番の台紙は無地。先にこの紙で試す。',3.2,INK,'middle')
    s+=txt(17,242,'帯の試し切り',4.5,INK,'start')
    for j in range(3):s+=rect(17,248+j*7,40,2.5,'none',BR,.18)
    for j,tx in enumerate(['2.5 × 40 mm。柔らかい紙で試し、余りを裏で留める。','紙帯なしでも袋に通せるか、先に台紙だけで試す。','厚みのある花は、先に同じ高さの紙片を載せて確かめる。']):
        s+=tiny(62,250.4+j*7,tx,3.35)
    s+=tiny(17,278,'□ 50 mm実測　□ 袋口・内寸　□ 葉の幅・花の高さ　□ 出し入れ　□ 圧迫・ずれ・糊移りなし',3.35)
    save('print/test-fit-A4',210,297,s,True,765,False)
def preview():
    s=rect(0,0,264,220,'#e9e2d6')+txt(14,16,'台紙と絵入り',6,INK,'start',.7)
    for i,st in enumerate(('A','C')):
        mode='mock' if st=='A' else 'art'
        s+=turn(card(st,mode,True),14+i*125,25)+txt(69+i*125,207,['A　花を留めた模式図','C　絵入り'][i],4.5)
    save('proof/preview',264,220,s,True,0,False)
    import fitz
    with fitz.open(OUT/'proof/preview.pdf') as d:
        d[0].get_pixmap(dpi=110).save(OUT/'preview.jpg',jpg_quality=88)
    (OUT/'proof/preview.pdf').unlink()
def main():
    for st in 'AC':
        for mode in ('bare','art'):impose(st,110,mode)
        pair(st)
    for mode in ('bare','art'):impose('A',100,mode)
    preview()
    study_sizes()
    gauge()
if __name__=='__main__':main()

