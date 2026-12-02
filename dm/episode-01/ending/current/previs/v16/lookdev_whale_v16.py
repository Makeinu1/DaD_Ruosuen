"""v16 whale lookdev (stage 2/3): the hero whale (v21 glb) with the v16 look, posed by the spine rig on the one
route, seen from the real C8 camera of v16_cuts - plus a close 3/4 from below. Moonlight + dark air only (no
world build), so the whale's own look is what is judged.

  blender -b --factory-startup --python lookdev_whale_v16.py -- --out <dir> [--t 104] [--res 960] [--set k=v ...]
  -> <out>/ld_<view>_<state>.png
"""
import bpy, sys, math, argparse, json
from pathlib import Path
import numpy as np
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parent / 'v15-script')); sys.path.insert(0, str(HERE.parent / 'v14-director-rebuild'))
import v16_cuts as vc                 # noqa: E402
import whale_look_v16 as wl           # noqa: E402
from whale_rig_v16 import SpineRig    # noqa: E402
from v16_route import PATH            # noqa: E402  (the one route)

GLB = HERE.parent.parent.parent / 'video-pipeline' / 'v7_blender_cycles' / 'assets' / 'wh01_v21_hero.glb'
UP = np.array([0, 0, 1.0])


def unit(v):
    v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-12)


def look_at(cam, c, f):
    f = unit(f); r = unit(np.cross(f, UP)); u = np.cross(r, f)
    cam.matrix_world = Matrix(((r[0], u[0], -f[0], c[0]), (r[1], u[1], -f[1], c[1]), (r[2], u[2], -f[2], c[2]), (0, 0, 0, 1)))


def add_glare(sc, strength):
    """compositor bloom: a light source glows into the air around it (the grade will do this in the film too)"""
    if strength <= 0:
        return
    try:
        sc.render.use_compositing = True
        ng = bpy.data.node_groups.new('Comp', 'CompositorNodeTree'); sc.compositing_node_group = ng
        ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
        rl = ng.nodes.new('CompositorNodeRLayers'); gl = ng.nodes.new('CompositorNodeGlare'); out = ng.nodes.new('NodeGroupOutput')
        for k, v in (('glare_type', 'BLOOM'), ('quality', 'HIGH')):
            try:
                setattr(gl, k, v)
            except Exception:
                pass
        for nm, v in (('Type', 'Bloom'), ('Threshold', 0.6), ('Strength', strength), ('Size', 0.7), ('Saturation', 1.0)):
            if nm in gl.inputs:
                try:
                    gl.inputs[nm].default_value = v
                except Exception:
                    pass
        ng.links.new(rl.outputs['Image'], gl.inputs['Image']); ng.links.new(gl.outputs['Image'], out.inputs[0])
    except Exception as e:
        print('[glare skipped]', e)


def add_petals(sc, p, fw, n, look, seed=7):
    """the snow round the whale: petals (curved quads, random tumble) mostly in its wake, a few ahead; pale
    sakura, a little self-light (they caught the whale's light), lit by the moon and the whale"""
    rng = np.random.default_rng(seed)
    k = rng.uniform(-8.0, 40.0, n)                       # along the wake (behind = +)
    r = 6.0 + 0.45 * np.abs(k) + rng.normal(0, 3.0, n)
    th = rng.uniform(0, 2 * np.pi, n)
    side = unit(np.cross(fw, UP)); upn = np.cross(side, fw)
    C = p[None] - fw[None] * k[:, None] + (np.cos(th) * r)[:, None] * side[None] + (np.sin(th) * r)[:, None] * upn[None]
    s = rng.uniform(0.10, 0.17, n)
    V, F = [], []
    for i in range(n):
        a_ = unit(rng.normal(size=3)); b_ = unit(np.cross(a_, unit(rng.normal(size=3))))
        c_ = np.cross(a_, b_)
        q = [C[i] + s[i] * (u * a_ + v * b_ * 0.62 + (u * u) * 0.18 * c_) for u, v in ((-1, 0), (0, -1), (1, 0), (0, 1))]
        V += [tuple(x) for x in q]; F.append((4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3))
    me = bpy.data.meshes.new('Petals'); me.from_pydata(V, [], F); me.update()
    ob = bpy.data.objects.new('Petals', me); sc.collection.objects.link(ob)
    m = bpy.data.materials.new('PetalMat'); m.use_nodes = True
    bs = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = (1.0, 0.62, 0.70, 1); bs.inputs['Roughness'].default_value = 0.6
    for nm, v in (('Transmission Weight', 0.3), ('Emission Strength', look.pop('petal_emit', 0.8))):
        if nm in bs.inputs:
            bs.inputs[nm].default_value = v
    bs.inputs['Emission Color'].default_value = (1.0, 0.55, 0.65, 1)
    me.materials.append(m)


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--t', type=float, default=104.0); ap.add_argument('--res', type=int, default=960)
    ap.add_argument('--samples', type=int, default=32); ap.add_argument('--set', nargs='*', default=[])
    ap.add_argument('--views', default='c8,close'); ap.add_argument('--petals', type=int, default=0)
    ap.add_argument('--sim', action='store_true', help='petals from the v16 petal simulation')
    a = ap.parse_args(argv); a.out.mkdir(parents=True, exist_ok=True)
    look = {}
    for kv in a.set:
        k, v = kv.split('='); look[k] = json.loads(v)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    try:
        sc.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        sc.render.engine = 'BLENDER_EEVEE_NEXT'
    ee = sc.eevee
    for k, v in dict(taa_render_samples=a.samples, use_shadows=True, use_raytracing=True).items():
        try:
            setattr(ee, k, v)
        except Exception:
            pass
    sc.render.resolution_x = a.res; sc.render.resolution_y = a.res * 9 // 16
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = look.pop('exposure', 0.0)
    wd = bpy.data.worlds.new('W'); sc.world = wd; wd.use_nodes = True
    bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0.006, 0.009, 0.018, 1); bg.inputs['Strength'].default_value = 1.0
    # the air: a thin scatter so the whale's light has a halo (the film's air is thicker near the beam)
    dens = look.pop('air', 0.0015)
    if dens > 0:
        vs = wd.node_tree.nodes.new('ShaderNodeVolumeScatter'); vs.inputs['Density'].default_value = dens
        vs.inputs['Color'].default_value = (0.8, 0.85, 1.0, 1)
        wo_ = next(n for n in wd.node_tree.nodes if n.type == 'OUTPUT_WORLD'); wd.node_tree.links.new(vs.outputs[0], wo_.inputs['Volume'])
        for k, v in dict(volumetric_end=300.0, volumetric_tile_size='4', use_volumetric_shadows=True).items():
            try:
                setattr(ee, k, v)
            except Exception:
                pass
    add_glare(sc, look.pop('glare', 0.6))
    # the moon: a cool sun from the opening
    core_light = look.pop('core_light', 1500.0)
    md = bpy.data.lights.new('Moon', 'SUN'); md.color = (0.74, 0.84, 1.0); md.energy = look.pop('moon', 2.2)
    md.angle = math.radians(1.0)
    mo = bpy.data.objects.new('Moon', md); sc.collection.objects.link(mo)
    mo.rotation_euler = Vector(tuple(vc.w.MOON_DIR)).to_track_quat('Z', 'Y').to_euler()
    # the whale
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    ob = [o for o in bpy.context.selected_objects if o.type == 'MESH'][0]; ob.matrix_world = Matrix.Identity(4)
    me = ob.data
    rest = wl.bake_rest_attrs(me)
    for m in me.materials:
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        if 'Eye' in m.name:
            b.inputs['Emission Strength'].default_value = 0.0
            continue
        wl.build_material(m, look)
    rig = SpineRig(PATH, rest['V'])
    W = rig.pose(a.t, amp=1.0)
    me.vertices.foreach_set('co', W.ravel()); me.update()
    p, fw, lf, upv = PATH.frame(a.t)
    # a warm light inside the whale lights its surroundings (here: nothing but itself and the air)
    wd_ = bpy.data.lights.new('WhaleCore', 'POINT'); wd_.color = (1.0, 0.9, 0.78); wd_.shadow_soft_size = 3.0
    wo = bpy.data.objects.new('WhaleCore', wd_); sc.collection.objects.link(wo); wo.location = Vector(tuple(p - 4.5 * upv))
    if a.petals > 0:
        add_petals(sc, p, fw, a.petals, look)
    sim_state = None
    if a.sim:
        from petals_v16 import PetalSim
        sim = PetalSim().advance_to(a.t, log=True)
        sim_state = sim
    cd = bpy.data.cameras.new('Cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36.0; cd.clip_start = 0.1; cd.clip_end = 3000
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    views = {}
    _, (s0, s1, t0, beat, camf) = 'S8', vc.CUTS['S8']
    c, f, lens = camf(a.t); views['c8'] = (np.asarray(c, float), f, lens)
    cc = p + 26.0 * unit(-0.55 * fw + 0.75 * lf - 0.35 * upv) ; views['close'] = (cc, p - cc, 35.0)
    states = {'moon': (0.0, None), 'glow': (1.0, None), 'gold': (1.0, 'wave')}
    pet_ob = None
    for vn in a.views.split(','):
        c, f, lens = views[vn]; look_at(cam, c, f); cd.lens = lens
        if sim_state is not None:
            import petal_mesh_v16 as pm
            S = sim_state; i = np.nonzero(S.alive)[0]
            D = S.pos[i] - c; fz = D @ unit(f); r_ = unit(np.cross(unit(f), UP)); u_ = np.cross(r_, unit(f))
            tx = 18.0 / lens * 1.1; ty = 10.2 / lens * 1.1
            keep = (fz > 0.3) & (fz < 260.0) & (np.abs(D @ r_) < fz * tx + 0.5) & (np.abs(D @ u_) < fz * ty + 0.5)
            i = i[keep]; print(vn, 'petals in view', len(i), flush=True)
            sz = S.size[i] * look.get('petal_size', 0.18)
            if pet_ob is None:
                pet_ob = pm.build_petals('PetalsSim', S.pos[i], S.nrm[i], S.tan[i], sz, pm.whale_lit(S.pos[i], p, 1.0))
            else:
                pet_ob = pm.update_petals(pet_ob, S.pos[i], S.nrm[i], S.tan[i], sz, pm.whale_lit(S.pos[i], p, 1.0))
            pet_i = i
        for sn, (gl, hue) in states.items():
            h = None
            if hue:
                x = rest['V'][:, 0]; h = np.exp(-((x - 2.0) / 2.5) ** 2)
            wl.set_glow(me, gl, h); me.update()
            if pet_ob is not None:
                lit = pm.whale_lit(sim_state.pos[pet_i], p, gl)
                pet_ob.data.attributes['pv_lit'].data.foreach_set('value', np.repeat(lit.astype(np.float32), 11)); pet_ob.data.update()
            wd_.energy = core_light * gl
            sc.render.filepath = str(a.out / f'ld_{vn}_{sn}.png')
            bpy.ops.render.render(write_still=True)
            print('rendered', vn, sn, flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
