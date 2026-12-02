"""v16 petal mesh: one mesh of real dispersal units (flower.md: one true inner petal + its small fruit, joined at
the base) from the petal simulation's positions / normals / tangents - no camera-facing cards; a far unit is as
small as it is (see pixel_floor) and a near one shows its shape; the snow reads by density and light.

The flower canon (dm/episode-01/flower.md, FL-01 v0.9): the petal is WHITE and does not glow - it looks
white-gold by the light it reflects and lets through; ONLY THE FRUIT glows, a faint pale gold-white, once it
has let go (it may linger a little after the whale has gone, and is out by the end). The whale's light on a
petal (pv_lit) is borrowed light: warm white, a little of the whale's sakura, never a pink petal.

  ob = build_petals(name, P, N, T, size, lit, alpha=None)   # lit: how much of the whale's light it caught
  update_petals(ob, P, N, T, size, lit, alpha=None)         # same count -> foreach_set; other count -> rebuilt
  alpha: coverage 0..1 per petal. A petal smaller than a pixel is drawn at the pixel floor with its coverage
  lowered by the area ratio (pixel_floor): the same light, spread - far snow is a soft haze, not sparkling
  points that read as stars (render 16-r2).
"""
import numpy as np
import bpy

# the blade outline in petal space: u along the petal (base -1 .. tip +1), v across
_RIM = np.array([(-1.0, 0.0), (-0.55, 0.30), (0.05, 0.50), (0.55, 0.46), (0.92, 0.22), (0.80, 0.0),
                 (0.92, -0.22), (0.55, -0.46), (0.05, -0.50), (-0.55, -0.30)])
# the fruit: a small diamond at the petal's base
_FRUIT = np.array([(-1.22, 0.0), (-1.02, 0.13), (-0.82, 0.0), (-1.02, -0.13)])
_UV = np.vstack([[0.05, 0.0], _RIM, _FRUIT])               # centre + rim + fruit
_NP = 1 + len(_RIM)                                        # petal vertices
_K = len(_UV)
_TRI = np.array([(0, 1 + i, 1 + (i + 1) % len(_RIM)) for i in range(len(_RIM))] + [(_NP, _NP + 1, _NP + 2), (_NP, _NP + 2, _NP + 3)])
_CUP = 0.22 * _UV[:, 1] ** 2 * 4 - 0.10 * (_UV[:, 0] + 1) ** 2 / 4   # cupped across, curled back to the tip
_CUP[_NP:] = 0.06                                          # the fruit sits a little proud of the blade
_ISFRUIT = np.r_[np.zeros(_NP), np.ones(len(_FRUIT))].astype(np.float32)


def _verts(P, N, T, size):
    B = np.cross(N, T)
    s = np.asarray(size, float)[:, None, None] * 0.5
    return (P[:, None, :] + s * (_UV[None, :, 0:1] * T[:, None, :] * 1.0 + _UV[None, :, 1:2] * B[:, None, :] * 0.72
                                 + _CUP[None, :, None] * N[:, None, :])).reshape(-1, 3)


def petal_material(name='PetalV16', look=None):
    lk = dict(base=(0.86, 0.82, 0.74),         # white, a touch of gold (linear)
              lit=(1.0, 0.82, 0.74), lit_k=1.6,  # borrowed light from the whale's body (warm white, a little sakura)
              fruit=(1.0, 0.86, 0.60), fruit_emit=9.0,   # pale gold-white; the fruit is tiny, so its light is small
              rough=0.55, transl=0.40)       # diffuse translucency (a thin petal lit from behind glows)
    lk.update(look or {})
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    for n in list(N):
        N.remove(n)
    out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled')
    bs.inputs['Base Color'].default_value = (*lk['base'], 1); bs.inputs['Roughness'].default_value = lk['rough']
    # render 16-s8ring: Principled transmission (glass) let the black cave probe through - petals in front of the
    # whale read as dark specks of dirt on it. A thin petal is paper, not glass: diffuse translucency instead
    for nm, v in (('Transmission Weight', 0.0), ('Subsurface Weight', 0.2)):
        if nm in bs.inputs:
            bs.inputs[nm].default_value = v
    def attr(nm):
        a_ = N.new('ShaderNodeAttribute'); a_.attribute_name = nm; return a_.outputs['Fac']
    def math_(op, a_, b_):
        mm = N.new('ShaderNodeMath'); mm.operation = op
        for i_, v in enumerate((a_, b_)):
            if isinstance(v, (int, float)):
                mm.inputs[i_].default_value = v
            else:
                L.new(v, mm.inputs[i_])
        return mm.outputs[0]
    def mixc(f, c0, c1):
        mx_ = N.new('ShaderNodeMix'); mx_.data_type = 'RGBA'; L.new(f, mx_.inputs['Factor'])
        mx_.inputs[6].default_value = (*c0, 1); mx_.inputs[7].default_value = (*c1, 1); return mx_.outputs[2]
    fr = attr('pv_fruit')
    # emission: the fruit's own glow only (pv_fglow: 0 before release .. 1, fading). The petal is lit, not lighting:
    # gate D review - its borrowed light was emission (pv_lit), so far petals were points of light: stars. Now the
    # whale's light reaches it as light (render_v16 WhaleCore), from the whale's side, through it when it is between
    e_fru = math_('MULTIPLY', math_('MULTIPLY', attr('pv_fglow'), lk['fruit_emit']), fr)
    L.new(mixc(fr, lk['base'], (0.9, 0.78, 0.5)), bs.inputs['Base Color'])
    al = N.new('ShaderNodeAttribute'); al.attribute_name = 'pv_alpha'
    tl = N.new('ShaderNodeBsdfTranslucent'); L.new(mixc(fr, lk['base'], (0.9, 0.78, 0.5)), tl.inputs['Color'])
    ms = N.new('ShaderNodeMixShader'); ms.inputs['Fac'].default_value = lk['transl']
    L.new(bs.outputs[0], ms.inputs[1]); L.new(tl.outputs[0], ms.inputs[2])
    em = N.new('ShaderNodeEmission'); L.new(e_fru, em.inputs['Strength'])
    L.new(mixc(fr, lk['lit'], lk['fruit']), em.inputs['Color'])
    ad = N.new('ShaderNodeAddShader'); L.new(ms.outputs[0], ad.inputs[0]); L.new(em.outputs[0], ad.inputs[1])
    tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader')
    L.new(al.outputs['Fac'], mx.inputs['Fac']); L.new(tr.outputs[0], mx.inputs[1]); L.new(ad.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], out.inputs['Surface'])
    try:
        m.use_backface_culling = False
    except Exception:
        pass
    return m


def build_petals(name, P, N, T, size, lit, mat=None, alpha=None, fglow=None):
    n = len(P)
    me = bpy.data.meshes.new(name)
    me.vertices.add(n * _K)
    me.vertices.foreach_set('co', _verts(P, N, T, size).astype(np.float32).ravel())
    tri = (_TRI[None] + (np.arange(n) * _K)[:, None, None]).reshape(-1, 3)
    me.loops.add(len(tri) * 3); me.polygons.add(len(tri))
    me.loops.foreach_set('vertex_index', tri.ravel().astype(np.int32))
    me.polygons.foreach_set('loop_start', (np.arange(len(tri)) * 3).astype(np.int32))
    me.polygons.foreach_set('loop_total', np.full(len(tri), 3, np.int32))
    me.update(calc_edges=True)
    a = me.attributes.new('pv_lit', 'FLOAT', 'POINT')
    a.data.foreach_set('value', np.repeat(np.asarray(lit, np.float32), _K))
    b = me.attributes.new('pv_alpha', 'FLOAT', 'POINT')
    b.data.foreach_set('value', np.repeat(np.ones(n, np.float32) if alpha is None else np.asarray(alpha, np.float32), _K))
    me.attributes.new('pv_fruit', 'FLOAT', 'POINT').data.foreach_set('value', np.tile(_ISFRUIT, n))
    me.attributes.new('pv_fglow', 'FLOAT', 'POINT').data.foreach_set(
        'value', np.repeat(np.ones(n, np.float32) if fglow is None else np.asarray(fglow, np.float32), _K))
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat or petal_material())
    return ob


def update_petals(ob, P, N, T, size, lit, alpha=None, fglow=None):
    me = ob.data
    if len(me.vertices) != len(P) * _K:
        mat = me.materials[0] if me.materials else None
        name = ob.name; bpy.data.objects.remove(ob, do_unlink=True); bpy.data.meshes.remove(me)
        return build_petals(name, P, N, T, size, lit, mat, alpha, fglow)
    me.vertices.foreach_set('co', _verts(P, N, T, size).astype(np.float32).ravel())
    me.attributes['pv_lit'].data.foreach_set('value', np.repeat(np.asarray(lit, np.float32), _K))
    me.attributes['pv_alpha'].data.foreach_set('value', np.repeat(np.ones(len(P), np.float32) if alpha is None else np.asarray(alpha, np.float32), _K))
    me.attributes['pv_fglow'].data.foreach_set('value', np.repeat(np.ones(len(P), np.float32) if fglow is None else np.asarray(fglow, np.float32), _K))
    me.update()
    return ob


def whale_lit(P, whale_p, glow, R=14.0):
    """how much of the whale's light a petal caught: inverse-square-ish, soft near the body"""
    d = np.linalg.norm(P - whale_p[None], axis=1)
    return glow * np.clip((R / np.maximum(d, 4.0)) ** 2, 0.0, 1.5)


def pixel_floor(size, depth, lens, res, floor_px=1.6, sensor=36.0):
    """(drawn size, coverage): a petal under floor_px pixels is drawn at floor_px with coverage = area ratio"""
    px = np.asarray(size, float) * lens / sensor * res / np.maximum(depth, 1e-3)
    k = np.maximum(floor_px / np.maximum(px, 1e-6), 1.0)
    return size * k, np.clip(1.0 / k ** 2, 0.01, 1.0)


def fruit_glow(t_rel, t, hold=18.0, fade=14.0, end=(176.0, 6.0)):
    """the fruit's glow: on at release, held a while, fading; all out after the whale has gone (flower.md)"""
    a = t - np.asarray(t_rel, float)
    g = np.clip(a / 0.4, 0.0, 1.0) * np.clip(1.0 - (a - hold) / fade, 0.0, 1.0)
    u = np.clip((t - end[0]) / end[1], 0.0, 1.0)
    return g * (1.0 - u * u * (3 - 2 * u))
