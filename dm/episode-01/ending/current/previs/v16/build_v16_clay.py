"""v16 clay animatic (stage 1 of the 200-point plan): the whole film's timing and cameras in grey clay.

Cameras and cut times from v16_cuts.py, the whale from the one route (v15_route, posed per frame - no deformation
yet), the world and clay layers from ../v15-script/build_v15_clay.py. Petals and flowers are only stand-ins for
where and when they are (the look comes later).

  blender -b --factory-startup --python build_v16_clay.py -- --out <dir> [--res 640] [--fps 12] [--only S3,S5]
  -> <out>/<cut>/<####>.png (frame index at --fps inside the cut)
"""
import bpy, math, sys, argparse
from pathlib import Path
import numpy as np
from mathutils import Matrix

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parent / 'v15-script'))
import v16_cuts as vc            # noqa: E402
import build_v15_clay as b15     # noqa: E402
from build_v15_clay import rc, w, unit, UP   # noqa: E402
from v16_route import PATH, bloom_time       # noqa: E402  (the one route)

SNOW_T0 = 88.0


class RigWhale(b15.Whale):
    """the clay whale with the v16 spine rig: the body follows its own path and bends (world vertices per frame)"""
    def __init__(self):
        super().__init__()
        from whale_rig_v16 import SpineRig
        me = self.ob.data; n = len(me.vertices)
        V0 = np.empty(n * 3); me.vertices.foreach_get('co', V0)
        self.rig = SpineRig(PATH, V0.reshape(-1, 3))

    def pose_t(self, t, glow=0.0):
        super().pose_t(t, glow)
        self.ob.matrix_world = Matrix.Identity(4)
        W = self.rig.pose(float(t), amp=1.0)
        self.ob.data.vertices.foreach_set('co', W.ravel()); self.ob.data.update()


def petal_cloud(t, cam, f):
    """stand-in petals: none before the field lets go; then the colony's snow over the field, rising and drifting
    NNE; around the whale from the C8 turn on; the tunnel up to the opening; falling snow at the end"""
    if t is None:                                             # S12: falling snow over the lake
        return b15.cloud((-15, -40, 14), 34, 2600, 11, None, 0.6)
    if t < SNOW_T0:
        return np.zeros((0, 3))
    k = min(1.0, (t - SNOW_T0) / 6.0)
    pts = [b15.cloud((50, -30, 4 + 6 * k), 26 + 10 * k, int(2500 * k) + 1, 11, None, 0.5)]
    if t > 96:
        p, fw, l, u = vc.vr.frame(t)
        pts.append(b15.cloud(tuple(p - fw * 15), 30, 3500, 12, None, 1.0))
    if t > 135:
        hole = (PATH.pos(141.0), PATH.pos(160.0), 6.0)
        pts.append(b15.cloud(tuple(PATH.pos(min(t, 150.0) - 6.0)), 30, 3000, 13, hole, 1.0))
    return np.vstack(pts)


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--res', type=int, default=640); ap.add_argument('--fps', type=int, default=12)
    ap.add_argument('--only', default=''); ap.add_argument('--samples', type=int, default=12)
    ap.add_argument('--rig', action='store_true', help='v16 spine rig on the whale')
    ap.add_argument('--every', type=float, default=0.0, help='stills only: one frame every N seconds')
    a = ap.parse_args(argv)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    b15.build_world(); whale = RigWhale() if a.rig else b15.Whale()
    try:
        sc.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        sc.render.engine = 'BLENDER_EEVEE_NEXT'
    rc.try_set(sc.eevee, taa_render_samples=a.samples, volumetric_end=700.0, volumetric_tile_size='8',
               use_volumetric_shadows=True, shadow_pool_size='512')
    sc.render.resolution_x = a.res; sc.render.resolution_y = a.res * 9 // 16
    rc.try_set(sc.view_settings, view_transform='AgX', exposure=0.8)
    cd = bpy.data.cameras.new('Cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36.0; cd.clip_start = 0.02; cd.clip_end = 3000
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    petals = b15.Layer('Petals', 0.85, 0.35)
    heads = b15.Layer('FlowerHeads', 0.9, 0.2); buds = b15.Layer('Buds', 0.18, 0.0)
    fp = b15.field_points()
    # the moon disc, placed once (it is part of the world now)
    Q = vc.MOON_P; moon_r = 255.0 * 0.04
    gb = next(nd for nd in bpy.data.materials['ClayGround'].node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    for name, (s0, s1, t0, beat, camf) in vc.CUTS.items():
        if a.only and name not in a.only.split(','):
            continue
        od = a.out / name; od.mkdir(parents=True, exist_ok=True)
        step = a.every if a.every > 0 else 1.0 / a.fps
        n = int(round((s1 - s0) / step))
        moon = None
        for i in range(n):
            ft = i * step; t = (t0 + ft) if t0 is not None else ft
            c, f, lens = camf(t); c = np.asarray(c, float); f = unit(f); r = unit(np.cross(f, UP)); u = np.cross(r, f)
            cam.matrix_world = Matrix(((r[0], u[0], -f[0], c[0]), (r[1], u[1], -f[1], c[1]), (r[2], u[2], -f[2], c[2]), (0, 0, 0, 1)))
            cd.lens = lens
            if t0 is None:
                whale.pose(None)
            else:
                g = float(vc.smooth((t - 60.5) / 4.0))
                if t > 150.0:
                    g *= 1.0 - float(vc.smooth((t - 154.0) / 4.0))
                whale.pose_t(t, g)
                if t > 157.0:
                    whale.pose(None)
            petals.set(petal_cloud(t if t0 is not None else None, c, f), 0.22, r, u)
            near_field = np.linalg.norm(c[:2] - np.array([46.0, -40.0])) < 40.0
            gb.inputs['Base Color'].default_value = (0.09, 0.09, 0.09, 1) if near_field else (0.22, 0.22, 0.22, 1)
            if t0 is not None and 70.0 < t < 100.0 and near_field:
                q = fp[np.linalg.norm(fp - c, axis=1) > 0.4]; bt = bloom_time(q); op = bt <= t
                heads.set(q[op] + [0, 0, 0.09], 0.06, r, u); buds.set(q[~op] + [0, 0, 0.06], 0.03, r, u)
            else:
                heads.set([], 0.1, r, u); buds.set([], 0.1, r, u)
            if name == 'S7':
                st = 'in' if t < 84.0 else ('mid' if t < 89.0 else 'out')
                b15.build_flower(vc.HERO_HEAD, st)
            else:
                b15.build_flower(None, None)
            if moon is None:
                dvec = unit(Q - c); ex = unit(np.cross(dvec, UP)); ey = np.cross(ex, dvec); n_ = 32
                V = [tuple(Q)] + [tuple(Q + moon_r * (math.cos(a_) * ex + math.sin(a_) * ey)) for a_ in np.linspace(0, 2 * np.pi, n_, endpoint=False)]
                moon = rc.mesh_obj('MoonDisc', V, [(0, k + 1, (k + 1) % n_ + 1) for k in range(n_)], b15.clay('MoonMat', 1.0, emit=6.0))
            sc.render.filepath = str(od / f'{i:04d}.png')
            bpy.ops.render.render(write_still=True)
        if moon is not None:
            bpy.data.objects.remove(moon, do_unlink=True)
        print('rendered', name, n, flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
