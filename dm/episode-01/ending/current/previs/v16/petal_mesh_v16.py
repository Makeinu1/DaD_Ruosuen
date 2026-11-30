"""v16 petal mesh: one mesh of real petal shapes (a sakura-like obovate blade with the notch at its tip, cupped)
from the petal simulation's positions / normals / tangents - no camera-facing cards, no minimum pixel size, so
a far petal is as small as it is and a near one shows its shape; the snow reads by density and light.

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
_UV = np.vstack([[0.05, 0.0], _RIM])                       # centre + rim
_K = len(_UV)
_TRI = np.array([(0, 1 + i, 1 + (i + 1) % len(_RIM)) for i in range(len(_RIM))])
_CUP = 0.22 * _UV[:, 1] ** 2 * 4 - 0.10 * (_UV[:, 0] + 1) ** 2 / 4   # cupped across, curled back to the tip


def _verts(P, N, T, size):
    B = np.cross(N, T)
    s = np.asarray(size, float)[:, None, None] * 0.5
    return (P[:, None, :] + s * (_UV[None, :, 0:1] * T[:, None, :] * 1.0 + _UV[None, :, 1:2] * B[:, None, :] * 0.72
                                 + _CUP[None, :, None] * N[:, None, :])).reshape(-1, 3)


def petal_material(name='PetalV16', look=None):
    lk = dict(base=(1.0, 0.70, 0.76), emit=(1.0, 0.50, 0.62), emit_k=2.2, rough=0.55, transl=0.45)
    lk.update(look or {})
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    for n in list(N):
        N.remove(n)
    out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled')
    bs.inputs['Base Color'].default_value = (*lk['base'], 1); bs.inputs['Roughness'].default_value = lk['rough']
    for nm, v in (('Transmission Weight', lk['transl']), ('Subsurface Weight', 0.2)):
        if nm in bs.inputs:
            bs.inputs[nm].default_value = v
    at = N.new('ShaderNodeAttribute'); at.attribute_name = 'pv_lit'
    k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = lk['emit_k']
    L.new(at.outputs['Fac'], k.inputs[0])
    bs.inputs['Emission Color'].default_value = (*lk['emit'], 1)
    L.new(k.outputs[0], bs.inputs['Emission Strength'])
    al = N.new('ShaderNodeAttribute'); al.attribute_name = 'pv_alpha'
    tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader')
    L.new(al.outputs['Fac'], mx.inputs['Fac']); L.new(tr.outputs[0], mx.inputs[1]); L.new(bs.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], out.inputs['Surface'])
    try:
        m.use_backface_culling = False
    except Exception:
        pass
    return m


def build_petals(name, P, N, T, size, lit, mat=None, alpha=None):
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
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat or petal_material())
    return ob


def update_petals(ob, P, N, T, size, lit, alpha=None):
    me = ob.data
    if len(me.vertices) != len(P) * _K:
        mat = me.materials[0] if me.materials else None
        name = ob.name; bpy.data.objects.remove(ob, do_unlink=True); bpy.data.meshes.remove(me)
        return build_petals(name, P, N, T, size, lit, mat, alpha)
    me.vertices.foreach_set('co', _verts(P, N, T, size).astype(np.float32).ravel())
    me.attributes['pv_lit'].data.foreach_set('value', np.repeat(np.asarray(lit, np.float32), _K))
    me.attributes['pv_alpha'].data.foreach_set('value', np.repeat(np.ones(len(P), np.float32) if alpha is None else np.asarray(alpha, np.float32), _K))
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
