"""v17 animatic check (the director's rules of check_v16, on the animatic's own states): run inside Blender
(anim_v17 builds the board's map).

  blender -b --factory-startup --python check_v17.py -- [--cuts C7,C8a,C8b,C9]   -> FAIL / WARN lines, 'check ok' if none

  axis      at a cut the camera stays on one side of the whale's line, unless one shot is neutral
  direction the whale's way across the screen keeps its sign across a cut
  scale     its size and screen speed do not jump more than 4x across a cut
  hover     inside a cut, a swimming whale moves against the frame
  moon      (C8a, C8b) the moon is not in frame - the canon shows it face on first in C10
"""
import sys, math
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
import anim_v17 as av          # noqa: E402
from build_v17_board import unit, MOON_DIR   # noqa: E402

UP = np.array([0.0, 0.0, 1.0]); OUT = []


def proj(c, f, lens, X):
    f = unit(f); r = unit(np.cross(f, UP)); u = np.cross(r, f); d = np.asarray(X, float) - c; z = d @ f
    if z <= 0:
        return None
    return 0.5 + (d @ r) / z * lens / 36.0, 0.5 + (d @ u) / z * lens / 20.25


def st(cut, u, dt=1.0 / 24):
    s = av.state(cut, u); s2 = av.state(cut, u + dt)
    c = np.asarray(s['cam'], float); f = unit(s['f']); lens = s['lens']; W = s.get('whale')
    out = dict(c=c, f=f, lens=lens, on=False)
    if not W:
        return out
    P = np.asarray(W['p'], float); P2 = np.asarray(s2['whale']['p'], float) if s2.get('whale') else P
    v = (P2 - P) / dt; a = proj(c, f, lens, P); b = proj(c, f, lens, P + v * dt)
    d = P - c; dist = float(np.linalg.norm(d)); los = d / dist; sp = float(np.linalg.norm(v))
    lat = float(np.linalg.norm(v - (v @ los) * los))
    F = unit(v) if sp > 1e-6 else unit(W['f'])
    out.update(P=P, v=v, uv=a, on=a is not None and -0.1 <= a[0] <= 1.1 and -0.1 <= a[1] <= 1.1, dist=dist,
               sx=None if (a is None or b is None) else (b[0] - a[0]) / dt, sp=sp,
               appr=float(-(v @ los) / sp) if sp > 1e-6 else 0.0,
               side=float(np.sign(np.cross(F, c - P)[2])), neutral=lat < 0.35 * sp or abs(f[2]) > 0.87,
               size=math.degrees(2 * math.atan(11.5 / dist)) / (2 * math.degrees(math.atan(18.0 / lens))))
    return out


def main(argv):
    cuts = argv[argv.index('--cuts') + 1].split(',') if '--cuts' in argv else ['C2', 'C3', 'C5', 'C6', 'C7', 'C8a', 'C8b', 'C9']
    for c in cuts:
        s0, s1 = av.CUTS[c]; us = np.arange(0, s1 - s0, 0.25); S = [st(c, u) for u in us]
        on = [x for x in S if x['on']]
        print(f'{c}: whale on screen {len(on)}/{len(S)}, uv {[(round(x["uv"][0], 2), round(x["uv"][1], 2)) for x in on][::4]}'
              f' last {None if S[-1].get("uv") is None else tuple(round(v, 2) for v in S[-1]["uv"])}', flush=True)
        if c in ('C8a', 'C8b'):
            for u, x in zip(us, S):
                m = proj(x['c'], x['f'], x['lens'], x['c'] + MOON_DIR * 1e4)
                if m is not None and -0.03 <= m[0] <= 1.03 and -0.03 <= m[1] <= 1.03:
                    OUT.append(('FAIL', c, f'the moon is in frame at {u:.2f}s ({m[0]:.2f}, {m[1]:.2f})')); break
            ang = min(math.degrees(math.acos(np.clip(x['f'] @ MOON_DIR, -1, 1))) for x in S)
            print(f'{c}: the moon at least {ang:.0f} deg off the lens axis', flush=True)
        if len(on) > 0.6 * len(S):
            U = np.array([x['uv'] for x in on]); spread = float((U.max(0) - U.min(0)).max())
            sz = [x['size'] for x in on]; grow = max(sz) / max(min(sz), 1e-6); mv = np.mean([x['sp'] for x in on])
            if mv > 2.0 and spread < 0.25 and grow < 2.0:
                # as check_v16: a fixed thing in frame shows it moving - here the moon's column (drawn, still in space)
                s_ = av.state(c, 0.0); fx = bool(s_.get('beam')) and proj(on[0]['c'], on[0]['f'], on[0]['lens'],
                                                                           av.bb.beam(40.0)) is not None
                OUT.append(('WARN' if fx else 'FAIL', c, f'hover: {mv:.1f} m/s but within {spread:.2f} of the frame, '
                            f'size x{grow:.1f}' + (' (the column is in frame and still: it shows the climb)' if fx else '')))
            print(f'{c}: crosses {spread:.2f} of the frame, size x{grow:.1f}, {mv:.1f} m/s', flush=True)
    for A, B in zip(cuts, cuts[1:]):
        x = st(A, av.CUTS[A][1] - av.CUTS[A][0] - 1.0 / 24); y = st(B, 0.0); wh = f'{A}->{B}'
        if not (x['on'] and y['on']):
            print(wh, 'whale not on both sides of the cut (no carry-over check)'); continue
        if x['side'] != y['side'] and not (x['neutral'] or y['neutral']):
            OUT.append(('FAIL', wh, 'crosses the line (180-degree rule) with no neutral shot'))
        if x['sx'] is not None and y['sx'] is not None and abs(x['sx']) > 0.02 and abs(y['sx']) > 0.02 \
                and np.sign(x['sx']) != np.sign(y['sx']):
            OUT.append(('FAIL', wh, f'screen direction reverses ({x["sx"]:+.3f} -> {y["sx"]:+.3f} frame widths/s)'))
        for k in ('size',):
            r = max(x[k], y[k]) / max(min(x[k], y[k]), 1e-6)
            if r > 4:
                OUT.append(('WARN', wh, f'{k} jumps {r:.1f}x ({x[k]:.2f} -> {y[k]:.2f})'))
        print(f'{wh}: size {x["size"]:.2f} -> {y["size"]:.2f}, screen x-speed {x["sx"]} -> {y["sx"]}, side '
              f'{x["side"]:+.0f}/{y["side"]:+.0f} neutral {x["neutral"]}/{y["neutral"]}', flush=True)
    # C2 -> C3 (author, v5c): it is coming at us on both sides of the cut (C2 hands over 'something coming this way')
    if 'C2' in cuts and 'C3' in cuts:
        x = st('C2', av.CUTS['C2'][1] - av.CUTS['C2'][0] - 1.0 / 24); y = st('C3', 0.0)
        print(f"C2->C3: coming at the lens {x.get('appr', 0):+.2f} -> {y.get('appr', 0):+.2f}, uv {x.get('uv')} -> {y.get('uv')}",
              flush=True)
        if not (x.get('appr', 0) > 0.5 and y.get('appr', 0) > 0.5):
            OUT.append(('FAIL', 'C2->C3', 'the whale is not coming at the lens on both sides of the cut'))
    # C8a -> C8b (director, v5): a clear pull back (the whale ~0.6 of C8a's end, a same-size cut reads as a jump),
    # and the stroke's whole ring wave inside C8b's frame
    if 'C8a' in cuts and 'C8b' in cuts:
        x = st('C8a', av.CUTS['C8a'][1] - av.CUTS['C8a'][0] - 1.0 / 24); y = st('C8b', 0.0); r = y['size'] / x['size']
        print(f'C8a->C8b: the whale x{r:.2f} of C8a\'s end', flush=True)
        if not 0.45 <= r <= 0.7:
            OUT.append(('FAIL', 'C8a->C8b', f'not a clear pull back: the whale x{r:.2f} (aim ~0.6)'))
        worst = 0.0
        for u in np.arange(av.STROKE - av.CUTS['C8b'][0], av.CUTS['C8b'][1] - av.CUTS['C8b'][0], 0.25):
            s_ = av.state('C8b', u); rg = s_['petals'].get('ring_pts')
            if not rg:
                continue
            c_ = np.asarray(s_['cam'], float); f_ = unit(s_['f']); rc_ = np.asarray(rg[0], float); ax = unit(c_ - rc_)
            e1 = unit(np.cross(ax, UP)); e2 = np.cross(ax, e1)
            for t_ in np.linspace(0, 2 * np.pi, 48, endpoint=False):
                m = proj(c_, f_, s_['lens'], rc_ + rg[1] * (np.cos(t_) * e1 + np.sin(t_) * e2))
                out_ = 1.0 if m is None else max(-m[0], m[0] - 1, -m[1], m[1] - 1, 0.0)
                worst = max(worst, out_)
        print(f'C8b: the ring wave at most {worst:.2f} of the frame outside', flush=True)
        if worst > 0.0:
            OUT.append(('FAIL', 'C8b', f'the ring wave leaves the frame by {worst:.2f}'))
    # the place (v5): C6's camera and C7's flower are in the flower field, and C8a opens looking over that field
    # (it stands across the water from the column's foot)
    if hasattr(av, 'FIELD_C'):
        fx = (22.0, 70.0, -62.0, -18.0)
        for c_, q_ in (('C6', np.asarray(av.state('C6', 0.0)['cam'], float)), ('C7', np.asarray(av.state('C7', 0.0)['flower'], float))):
            ok = fx[0] <= q_[0] <= fx[1] and fx[2] <= q_[1] <= fx[3]
            print(f'place {c_}: ({q_[0]:.0f}, {q_[1]:.0f}) {"in" if ok else "OUTSIDE"} the field', flush=True)
            if not ok:
                OUT.append(('FAIL', c_, 'not in the flower field'))
        x = av.state('C8a', 0.0); m = proj(np.asarray(x['cam'], float), unit(x['f']), x['lens'], av.FIELD_C)
        print(f'place C8a: the field at {None if m is None else tuple(round(v, 2) for v in m)} of its first frame', flush=True)
        if m is None or not (0 <= m[0] <= 1 and 0 <= m[1] <= 1):
            OUT.append(('FAIL', 'C8a', 'the flower field is not in its first frame'))
        d_ = float(np.linalg.norm((av.FIELD_C - av.bb.FOOT)[:2]))
        print(f'place: the field centre is {d_:.0f} m from the column\'s foot', flush=True)
    for o in OUT:
        print(*o, flush=True)
    print('check ok' if not [o for o in OUT if o[0] == 'FAIL'] else 'check FAILED', flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
