"""v16 cut list (2026-12-01): the 200-point rebuild of the ending, stage 1 (story time).

What changes from v15 (see the Claude Docs "違和感の洗い出し" R1-R8 and "200点のエンディングの作り方"):
  * the causal moments happen on screen: the light reaching the field (S6), a bud opening and one petal let go and
    followed (S7), the start of the climb (S9) - no path time is skipped across a change, only across travel
  * the geography is shown first (S1: lake, beam, opening; the moon's light in the opening) and again at S4 / S9 / S12
  * one viewpoint rule: the adventurers' shore (PC) and its height. Shots that leave it carry their reason in frame
    (S2 the water the whale moves under, S5-S8 following the light / the flower / the petals, S10 under the tunnel)
  * C4's 40 m overhead is gone (author's 0:20 note); S4 is the geography wide from the shore
  * cameras are keyed poses joined by smooth (C1) curves with eased ends, or a damped follow of a point on the whale
    (a head that turns after what it sees: lag, ease, a speed limit, the pitch kept low while it turns) -
    no per-key stops, no formula pans through the zenith

Film ~97.5 s at 24 fps. Path time t = the whale's own swim (v15_route.PATH), real time inside a cut.

  python v16_cuts.py            -> frame check (whale and moon on screen at in / mid / out of every cut)
"""
import math, sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'v15-script')); sys.path.insert(0, str(HERE.parent / 'v14-director-rebuild'))
import v14_world as w            # noqa: E402
import v16_route as vr           # noqa: E402  (gate D review: the straight crossing, the loop, home up the beam)

UP = np.array([0.0, 0.0, 1.0])
PC = w.PC_EYE                    # the adventurers' eyes (-58, -84, 4.1)
MOON_DIR = vr.MOON_DIR           # the moon is at infinity along the beam (moon_v16)
MOON_P = PC + MOON_DIR * 1800.0  # (the frame check's stand-in point for it)
BEAM_FOOT = vr.BEAM_FOOT


def unit(v):
    v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-12)


def smooth(u):
    u = np.clip(u, 0, 1); return u * u * (3 - 2 * u)


def gz(x, y):
    """the v16 ground (world_v16.terrain_z: the film's one terrain), never below the water"""
    import world_v16 as wv
    return max(float(wv.terrain_z(x, y)), 0.0)


def ground(x, y, h):
    return np.array([x, y, gz(x, y) + h])


# ------------------------------------------------------------------ camera curves
def hermite(keys, t):
    """keys [(t, vec), ...]: cubic Hermite, Catmull-Rom tangents inside, zero tangents at both ends
    (slow in / slow out at the ends, never a stop at an inner key)"""
    ts = np.array([k[0] for k in keys], float); P = [np.asarray(k[1], float) for k in keys]
    if t <= ts[0]:
        return P[0]
    if t >= ts[-1]:
        return P[-1]
    n = len(keys)
    m = []
    for i in range(n):
        if i == 0 or i == n - 1:
            m.append(np.zeros_like(P[i]))
        else:
            m.append((P[i + 1] - P[i - 1]) / (ts[i + 1] - ts[i - 1]))
    i = int(np.searchsorted(ts, t) - 1); h = ts[i + 1] - ts[i]; u = (t - ts[i]) / h
    h00 = 2 * u ** 3 - 3 * u ** 2 + 1; h10 = u ** 3 - 2 * u ** 2 + u; h01 = -2 * u ** 3 + 3 * u ** 2; h11 = u ** 3 - u ** 2
    return h00 * P[i] + h10 * h * m[i] + h01 * P[i + 1] + h11 * h * m[i + 1]


def yaw_pitch(f):
    f = unit(f); return math.atan2(f[1], f[0]), math.asin(np.clip(f[2], -1, 1))


def from_yp(y, p):
    return np.array([math.cos(y) * math.cos(p), math.sin(y) * math.cos(p), math.sin(p)])


def from_yp_deg(y, p):
    return from_yp(math.radians(y), math.radians(p))


def wrap(a):
    return (a + math.pi) % (2 * math.pi) - math.pi


class Follow:
    """A head following a point: per-axis critically damped spring on yaw / pitch (natural lag and ease, overshoot-
    free), a turn-speed limit, and the head kept level while it has far to turn (one looks round, then up).
    Simulated once at 240 Hz from the cut's start; aim(t) samples it."""

    def __init__(self, target, t0, t1, w_yaw=2.6, w_pitch=3.2, max_rate=math.radians(75), pitch_max=math.radians(55),
                 level_k=0.8, y0=None, p0=None, dt=1 / 240.0, pos=None):
        self.ts = np.arange(t0, t1 + dt, dt)
        pos = pos or (lambda t: PC)
        yaw0, pit0 = yaw_pitch(target(t0) - pos(t0))
        y = yaw0 if y0 is None else y0; p = pit0 if p0 is None else p0
        vy = vp = 0.0; Y, Pp = [], []
        for t in self.ts:
            ty, tp = yaw_pitch(target(t) - pos(t))
            ey = wrap(ty - y)
            tp = min(tp, pitch_max) - level_k * min(abs(ey), math.radians(60))       # far to turn: level first
            ay = w_yaw ** 2 * ey - 2 * w_yaw * vy
            ap = w_pitch ** 2 * (tp - p) - 2 * w_pitch * vp
            vy = float(np.clip(vy + ay * dt, -max_rate, max_rate)); vp = float(np.clip(vp + ap * dt, -max_rate, max_rate))
            y += vy * dt; p += vp * dt
            Y.append(y); Pp.append(p)
        self.Y = np.array(Y); self.P = np.array(Pp)

    def aim(self, t):
        return from_yp(float(np.interp(t, self.ts, self.Y)), float(np.interp(t, self.ts, self.P)))

    def rate(self, t, h=1 / 48):
        a, b = self.aim(t - h), self.aim(t + h)
        return math.degrees(math.acos(np.clip(np.dot(a, b), -1, 1))) / (2 * h)


def hand(t, amp_deg=0.25, seed=3):
    """handheld: smooth noise (random-phase sines over an octave spread, amplitude drifting) - not a fixed wiggle"""
    g = np.random.default_rng(seed); out = np.zeros(2)
    for k in range(6):
        f = 0.35 * 1.7 ** k; ph = g.uniform(0, 6.28, 2); a = 1.0 / (1 + k)
        out += a * np.sin(2 * np.pi * f * t + ph) * (0.7 + 0.3 * np.sin(0.21 * t + ph[::-1]))
    return np.radians(amp_deg) * out / 2.0


def whale_pt(t, ahead=0.0):
    p, f, l, u = vr.frame(float(t)); return p + f * ahead


# ------------------------------------------------------------------ the cuts
# name: (film start, film end, path time at film start or None, beat, camera(t_path) -> (pos, forward, lens))
CUTS = {}


def cut(name, s0, s1, t0, beat):
    def deco(fn):
        CUTS[name] = (s0, s1, t0, beat, fn); return fn
    return deco


# S1  0-6  geography from behind the adventurers: the dark lake, the beam falling through the opening, the moon's
#          light in the opening above; a slow creep in. The whale passes under the water (rings, a dark shape) - the
#          anticipation of beat 1
S1_KEYS = [(9.0, (-36.0, -104.0, 6.2)), (15.0, (-35.2, -102.4, 6.3))]
S1_AIM = [(9.0, (-36.0, -104.0, 6.2) + 100 * from_yp_deg(60, 13)), (15.0, (-35.2, -102.4, 6.3) + 100 * from_yp_deg(61, 12))]


@cut('S1', 0.0, 6.0, 9.0, 'beat 1: something under the lake')
def cam_s1(t):
    p = hermite(S1_KEYS, t); a = hermite(S1_AIM, t)
    return p, unit(a - p), 16.0


# S2  6-12 the water at eye level, inside the turn: the back breaks the surface as the whale turns towards the
#          adventurers (gate D: v15 turned 157 deg in the 21 s no camera saw); it moves right to left, then its head
#          comes round towards the shore - it is coming
_s2 = None


@cut('S2', 6.0, 15.0, 23.0, 'beat 1: the back breaks the surface as it turns towards them')
def cam_s2(t):
    global _s2
    pos = np.array([-42.0, -31.0, 0.9])
    if _s2 is None:
        _s2 = Follow(lambda tt: whale_pt(tt, 4.0), 22.0, 33.0, w_yaw=1.4, w_pitch=1.6, max_rate=math.radians(14),
                     pitch_max=math.radians(20), level_k=0.0, pos=lambda tt: pos)
    f = _s2.aim(t); y, p_ = yaw_pitch(f)
    return pos, from_yp(y, min(p_, math.radians(4.0))), 28.0


# S3 10-24 one handheld take from the adventurers (author: C2 + C3 one take): the water bulges, the head breaks it
#          coming at them, rises, passes over, and the look-back - a head that turns after the whale, level first
S3_T0 = 33.0
_s3 = None


def _s3f():
    global _s3
    if _s3 is None:
        _s3 = Follow(lambda t: whale_pt(t, 6.0), S3_T0 - 1.0, S3_T0 + 17.0, w_yaw=2.4, w_pitch=3.0,
                     max_rate=math.radians(70), pitch_max=math.radians(50), level_k=0.6)
    return _s3


@cut('S3', 15.0, 31.5, S3_T0, 'beat 2: a boss? it passes over')
def cam_s3(t):
    F = _s3f(); f = F.aim(t)
    y, p = yaw_pitch(f); hy, hp = hand(t, 0.35 if t < 44 else 0.55)
    # the body turns under the head: the eye point moves ~10 cm round the neck as it turns
    pos = PC + 0.10 * np.array([math.cos(y), math.sin(y), 0.0])
    return pos, from_yp(y + hy, p + hp), 18.0


# S4 27.5-32.5 the adventurers watch it go (their eyes, the film's viewpoint): it banks away left, south, towards
#          the moon's light on the ground (gate D: from the far shore it crossed the screen left to right, the one
#          shot outside the film's loop)
_s4 = None


@cut('S4', 31.5, 36.5, 51.0, 'beat 3: it heads for the light')
def cam_s4(t):
    global _s4
    if _s4 is None:
        _s4 = Follow(lambda tt: whale_pt(tt, 2.0), 50.0, 57.0, w_yaw=1.6, w_pitch=1.8, max_rate=math.radians(20),
                     pitch_max=math.radians(30), level_k=0.0)
    f = _s4.aim(t); y, p_ = yaw_pitch(f); hy, hp = hand(t + 7.0, 0.3)
    return PC, from_yp(y + hy, p_ + hp), 24.0


# S5 29-39 the touch: low by the beam's foot, the head enters the light, a beat, the light kindles and spreads
_s5 = None


@cut('S5', 36.5, 48.5, 58.0, 'beat 3: moonlight touches it, it glows')
def cam_s5(t):
    global _s5
    # on the adventurers' shore, west of the beam: its edge stands as a curtain left of frame, the whale glides
    # from the dark into it (3/4 from behind-left), the camera turns after it
    pos = ground(-52.0, -102.0, 4.5)
    if _s5 is None:
        _s5 = Follow(lambda tt: whale_pt(tt, 4.0), 57.0, 71.0, w_yaw=1.0, w_pitch=1.2, max_rate=math.radians(12),
                     pitch_max=math.radians(40), level_k=0.0, pos=lambda tt: pos)
    return pos, _s5.aim(t), 35.0


# S6 39-45 among the buds, the light comes: the glowing whale low over the field in the distance, its light
#          crossing the ground toward the lens; the nearest buds catch it
@cut('S6', 48.5, 60.5, 74.5, 'beat 4: its light reaches the flowers')
def cam_s6(t):
    # in the colony, low among the buds, facing the whale as it comes: it glides in overhead and out of the top of
    # the frame, and the waves of light it sends with each stroke run over the carpet towards us, opening it
    # (render 16-r4: from the field's edge the frame held bare ground; the flowers are the subject)
    # (path 79.5-85.5: the first wave of light that reaches the colony leaves the whale at 80.8 and opens the
    # south of the field from 81.5, then runs to the lens by ~84 while the whale passes over at ~82.5)
    p = hermite([(79.5, ground(40.0, -49.5, 0.35)), (86.5, ground(40.0, -50.67, 0.35))], t)   # gate D: a second longer (S7 starts later)
    yaw = math.atan2(-75.0 - (-50.0), 36.0 - 40.0)
    # the head starts up with the whale coming in, and settles down onto the flowers as it passes over
    return p, from_yp(yaw, math.radians(19.0 - 10.0 * smooth((t - 80.5) / 3.0))), 20.0


# S7 45-55 one flower's life (Hero V5): the bud swells, opens outer to inner, shivers in the whale's air, lets one
#          petal go - the camera follows that petal up until the glowing whale and the beam fill the frame
HERO = np.array([44.0, -47.0, 0.0]); HERO[2] = gz(*HERO[:2]); HERO_HEAD = HERO + np.array([0, 0, 0.075])


HERO_REL0, HERO_HANG = 89.0, 1.1        # path time the first petal lets go, s it hangs before it climbs
_HERO_DIR = None


def _hero_dir():
    """horizontal unit vector from the hero flower towards where the whale is while its petal climbs"""
    global _HERO_DIR
    if _HERO_DIR is None:
        d = whale_pt(92.0) - HERO; d[2] = 0.0; _HERO_DIR = unit(d)
    return _HERO_DIR


def hero_petal(t):
    """the hero's first petal (its base) - hero_v16 flies it, cam_s7 follows it: it lifts, hangs, then climbs on
    the rising air towards the whale"""
    t = float(t); base = HERO_HEAD + np.array([0.0, 0.0, 0.012])
    a = t - HERO_REL0
    if a <= 0:
        return base
    a2 = max(0.0, a - HERO_HANG); s = smooth(a2 / 4.5)
    side = np.cross(UP, _hero_dir())
    return (base + np.array([0.0, 0.0, 0.015 * (1 - math.exp(-a / 0.35)) + 3.2 * s + 0.25 * a2 * s])
            + _hero_dir() * (1.4 * s) + side * (0.05 * math.sin(1.3 * a) + 0.3 * s))


@cut('S7', 60.5, 69.5, 85.0, 'beat 4: bud, bloom, one petal flies')
def cam_s7(t):
    # low at the flower, the whale off to the right: it opens in the whale's light (lit from the side); one petal
    # lets go and hangs; as it climbs the camera swings round behind it, a little low and to one side, so it hangs
    # against the far glowing whale with the whale's light coming through it (flower.md: white-gold by the light
    # it lets through); then the camera stops and the petal climbs on, away towards the whale, and the focus goes
    # to the whale (gate C1: from the whale's side, following the petal swung the camera round and lost it; from
    # the far side the flower was a silhouette; render 16-s7c: following it from the side, it was a dark blur
    # against empty dark)
    # gate D: the swing behind the petal never read (the petal lost, the whale a blurred tail-on saucer or gone);
    # the shot stays where the flower opened: the petal lets go and climbs out of the top of the frame, the others
    # follow, and the shot ends on the bare flower, its fruit glowing (flower.md: only the fruit glows, after release)
    yaw = math.atan2(_hero_dir()[1], _hero_dir()[0])
    c0 = HERO_HEAD + from_yp(yaw - math.pi / 2, math.radians(10)) * 0.30
    look = unit(HERO_HEAD + np.array([0.0, 0.0, 0.012]) - c0)
    a = float(t) - HERO_REL0
    if a > 0:            # the head lifts a little after the petal, and settles back on the flower
        u = 0.28 * smooth(a / 1.6) * (1.0 - 0.6 * smooth((a - 2.2) / 2.0))
        look = unit(look * (1 - u) + unit(hero_petal(min(float(t), HERO_REL0 + 2.0)) - c0) * u)
    return c0, look, 50.0


S7_HOLD = 92.6          # the camera stops following the petal; it climbs on out of the frame
S7_RACK = (99.0, 100.0)  # (no rack: the focus stays on the petal as it goes, past the end of the shot)


def focus_s7(t, c):
    """S7 focus distance: the flower, then the petal it follows, then (once it has stopped) the whale"""
    fp = float(np.linalg.norm(HERO_HEAD - c))          # gate D: the focus stays on the flower; the petal goes soft as it leaves
    fw = float(np.linalg.norm(whale_pt(t) - c))
    k = smooth((t - S7_RACK[0]) / (S7_RACK[1] - S7_RACK[0]))
    return fp * (1 - k) + fw * k


# S8 62.5-75.5 the key shot (author: 85 mm, a slow follow pan, 0.5 s behind): the call, the ring wave, the voice.
#          Gate D: from the colony on the shore the whale swam away from the lens (97% of its speed along the axis) and
#          the pan held it still against black - it hovered. Now the camera is inside its climbing left turn, low over
#          the lake: the whale goes round it broadside, right to left, the pan sweeps the snow and the lake past
C8 = np.array([19.0, 42.0, 30.0])          # in the cave's air at the whale's height: the shore and lake slide past below it
_s8 = None


@cut('S8', 69.5, 82.5, 100.0, 'beat 5: the glowing whale and the dancing snow')
def cam_s8(t):
    global _s8
    if _s8 is None:
        _s8 = Follow(lambda tt: whale_pt(tt - 0.5, -2.0), 99.0, 114.0, w_yaw=1.6, w_pitch=1.8,
                     max_rate=math.radians(9), pitch_max=math.radians(60), level_k=0.0, pos=lambda tt: C8)
    return C8, _s8.aim(t), 85.0


# S9 75.5-81.5 the way home begins: far over the west shore it comes round - the loop's start - towards the
#          adventurers again (inside the loop, from the lake: right to left)
C9 = np.array([-38.0, -38.0, 1.2])
_s9 = None


@cut('S9', 82.5, 88.5, 131.0, 'beat 6: it turns for home')
def cam_s9(t):
    # locked off: it crosses the frame right to left as it comes round (gate D's rule: a whale held still in frame
    # with nothing fixed behind it hovers)
    aim = vc_aim_s9()
    return C9, aim, 28.0


_S9A = None


def vc_aim_s9():
    global _S9A
    if _S9A is None:
        a, b = whale_pt(131.5), whale_pt(136.5)
        _S9A = unit((a + b) / 2 - C9)
    return _S9A


# S10 85.5-99.5 one take from the moonlit shore at the beam's foot: it passes high over the adventurers, comes
#           round, pulls up into the moon's column - the head follows it up the light, and the moon is in the opening
C10 = ground(-12.0, -42.0, 1.6)          # inside the loop, in the pool of moonlight (it sees the moon up the beam)
_s10 = None


@cut('S10', 88.5, 98.5, 147.0, 'beat 6: over them, into the light')
def cam_s10(t):
    global _s10
    if _s10 is None:
        _s10 = Follow(lambda tt: whale_pt(tt - 0.3, 3.0), 146.0, 158.0, w_yaw=1.5, w_pitch=1.7,
                      max_rate=math.radians(25), pitch_max=math.radians(70), level_k=0.3, pos=lambda tt: C10)
    return C10, _s10.aim(t), 24.0


# S11 98.5-107.5 the pull-up: from the pool of moonlight at the beam's foot it comes round over them, heading north
#           under the column, and turns up into it (gate D's 76 s: the climb came from a turn no one saw) - the head
#           tilts up with it and settles on the beam's axis, the moon in the opening at the top of the frame
C11 = ground(-18.0, -92.0, 1.6)


@cut('S11', 98.5, 107.5, 157.5, 'beat 6: it turns up into the light')
def cam_s11(t):
    a = unit(whale_pt(t, 2.0) - C11); u = float(smooth((t - 159.0) / 6.0))
    return C11, unit((1 - u) * a + u * MOON_DIR), 35.0


# S12 107.5-121.5 home: the same place, the long lens on the moon (a punch-in on the axis S11 settled on); the
#           whale runs up the column below the moon, out through the opening and up into the disc - small, end-on, its
#           flukes against the moon - and its light goes into the moon's (render_v16 home). d2s: from right on the axis
#           (gate D2 stills) it was inside the disc from the first frame - no going in, only shrinking
C12 = C11


@cut('S12', 107.5, 121.5, 170.0, 'beat 6: it goes home to the moon')
def cam_s12(t):
    return C12, MOON_DIR, 85.0


# S13 119.0-128.0 the snow that stays: the whale has gone home, its warm air dies and the petals it carried up the
#           cave come down - at the adventurers' height on the shore, over the lake, the beam at the right; they settle
#           on the water and float, each sets off a small ring (rings_v16)
S13_T0 = 209.0          # the snow's air died at 176-184 (petals_v16 lift_end): 25 s of falling, as gate D's S12 saw


@cut('S13', 121.5, 130.5, S13_T0, 'release: the snow that stays')
def cam_s13(t):
    p = hermite([(S13_T0, ground(-40.0, -80.0, 1.6)), (S13_T0 + 9.0, ground(-39.4, -79.0, 1.6))], t)
    a = hermite([(S13_T0, (-8.0, -70.0, 0.6)), (S13_T0 + 9.0, (-8.0, -70.0, 1.4))], t)
    return p, unit(a - p), 30.0


# ------------------------------------------------------------------ frame check
def project(cam_p, f, lens, X):
    f = unit(f); r = unit(np.cross(f, UP)); u = np.cross(r, f)
    d = np.asarray(X, float) - cam_p; z = d @ f
    if z <= 0.1:
        return None
    fx_ = lens / 36.0; x = (d @ r) / z * fx_; y = (d @ u) / z * fx_
    return 0.5 + x, 0.5 - y * 16 / 9, z


def check():
    print(f"{'cut':4} {'film':>11} {'path':>13}  {'whale u,v (in/mid/out)':40} {'len%':>14} moon")
    for name, (s0, s1, t0, beat, cam) in CUTS.items():
        rows = []
        for ft in (0.0, (s1 - s0) / 2, s1 - s0 - 1 / 24):
            t = (t0 if t0 is not None else 0.0) + ft
            p, f, lens = cam(t)
            if t0 is None:
                rows.append(('-', '-', '-')); continue
            P, F, L, U = vr.frame(t)
            head, tail = P + F * 11.0, P - F * 12.0
            a, b, c = project(p, f, lens, P), project(p, f, lens, head), project(p, f, lens, tail)
            mo = project(p, f, lens, MOON_P)
            vis = mo is not None and 0 <= mo[0] <= 1 and 0 <= mo[1] <= 1 and w.sight_through_opening(p, MOON_P[None])[0] > 0
            if a is None:
                rows.append(('behind', '', 'Y' if vis else '')); continue
            ln = math.hypot(b[0] - c[0], (b[1] - c[1]) * 9 / 16) * 100 if b and c else float('nan')
            rows.append((f'{a[0]:.2f},{a[1]:.2f}', f'{ln:.0f}', 'Y' if vis else ''))
        print(f"{name:4} {s0:5.1f}-{s1:5.1f} {str(t0):>13}  {' | '.join(r[0] for r in rows):40} {'/'.join(r[1] for r in rows):>14} {''.join(r[2] or '.' for r in rows)}  {beat}")
    F = _s3f(); rates = [F.rate(t) for t in np.arange(S3_T0, S3_T0 + 14, 0.05)]
    print(f'S3 head turn: max {max(rates):.0f} deg/s; pitch max {math.degrees(F.P.max()):.0f} deg')


if __name__ == '__main__':
    check()
