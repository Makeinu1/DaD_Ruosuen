"""v16 whale look (200-point plan, stage 3, root causes R1/R3; Claude's decision 4 of 2026-12-01):

  "drop the all-over pink: a white, warm core shows through the skin, pale sakura in the thin fins and flukes and
   in patterns (ventral grooves, lateral dot rows, fin edges); the gold wave runs through those patterns"

v15 made the whale an emission-only shape (it ignored the moon, its colour was a ramp along the body). Here the
whale is a lit skin first (albedo + normal map, the moon and the scene light it) with a light inside it:

  * core   warm white, strongest where the skin faces us and thinnest in the gouache albedo (strokes stay
           darker = the light shows through the skin, it is not paint); dim at grazing angles -> the body stays
           round inside its own glow
  * thin   fins and flukes are thin plates the light passes through: pale sakura, even, a little brighter at
           their edges (a lantern's paper)
  * marks  ventral grooves (lines under the throat), two lateral dot rows, the fin edges: pale sakura, and the
           gold wave (pv_hue, set per frame by the caller) runs only through these
  * the eye and the skin right round it stay dark (pv_eyering, as v21)

Per-vertex data is baked once from the rest mesh (body frame: x head, y left, z up):
  pv_rest (vector)  rest position, so the procedural marks stay on the skin while the spine rig bends it
  pv_thin           0 body .. 1 thin plate (from the vertical thickness of the mesh at the vertex's x, y)
  pv_edge           1 at a thin plate's outline .. 0 inside
  pv_belly          0 flank/back .. 1 underside (rest normal z)

  attrs = bake_rest_attrs(me)          # numpy, once
  build_material(mat, look)            # every skin material of the whale; look keys below (LOOK_V16)
  set_glow(me, glow, hue=None)         # per frame: pv_glow (0..1 per vertex or scalar), pv_hue (gold wave)
"""
import math
import numpy as np

try:
    import bpy  # noqa: F401
except ImportError:          # the bake is plain numpy and can be checked outside Blender
    bpy = None

LOOK_V16 = dict(
    core=(1.0, 0.80, 0.58),        # warm white (linear; reads as a warm cream after the view transform)
    core_emit=1.4,                 # emission strength of the core at full glow, facing
    core_grazing=0.06,             # share of the core left at grazing angles
    core_pow=3.2,
    core_mottle=0.3, mottle_scale=0.35,   # share of the core that varies over the skin, noise scale (per m)
    core_x=0.5, core_span=(2.0, 10.0), core_ends=0.30,   # body x of the light's centre, fall-off, share left at the ends
    core_tex=0.5,                  # how much the albedo strokes shade the light (0 none .. 1 all; render 16-r5: at 0.9
                                   # the painted throat grooves lit as stripes from below)
    tex_lo=0.05, tex_hi=0.14,      # v21 albedo luminance range of strokes .. clear skin
    rim_emit=0.7,
    gold_core=0.6,                 # the wave also warms the core it passes
    thin=(1.0, 0.66, 0.70),        # pale sakura in the fins and flukes (linear; render 16-s7d: (1, .42, .52) with the
                                   # edges at 1.3 read as pink neon tubes round the flukes)
    thin_emit=1.0,
    edge_emit=0.45,                # render 16-r3: 2.4 drew the fins as neon outlines
    mark=(1.0, 0.58, 0.62),        # pale sakura in the marks (linear)
    back_dim=0.75, back_z=(0.4, 2.6),   # the back's share of the core taken away, over this rest height (m)
    dot_k=0.55,                    # the lateral dots' share of the mark light (at 1 they read as stitching)
    edge_k=0.3,                    # the fin edges' share of the mark light (gate C2, S8-S9: at 1, x mark_emit 3, the
                                   # flukes were still drawn in neon against the snow)
    mark_emit=3.0,
    gold=(1.0, 0.52, 0.12),        # the wave (linear)
    gold_emit=10.0,
    skin_rough=0.48,
    skin_sss=0.12,
    skin_tint=(0.55, 0.62, 0.72),  # the albedo is multiplied by this (cool slate, so the core reads warm)
    groove_pitch=0.30,             # m between ventral grooves (across y)
    groove_k=0.28,                 # the grooves' share of the mark light (render 16-r4: at 1 the throat was a striped lamp)
    groove_x=(0.5, 10.6),          # ventral grooves run from the navel area to the chin
    flank_z=-0.2, flank_h=2.0,     # the flank's middle height and half-height (m, rest frame; v21: z -3.4..2.8)
    dot_rows=(0.30, -0.25),        # lateral dot rows: height above/below the flank's middle (share of half-height)
    dot_pitch=0.75, dot_r=0.085,   # m
    dot_x=(-8.0, 8.5),
)


def _smooth(u):
    u = np.clip(u, 0.0, 1.0); return u * u * (3 - 2 * u)


def bake_rest_arrays(V, N=None, cell=0.20, thin_t=(0.35, 0.9)):
    """numpy: per-vertex thin / edge / belly from rest vertices V (n,3) and rest normals N (n,3)."""
    x, y, z = V[:, 0], V[:, 1], V[:, 2]
    ix = np.floor((x - x.min()) / cell).astype(int); iy = np.floor((y - y.min()) / cell).astype(int)
    nx, ny = ix.max() + 1, iy.max() + 1
    zmax = np.full((nx, ny), -np.inf); zmin = np.full((nx, ny), np.inf)
    np.maximum.at(zmax, (ix, iy), z); np.minimum.at(zmin, (ix, iy), z)
    occ = np.isfinite(zmax)
    th = np.where(occ, zmax - zmin, 0.0)
    # a cell's thickness from its 3x3 neighbourhood max (a vertex on a thin cell's side of the body reads thick)
    pad = np.pad(th, 1)
    nb = np.max([pad[1 + dx:1 + dx + nx, 1 + dy:1 + dy + ny] for dx in (-1, 0, 1) for dy in (-1, 0, 1)], axis=0)
    thin_cell = 1.0 - _smooth((nb - thin_t[0]) / (thin_t[1] - thin_t[0]))
    thin = thin_cell[ix, iy]
    # outline: occupied cells with an empty cell within 2 cells
    po = np.pad(occ, 2)
    empty_near = np.zeros_like(occ)
    for dx in range(-2, 3):
        for dy in range(-2, 3):
            empty_near |= ~po[2 + dx:2 + dx + nx, 2 + dy:2 + dy + ny]
    edge = (empty_near & occ).astype(float)[ix, iy] * thin
    if N is None:
        belly = _smooth((-(z - 0.5 * (z.min() + z.max()))) / 2.0)
    else:
        belly = _smooth((-N[:, 2] - 0.25) / 0.5)
    return thin.astype(np.float32), edge.astype(np.float32), (belly * (1 - thin)).astype(np.float32)


def relax(f, E, n, iters):
    """Laplacian smoothing of a per-vertex field along mesh edges E (m,2)"""
    f = np.asarray(f, np.float64).copy()
    deg = np.bincount(E.ravel(), minlength=n).astype(np.float64) + 1e-9
    for _ in range(iters):
        acc = np.zeros(n); np.add.at(acc, E[:, 0], f[E[:, 1]]); np.add.at(acc, E[:, 1], f[E[:, 0]])
        f = 0.5 * f + 0.5 * acc / deg
    return f.astype(np.float32)


def bake_rest_attrs(me):
    """Blender: bake pv_rest / pv_thin / pv_edge / pv_belly on the mesh from its current (rest) vertices."""
    n = len(me.vertices)
    V = np.empty(n * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
    N = np.empty(n * 3); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
    thin, edge, belly = bake_rest_arrays(V, N)
    # the grid makes stair-steps where a plate meets the body: relax the fields over the mesh's own edges
    E = np.empty(len(me.edges) * 2, np.int64); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2)
    thin, edge, belly = (relax(f, E, n, it) for f, it in ((thin, 12), (edge, 4), (belly, 6)))
    def put(name, typ, vals):
        a = me.attributes.get(name) or me.attributes.new(name, typ, 'POINT')
        a.data.foreach_set('vector' if typ == 'FLOAT_VECTOR' else 'value', np.asarray(vals, np.float32).ravel())
    put('pv_rest', 'FLOAT_VECTOR', V); put('pv_thin', 'FLOAT', thin); put('pv_edge', 'FLOAT', edge)
    put('pv_belly', 'FLOAT', belly); put('pv_alpha', 'FLOAT', np.ones(n))     # pv_alpha: the body going into the moon's light
    for nm in ('pv_glow', 'pv_hue'):
        if me.attributes.get(nm) is None:
            me.attributes.new(nm, 'FLOAT', 'POINT')
    return dict(V=V, thin=thin, edge=edge, belly=belly)


def set_glow(me, glow, hue=None, alpha=None):
    """glow, hue, alpha: one number or one per vertex (the light travels over the body: render_v16.glow_at)"""
    n = len(me.vertices)
    if alpha is not None:
        me.attributes['pv_alpha'].data.foreach_set('value', np.broadcast_to(np.asarray(alpha, np.float32), (n,)).copy())
    g = np.broadcast_to(np.asarray(glow, np.float32), (n,)).copy()
    me.attributes['pv_glow'].data.foreach_set('value', g)
    h = np.zeros(n, np.float32) if hue is None else np.broadcast_to(np.asarray(hue, np.float32), (n,)).copy()
    me.attributes['pv_hue'].data.foreach_set('value', h)


# ------------------------------------------------------------------------------------------------ shader
class _G:
    """tiny node-graph helper"""
    def __init__(self, nt):
        self.nt, self.N, self.L = nt, nt.nodes, nt.links

    def node(self, typ, **kv):
        n = self.N.new(typ)
        for k, v in kv.items():
            setattr(n, k, v)
        return n

    def attr(self, name, out='Fac'):
        return self.node('ShaderNodeAttribute', attribute_name=name).outputs[out]

    def math(self, op, a, b=None, clamp=False):
        n = self.node('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                self.L.new(v, n.inputs[i])
        return n.outputs[0]

    def madd(self, a, b, c):
        """a * b + c"""
        n = self.node('ShaderNodeMath', operation='MULTIPLY_ADD')
        for i, v in enumerate((a, b, c)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                self.L.new(v, n.inputs[i])
        return n.outputs[0]

    def mix_rgb(self, fac, a, b, blend='MIX'):
        n = self.node('ShaderNodeMix', data_type='RGBA', blend_type=blend)
        for sock, v in ((n.inputs['Factor'], fac), (n.inputs[6], a), (n.inputs[7], b)):
            if isinstance(v, (int, float)):
                sock.default_value = v
            elif isinstance(v, tuple):
                sock.default_value = (*v[:3], 1.0)
            else:
                self.L.new(v, sock)
        return n.outputs[2]

    def smooth(self, v, lo, hi):
        n = self.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP', clamp=True)
        n.inputs['From Min'].default_value = lo; n.inputs['From Max'].default_value = hi
        self.L.new(v, n.inputs['Value'])
        return n.outputs['Result']

    def sep(self, vec):
        n = self.node('ShaderNodeSeparateXYZ'); self.L.new(vec, n.inputs[0]); return n.outputs

    def scale_col(self, col, s):
        n = self.node('ShaderNodeVectorMath', operation='SCALE'); self.L.new(col, n.inputs[0])
        if isinstance(s, (int, float)):
            n.inputs['Scale'].default_value = s
        else:
            self.L.new(s, n.inputs['Scale'])
        return n.outputs[0]

    def add_col(self, a, b):
        n = self.node('ShaderNodeVectorMath', operation='ADD'); self.L.new(a, n.inputs[0]); self.L.new(b, n.inputs[1])
        return n.outputs[0]

    def const_col(self, rgb):
        n = self.node('ShaderNodeRGB'); n.outputs[0].default_value = (*rgb, 1.0); return n.outputs[0]


def build_material(mat, look=None, eyering=False):
    """Rewire a whale skin material (the glb's: Principled + basecolor tex + normal map) to the v16 look."""
    lk = dict(LOOK_V16); lk.update({k: tuple(v) if isinstance(v, list) else v for k, v in (look or {}).items()})
    g = _G(mat.node_tree); L = g.L
    b = next(n for n in g.N if n.type == 'BSDF_PRINCIPLED')
    tex = next((n for n in g.N if n.type == 'TEX_IMAGE' and n.image and 'basecolor' in n.image.name.lower()), None)
    # skin: the albedo (not the rig colour), cooled, lit for real
    for l in list(b.inputs['Base Color'].links):
        L.remove(l)
    if tex is not None:
        alb = g.mix_rgb(1.0, tex.outputs['Color'], tuple(lk['skin_tint']), 'MULTIPLY')
        L.new(alb, b.inputs['Base Color'])
        bw = g.node('ShaderNodeRGBToBW'); L.new(tex.outputs['Color'], bw.inputs[0])
        # the albedo's light parts let the core through, the strokes hold it back
        lum = g.smooth(bw.outputs[0], lk['tex_lo'], lk['tex_hi'])
        tex_k = g.madd(lum, lk['core_tex'], 1.0 - lk['core_tex'])
    else:
        b.inputs['Base Color'].default_value = (*lk['skin_tint'], 1.0); tex_k = None
    b.inputs['Roughness'].default_value = lk['skin_rough']
    for nm, v in (('Subsurface Weight', lk['skin_sss']),):
        if nm in b.inputs:
            b.inputs[nm].default_value = v
    if 'Subsurface Radius' in b.inputs:
        b.inputs['Subsurface Radius'].default_value = (1.0, 0.45, 0.3)
    glow = g.attr('pv_glow'); hue = g.attr('pv_hue')
    thin = g.attr('pv_thin'); edge = g.attr('pv_edge'); belly = g.attr('pv_belly')
    rest = g.attr('pv_rest', 'Vector'); rx, ry, rz = g.sep(rest)
    lw = g.node('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.35
    facing = g.math('SUBTRACT', 1.0, lw.outputs['Facing'])               # 1 facing us .. 0 grazing
    # core: warm white through the skin, thick parts only
    core_f = g.madd(g.math('POWER', facing, lk['core_pow']), 1.0 - lk['core_grazing'], lk['core_grazing'])
    if tex_k is not None:
        core_f = g.math('MULTIPLY', core_f, tex_k)
    # the light sits in the chest: brightest round the pectorals, falling off to the head and the tail stock
    cx0, cx1 = lk['core_span']
    bell = g.math('SUBTRACT', 1.0, g.math('MULTIPLY', g.smooth(g.math('ABSOLUTE', g.math('SUBTRACT', rx, lk['core_x'])), cx0, cx1), 1.0 - lk['core_ends']))
    core_f = g.math('MULTIPLY', g.math('MULTIPLY', core_f, bell), g.math('SUBTRACT', 1.0, thin))
    # the back is thicker (blubber, the light comes from the chest below): dimmer, so the body has a top and a
    # bottom inside its glow (render 16-s8c: an even cream all over read as a white plastic toy)
    back = g.math('SUBTRACT', 1.0, g.math('MULTIPLY', g.smooth(rz, lk['back_z'][0], lk['back_z'][1]), lk['back_dim']))
    core_f = g.math('MULTIPLY', core_f, back)
    # the light is uneven inside a living body: soft mottling, fixed to the skin (rest position)
    if lk['core_mottle'] > 0:
        nz = g.node('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = lk['mottle_scale']
        nz.inputs['Detail'].default_value = 3.0; L.new(rest, nz.inputs['Vector'])
        mt = g.madd(g.smooth(nz.outputs['Fac'], 0.3, 0.7), 2.0 * lk['core_mottle'], 1.0 - lk['core_mottle'])
        core_f = g.math('MULTIPLY', core_f, mt)
    core_col = g.mix_rgb(g.math('MULTIPLY', hue, lk['gold_core']), lk['core'], lk['gold'])
    core = g.scale_col(core_col, g.math('MULTIPLY', core_f, lk['core_emit']))
    # the silhouette: light scattered through the thin outer skin -> a sakura rim round the thick body
    rim_f = g.math('MULTIPLY', g.math('POWER', g.math('SUBTRACT', 1.0, facing), 3.0), g.math('SUBTRACT', 1.0, thin))
    core = g.add_col(core, g.scale_col(g.const_col(lk['thin']), g.math('MULTIPLY', g.math('MULTIPLY', rim_f, bell), lk['rim_emit'])))
    # thin plates: even sakura, brighter edges
    thin_f = g.math('MULTIPLY', thin, g.madd(facing, 0.35, 0.65))
    thin_s = g.math('ADD', g.math('MULTIPLY', thin_f, lk['thin_emit']), g.math('MULTIPLY', edge, lk['edge_emit']))
    thin_c = g.scale_col(g.const_col(lk['thin']), thin_s)
    # marks: ventral grooves + lateral dot rows + fin edges (procedural on the rest position)
    gx0, gx1 = lk['groove_x']
    gwin = g.math('MULTIPLY', g.smooth(rx, gx0, gx0 + 1.5), g.math('SUBTRACT', 1.0, g.smooth(rx, gx1 - 1.2, gx1)))
    gl = g.math('ABSOLUTE', g.math('SINE', g.math('MULTIPLY', ry, math.pi / lk['groove_pitch'])))
    groove = g.math('MULTIPLY', g.math('MULTIPLY', g.smooth(gl, 0.86, 0.985), gwin), g.smooth(belly, 0.35, 0.8))
    groove = g.math('MULTIPLY', groove, lk['groove_k'])
    # dots: two rows along the flank; the flank's middle height and half-height from x (a smooth profile)
    dots = None
    for row in lk['dot_rows']:
        dzr = g.math('SUBTRACT', rz, lk['flank_z'] + row * lk['flank_h'])
        cell = g.math('SUBTRACT', g.math('FRACT', g.math('MULTIPLY', rx, 1.0 / lk['dot_pitch'])), 0.5)
        dxm = g.math('MULTIPLY', cell, lk['dot_pitch'])
        d2 = g.math('ADD', g.math('MULTIPLY', dxm, dxm), g.math('MULTIPLY', dzr, dzr))
        dot = g.math('SUBTRACT', 1.0, g.smooth(g.math('SQRT', d2), lk['dot_r'] * 0.55, lk['dot_r']))
        if lk.get('dot_jitter', 0.0) > 0:       # (v17 look) uneven: each dot its own strength, some all but gone
            wn = g.node('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '1D'
            L.new(g.math('ADD', g.math('FLOOR', g.math('MULTIPLY', rx, 1.0 / lk['dot_pitch'])), 17.0 * row), wn.inputs['W'])
            dot = g.math('MULTIPLY', dot, g.madd(g.smooth(wn.outputs['Value'], 0.2, 0.95), lk['dot_jitter'], 1.0 - lk['dot_jitter']))
        dots = dot if dots is None else g.math('MAXIMUM', dots, dot)
    dx0, dx1 = lk['dot_x']
    dwin = g.math('MULTIPLY', g.smooth(rx, dx0, dx0 + 1.0), g.math('SUBTRACT', 1.0, g.smooth(rx, dx1 - 1.0, dx1)))
    flank = g.math('SUBTRACT', 1.0, g.math('ADD', belly, thin, clamp=True))
    dots = g.math('MULTIPLY', g.math('MULTIPLY', g.math('MULTIPLY', dots, dwin), flank), lk['dot_k'])
    marks = g.math('MAXIMUM', g.math('MAXIMUM', groove, dots), g.math('MULTIPLY', edge, lk.get('edge_k', 1.0)))
    mark_c = g.scale_col(g.mix_rgb(hue, lk['mark'], lk['gold']),
                         g.math('MULTIPLY', marks, g.madd(hue, lk['gold_emit'] - lk['mark_emit'], lk['mark_emit'])))
    em = g.add_col(g.add_col(core, thin_c), mark_c)
    k = g.math('MULTIPLY', glow, g.attr('pv_eyering')) if eyering else glow     # only if pv_eyering is baked
    L.new(em, b.inputs['Emission Color'])
    L.new(k, b.inputs['Emission Strength'])
    L.new(g.attr('pv_alpha'), b.inputs['Alpha'])        # 1 until it goes home into the moon (render_v16 Whale.update)
    return mat
