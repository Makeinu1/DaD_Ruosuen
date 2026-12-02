"""v16 colony: where the flowers grow (the petals, the carpet and the flower instances all read it from here).

  the field   v15_fx.field() unchanged (S6 / S7 are built on it: the hero flower, the bloom waves)
  the shore   the colony also follows the lake shore north-east of the field, under the whale's way out (path
              86-98) - render 16-r3/r4: the field's petals stay over the field, so from the key shot's camera
              (C8, on the shore) the air held no petals near; with the shore colony the blizzard rises round
              the camera as the whale's light passes over it and leaves it
Both bloom with v15_fx.bloom_waves (the light of each stroke) and let their petals go the same way.

  P, tb, det, src = colony()     # src 0 field, 1 shore
"""
import sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
for p_ in (HERE.parent / 'v15-script', HERE.parent / 'v14-director-rebuild', HERE.parent.parent / 'production-v15' / 'bridge'):
    if str(p_) not in sys.path:
        sys.path.insert(0, str(p_))
import v15_fx as fx          # noqa: E402
import v14_world as w        # noqa: E402

SHORE = (46.0, 100.0, -40.0, 45.0)     # x0, x1, y0, y1: the strip is the land in this box near the shore
SHORE_W = 16.0                         # m: the colony keeps within this distance of the waterline
# spacing 0.17 (denser than the field's 0.24): the shore's petals make the key shot's blizzard
_C = None


def _shore_strip(spacing=0.17):
    g = np.random.default_rng(1607)
    x0, x1, y0, y1 = SHORE
    xs = np.arange(x0, x1, spacing); ys = np.arange(y0, y1, spacing)
    X, Y = np.meshgrid(xs, ys, indexing='ij'); X = X.ravel(); Y = Y.ravel()
    X = X + g.uniform(-0.45, 0.45, X.size) * spacing; Y = Y + g.uniform(-0.45, 0.45, Y.size) * spacing
    d = w.shore_y(X) - Y                                       # distance inland from the waterline (along y)
    fx0, fx1, fy0, fy1 = fx.FIELD
    in_field = (X > fx0 - 1) & (X < fx1 + 1) & (Y > fy0 - 1) & (Y < fy1 + 1)
    nz = (np.sin(X * 0.19 + 0.7) * np.sin(Y * 0.23 + 1.9) + 0.6 * np.sin(X * 0.47 + Y * 0.39 + 0.5)) * 0.5
    dens = np.clip((SHORE_W - d) / 5.0, 0, 1) * np.clip((d - 2.0) / 2.0, 0, 1)
    keep = w.is_land(X, Y) & ~in_field & (g.random(X.size) < dens * (0.45 + 0.45 * np.tanh(2.5 * (nz + 0.2))))
    X, Y = X[keep], Y[keep]
    import world_v16 as wv                                    # the v16 ground (the shore has relief; v15's did not)
    P = np.column_stack([X, Y, wv.terrain_z(X, Y) + 0.005])
    tb = fx.bloom_waves(P) + g.uniform(0.0, 0.35, len(P))
    u = g.random(len(P))
    det = tb[:, None] + 5.5 + 3.0 * u[:, None] + 0.35 * np.arange(5)[None, :] + g.uniform(0, 0.25, (len(P), 5))
    return P, tb, det


def colony():
    global _C
    if _C is None:
        P0, tb0, det0, _ = fx.field()
        P1, tb1, det1 = _shore_strip()
        _C = (np.vstack([P0, P1]), np.concatenate([tb0, tb1]), np.vstack([det0, det1]),
              np.concatenate([np.zeros(len(P0), np.int8), np.ones(len(P1), np.int8)]))
    return _C


if __name__ == '__main__':
    P, tb, det, src = colony()
    s = src == 1
    print('field', int((~s).sum()), 'shore', int(s.sum()), 'shore x/y range', np.round([P[s, 0].min(), P[s, 0].max(), P[s, 1].min(), P[s, 1].max()], 1))
    print('shore bloom finite', int(np.isfinite(tb[s]).sum()), 'tb pct', np.round(np.nanpercentile(np.where(np.isfinite(tb[s]), tb[s], np.nan), [5, 50, 95]), 1))
    m = s & (np.hypot(P[:, 0] - 60, P[:, 1] + 10) < 12)
    print('within 12 m of C8', int(m.sum()), 'tb', np.round(np.nanpercentile(np.where(np.isfinite(tb[m]), tb[m], np.nan), [5, 50, 95]), 1))
