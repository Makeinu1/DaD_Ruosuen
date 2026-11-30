"""v15 flowers and petal snow (2026-11-30), closed-form in path time t, for export_v15.py.

Everything is a function of the one whale route (previs/v15-script/v15_route.py) and of time, so every cut
sees the same field and the same snow, and any frame can be computed alone.

Flowers (the S1 colony on the east bank, x 22..70, y -62..-18): FL-01 Crowd V3 S1 plants on a jittered grid.
  Each opens when the whale's light passes within 16 m (bloom_time), lets go of its five petals a few
  seconds later, one after another (det), and stands spent.  state: 0 closed, 1 opening, 2 open,
  3 partial (1-4 petals gone), 4 spent.
Petals:
  A  the field's own petals: they hang a moment above their flower, then the air lifts them and drifts
     them north-north-east (towards C8), fluttering.
  B  the snow of the whole colony in the air of the cave, from t 95: world-space cells, seeded per cell,
     rising slowly; around the exit line the whale bores a tunnel that stays open, then slowly closes.
     In C11 (after the whale is gone) the snow comes down.
  The one stroke of C8 (t_ring) sends a ring wave out from the tail: the petals it passes are pushed out
  and glint.
"""
import math
import numpy as np
import v14_world as w
import v15_route as vr

UP = np.array([0.0, 0.0, 1.0])
FIELD = (22.0, 70.0, -62.0, -18.0)
FLOWER_H = 0.09            # head height above the ground (Hero V5 S1: plant 0.11 m, flower centre ~0.07-0.09)
RING_T = 104.5             # C8: the stroke that sends the ring wave (the call)
RING_V = 4.5               # m/s: the wave front (stays in the 85 mm frame for ~3 s)
TUNNEL_T0 = 138.0          # the exit climb: the snow keeps the whale's way open from here
SNOW_T0 = 95.0             # the colony's snow fills the air


def smooth(u):
    u = np.clip(u, 0.0, 1.0); return u * u * (3 - 2 * u)


def ismooth(u):
    """integral of smoothstep from 0 to u (0 below, u-0.5 beyond 1)"""
    u = np.asarray(u, float); v = np.clip(u, 0.0, 1.0)
    return np.where(u > 1.0, u - 0.5, v ** 3 - 0.5 * v ** 4)


def hsh(i, c):
    """stable 0..1 per (id, channel)"""
    return np.mod(np.sin(np.asarray(i, float) * 12.9898 + c * 78.233) * 43758.5453, 1.0)


# ------------------------------------------------------------------ ground as render_cut builds it
GSTEP = 2.0                # render_cut ground_v15: w.ground_z_v15 on a 2 m grid
_GX = np.arange(-300, 301, GSTEP); _GY = np.arange(-300, 241, GSTEP)
_GXX, _GYY = np.meshgrid(_GX, _GY, indexing='ij')
_GZ = w.ground_z_v15(_GXX, _GYY)


def mesh_z(x, y):
    """bilinear on render_cut's ground grid (the flowers and low cameras stand on the mesh, not on the smooth field)"""
    fx = (np.asarray(x) - _GX[0]) / GSTEP; fy = (np.asarray(y) - _GY[0]) / GSTEP
    i = np.clip(fx.astype(int), 0, len(_GX) - 2); j = np.clip(fy.astype(int), 0, len(_GY) - 2)
    u = fx - i; v = fy - j
    return (_GZ[i, j] * (1 - u) * (1 - v) + _GZ[i + 1, j] * u * (1 - v) + _GZ[i, j + 1] * (1 - u) * v
            + _GZ[i + 1, j + 1] * u * v)


# ------------------------------------------------------------------ flowers
_FIELD = None


def field(spacing=0.24):
    """the colony: (p (N,3) ground point, tb (N,) bloom time, det (N,5) petal release times, idx)"""
    global _FIELD
    if _FIELD is not None:
        return _FIELD
    g = np.random.default_rng(1506)
    x0, x1, y0, y1 = FIELD
    xs = np.arange(x0, x1, spacing); ys = np.arange(y0, y1, spacing)
    X, Y = np.meshgrid(xs, ys, indexing='ij'); X = X.ravel(); Y = Y.ravel()
    X = X + g.uniform(-0.45, 0.45, X.size) * spacing; Y = Y + g.uniform(-0.45, 0.45, Y.size) * spacing
    # patchy, as a colony on rock ledges is: thin out by a smooth noise, and keep off the shore line
    nz = (np.sin(X * 0.21 + 1.3) * np.sin(Y * 0.17 + 0.4) + 0.6 * np.sin(X * 0.53 - Y * 0.41 + 2.0)) * 0.5
    keep = (w.is_land(X, Y) & (w.shore_y(X) - Y > 2.0) & (g.random(X.size) < 0.55 + 0.45 * np.tanh(2.5 * (nz + 0.25))))
    X, Y = X[keep], Y[keep]
    P = np.column_stack([X, Y, mesh_z(X, Y) + 0.005])
    tb = bloom_waves(P) + g.uniform(0.0, 0.35, len(P))
    u = g.random(len(P))
    det = tb[:, None] + 5.5 + 3.0 * u[:, None] + 0.35 * np.arange(5)[None, :] + g.uniform(0, 0.25, (len(P), 5))
    _FIELD = (P, tb, det, np.arange(len(P)))
    return _FIELD


BLOOM_V, BLOOM_R = 4.5, 24.0      # m/s, m: the ring of light each stroke sends over the ground


def stroke_pulses(t0=62.0, t1=100.0):
    """path times of the light pulse after each stroke (whale_light / render_cut pulse phase q = 0.42)"""
    T = np.arange(t0, t1, 0.02); q = np.mod(vr.PATH.stroke_q(T) - 0.42, 1.0)
    return T[1:][np.diff(q) < 0]


def bloom_waves(P):
    """bloom time of ground points P: each stroke's light pulse leaves the whale as a ring over the ground
    (BLOOM_V), and a flower opens when the first ring reaches it (within BLOOM_R of where it left) - the
    colony opens in waves, one per stroke, running out from under the whale"""
    tp = stroke_pulses(); W = vr.PATH.pos(tp)
    d = np.linalg.norm(P[:, None, :2] - W[None, :, :2], axis=2)
    tc = np.where(d < BLOOM_R, tp[None, :] + d / BLOOM_V, np.inf)
    return tc.min(1)


def flower_state(tb, det, t):
    gone = (det <= t).sum(1)
    s = np.where(t < tb, 0, np.where(t < tb + 0.8, 1, 2))
    s = np.where(gone >= 5, 4, np.where(gone >= 1, 3, s))
    return s.astype(np.int32)


# ------------------------------------------------------------------ camera helpers
def in_view(P, cam, margin=1.15, dmax=1e9, dmin=0.0):
    cp = np.array(cam['pos']); r = np.array(cam['r']); u = np.array(cam['u']); f = np.array(cam['f'])
    d = P - cp; z = d @ f
    tx = 18.0 / cam['lens_mm'] * margin; ty = 10.125 / cam['lens_mm'] * margin
    ok = (z > 0.02) & (np.abs(d @ r) < z * tx + 0.3) & (np.abs(d @ u) < z * ty + 0.3)
    dist = np.linalg.norm(d, axis=1)
    return ok & (dist < dmax) & (dist >= dmin)


# ------------------------------------------------------------------ petals A: from the field
def petals_field(t):
    P, tb, det, idx = field()
    rel = det <= t
    if not rel.any():
        return np.zeros((0, 3)), np.zeros(0), np.zeros(0)
    fi, j = np.nonzero(rel)
    tau = t - det[fi, j]
    pid = fi * 5 + j
    a = 2 * math.pi * (j + 0.5) / 5 + hsh(fi, 1) * 6.283
    base = P[fi] + np.column_stack([0.028 * np.cos(a), 0.028 * np.sin(a), np.full(len(fi), FLOWER_H)])
    # hang, then lift (up to ~0.9 m/s) and drift NNE with the air the whale leaves (~1.4 m/s), each a little different
    k = 0.75 + 0.5 * hsh(pid, 2)
    z = 0.05 * tau + 0.9 * k * 2.5 * ismooth((tau - 0.6) / 2.5)
    s = 1.4 * k * 3.0 * ismooth((tau - 0.3) / 3.0)
    ad = math.radians(72.0) + 0.5 * (hsh(pid, 3) - 0.5)
    amp = np.minimum(0.15 + 0.12 * tau, 1.6)
    ph = 6.283 * hsh(pid, 4)
    fl = np.column_stack([amp * np.sin(1.1 * tau + ph), amp * np.sin(0.83 * tau + 2 * ph), 0.25 * amp * np.sin(1.7 * tau + ph)])
    p = base + np.column_stack([s * np.cos(ad), s * np.sin(ad), z]) + fl
    spin = np.mod(ph + tau * (1.5 + 2.5 * hsh(pid, 5)), 2 * math.pi)
    return p, spin, pid


# ------------------------------------------------------------------ petals B: the colony's snow in the air
CELL = 8.0


def snow_drift(t, falling=False):
    """mean drift of the snow at time t (from its seed position)"""
    t = np.asarray(t, float)
    if falling:
        return np.stack([0.15 * t, 0.05 * t, -0.27 * t], -1)
    return np.stack([0.08 * (t - 120.0), 0.12 * (t - 120.0), 0.25 * (t - 120.0)], -1)


def snow_cells(cams, dmax, ts, falling=False):
    """world cells (ix, iy, iz) whose seed positions any of the cameras sees within dmax at the times ts"""
    out = set()
    for cam in cams:
        cp = np.array(cam['pos']); f = np.array(cam['f']); r = np.array(cam['r']); u = np.array(cam['u'])
        tx = 18.0 / cam['lens_mm'] * 1.2; ty = 10.125 / cam['lens_mm'] * 1.2
        Q = []
        for z in np.arange(0.5, dmax + CELL, CELL * 0.5):
            A = np.arange(-(z * tx + CELL), z * tx + CELL + 0.1, CELL * 0.5)
            B = np.arange(-(z * ty + CELL), z * ty + CELL + 0.1, CELL * 0.5)
            AA, BB = np.meshgrid(A, B, indexing='ij')
            Q.append(cp + f * z + AA.reshape(-1, 1) * r + BB.reshape(-1, 1) * u)
        Q = np.vstack(Q)
        for t in ts:
            for dz in (-1.5, 0.0, 1.5):              # the flutter (amp <= 1.4 m)
                C = np.floor((Q - snow_drift(t, falling) + dz) / CELL).astype(int)
                out.update(map(tuple, np.unique(C, axis=0)))
    return sorted(out)


def snow_seed(cells, rho, salt=0):
    """base positions (at t = 0 of the drift) and ids, rho per m^3 (salt: another population in the same cells)"""
    P, I = [], []
    n = max(1, int(round(rho * CELL ** 3)))
    for c in cells:
        key = (c[0] * 73856093) ^ (c[1] * 19349663) ^ (c[2] * 83492791) ^ (salt * 2654435761)
        g = np.random.default_rng(key & 0x7fffffff)
        P.append((np.array(c, float) + g.random((n, 3))) * CELL)
        I.append((key & 0xffffff) * 64 + np.arange(n))
    return np.vstack(P), np.concatenate(I).astype(np.float64)


def snow_at(P0, ids, t, falling=False):
    """positions of the colony's snow at path time t (falling: C11, after the whale has gone)"""
    ph = 6.283 * hsh(ids, 7)
    k = 0.8 + 0.4 * hsh(ids, 8)                    # each a little faster or slower than the mean
    p = P0 + k[:, None] * snow_drift(t, falling)[None]
    amp = 0.6 + 0.8 * hsh(ids, 9)
    p = p + np.column_stack([amp * np.sin(0.37 * t + ph), amp * np.sin(0.29 * t + 2 * ph), 0.4 * amp * np.sin(0.51 * t + 3 * ph)])
    spin = np.mod(ph + t * (1.2 + 2.0 * hsh(ids, 10)), 2 * math.pi)
    return p, spin


# ------------------------------------------------------------------ the whale's effects on the snow
_TS = np.arange(TUNNEL_T0, 175.0, 0.1)
_TP = vr.PATH.pos(_TS)


def tunnel_sparks(t, n=7000, R0=6.5):
    """C9/C10: the petals lining the way the whale bored - each holds a fixed place on the wall (path time ts,
    an angle round the line), shows once the whale has passed, glows with the light it left and dims, while the
    wall slowly closes in. From far below the line reads as a lit road up to the moon."""
    ids = np.arange(n)
    ts = TUNNEL_T0 + 26.0 * hsh(ids, 51)
    age = t - ts - 0.25
    ok = age > 0
    if not ok.any():
        return np.zeros((0, 3)), np.zeros(0), np.zeros(0)
    ids, ts, age = ids[ok], ts[ok], age[ok]
    c = vr.PATH.pos(ts); c2 = vr.PATH.pos(ts + 0.1); tg = c2 - c; tg /= np.linalg.norm(tg, axis=1, keepdims=True)
    e1 = np.cross(tg, UP); e1 /= np.linalg.norm(e1, axis=1, keepdims=True); e2 = np.cross(e1, tg)
    ph = 2 * np.pi * hsh(ids, 52)
    R = R0 * (0.9 + 0.25 * hsh(ids, 53)) * (1.0 - 0.55 * smooth((age - 4.0) / 14.0))
    p = c + (np.cos(ph)[:, None] * e1 + np.sin(ph)[:, None] * e2) * R[:, None] + UP * (0.15 * age * hsh(ids, 54))[:, None]
    glint = (2.6 * np.exp(-age / 3.5) + 0.45 * np.exp(-age / 18.0)) * (0.5 + 0.8 * hsh(ids, 55) ** 2)
    return p, glint, ids.astype(np.float64)


def tunnel(p, t, R0=6.5):
    """push the snow out of the whale's way along the exit climb (path TUNNEL_T0..t); returns p, glint"""
    m = _TS <= t
    glint = np.zeros(len(p))
    if m.sum() < 2 or len(p) == 0:
        return p, glint
    S = _TP[m]; T = _TS[m]
    a = S[:-1]; b = S[1:]; ab = b - a; L2 = (ab * ab).sum(1)
    best_d = np.full(len(p), np.inf); best_q = np.zeros_like(p); best_t = np.zeros(len(p))
    # coarse to fine would be faster; the exit line is short, a chunked brute force is fine
    for i0 in range(0, len(a), 64):
        A = a[i0:i0 + 64]; AB = ab[i0:i0 + 64]; l2 = L2[i0:i0 + 64]
        s = np.clip(((p[:, None, :] - A[None]) * AB[None]).sum(2) / l2[None], 0, 1)
        Q = A[None] + s[..., None] * AB[None]
        d = np.linalg.norm(p[:, None, :] - Q, axis=2)
        k = d.argmin(1); dk = d[np.arange(len(p)), k]
        better = dk < best_d
        best_d[better] = dk[better]; best_q[better] = Q[better, k[better]]
        best_t[better] = (T[i0:i0 + 64][k] + s[np.arange(len(p)), k] * 0.1)[better]
    age = t - best_t
    R = R0 * (1.0 - 0.55 * smooth((age - 8.0) / 12.0))
    inside = best_d < R * 1.6
    if inside.any():
        d = best_d[inside]; dirv = (p[inside] - best_q[inside]) / (d[:, None] + 1e-6)
        dn = d + (R[inside] * 1.0 + 0.25 * d - d) * smooth(age[inside] / 0.9) * (d < R[inside] * 1.6)
        dn = np.maximum(d, dn)
        p = p.copy(); p[inside] = best_q[inside] + dirv * dn[:, None]
        glint[inside] = np.exp(-age[inside] / 2.5) * np.exp(-((dn - R[inside]) / 1.5) ** 2)
    return p, glint


def ring(p, t):
    """C8: the wave from the one stroke at RING_T - a shell that grows from the tail at RING_V and sweeps the petals
    inside it out to its front (a snowplough: the front gets dense and catches the whale's light, the air behind
    it clears), then the petals drift back as the wave dies. A shell, not a flat disc: the camera sees the whale
    side-on, so a disc in the tail's plane would show edge-on as a line; a shell reads as a widening circle."""
    age = t - RING_T
    glint = np.zeros(len(p))
    if age < 0 or age > 8 or len(p) == 0:
        return p, glint
    c, fw, l, u = vr.frame(RING_T)
    o = c - fw * 12.0
    d = p - o; rr = np.linalg.norm(d, axis=1) + 1e-6
    front = RING_V * age
    life = np.exp(-age / 3.0)
    inside = rr < front
    r2 = rr.copy()
    r2[inside] = front * (rr[inside] / front) ** 0.12          # swept into the front (most within ~1.5 m of it)
    r2 = rr + (r2 - rr) * life                                  # and drifting back as the wave dies
    p = o + d / rr[:, None] * r2[:, None]
    glint = 3.0 * np.exp(-((r2 - front) / 1.2) ** 2) * life
    return p, glint


def ring_sparks(t, view=None, n=2200):
    """C8: the petals the wave carries on its front - a ring around the tail in the plane facing the camera (view:
    the camera's forward axis; a ring seen face-on reads at once, a shell would fill in as a disc). Seeded with
    fixed directions, so each spark rides the front outward and fades with the wave."""
    age = t - RING_T
    if age < 0.1 or age > 6 or view is None:
        return np.zeros((0, 3)), np.zeros(0), np.zeros(0)
    c, fw, l, u = vr.frame(RING_T)
    o = c - fw * 12.0
    vf = np.asarray(view, float); vf = vf / np.linalg.norm(vf)
    e1 = np.cross(vf, (0.0, 0.0, 1.0)); e1 /= np.linalg.norm(e1); e2 = np.cross(e1, vf)
    ids = np.arange(n)
    ph = 2 * np.pi * hsh(ids, 32)
    dirs = np.cos(ph)[:, None] * e1[None] + np.sin(ph)[:, None] * e2[None]
    # not a drawn circle: the front wobbles (water, not a compass), is thicker where the fluke pushed (toward
    # the whale's back), and trails a thin wake of slower petals behind it
    wob = 1.0 + 0.05 * np.sin(2 * ph + 1.3 + 0.6 * age) + 0.025 * np.sin(3 * ph + 4.1 - 0.5 * age)
    push = 0.5 + 0.5 * np.cos(ph - np.arctan2(np.dot(u, e2), np.dot(u, e1)))
    r = RING_V * age * wob * (0.95 + 0.06 * hsh(ids, 33)) - (0.6 + 2.2 * push) * hsh(ids, 34) ** 2
    p = o + dirs * r[:, None] + vf[None] * (6.0 * (hsh(ids, 35) - 0.5))[:, None]
    life = smooth(age / 0.35) * np.exp(-age / 2.0)
    glint = 3.0 * life * (0.3 + 1.1 * hsh(ids, 36) ** 2) * (0.6 + 0.4 * push)
    return p, glint, ids.astype(np.float64)


# ------------------------------------------------------------------ C3: the water it brings up
EMERGE = (34.5, 40.0)       # path times the body breaks the lake's surface (centre z ~ -4.4 .. +3.7)
_SPRAY = None


def _body_r(xb):
    """half-thickness of the hero body along its axis (head +12 m): a fat spindle ~2.6 m"""
    return 2.6 * np.sqrt(np.clip(1.0 - ((xb - 1.0) / 12.0) ** 2, 0.0, 1.0))


def spray_seeds(n=160000):
    """births of the shed water: a point on the body surface at a time it sits at the waterline (spray thrown
    out and up) or has just come out of it (sheets running off the back); (p0, v0, tb, size)"""
    global _SPRAY
    if _SPRAY is not None:
        return _SPRAY
    ids = np.arange(n)
    tb = EMERGE[0] + (EMERGE[1] - EMERGE[0]) * hsh(ids, 41)
    xb = -10.0 + 21.0 * hsh(ids, 42); th = 2 * np.pi * hsh(ids, 43)
    # vectorised over the birth times (frames of the path at each tb)
    c = vr.PATH.pos(tb); c2 = vr.PATH.pos(tb + 0.05); vel = (c2 - c) / 0.05
    fwd = vel / np.linalg.norm(vel, axis=1, keepdims=True)
    lft = np.cross(UP, fwd); lft /= np.linalg.norm(lft, axis=1, keepdims=True); upv = np.cross(fwd, lft)
    R = _body_r(xb)
    nrm = lft * np.cos(th)[:, None] + upv * np.sin(th)[:, None]
    P = c + fwd * xb[:, None] + nrm * R[:, None]
    z = P[:, 2]
    line = (z > -0.25) & (z < 0.35)                       # at the waterline: thrown out and up
    sheet = (z >= 0.35) & (z < 1.6) & (np.sin(th) > 0.2)  # just out: running off the back and sides
    keep = (line | sheet) & (R > 0.3)
    k1, k2 = hsh(ids, 44), hsh(ids, 45)
    V = np.where(line[:, None], vel * 0.5 + nrm * (0.8 + 2.2 * k1)[:, None] + UP * (1.2 + 3.2 * k2)[:, None],
                 vel * 0.85 + nrm * (0.3 + 0.6 * k1)[:, None])
    size = np.where(line, 0.025 + 0.05 * k2, 0.04 + 0.08 * k2)
    _SPRAY = (P[keep], V[keep], tb[keep], size[keep])
    return _SPRAY


def spray_at(t):
    P0, V0, tb, sz = spray_seeds()
    a = t - tb
    al = (a > 0) & (a < 3.0)
    a = a[al]; p = P0[al] + V0[al] * a[:, None] + np.array([0, 0, -4.9])[None] * (a ** 2)[:, None]
    v = V0[al] + np.array([0, 0, -9.81])[None] * a[:, None]
    up = p[:, 2] > 0.0
    fade = np.clip(1.0 - a / 2.5, 0, 1)[up] * 0.9
    return p[up], v[up], sz[al][up], fade


def emerge_rings():
    """lake rings where the body broke the surface: (x, y, t0, amp)"""
    out = []
    for t in np.arange(EMERGE[0], EMERGE[1], 0.5):
        c = vr.PATH.pos(t)
        k = float(np.clip(1.0 - abs(c[2] + 0.5) / 4.5, 0, 1))
        if k > 0.05:
            out.append([float(c[0]), float(c[1]), float(t), 0.10 * k])
    return out


def whale_lit(p, t, glow_I):
    """how much the glowing whale lights each petal (0..)"""
    if glow_I <= 0 or len(p) == 0:
        return np.zeros(len(p))
    c, fw, l, u = vr.frame(t)
    seg = c[None] + np.linspace(-10, 10, 5)[:, None] * fw[None]
    d = np.min(np.linalg.norm(p[:, None, :] - seg[None], axis=2), axis=1)
    return glow_I * 2.2 / (1.0 + (d / 16.0) ** 2) ** 1.5      # a lit cloud ~20 m round the whale, dark beyond


def beam_lit(p):
    """the moonbeam: a north-south sheet of light at x ~ 0 (a little light for the snow passing through)"""
    return 0.8 * np.exp(-(p[:, 0] / 4.0) ** 2) * (p[:, 1] < 60)
