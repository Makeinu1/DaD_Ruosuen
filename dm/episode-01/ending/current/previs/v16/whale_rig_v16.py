"""v16 whale rig (200-point plan, stage 3, root cause R2): the body follows its own path and bends - numpy only.

v15's deform() only shifted vertices up and down and placed the whole body rigidly on one frame at its centre, so
  - in a turn the 24 m body stayed a straight board that swung round its middle (the tail never followed the head),
  - the stroke sheared the tail vertically, so its length grew with the amplitude (the "ribbon" tail).

Here the body is a spine of n sections along its length x (head +x):
  * path following: the section at body x sits on the path at arc length s(tau) + x, with the frame (heading and
    bank) the path had there, so the tail goes through the head's arc (animation principle: arcs, follow-through)
  * the stroke bends the spine: each section is rotated by theta(x, t) about its own left axis, and the centre
    line is integrated from the sections' slopes from an anchor near the centre of mass - lengths are kept
    (volume: squash and stretch without stretch)
  * one stroke = a travelling wave head -> tail, its time warped so the power half is quick and the recovery slow
    (timing: weight), the flukes take an extra angle of attack that leads the wave by a quarter (overlap)
  * the pectoral blades trail the body's heave and dip on the inside of a turn

  rig = SpineRig(path, V0)          # V0: rest vertices, body frame (x head, y left, z up), the hero glb's
  W = rig.pose(tau, amp=1.0)        # world vertices
"""
import math
import numpy as np

PIV = -9.4          # the peduncle (fluke hinge), body x


def clamp(v, a=0.0, b=1.0):
    return np.minimum(b, np.maximum(a, v))


def smooth(u):
    u = clamp(u); return u * u * (3 - 2 * u)


def unit_rows(V):
    return V / (np.linalg.norm(V, axis=-1, keepdims=True) + 1e-12)


class SpineRig:
    def __init__(self, path, V0, n=120, anchor_x=1.5, stroke_deg=11.0, lag=0.22, warp=0.4):
        self.path = path; self.V0 = np.asarray(V0, float)
        x = self.V0[:, 0]; self.xmin, self.xmax = float(x.min()), float(x.max())
        self.xs = np.linspace(self.xmin, self.xmax, n)
        self.ia = int(np.argmin(np.abs(self.xs - anchor_x)))
        self.stroke = math.radians(stroke_deg); self.lag = lag; self.warp = warp
        # stroke envelope: almost nothing at the head, growing behind the pectorals, most at the peduncle
        u = clamp((4.0 - self.xs) / (4.0 - PIV))
        self.env = 0.06 + 0.94 * u ** 1.6
        self.fluke = self.xs < PIV
        y = self.V0[:, 1]
        self.fin = (np.abs(y) > 2.7) & (x > -6.5) & (x < 6.0)
        self.blade = clamp((np.abs(y) - 2.7) / 4.4)
        self.side = np.sign(y)

    # ---------------------------------------------------------------- timing
    def wave(self, phi):
        """one stroke cycle phi in [0,1): power (up) half in ~40% of the time, slower recovery; smooth warp"""
        u = phi + self.warp * (1 - np.cos(2 * np.pi * phi)) / (2 * np.pi)
        return np.sin(2 * np.pi * u)

    def phase(self, tau):
        return np.mod((tau - self.path.stroke_phase0) / 5.6, 1.0)

    # ---------------------------------------------------------------- path sampling
    def _frames(self, tau):
        P = self.path
        s_c = float(P.s_at(tau))
        s = s_c + self.xs
        s_cl = np.clip(s, P.s_dense[0], P.s_dense[-1])
        pos = np.stack([np.interp(s_cl, P.s_dense, P.p_dense[:, i]) for i in range(3)], -1)
        h = 0.5
        a = np.stack([np.interp(np.clip(s_cl - h, P.s_dense[0], P.s_dense[-1]), P.s_dense, P.p_dense[:, i]) for i in range(3)], -1)
        b = np.stack([np.interp(np.clip(s_cl + h, P.s_dense[0], P.s_dense[-1]), P.s_dense, P.p_dense[:, i]) for i in range(3)], -1)
        T = unit_rows(b - a)
        over = s - s_cl                                       # beyond the path ends: straight on
        pos = pos + T * over[:, None]
        # bank per section from the path frame at the time the head was there (sampled sparsely, interpolated)
        taus = np.interp(s_cl, P.s_tab, P.tau_tab)
        ks = np.linspace(0, len(self.xs) - 1, 9).astype(int)
        L9, U9 = [], []
        for k in ks:
            _, f, l, u = P.frame(float(taus[k]))
            L9.append(l); U9.append(u)
        L9 = np.array(L9); U9 = np.array(U9)
        L = np.stack([np.interp(np.arange(len(self.xs)), ks, L9[:, i]) for i in range(3)], -1)
        L = unit_rows(L - T * np.sum(L * T, 1, keepdims=True))
        U = unit_rows(np.cross(T, L))
        return pos, T, L, U

    # ---------------------------------------------------------------- pose
    def pose(self, tau, amp=1.0, extra_roll=0.0, fin_follow=0.35):
        pos, T, L, U = self._frames(tau)
        if extra_roll:
            c, s = math.cos(extra_roll), math.sin(extra_roll)
            L, U = c * L + s * U, c * U - s * L
        phi = self.phase(tau)
        xn = (self.xmax - self.xs) / (self.xmax - self.xmin)          # 0 head .. 1 tail
        th = amp * self.stroke * self.env * self.wave(np.mod(phi - self.lag * xn, 1.0))
        # flukes: an extra angle of attack, a quarter cycle ahead of the peduncle's heave
        ff = smooth((PIV - self.xs) / 1.5)
        th = th + amp * math.radians(16.0) * ff * self.wave(np.mod(phi - self.lag + 0.25, 1.0))
        # centre line: integrate the bent slopes from the anchor (lengths kept)
        dx = np.diff(self.xs)
        du = np.zeros(len(self.xs)); dt_ = np.zeros(len(self.xs))
        sm = 0.5 * (np.sin(th[1:]) + np.sin(th[:-1])) * dx; cm = 0.5 * ((np.cos(th[1:]) - 1) + (np.cos(th[:-1]) - 1)) * dx
        cu = np.concatenate([[0], np.cumsum(sm)]); ct = np.concatenate([[0], np.cumsum(cm)])
        du = cu - cu[self.ia]; dt_ = ct - ct[self.ia]
        C = pos + U * du[:, None] + T * dt_[:, None]
        c_, s_ = np.cos(th)[:, None], np.sin(th)[:, None]
        Tb = c_ * T + s_ * U; Ub = c_ * U - s_ * T
        # per vertex: interpolate its section
        x, y, z = self.V0[:, 0], self.V0[:, 1], self.V0[:, 2]
        fi = np.interp(x, self.xs, np.arange(len(self.xs)))
        i0 = np.clip(np.floor(fi).astype(int), 0, len(self.xs) - 2); a = (fi - i0)[:, None]
        lerp = lambda A: A[i0] * (1 - a) + A[i0 + 1] * a
        Cv, Lv, Uv, Tv = lerp(C), unit_rows(lerp(L)), unit_rows(lerp(Ub)), unit_rows(lerp(Tb))
        # the section's own x offset from its sample (sub-sample along the bent tangent)
        xs_v = self.xs[i0] * (1 - a[:, 0]) + self.xs[i0 + 1] * a[:, 0]
        W = Cv + Tv * (x - xs_v)[:, None] + Lv * y[:, None] + Uv * z[:, None]
        # pectorals: trail the heave (overlap) and a slow stabilising sweep; inside fin dips in a turn
        if self.fin.any():
            heave = du[np.argmin(np.abs(self.xs - 1.0))]
            ph2 = np.mod(phi - 0.12, 1.0)
            lagged = amp * self.stroke * 0.25 * self.wave(ph2)
            dz = -fin_follow * 3.0 * self.blade ** 1.4 * lagged * 4.0 + self.blade * 0.30 * math.sin(2 * math.pi * tau / 7.5)
            bank = float(np.dot(L[self.ia], np.array([0, 0, 1.0])))      # >0: left side up
            dz = dz + self.blade * self.side * (-bank) * 0.8
            W[self.fin] += Uv[self.fin] * dz[self.fin][:, None]
        return W

    def centre_line(self, tau, amp=1.0):
        """for checks: the bent centre line (n,3)"""
        Vsave = self.V0
        self.V0 = np.column_stack([self.xs, np.zeros_like(self.xs), np.zeros_like(self.xs)])
        fin, blade, side = self.fin, self.blade, self.side
        self.fin = np.zeros(len(self.xs), bool); self.blade = np.zeros(len(self.xs)); self.side = np.zeros(len(self.xs))
        C = self.pose(tau, amp)
        self.V0, self.fin, self.blade, self.side = Vsave, fin, blade, side
        return C
