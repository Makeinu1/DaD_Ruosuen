"""v16 moon lookdev (gate D review, root 3): the new moon (moon_v16) in the cave, from the cameras that see it.
  blender -b --factory-startup --python lookdev_moon_v16.py -- --out DIR [--res 1280] [--samples 32] [--set k=v ...]"""
import bpy, sys, math, argparse, json
from pathlib import Path
import numpy as np
from mathutils import Matrix

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import v16_cuts as vc            # noqa: E402
import world_v16 as wv           # noqa: E402
from moon_v16 import Moon        # noqa: E402


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--res', type=int, default=1280); ap.add_argument('--samples', type=int, default=32)
    ap.add_argument('--set', nargs='*', default=[])
    a = ap.parse_args(argv); lk = {}
    for kv in a.set:
        k, v = kv.split('=', 1)
        try:
            lk[k] = json.loads(v)
        except ValueError:
            lk[k] = v
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    wv.setup_eevee(a.samples, a.res); wv.build(lk)
    for nm in ('MoonDisc', 'MoonHalo'):
        o = bpy.data.objects.get(nm)
        if o is not None:
            o.hide_render = True
    moon = Moon(lk)
    cd = bpy.data.cameras.new('Cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36.0; cd.clip_start = 0.05; cd.clip_end = 5000
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    md = vc.unit(np.asarray(vc.w.MOON_DIR, float)); foot = np.array([-7.9, -86.1, 0.0])
    shots = {
        'A_tele_up_the_beam': (foot + md * 150.0, md, 100.0),
        'B_shore_to_moon': (vc.PC, md, 24.0),
        'C_S1_geography': vc.CUTS['S1'][4](6.0),
        'D_shore_100mm': (vc.PC, md, 100.0),
        'E_S11_now': vc.CUTS['S11'][4](154.0),
    }
    a.out.mkdir(parents=True, exist_ok=True)
    for name, (p, f, lens) in shots.items():
        p = np.asarray(p, float); f = vc.unit(f); r = vc.unit(np.cross(f, vc.UP)); u = np.cross(r, f)
        cam.matrix_world = Matrix(((r[0], u[0], -f[0], p[0]), (r[1], u[1], -f[1], p[1]), (r[2], u[2], -f[2], p[2]), (0, 0, 0, 1)))
        cd.lens = lens; moon.place(p)
        sc.render.filepath = str(a.out / f'{name}.png'); bpy.ops.render.render(write_still=True); print('shot', name, flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
