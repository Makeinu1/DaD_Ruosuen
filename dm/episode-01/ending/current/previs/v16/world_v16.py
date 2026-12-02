"""v16 world (200-point plan, stage 4; root cause R4 "the world is empty": a 2 m grid ground with two noises, one
plane of water with nothing to reflect, a cylinder for the cave wall, the moon only in C10).

The same map as v14/v15 (v14_world: the shore, the fissure, RIM_Z / TOP_Z, the moon direction - so the route,
the beam and every camera stay valid), built as a place:

  terrain   the shore's bank and the land rising to the wall's foot, rolling ground, ledges and a scatter of
            boulders (none in the flower field or on the adventurers' ledge), stone/soil/moss material
  water     a still black lake with a mirror surface and the faintest swell (EEVEE raytraced reflections)
  wall      the cave wall as rock: buttresses and recesses, horizontal strata, rising to the canopy
  canopy    the ceiling at 190 m with its ragged underside, the fissure's two rims and the slot walls between
            them - the moonbeam is still exactly their intersection (v14_world.moonlit)
  sky       navy beyond the opening, the moon at MOON_P with its glow
  air       the cave's air (the beam is the moon's sun light through it)

All functions are deterministic.  terrain_z(x, y) is the one ground height (flowers, petals, party use it).

  import world_v16 as wv; wv.build(look)      # inside Blender
"""
import math
import sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
for p_ in (HERE.parent / 'v14-director-rebuild', HERE.parent / 'v15-script'):
    if str(p_) not in sys.path:
        sys.path.insert(0, str(p_))
import v14_world as w        # noqa: E402

try:
    import bpy
    from mathutils import Vector
except ImportError:
    bpy = None

WALL_R = 330.0
FIELD = (22.0, 70.0, -62.0, -18.0)
PC_XY = (-58.0, -84.0)
MOON_P = np.array([-4.8, 212.6, 255.0])

LOOK_W = dict(
    exposure=0.35, bg=(0.003, 0.005, 0.012),
    moon_strength=6.0, moon_color=(0.70, 0.80, 1.0),
    vol_density=0.0005, vol_aniso=0.55, air_color=(0.6, 0.74, 1.0),
    rock=(0.030, 0.032, 0.036), rock2=(0.055, 0.056, 0.058), soil=(0.009, 0.0085, 0.008), moss=(0.006, 0.010, 0.008),
    stone=(0.026, 0.027, 0.029), bounce=2500.0, crack=(0.004, 0.004, 0.005), beam_haze=0.0010, stones=50000, lake_glint=1.5e5, air_streak=0.75, air_streak_scale=0.11,
    carpet=(0.006, 0.016, 0.009), carpet_bud=(0.30, 0.27, 0.24), carpet_petal=(0.70, 0.66, 0.58),
    sky_low=(0.010, 0.016, 0.040), sky_high=(0.004, 0.007, 0.020), moon_emit=14.0, moon_r=10.2, halo=1.2,
)


# ------------------------------------------------------------------------------------------------ noise
class Fbm:
    """smooth 2D/3D fractal noise from random-direction cosine waves (numpy, any shape)"""
    def __init__(self, seed, dims=2, waves=24, octaves=4, lac=2.1, gain=0.5):
        g = np.random.default_rng(seed); self.terms = []
        for o in range(octaves):
            k = lac ** o; a = gain ** o
            for _ in range(waves // octaves):
                d = g.normal(size=dims); d /= np.linalg.norm(d)
                self.terms.append((d * k * g.uniform(0.8, 1.25), a, g.uniform(0, 2 * math.pi)))
        self.norm = math.sqrt(sum(a * a for _, a, _ in self.terms) / 2)

    def __call__(self, *X, scale=1.0):
        X = [np.asarray(x, float) / scale for x in X]
        s = 0.0
        for d, a, ph in self.terms:
            s = s + a * np.cos(sum(di * xi for di, xi in zip(d, X)) * 2 * math.pi + ph)
        return s / self.norm


_N1, _N2, _N3, _NW, _NC = Fbm(11), Fbm(12), Fbm(13, octaves=3), Fbm(14), Fbm(15)


def _smooth(u):
    u = np.clip(u, 0.0, 1.0); return u * u * (3 - 2 * u)


def _in_box(x, y, box, m):
    x0, x1, y0, y1 = box
    dx = np.maximum(np.maximum(x0 - x, x - x1), 0.0); dy = np.maximum(np.maximum(y0 - y, y - y1), 0.0)
    return 1.0 - _smooth(np.hypot(dx, dy) / m)


def terrain_z(x, y):
    """the one ground height: v15's bank and rise + rolling relief, quiet in the field and on the ledge, rising
    toward the wall's foot"""
    x = np.asarray(x, float); y = np.asarray(y, float)
    base = w.ground_z_v15(x, y)
    land = _smooth((w.shore_y(x) - y) / 6.0)
    quiet = np.maximum(_in_box(x, y, FIELD, 14.0), 1.0 - _smooth(np.hypot(x - PC_XY[0], y - PC_XY[1]) / 18.0))
    relief = 1.1 * _N1(x, y, scale=55.0) + 0.35 * _N2(x, y, scale=11.0)
    relief = relief * (1.0 - quiet)                 # the field and the ledge keep v15's heights (flowers, party)
    r = np.hypot(x, y - 0.0)
    foot = 22.0 * _smooth((r - 210.0) / 120.0) * (0.7 + 0.3 * _N3(x, y, scale=40.0))
    return base + land * (relief + foot) + (1 - land) * 0.0


# ------------------------------------------------------------------------------------------------ helpers
def _mesh(name, V, F, mat=None, smooth=True):
    me = bpy.data.meshes.new(name)
    V = np.asarray(V, np.float32); F = np.asarray(F, np.int32)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    k = F.shape[1]
    me.loops.add(len(F) * k); me.polygons.add(len(F))
    me.loops.foreach_set('vertex_index', F.ravel())
    me.polygons.foreach_set('loop_start', (np.arange(len(F)) * k).astype(np.int32))
    me.polygons.foreach_set('loop_total', np.full(len(F), k, np.int32))
    me.update(calc_edges=True)
    if smooth:
        me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    if mat is not None:
        me.materials.append(mat)
    return ob


def _no_shadow(ob):
    """emitters beyond the opening must not block the moon (the sun light) or catch the air"""
    for k in ('visible_shadow', 'visible_volume_scatter'):
        try:
            setattr(ob, k, False)
        except Exception:
            pass
    return ob


def _grid_faces(nx, ny):
    ii, jj = np.meshgrid(np.arange(nx - 1), np.arange(ny - 1), indexing='ij')
    a = (ii * ny + jj).ravel()
    return np.column_stack([a, a + ny, a + ny + 1, a + 1])


def _nodes(mat):
    mat.use_nodes = True; nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    return nt, nt.nodes, nt.links


# ------------------------------------------------------------------------------------------------ materials
def rock_material(lk, name='RockV16'):
    """dark stone: two greys broken by large and small noise, horizontal strata, a rough bump"""
    m = bpy.data.materials.new(name); nt, N, L = _nodes(m)
    out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled'); L.new(b.outputs[0], out.inputs['Surface'])
    tc = N.new('ShaderNodeTexCoord')
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 0.08; n1.inputs['Detail'].default_value = 8.0; n1.inputs['Roughness'].default_value = 0.62
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1.3; n2.inputs['Detail'].default_value = 6.0
    L.new(tc.outputs['Object'], n1.inputs['Vector']); L.new(tc.outputs['Object'], n2.inputs['Vector'])
    # strata: a wave in z, warped by the large noise
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    wz = N.new('ShaderNodeMath'); wz.operation = 'MULTIPLY_ADD'; L.new(n1.outputs['Fac'], wz.inputs[0]); wz.inputs[1].default_value = 6.0
    L.new(sep.outputs['Z'], wz.inputs[2])
    st = N.new('ShaderNodeMath'); st.operation = 'SINE'
    sc_ = N.new('ShaderNodeMath'); sc_.operation = 'MULTIPLY'; sc_.inputs[1].default_value = 1.7
    L.new(wz.outputs[0], sc_.inputs[0]); L.new(sc_.outputs[0], st.inputs[0])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    L.new(n2.outputs['Fac'], mix.inputs['Factor'])
    mix.inputs[6].default_value = (*lk['rock'], 1); mix.inputs[7].default_value = (*lk['rock2'], 1)
    L.new(mix.outputs[2], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.92
    hh = N.new('ShaderNodeMath'); hh.operation = 'ADD'; L.new(n2.outputs['Fac'], hh.inputs[0]); L.new(st.outputs[0], hh.inputs[1])
    bm = N.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = 0.8; bm.inputs['Distance'].default_value = 0.8
    L.new(hh.outputs[0], bm.inputs['Height']); L.new(bm.outputs['Normal'], b.inputs['Normal'])
    return m


def ground_material(lk, name='GroundV16'):
    """soil with moss patches and paler stones at two scales, matching bump"""
    m = bpy.data.materials.new(name); nt, N, L = _nodes(m)
    out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled'); L.new(b.outputs[0], out.inputs['Surface'])
    tc = N.new('ShaderNodeTexCoord')
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 0.09; n1.inputs['Detail'].default_value = 6.0
    n2 = N.new('ShaderNodeTexVoronoi'); n2.inputs['Scale'].default_value = 1.6
    n3 = N.new('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value = 7.0; n3.inputs['Detail'].default_value = 4.0
    for n_ in (n1, n2, n3):
        L.new(tc.outputs['Object'], n_.inputs['Vector'])
    r1 = N.new('ShaderNodeMapRange'); r1.inputs['From Min'].default_value = 0.45; r1.inputs['From Max'].default_value = 0.6
    L.new(n1.outputs['Fac'], r1.inputs['Value'])
    c1 = N.new('ShaderNodeMix'); c1.data_type = 'RGBA'; L.new(r1.outputs['Result'], c1.inputs['Factor'])
    c1.inputs[6].default_value = (*lk['soil'], 1); c1.inputs[7].default_value = (*lk['moss'], 1)
    stn = N.new('ShaderNodeMapRange'); stn.inputs['From Min'].default_value = 0.10; stn.inputs['From Max'].default_value = 0.04
    L.new(n2.outputs['Distance'], stn.inputs['Value'])
    c2 = N.new('ShaderNodeMix'); c2.data_type = 'RGBA'; L.new(stn.outputs['Result'], c2.inputs['Factor'])
    L.new(c1.outputs[2], c2.inputs[6]); c2.inputs[7].default_value = (*lk['stone'], 1)
    # dark cracks between plates (a second voronoi's edges) and fine grit, so the moonlit pool reads as ground
    # (coordinates warped by a noise so the plates are irregular, not tiles; only a share of the edges are cracks)
    wn = N.new('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value = 0.4; wn.inputs['Detail'].default_value = 3.0
    L.new(tc.outputs['Object'], wn.inputs['Vector'])
    wv_ = N.new('ShaderNodeMix'); wv_.data_type = 'VECTOR'; wv_.inputs['Factor'].default_value = 0.9
    L.new(tc.outputs['Object'], wv_.inputs[4]); L.new(wn.outputs['Color'], wv_.inputs[5])
    vr2 = N.new('ShaderNodeTexVoronoi'); vr2.feature = 'DISTANCE_TO_EDGE'; vr2.inputs['Scale'].default_value = 0.8
    vr2.inputs['Randomness'].default_value = 1.0
    L.new(wv_.outputs[1], vr2.inputs['Vector'])
    ck0 = N.new('ShaderNodeMapRange'); ck0.inputs['From Min'].default_value = 0.035; ck0.inputs['From Max'].default_value = 0.0
    L.new(vr2.outputs['Distance'], ck0.inputs['Value'])
    cm = N.new('ShaderNodeTexNoise'); cm.inputs['Scale'].default_value = 0.6; L.new(tc.outputs['Object'], cm.inputs['Vector'])
    cmr = N.new('ShaderNodeMapRange'); cmr.inputs['From Min'].default_value = 0.5; cmr.inputs['From Max'].default_value = 0.6
    L.new(cm.outputs['Fac'], cmr.inputs['Value'])
    ck = N.new('ShaderNodeMath'); ck.operation = 'MULTIPLY'; L.new(ck0.outputs['Result'], ck.inputs[0]); L.new(cmr.outputs['Result'], ck.inputs[1])
    c3 = N.new('ShaderNodeMix'); c3.data_type = 'RGBA'; L.new(ck.outputs[0], c3.inputs['Factor'])
    L.new(c2.outputs[2], c3.inputs[6]); c3.inputs[7].default_value = (*lk['crack'], 1)
    gr = N.new('ShaderNodeTexNoise'); gr.inputs['Scale'].default_value = 40.0; L.new(tc.outputs['Object'], gr.inputs['Vector'])
    grm = N.new('ShaderNodeMapRange'); grm.inputs['To Min'].default_value = 0.6; grm.inputs['To Max'].default_value = 1.25
    L.new(gr.outputs['Fac'], grm.inputs['Value'])
    c4 = N.new('ShaderNodeMix'); c4.data_type = 'RGBA'; c4.blend_type = 'MULTIPLY'; c4.inputs['Factor'].default_value = 1.0
    L.new(c3.outputs[2], c4.inputs[6]); L.new(grm.outputs['Result'], c4.inputs[7])
    # metre-scale variation (gate C2 render 16-s3drop: lit by the beam, the even fine-grained floor read as pale
    # sand dunes): darker and paler fields of gravel and rock a few metres across, and the shore wet and dark
    # within a hand's height of the water, with a sheen
    mn = N.new('ShaderNodeTexNoise'); mn.inputs['Scale'].default_value = lk.get('ground_macro_scale', 0.07)
    mn.inputs['Detail'].default_value = 5.0; mn.inputs['Roughness'].default_value = 0.62
    L.new(tc.outputs['Object'], mn.inputs['Vector'])
    mm = N.new('ShaderNodeMapRange'); mm.inputs['From Min'].default_value = 0.32; mm.inputs['From Max'].default_value = 0.68
    mm.inputs['To Min'].default_value = 0.30; mm.inputs['To Max'].default_value = 1.5
    L.new(mn.outputs['Fac'], mm.inputs['Value'])
    geo = N.new('ShaderNodeNewGeometry'); sz = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sz.inputs[0])
    wet = N.new('ShaderNodeMapRange'); wet.interpolation_type = 'SMOOTHSTEP'
    wet.inputs['From Min'].default_value = 0.45; wet.inputs['From Max'].default_value = 0.05
    L.new(sz.outputs['Z'], wet.inputs['Value'])
    wk = N.new('ShaderNodeMapRange'); wk.inputs['To Min'].default_value = 1.0; wk.inputs['To Max'].default_value = 0.4
    L.new(wet.outputs['Result'], wk.inputs['Value'])
    mk = N.new('ShaderNodeMath'); mk.operation = 'MULTIPLY'; L.new(mm.outputs['Result'], mk.inputs[0]); L.new(wk.outputs['Result'], mk.inputs[1])
    c5 = N.new('ShaderNodeMix'); c5.data_type = 'RGBA'; c5.blend_type = 'MULTIPLY'; c5.inputs['Factor'].default_value = 1.0
    L.new(c4.outputs[2], c5.inputs[6]); L.new(mk.outputs[0], c5.inputs[7])
    rgh = N.new('ShaderNodeMapRange'); rgh.inputs['To Min'].default_value = 0.95; rgh.inputs['To Max'].default_value = 0.28
    L.new(wet.outputs['Result'], rgh.inputs['Value']); L.new(rgh.outputs['Result'], b.inputs['Roughness'])
    c4 = c5
    # the colony's carpet: leaves (dark green), buds/flowers too small to see one by one (pale specks), and the
    # petals that fell (pink specks, more as the film goes on: the material's 'petal_floor' value, set per frame)
    col = N.new('ShaderNodeAttribute'); col.attribute_name = 'pv_colony'
    sp = N.new('ShaderNodeTexVoronoi'); sp.inputs['Scale'].default_value = 26.0; L.new(tc.outputs['Object'], sp.inputs['Vector'])
    spm = N.new('ShaderNodeMapRange'); spm.inputs['From Min'].default_value = 0.16; spm.inputs['From Max'].default_value = 0.06
    L.new(sp.outputs['Distance'], spm.inputs['Value'])
    cc = N.new('ShaderNodeMix'); cc.data_type = 'RGBA'; L.new(spm.outputs['Result'], cc.inputs['Factor'])
    cc.inputs[6].default_value = (*lk['carpet'], 1); cc.inputs[7].default_value = (*lk['carpet_bud'], 1)
    pf = N.new('ShaderNodeValue'); pf.name = 'petal_floor'; pf.label = 'petal_floor'; pf.outputs[0].default_value = 0.0
    sp2 = N.new('ShaderNodeTexVoronoi'); sp2.inputs['Scale'].default_value = 41.0; L.new(tc.outputs['Object'], sp2.inputs['Vector'])
    thr = N.new('ShaderNodeMath'); thr.operation = 'MULTIPLY'; thr.inputs[1].default_value = 0.22; L.new(pf.outputs[0], thr.inputs[0])
    pk = N.new('ShaderNodeMath'); pk.operation = 'LESS_THAN'; L.new(sp2.outputs['Distance'], pk.inputs[0]); L.new(thr.outputs[0], pk.inputs[1])
    cp = N.new('ShaderNodeMix'); cp.data_type = 'RGBA'; L.new(pk.outputs[0], cp.inputs['Factor'])
    L.new(cc.outputs[2], cp.inputs[6]); cp.inputs[7].default_value = (*lk['carpet_petal'], 1)
    cmx = N.new('ShaderNodeMix'); cmx.data_type = 'RGBA'; L.new(col.outputs['Fac'], cmx.inputs['Factor'])
    L.new(c4.outputs[2], cmx.inputs[6]); L.new(cp.outputs[2], cmx.inputs[7])
    L.new(cmx.outputs[2], b.inputs['Base Color'])
    hh = N.new('ShaderNodeMath'); hh.operation = 'ADD'; L.new(n3.outputs['Fac'], hh.inputs[0]); L.new(stn.outputs['Result'], hh.inputs[1])
    hh2 = N.new('ShaderNodeMath'); hh2.operation = 'SUBTRACT'; L.new(hh.outputs[0], hh2.inputs[0]); L.new(ck.outputs[0], hh2.inputs[1])
    hh3 = N.new('ShaderNodeMath'); hh3.operation = 'MULTIPLY_ADD'; L.new(mn.outputs['Fac'], hh3.inputs[0])
    hh3.inputs[1].default_value = 3.0; L.new(hh2.outputs[0], hh3.inputs[2])         # the metre-scale fields, in relief
    hh = hh3
    bm = N.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = 0.7; bm.inputs['Distance'].default_value = 0.12
    L.new(hh.outputs[0], bm.inputs['Height']); L.new(bm.outputs['Normal'], b.inputs['Normal'])
    return m


def water_material(name='WaterV16'):
    m = bpy.data.materials.new(name); nt, N, L = _nodes(m)
    out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled'); L.new(b.outputs[0], out.inputs['Surface'])
    b.inputs['Base Color'].default_value = (0.002, 0.003, 0.004, 1); b.inputs['Roughness'].default_value = 0.025
    b.inputs['IOR'].default_value = 1.33
    if 'Specular IOR Level' in b.inputs:
        b.inputs['Specular IOR Level'].default_value = 0.5
    tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 0.35; nz.inputs['Detail'].default_value = 3.0
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.0, 3.0, 1.0)
    L.new(tc.outputs['Object'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], nz.inputs['Vector'])
    bm = N.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = 0.05; bm.inputs['Distance'].default_value = 0.05
    L.new(nz.outputs['Fac'], bm.inputs['Height']); L.new(bm.outputs['Normal'], b.inputs['Normal'])
    return m


def _emit(name, rgb, strength):
    m = bpy.data.materials.new(name); nt, N, L = _nodes(m)
    out = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*rgb, 1); e.inputs['Strength'].default_value = strength
    L.new(e.outputs[0], out.inputs['Surface'])
    return m, N, L, e


# ------------------------------------------------------------------------------------------------ parts
def colony_density(X, Y, step):
    """0..1: how densely the colony (v15_fx.field, the flowers the petals come from) covers the ground at grid
    points X, Y (spacing step) - the ground under the flowers (colony_v16: the field + the shore) is their carpet (render 16-r3: the flowers stood
    one by one on bare sand)"""
    import colony_v16
    P = colony_v16.colony()[0]
    xs, ys = X[:, 0], Y[0]
    H, _, _ = np.histogram2d(P[:, 0], P[:, 1], bins=[np.append(xs - step / 2, xs[-1] + step / 2), np.append(ys - step / 2, ys[-1] + step / 2)])
    for _ in range(2):                     # a little blur: the carpet's edge is soft
        H = (H + np.roll(H, 1, 0) + np.roll(H, -1, 0) + np.roll(H, 1, 1) + np.roll(H, -1, 1)) / 5.0
    full = step * step / 0.24 ** 2 * 0.75   # flowers per cell where the colony is dense
    return np.clip(H / full, 0.0, 1.0)


def build_terrain(lk, step=1.5):
    xs = np.arange(-WALL_R - 6, WALL_R + 6.1, step); ys = np.arange(-WALL_R - 6, 241.0, step)
    X, Y = np.meshgrid(xs, ys, indexing='ij'); Z = terrain_z(X, Y)
    V = np.column_stack([X.ravel(), Y.ravel(), Z.ravel()])
    ob = _mesh('Ground', V, _grid_faces(len(xs), len(ys)), ground_material(lk))
    a = ob.data.attributes.new('pv_colony', 'FLOAT', 'POINT')
    a.data.foreach_set('value', colony_density(X, Y, step).ravel().astype(np.float32))
    return ob


def build_boulders(lk, n=420, seed=21):
    g = np.random.default_rng(seed)
    x = g.uniform(-300, 300, n * 4); y = g.uniform(-320, 60, n * 4)
    land = (w.shore_y(x) - y > 3.0) & (np.hypot(x, y) < WALL_R - 8)
    away = (_in_box(x, y, FIELD, 6.0) < 0.05) & (np.hypot(x - PC_XY[0], y - PC_XY[1]) > 14.0)
    k = np.nonzero(land & away)[0][:n]
    s = np.exp(g.normal(0.4, 0.55, len(k))).clip(0.5, 7.0)
    # no stone between a cut's camera and the whale, nor at the lens (render 16-r2: a boulder hid S8's whale)
    keep = _clear_of_sightlines(np.column_stack([x[k], y[k], terrain_z(x[k], y[k])]), s * 1.25)
    k = k[keep]; s = s[keep]
    # an icosphere-ish base: subdivided octahedron, displaced
    V0, F0 = _ico(3)
    Vs, Fs = [], []
    for i, j in enumerate(k):
        sc = s[i] * np.array([1.0, g.uniform(0.7, 1.2), g.uniform(0.45, 0.8)])
        Vb = V0 * sc[None]
        Vb = Vb * (1.0 + 0.28 * Fbm(100 + i, dims=3, waves=12, octaves=3)(*(V0.T * 1.3)))[:, None]
        rot = g.uniform(0, 2 * math.pi); c, s_ = math.cos(rot), math.sin(rot)
        Vb = Vb @ np.array([[c, -s_, 0], [s_, c, 0], [0, 0, 1]]).T
        z0 = terrain_z(x[j], y[j]) - 0.3 * sc[2]
        Vs.append(Vb + np.array([x[j], y[j], z0])); Fs.append(F0 + i * len(V0))
    return _mesh('Boulders', np.vstack(Vs), np.vstack(Fs), bpy.data.materials.get('RockV16') or rock_material(lk))


def build_stones(lk, n=70000, seed=33, box=(-115.0, 45.0, -140.0, -45.0)):
    """the shore's loose stones, a hand to a knee high, half sunk, in drifts (gate C2 16-s123b: lit by the beam the
    smooth floor read as pale sand dunes - stones give it grain, shadow and scale). Instanced: a few rock shapes
    on points (Geometry Nodes), so tens of thousands cost little."""
    g = np.random.default_rng(seed)
    x = g.uniform(box[0], box[1], n * 3); y = g.uniform(box[2], box[3], n * 3)
    z = terrain_z(x, y)
    drift = Fbm(77, dims=2, waves=10, octaves=3)(x * 0.05, y * 0.05)            # drifts: denser here, bare there
    ok = (z > 0.06) & (_in_box(x, y, FIELD, 2.0) < 0.05) & (g.random(len(x)) < np.clip(0.25 + 0.9 * drift, 0.0, 1.0))
    # not at a lens
    for c, _ in _sightlines(step=1.0):
        ok &= np.hypot(x - c[0], y - c[1]) > 0.8
    k = np.nonzero(ok)[0][:n]
    x, y, z = x[k], y[k], z[k]
    sc_ = np.exp(g.normal(-2.0, 0.6, len(k))).clip(0.03, 0.6)      # render 16-stones: (-1.7, .65) up to .9 m read as rubble
    # the shapes
    coll = bpy.data.collections.new('StoneShapes')
    V0, F0 = _ico(3)
    rm = bpy.data.materials.get('RockV16') or rock_material(lk)
    for v in range(6):
        Vb = V0 * np.array([1.0, g.uniform(0.6, 1.0), g.uniform(0.3, 0.55)])[None]
        Vb = Vb * (1.0 + 0.3 * Fbm(300 + v, dims=3, waves=10, octaves=3)(*(V0.T * 1.6)))[:, None]
        ob = _mesh(f'Stone{v}', Vb, F0, rm)
        for c_ in list(ob.users_collection):
            c_.objects.unlink(ob)
        coll.objects.link(ob)
    me = bpy.data.meshes.new('StonePoints'); me.vertices.add(len(k))
    P = np.column_stack([x, y, z - 0.25 * sc_ * 0.5]).astype(np.float32)
    me.vertices.foreach_set('co', P.ravel())
    me.attributes.new('variant', 'INT', 'POINT').data.foreach_set('value', g.integers(0, 6, len(k)).astype(np.int32))
    me.attributes.new('rot', 'FLOAT', 'POINT').data.foreach_set('value', g.uniform(0, 2 * math.pi, len(k)).astype(np.float32))
    me.attributes.new('scl', 'FLOAT', 'POINT').data.foreach_set('value', sc_.astype(np.float32))
    pts = bpy.data.objects.new('Stones', me); bpy.context.scene.collection.objects.link(pts)
    ng = bpy.data.node_groups.new('StoneInst', 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N, L = ng.nodes, ng.links
    gi = N.new('NodeGroupInput'); go = N.new('NodeGroupOutput')
    ci = N.new('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value = coll
    ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True
    iop = N.new('GeometryNodeInstanceOnPoints'); iop.inputs['Pick Instance'].default_value = True
    def attr(nm, typ):
        a_ = N.new('GeometryNodeInputNamedAttribute'); a_.data_type = typ; a_.inputs['Name'].default_value = nm; return a_.outputs['Attribute']
    cx = N.new('ShaderNodeCombineXYZ'); L.new(attr('rot', 'FLOAT'), cx.inputs['Z'])
    L.new(gi.outputs[0], iop.inputs['Points']); L.new(ci.outputs['Instances'], iop.inputs['Instance'])
    L.new(attr('variant', 'INT'), iop.inputs['Instance Index']); L.new(cx.outputs[0], iop.inputs['Rotation'])
    L.new(attr('scl', 'FLOAT'), iop.inputs['Scale']); L.new(iop.outputs['Instances'], go.inputs[0])
    md = pts.modifiers.new('StoneInst', 'NODES'); md.node_group = ng
    print(f'  stones: {len(k)}', flush=True)
    return pts


def _sightlines(step=0.5):
    """(camera, whale) pairs over every cut of v16_cuts (whale None where the cut has none)"""
    import v16_cuts as vc
    out = []
    for name, (s0, s1, t0, beat, camf) in vc.CUTS.items():
        for ft in np.arange(0.0, s1 - s0 + 1e-6, step):
            t = (t0 + ft) if t0 is not None else ft
            c = np.asarray(camf(t)[0], float)
            out.append((c, vc.whale_pt(t) if t0 is not None else None))
    return out


def _clear_of_sightlines(B, R, near=3.0, body=7.0):
    """keep-mask: False for a stone (centre B, radius R) at a camera or on the line from it to the whale (the line
    widens to the whale's half-length at its end)"""
    keep = np.ones(len(B), bool)
    for c, wp in _sightlines():
        keep &= np.linalg.norm(B - c, axis=1) > R + near
        if wp is not None:
            d = wp - c; L2 = float(d @ d)
            u = np.clip((B - c) @ d / L2, 0.0, 1.0)
            dist = np.linalg.norm(B - (c + u[:, None] * d), axis=1)
            keep &= dist > R + 1.0 + body * u
    return keep


def _ico(sub):
    V = np.array([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], float)
    F = np.array([(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
    for _ in range(sub):
        Vl = list(map(tuple, V)); idx = {}; Fn = []
        def mid(a, b):
            key = (min(a, b), max(a, b))
            if key not in idx:
                p = (np.array(Vl[a]) + np.array(Vl[b])) / 2; Vl.append(tuple(p / np.linalg.norm(p))); idx[key] = len(Vl) - 1
            return idx[key]
        for a, b, c in F:
            ab, bc, ca = mid(a, b), mid(b, c), mid(c, a)
            Fn += [(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)]
        V = np.array(Vl); F = np.array(Fn)
    return V, F


def build_wall(lk, nu=720, dz=3.0):
    zs = np.arange(-4.0, w.TOP_Z + 4.0, dz); ang = np.linspace(0, 2 * math.pi, nu, endpoint=False)
    A, Z = np.meshgrid(ang, zs, indexing='ij')
    arc = A * WALL_R
    # buttresses and recesses (large, vertical), strata (horizontal), rubble at the foot
    dr = 22.0 * _NW(arc, Z * 0.35, scale=140.0) + 7.0 * _NW(arc + 500, Z, scale=30.0) + 1.6 * np.sin(Z / 2.3 + 2.0 * _NC(arc, Z, scale=60.0))
    dr += 18.0 * (1.0 - _smooth(Z / 30.0))                       # the foot slopes out
    R = WALL_R + dr
    V = np.column_stack([(R * np.cos(A)).ravel(), (R * np.sin(A)).ravel(), Z.ravel()])
    F = _grid_faces(nu, len(zs))
    F = np.vstack([F, np.column_stack([((nu - 1) * len(zs) + np.arange(len(zs) - 1)), np.arange(len(zs) - 1),
                                       np.arange(1, len(zs)), ((nu - 1) * len(zs) + np.arange(1, len(zs)))])])
    return _mesh('CaveWall', V, F, bpy.data.materials.get('RockV16') or rock_material(lk))


def _rim_ring(k, z, jitter, seed, step=2.0):
    """the fissure's outline at half-width ratio k, every ~step m, pushed out/in by a smooth noise (a rock lip)"""
    ys = np.arange(w.FISSURE[0][0], w.FISSURE[-1][0] + 0.1, step)
    yt = np.array([r[0] for r in w.FISSURE]); c = np.array([(r[1] + r[2]) / 2 for r in w.FISSURE]); h = np.array([(r[2] - r[1]) / 2 for r in w.FISSURE])
    cc = np.interp(ys, yt, c); hh = np.interp(ys, yt, h) * k
    # round the ends: shrink the half-width toward the first/last rows
    endk = np.sqrt(np.clip(np.minimum(ys - ys[0], ys[-1] - ys) / 6.0, 0.0, 1.0)) * 0.85 + 0.15
    hh = hh * endk
    L_ = np.column_stack([cc - hh, ys]); R_ = np.column_stack([cc + hh, ys])
    P = np.vstack([L_, R_[::-1]])
    C = P.mean(0)
    d = P - C; n = d / np.linalg.norm(d, axis=1, keepdims=True)
    t = np.arange(len(P)) * step
    P = P + n * (jitter * _N3(t + seed, np.full_like(t, z), scale=14.0))[:, None]
    return P, C


def _ring_slab(name, ring, C, scales, z, mat, drop):
    """a slab as rings scaled out from the opening's centre (star-shaped round C)"""
    m = len(ring); Vs = []
    for s_ in scales:
        P = C + (ring - C) * s_
        Z = np.full(len(P), z)
        if drop:
            dist = np.linalg.norm((ring - C) * (s_ - 1.0), axis=1)
            dz = (10.0 * (0.5 + 0.5 * _NC(P[:, 0], P[:, 1], scale=70.0)) + 4.0 * np.abs(_N2(P[:, 0], P[:, 1], scale=18.0)))
            Z = z - dz * _smooth(dist / 25.0) - 1.5 * _smooth(dist / 4.0)
        Vs.append(np.column_stack([P, Z]))
    V = np.vstack(Vs)
    F = [(j * m + i, j * m + (i + 1) % m, (j + 1) * m + (i + 1) % m, (j + 1) * m + i) for j in range(len(scales) - 1) for i in range(m)]
    return _mesh(name, V, np.array(F), mat)


def build_canopy(lk, step=3.0):
    rock = bpy.data.materials.get('RockV16') or rock_material(lk)
    # the ceiling at RIM_Z: rings round the fissure's outline (a smooth, ragged lip - not a grid's stair-steps),
    # hanging down in lumps and ribs, heavier further from the opening
    ring0, C0 = _rim_ring(1.0, w.RIM_Z, jitter=3.0, seed=0.0)
    scales = np.array([1.0, 1.03, 1.08, 1.16, 1.3, 1.5, 1.8, 2.3, 3.0, 4.0, 5.5, 7.5, 10.0, 14.0])
    _ring_slab('Canopy190', ring0, C0, scales, w.RIM_Z, rock, drop=True)
    # slot walls between the rims: the same rings, the half-width narrowing to TOP_NARROW, the lip noise blending
    zs = np.linspace(w.RIM_Z, w.TOP_Z, 14); ring = []
    for z in zs:
        u = (z - w.RIM_Z) / (w.TOP_Z - w.RIM_Z)
        P, _ = _rim_ring(1.0 + (w.TOP_NARROW - 1.0) * u, z, jitter=3.0 - u, seed=40.0 * u)
        ring.append(np.column_stack([P, np.full(len(P), z)]))
    m_ = len(ring[0]); V = np.vstack(ring)
    F = [(j * m_ + i, j * m_ + (i + 1) % m_, (j + 1) * m_ + (i + 1) % m_, (j + 1) * m_ + i) for j in range(len(zs) - 1) for i in range(m_)]
    _mesh('SlotWall', V, np.array(F), rock)
    # the top slab at TOP_Z round the narrow rim (seen only through the slot)
    ring1, C1 = _rim_ring(w.TOP_NARROW, w.TOP_Z, jitter=2.0, seed=40.0)
    _ring_slab('Canopy230', ring1, C1, scales * 1.0, w.TOP_Z, rock, drop=False)


def build_water():
    e = WALL_R + 20
    ob = _mesh('Water', [(-e, -e, 0.02), (e, -e, 0.02), (e, e, 0.02), (-e, e, 0.02)], [(0, 1, 2, 3)], water_material(), smooth=False)
    # the mirror needs the scene mirrored: screen-space rays that leave the frame fell back to the empty world, so the
    # lake showed a black slab with straight edges under the horizon (gate D S2, d2s S2) - a planar probe on the
    # surface renders the cave's reflection itself
    try:
        pd = bpy.data.lightprobes.new('LakeMirror', 'PLANE')
        po = bpy.data.objects.new('LakeMirror', pd); bpy.context.scene.collection.objects.link(po)
        po.location = (0.0, 0.0, 0.02); po.scale = (e, e, 1.0)
        for k, v in (('clip_start', 0.05), ('influence_distance', 0.5)):
            try:
                setattr(pd, k, v)
            except Exception:
                pass
    except Exception as ex:
        print('  lake: no planar probe -', ex)
    return ob


def build_sky(lk):
    """navy dome beyond the opening, the moon disc facing the cave, its glow"""
    Rd = 2500.0; cz = w.TOP_Z; nu, nv = 48, 12
    V = [(0.0, 137.0, cz + Rd)]
    for j in range(1, nv + 1):
        el = math.pi / 2 * (1 - j / nv)
        for i in range(nu):
            az = 2 * math.pi * i / nu
            V.append((Rd * math.cos(el) * math.cos(az), 137.0 + Rd * math.cos(el) * math.sin(az), cz + Rd * math.sin(el)))
    F = []
    for j in range(nv - 1):
        a0 = 1 + j * nu; a1 = a0 + nu
        F += [(a0 + i, a0 + (i + 1) % nu, a1 + (i + 1) % nu, a1 + i) for i in range(nu)]
    m, N, L, e = _emit('NightSkyV16', lk['sky_low'], 1.0)
    geo = N.new('ShaderNodeNewGeometry'); sz = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sz.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = cz; mr.inputs['From Max'].default_value = cz + Rd * 0.8
    L.new(sz.outputs['Z'], mr.inputs['Value'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(mr.outputs['Result'], mx.inputs['Factor'])
    mx.inputs[6].default_value = (*lk['sky_low'], 1); mx.inputs[7].default_value = (*lk['sky_high'], 1)
    L.new(mx.outputs[2], e.inputs['Color'])
    for ob_ in (_mesh('NightSky', V, F, m, smooth=False), _mesh('NightSkyCap', V, [(0, 1 + (i + 1) % nu, 1 + i) for i in range(nu)], m, smooth=False)):
        _no_shadow(ob_)
    # the moon: a disc at MOON_P facing the cave's centre, a faint face, and a soft halo disc behind it
    d = MOON_P - np.array([-20.0, -60.0, 10.0]); d /= np.linalg.norm(d)
    ex = np.cross(d, [0, 0, 1.0]); ex /= np.linalg.norm(ex); ey = np.cross(ex, d)
    def disc(name, R, mat, off=0.0, n=64):
        C = MOON_P + d * off
        V = [tuple(C)] + [tuple(C + R * (math.cos(a) * ex + math.sin(a) * ey)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]
        return _no_shadow(_mesh(name, V, [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)], mat, smooth=False))
    mm, N, L, e = _emit('MoonV16', (1.0, 0.97, 0.90), lk['moon_emit'])
    tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.25; nz.inputs['Detail'].default_value = 5.0
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 0.78; mr.inputs['To Max'].default_value = 1.0
    L.new(nz.outputs['Fac'], mr.inputs['Value'])
    k_ = N.new('ShaderNodeMath'); k_.operation = 'MULTIPLY'; k_.inputs[1].default_value = lk['moon_emit']
    L.new(mr.outputs['Result'], k_.inputs[0]); L.new(k_.outputs[0], e.inputs['Strength'])
    disc('MoonDisc', lk['moon_r'], mm)
    hm, N, L, e = _emit('MoonHalo', (0.55, 0.65, 0.95), lk['halo'])
    # halo: emission falling off with radius (a disc 6x the moon, blended)
    tc = N.new('ShaderNodeTexCoord'); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'
    L.new(tc.outputs['Object'], ln.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = lk['moon_r']; mr.inputs['From Max'].default_value = lk['moon_r'] * 6
    mr.inputs['To Min'].default_value = 1.0; mr.inputs['To Max'].default_value = 0.0; mr.interpolation_type = 'SMOOTHSTEP'
    L.new(ln.outputs['Value'], mr.inputs['Value'])
    pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.0; L.new(mr.outputs['Result'], pw.inputs[0])
    k_ = N.new('ShaderNodeMath'); k_.operation = 'MULTIPLY'; k_.inputs[1].default_value = lk['halo']
    L.new(pw.outputs[0], k_.inputs[0]); L.new(k_.outputs[0], e.inputs['Strength'])
    ob = disc('MoonHalo', lk['moon_r'] * 6, hm, off=8.0)
    ob.location = (0, 0, 0)
    # object coords of the halo are world-ish (mesh at its place): re-centre the mesh on the moon for the falloff
    me = ob.data; Vh = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', Vh); Vh = Vh.reshape(-1, 3)
    C = MOON_P + d * 8.0; me.vertices.foreach_set('co', (Vh - C).ravel().astype(np.float32)); ob.location = Vector(tuple(C))


def _beam_streaks(N, L, lk):
    """density factor (mean ~1) for the cave's air: dust in streaks that run along the moon's direction, so the
    beam breaks into shafts (gate C1: the column was a flat, even wedge of blue with ruled edges). A noise of the
    position projected on the plane across the beam: constant along it, varying across it."""
    amp = lk.get('air_streak', 0.0)
    if amp <= 0:
        return None
    d = np.asarray(w.MOON_DIR, float)
    tc = N.new('ShaderNodeTexCoord')
    dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    L.new(tc.outputs['Object'], dot.inputs[0]); dot.inputs[1].default_value = tuple(d)
    sc_ = N.new('ShaderNodeVectorMath'); sc_.operation = 'SCALE'; sc_.inputs[0].default_value = tuple(d)
    L.new(dot.outputs['Value'], sc_.inputs['Scale'])
    pp = N.new('ShaderNodeVectorMath'); pp.operation = 'SUBTRACT'
    L.new(tc.outputs['Object'], pp.inputs[0]); L.new(sc_.outputs[0], pp.inputs[1])
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = lk.get('air_streak_scale', 0.11)
    nz.inputs['Detail'].default_value = 4.0; nz.inputs['Roughness'].default_value = 0.6
    L.new(pp.outputs[0], nz.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'
    mr.inputs['From Min'].default_value = 0.30; mr.inputs['From Max'].default_value = 0.70
    mr.inputs['To Min'].default_value = 1.0 - amp; mr.inputs['To Max'].default_value = 1.0 + amp
    L.new(nz.outputs['Fac'], mr.inputs['Value'])
    return mr.outputs['Result']


def build_air(lk):
    sc = bpy.context.scene
    wo = bpy.data.worlds.new('CaveNightV16'); sc.world = wo
    try:
        wo.use_nodes = True
    except Exception:
        pass
    bgn = next(n for n in wo.node_tree.nodes if n.type == 'BACKGROUND')
    bgn.inputs['Color'].default_value = (*lk['bg'], 1); bgn.inputs['Strength'].default_value = 1.0
    air = bpy.data.materials.new('CaveAirV16'); nt, N, L = _nodes(air)
    out = N.new('ShaderNodeOutputMaterial'); vol = N.new('ShaderNodeVolumePrincipled')
    vol.inputs['Density'].default_value = lk['vol_density']; vol.inputs['Anisotropy'].default_value = lk['vol_aniso']
    vol.inputs['Color'].default_value = (*lk['air_color'], 1)
    L.new(vol.outputs['Volume'], out.inputs['Volume'])
    st = _beam_streaks(N, L, lk)
    if st is not None:
        dmu = N.new('ShaderNodeMath'); dmu.operation = 'MULTIPLY'; dmu.inputs[1].default_value = lk['vol_density']
        L.new(st, dmu.inputs[0]); L.new(dmu.outputs[0], vol.inputs['Density'])
    e = WALL_R + 5; z0, z1 = -1.0, w.TOP_Z - 1.0
    V = [(-e, -e, z0), (e, -e, z0), (e, e, z0), (-e, e, z0), (-e, -e, z1), (e, -e, z1), (e, e, z1), (-e, e, z1)]
    F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    _mesh('CaveAir', V, F, air, smooth=False)
    # dust in the moon's column: an isotropic haze round the beam, so the column reads from any side (the
    # air's forward scattering alone shows it only looking toward the moon)
    if lk.get('beam_haze', 0.0) > 0:
        hz = bpy.data.materials.new('BeamHazeV16'); nt2, N2, L2 = _nodes(hz)
        o2 = N2.new('ShaderNodeOutputMaterial'); vs = N2.new('ShaderNodeVolumeScatter')
        vs.inputs['Density'].default_value = lk['beam_haze']; vs.inputs['Anisotropy'].default_value = 0.0
        vs.inputs['Color'].default_value = (*lk['air_color'], 1); L2.new(vs.outputs[0], o2.inputs['Volume'])
        # density falls off smoothly with the distance from the beam's axis (render 16-r6: a box of haze showed
        # its straight edge as a dark band where it ended); the box itself is the whole cave
        tc2 = N2.new('ShaderNodeTexCoord')
        A = np.array(lk.get('beam_axis_p', (-7.9, -86.1, 0.0))); d = np.asarray(w.MOON_DIR, float)
        sub = N2.new('ShaderNodeVectorMath'); sub.operation = 'SUBTRACT'; L2.new(tc2.outputs['Object'], sub.inputs[0])
        sub.inputs[1].default_value = tuple(A)
        crs = N2.new('ShaderNodeVectorMath'); crs.operation = 'CROSS_PRODUCT'; L2.new(sub.outputs[0], crs.inputs[0])
        crs.inputs[1].default_value = tuple(d)
        ln = N2.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L2.new(crs.outputs[0], ln.inputs[0])
        r0, r1 = lk.get('beam_haze_r', (45.0, 95.0))
        fo = N2.new('ShaderNodeMapRange'); fo.interpolation_type = 'SMOOTHSTEP'
        fo.inputs['From Min'].default_value = r1; fo.inputs['From Max'].default_value = r0
        L2.new(ln.outputs['Value'], fo.inputs['Value'])
        dm = N2.new('ShaderNodeMath'); dm.operation = 'MULTIPLY'; dm.inputs[1].default_value = lk['beam_haze']
        L2.new(fo.outputs['Result'], dm.inputs[0])
        st2 = _beam_streaks(N2, L2, lk)
        if st2 is not None:
            dm2 = N2.new('ShaderNodeMath'); dm2.operation = 'MULTIPLY'; L2.new(dm.outputs[0], dm2.inputs[0])
            L2.new(st2, dm2.inputs[1]); dm = dm2
        L2.new(dm.outputs[0], vs.inputs['Density'])
        e2 = WALL_R + 5
        x0, x1, y0, y1, za, zb = lk.get('beam_haze_box', (-e2, e2, -e2, e2, 0.0, 188.0))
        V = [(x0, y0, za), (x1, y0, za), (x1, y1, za), (x0, y1, za), (x0, y0, zb), (x1, y0, zb), (x1, y1, zb), (x0, y1, zb)]
        _mesh('BeamHaze', V, F, hz, smooth=False)
    # the beam's bounce: the moonlit pool (lake + shore) lights the cave softly from below - EEVEE has no global
    # bounce at this scale, so one large up-facing area light stands in for it (render gate C1: under the canopy
    # the whale was black on black in S2 / S3, the "boss" passing over the party unreadable)
    if lk.get('bounce', 0.0) > 0:
        bd = bpy.data.lights.new('BeamBounce', 'AREA'); bd.shape = 'DISK'; bd.size = lk.get('bounce_size', 70.0)
        bd.energy = lk['bounce']; bd.color = lk['moon_color']
        try:
            bd.use_shadow = True
        except Exception:
            pass
        bo = bpy.data.objects.new('BeamBounce', bd); sc.collection.objects.link(bo)
        px, py = lk.get('beam_axis_p', (-7.9, -86.1, 0.0))[:2]
        bo.location = (px, py, float(terrain_z(px, py)) + 0.5)
        bo.rotation_euler = (math.pi, 0.0, 0.0)                     # facing up
    # the lake's glint: the far side of the cave, lit by the beam's bounce, seen in the lake as a long broken band
    # of light from the party's shore. EEVEE does not mirror the haze, so the lake stayed black and the dark whale
    # coming under it could not be seen (gate C2, S3) - a reflection-only light (no diffuse, no volume) stands in
    # for that bright far side: the whale's back and its wake read against the band
    if lk.get('lake_glint', 0.0) > 0:
        gd = bpy.data.lights.new('LakeGlint', 'AREA'); gd.shape = 'RECTANGLE'
        gd.size, gd.size_y = lk.get('glint_size', (120.0, 24.0)); gd.energy = lk['lake_glint']; gd.color = lk['moon_color']
        for nm, v in (('diffuse_factor', 0.0), ('volume_factor', 0.0), ('specular_factor', 1.0)):
            try:
                setattr(gd, nm, v)
            except Exception:
                pass
        go_ = bpy.data.objects.new('LakeGlint', gd); sc.collection.objects.link(go_)
        gp = np.array(lk.get('glint_pos', (20.0, 60.0, 14.0)), float); go_.location = tuple(gp)
        to = np.array([PC_XY[0], PC_XY[1], 0.0]) - gp
        go_.rotation_mode = 'QUATERNION'; go_.rotation_quaternion = Vector(tuple(to)).to_track_quat('-Z', 'Z')
        # renders 16-glint..glint4: in the mirror lake any light shows as a hard white slab, however faint or rough;
        # so the lake does not see it (light linking: the water excluded, all else lit) - it gives the whale's wet
        # back and the shore their cold sheen, and the lake stays the black mirror that shows them
        wat = bpy.data.objects.get('Water')
        if wat is not None:
            try:
                rc = bpy.data.collections.new('LakeGlintRecv'); rc.objects.link(wat)
                go_.light_linking.receiver_collection = rc
                rc.collection_objects[0].light_linking.link_state = 'EXCLUDE'
            except Exception as e:
                print('  lake glint: no light linking -', e)
    ld = bpy.data.lights.new('Moon', 'SUN'); ld.energy = lk['moon_strength']; ld.color = lk['moon_color']
    ld.angle = math.radians(0.6)
    mo = bpy.data.objects.new('Moon', ld); sc.collection.objects.link(mo)
    mo.rotation_mode = 'QUATERNION'
    mo.rotation_quaternion = Vector(tuple(-w.MOON_DIR)).to_track_quat('-Z', 'Y')


def setup_eevee(samples=32, res=1280):
    sc = bpy.context.scene
    try:
        sc.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        sc.render.engine = 'BLENDER_EEVEE_NEXT'
    ee = sc.eevee
    for k, v in dict(taa_render_samples=samples, volumetric_start=1.0, volumetric_end=700.0, volumetric_tile_size='4',
                     volumetric_samples=96, volumetric_sample_distribution=0.35, volumetric_shadow_samples=32,
                     use_volumetric_shadows=True, use_raytracing=True, shadow_pool_size='1024').items():
        try:
            setattr(ee, k, v)
        except Exception:
            pass
    try:
        ee.ray_tracing_options.resolution_scale = '2'
    except Exception:
        pass
    sc.render.resolution_x = res; sc.render.resolution_y = res * 9 // 16


def build(look=None, parts=('terrain', 'boulders', 'wall', 'canopy', 'water', 'sky', 'air')):
    lk = dict(LOOK_W); lk.update(look or {})
    rock_material(lk)
    if 'terrain' in parts:
        build_terrain(lk)
    if 'boulders' in parts:
        build_boulders(lk)
        if lk.get('stones', 0) > 0:
            build_stones(lk, n=int(lk['stones']))
    if 'wall' in parts:
        build_wall(lk)
    if 'canopy' in parts:
        build_canopy(lk)
    if 'water' in parts:
        build_water()
    if 'sky' in parts:
        build_sky(lk)
    if 'air' in parts:
        build_air(lk)
    sc = bpy.context.scene
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = lk['exposure']
    return lk
