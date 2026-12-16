"""王立地図院・AREA 1 携行図。候補、地理台帳を書き換えない。
From repo root: python path/to/gate.py --root . --out /tmp/gate --browser /path/to/chromium
Requires PyMuPDF, Playwright, Chromium, Noto Serif CJK JP Bold, Noto Sans CJK JP.
"""
from collections import defaultdict
from math import hypot, sin, cos, pi
from pathlib import Path
import argparse, random, json, hashlib, html, os, re
import fitz
from playwright.sync_api import sync_playwright

args=argparse.ArgumentParser()
args.add_argument('--root',type=Path,default=Path.cwd())
args.add_argument('--out',type=Path,required=True)
args.add_argument('--browser',default=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
arg=args.parse_args()
dst=arg.out.resolve()
dst.mkdir(parents=True,exist_ok=True)
src=arg.root/'world/underground/atlas.json'
data=src.read_bytes();sha=hashlib.sha256(data).hexdigest()
assert sha=='dc4337c45dc75b0c2a58a9af0d84b7b0f8e490ec27da37efdfd70ebe5162128b', '台帳変更。新旧差分と開示範囲を再確認。'
a=json.loads(data)
a1=next(v for v in a['areas'] if v['id']=='AREA:1')
A={v['id']:v['display_name_ja'] for v in a['areas']}
N={v['id'][5:]:tuple(v['position'][k] for k in ('x','y','z')) for v in a['nodes'] if v.get('area')=='AREA:1' and v.get('position')}
S={int(v['id'][8:]):v for v in a['segments'] if v['id'].startswith('SEGMENT:')}
R={int(v['id'][6:]):[int(s['segment'][8:]) for s in v['steps']] for v in a['routes']}
F={v['id'][9:]:v for v in a['facilities']}
T={v['key']:v['xy_m'] for v in a1['terrain']}
def key(v):return v[5:] if v else None
walk=defaultdict(set)
for k,s in S.items():
    assert s['approval']=='accepted' and s['lifecycle']=='active'
    u,v=key(s['from']),key(s['to'])
    if k<=40:
        assert tuple(s['plan_xy_m'][0])==N[u][:2]
        assert s['publication']=='regional_map'
        if v:
            assert tuple(s['plan_xy_m'][-1])==N[v][:2]
            walk[u].add(v);walk[v].add(u)
        else:assert s['terminal_kind']=='observed_opening' and s['destination_area'] is None
    else:assert not s.get('plan_xy_m') and s['destination_area'] in A
known={'GATE'}
while (more:=set.union(*(walk[k] for k in known))-known):known|=more
assert known==set(N)-{'PORT'} and len(known)==28
assert len(S)==43 and len(R)==12 and len(T)==10
assert walk['GATE']=={'103','120'} and R[3]==[1,2] and R[7][0]==3 and R[65][:2]==[11,12]
assert N['108'][2]==-50 and all(S[i]['from']=='NODE:108' for i in (33,34))
assert [S[i]['horizontal_length_m'] for i in (2,11,12,34)]==[716,743,966,369]
assert N['PORT']==(2450,1850,145) and N['GATE']==(2210,2000,0)
assert all(s['maintenance']=='unmaintained' for i,s in S.items() if 33<=i<=39)
r=random.Random(45012)
uni=r.uniform
ink='#312d26'; pine='#204847'; teal='#306564'; teal2='#67948b'
brown='#775539'; gold='#ae8850'; ochre='#dcc199'; red='#923c22'; paper='#f8f3e4'; pale='#fcf8eb'
stone='#5c5643'; rail='#655271'; river='#326879'
# One global uniform metric projection. Elevations are NOT the y coordinate.
def xy(x,y,*_):return (87+x/16,250-y/16)
def pt(n):return xy(*N[str(n)])
def uv(q):return [xy(*x) for x in q]
def mix(a,b,t):return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
def add(a,x,y):return (a[0]+x,a[1]+y)
def d(a,b):return hypot(b[0]-a[0],b[1]-a[1])
def direction(a,b):
    l=d(a,b)
    return ((b[0]-a[0])/l,(b[1]-a[1])/l)
def pairs(q):return zip(q,q[1:])
def f(v):return f'{v:.3f}'.rstrip('0').rstrip('.')
def coord(p):return f(p[0])+','+f(p[1])
def path(q):return 'M'+' '.join(map(coord,q))
def loop(q):return q+[q[0]]
def mid(q):return tuple(sum(k)/len(k) for k in zip(*q))
def unit(k):return cos(k),sin(k)
def vec(k,rad):return (rad*cos(k),rad*sin(k))
out=[]
emit=out.append
def layer(n):
    if n: emit(f'<g id="{n}">')
    else: emit('</g>')
def pth(q,c=ink,w=.25,fill='none',extra=''):
    emit(f'<path d="{q}" fill="{fill}" stroke="{c}" stroke-width="{f(w)}" {extra}/>')
def line(q,c=ink,w=.25,extra=''):
    pth(path(q),c,w,'none',extra)
def poly(q,fill,c='none',w=.2,extra=''):pth(path(q)+'Z',c,w,fill,extra)
def box(x,y,w,h,fill='none',c=ink,sw=.25):
    poly([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],fill,c,sw)
def dot(x,y,rad,c=ink,fill='none',w=.2):
    emit(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(rad)}" fill="{fill}" stroke="{c}" stroke-width="{f(w)}"/>')
def text(x,y,t,sz=3.6,c=ink,align='middle',face='serif',halo=0,spacing=0):
    extra=f' stroke="{paper}" stroke-width="{halo}" paint-order="stroke"' if halo else ''
    emit(f'<text x="{f(x)}" y="{f(y+sz*.36)}" text-anchor="{align}" class="{face}" font-size="{sz}" letter-spacing="{spacing}" fill="{c}"{extra}>{html.escape(t)}</text>')
def dash(s):return 'stroke-dasharray="'+s+'"'
def clip(name,q):
    emit(f'<defs><clipPath id="{name}"><path d="{path(q)}Z"/></clipPath></defs><g clip-path="url(#{name})">')
def diamond(x,y,s,col):poly([(x,y-s),(x+s,y),(x,y+s),(x-s,y)],col)
def etch(a,b,up,c=stone,den=.58,w=.18):
    """Tapered pen cuts; the two shoulders are decorative, not walking surfaces."""
    l=d(a,b)
    if l<.1:return
    dx,dy=direction(a,b); count=max(1,round(l/den))
    cuts=[]
    for j in range(count):
        t=(j+uni(.08,.92))/count
        q=mix(a,b,t);h=up*(.73+.24*sin(t*14))*uni(.42,1.32);s=uni(-.4,.4)*abs(h)
        end=add(q,-dy*h+dx*s,dx*h+dy*s)
        m=mix(q,end,.43)
        cuts.append(path([add(q,-dx*w/2,-dy*w/2),add(m,dx*.05,dy*.05),end,add(q,dx*w/2,dy*w/2)])+'Z')
    pth(''.join(cuts),'none',0,c)
def rag(a,b,spread):
    """Rock strokes follow a fixed footprint. Local irregularities only within it."""
    l=d(a,b); dx,dy=direction(a,b); n=max(2,int(l/.88))
    return [a]+[add(mix(a,b,j/n),-dy*k,dx*k) for j in range(1,n) for k in [uni(-spread,spread)]]+[b]
def crest(x,y,s):
    # Bookplate mark: crossed survey dividers with a plumb, not a north arrow.
    dot(x,y,s,pine,pale,.48);dot(x,y,s*.85,gold,'none',.18)
    for i in range(28):
        u=vec(2*pi*i/28,s*.9);v=vec(2*pi*i/28,s*.98)
        line([add((x,y),*u),add((x,y),*v)],pine,.16)
    for sign in [-1,1]:
        poly([(x,y-.55*s),(x+sign*.58*s,y+.48*s),(x+sign*.23*s,y+.16*s)],pine)
    line([(x,y-.48*s),(x,y+.38*s)],brown,.18);diamond(x,y+.38*s,s*.12,red)
    dot(x,y-.48*s,.135*s,ink,ochre,.3)
    pth(f'M{x-.56*s} {y-.03*s} Q{x} {y+.46*s} {x+.56*s} {y-.03*s}',red,.4)
emit('''<svg width="420mm" height="297mm" viewBox="0 0 420 297" xmlns="http://www.w3.org/2000/svg" xml:lang="ja" stroke-linejoin="round" stroke-linecap="round">
<style>.serif{font-family:"Noto Serif CJK JP";font-weight:700}.roman{font-family:"DejaVu Serif";font-weight:700}.plain{font-family:"Noto Sans CJK JP";font-weight:400}.bold{font-family:"Noto Sans CJK JP";font-weight:700}text{font-kerning:none}</style>''')
layer('imprint')
box(6.5,6.5,407,284,paper,pine,.56);box(7.65,7.65,404.7,281.7,'none',gold,.22)
for x in (7.65,412.35):
    for y in (7.65,289.35):
        u=1 if x<100 else -1;v=1 if y<100 else -1
        for t in (3,4.2,5.6):
            line([(x+t*u,y),(x+t*u,y+t*v),(x,y+t*v)],pine,.18)
        diamond(x+2.15*u,y+2.15*v,.95,red)
for y in [34.3,259.7]:
    line([(11,y),(409,y)],pine,.34)
    line([(11,y+.95),(409,y+.95)],gold,.15)
for x in [80.7,81.6]:line([(x,36.8),(x,258.4)],gold,.19)
crest(24,21,8.6)
text(38,17.6,'王立地図院',5.5,pine,'start',spacing=.83)
text(38.4,25.8,'探 索 携 行 図',3.35,brown,'start',spacing=.37)
text(93,21,'AREA 1',8.3,red,'start','roman',spacing=.25)
text(228,19.3,'ファーストライト大空洞',8.5,ink,spacing=1.1)
text(228,28,'F I R S T L I G H T    C A V E R N',2.9,pine,face='roman',spacing=.36)
text(393,18,'地下街道図',5.0,pine,'end',spacing=1.1)
text(393,26.5,'ルオスエン　概略平面図',3.3,brown,'end')
for x in (156,300):
    for y in (-1,1):line([(x-9,21+1.2*y),(x,21),(x+9,21+1.2*y)],gold,.24)
    diamond(x,21,1.4,pine)
layer(None)
layer('rim')
wall=uv(a1['outline_xy_m'])
# Outboard copperplate strokes; the survey line itself is never moved.
# Rock relief is asymmetric and grouped. No invented geological paths.
def shoulder(p,q):
    dx,dy=direction(p,q)
    phi=uni(.15,6.26)
    def ht(t):
        x,y=mix(p,q,t)
        sf=max(.085,min(.94,.59+.41*sin(x/11.4+y/12.6)+.27*sin(x/4.1-y/9.5)))
        return min(1.8+sf*9, .73*min(x-81.9,408-x,y-35.5,258-y))
    def at(t,n):
        return add(mix(p,q,t),dy*n,-dx*n)
    n=max(2,round(d(p,q)/.68)); ledge=[]
    for j in range(n+1):
        t=j/n; h=ht(t)*uni(.69,1.02)
        ledge.append([at(t,0),at(t,h),h])
    poly([p,q]+[x[1] for x in ledge[::-1]],'#eee3c7')
    for j,((u,v,h),(uu,vv,hh)) in enumerate(pairs(ledge)):
        if j%4==0:grain=uni(.51,1.52)
        m=add(mix(u,v,grain*.42),dx*.21,dy*.21)
        m2=add(mix(uu,vv,grain*.42),dx*.21,dy*.21)
        poly([u,uu,m2,m],r.choice(['#beaa86','#c8b18a','#e4d1a8','#d6c29b']))
        if j%5==0:
            line(rag(u,v,.26),brown,.19)
            line(rag(add(u,dx*.4,dy*.4),add(m,dx*.35,dy*.35),.21),stone,.2)
        else:
            line([u,m,add(v,dx*uni(-.34,.34),dy*uni(-.34,.34))],r.choice([gold,'#c4a980','#a58c6e']),uni(.1,.22))
        if j%4==2:line([m,m2],brown,.2)
    for j in range(0,n,7):
        stripe=ledge[j:j+8]
        if len(stripe)<2:continue
        cut=[x[1] for x in stripe]
        line(cut,'#b09871',.12)
        if stripe[0][-1]>3.4:
            for k in range(1,r.choice([1,2,3,4])):
                line([add(v,dy*k*.38,-dx*k*.38) for v in cut[:max(2,len(cut)-k)]],'#c7b18d',.11)
for p,q in pairs(loop(wall)):shoulder(p,q)
poly(wall,pale,ink,.5)
clip('known',wall)
# A broken fringe of pale rubble inside the measured rim. Trails take precedence.
for a0,b0 in pairs(loop(wall)):
    dx,dy=direction(a0,b0); n=round(d(a0,b0)/1.74)
    sweep=uni(.23,1.4);phase=uni(0,6.28)
    def rockdepth(t):
        x,y=mix(a0,b0,t)
        q=.68+.25*sin(x/14+y/6)+.38*cos(y/6.5-x/9)+.22*sin(t*10+phase)
        return max(.43,q*10*sweep)
    def strand(t,z,bias=0):
        return add(mix(a0,b0,t),-dy*z+dx*bias,dx*z+dy*bias)
    tapered=[]
    for i in range(n+1):
        t=i/n;h=rockdepth(t)*uni(.54,1.13);u=strand(t,0);m=strand(t,h*.55,.4);v=strand(t,h,uni(-.5,.5))
        tapered.append((u,m,v))
    for j,((u,m,v),(u1,m1,v1)) in enumerate(pairs(tapered)):
        tone=r.choice(['#efe9d9','#f1e8d0','#f2ead9','#e9dfc8'])
        poly([u,u1,m1,v1,v,m],tone)
        poly([u,u1,m1,m],r.choice(['#ddcb9e','#dfceb3','#d3c2a6','#e3d6bc']))
        if d(u,v)>2.8:
            line([u,m,v],'#ad906a',.15)
            etch(u,u1,min(d(m,u),5),'#877052',.45,.22)
            for i in range(r.randrange(1,5)):
                t=uni(.2,.9);v2=mix(v,v1,t); w2=add(mix(m,m1,t),uni(-.2,.18),uni(-.21,.21))
                line([w2,mix(w2,v2,uni(.3,.95))],'#a98f68',.12)
        if j%4==0:line([v,v1],'#c1aa81',.12)
        for _ in range(r.randrange(0,4)):
            pos=add(v,-dy*uni(.15,3.8)+dx*uni(-1,1),dx*uni(.15,3.8)+dy*uni(-1,1))
            line([pos,add(pos,uni(.16,.7),uni(-.2,.3))],'#bcaa85',.17)
# Scattered pencil ticks flank known relief, leaving white areas available for notes.
for key0 in ('pillar','massif','shaft','terminal_rock','portal','growth'):
    q0=uv(T[key0]);cent=mid(q0)
    for p,b in pairs(loop(q0)):
        dx,dy=direction(p,b)
        for _ in range(round(d(p,b)*1.45)):
            m=mix(p,b,r.random());a2=add(mix(cent,m,uni(1,1.33)),uni(-.55,.5),uni(-.55,.5))
            h=uni(.28,1.76);line([a2,add(a2,dx*h+uni(-.17,.1),dy*h+uni(-.15,.24))],'#cab789',uni(.1,.18))
layer(None)
line(loop(wall),stone,.31)
layer(None)
# Qualitative, local relief within registered polygons. No inferred contour or source of light.
layer('relief')
def crag(name,accent):
    q=uv(T[name]); center=mid(q); poly(q,'#e7d7b4',stone,.35)
    clip('c-'+name,q)
    scars=[]
    for p,b in pairs(loop(q)):
        count=max(2,int(d(p,b)/2.2))
        for i in range(count):
            l=mix(p,b,i/count);m=mix(p,b,(i+1)/count)
            chest=add(mix(center,m,.17),uni(-1.5,1.5),uni(-.65,.65))
            heel=add(mix(l,chest,uni(.32,.7)),uni(-1,1),uni(-1,1))
            tint=['#cbb88b','#e1cc98','#a9976f','#ddc99f'] if l[0]>center[0] else ['#f0dfb8','#f3e8c8','#e3d2a9']
            poly([l,m,chest,heel],r.choice(tint));line(rag(l,heel,.3)+rag(heel,chest,.2),brown,.16)
            for j in range(1,5):
                a=mix(l,m,j/5)
                line(rag(a,mix(heel,chest,uni(.1,1)),.13),r.choice(['#a58c68',accent]),uni(.08,.19))
            scars.append(add(mix(l,chest,uni(.58,.86)),uni(-.6,.6),uni(-.3,.3)))
    poly(scars,'#e2cb98',brown,.28)
    for a,b in pairs(loop(scars)):
        line([a,mix(a,center,uni(.1,.9))],brown,.15)
    layer(None)
    line(loop(q),brown,.25)
for n in ('massif','terminal_rock','portal'):crag(n,stone)
q=uv(T['pillar']);poly(q,'#d6c8a7',stone,.38);clip('pillar',q)
for x in range(295,374):
    y=83+sin(x)*.4
    line([(x,y-8),(x-20,y+18)],stone,.18)
for x in range(310,365,2):line([(x-10,81),(x+6,105)],'#ae9065',.12)
layer(None)
for p,b in pairs(loop(q)):
    etch(p,b,.9,stone,.47,.24)
q=uv(T['shaft']);center=mid(q);poly(q,'#a69a7e',ink,.45)
for p,b in pairs(loop(q)):etch(p,b,2.5,ink,.45,.26)
poly([mix(p,center,.17) for p in q],pine,ink,.25)
for name in ('cliff_lower','cliff_upper'):
    q=uv(T[name])
    for p,b in pairs(q):
        etch(p,b,3.8,'#9b805a',.46,.16)
        etch(p,b,2,brown,1.8,.46)
        line(rag(p,b,.23),stone,.38)
    line(q,brown,.16)
q=uv(T['growth']);poly(q,'#d1ddc3')
clip('growth',q)
for _ in range(165):
    x=uni(307,340);y=uni(184,209)
    for u in (-.5,0,.5):line([(x,y),(x+u,y-uni(.45,1.4))],r.choice([teal2,stone,'#688765']),uni(.13,.3))
layer(None)
q=uv(T['river']);line(q,river,.89);line(q,'#b3d3c8',.27)
q=uv(T['pool']);poly(q,'#c2dccc',river,.48);clip('water',q)
for _ in range(60):
    x=uni(224,246);y=uni(227,236);line([(x,y),(x+uni(.6,3),y)],teal2,.12)
layer(None)
layer(None)
# Walking network and the separately coded rail layer.
def stroke(q,kind,id0=''):
    if kind=='trail':
        line(q,pine,.56,dash('1.15 1.08')+id0);x,y=q[-1];dx,dy=direction(q[-2],q[-1])
        bar=[(x-1.77*dy,y+1.77*dx),(x+1.77*dy,y-1.77*dx)]
        line(bar,pale,2.38);line(bar,pine,.74)
    elif kind=='link':line(q,pine,.41,dash('3 .95 .45 .95')+id0)
    elif kind=='trunk':
        line(q,red,1.34,id0);line(q,'#fae2b0',.48)
    elif kind=='regional':line(q,pine,.61,id0)
    elif kind=='rail':
        line(q,rail,.32,id0)
        now=0
        for p,b in pairs(q):
            dx,dy=direction(p,b)
            while now<d(p,b):
                m=mix(p,b,now/d(p,b));line([add(m,-dy*.53,dx*.53),add(m,dy*.53,-dx*.53)],rail,.24);now+=1.78
            now-=d(p,b)
    elif kind=='old':line(q,rail,.38,dash('.42 .98')+id0)
segkind={}
for i in range(1,41):
    segkind[i]='trunk' if i<=15 else 'regional' if i<=32 else 'trail' if i<40 else 'link'
layer('roads')
for i in range(1,41):line(uv(S[i]['plan_xy_m']),pale,2 if i<16 else 1.34)
for i in range(40,0,-1):
    stroke(uv(S[i]['plan_xy_m']),segkind[i],f' id="seg-{i}"')
layer(None)
layer('industrial')
for n,k in [('10','rail'),('11','old')]:
    stroke([xy(x,y-22) for x,y in F[n]['plan_xy_m']],k,f' id="rail-{n}"')
layer(None)
layer('neighbouring-areas')
for n,end,pos,anchor in [(41,(317,49),(319,47),'start'),(42,(401,108),(404,95),'end'),(43,(379,229),(405,235),'end')]:
    sid=S[n]['destination_area']
    p=pt(key(S[n]['from']));dx,dy=direction(p,end)
    line([p,end],paper,1.74);line([p,end],red,.58)
    poly([end,add(end,-dx*3.1-dy,-dy*3.1+dx),add(end,-dx*2.52,-dy*2.52),add(end,-dx*3.1+dy,-dy*3.1-dx)],red)
    text(*pos,sid.replace(':',' '),3.8,red,anchor,'roman',1)
    text(pos[0],pos[1]+5.5,A[sid],3.85,brown,anchor,'serif',1)
layer(None)
def symbol(x,y,name,s=1):
    emit(f'<g transform="translate({f(x)} {f(y)}) scale({s})">')
    dot(0,0,2.18,'none',pale)
    if name in ('mine','quarry'):
        diamond(0,0,2.05,pine)
        if name=='quarry':diamond(0,0,1.28,pale)
    elif name=='hut':
        poly([(-1.48,1.35),(-1.48,-.4),(0,-1.67),(1.48,-.4),(1.48,1.35)],brown,ink,.24)
        box(-.31,.05,.62,1.26,pale,'none')
    elif name=='station':poly([(-1.7,1.4),(0,-1.8),(1.7,1.4)],pine)
    elif name=='cargo':box(-1.25,-1.25,2.5,2.5,brown,ink,.22)
    elif name=='abandoned':
        for i in (-1,1):line([(-1.2,i*1.2),(1.2,-i*1.2)],brown,.77)
    elif name=='bridge':box(-1.53,-1.15,3.06,2.3,pale,red,.48)
    elif name=='spring':dot(0,0,1.42,river,river)
    elif name=='point':dot(0,0,.86,pale,ink,.24)
    elif name=='gate':
        dot(0,0,4.8,pine,pale,.45);dot(0,0,3.96,gold,'none',.3)
        for i in range(24):
            a=pi*i/12;line([vec(a,3.6),vec(a,4.1)],brown,.18)
        dot(0,0,2.96,pine,pine)
        pth('M-1.4 1.58V-.42A1.4 1.4 0 0 1 1.4 -.42V1.58Z','none',0,pale)
        pth('M-.75 1.58V-.35A.75 .75 0 0 1 .75 -.35V1.58Z','none',0,red)
    layer(None)
layer('locations')
fn={105:'mine',106:'mine',113:'hut',114:'spring',117:'station',119:'station',122:'cargo',124:'quarry',126:'abandoned',127:'hut'}
for i in range(101,128):symbol(*pt(i),fn.get(i,'point'))
symbol(*xy(*F['9']['plan_xy_m']),'bridge')
symbol(*pt('GATE'),'gate')
for p,b,t,alignment in [(xy(2050,1850),(215.8,138.3),'HOME','start'),(pt('PORT'),(249,137.65),'PORT','start')]:
    dot(*p,.76,rail,paper,.35);line([p,b],rail,.3,dash('.7 .7'))
    text(*b,t+' 上層',3.13,rail,alignment,'plain',1.2)
layer(None)
layer('typesetting')
def tag(n,x,y):
    main=n<100; c=red if main else pine
    w=5.45 if n<10 else 6.5
    h=3.38 if main else 2.85
    q=[(x-w,y-h*.61),(x-w+.95,y-h),(x+w-.95,y-h),(x+w,y-h*.61),(x+w,y+h*.61),(x+w-.95,y+h),(x-w+.95,y+h),(x-w,y+h*.61)]
    if main:
        poly(q,pale,c,.29)
    else:
        box(x-w+.9,y-2.09,2*w-1.8,4.18,pale,'none',0)
    text(x,y-.09,'R'+str(n),3.85 if main else 3.09,c,face='bold')
for tpl in [(3,199.5,127.55),(7,248.8,127.5),(12,211.6,84.4),(12,295,70.2),(65,196.2,140.1),(65,271.7,208.6),(112,296,104.6),(165,270,156.25),(201,173.3,177.7),(214,195.38,75.3),(215,247.7,93.8),(231,301.62,173.4),(240,346,154.4),(245,186.05,191)]:
    tag(*tpl)
text(224.5,117.0,'GATE 1',4.87,pine,face='roman',halo=1.6)
text(149,119.8,'アルデン大街道',4.18,red,halo=1)
text(290,119.8,'ヴェイラン大街道',4.18,red,halo=1)
# A second badge near each road name, equal scale.
# Keep both names visible; number shields belong to the approach to the fork.
for x,y,t,c in [(197.5,103,'ヴァルド岩山',ink),(331,84,'オルド大柱',ink),(247,107.4,'ネルガ竪穴',paper),
                (278,142,'レムナ崖',brown),(272,172,'レムナ谷',brown),(324,198,'エルナ岩棚',pine),
                (160.5,207.6,'リューネ沢',river),(236,241,'リューネ池',river)]:
    text(x,y,t,3.82,c,halo=0 if c==paper else 1.38)
for n,x,y in [(1,266,77),(2,329.5,133.1),(3,131,153),(4,195.4,59.8),(5,313,184),(6,366,128),(7,202,224),(8,326,216.3),(9,198,216),(10,296,136),(11,148,137.2)]:
    text(x,y,F[str(n)]['display_name_ja'],3.42,ink if n<10 else rail,halo=1.44)
text(284.5,110.3,'ネルガ観測点',3.35,halo=1.2)
text(154.5,173.5,'リューネ水場',3.47,river,halo=1.1)
# Survey spot heights: same typographic class, not hints or additional signposts.
for n,x,y in [(101,113,123),(102,161,91),(103,184.1,120.1),(104,219,150.9),(105,265,89.4),(106,325,120),(107,327,161.8),(108,267,195.8),(109,281.3,225.3),(112,303,58.8),(114,144.8,186.3),(117,202,66),(119,275.6,105.3),(120,262,120),(121,306,151.3),(122,307,190.1),(124,375,134),(125,180.8,203),(126,216.3,211.9),(127,326.7,230.1)]:
    z=N[str(n)][2];text(x,y,('+' if z>0 else '−')+str(abs(z)),3.32,stone,face='bold',halo=1.14)
layer(None)
# Street-level field sketch: an inset engraving, not geographic detail in plan.
layer('gate-view')
text(44.5,44,'街 道 の 起 点',4.7,pine,spacing=.42)
text(44.5,52.3,'GATE 1',6,red,face='roman',spacing=.66)
vignette=[(14,98),(14,64),(17,64),(17,61),(27,61),(34,58.6),(56,58.6),(63,61),(72,61),(72,64),(75,64),(75,98)]
poly(vignette,'#e1d6b9',brown,.38)
clip('pano',vignette)
# An original pen engraving based on the approved 004: unlike the flat road
# diagram, the rock is isolated and broad; the two ways lead behind it.
box(11,55,69,47,'#69756a','none')
for j in range(70):
    y=58+j*.39
    line([(13,y),(77,y-.37)],r.choice([pine,'#5b6559','#404a43']),uni(.12,.23))
def stone_face(q,base,shadow,cut,steps=1):
    detail=[]
    for a,b in pairs(loop(q)):detail.extend(rag(a,b,.29)[:-1])
    poly(detail,base,shadow,.15)
    for a,b in pairs(q):
        if d(a,b)>.8 and steps:etch(a,b,cut,shadow,.38,.18)
    line(detail,shadow,.14)
def scribble(path0,c=stone,width=.2):
    q=[]
    for u,v in pairs(path0):q.extend(rag(u,v,.13)[:-1])
    line(q+[path0[-1]],c,width)
# Broken strata in the ceiling and the receding mouths of the two roads.
for j in range(8):
    x,y=uni(12,73),uni(56,67)
    scribble([(x-7,y+3.2),(x,y),(x+9,y-1.5),(x+14,y-4.7)],'#abb19c',.16)
for x,side in ((28.8,-1),(60.9,1)):
    for j in range(6):
        pts=[(x+(13-j*1.3)*cos(t*pi/29),82-(17-j*2)*sin(t*pi/29)) for t in range(30)]
        wiggle=[add(q,uni(-.38,.38),uni(-.38,.38)) for q in pts]
        poly(wiggle,['#85907a','#788878','#697969','#547164','#405d57','#294e4a'][j],pine,.15)
        for a,b in pairs(wiggle):etch(a,b,-1.2,'#325049',.38,.16)
        for _ in range(10):
            p=r.randrange(0,len(pts)-2);line([add(k,0,.48) for k in wiggle[p:p+3]],'#a5ab8f',.09)
for q0,b0,c0,h in [
    ([(10,56),(44,56),(37,61),(31,61.5),(28,63),(23,64),(20,70),(17,82),(12,84)],'#52655b',ink,1.9),
    ([(76,56),(79,86),(70,86),(65.5,81),(67,78),(72,70),(74,61)],'#425651',ink,2.3),
    ([(68,81),(70,72),(75,68),(75,73),(72,82)],'#97a289',pine,1.9),
    ([(13,76),(17,70),(20,63),(31,58),(25,66),(21,75),(22,84),(12,91)],'#394f49',ink,-2.1)]:
    stone_face(q0,b0,c0,h)
# Curb, converging flagstones, and a rail kept to the right.
floor=[(10,92),(17,85),(23,81.7),(28,81.1),(33,81),(49,82),(60,81.5),(66,81),(76,90),(80,100),(8,100)]
poly(floor,'#d6caa6',ink,.15)
for j in range(20):
    y=81.5+18*(j/19)**1.75
    x=uni(19,64)
    for _ in range(8):
        x=uni(12,75);span=uni(2.3,9.6)
        scribble([(x,y),(x+span*.48,y+uni(-.25,.23)),(x+span,y-.07)],r.choice([gold,'#958265','#ccb087']),uni(.09,.19))
for q in [[(28,81),(22,83),(15,88)],[(28.5,81),(25,85),(13,101)],[(29.5,81),(29,86),(25,100)],
          [(30,81),(32,84),(43,98)],[(60,81),(56,92),(52,99)],[(61.7,81),(63,87),(71,99)]]:
    scribble(q,brown,.18)
for i in range(66):
    x=uni(10,70);y=uni(90,99)
    line([(x,y),(x+uni(.2,1.3),y-.14)],r.choice(['#9c845e','#af9479']),.12)
poly([(65,81),(69,80),(79,86),(78,92)],'#b8ac8e',ink,.24)
for j in [0,1.35]:
    line([(66.4+ .3*j,81),(68+j,82.3),(79+2*j,89.5)],ink,.42)
for j in range(12):
    t=j/11;line([(66+11*t,81.2+7.6*t),(66.8+13*t,80.61+7*t)],stone,.28)
# The separating boulder has a broken, low crown rather than a pillar.
stone_face([(32,81),(37,75),(41,70),(45,68),(48,67),(52,68),(57,71),(59,83),(53,87),(43,88),(36,85)],'#837759',ink,1.6)
for q,b0,c0,h in [
    ([(31,81),(38,74),(42,69),(47,67),(51,68),(44,73),(37,84)],'#c4ae84',brown,2.5),
    ([(34,84),(45,71),(48,68),(57,71),(51,72),(41,84),(39,86)],'#867650',ink,1.8),
    ([(37,85),(44,76),(49,73),(56,71),(52,75),(47,78),(42,85)],'#e0cea8',brown,1.5),
    ([(40,86),(49,77),(55,72),(58,73),(55,77),(50,79),(43,87)],'#a89672',ink,2.1),
    ([(41,87),(50,79),(58,73),(60,82),(50,87),(46,88)],'#5b6555',ink,2.35),
    ([(47,87),(54,80),(56,80),(59,79),(58,85),(55,85),(52,87)],'#40574c',ink,1.25),
    ([(31,82),(35,78),(37,79),(35,84)],'#a49773',brown,1.7)]:
    stone_face(q,b0,c0,h)
for _ in range(55):
    x=uni(38,57);y=uni(69,85)
    if not ((x-46)/10)**2+((y-78)/9)**2<.99:continue
    l=uni(.5,3.3)
    scribble([(x,y),(x-l*.36,y+l*.27),(x-l*.67,y+l*.77)],r.choice([ink,brown,gold,'#f3ddaf']),uni(.09,.23))
for j in range(135):
    x=uni(30,62);y=89-((x-46)/6.7)**2+uni(-.62,.66);w=uni(.15,1.3)
    poly([(x,y),(x+w*.39,y-w*.66),(x+w,y)],r.choice([brown,stone,pine,gold]))
# Left landing and curb. Lighting is never a navigational promise on this sheet.
box(13.9,57,3.25,35,pine,ink,.3)
for j in range(7):
    x=14.3+j*.35;line([(x,60),(x,91)],r.choice([brown,gold,ink]),.18)
for y in (66,74,82,89):
    box(13.6,y,4.1,1.69,stone,ink,.19)
    dot(16.6,y+.81,.26,ink,ochre)
for x in [16,19.4,22.4]:
    y=94-(x-14)*.45
    box(x,y-4,.85,4.35,brown,ink,.23)
    line([(x-.16,y-3.55),(x+1.12,y-3.55)],ink,.33)
for y in [91,92.8]:line([(16,y),(23.1,y-3.12)],ink,.29)
for j in range(5):
    x=31.2+.94*j; y=81.85+.63*j; h=1.72+.12*j
    box(x,y-h,.29+.033*j,h,stone,ink,.1)
    if j<4:
        pth(f'M{f(x)} {f(y-h+.44)}q.51 .68 .94 .51',ink,.12)
layer(None)
line(loop(vignette),brown,.31)
for x,n,t in [(28,3,'アルデン大街道'),(61.6,7,'ヴェイラン大街道')]:
    tag(n,x,98.5);text(x,106.2,t,3.31,ink)
text(44.4,113.4,'降り場から二本の大街道を望む',3.19,stone,face='plain')
line([(15,119),(74,119)],gold,.18);diamond(44.5,119,1,pine)
# Lift levels are schematic, not another route.
text(44.5,127,'ターミナルの高低',4.4,pine,spacing=.2)
for y,z,t in [(138,'+195','中央広場'),(147,'+145','ポート'),(156,'+80','上側乗降場'),(172,'0','徒歩街道入口')]:
    text(17,y,t,3.65,pine if z=='0' else ink,'start')
    line([(46,y),(53,y)],gold,.24,dash('.5 1'))
    text(72,y,z+' m',3.57,pine if z=='0' else ink,'end','bold')
line([(16,161),(73,161)],gold,.15)
text(44.5,165,'下りリフトで八十メートル',3.24,brown)
text(44.5,181,'徒歩街道入口を標高零とする。',3.23,stone)
line([(15,188),(74,188)],gold,.2);diamond(44.5,188,1,pine)
text(44.5,196,'読 図 の 手 引',4.2,pine)
for j,t in enumerate(['二重線と実線は整備された街道。','破線の横道は、開口までを記す。','端の横線より先の地形は図外。','軌道は歩くための道ではない。']):
    text(15,206+j*6.4,t,3.36,ink,'start','plain')
text(44.5,236.2,'平面距離の目安',3.33,brown)
# 800m at 1:16,000 is also the exact 50mm field check.
for j in range(4):box(19.5+j*12.5,244.2,12.5,1.46,pine if j%2==0 else pale,pine,.22)
for j in range(5):
    x=19.5+j*12.5;line([(x,243.35),(x,246.3)],pine,.26)
    text(x,249.6,str(j*200)+(' m' if j==4 else ''),3.08,ink,face='bold')
layer(None)
layer('key')
for i,(k,t) in enumerate([('trunk','主要街道'),('regional','地域街道'),('link','連絡路'),('trail','未整備の横道・開口端'),('rail','鉱山軌道'),('old','旧軌道')]):
    x=[16,77,135,190,283,347][i]
    stroke([(x,269),(x+14,269)],k);text(x+18,269,t,3.6,ink,'start')
for x,k,t in [(17,'mine','鉱山'),(52,'quarry','採石場跡'),(95,'hut','小屋'),(128,'station','観測・測量'),(178,'cargo','荷捌き場'),(222,'bridge','橋'),(248,'spring','水場'),(279,'abandoned','廃鉱山'),(321,'point','街道上の地点')]:
    symbol(x,277.4,k);text(x+4.5,277.4,t,3.35,ink,'start')
text(15,284.8,'標高は街道入口を基準とした概数（m）。ホームは地上と中央広場をつなぐ。ポートは広場の下層の港。',3.08,stone,'start','plain')
text(404,284.8,'平面縮尺 約 1 : 16,000　　軌道の間隔は広げて図示',3.12,stone,'end','plain')
layer(None)
emit('</svg>')
svg='\n'.join(out);(dst/'gate.svg').write_text(svg)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=arg.browser)
    pg=b.new_page()
    pg.set_content('<html lang="ja"><meta charset="utf-8"><style>@page{size:420mm 297mm;margin:0}body{margin:0;line-height:0}svg{display:block}</style>'+svg+'</html>')
    pg.evaluate('document.fonts.ready')
    texts=pg.evaluate("""Array.from(document.querySelectorAll('text'), t=>({text:t.textContent,...t.getBBox().toJSON?.(),box:[t.getBBox().x,t.getBBox().y,t.getBBox().width,t.getBBox().height]}))""")
    raw=pg.pdf(print_background=True,prefer_css_page_size=True)
    b.close()
# PDF normalisation corrects the CSS-page rounding, preserving both metric axes.
mm=72/25.4
source=fitz.open(stream=raw,filetype='pdf')
assert len(source)==1
dest=fitz.open()
pg=dest.new_page(width=420*mm,height=297*mm)
# The outer-rule footprint is the physical registration reference, not the
# browser media box. Use it to compensate sub-point CSS rounding on each axis.
frame=next(t['rect'] for t in source[0].get_drawings() if t['rect'].width>1100 and t['rect'].height>790)
sx=407*mm/frame.width; sy=284*mm/frame.height
x0=6.5*mm-frame.x0*sx; y0=6.5*mm-frame.y0*sy
target=fitz.Rect(x0,y0,x0+source[0].rect.width*sx,y0+source[0].rect.height*sy)
pg.show_pdf_page(target,source,0,keep_proportion=False)
dest.save(str(dst/'gate.pdf'),deflate=True,garbage=4,no_new_id=True)
doc=fitz.open(dst/'gate.pdf')
pg=doc[0]
pg.get_pixmap(matrix=fitz.Matrix(1.45,1.45)).save(dst/'proof.png')
pg.get_pixmap(matrix=fitz.Matrix(1.27,1.27),colorspace=fitz.csGRAY).save(dst/'gray.png')
print(len(svg),len(raw),len(pg.get_images()),len(pg.get_fonts()))
collisions=[]
for n,t in enumerate(texts):
    x,y,w,h=t['box']
    for k in texts[n+1:]:
        xx,yy,ww,hh=k['box']
        if min(x+w,xx+ww)-max(x,xx)>.05 and min(y+h,yy+hh)-max(y,yy)>.05:
            collisions.append((t['text'],k['text']))
print('potential collisions',collisions)
assert not collisions, 'Check font versions and actual text positioning.'
(dst/'labels.json').write_text(json.dumps(texts,ensure_ascii=False,indent=1))
