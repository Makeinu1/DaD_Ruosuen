"""v17 moving storyboard (animatic): the board's frames set in motion on the provisional beat (1 beat = 1 s), 80 s.

Each cut starts from its board panel (build_v17_board.panels) and moves the whale, the camera, the petals and the
light through the cut's seconds as the canon v17 table describes. Low resolution, grey clay, no sound (the beat
track and the cut labels are added when the frames are joined).

  blender -b --factory-startup --python anim_v17.py -- --out <dir> [--res 480] [--fps 12] [--only C5,C8a]
  -> <out>/<film frame 0000-0959>.png
"""
import sys, math, argparse, copy
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import build_v17_board as bb     # noqa: E402
from build_v17_board import unit, hd, beam, MOON_DIR, PC   # noqa: E402

# name: (film start, film end)  - canon v17
# animatic v2 (director, 2026-12-01): C2 6 -> 4 s, C3 10 -> 8 s, C7 6 -> 4 s; the 6 s saved are not spent (74 s)
CUTS = {'C1': (0, 6), 'C2': (6, 10), 'C3': (10, 18), 'C5': (18, 26), 'C6': (26, 32), 'C7': (32, 36),
        'C8a': (36, 44), 'C8b': (44, 50), 'C9': (50, 54), 'C10': (54, 62), 'C11': (62, 72)}
# animatic v5 (director, 2026-12-01, after the author kept v3's cuts): v3's compositions and seconds, with the canon's
# table of joins (what each cut takes from the last, what changes in it, what it hands on) - see JOIN below
# animatic v3 (director, 2026-12-01): C10 back inside the board's rock tunnel, cut 1.5 s after the whale is gone (72 s)


def sm(x):
    x = float(np.clip(x, 0, 1)); return x * x * (3 - 2 * x)


def keys(K, t):
    """cubic Hermite through [(t, value), ...] (Catmull-Rom inside, flat ends); values scalars or vectors"""
    ts = np.array([k[0] for k in K], float); V = [np.asarray(k[1], float) for k in K]
    if t <= ts[0]:
        return V[0]
    if t >= ts[-1]:
        return V[-1]
    n = len(K); m = [np.zeros_like(V[0]) if i in (0, n - 1) else (V[i + 1] - V[i - 1]) / (ts[i + 1] - ts[i - 1]) for i in range(n)]
    i = int(np.searchsorted(ts, t) - 1); h = ts[i + 1] - ts[i]; u = (t - ts[i]) / h
    return ((2 * u ** 3 - 3 * u ** 2 + 1) * V[i] + (u ** 3 - 2 * u ** 2 + u) * h * m[i]
            + (-2 * u ** 3 + 3 * u ** 2) * V[i + 1] + (u ** 3 - u ** 2) * h * m[i + 1])


def hand(t, deg=0.3):
    """handheld: slow smooth noise on yaw / pitch (deg)"""
    g = np.random.default_rng(3); o = np.zeros(2)
    for k in range(5):
        f = 0.3 * 1.7 ** k; ph = g.uniform(0, 6.28, 2); o += np.sin(2 * np.pi * f * t + ph) / (1 + k)
    return deg * o / 2


P = bb.panels()

# ---- v5: the joins (canon v17, "つなぎとカットの中の変化")
STROKE = 45.5                   # C8b: the tail's one stroke (the ring, voice B); ~1 s of stillness before it
PAUSE = 44.5
LENS8B = 40                     # C8b's pull back (C8a is 70 mm from the same shore)
AX8 = bb.beam(52.0); FW8 = hd(150, 4)                                          # v3's way across the column


def _P8(sx):
    return AX8 + FW8 * sx


# C8a: it crosses the column right -> left at 5 m/s while the camera stays (it is on the axis at 43.0); it lifts its
# tail at the end; C8b: it all but stops (the pause), the stroke at 45.5, then it turns up the column into C9
_K5 = [(35.0, _P8(-40.0)), (40.0, _P8(-15.0)), (43.0, _P8(0.0)), (44.1, _P8(5.2)), (PAUSE, _P8(6.4)), (45.2, _P8(6.9)),
       (STROKE, _P8(7.0)), (46.6, _P8(8.2) + MOON_DIR * 3.0), (48.2, tuple(bb.beam(56.0) + FW8 * 4.0)),
       (50.0, tuple(bb.beam(63.0))), (51.0, tuple(bb.beam(63.0) + MOON_DIR * 11.0))]


def whale5(t):
    p = np.asarray(keys(_K5, t), float); v = np.asarray(keys(_K5, t + 0.1), float) - np.asarray(keys(_K5, t - 0.1), float)
    fw = unit(v) if np.linalg.norm(v) > 0.15 else FW8
    if t < STROKE + 0.3:                 # the tail lifted before the stroke (head a little down)
        fw = unit(fw - np.array([0.0, 0.0, 0.22]) * sm((t - 43.4) / 1.2))   # mid-lift at the C8a/C8b cut (44.0)
    return p, fw


_G8 = np.random.default_rng(81); _N8 = 9000
_H8 = _G8.uniform(4.0, 100.0, _N8); _R8 = _G8.uniform(0.0, 1.0, _N8) ** 0.6 * 8.8
_A8 = _G8.uniform(0, 2 * np.pi, _N8); _V8 = _G8.uniform(0.6, 1.4, _N8); _J8 = _G8.normal(0, 0.5, (_N8, 3))
_E1 = unit(np.cross(MOON_DIR, np.array([0.0, 0.0, 1.0]))); _E2 = np.cross(MOON_DIR, _E1)


def column5(t, ring=None):
    """the flurry in the moon's column only (no points outside it): rising slowly; at the stroke a ring wave runs out
    through it from the whale"""
    k = t - 36.0
    h = (_H8 + 0.9 * k * _V8 - 4.0) % 96.0 + 4.0
    a = _A8 + 0.04 * k
    P = bb.FOOT[None, :] + (h / MOON_DIR[2])[:, None] * MOON_DIR[None, :] + \
        (_R8 * np.cos(a))[:, None] * _E1[None, :] + (_R8 * np.sin(a))[:, None] * _E2[None, :] + _J8
    if ring is not None:                 # (centre, radius now, width): pushed out along the wave and lifted a little
        c0, rr, wd = ring; d = P - c0; dist = np.linalg.norm(d, axis=1) + 1e-6
        push = np.exp(-((dist - rr) / wd) ** 2)
        P = P + d / dist[:, None] * (2.5 * push)[:, None] + np.array([0.0, 0.0, 1.2]) * push[:, None]
    return P


# the stream: petals let go over the flower field (C6/C7's place, east of the column across the water), drawn up
# and west into the column - seen from the shore as one glowing ribbon (a haze, not dots)
_GS = np.random.default_rng(85); _NS = 4000
_S0 = np.column_stack([_GS.uniform(24.0, 56.0, _NS), _GS.uniform(-58.0, -28.0, _NS), np.zeros(_NS)])
_S0[:, 2] = np.maximum(0.0, np.asarray(bb.w.ground_z(_S0[:, 0], _S0[:, 1]), float)) + 0.4
_SH = _GS.uniform(10.0, 60.0, _NS); _SK = _GS.uniform(0.0, 14.0, _NS); _SV = _GS.uniform(0.6, 1.4, _NS)
_SA = _GS.uniform(0, 2 * np.pi, _NS); _SJ = _GS.normal(0, 1.5, (_NS, 3))
FIELD_C = np.array([40.0, -43.0, 1.0])


def stream5(t):
    k = (t - 30.0) + _SK
    sgo = np.clip(1.0 - np.exp(-0.09 * k * _SV), 0, 1)
    tgt = bb.FOOT[None, :] + (_SH / MOON_DIR[2])[:, None] * MOON_DIR[None, :] \
        + 6.0 * (np.cos(_SA)[:, None] * _E1[None, :] + np.sin(_SA)[:, None] * _E2[None, :])
    P = _S0 * (1 - sgo[:, None]) + tgt * sgo[:, None] + _SJ * sgo[:, None]
    P[:, 2] += 10.0 * np.sin(np.pi * sgo)
    return P[sgo < 0.95]


_GN = np.random.default_rng(83); _NN = 70
_NP = np.column_stack([_GN.uniform(-1, 1, _NN), _GN.uniform(-1, 1, _NN), _GN.uniform(0.9, 5.0, _NN)])
_NV = _GN.uniform(0.7, 1.3, _NN)


def near5(c, f, lens, d, flip=0.0):
    """big soft petals near the lens (same size on screen for any lens), carried d m up and across"""
    r = unit(np.cross(f, np.array([0.0, 0.0, 1.0]))); u = np.cross(r, f); z = _NP[:, 2] * lens / 24.0
    d = d * lens / 24.0
    hw = z * 18.0 / lens * 1.15; hh = z * 10.125 / lens * 1.15
    x = (_NP[:, 0] * hw - 0.35 * d * _NV + hw) % (2 * hw) - hw
    y = (_NP[:, 1] * hh + 1.0 * d * _NV + flip * np.sin(_NV * 9.0) * hh * 0.08 + hh) % (2 * hh) - hh
    return c[None, :] + f[None, :] * z[:, None] + r[None, :] * x[:, None] + u[None, :] * y[:, None]


def glints(src, t0, t1, u, n, fall, spread, seed):
    """light spilling down (C5's tail -> C6's field): points let go between t0 and t1, falling and fading out"""
    g = np.random.default_rng(seed); ts = g.uniform(t0, t1, n); dv = g.normal(0, spread, (n, 3)); dv[:, 2] = 0
    age = u - ts; on = (age > 0) & (age < 1.6)
    P = np.asarray(src, float)[None, :] + dv * age[:, None] * 0.6 - np.array([0, 0, 1.0]) * (fall * age)[:, None]
    return P[on]


# C6 -> C7: the flower near the lens that C6 ends on (the focus pulls to it) is the one C7 opens on
C6_END = np.asarray(P['C6']['cam'], float) + np.array([0, 0.25 * 6.0, 0])
FL6 = np.array([C6_END[0] + 0.35, C6_END[1] + 2.0, float(bb.w.ground_z(C6_END[0] + 0.35, C6_END[1] + 2.0)) + 0.40])


def state(cut, u):
    """the panel state of cut at u seconds into it"""
    if cut == 'C3':
        s = copy.deepcopy(P['C3a'])

    else:
        s = copy.deepcopy(P[cut])
    W = s.get('whale')

    if cut == 'C1':                       # the shape glides under the road, right -> left (~4.7 m/s)
        W['p'] = (-36.0 - 4.7 * u, -45.0, -2.4)

    elif cut == 'C2':                     # the spout, the back's arc; it dives turning its head to us (4 s)
        # v5c (author, C2->C3 read as the camera jumping): it keeps right -> left through the spout, then goes under
        # turning its head toward the shore (the flukes go down side-on, never their underside to us); in the last
        # ~1.3 s its dark back comes at us just under the surface, pushing the water up, growing - C3 takes that head
        p0 = np.asarray(P['C2']['whale']['p'], float); c2 = np.asarray(s['cam'], float)
        tc = c2 - p0; tc[2] = 0.0; tc = unit(tc); g = hd(45); z = np.array([0.0, 0.0, 1.0])
        K2 = [(0.0, p0 + g * -3.0 + z * 0.2), (1.6, p0 + g * -0.6 + z * 0.15), (2.5, p0 + g * 1.4 - z * 0.9),
              (3.0, p0 + g * 1.8 + tc * 1.5 - z * 1.3), (4.0, p0 + g * 1.8 + tc * 8.5 - z * 1.3)]
        p = np.asarray(keys(K2, u), float); v = np.asarray(keys(K2, u + 0.1), float) - np.asarray(keys(K2, u - 0.1), float)
        vh = v.copy(); vh[2] = 0.0
        W['p'] = tuple(p); W['f'] = tuple(unit(unit(vh) + np.array([0.0, 0.0, 1.0]) * float(np.clip(v[2] / 0.2, -0.5, 0.2))))
        s['spout_k'] = float(np.clip(1.0 - (u - 1.0) / 1.6, 0.0, 1.0))
        s['spout_p'] = tuple(p0 + hd(45) * -3.0 + np.array([0, 0, 0.2]))
        if s['spout_k'] <= 0.02:
            s.pop('spout')

    elif cut == 'C3':                     # one handheld take: it comes, passes over, the look back, it goes left
        u = u + 2.0                       # (v2: starts once it is a quarter of the frame wide)
        # v5c: it opens on C2's last image - the dark head coming at us low on the water, ~18 m off - then it rises
        # out of the lake and over us
        K = [(0, (-62.5, -50.0, -1.2)), (2.0, (-62.0, -64.0, -0.9)), (3.2, (-60.5, -73.0, 5.5)), (5.0, (-57.5, -84.0, 12.5)),
             (7.0, (-51.0, -101.0, 15.0)), (10.0, (-37.0, -121.0, 15.5))]
        p = keys(K, u); d = unit(keys(K, u + 0.05) - keys(K, u - 0.05))
        W['p'] = tuple(p); W['f'] = d; W['bank'] = -25.0 * sm((u - 6.0) / 2.0)
        Y = [(0, 92.0), (2.5, 92.0), (4.0, 93.0), (5.0, 95.0), (6.5, 20.0), (8.0, -52.0), (10.0, -50.0)]
        Pp = [(0, -2.0), (2.4, -2.0), (4.0, 35.0), (5.0, 72.0), (6.5, 55.0), (8.0, 18.0), (10.0, 14.0)]
        hy, hp = hand(u, 0.35 if u < 4 else 0.6)
        s['f'] = hd(float(keys(Y, u)) + hy, float(keys(Pp, u)) + hp)
        s['drop'] = False          # (the drop on the lens is a post effect: as a disc it read as a ball)

    elif cut == 'C5':                     # it stops stroking, glides into the curtain; the light runs head -> tail in 2 s
        W['p'] = (-8.0, -100.0 + 3.4 * u - 0.12 * u * u, 12.5 + 0.12 * u)     # from the dark, slowing (no strokes)
        W['lit'] = sm((u - 3.2) / 2.0); W['glow'] = 1.0 if u > 3.2 else 0.0
        W['grey'] = 0.02; W['light'] = 0.3
        s['sun'] = 0.25; s['beam'] = 0.45
        c5 = np.asarray(s['cam'], float); s['f'] = unit(np.array([-8.0, -78.0, 17.0]) - c5)
        # v5 (hands on): once lit, light spills down from its tail
        fw5 = unit(np.asarray(W.get('f', hd(92, 2)), float)); tail = np.asarray(W['p'], float) - fw5 * 10.0
        s['glints'] = glints(tail, 5.6, 8.0, u, 60, 3.0, 0.7, 51)

    elif cut == 'C6':                     # its light passes over the carpet: the edge of the bloom runs away from us
        W['p'] = tuple(np.array([48.0, -24.0, 15.5]) + hd(72) * 5.0 * (u - 3.0))
        s['field'] = 80.6 + 4.6 * u / 6.0          # the edge of the bloom runs from the lens to the far side
        s['cam'] = tuple(np.asarray(s['cam'], float) + np.array([0, 0.25 * u, 0]))
        # v5 (takes): the light comes down from above into the field where the bloom starts
        s['glints'] = glints(np.array([44.5, -50.0, 9.0]), -1.0, 0.8, u, 70, 5.0, 1.2, 61)
        # (hands on) one flower near the lens: the focus pulls to it in the last 1.5 s
        s['flower'] = FL6; s['flower_state'] = 'in'; s['fstop'] = 2.8
        s['focus'] = float(12.0 + (np.linalg.norm(FL6 - np.asarray(s['cam'], float)) - 12.0) * sm((u - 4.5) / 1.3))

    elif cut == 'C7':                     # a bud open, one petal lets go and hangs (a beat), then the air takes it up
        dd7 = FL6 - np.asarray(P['C7']['flower'], float)        # v5: C6's near flower (takes 'the one just opened')
        s['flower'] = FL6; fl = FL6
        s['flower_state'] = 'in' if u < 1.0 else 'mid'          # (v2: 4 s - lets go at 1.0, hangs, rises from 1.8)
        lift = np.array([0.15, 0.1, 1.0]) * 1.2 * sm((u - 1.8) / 2.2) ** 1.3
        s['pet_lift'] = tuple(lift)
        tgt = fl + np.array([0.0, 0.0, 0.035]) + lift
        c = np.asarray(P['C7']['cam'], float) + dd7 + lift - np.array([0, 0, 0.06]) * sm((u - 1.8) / 2.2)   # travels with it, a little below
        s['cam'] = tuple(c); s['f'] = unit(tgt - c); s['focus'] = float(np.linalg.norm(tgt - c))

    elif cut in ('C8a', 'C8b'):           # v5: v3's frames; the joins and the change inside from the canon's table
        t = CUTS[cut][0] + u
        p, fw = whale5(t)
        W['p'] = tuple(p); W['f'] = tuple(fw); W['bank'] = 0.0; W['glow'] = 1.0; W['light'] = 0.6
        pe = dict(emit=0.2, size=0.3, near_size=0.07)
        if cut == 'C8a':
            # takes C7's one petal (frame centre, going up); looking up after it: the flower field across the water,
            # the flurry rising from it to the column, the whale in it; it settles on v2's frame by 3 s and then
            # stays: the whale crosses it right -> left (the column's flurry is what its speed reads against)
            A0 = FIELD_C + np.array([0.0, 0.0, 2.0]); A1 = AX8 + np.array([-5.0, 3.0, 0.0])
            k_ = sm((u - 0.5) / 2.5); aim = A0 + (A1 - A0) * k_ + np.array([0.0, 0.0, 0.25]) * max(u - 3.0, 0.0)
            c = np.asarray(PC, float); s['lens'] = 70
            s['f'] = unit(aim - c)
            f0 = unit(A0 - c); hero = c + f0 * 0.55 + np.array([0.0, 0.0, 0.10 * u + 0.12 * u * u])   # C7's size on screen
            pe['hero'] = [hero] if u < 2.6 else []
            pe['dark'] = stream5(t); s['field'] = 86.0          # the field in bloom (where the whale's light went)
            nr = near5(c, unit(s['f']), s['lens'], 0.8 * u)
            pe['near_pts'] = nr[: int(len(nr) * sm((u - 1.2) / 1.5))]
            s['fstop'] = 2.8
            s['focus'] = float(0.55 + (np.linalg.norm(p - c) - 0.55) * sm((u - 0.6) / 1.2))
            pe['pts'] = column5(t)
        else:
            # same whale, same way, v3's wider frame; it all but stops (the pause, ~1 s), the stroke: a ring wave
            # through the flurry, the near petals turn and catch the light, voice B; then it turns up the column
            # a clear pull back from C8a (whale ~0.6 of C8a's end), framed on the ring so the whole wave stays in
            c = np.asarray(PC, float); s['lens'] = LENS8B
            q = t - STROKE; base = _P8(7.0) - FW8 * 4.0
            s['f'] = unit(base + 0.25 * (p - _P8(7.0)) * sm((t - 46.5) / 2.0) - c)
            s['fstop'] = 2.8; s['focus'] = float(np.linalg.norm(p - c))
            ring = None
            if q >= 0:
                rc_ = p - fw * 11.0
                ring = (rc_, 2.0 + 15.0 * sm(q / 3.0) ** 0.7, 2.2)
                pe['ring_pts'] = ring
            pe['pts'] = column5(t, ring)
            flash = np.exp(-max(q, 0.0) / 0.5) * (q >= 0)
            pe['near_pts'] = near5(c, unit(s['f']), s['lens'], 0.5 * u + (1.6 * (1 - np.exp(-q / 0.4)) if q > 0 else 0.0),
                                   flip=float(flash) * 3.0)
            pe['near_emit'] = 0.35 + 1.4 * float(flash)
            pe['emit'] = 0.2 + 0.8 * float(flash)
            s['beam'] = 1.0 + 0.5 * float(flash)
        s['cam'] = tuple(c)
        s['petals'] = pe
    elif cut == 'C9':                     # up the column, belly to us, bottom -> top; the tunnel stays open behind it
        wp9 = np.asarray(P['C9']['whale']['p'], float)
        s['petals']['col_only'] = True; s['petals']['near'] = 0     # v5: no points outside the column
        p = wp9 + MOON_DIR * 11.0 * (u - 0.7); W['p'] = tuple(p)   # v5: takes the whale already coming up (its head in at the bottom edge)
        s['petals']['hole'] = (tuple(wp9 - MOON_DIR * 60), tuple(p), 7.0)
        s['petals']['off'] = (0.0, 0.0, 0.3 * u)

    elif cut == 'C10':                    # up the axis into the moon; its light goes into the moon's
        # v3: the board's frame (at the foot, in the rock tunnel that closes towards the moon, 100 mm), the camera
        # only ~3.5 m off the axis (5 m south of the foot, locked, no turning): the whale on the axis comes up from
        # below the disc's lower edge, goes into it and is gone at 6.5 s; the moon swells and settles, cut at 8 s
        foot = bb.FOOT; c10 = np.array([foot[0], foot[1] - 5.0, max(float(foot[2]), float(bb.w.ground_z(foot[0], foot[1] - 5.0))) + 1.6])
        q = (c10 - foot) - ((c10 - foot) @ MOON_DIR) * MOON_DIR        # the camera's offset from the axis
        q[0] = 0.0
        s['cam'] = tuple(c10)
        s['f'] = unit(MOON_DIR - unit(q) * math.tan(math.radians(2.0)))   # the moon a little above the centre
        sx = 60.0 + 540.0 * (u / 6.5) ** 1.6
        if u > 6.5:
            s['whale'] = None
        else:
            W['p'] = tuple(foot + MOON_DIR * (sx + (c10 - foot) @ MOON_DIR)); W['glow'] = 1.0; W['light'] = 0.12
        # the rock walls of the opening, closing towards the moon, lit the whole cut as on the board (where the whale's
        # own light at 240 m lit them); the whale's light kept low so near the lens it does not wash the air grey
        sw = sm((u - 6.3) / 0.7) * (1.0 - 0.6 * sm((u - 7.0) / 1.0))
        s['lamp'] = (tuple(foot + MOON_DIR * 240.0), 1.8e4 * (1.0 + 0.6 * sw))
        s['moon'] = 4.5 * (1.0 + 0.14 * sw)   # the swell
        s['petals'] = None

    elif cut == 'C11':                    # the snow that stays: petals come down onto the road; rings
        s['petals']['off'] = (0.0, 0.0, -0.55 * u)
        s['rings_n'] = int(2 + 1.2 * u)
    return s


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--res', type=int, default=480); ap.add_argument('--fps', type=int, default=12)
    ap.add_argument('--samples', type=int, default=8); ap.add_argument('--only', default='')
    a = ap.parse_args(argv); a.out.mkdir(parents=True, exist_ok=True)
    st = bb.Stage(a.res, a.samples)
    for cut, (s0, s1) in CUTS.items():
        if a.only and cut not in a.only.split(','):
            continue
        for i in range(int(round(s0 * a.fps)), int(round(s1 * a.fps))):
            u = i / a.fps - s0
            st.draw(state(cut, u), a.out / f'{i:04d}.png')
        print('rendered', cut, flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
