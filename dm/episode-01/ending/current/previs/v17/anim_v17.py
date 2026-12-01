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
        'C8a': (36, 40), 'C8b': (40, 42.5), 'C8c': (42.5, 50), 'C9': (50, 54), 'C10': (54, 62), 'C11': (62, 72)}
# animatic v4 draft (director, 2026-12-01, after the climax theory): C8 is a staircase - C8a 4 s (+ petals), C8b 2.5 s
# (+ the whale and the light, close), C8c 7.5 s (the valley 1.5 s, the one stroke at 44.0, the apex held 6 s)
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

# ---- C8 v4 (director, 2026-12-01: long -> short -> rest -> one stroke -> held long)
SYNC = 44.0                                       # the sync point (film time): the stroke, voice B, the theme's peak
VALLEY = 42.5                                     # the valley: the fins out, it all but stops, the petals hang
def _ax(z, off=(0.0, 0.0, 0.0)):
    return tuple(bb.beam(z) + np.asarray(off, float))


# (fix 1, director: after the stroke it speeds clearly up the column, ~6 -> 12 m/s, and leaves the top of C8c)
# draft 3 (director: the joins): after C6/C7 (over the field, heading north-east) it has turned left, out of shot,
# and comes back south-west over the field's far edge into the column: from the field (the cameras on its west
# side looking west) it crosses right -> left; at the stroke it turns up the column (north and up: left -> right, up)
_K8 = [(36.0, (24.0, -14.0, 37.0)), (38.0, (12.0, -26.0, 38.5)), (40.0, (2.5, -36.0, 39.5)), (41.5, (-2.0, -41.5, 40.0)),
       (VALLEY, (-4.2, -43.8, 40.3)), (43.4, (-5.2, -44.9, 40.5)), (SYNC, (-5.6, -45.4, 40.8)), (45.0, _ax(45.5, (1.8, -1.5, 0.0))),
       (46.5, _ax(54.0, (0.8, -0.6, 0.0))), (48.2, _ax(67.5)), (50.0, _ax(83.0)), (51.0, _ax(83.0 + 12.0 * MOON_DIR[2]))]
C9_START = np.asarray(_ax(83.0), float)          # C9 takes it over where C8c leaves it


def whale8(t):
    """in from the dark on the right, slowing into the column, the fins spread and it all but stops (the valley),
    the stroke turns it up the column, and on up into C9 (on the axis at 11 m/s)"""
    p = keys(_K8, t); fw = unit(keys(_K8, t + 0.1) - keys(_K8, t - 0.1))
    bank = 55.0 * sm((t - 41.6) / 1.2) * (1.0 - sm((t - SYNC) / 1.4))     # rolled, the fins out like wings
    return p, fw, bank


def tau8(t):
    """the petals' own clock: the updraft at full speed, slowed to a hang in the valley, quick again after the stroke"""
    ts = np.linspace(36.0, max(t, 36.0), 200); r = np.ones_like(ts)
    r = r - 0.8 * np.array([sm((x - 42.0) / 0.5) * (1 - sm((x - SYNC) / 0.15)) for x in ts])
    return float(np.trapz(r, ts)) if t > 36.0 else 0.0


_G8 = np.random.default_rng(81); _N8 = 9000
_H8 = _G8.uniform(4.0, 100.0, _N8); _R8 = 9.0 + _G8.uniform(0.0, 1.0, _N8) ** 0.7 * 45.0
_A8 = _G8.uniform(0, 2 * np.pi, _N8); _V8 = _G8.uniform(0.6, 1.4, _N8); _J8 = _G8.normal(0, 0.8, (_N8, 3))
_E1 = unit(np.cross(MOON_DIR, np.array([0.0, 0.0, 1.0]))); _E2 = np.cross(MOON_DIR, _E1)


def petals8(t, wp):
    """the flurry: drawn in to the column and carried up (the updraft from C7's lift); at the stroke every petal in the
    column answers at once - swirled round the whale's way and thrown up, then slowly coming down while it climbs.
    -> (points in the moonlight, points out of it)"""
    k = tau8(t)
    r = 7.5 + (_R8 - 7.5) * np.exp(-0.35 * k * _V8)
    h = _H8 + 1.2 * k * _V8
    a = _A8 + 0.05 * k
    if t > SYNC:
        q = t - SYNC; inn = np.clip((12.0 - r) / 4.0, 0.0, 1.0)            # the whole column answers
        a = a + inn * (3.2 * (1.0 - np.exp(-q / 0.8)) + 0.25 * q) * _V8     # the swirl round the axis (with the whale)
        a = a + inn * 0.22 * (h - float(wp[2])) * (1.0 - np.exp(-q / 0.8))  # wound into a spiral round its way up
        h = h + inn * (22.0 * (1.0 - np.exp(-q / 0.7)) - 1.6 * max(q - 2.0, 0.0)) * _V8   # thrown up, then coming down
        r = r * (1.0 + inn * 0.9 * (1.0 - np.exp(-q / 0.35)) * np.exp(-q / 3.0))         # the burst, settling
    base = bb.FOOT[None, :] + (h / MOON_DIR[2])[:, None] * MOON_DIR[None, :]
    P = base + (r * np.cos(a))[:, None] * _E1[None, :] + (r * np.sin(a))[:, None] * _E2[None, :] + _J8
    # lit: in the moon's column, or near enough to the whale for its own light (no dark petals drawn: outside the
    # column is C5's dark, and in clay they read as dirt on the light)
    lit = (r < 9.5) | (np.linalg.norm(P - np.asarray(wp, float)[None, :], axis=1) < 16.0)
    return P[lit], P[:0]


_GN = np.random.default_rng(83); _NN = 140
_NP = np.column_stack([_GN.uniform(-1, 1, _NN), _GN.uniform(-1, 1, _NN), _GN.uniform(0.9, 5.0, _NN) ** 1.0])
_NV = _GN.uniform(0.7, 1.3, _NN)


def nclock(cut, t):
    """how far (m) the air near the lens has carried its petals: the updraft, slow in the close-up, a hang in the
    valley, then the stroke throws them up past the lens"""
    if cut == 'C8a':
        return 1.0 * (t - 36.0)
    if cut == 'C8b':
        return 0.6 * (t - 40.0)
    q = t - SYNC
    return 0.15 * min(t - VALLEY, SYNC - VALLEY) + (0.0 if q <= 0 else 7.0 * (1.0 - np.exp(-q / 0.6)) + 1.3 * q)


def near8(c, f, lens, d):
    """big soft petals close to the lens (0.9-5 m), carried d metres up and across: on screen the nearer go faster
    (the parallax); wrapped so the frame stays filled"""
    r = unit(np.cross(f, np.array([0.0, 0.0, 1.0]))); u = np.cross(r, f); z = _NP[:, 2] * lens / 24.0   # same size on screen
    d = d * lens / 24.0
    hw = z * 18.0 / lens * 1.15; hh = z * 10.125 / lens * 1.15
    x = (_NP[:, 0] * hw - 0.35 * d * _NV + hw) % (2 * hw) - hw
    y = (_NP[:, 1] * hh + 1.0 * d * _NV + hh) % (2 * hh) - hh
    return c[None, :] + f[None, :] * z[:, None] + r[None, :] * x[:, None] + u[None, :] * y[:, None]


def _gc(x, y, h=1.6):
    return np.array([x, y, max(0.0, float(bb.w.ground_z(x, y))) + h])


# draft 3: the adventurers' eye in the flower field (C6/C7's place, x 22-70, y -62..-18), on its west side,
# looking west over the flowers to the moon's column (the moon is north: off the right of every frame)
CAM8 = {'C8a': _gc(36.0, -44.0), 'C8b': _gc(30.0, -47.0), 'C8c': _gc(40.0, -50.0)}
FIELD = (22.0, 70.0, -62.0, -18.0)


# the stream: petals let go over the field (C6/C7's flowers), drawn up and west into the column
_GS = np.random.default_rng(85); _NS = 3200
_S0 = np.column_stack([_GS.uniform(24.0, 52.0, _NS), _GS.uniform(-58.0, -30.0, _NS), np.zeros(_NS)])
_S0[:, 2] = np.maximum(0.0, np.asarray(bb.w.ground_z(_S0[:, 0], _S0[:, 1]), float)) + 0.4
_SH = _GS.uniform(12.0, 70.0, _NS); _SK = _GS.uniform(-2.0, 9.0, _NS); _SV = _GS.uniform(0.6, 1.4, _NS)
_SA = _GS.uniform(0, 2 * np.pi, _NS); _SJ = _GS.normal(0, 1.2, (_NS, 3))


def stream8(t):
    """the flow from the field to the column (only the part still outside the column: inside it, petals8 has them)"""
    k = np.clip(tau8(t) + _SK, 0.0, None)
    sgo = 1.0 - np.exp(-0.16 * k * _SV)                               # how far along to the column
    tgt = bb.FOOT[None, :] + (_SH / MOON_DIR[2])[:, None] * MOON_DIR[None, :] \
        + 6.0 * (np.cos(_SA)[:, None] * _E1[None, :] + np.sin(_SA)[:, None] * _E2[None, :])
    P = _S0 * (1 - sgo[:, None]) + tgt * sgo[:, None] + _SJ * sgo[:, None]
    P[:, 2] += 6.0 * np.sin(np.pi * sgo) * (k > 0)                    # a lift as they go
    on = (k > 0) & (sgo < 0.93)
    return P[on]


def state(cut, u):
    """the panel state of cut at u seconds into it"""
    if cut == 'C3':
        s = copy.deepcopy(P['C3a'])
    elif cut == 'C8c':
        s = copy.deepcopy(P['C8b'])
    else:
        s = copy.deepcopy(P[cut])
    W = s.get('whale')

    if cut == 'C1':                       # the shape glides under the road, right -> left (~4.7 m/s)
        W['p'] = (-36.0 - 4.7 * u, -45.0, -2.4)

    elif cut == 'C2':                     # the spout, the back's arc, then the flukes go up and it dives (4 s)
        k = u / 4.0; p0 = np.asarray(P['C2']['whale']['p'], float)
        W['p'] = tuple(p0 + hd(45) * (-3.0 + 5.0 * k) + np.array([0, 0, 0.2 - 7.0 * sm(k) ** 1.6]))
        # it turns away from us as it goes down, so the flukes come up broad to the lens, not edge-on
        W['f'] = hd(45 - 85 * sm((k - 0.35) / 0.65), 8 - 70 * sm(k) ** 1.3)
        s['spout_k'] = float(np.clip(1.0 - (u - 1.0) / 1.6, 0.0, 1.0))
        s['spout_p'] = tuple(p0 + hd(45) * -3.0 + np.array([0, 0, 0.2]))
        if s['spout_k'] <= 0.02:
            s.pop('spout')

    elif cut == 'C3':                     # one handheld take: it comes, passes over, the look back, it goes left
        u = u + 2.0                       # (v2: starts once it is a quarter of the frame wide)
        K = [(0, (-62.5, -40.0, 2.6)), (3.0, (-61.5, -63.0, 4.6)), (5.0, (-57.5, -84.0, 12.5)), (7.0, (-51.0, -101.0, 15.0)),
             (10.0, (-37.0, -121.0, 15.5))]
        p = keys(K, u); d = unit(keys(K, u + 0.05) - keys(K, u - 0.05))
        W['p'] = tuple(p); W['f'] = d; W['bank'] = -25.0 * sm((u - 6.0) / 2.0)
        Y = [(0, 92.0), (2.5, 92.0), (4.0, 93.0), (5.0, 95.0), (6.5, 20.0), (8.0, -52.0), (10.0, -50.0)]
        Pp = [(0, 5.0), (2.5, 8.0), (4.0, 35.0), (5.0, 72.0), (6.5, 55.0), (8.0, 18.0), (10.0, 14.0)]
        hy, hp = hand(u, 0.35 if u < 4 else 0.6)
        s['f'] = hd(float(keys(Y, u)) + hy, float(keys(Pp, u)) + hp)
        s['drop'] = False          # (the drop on the lens is a post effect: as a disc it read as a ball)

    elif cut == 'C5':                     # it stops stroking, glides into the curtain; the light runs head -> tail in 2 s
        W['p'] = (-8.0, -100.0 + 3.4 * u - 0.12 * u * u, 12.5 + 0.12 * u)     # from the dark, slowing (no strokes)
        W['lit'] = sm((u - 3.2) / 2.0); W['glow'] = 1.0 if u > 3.2 else 0.0
        W['grey'] = 0.02; W['light'] = 0.3
        s['sun'] = 0.25; s['beam'] = 0.45
        c5 = np.asarray(s['cam'], float); s['f'] = unit(np.array([-8.0, -78.0, 17.0]) - c5)

    elif cut == 'C6':                     # its light passes over the carpet: the edge of the bloom runs away from us
        W['p'] = tuple(np.array([48.0, -24.0, 15.5]) + hd(72) * 5.0 * (u - 3.0))
        s['field'] = 80.6 + 4.6 * u / 6.0          # the edge of the bloom runs from the lens to the far side
        s['cam'] = tuple(np.asarray(s['cam'], float) + np.array([0, 0.25 * u, 0]))

    elif cut == 'C7':                     # a bud open, one petal lets go and hangs (a beat), then the air takes it up
        fl = np.asarray(s['flower'], float)
        s['flower_state'] = 'in' if u < 1.0 else 'mid'          # (v2: 4 s - lets go at 1.0, hangs, rises from 1.8)
        lift = np.array([0.15, 0.1, 1.0]) * 1.2 * sm((u - 1.8) / 2.2) ** 1.3
        s['pet_lift'] = tuple(lift)
        tgt = fl + np.array([0.0, 0.0, 0.035]) + lift
        c = np.asarray(P['C7']['cam'], float) + lift - np.array([0, 0, 0.06]) * sm((u - 1.8) / 2.2)   # travels with it, a little below
        s['cam'] = tuple(c); s['f'] = unit(tgt - c); s['focus'] = float(np.linalg.norm(tgt - c))

    elif cut in ('C8a', 'C8b', 'C8c'):    # v4: the staircase (see SYNC); the adventurer's eye on the shore throughout
        t = CUTS[cut][0] + u
        p, fw, bank = whale8(t)
        # (fix 3a) the whale as the look has it (C5 v2): the body dark, only the chest's core glowing
        W['p'] = tuple(p); W['f'] = tuple(fw); W['bank'] = bank; W['glow'] = 1.0; W['light'] = 0.35
        W['grey'] = 0.10; W['core'] = (8.0, 4.5)
        s.pop('fstop', None); s['beam'] = 1.0; pe_emit = 0.2
        if cut == 'C8a':     # (draft 3) takes C7's one petal at the frame's centre going up, then looks up with
            # it: the field at the bottom, the flow of petals rising from it, the column beyond; in the last 1.5 s the
            # glowing whale, small and high, comes into the column from the right
            c = CAM8[cut]; s['lens'] = 24
            a0 = np.array([12.0, -46.0, 2.0]); a1 = np.array([-4.0, -42.0, 30.0])
            s['f'] = unit(a0 + (a1 - a0) * sm(u / 3.4) - c)
            s['field'] = 86.0
        elif cut == 'C8b':   # + the whale and the light: the same whale, close on the long lens, head to the fins
            c = CAM8[cut]; s['lens'] = 85
            s['f'] = unit(keys(_K8, 41.25) + np.array([0.0, 1.5, 0.0]) + np.array([0.0, -0.8, 0.1]) * u - c)
            s['beam'] = 1.0 + 0.4 * sm(u / 2.5)
        else:                # the valley, the stroke, the apex held: the whale about half the frame at the stroke
            c = CAM8[cut]; s['lens'] = 55
            p0 = keys(_K8, SYNC); look0 = p0 + np.array([0.0, 0.0, 2.0])
            # (fix 1) the camera looks up after it a beat late and only part way: the whale moves on the screen and
            # leaves by the top edge (C9 takes it from the bottom)
            lag = keys(_K8, max(t - 0.7, SYNC)) - p0
            f0 = unit(look0 - c); rr = unit(np.cross(f0, np.array([0.0, 0.0, 1.0]))); uu = np.cross(rr, f0)
            # it climbs north (to the right from here) and up: the pan keeps it across, the tilt lags, so it leaves
            # by the top (draft 3: C9 takes it from the bottom)
            s['f'] = unit(look0 + 0.85 * (lag @ rr) * rr + 0.12 * (lag @ uu) * uu + 0.3 * (lag @ f0) * f0 - c)
            # (fix 3b) at the stroke the column's light swells (the air itself), every petal in it catching it
            sw = sm((t - SYNC) / 0.25) * (1.0 - 0.35 * sm((t - SYNC - 1.5) / 3.0))
            s['beam'] = 1.4 + 2.6 * sw; pe_emit = 0.2 + 1.3 * sw
        # the near petals as close, soft shapes (fix 4: no mid-size points that read as stars or insects): the lens
        # open, focused on the whale (C8a: on the column)
        s['cam'] = tuple(c); s['fstop'] = 2.0
        s['focus'] = float(np.linalg.norm((p if cut != 'C8a' else bb.beam(32.0)) - c))
        if cut == 'C8a':
            s['fstop'] = 2.0 + 6.0 * sm(u / 1.5)       # the one petal and the field both read as the look goes up
        if cut == 'C8a' and u < 2.5:
            s['whale'] = None
        lit, _ = petals8(t, p)
        nr = near8(c, unit(s['f']), s['lens'], nclock(cut, t))
        pe = dict(pts=lit, near_pts=nr, emit=pe_emit, size={'C8a': 0.5, 'C8b': 0.3, 'C8c': 0.45}[cut], near_size=0.07)
        if cut == 'C8a':
            # the one petal from C7: at the frame's centre, going up faster than the camera tilts, then out at the top
            f0 = unit(np.array([12.0, -46.0, 2.0]) - c)
            pe['hero'] = [c + f0 * 1.1 + np.array([0.0, 0.0, 0.42 * u + 0.12 * u * u])]
            pe['dark'] = stream8(t)
            pe['near_pts'] = nr[: int(len(nr) * sm((u - 1.0) / 2.0))]       # no bokeh to bury the one petal at first
            pe['focus_hero'] = u < 0.8
        s['petals'] = pe
        if pe.get('focus_hero'):
            s['focus'] = 1.1
    elif cut == 'C9':                     # up the column, belly to us, bottom -> top; the tunnel stays open behind it
        wp9 = np.asarray(P['C9']['whale']['p'], float)
        # v4 draft: the whole shot moved up the axis to take the whale where C8c leaves it (it climbs faster now)
        dd = C9_START - (wp9 - MOON_DIR * 22.0); wp9 = wp9 + dd
        s['cam'] = tuple(np.asarray(s['cam'], float) + dd); s['petals']['c'] = tuple(np.asarray(s['petals']['c'], float) + dd)
        p = wp9 + MOON_DIR * 11.0 * (u - 2.0); W['p'] = tuple(p)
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
