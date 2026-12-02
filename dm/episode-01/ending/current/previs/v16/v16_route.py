"""v16 whale route (gate D review 2026-12-01; the Claude Doc "ゲートD 違和感の根本原因", roots 1 and 3; author's choice:
the whale goes home up the moonbeam). v15_route with two changes, the rest kept to the same path times:

  start   S1 -> S2: the crossing under the lake is a straight line to the turn (v15 wandered 35 deg where no camera
          sees it), and the turn towards the adventurers is raised so the back breaks the surface as it turns (S2
          shows the turn that v15 hid behind 21 s); then it dives (the anticipation) and comes at them (S3)
  end     after the key shot's climbing left turn (S8) it keeps turning left - the film's one loop (every turn is
          to the left: cameras inside the loop see it go right to left) - passes high over the adventurers, comes
          round into the moon's column from the south, pulls up into it and climbs the beam's axis out through the
          opening and on along it to the moon (moon_v16 sits at infinity on that axis, so from any camera the whale
          on the axis runs into the moon's disc)

Path times up to the end of the key shot's turn are the v15 times (the start's speeds are scaled to arrive at the
dive on time): everything keyed to path time (the contact 60.5, the bloom waves, the stroke 103.16) still holds.
"""
import math
import numpy as np
import v15_route as v15
import v14_world as w

MOON_DIR = w.MOON_DIR / np.linalg.norm(w.MOON_DIR)
BEAM_FOOT = np.array([-7.9, -86.1, 0.0])


def beam_axis(s):
    return BEAM_FOOT + MOON_DIR * s


def beam_s_at_z(z):
    return z / MOON_DIR[2]


WP0 = v15.WP
I_DIVE = next(i for i, p in enumerate(WP0) if p[:2] == (-62, -28))
I_OLD_END = next(i for i, p in enumerate(WP0) if p[:2] == (2.8, 94.6))

# start: straight from the first point to the turn's start, the turn raised to the surface
ARC_C, ARC_R = (-50.0, -21.0), 12.0
A0 = (ARC_C[0] + ARC_R * math.cos(math.radians(63)), ARC_C[1] + ARC_R * math.sin(math.radians(63)))


def _start(k=1.0):
    p0 = np.array(WP0[0][:3], float); p1 = np.array([A0[0], A0[1], -2.0])
    out = []
    for u, z, v in ((0.0, -1.9, 4.0), (0.22, -2.2, 4.0), (0.45, -3.2, 3.9), (0.7, -3.0, 3.7), (0.88, -2.3, 3.5)):
        q = p0 + (p1 - p0) * u; out.append((float(q[0]), float(q[1]), z, v * k))
    out += [(x, y, z, v * k) for x, y, z, v in w._arc(ARC_C[0], ARC_C[1], ARC_R, 63, 180, -1.9, -3.3, 3.4, 3.3, step=6.0)]
    return out


# end: the loop and the beam. The whale comes round level and heading north under the column, pulls up over RAMP m
# (pitch eased 0 -> the beam's 43 deg) and meets the beam's axis tangentially at JOIN_Z, then climbs the axis
LOOP_R = 42.0
RAMP = 42.0
JOIN_Z = 88.0


def _ramp():
    pts = [np.array([0.0, 0.0, 0.0])]; el = math.degrees(math.asin(MOON_DIR[2])); n = 12
    for k in range(1, n + 1):
        pa = math.radians(el * (3 * (k / n) ** 2 - 2 * (k / n) ** 3)); d = RAMP / n
        pts.append(pts[-1] + np.array([0.0, math.cos(pa) * d, math.sin(pa) * d]))
    return np.array(pts)


_R = _ramp()
JOIN = beam_axis(beam_s_at_z(JOIN_Z))
RAMP0 = JOIN - _R[-1]                            # where the pull-up starts (level, heading north, x on the axis)
LOOP_C = (RAMP0[0] - LOOP_R, RAMP0[1])           # the loop's east point is the start of the pull-up


def _bend(P, h, C, R):
    """the gentle left arc out of P (heading h) that meets the loop (C, R) tangentially from outside it: the key
    shot's left turn eases into the loop's, so the film's one turn never straightens (an unseen straight between
    two turns is what made the climb at gate D's 76 s look sudden). Returns (its centre, radius, start and end
    angles on it, the loop angle where it joins)"""
    P = np.asarray(P[:2], float); C = np.asarray(C, float)
    n = np.array([-h[1], h[0]]); d = P - C
    r = (R * R - d @ d) / (2 * (n @ d + R))                      # |P + r n - C| = r - R: internally tangent
    C1 = P + r * n; T = C + R * (C - C1) / np.linalg.norm(C - C1)
    ang = lambda q, c: math.degrees(math.atan2(q[1] - c[1], q[0] - c[0]))
    a0, a1 = ang(P, C1), ang(T, C1)
    return C1, r, a0, a0 + (a1 - a0) % 360, ang(T, C)


def _end():
    P, Q = WP0[I_OLD_END - 1], WP0[I_OLD_END - 2]          # the key shot's turn ends here, heading south-west
    h = np.array(P[:2]) - np.array(Q[:2]); h /= np.linalg.norm(h)
    C1, r, b0, b1, a0 = _bend(P, h, LOOP_C, LOOP_R)
    out, n = [], max(2, int(math.radians(b1 - b0) * r / 9.0))
    for k in range(1, n + 1):                                # the climb eases out from the key shot's into the loop's
        u = k / n; a = math.radians(b0 + (b1 - b0) * u)
        out.append((C1[0] + r * math.cos(a), C1[1] + r * math.sin(a), P[2] + (66.0 - P[2]) * (1 - (1 - u) ** 2),
                    P[3] + (8.4 - P[3]) * u))
    out += w._arc(LOOP_C[0], LOOP_C[1], LOOP_R, a0, 350, 66.0, RAMP0[2], 8.4, 9.0, step=9.0)[1:]   # still climbing gently
    for k in range(2, len(_R), 2):
        q = RAMP0 + _R[k]; out.append((float(q[0]), float(q[1]), float(q[2]), 9.2 + 0.8 * k / len(_R)))
    s0 = beam_s_at_z(JOIN_Z)
    # up the axis it runs home - faster and faster, so it goes small into the moon's disc (gate D: 89 s, it read
    # as leaving the cave; here it is a shape inside the moon when its light goes into the moon's)
    for s, v in ((s0 + 25, 11.5), (s0 + 55, 13.5), (240.0, 17.0), (300.0, 21.0), (380.0, 25.0), (480.0, 29.0), (620.0, 32.0),
                 (800.0, 34.0), (1000.0, 35.0)):
        q = beam_axis(s); out.append((float(q[0]), float(q[1]), float(q[2]), v))
    return out


def _build(k):
    return w.WhalePath(_start(k) + list(WP0[I_DIVE:I_OLD_END]) + _end())


def _t_at(path, xy):
    T = np.arange(0.0, 60.0, 0.02); P = path.pos(T)
    return float(T[np.argmin(np.linalg.norm(P[:, :2] - np.array(xy), axis=1))])


_T_DIVE = _t_at(v15.PATH, (-62, -28))
_lo, _hi = 0.6, 1.6
for _ in range(30):                                # the start's speed scale so the dive comes at the v15 time
    _k = (_lo + _hi) / 2
    if _t_at(_build(_k), (-62, -28)) > _T_DIVE:
        _lo = _k
    else:
        _hi = _k
K_START = (_lo + _hi) / 2
WP = _start(K_START) + list(WP0[I_DIVE:I_OLD_END]) + _end()
PATH = w.WhalePath(WP)
EXIT = MOON_DIR.copy()


def frame(t):
    return PATH.frame(float(t))


bloom_time = v15.bloom_time

if __name__ == '__main__':
    print('start speed scale', round(K_START, 3), 'dive t v15', round(_T_DIVE, 2), 'v16', round(_t_at(PATH, (-62, -28)), 2))
    for t in (60.5, 80.0, 103.16, 113.0):
        print(t, np.round(v15.PATH.pos(t), 2), np.round(PATH.pos(t), 2))
    T = np.arange(0, PATH.tau_end, 2.0)
    for t in T:
        p, f, l, u = PATH.frame(t)
        print(f'{t:6.1f} {np.round(p, 1)} hd {math.degrees(math.atan2(f[1], f[0])):5.0f} pt {math.degrees(math.asin(f[2])):4.0f}')
    print('ceiling (z 190) at t', round(float(T[np.argmin(np.abs(PATH.pos(T)[:, 2] - 190))]), 1), 'end', round(PATH.tau_end, 1))
