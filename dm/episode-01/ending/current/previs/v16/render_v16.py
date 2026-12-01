"""v16 shot renderer (200-point plan, stages 5-7): one scene for the whole film, every cut from v16_cuts.

What is in the scene and where it comes from (one source each - no per-cut patches):
  world     world_v16.build            terrain, boulders, wall, canopy + slot, lake, sky + moon, air + beam dust
  whale     the hero glb (v21), posed by whale_rig_v16.SpineRig on the one route, whale_look_v16 material;
            its glow follows the film (dark until the moon touches it, path t 60.5), the gold wave runs head ->
            tail after each stroke while it glows, its core light lights the world
  petals    petals_v16.PetalSim (one air, the whale's wake), real petal shapes at their real size
  flowers   flowers_v16.Field: the FL-01 Crowd V3 colony as a carpet (closed / opening / open / partial / spent
            from the same bloom and release times the petals use; the light opens them with a flare)
  hero      hero_v16.Hero in S7: the Hero V5 S1 flower opening, its petals letting go (the first climbs to the whale)
  camera    v16_cuts (position, aim, lens); focus on the whale

  blender -b --factory-startup --python render_v16.py -- --out <dir> --cuts S5,S8 [--res 1280] [--samples 32]
          [--fps 24] [--every 1] [--frames 0:48] [--no-petals] [--no-flowers] [--set k=v ...]
  -> <out>/<cut>/####.png  (frame index at --fps inside the cut)
"""
import bpy, sys, math, argparse, json, time
from pathlib import Path
import numpy as np
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
PROD = HERE.parent.parent / 'production-v15'
for p_ in (HERE, PROD / 'blender', PROD / 'bridge'):
    sys.path.insert(0, str(p_))
import v16_cuts as vc                 # noqa: E402
import world_v16 as wv                # noqa: E402
import whale_look_v16 as wl           # noqa: E402
from whale_rig_v16 import SpineRig    # noqa: E402
from lookdev_whale_v16 import add_glare, GLB, unit, UP   # noqa: E402
import v15_fx as fx                   # noqa: E402

PATH = vc.vr.PATH


def _rev():
    import subprocess
    try:
        r = subprocess.run(['git', '-C', str(HERE), 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
        d = subprocess.run(['git', '-C', str(HERE), 'status', '--porcelain', '--', '.'], capture_output=True, text=True).stdout.strip()
        return r + ('+dirty' if d else '')
    except OSError:
        return 'unknown'


REV = _rev()
CONTACT = 60.5
PULSES = fx.stroke_pulses(55.0, float(PATH.tau_end))      # it swims all the way home

LOOK = dict(
    mblur=0.5,                 # shutter (share of a frame; 0 = off) - mblur_v16
    core_light=1.2e4, petal_size=0.035, petal_floor_px=1.6, fstop=0.0, glare=0.6,
    gold_w=2.6, gold_dur=1.8,
    home=(176.0, 8.0),        # S12: inside the moon's disc from ~180 (from C11), gone by ~184        # path t, s: going home - through the opening into the moon's disc, head first, the body
    home_glow=2.5,             # brightens to the moon's light (x home_glow) and goes into it (pv_alpha -> 0)
)
CUT_LOOK = {          # per cut (every cut has an entry, even an empty one - check_v16: a key lost in a comment shows): depth of field (the lens and the subject distance decide it); focus: a fixed focus
                      # distance in m where the subject is not the whale (S6: the flowers the light reaches)
    'S1': dict(), 'S4': dict(), 'S5': dict(),
    'S2': dict(exposure=1.25, glint=0.35), 'S3': dict(exposure=1.25, glint=1.0),   # gate C2 16-s3b: the approach was black;
                      # glint: the lake's band of far light (world_v16 LakeGlint) the dark whale reads against - 16-glint: at
                      # full strength it blew S2 white, so it is a share per cut and off where the lake is not the stage;
                      # 16-glint2: a mirror shows a light at its full radiance - a hard white slab - so it is faint, and
                      # neither faint nor rough helped (16-glint3, glint4): the lake no longer sees it (world_v16)
    'S6': dict(fstop=4.0, focus=1.4),
    'S7': dict(fstop=2.8, focus='hero', mblur=0.0, exp_ramp=(90.5, 93.0, 0.7)),
                      # S7 mblur off: gate D, the colony's petals rising past a lens 0.3 m from the flower drew vertical
                      # smears over the frame; exp_ramp (path t0, t1, stops): gate D, once the whale's light has gone the
                      # bare flower sank to black - the eye opens to it as the shot holds
    'S8': dict(fstop=2.8), 'S9': dict(fstop=2.8),
    'S10': dict(fstop=2.0, petal_floor_px=3.5),   # gate D: at f/4 the far snow up the tunnel was pin-sharp points on
                      # black - stars; d2s: at f/2 the far plumes still were (a sub-pixel petal drawn at 1.6 px is a
                      # point): drawn wider and fainter, the same light spreads into the haze far snow is
    'S11': dict(fstop=2.8),
    'S12': dict(fstop=2.8),  # the whale far up the beam, the moon at infinity: both inside the 85 mm's depth
    'S13': dict(fstop=2.8, focus=7.0),       # the near snow soft, so it reads as snow and not as stars
}


def _lag(t, x):
    """s after the head that the light reaches rest x: the body slides into it at the whale's own speed"""
    return (11.0 - np.asarray(x, float)) / max(float(np.linalg.norm(PATH.vel(t))), 1.0)


def glow_at(t, x=None, lk=LOOK):
    """the whale's light, per vertex (x: rest x, head +11 .. flukes -12; None = the head). The moon's light touches
    the head at CONTACT and runs back over the body at the whale's speed - it swims into it; going home it
    brightens to the moon's light the same way, head first. It never fades: it goes into the moon (check_v16)."""
    x = 11.0 if x is None else np.asarray(x, float)
    lag = _lag(t, x)
    g = np.clip((t - CONTACT - lag) / 3.0, 0.0, 1.0); g = g * g * (3 - 2 * g)
    h0, hd = lk['home']; u = np.clip((t - h0 - lag) / hd, 0.0, 1.0); u = u * u * (3 - 2 * u)
    g = g * (1.0 + (lk['home_glow'] - 1.0) * u)
    return float(g) if np.ndim(g) == 0 else g


def home_alpha(t, x, lk=LOOK):
    """the body going into the moon's light: head first, in the second half of the brightening"""
    h0, hd = lk['home']; lag = _lag(t, x)
    u = np.clip((t - h0 - 0.5 * hd - lag) / (0.5 * hd), 0.0, 1.0)
    return 1.0 - u * u * (3 - 2 * u)


def gold_at(x, t, lk):
    """the gold wave: after each stroke's pulse a band runs from the head (x 11) to the flukes (x -12)"""
    h = np.zeros_like(x)
    for tp in PULSES[(PULSES <= t) & (PULSES > t - lk['gold_dur'])]:
        u = (t - tp) / lk['gold_dur']
        xw = 11.0 - 23.0 * u
        h = np.maximum(h, np.exp(-((x - xw) / lk['gold_w']) ** 2) * math.sin(math.pi * u) ** 0.5)
    return h


class Whale:
    def __init__(self, lk):
        bpy.ops.import_scene.gltf(filepath=str(GLB))
        self.ob = [o for o in bpy.context.selected_objects if o.type == 'MESH'][0]; self.ob.matrix_world = Matrix.Identity(4)
        self.me = self.ob.data; self.rest = wl.bake_rest_attrs(self.me)
        for m in self.me.materials:
            b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            if 'Eye' in m.name:
                b.inputs['Emission Strength'].default_value = 0.0
                at = m.node_tree.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'pv_alpha'
                m.node_tree.links.new(at.outputs['Fac'], b.inputs['Alpha'])
            else:
                wl.build_material(m, lk)
        self.rig = SpineRig(PATH, self.rest['V'])
        ld = bpy.data.lights.new('WhaleCore', 'POINT'); ld.color = (1.0, 0.80, 0.74); ld.shadow_soft_size = 4.0
        self.light = bpy.data.objects.new('WhaleCore', ld); bpy.context.scene.collection.objects.link(self.light)
        self.lk = lk

    def update(self, t):
        x = self.rest['V'][:, 0]
        if t is None or t > PATH.tau_end or (t > self.lk['home'][0] and home_alpha(t, x, self.lk).max() <= 0.0):
            self.ob.hide_render = True; self.light.data.energy = 0.0; return 0.0
        self.ob.hide_render = False
        W = self.rig.pose(t, amp=1.0); self.me.vertices.foreach_set('co', W.ravel()); self.W = W
        gv = glow_at(t, x, self.lk); av = home_alpha(t, x, self.lk)
        wl.set_glow(self.me, gv, gold_at(x, t, self.lk) * np.minimum(gv, 1.0), av)
        g = float(np.mean(np.minimum(gv, 1.0) * av))        # how much of the body is lit (its light on the petals, the air)
        self.me.update()
        p, fw, lf, upv = PATH.frame(t)
        self.light.location = Vector(tuple(p - 3.0 * upv)); self.light.data.energy = self.lk['core_light'] * g
        return g


class Petals:
    def __init__(self, lk):
        from petals_v16 import PetalSim
        import petal_mesh_v16 as pm
        self.pm = pm; self.sim = PetalSim(); self.ob = None; self.rings = None; self.lk = lk; self.res = 1280
        self.cache = None; self.loaded = False

    # checkpoints: the simulation runs from t 80 in every process (S10 waited ~30 min for it); its state every 10 s
    # of path time is kept under the renders' _petal_cache/<hash of the code it depends on>/ and a later process
    # starts from the nearest one. Any change to that code is a new hash - a stale state cannot be picked up.
    def set_cache(self, root):
        import hashlib
        fs = [HERE / f for f in ('petals_v16.py', 'colony_v16.py', 'v16_route.py', 'world_v16.py')] + \
             [HERE.parent / 'v15-script' / 'v15_route.py', HERE.parent / 'v14-director-rebuild' / 'v14_world.py']
        key = hashlib.sha1(b''.join(f.read_bytes() for f in fs if f.exists())).hexdigest()[:12]
        self.cache = Path(root) / '_petal_cache' / key; self.cache.mkdir(parents=True, exist_ok=True)

    def _advance(self, t):
        import pickle, os
        if self.cache is None:
            self.sim.advance_to(t, log=True); return
        if not self.loaded:
            self.loaded = True
            ck = sorted((float(f.stem), f) for f in self.cache.glob('*.pkl') if float(f.stem) <= t)
            if ck and ck[-1][0] > self.sim.t:
                with open(ck[-1][1], 'rb') as fh:
                    self.sim = pickle.load(fh)
                print(f'  petals: from checkpoint t={self.sim.t:.2f}', flush=True)
        while self.sim.t < t - 1e-9:
            nxt = min(t, (math.floor(self.sim.t / 10.0 + 1e-6) + 1) * 10.0)
            self.sim.advance_to(nxt, log=True)
            if nxt % 10.0 == 0 and not (self.cache / f'{nxt:.1f}.pkl').exists():
                tmp = self.cache / f'{nxt:.1f}.{os.getpid()}.tmp'
                try:
                    with open(tmp, 'wb') as fh:
                        pickle.dump(self.sim, fh, protocol=pickle.HIGHEST_PROTOCOL)
                    os.replace(tmp, self.cache / f'{nxt:.1f}.pkl')
                except Exception as ex:                 # a checkpoint is a saving, never a reason to stop
                    print('  petals: no checkpoint -', ex, flush=True); self.cache = None; break
        if self.sim.t < t - 1e-9:
            self.sim.advance_to(t, log=True)

    def update(self, t, cam_p, cam_f, lens, g):
        if t is None or t < 80.0:
            for o in (self.ob, self.rings):
                if o is not None:
                    o.hide_render = True
            return
        self._advance(t)
        S = self.sim; i = np.nonzero(S.alive)[0]
        D = S.pos[i] - cam_p; fz = D @ cam_f; r_ = unit(np.cross(cam_f, UP)); u_ = np.cross(r_, cam_f)
        keep = (fz > 0.05) & (fz < 400.0) & (np.abs(D @ r_) < fz * 18.0 / lens * 1.1 + 0.2) & (np.abs(D @ u_) < fz * 10.2 / lens * 1.1 + 0.2)
        i = i[keep]
        size, alpha = self.pm.pixel_floor(S.size[i] * self.lk['petal_size'], fz[keep], lens, self.res, self.lk['petal_floor_px'])
        from petals_v16 import ring_shell, RING
        lit = self.pm.whale_lit(S.pos[i], PATH.pos(t), g) + ring_shell(S.pos[i], t)[0] * RING['glint'] * g
        args = (S.pos[i], S.nrm[i], S.tan[i], size, lit)
        fg = self.pm.fruit_glow(S.t_rel[i], t)
        self.ob = (self.pm.build_petals('Petals', *args, alpha=alpha, fglow=fg) if self.ob is None
                   else self.pm.update_petals(self.ob, *args, alpha=alpha, fglow=fg))
        self.ob.hide_render = False
        # rings on the lake where petals came down (S12)
        from petals_v16 import ring_events
        import rings_v16
        xy, tl = ring_events(S)
        if len(tl) or self.rings is not None:
            self.rings = rings_v16.update_rings(self.rings, xy, tl, t, cam_p, cam_f, lens, res=self.res)


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--cuts', required=True); ap.add_argument('--res', type=int, default=1280)
    ap.add_argument('--samples', type=int, default=32); ap.add_argument('--fps', type=int, default=24)
    ap.add_argument('--every', type=int, default=1); ap.add_argument('--frames', default='')
    ap.add_argument('--no-petals', action='store_true'); ap.add_argument('--no-flowers', action='store_true')
    ap.add_argument('--set', nargs='*', default=[])
    a = ap.parse_args(argv)
    lk = dict(LOOK)
    for kv in a.set:
        k, v = kv.split('=')
        try:
            lk[k] = json.loads(v)
        except ValueError:
            lk[k] = v
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; t_build = time.time()
    wv.setup_eevee(a.samples, a.res)
    wv.build(lk)
    add_glare(sc, lk['glare'])
    import lens_drop_v16
    drop = lens_drop_v16.LensDrop(sc)
    import mblur_v16
    mb = mblur_v16.MotionBlur(sc, float(lk['mblur']))
    whale = Whale(lk)
    import moon_v16                    # the one moon, at infinity on the beam (gate D root 3): the old disc goes
    moon = moon_v16.Moon(lk)
    for nm in ('MoonDisc', 'MoonHalo'):
        if bpy.data.objects.get(nm) is not None:
            bpy.data.objects[nm].hide_render = True
    petals = None if a.no_petals else Petals(lk)
    if petals is not None:
        petals.res = a.res; petals.set_cache(a.out.parent)
    cd = bpy.data.cameras.new('Cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36.0; cd.clip_start = 0.02; cd.clip_end = 5000
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    flowers = None; hero = None; wake = None; wake_ob = None; drip_ob = None; spray = None
    print(f'built in {time.time() - t_build:.0f}s', flush=True)
    cuts = [c for c in vc.CUTS if c in a.cuts.split(',')]
    cuts.sort(key=lambda c: vc.CUTS[c][0])
    for name in cuts:
        s0, s1, t0, beat, camf = vc.CUTS[name]
        clk = dict(lk); clk.update(CUT_LOOK.get(name, {}))
        sc.view_settings.exposure = float(clk.get("exposure", wv.LOOK_W["exposure"] if hasattr(wv, "LOOK_W") else 0.35))   # a cut may open up (a night shot's stop)
        mb.set(float(clk.get('mblur', lk['mblur'])))
        if petals is not None:
            petals.lk = clk                         # a cut's petal look (S10: the far snow's pixel floor)
        gl = bpy.data.objects.get('LakeGlint')
        if gl is not None:
            gl.data.energy = wv.LOOK_W.get('lake_glint', 0.0) * float(clk.get('glint', 0.0)); gl.hide_render = gl.data.energy <= 0
        wm = bpy.data.materials.get('WaterV16')
        if wm is not None:
            for nd in wm.node_tree.nodes:
                if nd.type == 'BSDF_PRINCIPLED':
                    nd.inputs['Roughness'].default_value = float(clk.get('water_rough', 0.025))
        od = a.out / name; od.mkdir(parents=True, exist_ok=True)
        n = int(round((s1 - s0) * a.fps)); ks = list(range(0, n, a.every))
        if a.frames:
            f0, f1 = (int(x) for x in a.frames.split(':')); ks = [k for k in ks if f0 <= k < f1]
        for k in ks:
            ft = k / a.fps; t = (t0 + ft) if t0 is not None else None
            if clk.get('exp_ramp') and t is not None:
                ra, rb, rd = clk['exp_ramp']
                sc.view_settings.exposure = float(clk.get('exposure', wv.LOOK_W['exposure'])) + rd * float(vc.smooth((t - ra) / (rb - ra)))
            c, f, lens = camf(t if t is not None else ft); c = np.asarray(c, float); f = unit(f)
            r = unit(np.cross(f, UP)); u = np.cross(r, f)
            cam.matrix_world = Matrix(((r[0], u[0], -f[0], c[0]), (r[1], u[1], -f[1], c[1]), (r[2], u[2], -f[2], c[2]), (0, 0, 0, 1)))
            cd.lens = lens
            moon.place(c)
            g = whale.update(t)
            if flowers is None and not a.no_flowers:
                import flowers_v16
                flowers = flowers_v16.Field(lk)
            if flowers is not None:
                if k == ks[0]:
                    flowers.set_camera(c)
                flowers.update(t)
            if petals is not None:
                petals.update(t, c, f, lens, g)
            if name == 'S7':
                if hero is None:
                    import hero_v16
                    hero = hero_v16.Hero(c)
                hero.coll.hide_render = False
                hero.update(t)
            elif hero is not None:
                hero.coll.hide_render = True
            if clk.get('fstop', 0) > 0 and t is not None and (not whale.ob.hide_render or clk.get('focus')):
                cd.dof.use_dof = True; cd.dof.aperture_fstop = clk['fstop']
                fd_w = float(np.linalg.norm(PATH.pos(t) - c))
                if clk.get('focus') == 'hero':      # S7: the flower, the petal it follows, then the whale
                    fd = vc.focus_s7(t, c)
                else:
                    fd = float(clk.get('focus') or fd_w)
                cd.dof.focus_distance = fd
            else:
                cd.dof.use_dof = False
            drop.update(t, name, sc.render.resolution_x, sc.render.resolution_y)
            # motion blur: key the camera and the whale one frame either side (after everything that sets the frame)
            dtf = 1.0 / a.fps
            def _M(tt):
                cc, ff, _ = camf(tt); cc = np.asarray(cc, float); ff = unit(ff); rr = unit(np.cross(ff, UP)); uu = np.cross(rr, ff)
                return Matrix(((rr[0], uu[0], -ff[0], cc[0]), (rr[1], uu[1], -ff[1], cc[1]), (rr[2], uu[2], -ff[2], cc[2]), (0, 0, 0, 1)))
            tc_ = t if t is not None else ft
            mb.camera(cam, _M(tc_ - dtf), cam.matrix_world.copy(), _M(tc_ + dtf))
            if t is not None and not whale.ob.hide_render and mb.on:
                mb.mesh(whale.ob, whale.rig.pose(t - dtf, amp=1.0), whale.W, whale.rig.pose(t + dtf, amp=1.0))
            # S1-S3: the rings the whale's back leaves under the surface; the water off its body (spray_v16)
            if t is not None and t < 56.0:
                import rings_v16
                if wake is None:
                    import spray_v16
                    wake = rings_v16.whale_ring_events(PATH.pos); spray = spray_v16.Spray(whale.rig)
                spray.update(t)
                wake_ob = rings_v16.update_rings(wake_ob, wake[0], wake[1], t, c, f, lens, rings_v16.WAKE, 'WakeRings', res=a.res)
                # the drips' rings: only a few (render 16-s23spray: every drop's ring, seen edge-on at eye level, ran
                # together into one bright line on the water)
                sxy, stt = spray.ring_events(keep=0.04)
                if len(stt):
                    drip_ob = rings_v16.update_rings(drip_ob, sxy, stt, t, c, f, lens, None, 'DripRings', res=a.res)
            else:
                for o in (wake_ob, drip_ob, getattr(spray, 'ob', None)):
                    if o is not None:
                        o.hide_render = True
            sc.render.filepath = str(od / f'{k:04d}.png')
            t1 = time.time()
            bpy.ops.render.render(write_still=True)
            with open(od / '_stamps.jsonl', 'a', encoding='utf-8') as fh:     # check_v16 / assemble_v16: one version a cut
                fh.write(json.dumps(dict(k=k, rev=REV, res=a.res, samples=a.samples, set=a.set)) + '\n')
            print(f'{name} {k} t={t} {time.time() - t1:.1f}s', flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
