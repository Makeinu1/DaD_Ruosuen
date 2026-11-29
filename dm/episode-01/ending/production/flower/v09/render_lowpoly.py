"""FL-01 v0.9: deterministic orthographic low-poly botanical schematic."""
import math, sys
from pathlib import Path
from html import escape
from math import sin,cos,pi
W,H=1200,770
WHITE=['#fff8df','#e8dcc0','#cfc2a2']; DARK=['#8c7759','#65543e','#514434']; GREEN=['#48644c','#324e3c','#74916a']; GOLD=['#e5b75e','#b48334','#f9d58a']
def model(state):
    faces=[]
    def poly(v,c): faces.append((v,c))
    def rod(a,b,r=.065,c=GREEN):
        for k in range(6):
            t=k*pi/3; u=(k+1)*pi/3
            poly([(a[0]+r*cos(t),a[1]+r*sin(t),a[2]),(a[0]+r*cos(u),a[1]+r*sin(u),a[2]),(b[0]+r*cos(u),b[1]+r*sin(u),b[2]),(b[0]+r*cos(t),b[1]+r*sin(t),b[2])],c[k%3])
    def blade(base,t,L,w,rise,c,serrated=False):
        def p(x,y,z): return (base[0]+x*cos(t)-y*sin(t),base[1]+x*sin(t)+y*cos(t),base[2]+z)
        a=p(0,0,0); b=p(L,0,rise); m=p(L*.48,0,rise*.55+.15)
        edge=[a]+[p(L*f,w*s,rise*f) for f,s in ([(.2,.55),(.32,.35),(.45,.95),(.57,.55),(.7,.8),(.8,.35)] if serrated else [(.3,.75),(.58,1),(.8,.55)])]+[b]+[p(L*f,-w*s,rise*f) for f,s in reversed(([(.2,.55),(.32,.35),(.45,.95),(.57,.55),(.7,.8),(.8,.35)] if serrated else [(.3,.75),(.58,1),(.8,.55)]))]
        for i in range(len(edge)): poly([m,edge[i],edge[(i+1)%len(edge)]],c[i%3])
    def bud(x,y,z,r,h,c):
        rings=[[(x+r*f*cos(k*pi/3),y+r*f*sin(k*pi/3),z+h*d) for k in range(6)] for f,d in [(0,0),(.85,.25),(1,.55),(.65,.82),(0,1)]]
        for j in range(4):
            for k in range(6): poly([rings[j][k],rings[j][(k+1)%6],rings[j+1][(k+1)%6],rings[j+1][k]],c[(k+j)%3])
    rod((0,0,0),(0,0,2.65))
    for t in [.2,2.4,4.1]: blade((0,0,1.12),t,1.7,.49,.13,GREEN,True)
    closed=state=='closed'; colors=DARK if closed else WHITE
    for x,y,z,r in [(-.85,.5,2.48,.27),(.85,.66,2.65,.29)]:
        rod((0,0,1.55),(x,y,z)); bud(x,y,z,r,.7,colors)
    rod((0,0,1.6),(.1,1.25,2.95))
    for i in range(9):
        t=i*2.4; x=.1+.29*cos(t); y=1.25+.29*sin(t); z=2.75+i*.075
        rod((.1,1.25,2.55+i*.06),(x,y,z),.025); bud(x,y,z,.1,.23,colors)
    if closed: bud(0,0,2.45,.52,1.0,DARK)
    else:
        for i in range(5): blade((0,0,2.65),i*2*pi/5,1.25,.43,.18,WHITE)
        remaining=5 if state in ('young','mature') else 2 if state=='release' else 0
        for i in range(remaining): blade((0,0,2.79),i*2*pi/5+pi/5,.87,.29,.35,WHITE)
        for i in range(5):
            t=i*2*pi/5; x=.21*cos(t);y=.21*sin(t)
            rod((0,0,2.7),(x,y,2.99),.035,GOLD); bud(x,y,2.97,.07,.13,GOLD)
        if state=='mature':
            for i in range(5):
                t=i*2*pi/5+pi/5; bud(.22*cos(t),.22*sin(t),2.78,.1,.2,GOLD)
        if state=='release':
            for i in range(3):
                x=-1.0+i*.95;y=-.25+i*.25;z=3.5+i*.24;t=.8+i*.8
                blade((x,y,z),t,.87,.29,.22,WHITE);bud(x,y,z-.08,.1,.2,GOLD)
    return faces

def project(faces, cx, cy, scale=72, az=-.7, el=.85):
    def p(v):
        x,y,z=v; u=x*cos(az)-y*sin(az); d=x*sin(az)+y*cos(az); return (cx+scale*u,cy-scale*(z*cos(el)-d*sin(el)),d*cos(el)+z*sin(el))
    items=[]
    for vs,c in faces:
        ps=[p(v) for v in vs]; items.append((sum(v[2] for v in ps)/len(ps),f'<polygon points="'+ ' '.join(f'{x:.1f},{y:.1f}' for x,y,d in ps)+f'" fill="{c}" stroke="#28372e" stroke-width=".38" stroke-opacity=".32"/>'))
    return ''.join(s for _,s in sorted(items,key=lambda q:q[0]))

def render():
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><rect width="100%" height="100%" fill="#f5f2e9"/><g font-family="sans-serif" fill="#273b35"><text x="32" y="42" font-size="25" font-weight="bold">FL-01 v0.9 | LOW-POLY LIFE CYCLE</text><text x="32" y="67" font-size="14">Orthographic schematic / geometry, not texture reference / dimensions illustrative</text>']
    states=[('closed','01  Closed / dark sheath'),('young','02  Young / no dispersal'),('mature','03  Mature / five fruits'),('release','04  Release / 3 of 5 shown'),('spent','05  Spent / outer sepals remain')]
    for i,(s,label) in enumerate(states):
        x=200+(i%3)*400;y=365+(i//3)*345
        out.append(f'<rect x="{x-188}" y="{y-278}" width="376" height="328" rx="9" fill="#fffdf7" stroke="#d3d0c1"/>');out.append(project(model(s),x,y-12,65));out.append(f'<text x="{x}" y="{y+30}" text-anchor="middle" font-size="15" font-weight="bold">{escape(label)}</text>')
    out.append('<text x="833" y="450" font-size="18" font-weight="bold">Dispersal unit</text>')
    # Enlarged unit, real petal and attached fruit, no independent wing.
    out.append('<g transform="translate(920 550)"><polygon points="0,70 -35,15 -30,-40 20,-100 55,-35 42,15" fill="#f5ead1" stroke="#ab9c79"/><polygon points="0,70 20,-100 10,0" fill="#fff9e8"/><polygon points="0,70 55,-35 10,0" fill="#d4c5a6"/><circle cx="0" cy="72" r="15" fill="#e7b65d" stroke="#9b7534"/><circle cx="0" cy="72" r="24" fill="#e7b65d" opacity=".22"/></g><text x="833" y="660" font-size="14">1 true petal + 1 fruit</text><text x="833" y="682" font-size="14">Only fruit emits faint light.</text></g></svg>')
    return ''.join(out)
if __name__=='__main__':
    path=Path(sys.argv[1] if len(sys.argv)>1 else 'FL01_v09_lowpoly.svg');path.write_text(render(),encoding='utf-8'); print(path)
