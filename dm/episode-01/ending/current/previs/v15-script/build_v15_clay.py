"""v15 script clay previs: stills (in / mid / out) of the 11 cuts of the v15 script (2026-11-30).

Grey clay, white light, the whale WH-01 v21 as a static pose per still. Not animation: each still poses the
whale, the petals and the camera as the script describes them. Geography from the v14 world (v14_world):
the adventurers' shore PC, the moonbeam on the lake, the east bank (S1 cape) for the flowers, the fissure.

  blender -b --factory-startup --python build_v15_clay.py -- --out <dir> [--res 960] [--only C8]
"""
import bpy, math, sys, argparse
from pathlib import Path
import numpy as np
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'v14-director-rebuild'))
sys.path.insert(0, str(HERE.parent.parent / 'production-v15' / 'blender'))
import v14_world as w
import render_cut as rc

GLB = HERE.parent.parent.parent / 'video-pipeline' / 'v7_blender_cycles' / 'assets' / 'wh01_v21_hero.glb'
UP = np.array([0.0, 0.0, 1.0])


def unit(v):
    v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-12)


def gz(x, y):
    return float(w.ground_z(x, y))


# ------------------------------------------------------------------ scene
def clay(name, g, rough=0.9, emit=0.0, alpha=1.0):
    m = rc.simple_mat(name, (g, g, g), rough)
    b = m.node_tree.nodes.get('Principled BSDF')
    if emit > 0:
        b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = emit
    if alpha < 1.0:
        b.inputs['Alpha'].default_value = alpha
        rc.try_set(m, surface_render_method='BLENDED', use_backface_culling=False)
    return m


def build_world():
    sc = bpy.context.scene
    rock = clay('ClayRock', 0.30)
    rc.slab_poly('Canopy_Rim190', w.RIM_Z, rock)
    rc.slab_poly('Canopy_Top230', w.TOP_Z, rock)
    rc.slot_wall('SlotWall', rock)
    xs = np.arange(-300, 301, 4.0); ys = np.arange(-300, 241, 4.0)
    X, Y = np.meshgrid(xs, ys, indexing='ij')
    Z = w.ground_z(X, Y) - np.where(w.is_land(X, Y), 0.0, 6.0)
    V = np.column_stack([X.ravel(), Y.ravel(), Z.ravel()]); ny = len(ys)
    ii, jj = np.meshgrid(np.arange(len(xs) - 1), np.arange(ny - 1), indexing='ij'); a = (ii * ny + jj).ravel()
    rc.mesh_obj('Ground', V, np.column_stack([a, a + ny, a + ny + 1, a + 1]), clay('ClayGround', 0.22))
    rc.mesh_obj('Water', [(-340, -340, 0.0), (340, -340, 0.0), (340, 340, 0.0), (-340, 340, 0.0)], [(0, 1, 2, 3)],
                clay('ClayWater', 0.035, rough=0.25, alpha=0.8))
    n = 96; r = 330.0; ang = np.linspace(0, 2 * np.pi, n, endpoint=False)
    rc.mesh_obj('CaveWall', [(r * math.cos(t), r * math.sin(t), z) for z in (-8.0, w.TOP_Z) for t in ang],
                [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], clay('ClayWall', 0.25))
    wo = bpy.data.worlds.new('Clay'); sc.world = wo; rc.try_set(wo, use_nodes=True)
    bg = wo.node_tree.nodes.get('Background'); bg.inputs['Color'].default_value = (0.035, 0.04, 0.05, 1)
    bg.inputs['Strength'].default_value = 1.0
    # air: a thin volume so the moonbeam reads as a column
    air = bpy.data.materials.new('ClayAir'); rc.try_set(air, use_nodes=True); nt = air.node_tree
    for nd in list(nt.nodes):
        if nd.type != 'OUTPUT_MATERIAL':
            nt.nodes.remove(nd)
    vol = nt.nodes.new('ShaderNodeVolumePrincipled'); vol.inputs['Density'].default_value = 0.0012
    vol.inputs['Anisotropy'].default_value = 0.5
    nt.links.new(vol.outputs['Volume'], next(nd for nd in nt.nodes if nd.type == 'OUTPUT_MATERIAL').inputs['Volume'])
    e = 335.0; z0, z1 = -1.0, w.TOP_Z - 1.0
    rc.mesh_obj('Air', [(-e, -e, z0), (e, -e, z0), (e, e, z0), (-e, e, z0), (-e, -e, z1), (e, -e, z1), (e, e, z1), (-e, e, z1)],
                [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], air)
    ld = bpy.data.lights.new('Moon', 'SUN'); ld.energy = 4.0; rc.try_set(ld, angle=math.radians(0.6))
    mo = bpy.data.objects.new('Moon', ld); sc.collection.objects.link(mo)
    mo.rotation_mode = 'QUATERNION'; mo.rotation_quaternion = Vector(tuple(-w.MOON_DIR)).to_track_quat('-Z', 'Y')


class Whale:
    def __init__(self):
        bpy.ops.import_scene.gltf(filepath=str(GLB))
        obs = [o for o in bpy.context.selected_objects if o.type == 'MESH']
        self.ob = obs[0]; self.ob.matrix_world = Matrix.Identity(4)
        self.body = clay('ClayWhale', 0.75, rough=0.6)
        self.bsdf = self.body.node_tree.nodes.get('Principled BSDF')
        for i, m in enumerate(self.ob.data.materials):
            if 'Eye' not in m.name:
                self.ob.data.materials[i] = self.body
        ld = bpy.data.lights.new('WhaleLight', 'POINT'); rc.try_set(ld, shadow_soft_size=4.0)
        self.light = bpy.data.objects.new('WhaleLight', ld); bpy.context.scene.collection.objects.link(self.light)

    def pose(self, p=None, fwd=(1, 0, 0), bank=0.0, glow=0.0):
        if p is None:
            self.ob.hide_render = True; self.light.data.energy = 0.0; return
        self.ob.hide_render = False
        f = unit(fwd); l = unit(np.cross(UP, f)); u = np.cross(f, l)
        b = math.radians(bank); l, u = l * math.cos(b) + u * math.sin(b), u * math.cos(b) - l * math.sin(b)
        M = Matrix(((f[0], l[0], u[0], p[0]), (f[1], l[1], u[1], p[1]), (f[2], l[2], u[2], p[2]), (0, 0, 0, 1)))
        self.ob.matrix_world = M
        self.bsdf.inputs['Emission Color'].default_value = (1, 0.97, 0.92, 1)
        self.bsdf.inputs['Emission Strength'].default_value = 3.0 * glow
        self.light.location = Vector(tuple(np.asarray(p) - 4.0 * u)); self.light.data.energy = 6.0e4 * glow


class Layer:
    """one mesh of small quads facing the camera (petals, flower heads...)"""
    def __init__(self, name, g, emit):
        self.me = bpy.data.meshes.new(name); self.ob = bpy.data.objects.new(name, self.me)
        bpy.context.scene.collection.objects.link(self.ob)
        self.me.materials.append(clay(name + 'Mat', g, emit=emit))

    def set(self, P, s, cam_r, cam_u):
        self.me.clear_geometry()
        P = np.asarray(P, float).reshape(-1, 3); n = len(P)
        if n == 0:
            return
        s = np.broadcast_to(np.asarray(s, float), (n,))[:, None]
        rng = np.random.default_rng(n); a = rng.uniform(0, np.pi, n)[:, None]
        ex = np.cos(a) * cam_r + np.sin(a) * cam_u; ey = -np.sin(a) * cam_r + np.cos(a) * cam_u
        K = 8; th = np.linspace(0, 2 * np.pi, K, endpoint=False)    # petal-ish oval (8-gon)
        V = np.stack([P + 0.5 * s * (math.cos(t) * ex) + 0.32 * s * (math.sin(t) * ey) for t in th], 1).reshape(-1, 3)
        self.me.vertices.add(n * K); self.me.vertices.foreach_set('co', V.ravel())
        self.me.loops.add(n * K); self.me.loops.foreach_set('vertex_index', np.arange(n * K, dtype=np.int32))
        self.me.polygons.add(n); self.me.polygons.foreach_set('loop_start', np.arange(0, n * K, K, dtype=np.int32))
        try:
            self.me.polygons.foreach_set('loop_total', np.full(n, K, np.int32))
        except Exception:
            pass
        self.me.update(calc_edges=True)


def cloud(c, r, n, seed, hole=None, flat=1.0):
    g = np.random.default_rng(seed)
    v = g.normal(size=(n, 3)); v /= np.linalg.norm(v, axis=1, keepdims=True)
    P = np.asarray(c, float) + v * (r * g.random(n) ** (1 / 3))[:, None] * np.array([1, 1, flat])
    if hole is not None:                                    # a tunnel: no petals within hr of the line a->b
        a, b, hr = np.asarray(hole[0], float), np.asarray(hole[1], float), hole[2]
        d = unit(b - a); t = np.clip((P - a) @ d, 0, np.linalg.norm(b - a))
        P = P[np.linalg.norm(P - (a + t[:, None] * d), axis=1) > hr]
    return P


def near(cam, f, n, seed, d0=1.5, d1=10.0, spread=0.7):
    g = np.random.default_rng(seed)
    d = g.uniform(d0, d1, n); r = unit(np.cross(f, UP)); u = np.cross(r, f)
    x = g.uniform(-spread, spread, n) * d; y = g.uniform(-spread * 0.6, spread * 0.6, n) * d
    return np.asarray(cam) + d[:, None] * f + x[:, None] * r + y[:, None] * u


def field_points(seed=3, n=1600):
    g = np.random.default_rng(seed)
    x = g.uniform(22, 70, n * 3); y = g.uniform(-62, -18, n * 3)
    ok = w.is_land(x, y) & (w.shore_y(x) - y > 2.0)
    x, y = x[ok][:n], y[ok][:n]
    return np.column_stack([x, y, w.ground_z(x, y)])


_FLOWER = []


def build_flower(fl, k):
    """one clay flower (5 outer sepals, 5 inner white petals, a centre); 'mid' = one inner petal let go"""
    for o in _FLOWER:
        bpy.data.objects.remove(o, do_unlink=True)
    _FLOWER.clear()
    if fl is None:
        return
    def blob(name, p, sx, sy, sz, yaw, tilt, mat):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1.0, location=tuple(p))
        o = bpy.context.active_object; o.name = name; o.scale = (sx, sy, sz)
        o.rotation_euler = (0.0, -tilt, yaw); o.data.materials.append(mat); _FLOWER.append(o)
    sep = clay('Sepal', 0.45); pet = clay('Petal', 0.92, emit=0.15); cen = clay('Centre', 0.6)
    for i in range(5):
        t = 2 * math.pi * i / 5
        blob('sep%d' % i, fl + 0.032 * np.array([math.cos(t), math.sin(t), -0.004]), 0.034, 0.013, 0.004, t, 0.25, sep)
    for i in range(5):
        t = 2 * math.pi * (i + 0.5) / 5
        p = fl + 0.022 * np.array([math.cos(t), math.sin(t), 0.004])
        if k == 'mid' and i == 0:
            p = fl + np.array([0.0, 0.0, 0.032]) + 0.02 * np.array([math.cos(t), math.sin(t), 0])
        if k == 'out':
            continue
        blob('pet%d' % i, p, 0.024, 0.012, 0.003, t, 0.45, pet)
    blob('centre', fl + np.array([0, 0, 0.004]), 0.008, 0.008, 0.006, 0, 0, cen)
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.003, depth=0.4, location=tuple(fl - np.array([0, 0, 0.2])))
    o = bpy.context.active_object; o.data.materials.append(sep); _FLOWER.append(o)


# ------------------------------------------------------------------ the script
PC = w.PC_EYE
BEAM = np.array([-5.0, -35.0, 0.0])


def look_dir(cam, tgt):
    return unit(np.asarray(tgt, float) - np.asarray(cam, float))


def pitch_dir(az_vec, pitch):
    h = unit([az_vec[0], az_vec[1], 0]); p = math.radians(pitch)
    return h * math.cos(p) + UP * math.sin(p)


def shots():
    S = []
    # C1 / C11: the opening view from the shore (players' eye), the beam on the lake.
    # The whale is a shadow just under the surface, close enough (~45 m) to read as something huge.
    f1 = look_dir(PC, (-5, -30, 14))
    for k, x in (('in', 5), ('mid', -20), ('out', -40)):
        S.append(dict(cut='C1', key=k, t={'in': 0.5, 'mid': 2.5, 'out': 4.5}[k], cam=PC, f=f1, lens=24,
                      whale=dict(p=(x, -48, -1.8), fwd=(-1, 0, 0))))  # fully under: no moonlight on its skin
    # C2: 30 deg left of the players' line, low, 35 mm: the beam column stands behind the whale, low over the water, 50 mm: the whale surfaces facing this camera.
    # It is a different angle from C1/C3 (not the same axis), so the cut to the players' eye in C3 reads as a
    # new view; the whale keeps this heading into C3, where we see it three-quarter, heading screen-left, then it curves back onto us.
    # It surfaces in the dark just west of the moonlit water (the beam footprint is x -32..8): the moonlight must
    # not touch its skin before C5, where that touch is the event. The beam stands behind it, unlit on it.
    wp = np.array([-42.0, -50.0, 0.0]); hp = unit([PC[0] - wp[0], PC[1] - wp[1], 0]); t30 = math.radians(-30)
    h2 = np.array([hp[0] * math.cos(t30) - hp[1] * math.sin(t30), hp[0] * math.sin(t30) + hp[1] * math.cos(t30), 0])
    c2 = wp + h2 * 42 + np.array([0, 0, max(gz(*(wp + h2 * 42)[:2]), 0.0) + 1.0])
    to_cam = unit([c2[0] - wp[0], c2[1] - wp[1], 0])
    # aim 8 deg left, 5 deg up: the whale right of centre, the moonbeam column behind-left of it (not on it)
    t11 = math.radians(8); tw = -to_cam
    f2 = pitch_dir(np.array([tw[0] * math.cos(t11) - tw[1] * math.sin(t11), tw[0] * math.sin(t11) + tw[1] * math.cos(t11), 0]), 5)
    for k, z, pit in (('in', -3.5, 25), ('mid', 1.5, 22), ('out', 4.0, 0)):
        S.append(dict(cut='C2', key=k, t={'in': 5.5, 'mid': 7.5, 'out': 9.5}[k], cam=c2, f=f2, lens=35,
                      whale=dict(p=wp + [0, 0, z], fwd=to_cam * math.cos(math.radians(pit)) + UP * math.sin(math.radians(pit)))))
    # C3 (C3+C4 merged into one POV take, 18 mm, handheld): it comes at us three-quarter on and rising,
    # passes ~7 m overhead (drop on the lens), the operator turns round and finds it going away, banking left
    # back toward the moonlight. The line is crossed by this on-screen move, so C5 picks it up entering right.
    start = np.array([wp[0], wp[1], PC[2]]); d3 = unit(PC - start); f3 = -d3; h3 = unit([d3[0], d3[1], 0])
    def rotz(v, deg):
        t = math.radians(deg); return np.array([v[0] * math.cos(t) - v[1] * math.sin(t), v[0] * math.sin(t) + v[1] * math.cos(t), v[2]])
    def heading(v, pit):
        return unit(v) * math.cos(math.radians(pit)) + UP * math.sin(math.radians(pit))
    def az(deg):
        return np.array([math.cos(math.radians(deg)), math.sin(math.radians(deg)), 0.0])
    f3az = math.degrees(math.atan2(f3[1], f3[0]))
    take = (  # key, t, camera azimuth (deg from f3) & pitch, whale pos, heading (yaw from d3, pitch), bank
        ('in', 10.5, 0, 6, PC - h3 * 37 + UP * 1.2, (-30, 5), -6),  # cut on its first stroke: same heading, centred
        ('mid', 13.0, 0, 16, PC - h3 * 24 - rotz(h3, 90) * 4 + UP * 5.5, (6, 10), 4),  # curving back onto us
        ('over', 15.5, 0, 78, PC - h3 * 2 + UP * 8.0, (-5, 6), 0),
        # the operator turns right (~125 deg) and finds its back, banking left into a wide turn
        ('turn', 17.3, -80 - f3az, 10, PC + az(-80) * 26 + UP * 8.0, (az(-25), 4), -35),
        # and follows it back left to face east: it heads for the moonbeam (frame left) and leaves frame left.
        # C5 faces north, 90 deg on, and it enters from the right still going left: one left-hand loop.
        ('out', 19.0, 0 - f3az, 8, PC + az(-35) * 28 + UP * 9.0, (az(55), 3), -20),  # head stops just short of the beam (ray-tested)
    )
    for k, t, caz, cp, wp, (wy, wpit), bk in take:  # wy: yaw from d3 in deg, or an absolute heading vector
        hd = wy if isinstance(wy, np.ndarray) else rotz(h3, wy)
        S.append(dict(cut='C3', key=k, t=t, cam=PC, f=pitch_dir(rotz(f3, caz), cp), lens=18,
                      whale=dict(p=wp, fwd=heading(hd, wpit), bank=bk),
                      drop=(k in ('over', 'turn', 'out'))))
    # C5: low at the water's edge, 24 mm, 22 deg up, north: it stops stroking, glides into the beam and lights up
    c5 = np.array([-12.0, -70.0, gz(-12, -70) + 0.5]); f5 = pitch_dir((0, 1, 0), 22)
    for k, x, gl in (('in', 20, 0.0), ('mid', 4, 0.45), ('out', -8, 1.0)):
        S.append(dict(cut='C5', key=k, t={'in': 20.5, 'mid': 24, 'out': 27.5}[k], cam=c5, f=f5, lens=24, moon=True,
                      whale=dict(p=(x, -24, 12), fwd=(-1, 0, 0.05), glow=gl)))
    # C6: in the flower field (east bank), 1.6 m up, 24 mm, nearly level: the whale goes over low (glow 0.6)
    # and its light pool sweeps right->left; behind the pool the heads are open, ahead still buds.
    c6 = np.array([40.0, -54.0, gz(40, -54) + 1.6]); h6 = unit(np.array([6.0, -14.0, 0]) - [c6[0], c6[1], 0])
    f6 = pitch_dir(h6, -3); r6 = unit(np.cross(f6, UP))
    for k, s in (('in', 14), ('mid', 0), ('out', -14)):
        p = c6 + h6 * 30 + r6 * s + UP * 6.5
        S.append(dict(cut='C6', key=k, t={'in': 28.7, 'mid': 31, 'out': 33.5}[k], cam=c6, f=f6, lens=24,
                      whale=dict(p=p, fwd=-r6, glow=0.6), field=s))
    # C7: one flower, 0.3 m, 50 mm: a petal lets go, hangs, then the wind lifts them all
    fl = np.array([44.0, -47.0, gz(44, -47) + 0.40]); c7 = fl + np.array([-0.22, -0.2, 0.02]); f7 = look_dir(c7, fl)
    for k in ('in', 'mid', 'out'):
        S.append(dict(cut='C7', key=k, t={'in': 34.5, 'mid': 36, 'out': 38.5}[k], cam=c7, f=f7, lens=50, fstop=2.8,
                      focus=0.3, flower=(fl, k), whale=dict(p=fl + np.array([-25, 20, 18]), fwd=(-1, 0, 0), glow=1.0, hide=True)))
    # C8 (the key shot): field edge, 1.2 m, 30 deg up, NW over the lake, 50 mm (85 mm as a variant): it rises
    # right-low -> left-high through the petal snow; 44 s one stroke + call, the ring wave; 46-48 s banks 50 deg
    c8 = np.array([46.0, -48.0, gz(46, -48) + 1.2]); f8 = pitch_dir((-1, 1, 0), 30); r8 = unit(np.cross(f8, UP)); u8 = np.cross(r8, f8)
    ctr = c8 + f8 * 70
    for k, s, b in (('in', 1.0, 10), ('mid', 0.0, 50), ('out', -1.0, 10)):
        p = ctr + r8 * 17 * s - u8 * 9 * s
        for lens in ((50, 85) if k == 'mid' else (50,)):
            S.append(dict(cut='C8', key=k + ('' if lens == 50 else '_85mm'), t={'in': 40, 'mid': 46.5, 'out': 50.5}[k],
                          cam=c8, f=f8, lens=lens, fstop=4.0, focus=70,
                          whale=dict(p=p, fwd=unit(-r8 * 0.94 + UP * 0.34), bank=b, glow=1.0),
                          petals=dict(c=ctr, r=34, n=5000, near=700, ring=(p + r8 * 11 - u8 * 3, 13) if k == 'mid' else None)))
    # C9: inside the petal snow, 60 deg up toward the moon: it passes up and out, a tunnel stays in the petals
    c9 = np.array([-5.0, -40.0, 22.0]); f9 = pitch_dir((0, 1, 0), 60); md = w.MOON_DIR; u9 = np.cross(unit(np.cross(f9, UP)), f9)
    for k, d, s in (('in', 34, -12), ('mid', 30, 2), ('out', None, 0)):
        wh = dict(p=c9 + f9 * d + u9 * s, fwd=md, glow=1.0) if d else dict(p=None)
        S.append(dict(cut='C9', key=k, t={'in': 51.5, 'mid': 53, 'out': 54.8}[k], cam=c9, f=f9, lens=24,
                      whale=wh, petals=dict(c=c9 + f9 * 25, r=30, n=4500, near=400,
                                            hole=(c9 + f9 * 30 - md * 40, c9 + f9 * 30 + md * 120, 6.0) if k != 'in' else None)))
    # C10: R18's camera (players' shore, 100 mm) on the fissure and the moon: it rises along the tunnel and is gone
    c10 = np.array([-55.5, -85.0, 4.1]); f10 = unit([0.0988, 0.7470, 0.6574])
    for k, p in (('in', (-22.9, 190.1, 207.5)), ('mid', (-12.0, 195.0, 226.0)), ('out', None)):
        S.append(dict(cut='C10', key=k, t={'in': 56, 'mid': 59, 'out': 62.5}[k], cam=c10, f=f10, lens=100, moon=(-4.8, 212.6, 255.0, 0.040),
                      whale=dict(p=p, fwd=unit([0.3, 0.15, 0.9]), glow=1.0) if p else dict(p=None),
                      petals=dict(c=(-25, 175, 185), r=30, n=1500, near=0, hole=((-40, 160, 160), (-5, 205, 240), 6.0 if k != 'out' else 1.5))))
    # C11 = C1's frame, the petals drift down through the beam
    for k in ('in', 'mid', 'out'):
        S.append(dict(cut='C11', key=k, t={'in': 63.5, 'mid': 66, 'out': 69.5}[k], cam=PC, f=f1, lens=24, whale=dict(p=None),
                      petals=dict(c=(-8, -40, 16), r=30, n=2500, near=150, flat=0.6)))
    return S


# ------------------------------------------------------------------ render
def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--res', type=int, default=960); ap.add_argument('--only', default='')
    ap.add_argument('--samples', type=int, default=24)
    a = ap.parse_args(argv)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    build_world(); whale = Whale()
    try:
        sc.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        sc.render.engine = 'BLENDER_EEVEE_NEXT'
    rc.try_set(sc.eevee, taa_render_samples=a.samples, volumetric_end=700.0, volumetric_tile_size='4',
               use_volumetric_shadows=True, use_raytracing=True, shadow_pool_size='1024')
    sc.render.resolution_x = a.res; sc.render.resolution_y = a.res * 9 // 16
    rc.try_set(sc.view_settings, view_transform='AgX', exposure=0.8)
    cd = bpy.data.cameras.new('Cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36.0; cd.clip_start = 0.02; cd.clip_end = 3000
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    petals = Layer('Petals', 0.85, 0.35); nearp = Layer('PetalsNear', 0.85, 0.25)
    ring = Layer('PetalsRing', 0.95, 2.0); heads = Layer('FlowerHeads', 0.9, 0.2); buds = Layer('Buds', 0.18, 0.0)
    moon = None; drop = None
    fp = field_points()
    for s in shots():
        if a.only and s['cut'] not in a.only.split(','):
            continue
        c = np.asarray(s['cam'], float); f = unit(s['f']); r = unit(np.cross(f, UP)); u = np.cross(r, f)
        cam.matrix_world = Matrix(((r[0], u[0], -f[0], c[0]), (r[1], u[1], -f[1], c[1]), (r[2], u[2], -f[2], c[2]), (0, 0, 0, 1)))
        cd.lens = s['lens']
        rc.try_set(cd.dof, use_dof='fstop' in s, aperture_fstop=s.get('fstop', 8), focus_distance=s.get('focus', 10))
        wh = s['whale']
        whale.pose(None if wh.get('p') is None else np.asarray(wh['p'], float), wh.get('fwd', (1, 0, 0)), wh.get('bank', 0), wh.get('glow', 0))
        if wh.get('hide'):
            whale.ob.hide_render = True
        # petals
        pe = s.get('petals')
        if pe:
            petals.set(cloud(pe['c'], pe['r'], pe['n'], 11, pe.get('hole'), pe.get('flat', 1.0)), 0.22, r, u)
            nearp.set(near(c, f, pe['near'], 12) if pe.get('near') else [], 0.045, r, u)
            if pe.get('ring'):
                rc_, rr = pe['ring']; g = np.random.default_rng(5); t = g.uniform(0, 2 * np.pi, 1500)
                ax = unit(np.cross(r, UP)) if False else f
                e1 = r; e2 = u
                P = np.asarray(rc_) + rr * (np.cos(t)[:, None] * e1 + np.sin(t)[:, None] * e2) + g.normal(0, 1.2, (1500, 3))
                ring.set(P, 0.3, r, u)
            else:
                ring.set([], 0.1, r, u)
        else:
            petals.set([], 0.1, r, u); nearp.set([], 0.1, r, u); ring.set([], 0.1, r, u)
        # flowers (C6 field, C7 one flower); the ground goes darker in C6 so the light pool reads
        gb = next(nd for nd in bpy.data.materials['ClayGround'].node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
        gv = 0.09 if 'field' in s else 0.22; gb.inputs['Base Color'].default_value = (gv, gv, gv, 1)
        # flowers (C6 field, C7 one flower)
        if 'field' in s:
            q = fp[np.linalg.norm(fp - c, axis=1) > 2.5]
            op = (q - c) @ r > s['field']
            heads.set(q[op] + [0, 0, 0.42], 0.25, r, u); buds.set(q[~op] + [0, 0, 0.22], 0.09, r, u)
        elif 'flower' in s:
            fl, k = s['flower']
            build_flower(fl, k)
            heads.set(near(c, f, 220, 21, 0.45, 3.0, 0.5) if k == 'out' else [], 0.035, r, u); buds.set([], 0.1, r, u)
        else:
            heads.set([], 0.1, r, u); buds.set([], 0.1, r, u)
        if 'flower' not in s:
            build_flower(None, None)
        # moon disc
        if moon is not None:
            bpy.data.objects.remove(moon, do_unlink=True); moon = None
        if s.get('moon'):
            if s['moon'] is True:
                Q = c + w.MOON_DIR * 2000.0; ar = math.radians(1.6)
            else:
                Q = np.array(s['moon'][:3]); ar = s['moon'][3]
            dvec = unit(Q - c); rm = np.linalg.norm(Q - c) * math.tan(ar)
            ex = unit(np.cross(dvec, UP)); ey = np.cross(ex, dvec); n_ = 32
            V = [tuple(Q)] + [tuple(Q + rm * (math.cos(t) * ex + math.sin(t) * ey)) for t in np.linspace(0, 2 * np.pi, n_, endpoint=False)]
            moon = rc.mesh_obj('MoonDisc', V, [(0, i + 1, (i + 1) % n_ + 1) for i in range(n_)], clay('MoonMat', 1.0, emit=6.0))
        if drop is not None:
            bpy.data.objects.remove(drop, do_unlink=True); drop = None
        if s.get('drop'):
            p = c + f * 0.06 + r * 0.019 + u * 0.008; ex = r; ey = u; n_ = 24; rr = 0.0028
            drop = rc.mesh_obj('Drop', [tuple(p)] + [tuple(p + rr * (math.cos(t) * ex + math.sin(t) * ey)) for t in np.linspace(0, 2 * np.pi, n_, endpoint=False)],
                               [(0, i + 1, (i + 1) % n_ + 1) for i in range(n_)], clay('DropMat', 0.9, emit=0.15, alpha=0.22))
        sc.render.filepath = str(a.out / f"{s['cut']}_{s['key']}.png")
        bpy.ops.render.render(write_still=True)
        print('rendered', s['cut'], s['key'])


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
