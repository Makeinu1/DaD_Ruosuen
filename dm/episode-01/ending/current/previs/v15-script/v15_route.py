"""v15 whale route (2026-11-30): ONE continuous timed path for the whole film.

The clay stills and any later animation sample this path; nothing is placed by hand per cut.
Built on the v14 world (v14_world.WhalePath, Catmull-Rom through (x, y, z, speed) waypoints).
Path time t is real seconds of the whale's swim; the edit skips time between cuts, never inside one.

  t  0- 11  under the lake, crosses under the moonlit water (x ~ 0) heading west          (C1)
  t 33- 40  surfaces in the dark off the west shore, heading south at the players          (C2)
  t 40- 51  skims at eye level, pulls up, passes ~9 m over the players, banks left         (C3)
  t 59- 66  wide left turn (R 47.5 m) over the land south of them; at its south apex it
            crosses the moonbeam (a sheet of light at x ~ 0) - the first touch, it lights  (C5)
  t 80- 90  glides down to ~9 m over the flower field heading NNE, its light opens them    (C6, C7)
  t 98-112  climbing left turn (R 50 m) north of the field, heading west, the call          (C8)
  t126-142  climbing spiral (R 48 m), then a straight line up into the fissure / moon      (C9, C10)
"""
import math
import numpy as np
import v14_world as w

# C1: the back just breaks the surface (the production water is opaque: a hump through the moonlit water)
WP = ([(30, -44, -1.9, 4.0), (12, -44, -1.8, 4.0), (-6, -38, -1.9, 3.9), (-22, -30, -3.2, 3.7), (-36, -17, -4.8, 3.5)]
      + w._arc(-50.0, -21.0, 12.0, 63, 180, -5.8, -4.0, 3.4, 3.3, step=6.0)
      + [(-62, -28, -4.6, 3.3), (-62, -36, -4.2, 3.4), (-61.6, -44, -0.6, 3.9), (-61, -52, 3.8, 4.1), (-60, -60, 5.4, 4.4),
         (-59, -66, 5.6, 4.7), (-58.6, -71, 7.6, 4.9), (-58.3, -75.5, 10.0, 5.0), (-58.1, -79.5, 12.2, 5.1)]
      + w._arc(-10.5, -84.5, 47.5, 180, 360, 13.6, 21.0, 5.4, 5.0)
      + [(38.5, -70, 17.0, 5.6), (42, -54, 12.5, 6.0)]
      + [(50, -38, 10.5, 6.0), (60, -16, 11.0, 6.2), (70, 4, 15.0, 6.4), (80, 22, 20.0, 6.6), (86, 36, 24.0, 6.4)]
      + w._arc(40.0, 55.7, 50.0, -15, 112, 25.5, 50.0, 6.2, 6.4)
      + [(2.8, 94.6, 54.0, 7.2), (-15.8, 87.1, 58.5, 8.6), (-34.3, 79.6, 63.0, 8.8)]
      + w._spiral(-52.3, 124.1, 48.0, -68, -235, 63.0, 120.0, 0.225, 10.5, 7.5, ease=0.25)[1:]
      + [(-67.2, 170.0, 136.0, 8.0), (-58.5, 174.0, 150.0, 9.5), (-49.2, 178.2, 165.0, 10.5),
         (-39.9, 182.4, 180.0, 11.5), (-33.7, 185.2, 190.0, 12.0), (-24.4, 189.4, 205.0, 12.0),
         (-12.0, 195.0, 225.0, 12.0), (9.7, 204.8, 260.0, 12.5), (34.5, 216.0, 300.0, 13.0)])

PATH = w.WhalePath(WP)
EXIT = (PATH.pos(156.0) - PATH.pos(150.0)) / np.linalg.norm(PATH.pos(156.0) - PATH.pos(150.0))


def frame(t):
    """centre, forward, left, up of the whale at path time t (bank from the turn, max 13 deg)"""
    return PATH.frame(float(t))


def bloom_time(q, reach=16.0):
    """path time at which the whale's light reaches ground points q (N,3); inf where it never passes within reach"""
    T = np.arange(70.0, 100.0, 0.25); W = PATH.pos(T)
    d = np.linalg.norm(q[:, None, :2] - W[None, :, :2], axis=2)
    i = d.argmin(1)
    return np.where(d[np.arange(len(q)), i] < reach, T[i], np.inf)
