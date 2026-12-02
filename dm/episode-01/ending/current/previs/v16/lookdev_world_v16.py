"""v16 world lookdev (stage 4): the v16 world + the hero whale (spine rig, v16 look, glow by the film's time)
+ optionally the simulated petals, seen from the v16 cut cameras at chosen times.

  blender -b --factory-startup --python lookdev_world_v16.py -- --out <dir> --shots S1@4,S4@53,S9@128
          [--res 1280] [--samples 32] [--petals] [--parts terrain,boulders,...] [--set k=v ...]
  -> <out>/<cut>_<t>.png
"""
import bpy, sys, math, argparse, json
from pathlib import Path
import numpy as np
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import v16_cuts as vc                 # noqa: E402
import world_v16 as wv                # noqa: E402
import whale_look_v16 as wl           # noqa: E402
from whale_rig_v16 import SpineRig    # noqa: E402
from lookdev_whale_v16 import add_glare, look_at, GLB, unit, UP   # noqa: E402
PATH = vc.vr.PATH


def glow_at(t):
    g = float(vc.smooth((t - 60.5) / 4.0))
    if t > 150.0:
        g *= 1.0 - float(vc.smooth((t - 154.0) / 4.0))
    return g


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--shots', required=True); ap.add_argument('--res', type=int, default=1280)
    ap.add_argument('--samples', type=int, default=32); ap.add_argument('--petals', action='store_true')
    ap.add_argument('--parts', default='terrain,boulders,wall,canopy,water,sky,air'); ap.add_argument('--set', nargs='*', default=[])
    a = ap.parse_args(argv); a.out.mkdir(parents=True, exist_ok=True)
    look = {}
    for kv in a.set:
        k, v = kv.split('='); look[k] = json.loads(v)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    wv.setup_eevee(a.samples, a.res)
    lk = wv.build(look, parts=tuple(a.parts.split(',')))
    add_glare(sc, look.get('glare', 0.6))
    # whale
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    ob = [o for o in bpy.context.selected_objects if o.type == 'MESH'][0]; ob.matrix_world = Matrix.Identity(4)
    me = ob.data; rest = wl.bake_rest_attrs(me)
    for m in me.materials:
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        if 'Eye' in m.name:
            b.inputs['Emission Strength'].default_value = 0.0
        else:
            wl.build_material(m, look)
    rig = SpineRig(PATH, rest['V'])
    ld = bpy.data.lights.new('WhaleCore', 'POINT'); ld.color = (1.0, 0.88, 0.74); ld.shadow_soft_size = 4.0
    lo = bpy.data.objects.new('WhaleCore', ld); sc.collection.objects.link(lo)
    cd = bpy.data.cameras.new('Cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36.0; cd.clip_start = 0.05; cd.clip_end = 5000
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    sim = None; pet_ob = None
    shots = []
    for s in a.shots.split(','):
        cut, t = s.split('@'); shots.append((cut, float(t)))
    shots.sort(key=lambda x: x[1])
    for cut, t in shots:
        s0, s1, t0, beat, camf = vc.CUTS[cut]
        c, f, lens = camf(t); c = np.asarray(c, float); look_at(cam, c, f); cd.lens = lens
        g = glow_at(t)
        if t0 is not None and t < 157.0:
            ob.hide_render = False
            W = rig.pose(t, amp=1.0); me.vertices.foreach_set('co', W.ravel()); me.update()
            wl.set_glow(me, g)
            p, fw, lf, upv = PATH.frame(t)
            lo.location = Vector(tuple(p - 3.0 * upv)); ld.energy = look.get('core_light', 2.0e4) * g
        else:
            ob.hide_render = True; ld.energy = 0.0
        if a.petals and t0 is not None and t > 80.0:
            import petal_mesh_v16 as pm
            from petals_v16 import PetalSim
            if sim is None:
                sim = PetalSim()
            sim.advance_to(t, log=True)
            i = np.nonzero(sim.alive)[0]
            D = sim.pos[i] - c; fz = D @ unit(f); r_ = unit(np.cross(unit(f), UP)); u_ = np.cross(r_, unit(f))
            keep = (fz > 0.3) & (fz < 300.0) & (np.abs(D @ r_) < fz * 18.0 / lens * 1.1 + 0.5) & (np.abs(D @ u_) < fz * 10.2 / lens * 1.1 + 0.5)
            i = i[keep]
            args = (sim.pos[i], sim.nrm[i], sim.tan[i], sim.size[i] * look.get('petal_size', 0.18), pm.whale_lit(sim.pos[i], PATH.pos(t), g))
            pet_ob = pm.build_petals('Petals', *args) if pet_ob is None else pm.update_petals(pet_ob, *args)
        if look.get('fstop', 0) and t0 is not None and t < 157.0:
            cd.dof.use_dof = True; cd.dof.aperture_fstop = look['fstop']
            cd.dof.focus_distance = float(np.linalg.norm(PATH.pos(t) - c))
        sc.render.filepath = str(a.out / f'{cut}_{t:05.1f}.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', cut, t, flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
