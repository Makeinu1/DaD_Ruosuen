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

    elif cut in ('C8a', 'C8b'):           # the key shot: it swims across the column through the snow; the pan follows
        wp8 = np.asarray(P['C8a']['whale']['p'], float); fw = hd(150, 4)
        tt = u if cut == 'C8a' else 8.0 + u
        pos = lambda t_: wp8 + fw * 5.0 * (t_ - 4.0)
        W['p'] = tuple(pos(tt)); W['f'] = fw
        # v2 (gate D's 'hovering' again in v1): the pan follows at under half its speed, so it crosses the frame
        # right -> left (in from right of centre, out left of it); the room ahead closes as the cut ends
        mid = 4.0 if cut == 'C8a' else 11.0
        if cut == 'C8a':
            # look v2 (director, 2026-12-01): from the shore at the column's foot, 40 mm - the column passes the lens,
            # its petals near enough to read as petals, the moon in the opening above the whale; the party stand on
            # the same south shore as for C8b (PC, 45 m west), so the whale still crosses right -> left
            c8 = np.array([-16.0, -91.0, float(bb.w.ground_z(-16.0, -91.0)) + 1.7]); s['cam'] = tuple(c8); s['lens'] = 40.0
            s['f'] = unit(pos(mid) + 0.42 * (pos(tt) - pos(mid)) + np.array([-6.0, 2.0, -3.0]) - c8)
            s['focus'] = float(np.linalg.norm(pos(tt) - c8)); s.pop('fstop', None); s['fstop'] = 2.8
        else:
            s['f'] = unit(pos(mid) + 0.42 * (pos(tt) - pos(mid)) + fw * 3.0 - PC); s['focus'] = float(np.linalg.norm(pos(tt) - PC))
        s['petals']['off'] = (0.0, 0.0, 0.35 * tt)
        if cut == 'C8b':
            s['petals']['c'] = P['C8a']['petals']['c']
            if u >= 1.5:
                rc_ = pos(8.0 + 1.5) - fw * 13.0      # (the stroke)
                s['petals']['ring'] = (tuple(rc_), PC - rc_, 2.0 + 13.0 * sm((u - 1.5) / 3.0) ** 0.7)
            else:
                s['petals'].pop('ring', None)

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
