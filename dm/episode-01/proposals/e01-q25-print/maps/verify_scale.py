"""Generic smoke test for an unrotated A2-landscape 16x14-vector-grid PDF.
No page imagery, routes, positions, filenames, labels or plot data are printed.
Run with Python 3.10+ and PyMuPDF 1.26: python verify_scale.py my-grid.pdf
"""
import fitz,sys,json,math
def check(p):
    u=72/25.4
    close=lambda a,b:math.isclose(a,b,abs_tol=.002)
    def dims(a,b):return (abs(a.x-b.x)/u,abs(a.y-b.y)/u)
    assert p.rotation==0 and close(p.rect.width/u,594) and close(p.rect.height/u,420)
    xs=[];ys=[];rule=0;vectors=[]
    for path in p.get_drawings():
        for item in path['items']:
            if item[0]!='l':continue
            a,b=item[1:3];w,h=dims(a,b)
            if close(w,50.8) and close(h,0):rule+=1
            if close(w,0) and close(h,14*25.4):xs.append(a.x/u);vectors.append((a,b))
            if close(h,0) and close(w,16*25.4):ys.append(a.y/u);vectors.append((a,b))
    assert rule
    xs=sorted(set(round(t,4) for t in xs));ys=sorted(set(round(t,4) for t in ys))
    assert (len(xs),len(ys))==(17,15)
    for a,b in vectors:
        if close(a.x,b.x):assert close(min(a.y,b.y)/u,ys[0]) and close(max(a.y,b.y)/u,ys[-1])
        else:assert close(min(a.x,b.x)/u,xs[0]) and close(max(a.x,b.x)/u,xs[-1])
    err=[max(abs(x2-x1-25.4),abs(y2-y1-25.4)) for x1,x2 in zip(xs,xs[1:]) for y1,y2 in zip(ys,ys[1:])]
    assert len(err)==224 and max(err)<.002
    return {'sheet_mm':[594,420],'axes':[len(xs),len(ys)],'grid_cells':len(err),'target_cell_mm':25.4,
            'max_measurement_delta_mm':round(max(err),5),'rule_mm':50.8,'vector_tolerance_mm':.002}
if __name__=='__main__':
    if len(sys.argv)!=2:sys.exit(__doc__)
    doc=fitz.open(sys.argv[1]);assert doc.page_count==1
    print(json.dumps(check(doc[0]),indent=2))
