"""v16 petals (200-point plan, stage 5; root cause R2 "the petals are formulas, the snow is confetti").

v15 moved every petal by its own closed-form drift + flutter, and filled the air with seeded cells that rose
uniformly: an even confetti with no relation to the whale (only the C8 ring touched it). Here the petals are
particles carried by one air: a slow cave wind, divergence-free turbulence, and the WHALE'S WAKE - the body
drags the air after it and the stroke leaves it turning - so the snow gathers behind the whale as a veil, turns
round its path, opens where it passes and closes after it (the tunnel to the moon is the same wake).

Sources
  A  the colony's own petals: each flower (colony_v16: the field + the shore) lets go of its five petals at its
     release times
  B  the colony's snow: the ledges of the whole cave open as the light passes and let go along the whale's way
     (from SNOW_T0), a little ahead of it, so the whale swims into snow that is already in the air
  C  the snow that stays (S11-S12): the petals the whale's air carried up the cave, high over the shore and the
     lake; once the whale has gone home its warm air dies (AIR lift_end) and they come down - onto the shore, and
     onto the lake, where they float and each one that lands sets off a ring (sim.rings)

Each petal: position, velocity (relaxes to the air + its own fall + flutter), a normal that tumbles.

  sim = PetalSim(); sim.advance_to(104.0); P, N, alive = sim.pos, sim.nrm, sim.alive
Deterministic (seeded); stepping is the only way to a time (a render process simulates from the start).
"""
import math
import sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
for p_ in (HERE.parent / 'v15-script', HERE.parent / 'v14-director-rebuild', HERE.parent.parent / 'production-v15' / 'bridge'):
    if str(p_) not in sys.path:
        sys.path.insert(0, str(p_))
import v16_route as vr      # noqa: E402  (the one route: the wake follows the whale the film shows)
import v15_fx as fx         # noqa: E402
import colony_v16           # noqa: E402

PATH = vr.PATH
UP = np.array([0.0, 0.0, 1.0])
SNOW_T0 = 95.0
CLIMB_T = (158.0, 178.0)    # path times of the climb up the beam's axis to the opening
RING = dict(t=103.16, speed=11.0, width=1.8, life=4.5, push=2.2, glint=2.4, dz=5.0)
# S8 (author's addition): one tail stroke (the pulse at 103.16) sends a ring wave out through the snow - the
# petals it passes are pushed out a little and catch the light (ring_shell; petal_mesh glint)
WATER_Z = 0.02              # world_v16.build_water: the lake's surface
FALL_T = 166.0              # C: the snow that stays is up in the cave's air from here (10 s before its air dies)
FALL_BOX = (-75.0, 15.0, -115.0, -30.0, 3.0, 70.0)     # over the shore and the lake (S11, S12)
FALL_NEAR = (-24.0, -72.0, 16.0, 0.5, 28.0)            # denser round S12's view: centre x, y, half-size, z0, z1
T_START = 80.0

AIR = dict(
    wind=(0.25, 0.55, 0.0),     # m/s, the cave's slow draught (NNE, towards the opening)
    lift=0.55,                  # m/s, the warm air rising in the cave (B petals ride it; A start on the ground). Above
                                # the fall speed: the snow falls into the sky (render 16-r3: at 0.30 it sank back)
    turb=0.9,                   # m/s, turbulence amplitude
    turb_scales=(5.0, 9.0, 16.0, 28.0),
    wake_drag=0.30,             # share of the whale's velocity given to the air behind it (low: the snow is stirred and
                                # opened by its passing, it does not stream after it - author 11-30: no petals chasing the whale)
    wake_R=10.0,                # m, wake radius
    wake_T=4.5,                 # s, how long the wake keeps moving
    uplift=2.6,                 # m/s, the air under the whale's way rises after it (it calls the petals up)
    uplift_R=13.0,              # m, horizontal radius of that column
    uplift_T=12.0,              # s (the column keeps rising after a body that size passed: it lifts the released petals)
    wake_span=9.0,              # s of path behind the whale that has a wake
    swirl=26.0,                 # m^2/s, circulation round the wake axis
    swirl_rc=5.0,               # m, vortex core
    body_R=9.0,                 # m, the body pushes petals out of its way (the way it leaves open)
    fall=0.42,                  # m/s, a petal's still-air fall speed
    relax=0.35,                 # s, how fast a petal takes the air's speed
    flutter=0.45,               # m/s
    bloom_lift=1.1,             # m/s: the air over the colony rises once the light has opened it (render 16-r6: with the
                                # cave's lift alone the released petals stayed within 2 m of the ground)
    bloom_lift_h=12.0,          # m above the ground over which that rise fades
    bloom_lift_delay=(4.0, 3.0),  # s after the bloom before it starts, s to come in
    lift_end=(176.0, 8.0),      # the whale goes home (S11: through the opening at ~176): its warm air dies over these s - the lift and the colony's
                                # rise go, the turbulence calms - and the snow comes down (S12)
)


def _smooth(u):
    u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)


def wv_terrain(x, y):
    import world_v16 as wv
    return wv.terrain_z(x, y)


def ring_shell(X, t):
    """(weight 0..1 on the ring wave's shell, horizontal unit vector out from its centre) for points X"""
    a = t - RING['t']
    if a <= 0 or a > RING['life']:
        return np.zeros(len(X)), np.zeros((len(X), 3))
    P, F, _, _ = PATH.frame(RING['t']); c = P - F * 12.0                 # from the flukes
    D = X - c[None]; dh = np.hypot(D[:, 0], D[:, 1])
    w = np.exp(-((dh - RING['speed'] * a) / RING['width']) ** 2) * np.exp(-(D[:, 2] / RING['dz']) ** 2) * (1.0 - a / RING['life']) ** 2
    out = np.column_stack([D[:, 0], D[:, 1], np.zeros(len(X))]) / np.maximum(dh, 1e-3)[:, None]
    return w, out


def ring_events(sim):
    """(xy (n,2), t (n,)) of every petal that came down on the lake so far"""
    if not sim.rings[0]:
        return np.zeros((0, 2)), np.zeros(0)
    return np.vstack(sim.rings[0]), np.concatenate(sim.rings[1])


def _unit(V):
    return V / (np.linalg.norm(V, axis=-1, keepdims=True) + 1e-12)


class Turbulence:
    """curl of a sum of travelling sine modes: divergence-free, smooth, deterministic"""
    def __init__(self, scales, amp, seed=3):
        g = np.random.default_rng(seed)
        K, E, PH, OM, A = [], [], [], [], []
        for s in scales:
            for _ in range(4):
                k = _unit(g.normal(size=3)) * (2 * math.pi / s)
                e = _unit(np.cross(k, _unit(g.normal(size=3))))
                K.append(k); E.append(e); PH.append(g.uniform(0, 2 * math.pi)); OM.append(g.uniform(0.15, 0.5))
                A.append(amp * (s / max(scales)) ** 0.35 / math.sqrt(len(scales) * 4) * 2.2)
        self.K = np.array(K); self.E = np.array(E); self.PH = np.array(PH); self.OM = np.array(OM); self.A = np.array(A)
        self.KxE = np.cross(self.K, self.E) / np.linalg.norm(self.K, axis=1, keepdims=True)

    def __call__(self, X, t):
        arg = X @ self.K.T + self.PH[None] + self.OM[None] * t          # (n, m)
        return (np.cos(arg) * self.A[None]) @ self.KxE                    # (n, 3)


class _GroundGrid:
    """world_v16.terrain_z sampled once on a 1 m grid, bilinear (the noise sums are too slow per petal per step)"""
    def __init__(self, fz, step=1.0, box=(-345.0, 345.0, -345.0, 250.0)):
        self.s = step; self.x0, self.y0 = box[0], box[2]
        xs = np.arange(box[0], box[1] + step, step); ys = np.arange(box[2], box[3] + step, step)
        X, Y = np.meshgrid(xs, ys, indexing='ij'); self.Z = fz(X, Y); self.nx, self.ny = self.Z.shape

    def __call__(self, x, y):
        fx = (np.asarray(x) - self.x0) / self.s; fy = (np.asarray(y) - self.y0) / self.s
        i = np.clip(fx.astype(int), 0, self.nx - 2); j = np.clip(fy.astype(int), 0, self.ny - 2)
        u = np.clip(fx - i, 0, 1); v = np.clip(fy - j, 0, 1); Z = self.Z
        return Z[i, j] * (1 - u) * (1 - v) + Z[i + 1, j] * u * (1 - v) + Z[i, j + 1] * (1 - u) * v + Z[i + 1, j + 1] * u * v


class PetalSim:
    def __init__(self, seed=16, field_keep=1.0, n_snow=120000, n_climb=90000, n_fall=60000, dt=1.0 / 24.0, air=None,
                 t_start=T_START):
        self.air = dict(AIR); self.air.update(air or {})
        g = np.random.default_rng(seed); self.g = g
        self.dt = dt; self.t = t_start
        self.turb = Turbulence(self.air['turb_scales'], self.air['turb'])
        # A: the field
        P, tb, det, _ = colony_v16.colony()
        ok = np.isfinite(tb)
        fi, j = np.nonzero(ok[:, None] & (g.random(det.shape) < field_keep))
        a = 2 * math.pi * (j + 0.5) / 5 + g.uniform(0, 2 * math.pi, len(fi))
        A0 = P[fi] + np.column_stack([0.03 * np.cos(a), 0.03 * np.sin(a), np.full(len(fi), fx.FLOWER_H)])
        At = det[fi, j]
        # B: the colony's snow along the way: ledges round the route each let go a plume of petals as the
        # light comes near (a little ahead of the whale), so the air fills in streams, not evenly
        n_sites = n_snow // 160
        ts = g.uniform(SNOW_T0 - 4.0, 158.0, n_sites)
        rs = 5.0 + 36.0 * g.random(n_sites) ** 1.3
        th = g.uniform(0, 2 * math.pi, n_sites)
        S = PATH.pos(ts) + np.column_stack([rs * np.cos(th), rs * np.sin(th), g.normal(-4.0, 8.0, n_sites)])
        S[:, 2] = np.maximum(S[:, 2], 1.0)
        site = g.integers(0, n_sites, n_snow)
        B0 = S[site] + g.normal(0, 1.2, (n_snow, 3))
        Bt = ts[site] - (rs[site] / 6.0) - g.uniform(0.0, 2.5, n_snow)
        # the climb: the slot's ledges, close round the way up, let go as the whale comes - the whale rises
        # through this snow and its body leaves a way open, the tunnel to the moon (S10 / S11)
        if n_climb > 0:
            nc_s = n_climb // 120
            tc = g.uniform(CLIMB_T[0], CLIMB_T[1], nc_s)
            rc = 6.0 + 16.0 * g.random(nc_s) ** 1.2
            thc = g.uniform(0, 2 * math.pi, nc_s)
            Sc = PATH.pos(tc) + np.column_stack([rc * np.cos(thc), rc * np.sin(thc), g.normal(0.0, 5.0, nc_s)])
            sc_ = g.integers(0, nc_s, n_climb)
            B0 = np.vstack([B0, Sc[sc_] + g.normal(0, 1.5, (n_climb, 3))])
            Bt = np.concatenate([Bt, tc[sc_] - 1.5 - g.uniform(0.0, 2.0, n_climb)])
        # C: the snow that stays - up in the air over the shore and the lake, denser round S12's view
        n_near = int(n_fall * 0.4); n_far = n_fall - n_near
        x0, x1, y0, y1, z0, z1 = FALL_BOX
        cx, cy, hs, nz0, nz1 = FALL_NEAR
        C0 = np.vstack([np.column_stack([g.uniform(x0, x1, n_far), g.uniform(y0, y1, n_far), g.uniform(z0, z1, n_far)]),
                        np.column_stack([g.uniform(cx - hs, cx + hs, n_near), g.uniform(cy - hs, cy + hs, n_near),
                                         g.uniform(nz0, nz1, n_near)])]).reshape(-1, 3)
        C0[:, 2] += np.maximum(wv_terrain(C0[:, 0], C0[:, 1]), WATER_Z)
        Ct = np.full(len(C0), FALL_T)
        self.p0 = np.vstack([A0, B0, C0]); self.t_rel = np.concatenate([At, Bt, Ct])
        self.src = np.concatenate([np.zeros(len(A0), np.int8), np.ones(len(B0), np.int8), np.full(len(C0), 2, np.int8)])
        n = len(self.p0); self.n = n
        self.pos = self.p0.copy(); self.vel = np.zeros((n, 3))
        self.vel[len(A0):len(A0) + len(B0), 2] = g.uniform(0.3, 1.2, len(B0))     # a plume leaves its ledge rising
        self.nrm = _unit(g.normal(size=(n, 3))); self.tan = _unit(np.cross(self.nrm, _unit(g.normal(size=(n, 3)))))
        self.spin_ax = _unit(g.normal(size=(n, 3))); self.spin = g.uniform(1.2, 4.5, n) * g.choice([-1, 1], n)
        self.ph = g.uniform(0, 2 * math.pi, n); self.fl_f = g.uniform(0.8, 1.6, n)
        self.size = g.uniform(0.75, 1.25, n)
        self.alive = self.t_rel <= self.t
        self.rings = ([], [])                                           # where and when a petal came down on the lake
        self.afloat = np.zeros(n, bool)
        import world_v16 as wv
        self.ground = _GroundGrid(wv.terrain_z)                        # the v16 ground the flowers stand on
        # the colony on a 2 m grid: how dense, when it bloomed (median), the ground height - for the bloom lift
        Pc, tbc = P[ok], tb[ok]
        self.cg = 2.0; self.cx0 = Pc[:, 0].min() - 4; self.cy0 = Pc[:, 1].min() - 4
        nx = int((Pc[:, 0].max() + 4 - self.cx0) / self.cg) + 1; ny = int((Pc[:, 1].max() + 4 - self.cy0) / self.cg) + 1
        ix = ((Pc[:, 0] - self.cx0) / self.cg).astype(int); iy = ((Pc[:, 1] - self.cy0) / self.cg).astype(int)
        cnt = np.zeros((nx, ny)); np.add.at(cnt, (ix, iy), 1.0)
        tsum = np.zeros((nx, ny)); np.add.at(tsum, (ix, iy), tbc)
        self.c_tb = np.where(cnt > 0, tsum / np.maximum(cnt, 1), np.inf)
        self.c_den = np.clip(cnt / (self.cg ** 2 / 0.24 ** 2 * 0.5), 0.0, 1.0)
        gx = self.cx0 + (np.arange(nx) + 0.5) * self.cg; gy = self.cy0 + (np.arange(ny) + 0.5) * self.cg
        GX, GY = np.meshgrid(gx, gy, indexing='ij'); self.c_gz = wv.terrain_z(GX, GY)
        # the wake: path samples behind the whale (positions, velocities) at fixed lags
        self.lags = np.arange(0.0, self.air['wake_span'], 0.5)

    # ------------------------------------------------------------------ air
    def air_vel(self, X, t, src):
        a = self.air
        u = np.broadcast_to(np.array(a['wind']), X.shape).copy()
        e0, e1 = a['lift_end']; live = 1.0 - _smooth((t - e0) / e1)        # the whale's warm air, until it has gone
        u[:, 2] += a['lift'] * live * np.where(src >= 1, 1.0, np.clip(X[:, 2] / 6.0, 0.0, 1.0))
        u += self.turb(X, t) * (0.45 + 0.55 * live)
        # wake: drag along the whale's velocity + swirl round its path, from the path it left behind
        taus = t - self.lags
        Pw = PATH.pos(taus); Vw = PATH.vel(taus)                                   # (m,3)
        # only petals near the recent path feel the wake (beyond ~3 radii its weights are nil) - the rest skip it
        cen = Pw.mean(0); rad = float(np.max(np.linalg.norm(Pw[:, :2] - cen[:2], axis=1))) + 3.0 * max(a['wake_R'] * 2.2, a['uplift_R'])
        near = np.nonzero(np.hypot(X[:, 0] - cen[0], X[:, 1] - cen[1]) < rad)[0]
        Xf = X; X = X[near]
        D = X[:, None, :] - Pw[None]                                                # (n,m,3)
        d2 = np.einsum('nmk,nmk->nm', D, D)
        age_w = np.exp(-self.lags / a['wake_T'])[None]
        wgt = np.exp(-d2 / a['wake_R'] ** 2) * age_w                               # (n,m)
        norm_ = age_w.sum()
        drag = (wgt @ Vw) * (a['wake_drag'] / norm_)
        Vh = _unit(Vw)
        sw = np.cross(Vh[None], D) / (d2 + a['swirl_rc'] ** 2)[..., None]          # (n,m,3)
        swirl = (a['swirl'] / (2 * math.pi)) * np.einsum('nm,nmk->nk', age_w * np.exp(-d2 / (2.2 * a['wake_R']) ** 2), sw) / norm_ * 2.0
        u[near] += drag + swirl
        # the column under its way rises after it
        dxy2 = D[..., 0] ** 2 + D[..., 1] ** 2
        below = np.clip(-D[..., 2] / 3.0, 0.0, 1.0)
        up = (np.exp(-dxy2 / a['uplift_R'] ** 2) * below * np.exp(-self.lags / a['uplift_T'])[None]).max(1)
        u[near, 2] += a['uplift'] * up
        X = Xf
        # the colony's rise: over ground the light has opened, the air goes up (fading with height)
        ix = ((X[:, 0] - self.cx0) / self.cg).astype(int); iy = ((X[:, 1] - self.cy0) / self.cg).astype(int)
        inn = (ix >= 0) & (iy >= 0) & (ix < self.c_tb.shape[0]) & (iy < self.c_tb.shape[1])
        if inn.any():
            ii, jj = ix[inn], iy[inn]
            d0, d1 = a['bloom_lift_delay']
            on = np.clip((t - self.c_tb[ii, jj] - d0) / d1, 0.0, 1.0)
            h = np.maximum(X[inn, 2] - self.c_gz[ii, jj], 0.0)
            u[inn, 2] += a['bloom_lift'] * live * self.c_den[ii, jj] * on * np.exp(-h / a['bloom_lift_h'])
        # the ring wave (S8): its shell pushes the petals out as it passes
        rw, ro = ring_shell(X, t)
        if rw.any():
            u += ro * (rw * a['ring_push'] if 'ring_push' in a else rw * RING['push'])[:, None]
        # the body: push out of a sphere round the head-centre
        Pb = PATH.pos(t); Db = X - Pb[None]; db = np.linalg.norm(Db, axis=1)
        push = np.clip(1.0 - db / a['body_R'], 0.0, 1.0) ** 2 * 6.0
        u += Db / (db[:, None] + 1e-6) * push[:, None]
        return u

    # ------------------------------------------------------------------ step
    def step(self):
        a = self.air; dt = self.dt; t = self.t + dt
        newly = (~self.alive) & (self.t_rel <= t)
        self.alive |= newly
        i = np.nonzero(self.alive)[0]
        if len(i):
            X = self.pos[i]
            u = self.air_vel(X, t, self.src[i])
            # flutter: a petal side-slips along its own tilt, back and forth
            n_ = self.nrm[i]
            tilt = n_ - n_[:, 2:3] * UP[None]
            fl = tilt * (a['flutter'] * np.sin(self.ph[i] + t * 2.0 * self.fl_f[i]))[:, None]
            target = u + fl - np.array([0.0, 0.0, a['fall']])[None]
            k = 1.0 - math.exp(-dt / a['relax'])
            self.vel[i] += (target - self.vel[i]) * k
            self.pos[i] += self.vel[i] * dt
            # ground: a petal that lands stays (the floor is ~flat at the scale of a petal); on the lake it floats,
            # and its landing sets off a ring
            gt = self.ground(self.pos[i, 0], self.pos[i, 1])
            wet = gt < WATER_Z
            gz = np.where(wet, WATER_Z + 0.004, gt + 0.01)
            low = self.pos[i, 2] < gz
            if low.any():
                ii = i[low]
                hit = wet[low] & ~self.afloat[ii]
                if hit.any():
                    self.rings[0].append(self.pos[ii[hit], :2].copy()); self.rings[1].append(np.full(int(hit.sum()), t))
                self.afloat[ii] = wet[low]
                self.pos[ii, 2] = gz[low]; self.vel[ii] *= 0.0
            self.afloat[i[self.pos[i, 2] > gz + 0.05]] = False           # lifted off again
            # tumble: rotate normal and tangent about the spin axis (faster in faster air)
            sp = self.spin[i] * (0.6 + 0.4 * np.clip(np.linalg.norm(self.vel[i], axis=1), 0, 3.0)) * dt
            for arr in (self.nrm, self.tan):
                v = arr[i]; ax = self.spin_ax[i]
                c, s = np.cos(sp)[:, None], np.sin(sp)[:, None]
                arr[i] = v * c + np.cross(ax, v) * s + ax * np.sum(ax * v, 1, keepdims=True) * (1 - c)
        self.t = t

    def advance_to(self, t, log=False):
        k = 0
        while self.t < t - 1e-9:
            self.step(); k += 1
            if log and k % 240 == 0:
                print(f'  petals t={self.t:.1f} alive={int(self.alive.sum())}', flush=True)
        return self


if __name__ == '__main__':
    import time
    t0 = time.time(); sim = PetalSim()
    print('petals', sim.n, 'field', int((sim.src == 0).sum()), 'snow', int((sim.src == 1).sum()))
    for tt in (90.0, 98.0, 104.0):
        sim.advance_to(tt)
        W = PATH.pos(tt); d = np.linalg.norm(sim.pos[sim.alive] - W, axis=1)
        print(f't {tt}: alive {int(sim.alive.sum())}, within 15/30/60 m of the whale: {(d < 15).sum()}/{(d < 30).sum()}/{(d < 60).sum()}  [{time.time() - t0:.0f}s]')
    np.savez_compressed(HERE / '_petals_t104.npz', pos=sim.pos[sim.alive].astype(np.float32), src=sim.src[sim.alive])
