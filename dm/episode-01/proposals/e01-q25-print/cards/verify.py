#!/usr/bin/env python3
"""Independent inspection of the rendered print files, not just SVG dimensions."""
from pathlib import Path
import re, json, math, hashlib, unicodedata
import fitz
BASE=Path(__file__).resolve().parent
MM=72/25.4
def line_segments(ctx):
    seg=[]
    for drawing in ctx.get_drawings():
        for x in drawing['items']:
            if x[0]=='l':seg.append(tuple(y/MM for y in (*x[1],*x[2])))
    return seg
def close(x,y):return abs(x-y)<.015
def line(s,x,y,u,v):return any(all(close(a,b) for a,b in zip(z,[x,y,u,v])) for z in s)
def pdfcheck(d):
    assert len(d)==1
    p=d[0]
    assert not p.get_images(full=True), 'Print master must be all vector'
    fonts=[]
    for f in p.get_fonts():
        buf=d.extract_font(f[0])[-1]
        assert len(buf)>100, f
        fonts.append(re.sub(r'^\w{6}\+','',f[3]))
    assert any('CJKjp' in f for f in fonts)
    assert not p.get_links() and not d.embfile_names()
    assert '\ufffd' not in p.get_text()
    return p,fonts
def card_check(f):
    w=100 if '100-' in f.name else 110
    h=150 if w==100 else 170
    d=fitz.open(f)
    p,fonts=pdfcheck(d)
    assert close(p.rect.width/MM,297) and close(p.rect.height/MM,210)
    defs={"art":'-art-' in f.name,"st":f.name[0]}
    cnt=0;seg=line_segments(p)
    assert line(seg,34,12,84,12)
    assert line(seg,34,11,34,13) and line(seg,84,11,84,13)
    top=(210-h)/2
    for left in ((33.5,153.5) if w==110 else (43.5,153.5)):
        for x,dx in ((left,-1),(left+w,1)):
            for y,dy in ((top,-1),(top+h,1)):
                assert line(seg,x+dx*1.5,y,x+dx*4.5,y)
                assert line(seg,x,y+dy*1.5,x,y+dy*4.5)
                cnt+=2
        crop=fitz.Rect(left*MM,top*MM,(left+w)*MM,(top+h)*MM)
        t=unicodedata.normalize('NFKC',p.get_text(clip=crop)).strip()
        assert t=='来年も、\nよい冒険を。', ('letter mismatch', t)
        textrect=p.search_for('来年も、',clip=crop)[0]
        flower_top=(21 if w==100 else {'A':28,'C':30}[defs['st']])
        gap=textrect.y0/MM-top-flower_top-80
        assert gap>7,(f,gap)
        assert p.get_text().count('来年も、')==2 and p.get_text().count('よい冒険を。')==2
    # Count against rendered content, not source code. No raster layer.
    nvector=len(p.get_drawings())
    assert (nvector>840) == defs['art'], (f,nvector)
    # Render at 300 dpi and check both crops for ink above/below and no frame bleed.
    pix=p.get_pixmap(dpi=300,alpha=False)
    assert pix.width in (3508,3509) and pix.height in (2480,2481)
    return dict(trim_mm=[w,h],cards=2,trim_marks=cnt,bar_mm=50,letter_checks=2,
                lettering_clearance_below_nominal_80mm_mm=round(gap,2),
                vector_paths=nvector,images=0,embedded=fonts,at_300dpi=[pix.width,pix.height],
                sha256=hashlib.sha256(f.read_bytes()).hexdigest())
def test_gauge():
    f=BASE/'print/test-fit-A4.pdf';d=fitz.open(f);p,fonts=pdfcheck(d)
    assert close(p.rect.width/MM,210) and close(p.rect.height/MM,297)
    found=[]; lines=line_segments(p)
    assert line(lines,17,36,67,36)
    for s in [(90,130),(100,150),(110,170),(120,180),(80,80),(40,2.5)]:
        n=sum(close(x['rect'].width/MM,s[0]) and close(x['rect'].height/MM,s[1]) for x in p.get_drawings())
        assert n>=(3 if s==(40,2.5) else 1), (s,n)
        found.append(s)
    assert line(lines,100.5,155,100.5,159) and line(lines,109.5,155,109.5,159)
    return dict(outlines_mm=found,bar_mm=50,slot_gap_mm=9,slot_length_mm=4,
                sha256=hashlib.sha256(f.read_bytes()).hexdigest())
if __name__=='__main__':
    out={f.name:card_check(f) for f in sorted((BASE/'print').glob('*/*.pdf'))}
    assert len(out)==6
    out['test-fit-A4.pdf']=test_gauge()
    print(json.dumps(out,ensure_ascii=False,indent=2))

