"""v17 storyboard: one aim frame per cut of the canon v17 (Claude Doc "エンディング 正本 v17"), grey clay.

Not animation and not the route: each frame places the whale, the camera, the petals and the light where the
canon's 狙いの一枚 asks for them (the canon puts 'readable and beautiful' above physics, so the whale is placed
per cut, near where the one route has it). World and clay from ../v15-script/build_v15_clay.py; the moon at
infinity on the beam's axis (v16_route.MOON_DIR).

  blender -b --factory-startup --python build_v17_board.py -- --out <dir> [--res 960] [--only C1,C5]
  -> <out>/<panel>.png
"""
import bpy, math, sys, argparse
from pathlib import Path
import numpy as np
from mathutils import Matrix

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'v16')); sys.path.insert(0, str(HERE.parent / 'v15-script'))
import build_v15_clay as b15     # noqa: E402
from build_v15_clay import rc, w, unit, UP, clay, cloud, near, pdir, ground_cam   # noqa: E402
import v16_route as vr           # noqa: E402

MOON_DIR = vr.MOON_DIR
FOOT = vr.BEAM_FOOT
PC = w.PC_EYE


def beam(z):
    """the point on the beam's axis at height z"""
    return FOOT + MOON_DIR * (z / MOON_DIR[2])


def hd(deg, pitch=0.0):
    """heading (deg, 0 = east, 90 = north) and pitch (deg) -> unit vector"""
    return pdir(deg, pitch)


# ------------------------------------------------------------------ the panels
# each: cam, look (dir), lens, whale (pos, fwd, bank, glow, lit fraction from the head, clay grey) or None,
# extras (petals / road / spout / ring / moon), fstop/focus
def panels():
    P = {}
    # C1 0-6  湖に何か巨大なものがいる: the shore, north, 24 mm; a moon road on the water; a black shape under it
    # (from the rocks of the shore, ~3 m over the water, so the shape under it is seen from above enough to read)
    c1 = ground_cam(-50.0, -66.0, 3.0)
    P['C1'] = dict(cam=c1, f=hd(90, -11), lens=24, whale=dict(p=(-50.0, -45.0, -2.4), f=hd(180), grey=0.03),
                   road=True)
    # C2 6-12 それが鯨だ: water level ~30 deg off the shore's look, 35 mm, against the beam's foot: the spout, the
    # back's arc, black
    # (the beam's lower column stands behind it: from the west the column rises right -> left from its foot)
    # bg: dark; the bright thing is the beam's foot and column straight behind it (the camera is on the line foot ->
    # whale); the back's hump and the spout cut out against it
    wp2 = np.array([-30.0, -62.0, -0.3]); c2 = wp2 + unit(wp2 - FOOT) * np.array([1, 1, 0]) * 34.0; c2[2] = 0.45
    P['C2'] = dict(cam=c2, f=unit(np.array([FOOT[0], FOOT[1], 7.0]) - c2), lens=35, beam=0.9,
                   whale=dict(p=tuple(wp2), f=hd(45, -17), grey=0.03), spout=True)
    # C3 12-22 one handheld take from the adventurers, 18 mm: a) the head coming b) the belly over c) the look back
    P['C3a'] = dict(cam=PC, f=hd(92, 6), lens=18, whale=dict(p=(-61.5, -65.5, 4.6), f=hd(-68, -4), grey=0.05))
    P['C3b'] = dict(cam=PC, f=hd(92, 72), lens=18, whale=dict(p=(-57.0, -82.0, 12.5), f=hd(-88, 6), grey=0.05),
                    drop=True)
    P['C3c'] = dict(cam=PC, f=hd(-58, 16), lens=18, whale=dict(p=(-44.0, -114.0, 15.5), f=hd(-40, 2), bank=-25, grey=0.05))
    # C5 22-30 月光に触れた瞬間、鯨が光った: the shore, 50 mm, locked; it glides into the moon's curtain and the
    # light runs head -> tail (the frame: half way)
    c5 = ground_cam(-70.0, -78.0, 1.6)
    wp5 = np.array([-8.0, -72.0, 13.0])
    P['C5'] = dict(cam=c5, f=unit(wp5 + np.array([0, -6.0, 6.0]) - c5), lens=50,
                   whale=dict(p=tuple(wp5), f=hd(92, 2), glow=0.6, lit=0.45, grey=0.05, light=0.3), air=0.0003, beam=1.0)
    # C6 30-36 鯨の光が通った所から花が咲く: low in the field, 24 mm; the whale over, its pool of light on the carpet
    # (from the field's south edge looking north: open flowers near, where it has passed; buds ahead of it)
    # bg: dark; the flowers fill the lower half (open ones near, where it has passed; buds further on), the whale is
    # the light along the top edge
    c6 = ground_cam(44.0, -62.0, 0.7)
    P['C6'] = dict(cam=c6, f=hd(90, -7), lens=24, air=0.0003,
                   whale=dict(p=(48.0, -24.0, 15.5), f=hd(72, -2), glow=1.0, light=0.5), field=81.9, carpet=True)
    # C7 36-42 花弁が離れ、舞い上がる: one flower, 50 mm: a petal let go, hanging; the glowing whale far behind
    fl = np.array([44.0, -47.0, w.ground_z(44, -47) + 0.40]); c7 = fl + np.array([-0.22, -0.20, 0.02])
    P['C7'] = dict(cam=c7, f=unit(fl + np.array([0, 0, 0.02]) - c7), lens=50, fstop=2.8, focus=0.3, flower=fl,
                   whale=dict(p=(64.0, -8.0, 14.0), f=hd(64, 6), glow=1.0, light=0.15), air=0.0003)
    # C8a 42-50 決め: from the shore looking up, 85 mm; the whale whole with room ahead, the beam in frame, big soft
    # petals near, haze far - whale, petals and moonlight in one frame
    # bg: dark; the moon's column runs through the frame and the whale crosses it (whale, petals, moonlight in one)
    wp8 = beam(52.0) + np.array([3.0, 0.0, 0.0])
    f8 = unit(wp8 + np.array([-8.0, 3.0, 0.0]) - PC)
    P['C8a'] = dict(cam=PC, f=f8, lens=70, fstop=2.0, focus=float(np.linalg.norm(wp8 - PC)), air=0.0003, beam=1.0,
                    whale=dict(p=tuple(wp8), f=hd(150, 4), bank=8, glow=1.0, light=0.6),
                    petals=dict(c=tuple(wp8 + np.array([0, 0, -6])), r=46, n=6500, near=140))
    # C8b 50-56 鯨の一漕ぎで花吹雪が波打つ: the same direction, a little wider; the stroke's ring through the snow
    wp8b = wp8 + np.array([-7.0, 4.0, 1.5])
    P['C8b'] = dict(cam=PC, f=unit(wp8b + np.array([-4.0, 2.0, 0.0]) - PC), lens=55, fstop=2.0,
                    focus=float(np.linalg.norm(wp8b - PC)), air=0.0003, beam=1.0,
                    whale=dict(p=tuple(wp8b), f=hd(150, 4), bank=8, glow=1.0, light=0.6),
                    petals=dict(c=tuple(wp8b + np.array([4, -2, -6])), r=48, n=6500, near=140,
                                ring=(tuple(wp8b - hd(150, 4) * 14.0), wp8b - PC, 13.0)))
    # C9 56-60 鯨が上へ抜けていく: inside the snow looking straight up, 24 mm; the belly, bottom -> top; its tunnel
    wp9 = beam(78.0)
    bu = np.array([0.0, -MOON_DIR[2], MOON_DIR[1]])            # the whale's belly-to-back axis
    c9 = wp9 - bu * 28.0 + MOON_DIR * 7.0                        # under its belly, a little ahead: it comes in low
    P['C9'] = dict(cam=c9, f=bu, lens=24, whale=dict(p=tuple(wp9), f=MOON_DIR, glow=1.0, light=0.6), air=0.0003, beam=1.0,
                   petals=dict(c=tuple(wp9 + np.array([0, -4, -6])), r=36, n=7000, near=120,
                               hole=(tuple(wp9 - MOON_DIR * 40), tuple(wp9 + MOON_DIR * 30), 7.0)))
    # C10 60-70 鯨が月へ帰った: in the beam at its foot, up the axis, 100 mm; the moon big and fine; the whale small
    # and end-on on the axis, its light going into the moon's
    c10 = FOOT + np.array([0.0, 0.0, 1.6])
    P['C10'] = dict(cam=c10, f=MOON_DIR, lens=100, whale=dict(p=tuple(c10 + MOON_DIR * 240), f=MOON_DIR, glow=1.0),
                    moon=4.5, petals=dict(c=tuple(c10 + MOON_DIR * 120), r=30, n=1800, near=0,
                                          hole=(tuple(c10 + MOON_DIR * 40), tuple(c10 + MOON_DIR * 260), 5.0)))
    # C11 70-80 鯨はいない。花と雪だけが残った: C1's frame, the road, the petals coming down onto the water
    P['C11'] = dict(cam=c1, f=hd(90, -11), lens=24, whale=None, road=True, rings=True,
                    petals=dict(c=(-50.0, -30.0, 10.0), r=26, n=2600, near=90, flat=0.6))
    return P


# ------------------------------------------------------------------ scene helpers
class Whale(b15.Whale):
    """the clay whale with its glow running head -> tail (lit = the fraction from the head that glows)"""
    def __init__(self):
        super().__init__()
        me = self.ob.data; xs = [v.co.x for v in me.vertices]
        self.x0, self.x1 = min(xs), max(xs)
        nt = self.body.node_tree; b = self.bsdf
        tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ')
        self.mr = nt.nodes.new('ShaderNodeMapRange'); self.mul = nt.nodes.new('ShaderNodeMath'); self.mul.operation = 'MULTIPLY'
        nt.links.new(tc.outputs['Object'], sx.inputs[0]); nt.links.new(sx.outputs['X'], self.mr.inputs['Value'])
        self.mr.inputs['To Min'].default_value = 0.0; self.mr.inputs['To Max'].default_value = 1.0
        self.mr.clamp = True
        # a core (C8 v4: the look's dark body with the chest's core): the glow times a bump round x = core_x
        def mth(op, a=None, b=None):
            n = nt.nodes.new('ShaderNodeMath'); n.operation = op
            for i, v in enumerate((a, b)):
                if v is None:
                    continue
                if isinstance(v, (int, float)):
                    n.inputs[i].default_value = v
                else:
                    nt.links.new(v, n.inputs[i])
            return n
        self.core_sub = mth('SUBTRACT', sx.outputs['X'], 0.0); ab = mth('ABSOLUTE', self.core_sub.outputs[0])
        self.core_div = mth('DIVIDE', ab.outputs[0], 1.0e4); bump = mth('SUBTRACT', 1.0, self.core_div.outputs[0])
        bump.use_clamp = True
        mb = mth('MULTIPLY', self.mr.outputs['Result'], bump.outputs[0])
        nt.links.new(mb.outputs[0], self.mul.inputs[0])
        nt.links.new(self.mul.outputs['Value'], b.inputs['Emission Strength'])

    def place(self, d):
        if d is None:
            self.pose(None); return
        f = unit(d['f'])
        self.pose(np.asarray(d['p'], float), f, d.get('bank', 0.0), d.get('glow', 0.0))
        g = d.get('grey', 0.75); self.bsdf.inputs['Base Color'].default_value = (g, g, g, 1)
        lit = d.get('lit', 1.0); edge = self.x1 - lit * (self.x1 - self.x0)
        self.mr.inputs['From Min'].default_value = edge - 1.5; self.mr.inputs['From Max'].default_value = edge + 1.5
        self.mul.inputs[1].default_value = 3.0 * d.get('glow', 0.0)
        core = d.get('core')                     # (x from the head, width m): only the chest glows
        self.core_sub.inputs[1].default_value = (self.x1 - core[0]) if core else 0.0
        self.core_div.inputs[1].default_value = core[1] if core else 1.0e4
        self.light.data.energy = 6.0e4 * d.get('glow', 0.0) * lit * d.get('light', 1.0)


_TMP = []


_MC = {}


def cmat(name, *a, **k):
    """clay material, made once (an animation draws thousands of frames)"""
    if name not in _MC:
        _MC[name] = clay(name, *a, **k)
    return _MC[name]


def tmp(o):
    _TMP.append(o); return o


def clear_tmp():
    for o in _TMP:
        bpy.data.objects.remove(o, do_unlink=True)
    _TMP.clear()


def disc(name, c, n_vec, r, mat, k=32):
    n_vec = unit(n_vec); ex = unit(np.cross(n_vec, UP) if abs(n_vec[2]) < 0.99 else np.cross(n_vec, (1, 0, 0)))
    ey = np.cross(n_vec, ex)
    V = [tuple(c)] + [tuple(np.asarray(c) + r * (math.cos(a) * ex + math.sin(a) * ey)) for a in np.linspace(0, 2 * np.pi, k, endpoint=False)]
    return tmp(rc.mesh_obj(name, V, [(0, i + 1, (i + 1) % k + 1) for i in range(k)], mat))


def beam_proxy(k):
    """the moon's column as a picture (clay stand-in for the lit air in the beam): a soft glowing cylinder on the
    beam's axis from its foot up to the opening"""
    m = cmat('BeamMat%.2f' % k, 1.0, emit=0.5 * k, alpha=min(0.12 * max(k, 1.0) ** 1.5, 0.5))
    a = FOOT; b = beam(235.0); ax = unit(b - a); e1 = unit(np.cross(ax, UP)); e2 = np.cross(ax, e1); n = 48; R = 9.0
    V = [tuple(p + R * (math.cos(t) * e1 + math.sin(t) * e2)) for p in (a, b) for t in np.linspace(0, 2 * np.pi, n, endpoint=False)]
    F = [(n + i, n + (i + 1) % n, (i + 1) % n, i) for i in range(n)]     # normals inwards: with back faces culled
    m.use_backface_culling = True                                       # only the far wall draws, behind the whale
    tmp(rc.mesh_obj('BeamProxy', V, F, m))


def cull_over_whale(P, c, wd):
    """no petal between the lens and the whale's body (a dark dot on the glowing body reads as dirt or an insect)"""
    if wd is None or len(P) == 0:
        return P
    fw = unit(wd['f']); A = np.asarray(wd['p'], float) + np.linspace(-11, 11, 23)[:, None] * fw
    dA = A - c; zA = np.linalg.norm(dA, axis=1); uA = dA / zA[:, None]
    dP = P - c; zP = np.linalg.norm(dP, axis=1); uP = dP / zP[:, None]
    ang = np.arccos(np.clip(uP @ uA.T, -1, 1))
    hit = (ang < (3.6 / zA)[None, :]) & (zP[:, None] < zA[None, :])
    return P[~hit.any(1)]


def moon_road(cam):
    """the moon's road on the lake: a glittering wedge from the shore below the camera towards the moon's bearing
    (the canon wants the road; a mirror lake does not make one - drawn as a picture, under the water's skin)"""
    m = cmat('RoadMat', 1.0, emit=2.2)
    V, F = [], []
    g = np.random.default_rng(7)
    for i in range(900):
        y = g.uniform(cam[1] + 6, 160.0); d = y - cam[1]
        x = cam[0] + g.normal(0, 0.16 * d + 0.8); s = 0.25 + 0.012 * d; z = -4.6
        k = len(V); V += [(x - 2.2 * s, y, z), (x, y - 0.4 * s, z), (x + 2.2 * s, y, z), (x, y + 0.4 * s, z)]
        F.append((k, k + 1, k + 2, k + 3))
    tmp(rc.mesh_obj('MoonRoad', V, F, m))
    for k, (a_, b_, e_, z_) in enumerate([(w_, 0.3 + 3 * w_, e_, -4.95 + 0.02 * i) for i, (w_, e_) in enumerate(((0.45, 0.12), (0.36, 0.2), (0.27, 0.32), (0.19, 0.5), (0.12, 0.75), (0.06, 1.1)))]):   # wide and dim, narrow and bright
        V = []
        for y in np.linspace(cam[1] + 4, 300.0, 40):
            d = y - cam[1]; h = a_ * d + b_; V += [(cam[0] - h, y, z_), (cam[0] + h, y, z_)]
        F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(39)]
        tmp(rc.mesh_obj('MoonRoadBand%d' % k, V, F, cmat('RoadBandMat%d' % k, 1.0, emit=e_)))


def spout(p, fw, up, k=1.0):
    m = cmat('SpoutMat', 0.95, emit=0.6, alpha=0.55)
    g = np.random.default_rng(3); base = np.asarray(p) + fw * 7.0 + up * 2.0
    m.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value = 0.3
    for i in range(int(240 * k)):
        h = g.uniform(0, 7.0 * k); q = base + up * h + g.normal(0, 0.12 + 0.16 * h, 3) * np.array([1, 1, 0.3])
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.10 + 0.05 * h, location=tuple(q))
        o = bpy.context.active_object; o.data.materials.append(m); tmp(o)


def lake_rings(cam, n=14, grow=1.0):
    m = cmat('RingMat', 0.9, emit=0.5)
    g = np.random.default_rng(9)
    for i in range(14):
        c = np.array([cam[0] + g.uniform(-14, 14), cam[1] + g.uniform(10, 40), 0.02]); r = g.uniform(0.4, 1.6) * grow
        if i >= n:
            continue
        V, F = [], []
        for k in range(32):
            a = 2 * math.pi * k / 32
            V += [tuple(c + (r - 0.06) * np.array([math.cos(a), math.sin(a), 0])), tuple(c + r * np.array([math.cos(a), math.sin(a), 0]))]
        F = [(2 * k, 2 * k + 1, (2 * k + 3) % 64, (2 * k + 2) % 64) for k in range(32)]
        tmp(rc.mesh_obj('Ring', V, F, m))


# ------------------------------------------------------------------ render
def no_shadow(ld):
    for k in ('use_shadow',):
        try:
            setattr(ld, k, False)
        except (AttributeError, TypeError):
            pass
    try:
        ld.cycles.cast_shadow = False
    except AttributeError:
        pass


class Stage:
    """the clay world, the whale, the camera and the layers; draw(state, path) renders one frame of a panel state"""

    def __init__(self, res=960, samples=24):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sc = self.sc = bpy.context.scene
        b15.build_world(); self.whale = Whale()
        try:
            sc.render.engine = 'BLENDER_EEVEE'
        except TypeError:
            sc.render.engine = 'BLENDER_EEVEE_NEXT'
        rc.try_set(sc.eevee, taa_render_samples=samples, volumetric_end=900.0, volumetric_tile_size='4',
                   use_volumetric_shadows=True, use_raytracing=True, shadow_pool_size='1024')
        sc.render.resolution_x = res; sc.render.resolution_y = res * 9 // 16
        rc.try_set(sc.view_settings, view_transform='AgX', exposure=0.8)
        cd = self.cd = bpy.data.cameras.new('Cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36.0; cd.clip_start = 0.02; cd.clip_end = 5000
        self.cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(self.cam); sc.camera = self.cam
        # petals do not glow of themselves (flower.md): lit only by the whale's or the moon's light. In clay the light
        # coming through them (backlit by the beam or the whale) is stood in for by a little emission, so none reads black
        self.petals = b15.Layer('Petals', 0.9, 0.2); self.nearp = b15.Layer('PetalsNear', 0.95, 0.9)
        self.ring = b15.Layer('PetalsRing', 0.95, 0.35); self.heads = b15.Layer('FlowerHeads', 0.95, 0.25)
        self.buds = b15.Layer('Buds', 0.18, 0.0)
        # petals out of the moonlight (C8 v4): the flow coming into the column, seen only as faint shapes
        self.dark = b15.Layer('PetalsDark', 0.8, 0.45)   # (v5: the flow from the field, dim - a haze)
        self.glint = b15.Layer('Glints', 1.0, 2.5)        # (v5: light spilling down, C5 -> C6)
        self.fp = b15.field_points()
        self.air = next(nd for nd in bpy.data.materials['ClayAir'].node_tree.nodes if nd.type == 'PRINCIPLED_VOLUME')
        self.gb = next(nd for nd in bpy.data.materials['ClayGround'].node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
        self.sun = bpy.data.objects['Moon'].data; self.sun_e = self.sun.energy
        self._flower_key = None
        # a stand-in for the moonlight in the opening's rock walls (C10): a point light on the axis, off unless asked
        ld = bpy.data.lights.new('ShaftLamp', 'POINT'); ld.energy = 0.0; ld.shadow_soft_size = 6.0
        # it casts no shadow: the moonlight it stands in for comes from infinity, so the whale passing the lamp (at
        # ~231 m of 240, 57.2 s) must not sweep its shadow over the walls (the 3-frame dip the director saw at 57 s)
        no_shadow(ld)
        self.lamp = bpy.data.objects.new('ShaftLamp', ld); sc.collection.objects.link(self.lamp)

    def draw(self, s, path):
        sc, cd, whale = self.sc, self.cd, self.whale
        petals, nearp, ring, heads, buds = self.petals, self.nearp, self.ring, self.heads, self.buds
        clear_tmp()
        c = np.asarray(s['cam'], float); f = unit(s['f']); r = unit(np.cross(f, UP)); u = np.cross(r, f)
        self.cam.matrix_world = Matrix(((r[0], u[0], -f[0], c[0]), (r[1], u[1], -f[1], c[1]), (r[2], u[2], -f[2], c[2]), (0, 0, 0, 1)))
        cd.lens = s['lens']
        rc.try_set(cd.dof, use_dof='fstop' in s, aperture_fstop=s.get('fstop', 8), focus_distance=s.get('focus', 10))
        whale.place(s.get('whale'))
        self.air.inputs['Density'].default_value = s.get('air', 0.0012)
        self.sun.energy = self.sun_e * s.get('sun', 1.0)
        lp = s.get('lamp'); self.lamp.data.energy = float(lp[1]) if lp else 0.0
        if lp:
            self.lamp.location = tuple(lp[0])
        wd = s.get('whale')
        pe = s.get('petals')
        self.dark.set(cull_over_whale(np.asarray(pe['dark'], float), c, wd) if pe and len(pe.get('dark', [])) else [],
                      0.55, r, u)
        self.glint.set(np.asarray(s['glints'], float) if len(s.get('glints', [])) else [], 0.22, r, u)
        nm_ = nearp.me.materials[0] if nearp.me.materials else None
        if nm_ is not None:                      # the near petals catching the light at the stroke (v5 C8b)
            nb_ = next(nd for nd in nm_.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
            nb_.inputs['Emission Strength'].default_value = float(pe.get('near_emit', 0.9)) if pe else 0.9
        pm_ = petals.me.materials[0] if petals.me.materials else None
        if pm_ is not None:                      # the column's petals catching the light at the stroke (C8 v4)
            pb_ = next(nd for nd in pm_.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
            pb_.inputs['Emission Strength'].default_value = float(pe.get('emit', 0.2)) if pe else 0.2
        if pe and pe.get('pts') is not None:       # explicit points (C8 v4: the flow into the column and the swirl)
            petals.set(cull_over_whale(np.asarray(pe['pts'], float), c, wd), pe.get('size', 0.26), r, u)
            nearp.set(cull_over_whale(np.asarray(pe['near_pts'], float), c, wd) if pe.get('near_pts') is not None else [],
                      pe.get('near_size', 0.05), r, u)
            if pe.get('hero'):
                ring.set(np.asarray(pe['hero'], float), 0.045, r, u)                       # C7's one petal
            elif pe.get('ring_pts'):                                                       # the stroke's ring wave
                rc_, rr, _w = pe['ring_pts']; rc_ = np.asarray(rc_, float); ax = unit(c - rc_)
                g = np.random.default_rng(5); t_ = g.uniform(0, 2 * np.pi, 1800)
                e1 = unit(np.cross(ax, UP)); e2 = np.cross(e1, ax)
                ring.set(rc_ + rr * (np.cos(t_)[:, None] * e1 + np.sin(t_)[:, None] * e2) + g.normal(0, 0.9, (1800, 3)),
                         0.34, r, u)
            else:
                ring.set([], 0.1, r, u)
        elif pe:
            off = np.asarray(pe.get('off', (0.0, 0.0, 0.0)), float)
            P = cloud(pe['c'], pe['r'], pe['n'], 11, None, pe.get('flat', 1.0)) + off
            if pe.get('col_only'):               # v5: only in the moon's column (no mid points outside it)
                t_ = (P - FOOT) @ MOON_DIR; P = P[np.linalg.norm(P - (FOOT + t_[:, None] * MOON_DIR), axis=1) < 9.5]
            if pe.get('hole'):
                a_, b_, hr = np.asarray(pe['hole'][0], float), np.asarray(pe['hole'][1], float), pe['hole'][2]
                d_ = unit(b_ - a_); t_ = np.clip((P - a_) @ d_, 0, np.linalg.norm(b_ - a_))
                P = P[np.linalg.norm(P - (a_ + t_[:, None] * d_), axis=1) > hr]
            petals.set(cull_over_whale(P, c, wd), 0.26, r, u)
            nearp.set(cull_over_whale(near(c, f, pe['near'], 12, 1.2, 8.0) + off * 0.3, c, wd) if pe.get('near') else [], 0.05, r, u)
            if pe.get('ring'):
                rc_, ax, rr = pe['ring']; ax = unit(ax); g = np.random.default_rng(5); t = g.uniform(0, 2 * np.pi, 1800)
                e1 = unit(np.cross(ax, UP)); e2 = np.cross(e1, ax)
                P = np.asarray(rc_) + rr * (np.cos(t)[:, None] * e1 + np.sin(t)[:, None] * e2) + g.normal(0, 0.9, (1800, 3))
                ring.set(P, 0.34, r, u)
            else:
                ring.set([], 0.1, r, u)
        else:
            petals.set([], 0.1, r, u); nearp.set([], 0.1, r, u); ring.set([], 0.1, r, u)
        gv = 0.09 if 'field' in s else 0.22; self.gb.inputs['Base Color'].default_value = (gv, gv, gv, 1)
        if 'field' in s:
            q = self.fp[np.linalg.norm(self.fp - c, axis=1) > 2.5]; op = b15.bloom_time(q) <= s['field']
            if s.get('carpet'):
                g_ = np.random.default_rng(4); n_ = 2400; d_ = np.sqrt(g_.uniform(0.7 ** 2, 22.0 ** 2, n_))
                a_ = np.radians(90 + g_.uniform(-50, 50, n_)); X = c[0] + d_ * np.cos(a_); Y = c[1] + d_ * np.sin(a_)
                q = np.vstack([q, np.column_stack([X, Y, w.ground_z(X, Y)])]); op = b15.bloom_time(q) <= s['field']
            hs = 0.09 if s.get('carpet') else 0.16
            heads.set(q[op] + [0, 0, 0.30], hs, r, u); buds.set(q[~op] + [0, 0, 0.16], 0.05, r, u)
        else:
            heads.set([], 0.1, r, u); buds.set([], 0.1, r, u)
        if 'flower' in s:
            key = (tuple(np.round(s['flower'], 4)), s.get('flower_state', 'mid'))
            if key != self._flower_key:
                b15.build_flower(s['flower'], s.get('flower_state', 'mid')); self._flower_key = key
                pm = bpy.data.materials.get('Petal')
                if pm:   # white where the light comes through (clay stand-in; the petal does not glow of itself)
                    pb = next(nd for nd in pm.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED'); pb.inputs['Emission Strength'].default_value = 0.6
                self._pet0 = next((o for o in b15._FLOWER if o.name.startswith('pet0')), None)
                self._pet0_loc = tuple(self._pet0.location) if self._pet0 else None
            if self._pet0 is not None:
                self._pet0.location = tuple(np.asarray(self._pet0_loc) + np.asarray(s.get('pet_lift', (0, 0, 0))))
        elif self._flower_key is not None:
            b15.build_flower(None, None); self._flower_key = None
        if s.get('beam'):
            beam_proxy(round(float(s['beam']), 2))
        if s.get('road'):
            moon_road(c)
        if s.get('rings'):
            lake_rings(c, s.get('rings_n', 14), s.get('rings_grow', 1.0))
        if s.get('spout') and wd:
            fw = unit(wd['f']); l = unit(np.cross(UP, fw)); up = np.cross(fw, l)
            spout(s.get('spout_p', wd['p']), fw, up, s.get('spout_k', 1.0))
        if s.get('moon'):
            Q = c + MOON_DIR * 1800.0
            disc('MoonDisc', Q, -MOON_DIR, 1800.0 * math.tan(math.radians(s['moon'] / 2)), cmat('MoonMat', 1.0, emit=8.0), 64)
        if s.get('drop'):
            p = c + f * 0.06 + r * 0.019 + u * 0.008
            disc('Drop', p, f, 0.0028, cmat('DropMat', 0.9, emit=0.15, alpha=0.22), 24)
        sc.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--res', type=int, default=960); ap.add_argument('--only', default='')
    ap.add_argument('--samples', type=int, default=24)
    a = ap.parse_args(argv); a.out.mkdir(parents=True, exist_ok=True)
    st = Stage(a.res, a.samples)
    for name, s in panels().items():
        if a.only and name not in a.only.split(','):
            continue
        st.draw(s, a.out / f'{name}.png')
        print('rendered', name, flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
