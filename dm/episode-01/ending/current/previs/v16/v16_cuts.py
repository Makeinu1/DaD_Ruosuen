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
import v15_route as vr           # noqa: E402

UP = np.array([0.0, 0.0, 1.0])
PC = w.PC_EYE                    # the adventurers' eyes (-58, -84, 4.1)
MOON_P = np.array([-4.8, 212.6, 255.0])     # v15 C10 moon disc (the whale's exit line)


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
S1_KEYS = [(3.0, (-36.0, -104.0, 6.2)), (9.0, (-35.2, -102.4, 6.3))]
S1_AIM = [(3.0, (-36.0, -104.0, 6.2) + 100 * from_yp_deg(60, 13)), (9.0, (-35.2, -102.4, 6.3) + 100 * from_yp_deg(61, 12))]


@cut('S1', 0.0, 6.0, 3.0, 'beat 1: something under the lake')
def cam_s1(t):
    p = hermite(S1_KEYS, t); a = hermite(S1_AIM, t)
    return p, unit(a - p), 16.0


# S2  6-10 the water at eye level: the back slides under the moonlit surface and breaks it (the shape, the scale)
@cut('S2', 6.0, 10.0, 9.0, 'beat 1: the back breaks the surface')
def cam_s2(t):
    p = np.array([-26.0, -50.0, 0.7])
    a = hermite([(9.0, whale_pt(9.5, 4.0)), (13.0, whale_pt(12.5, 4.0))], t); a[2] = 0.2
    return p, unit(a - p), 35.0


# S3 10-24 one handheld take from the adventurers (author: C2 + C3 one take): the water bulges, the head breaks it
#          coming at them, rises, passes over, and the look-back - a head that turns after the whale, level first
S3_T0 = 34.0
_s3 = None


def _s3f():
    global _s3
    if _s3 is None:
        _s3 = Follow(lambda t: whale_pt(t, 6.0), S3_T0 - 1.0, S3_T0 + 17.0, w_yaw=2.4, w_pitch=3.0,
                     max_rate=math.radians(70), pitch_max=math.radians(50), level_k=0.6)
    return _s3


@cut('S3', 10.0, 25.5, S3_T0, 'beat 2: a boss? it passes over')
def cam_s3(t):
    F = _s3f(); f = F.aim(t)
    y, p = yaw_pitch(f); hy, hp = hand(t, 0.35 if t < 44 else 0.55)
    # the body turns under the head: the eye point moves ~10 cm round the neck as it turns
    pos = PC + 0.10 * np.array([math.cos(y), math.sin(y), 0.0])
    return pos, from_yp(y + hy, p + hp), 18.0


# S4 24-29 the geography wide from the shore, south: the dark whale turning toward the curtain of moonlight
@cut('S4', 25.5, 30.5, 51.0, 'beat 3: it heads for the light')
def cam_s4(t):
    # from the shore west of its way: the dark whale crosses in front of the moon's column and heads into it -
    # a shadow against the silver (colour script S4)
    p = hermite([(51.0, (-84.0, -117.0, 6.0)), (56.0, (-84.5, -119.0, 6.0))], t)
    a = hermite([(51.0, whale_pt(52.0) * 0.55 + np.array([-8.0, -128.0, 34.0]) * 0.45),
                 (56.0, whale_pt(57.0) * 0.6 + np.array([-8.0, -130.0, 30.0]) * 0.4)], t)
    return p, unit(a - p), 24.0


# S5 29-39 the touch: low by the beam's foot, the head enters the light, a beat, the light kindles and spreads
_s5 = None


@cut('S5', 30.5, 40.5, 58.0, 'beat 3: moonlight touches it, it glows')
def cam_s5(t):
    global _s5
    # on the adventurers' shore, west of the beam: its edge stands as a curtain left of frame, the whale glides
    # from the dark into it (3/4 from behind-left), the camera turns after it
    pos = ground(-52.0, -102.0, 4.5)
    if _s5 is None:
        _s5 = Follow(lambda tt: whale_pt(tt, 4.0), 57.0, 69.0, w_yaw=1.0, w_pitch=1.2, max_rate=math.radians(12),
                     pitch_max=math.radians(40), level_k=0.0, pos=lambda tt: pos)
    return pos, _s5.aim(t), 35.0


# S6 39-45 among the buds, the light comes: the glowing whale low over the field in the distance, its light
#          crossing the ground toward the lens; the nearest buds catch it
@cut('S6', 40.5, 47.5, 79.5, 'beat 4: its light reaches the flowers')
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


@cut('S7', 47.5, 56.5, 85.0, 'beat 4: bud, bloom, one petal flies')
def cam_s7(t):
    # low at the flower, the whale off to the right: it opens in the whale's light (lit from the side); one petal
    # lets go and hangs; as it climbs the camera swings round behind it, a little low and to one side, so it hangs
    # against the far glowing whale with the whale's light coming through it (flower.md: white-gold by the light
    # it lets through); then the camera stops and the petal climbs on, away towards the whale, and the focus goes
    # to the whale (gate C1: from the whale's side, following the petal swung the camera round and lost it; from
    # the far side the flower was a silhouette; render 16-s7c: following it from the side, it was a dark blur
    # against empty dark)
    yaw = math.atan2(_hero_dir()[1], _hero_dir()[0])
    c0 = HERO_HEAD + from_yp(yaw - math.pi / 2, math.radians(10)) * 0.30
    b0 = hero_petal(HERO_REL0)
    side = c0 - b0
    tf = min(float(t), S7_HOLD)
    pp = hero_petal(tf)
    a2 = max(0.0, tf - HERO_REL0 - HERO_HANG); s = smooth(a2 / 2.2)
    wd = unit(whale_pt(tf) - pp)
    back = from_yp(math.atan2(wd[1], wd[0]) + math.radians(9), math.asin(float(wd[2])) - math.radians(5))
    off = unit(unit(side) * (1 - s) - back * s) * (float(np.linalg.norm(side)) * (1 - s) + 0.42 * s)   # render 16-s7d: at 0.85 m the petal was a speck
    p = pp + off
    look = unit(unit(pp - p) * (1 - 0.3 * s) + unit(whale_pt(tf) - p) * 0.3 * s)
    # held: the petal climbs out of the top of the frame and the shot ends on the flower it left (gate D: tilting
    # after it, the petal was lost and the motion blur drew grey streaks; gate C2: racking to the whale showed a
    # tail-on saucer). S7 starts at 85 (gate D: 84-85.5 was a blur before the bud is there), S6 runs a second on
    return p, look, 50.0 - 6.0 * s


S7_HOLD = 92.6          # the camera stops following the petal; it climbs on out of the frame
S7_RACK = (99.0, 100.0)  # (no rack: the focus stays on the petal as it goes, past the end of the shot)


def focus_s7(t, c):
    """S7 focus distance: the flower, then the petal it follows, then (once it has stopped) the whale"""
    fp = float(np.linalg.norm(hero_petal(t) - c)) if t > HERO_REL0 else float(np.linalg.norm(HERO_HEAD - c))
    fw = float(np.linalg.norm(whale_pt(t) - c))
    k = smooth((t - S7_RACK[0]) / (S7_RACK[1] - S7_RACK[0]))
    return fp * (1 - k) + fw * k


# S8 55-68 the key shot (author: 85 mm, a slow follow pan, 0.5 s behind): the call, the ring wave, the voice once
# on the shore, in the colony there (colony_v16): the whale passed over it at path ~90, its light opened it, and in
# this shot its petals let go and rise all round the camera (render 16-r3: with only the field's petals, the air
# here held only far snow)
C8 = ground(60.0, -10.0, 1.2)
_s8 = None


@cut('S8', 56.5, 69.5, 100.0, 'beat 5: the glowing whale and the dancing snow')
def cam_s8(t):
    global _s8
    if _s8 is None:
        _s8 = Follow(lambda tt: whale_pt(tt - 0.5, -3.0), 99.0, 114.0, w_yaw=1.6, w_pitch=1.8,
                     max_rate=math.radians(6), pitch_max=math.radians(60), level_k=0.0, pos=lambda tt: C8)
    return C8, _s8.aim(t), 85.0


# S9 68-74 from the shore again: the whale starts its climb, the snow streams up after it, the opening and the
#          moon's light above (the title: snow falling into the sky)
@cut('S9', 69.5, 75.5, 125.0, 'beat 6: it starts to climb')
def cam_s9(t):
    # up in the cave's air, below and beside the whale as it banks and turns for the sky: it comes past ~40 m off
    # through its snow and turns away up, the opening and the moon coming into the frame beyond it (gate C1: from
    # the shore at 170 m it was a speck in a flat blue wedge, and the next two shots look from the shore too)
    p = np.array([-68.3, 59.2, 38.6]) + np.array([0.0, 0.0, 2.2]) * smooth((t - 125.0) / 6.0)
    w_ = whale_pt(t - 0.45)                 # the operator is a little behind it
    look = unit(unit(w_ - p) * 0.75 + unit(MOON_P - p) * 0.25)
    return p, look, 35.0


# S10 74-79 under the tunnel (author: from below, the whale rises up the frame) - with the opening's rim and the
#           moon's light in frame so "up" reads
AZ_E = math.degrees(math.atan2(vr.EXIT[1], vr.EXIT[0]))
C9 = vr.PATH.pos(147.0) + np.array([0, 0, -25.0]) + np.array([math.cos(math.radians(AZ_E)), math.sin(math.radians(AZ_E)), 0]) * 5.0


@cut('S10', 75.5, 80.5, 143.0, 'beat 6: up the tunnel')
def cam_s10(t):
    # looking almost straight up the slot: the whale enters from the bottom edge (~1 s in), crosses the frame
    # overhead and the opening's rim and the sky beyond are at the top; a slow tilt after it
    pitch = hermite([(143.0, 72.0), (148.0, 80.0)], t)
    return C9, from_yp(math.radians(237.0), math.radians(float(pitch))), 22.0


# S11 79-87 into the moon (100 mm from the shore): the whale swims into the disc and gives its light back
@cut('S11', 80.5, 88.5, 150.0, 'beat 6: it goes home to the moon')
def cam_s11(t):
    p = np.array([-55.5, -85.0, 4.1])
    a = hermite([(150.0, whale_pt(152.0) * 0.5 + MOON_P * 0.5), (158.0, MOON_P)], t)
    return p, unit(a - p), 100.0


# S12 87-96 the snow that stays: the whale has gone home, its warm air dies and the petals it carried up the cave
#          come down (petals_v16 source C) - at the adventurers' height on the shore, over the lake, the beam at the
#          right; they fall through the beam, settle on the water and float, each one sets off a small ring
#          (rings_v16). Path time 160+: the whale is gone (render: hidden after 158), the fruit has gone dark
#          (flower.md: its glow is gone by the end) - only white petals in the moonlight (gate C1: with no time
#          the shot had no petals, a black void and the beam)
@cut('S12', 88.5, 97.5, 160.0, 'release: the snow that stays')
def cam_s12(t):
    p = hermite([(160.0, ground(-40.0, -80.0, 1.6)), (169.0, ground(-39.4, -79.0, 1.6))], t)
    # (render 16-s12a: aimed at 5 m the frame was two thirds empty sky; lower, the lake and its rings fill it)
    a = hermite([(160.0, (-8.0, -70.0, 0.6)), (169.0, (-8.0, -70.0, 1.4))], t)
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
