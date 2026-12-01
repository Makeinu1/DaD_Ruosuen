"""v17 look frames (C5, C8a, C10): one still each, in the real look, from the passed animatic's frame.

The camera, the whale's place / heading / bank and its light come from the animatic (anim_v17.state at the cut's
moment), so the look frame is the frame the director passed, only dressed. What is real here (v16 parts, one
source each):
  world     world_v16.build            terrain, boulders, wall, canopy + slot, lake, sky, air + beam haze
  moon      moon_v16.Moon              at infinity on the beam's axis (4.5 deg)
  whale     the hero glb (v21) with whale_look_v16's material, posed by whale_rig_v16.SpineRig on a straight
            stand-in path through the animatic's place (a stroke in mid-swim, not a frozen rest pose); its glow per
            vertex from the head back (C5: the share the moon's light has reached), its core light lights the world
  petals    petal_mesh_v16: real dispersal units (petal + fruit), white, not glowing; only the fruit's faint glow
            (flower.md). Lit by the whale's core light and the moon, nothing else.

  blender -b --factory-startup --python look_v17.py -- --out <dir> [--cuts C5,C8a] [--res 1920] [--samples 64]
          [--set k=v ...]
  -> <out>/<cut>.png
"""
import bpy, sys, math, argparse, json
from pathlib import Path
import numpy as np
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
V16 = HERE.parent / 'v16'
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(V16))
import anim_v17 as av                 # noqa: E402  (the animatic's states; imports the board for the map)
from build_v17_board import unit, UP, MOON_DIR, cloud, near   # noqa: E402
import render_v16 as rv               # noqa: E402  (the v16 parts and their look)
import world_v16 as wv                # noqa: E402
import whale_look_v16 as wl           # noqa: E402
from whale_rig_v16 import SpineRig    # noqa: E402
import petal_mesh_v16 as pm           # noqa: E402

# the moment of each look frame in its cut (s), and its own look
MOMENTS = {
    'C5': dict(u=4.0, fstop=0.0,                       # the light half way from the head to the tail
               world=dict(beam_haze_r=(8.0, 18.0), beam_haze=0.004)),   # the moon's curtain as a band it is in
    'C8a': dict(u=2.5, fstop=2.0, n_far=90000,         # the key frame: mid-crossing, snow round it, near bokeh
                world=dict(beam_haze_r=(8.0, 18.0), beam_haze=0.003)),  # the column behind it
    'C10': dict(u=1.6, fstop=0.0,                      # in the rock opening, the whale at the disc's lower edge;
                tilt=(14.0, 40.0), lamp_k=0.3,
                world=dict(beam_haze=0.0, vol_density=0.00018)),   # looking up the beam, its haze washed it grey                    # director: end-on from below it read as a turtle - it rolls
                                                       # and leans off the axis, so its back's arc shows
}
LOOK = dict(rv.LOOK)
LOOK.update(petal_size=0.040, petal_floor_px=1.6, mblur=0.0, near_fill=20000.0, near_k=3.0)


class StraightPath:
    """a stand-in for v14_world.WhalePath: a straight line through p (the rig's anchor) along f, banked; the rig
    only reads s_at / s_dense / p_dense / s_tab / tau_tab / frame / stroke_phase0"""
    def __init__(self, p, f, bank_deg=0.0, speed=5.0, tau0=10.0):
        self.p = np.asarray(p, float); self.f = unit(f); self.v = speed; self.tau0 = tau0
        self.s_dense = np.linspace(-300.0, 300.0, 1201); self.p_dense = self.p[None] + self.s_dense[:, None] * self.f[None]
        self.s_tab = self.s_dense; self.tau_tab = tau0 + self.s_dense / speed; self.stroke_phase0 = 0.0
        left = unit(np.cross(UP, self.f)) if abs(self.f[2]) < 0.999 else np.array([1.0, 0, 0])
        up = unit(np.cross(self.f, left)); b = math.radians(bank_deg)
        self.left = math.cos(b) * left + math.sin(b) * up; self.up = unit(np.cross(self.f, self.left))

    def s_at(self, tau):
        return (tau - self.tau0) * self.v

    def frame(self, tau):
        return self.p + self.f * self.s_at(tau), self.f, self.left, self.up


class Whale(rv.Whale):
    """the v16 whale (glb, material, core light) placed where the animatic has it"""
    def place(self, d, tau=12.4):
        if d is None:
            self.ob.hide_render = True; self.light.data.energy = 0.0; return 0.0
        self.ob.hide_render = False
        path = StraightPath(d['p'], d['f'], d.get('bank', 0.0))
        self.rig = SpineRig(path, self.rest['V'])
        W = self.rig.pose(tau, amp=1.0); self.me.vertices.foreach_set('co', W.ravel()); self.W = W
        x = self.rest['V'][:, 0]
        glow, lit = float(d.get('glow', 0.0)), float(d.get('lit', 1.0))
        # lit: the share of the body (from the head, x +11 .. -12) the moon's light has reached; a soft 8 m edge
        edge = 11.0 - lit * 23.0
        gv = glow * np.clip((x - edge) / 8.0 + 0.5, 0.0, 1.0) ** 2.5   # (the glow saturates fast: a long, low toe)
        wl.set_glow(self.me, gv, np.zeros_like(gv), np.ones_like(gv))
        self.me.update()
        p, fw, lf, upv = path.frame(tau)
        g = float(np.mean(np.minimum(gv, 1.0)))
        xc = 0.5 * (11.0 + max(edge, -12.0))               # the light sits in the lit part of the body
        self.light.location = Vector(tuple(p + fw * (xc - 1.5) - 3.0 * upv))
        self.light.data.energy = self.lk['core_light'] * g
        return g


def petals_for(s, c, f, lens, res, lk, n_far, whale_p, whale_W=None):
    """the snow of the animatic's cloud (more of it: the clay had few big flakes) and its near bokeh petals"""
    pe = s.get('petals')
    if not pe:
        return None
    off = np.asarray(pe.get('off', (0.0, 0.0, 0.0)), float)
    P = cloud(pe['c'], pe['r'] * 1.4, n_far, 11, pe.get('hole'), pe.get('flat', 1.0)) + off
    Pn = near(c, f, int(pe['near'] * lk.get('near_k', 1.0)), 12, 1.5, 9.0) + off * 0.3 if pe.get('near') else np.zeros((0, 3))
    obs = []
    for nm, Q, seed in (('PetalsFar', P, 7), ('PetalsNear', Pn, 8)):
        if not len(Q):
            obs.append(None); continue
        g = np.random.default_rng(seed)
        N = g.normal(size=(len(Q), 3)); N /= np.linalg.norm(N, axis=1, keepdims=True)
        T = np.cross(N, g.normal(size=(len(Q), 3))); T /= np.linalg.norm(T, axis=1, keepdims=True)
        D = Q - c; fz = D @ f
        r_ = unit(np.cross(f, UP)); u_ = np.cross(r_, f)
        keep = (fz > 0.3) & (np.abs(D @ r_) < fz * 18.0 / lens * 1.15 + 0.3) & (np.abs(D @ u_) < fz * 10.2 / lens * 1.15 + 0.3)
        # none over the whale's body in front of it (the board's rule: near petals never sit on the whale)
        # its body's outline as directions from the lens; a petal nearer than the whale whose (defocused) disc
        # would touch that outline is left out
        if whale_W is not None:
            Wd = whale_W[::max(1, len(whale_W) // 1500)] - c; dwn = float(np.median(np.linalg.norm(Wd, axis=1)))
            Wd /= np.linalg.norm(Wd, axis=1, keepdims=True)
            Dn = D / np.maximum(np.linalg.norm(D, axis=1, keepdims=True), 1e-6)
            near_ = np.linalg.norm(D, axis=1) < dwn - 12.0
            if near_.any():
                idx = np.nonzero(near_)[0]
                cosmax = (Dn[idx] @ Wd.T).max(1)
                # the margin: the petal's own size plus its blur (wider the nearer it is)
                # (blur radius ~ the aperture's radius over the distance, for a lens focused far behind it)
                ap_r = lens / 1000.0 / max(float(lk.get('fstop_now', 2.0)), 0.5) / 2.0
                marg = np.radians(0.5) + (0.03 + ap_r) / np.linalg.norm(D[idx], axis=1)
                over = np.arccos(np.clip(cosmax, -1, 1)) < marg
                keep[idx[over]] = False
        # the far snow shows where light falls on it - in the moon's column or the whale's light - and is not
        # drawn where nothing lights it (unlit, it was black specks: dirt on the frame)
        if nm == 'PetalsFar':
            A = np.asarray(av.bb.FOOT, float); dax = np.linalg.norm(np.cross(Q - A, MOON_DIR), axis=1)
            dwh = np.linalg.norm(Q - np.asarray(whale_p, float), axis=1) if whale_p is not None else np.full(len(Q), 1e9)
            keep &= ((dax < lk.get('shaft_r', 14.0)) & (dwh < 45.0)) | (dwh < lk.get('whale_reach', 26.0))
        Q, N, T, fz = Q[keep], N[keep], T[keep], fz[keep]
        size = lk['petal_size'] * g.uniform(0.8, 1.25, len(Q))
        # gate D2's plan: far snow ends where a petal is under a pixel - past that it is the haze, not points
        px = size * lens / 36.0 * res / np.maximum(fz, 1e-3)
        if nm == 'PetalsFar':
            k_ = px >= lk.get('far_min_px', 1.0); Q, N, T, fz, size, px = Q[k_], N[k_], T[k_], fz[k_], size[k_], px[k_]
        size, alpha = pm.pixel_floor(size, fz, lens, res, lk['petal_floor_px'])
        fg = np.full(len(Q), 0.35)          # let go a while ago: the fruit's faint glow, fading (flower.md)
        obs.append(pm.build_petals(nm, Q, N, T, size, np.zeros(len(Q)), alpha=alpha, fglow=fg))
    # the near petals are between the lens and the lit column: the column's bright air lights them from behind
    # (EEVEE's volumes light nothing), so an area light behind them, facing the lens, stands in for it - linked
    # to the near petals only (like world_v16's BeamBounce / LakeGlint stand-ins)
    if obs[1] is not None and lk.get('near_fill', 0) > 0:
        ld = bpy.data.lights.new('NearFill', 'AREA'); ld.shape = 'DISK'; ld.size = 14.0; ld.energy = lk['near_fill']
        ld.color = lk.get('moon_color', (0.70, 0.80, 1.0))
        try:
            ld.volume_factor = 0.0          # it lights the petals, not the air
        except Exception:
            pass
        lo = bpy.data.objects.new('NearFill', ld); bpy.context.scene.collection.objects.link(lo)
        lo.location = tuple(c + f * 14.0); lo.rotation_mode = 'QUATERNION'
        lo.rotation_quaternion = Vector(tuple(-f)).to_track_quat('-Z', 'Z')
        rc_ = bpy.data.collections.new('NearFillRecv'); rc_.objects.link(obs[1])
        lo.light_linking.receiver_collection = rc_
        obs.append(lo)
    return [o for o in obs if o is not None]


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--cuts', default='C5,C8a'); ap.add_argument('--res', type=int, default=1920)
    ap.add_argument('--samples', type=int, default=64); ap.add_argument('--set', nargs='*', default=[])
    a = ap.parse_args(argv); a.out.mkdir(parents=True, exist_ok=True)
    lk = dict(LOOK)
    for kv in a.set:
        k, v = kv.split('=')
        try:
            lk[k] = json.loads(v)
        except ValueError:
            lk[k] = v
    cuts = a.cuts.split(',')
    if len(cuts) == 1:                      # a cut's own world look (built once, so one cut a process)
        for k, v in MOMENTS[cuts[0]].get('world', {}).items():
            lk.setdefault(k, v) if k in [kv.split('=')[0] for kv in a.set] else lk.__setitem__(k, v)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    wv.setup_eevee(a.samples, a.res); wv.build(lk); rv.add_glare(sc, lk['glare'])
    whale = Whale(lk)
    import moon_v16
    moon = moon_v16.Moon(lk)
    for nm in ('MoonDisc', 'MoonHalo'):
        if bpy.data.objects.get(nm) is not None:
            bpy.data.objects[nm].hide_render = True
    cd = bpy.data.cameras.new('Cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36.0; cd.clip_start = 0.02; cd.clip_end = 5000
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    pet = None
    for name in cuts:
        m = MOMENTS[name]; s = av.state(name, float(lk.get('u_' + name, m['u'])))
        c = np.asarray(s['cam'], float); f = unit(s['f']); r = unit(np.cross(f, UP)); u = np.cross(r, f)
        # the camera on the real ground where the clay's ground was its stand-in
        gz = float(wv.terrain_z(c[0], c[1]))
        if c[2] < gz + 0.4:
            c[2] = gz + (c[2] - float(av.bb.w.ground_z(c[0], c[1])))
        cam.matrix_world = Matrix(((r[0], u[0], -f[0], c[0]), (r[1], u[1], -f[1], c[1]), (r[2], u[2], -f[2], c[2]), (0, 0, 0, 1)))
        cd.lens = s['lens']
        moon.place(c)
        wd = s.get('whale')
        if wd is not None and m.get('tilt'):
            a_, b_ = m['tilt']; side = unit(np.cross(np.asarray(wd['f'], float), UP))
            wd['f'] = tuple(unit(np.asarray(wd['f'], float) * math.cos(math.radians(a_)) + side * math.sin(math.radians(a_))))
            wd['bank'] = b_
        whale.place(wd)
        lp = s.get('lamp'); lo_ = bpy.data.objects.get('ShaftLampL')
        if lp:
            if lo_ is None:
                lo_ = bpy.data.objects.new('ShaftLampL', bpy.data.lights.new('ShaftLampL', 'POINT')); sc.collection.objects.link(lo_)
                lo_.data.shadow_soft_size = 6.0; lo_.data.color = lk.get('moon_color', (0.70, 0.80, 1.0))
            lo_.location = tuple(lp[0]); lo_.data.energy = float(lp[1]) * m.get('lamp_k', 1.0)
        elif lo_ is not None:
            lo_.data.energy = 0.0
        for o in (pet or []):
            bpy.data.objects.remove(o, do_unlink=True)
        lk['fstop_now'] = m.get('fstop', 0.0) or 8.0
        pet = petals_for(s, c, f, s['lens'], a.res, lk, m.get('n_far', 30000), wd['p'] if wd else None,
                         whale.W if wd else None)
        fs = m.get('fstop', 0.0)
        cd.dof.use_dof = fs > 0
        if fs > 0:
            cd.dof.aperture_fstop = fs; cd.dof.focus_distance = float(s.get('focus') or np.linalg.norm(np.asarray(wd['p']) - c))
        sc.view_settings.exposure = float(lk.get('exposure', wv.LOOK_W['exposure']))
        sc.render.filepath = str(a.out / f'{name}.png')
        bpy.ops.render.render(write_still=True)
        print('look', name, flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
