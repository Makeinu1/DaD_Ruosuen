"""Read the physical PDF back independently from the generator; check optional full output too.
python check.py --root . --out /tmp/gate
Requires PyMuPDF, Poppler's pdffonts, ImageMagick for the two light previews.
"""
import argparse,hashlib,json,math,re,subprocess,tempfile
from pathlib import Path
from xml.etree import ElementTree as ET
import fitz
p=argparse.ArgumentParser()
p.add_argument('--root',type=Path,default=Path.cwd())
p.add_argument('--out',type=Path,required=True)
args=p.parse_args()
out=args.out.resolve()
page_pdf=out/'gate.pdf'
atlas=args.root/'world/underground/atlas.json'
oldfile=args.root/'world/underground/maps/area-1/area-1-institute-ja-r03.pdf'
west=args.root/'notes/maps/ruosuen-episode01-player-town-map.webp'
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(atlas)=='dc4337c45dc75b0c2a58a9af0d84b7b0f8e490ec27da37efdfd70ebe5162128b'
assert sha(oldfile)=='fdfd9f366172431de247cba705603789097c125ed8953f754d328396898f3582'
assert sha(west)=='5764603da4584a4ed46c32fc256be18b5fea7f7c31306e2494f13a555f879e7f'
a=json.loads(atlas.read_text())
m=72/25.4
d=fitz.open(page_pdf)
assert d.page_count==1
g=d[0];w,h=g.rect.width/m,g.rect.height/m
assert abs(w-420)<.005 and abs(h-297)<.005
assert not g.get_images() and not g.get_links() and not d.embfile_count()
P=g.get_drawings()
bars=[v['rect'] for v in P if abs(v['rect'].y0/m-244.2)<.008 and abs(v['rect'].width/m-12.5)<.008]
assert len(bars)==4
scale=(max(x.x1 for x in bars)-min(x.x0 for x in bars))/m
assert abs(scale-50)<.005
fonts=subprocess.check_output(['pdffonts',str(page_pdf)],text=True).splitlines()[2:]
assert fonts and all(re.search(r'yes\s+yes\s+yes\s+\d+\s+\d+\s*$',x) for x in fonts)
assert any('NotoSerifCJKjp' in x for x in fonts) and any('NotoSansCJKjp' in x for x in fonts)
s=g.get_text()
check=['王立地図院','GATE 1','HOME 上層','PORT 上層','+195 m','+145 m','+80 m','0 m','−5','−20','−50',
       'アルデン大街道','ヴェイラン大街道','未整備の横道','端の横線より先の地形は図外。','リューネ池']
check.extend([v['display_name_ja'] for v in a['areas']])
check.extend([v['display_name_ja'] for v in a['facilities'] if 'display_name_ja' in v])
assert not [c for c in check if c not in s]
assert set(map(int,re.findall(r'\bR(\d+)\b',s)))=={int(v['id'][6:]) for v in a['routes']}
assert not re.findall('湖|鯨|狼|採集|開花|空雪花|月光|未探索|洞窟|タッカー|DM|S34|N108|蘇生|報酬|依頼|天井|裂け目|安全|正解|目的地|行き止まり',s)
# Independent PDF vector check: every surveyed straight run must survive export.
lines=[v for v in P if v['type']=='s']
def points(v):
    runs=[e for e in v['items'] if e[0]=='l']
    return [runs[0][1]]+[e[2] for e in runs] if runs else []
def eq(u,v,tol=.009):
    return abs(u[0]/m-v[0])<=tol and abs(u[1]/m-v[1])<=tol
def coords(v):return [(87+x/16,250-y/16) for x,y in v]
def dist(q,b):return math.hypot(q[0]-b[0],q[1]-b[1])
records=[v for v in a['segments'] if v.get('plan_xy_m')]
assert len(records)==40
marks=0
ordered_paths=[points(v) for v in lines]
for v in records:
    q=coords(v['plan_xy_m'])
    assert any(len(u)==len(q) and all(eq(x,y) for x,y in zip(u,q)) for u in ordered_paths),v['id']
    if v['maintenance']=='unmaintained':
        hits=[u for u in lines if len(points(u))==2 and
              eq(((points(u)[0].x+points(u)[1].x)*.5,(points(u)[0].y+points(u)[1].y)*.5),q[-1])
              and abs(dist(*points(u))/m-3.54)<.009]
        assert len(hits)==2 and all(abs(b-c)<.009 for b,c in zip(sorted(v['width']/m for v in hits),[.74,2.38]))
        marks+=1
assert marks==7
# The filled approaches alternate by stroke style, not by highlighted destination.
for ram in [range(1,16),range(16,33),range(33,40)]:
    sty=set()
    for i in ram:
        z=next(v for v in records if v['id']=='SEGMENT:'+str(i))
        q=coords(z['plan_xy_m'])
        sty.add(tuple(sorted((round(t['width']/m,2),t['color'],t['dashes']) for t,u in zip(lines,ordered_paths) if len(u)==len(q) and all(eq(x,y) for x,y in zip(u,q)))))
    assert len(sty)==1
texts=json.loads((out/'labels.json').read_text())
for i,v in enumerate(texts):
    x,y,ww,hh=v['box']
    assert min(x,y,420-x-ww,297-y-hh)>6
    for z in texts[i+1:]:
        xx,yy,ww2,hh2=z['box']
        assert min(x+ww,xx+ww2)-max(x,xx)<=.05 or min(y+hh,yy+hh2)-max(y,yy)<=.05,(v,z)
svg=ET.parse(out/'gate.svg')
layers=[e.attrib['id'] for e in svg.getroot() if e.tag.endswith('}g') and 'id' in e.attrib]
assert len(layers)==10,layers
# Real full-sheet, 300-dpi rasterisation from vector objects; don't save a
# second large print image in the repository. Render proof directly at 72dpi too.
px=g.get_pixmap(dpi=300)
size=[px.width,px.height];assert size==[4961,3508]
del px
old=fitz.open(oldfile)
with tempfile.TemporaryDirectory() as temp:
    tmp=Path(temp)/'proof.png'
    def preview(name,pg,factor):
        pg.get_pixmap(matrix=fitz.Matrix(factor,factor)).save(tmp)
        result=out/(name+'.webp')
        subprocess.run(['convert',str(tmp),'-define','webp:method=6','-quality','86',str(result)],check=True)
        assert result.stat().st_size<tmp.stat().st_size
        print(name,'preview PNG to WebP',tmp.stat().st_size,'->',result.stat().st_size)
    preview('gate',g,1.59)
    comparison=fitz.open()
    pg=comparison.new_page(width=1350,height=620)
    pg.draw_rect(pg.rect,color=None,fill=(.95,.93,.88))
    pg.insert_text((25,32),'AREA 1    /    GATE 1',fontname='hebo',fontsize=19,color=(.09,.27,.27))
    for x,label,doc in [(25,'03    /    王立地図院・現行の携行図',old),(688,'改稿候補    /    二本の街道と降り場の挿絵',d)]:
        pg.insert_text((x,65),label,fontname='japan',fontsize=15,color=(.2,.17,.13))
        pg.show_pdf_page(fitz.Rect(x,78,x+635,527),doc,0)
    pg.insert_text((25,558),'確認する点：小図の左右と街道名が対応するか。未整備の横道と確認範囲の端を、どこでも同じように読み取れるか。',fontname='japan',fontsize=15,color=(.18,.22,.22))
    pg.insert_text((25,592),'比較用・縮小表示。印刷は各原稿をＡ３横、倍率１００％で。',fontname='japan',fontsize=13,color=(.37,.29,.2))
    preview('compare',pg,1.56)
result={'sha256':sha(page_pdf),'bytes':page_pdf.stat().st_size,'size_mm':[round(w,4),round(h,4)],'raster_at_300dpi':size,
        'bar_800m_mm':round(scale,6),'vector_pdf_segments_read_back':len(records),'all_terminal_bars':marks,'type3_or_truetype_embedded_subsets':len(fonts),
        'collision_tested_labels':len(texts),'text_intersections':0,'permitted_road_numbers':12,'art_layers':layers,'paper_run':False}
print(json.dumps(result,ensure_ascii=False,indent=2))
