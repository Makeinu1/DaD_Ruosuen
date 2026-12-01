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

# ---- C8 v4 (director, 2026-12-01): the whale's way, the cameras and the flurry
APEX = 47.0                                      # the apex beat (film time): the stroke, voice B, the theme's peak
CAM8 = {'C8a': np.asarray(PC, float), 'C8b': np.asarray(PC, float) + np.array([8.0, 3.0, 0.0])}
LENS8 = {'C8a': 24, 'C8b': 28}
_K8 = [(35.0, (-1.5, -104.0, 33.0)), (38.0, (-2.5, -82.0, 35.5)), (41.0, (-3.5, -61.0, 38.0)), (44.0, (-5.0, -48.0, 39.5)),
       (46.0, (-5.8, -43.5, 40.5)), (APEX, (-6.4, -41.5, 42.0)), (48.5, (-7.3, -35.0, 48.5)),
       (50.0, tuple(bb.beam(60.0))), (51.0, tuple(bb.beam(60.0) + MOON_DIR * 11.0))]


def whale8(t):
    """the whale through C8a/C8b: in from the dark at ~7 m/s, slowing in the column, the roll, the stroke up the axis"""
    p = keys(_K8, t); fw = unit(keys(_K8, t + 0.08) - keys(_K8, t - 0.08))
    bank = 65.0 * sm((t - 44.3) / 2.2) * (1.0 - sm((t - APEX - 0.2) / 1.6))     # it rolls, fins out like wings
    return p, fw, bank


_G8 = np.random.default_rng(81); _N8 = 5200
_H8 = _G8.uniform(8.0, 95.0, _N8); _R8 = 9.0 + _G8.uniform(0.0, 1.0, _N8) ** 0.7 * 42.0
_A8 = _G8.uniform(0, 2 * np.pi, _N8); _V8 = _G8.uniform(0.6, 1.4, _N8); _J8 = _G8.normal(0, 0.8, (_N8, 3))
_E1 = unit(np.cross(MOON_DIR, np.array([0.0, 0.0, 1.0]))); _E2 = np.cross(MOON_DIR, _E1)


def petals8(t, wp):
    """the flurry: each petal drawn in towards the column and up (an updraft, from C7's lift), then, from the apex
    beat, swirled round the axis and thrown up near the whale. -> (points in the moonlight, points out of it)"""
    k = t - 36.0
    r = 7.5 + (_R8 - 7.5) * np.exp(-0.16 * k * _V8)                   # drawn in
    h = _H8 + 1.1 * k * _V8                                             # carried up
    a = _A8 + 0.05 * k
    if t > APEX:
        q = t - APEX; near = np.exp(-np.abs(_H8 + 1.1 * k * _V8 - float(wp[2])) / 14.0)
        a = a + near * 2.6 * (1.0 - np.exp(-q / 0.9)) * _V8                # the swirl round the axis
        h = h + near * 16.0 * (1.0 - np.exp(-q / 1.1)) * _V8               # thrown up
        r = r * (1.0 + near * 0.6 * (1.0 - np.exp(-q / 0.5)) * np.exp(-q / 2.5))   # the burst, settling
    base = bb.FOOT[None, :] + (h / MOON_DIR[2])[:, None] * MOON_DIR[None, :]
    P = base + (r * np.cos(a))[:, None] * _E1[None, :] + (r * np.sin(a))[:, None] * _E2[None, :] + _J8
    lit = r < 9.5
    return P[lit], P[~lit][::3]


def state(cut, u):
    """the panel state of cut at u seconds into it"""
    if cut == 'C3':
        s = copy.deepcopy(P['C3a'])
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

    elif cut in ('C8a', 'C8b'):           # v4 (director, 2026-12-01): the climax, wide from the shore, camera ~fixed
        # C8a: the petals from C7 stream up into the column like an updraft; the whale swims in from the right (from the
        # dark, off the axis so the moon stays off frame) and lights the flurry round it. C8b: in the column it rolls and
        # spreads its fins; at the apex beat (47.0 s, voice B and the theme's peak) one stroke turns it up the column and
        # the flurry swirls up round it; it goes on up into C9 (on the axis, along MOON_DIR at 11 m/s)
        t = (36.0 if cut == 'C8a' else 44.0) + u
        p, fw, bank = whale8(t)
        W['p'] = tuple(p); W['f'] = tuple(fw); W['bank'] = bank; W['glow'] = 1.0; W['light'] = 0.6
        s['cam'] = tuple(CAM8[cut]); s['lens'] = LENS8[cut]
        if cut == 'C8a':
            aim = np.array([-6.0, -60.0, 34.0]) + np.array([0.0, 1.2, 0.3]) * u      # a slow drift, no pan after it
        else:
            aim = np.array([-7.0, -44.0, 41.0]) + np.array([0.0, 2.0, 3.5]) * sm((u - 2.6) / 2.4)   # a small tilt up at the beat
        s['f'] = unit(aim - CAM8[cut]); s['focus'] = float(np.linalg.norm(p - CAM8[cut])); s.pop('fstop', None)
        lit, dark = petals8(t, p)
        s['petals'] = dict(pts=lit, dark=dark)
    elif cut == 'C9':                     # up the column, belly to us, bottom -> top; the tunnel stays open behind it
        wp9 = np.asarray(P['C9']['whale']['p'], float)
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
