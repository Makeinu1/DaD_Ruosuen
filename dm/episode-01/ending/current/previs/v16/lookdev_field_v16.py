"""v16 field lookdev: the world + the whale + the flower carpet (+ optional petals) from a free camera, at chosen
path times - to judge the colony up close (the light opening it) before it goes into a cut.

  blender -b --factory-startup --python lookdev_field_v16.py -- --out <dir> --cam 46,-44,0.35 --aim 38,-70,4
          --lens 20 --times 78,81,84,90 [--res 960] [--samples 24] [--fstop 0] [--focus 0] [--petals] [--set k=v]
  -> <out>/field_<t>.png
"""
import bpy, sys, argparse, json
from pathlib import Path
import numpy as np
from mathutils import Matrix

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import render_v16 as rv            # noqa: E402
import world_v16 as wv             # noqa: E402
import flowers_v16                 # noqa: E402
from lookdev_whale_v16 import add_glare, unit, UP   # noqa: E402


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--cam', required=True); ap.add_argument('--aim', required=True); ap.add_argument('--lens', type=float, default=20.0)
    ap.add_argument('--times', required=True); ap.add_argument('--res', type=int, default=960); ap.add_argument('--samples', type=int, default=24)
    ap.add_argument('--fstop', type=float, default=0.0); ap.add_argument('--focus', type=float, default=0.0)
    ap.add_argument('--petals', action='store_true'); ap.add_argument('--set', nargs='*', default=[])
    a = ap.parse_args(argv); a.out.mkdir(parents=True, exist_ok=True)
    lk = dict(rv.LOOK)
    for kv in a.set:
        k, v = kv.split('='); lk[k] = json.loads(v)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    wv.setup_eevee(a.samples, a.res); wv.build(lk); add_glare(sc, lk['glare'])
    whale = rv.Whale(lk)
    cx, cy, ch = (float(v) for v in a.cam.split(','))
    c = np.array([cx, cy, wv.terrain_z(cx, cy) + ch]); tgt = np.array([float(v) for v in a.aim.split(',')])
    tgt[2] += float(wv.terrain_z(tgt[0], tgt[1]))
    f = unit(tgt - c); r = unit(np.cross(f, UP)); u = np.cross(r, f)
    cd = bpy.data.cameras.new('Cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36.0; cd.clip_start = 0.02; cd.clip_end = 5000
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.matrix_world = Matrix(((r[0], u[0], -f[0], c[0]), (r[1], u[1], -f[1], c[1]), (r[2], u[2], -f[2], c[2]), (0, 0, 0, 1)))
    cd.lens = a.lens
    if a.fstop > 0:
        cd.dof.use_dof = True; cd.dof.aperture_fstop = a.fstop; cd.dof.focus_distance = a.focus or float(np.linalg.norm(tgt - c))
    ff = flowers_v16.Field(lk); ff.set_camera(c)
    pet = rv.Petals(lk) if a.petals else None
    if pet is not None:
        pet.res = a.res
    for t in sorted(float(v) for v in a.times.split(',')):
        g = whale.update(t); ff.update(t)
        if pet is not None:
            pet.update(t, c, f, a.lens, g)
        sc.render.filepath = str(a.out / f'field_{t:05.1f}.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', t, flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
