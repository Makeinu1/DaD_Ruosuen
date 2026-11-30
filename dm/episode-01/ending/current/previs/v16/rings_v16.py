"""v16 rings on the lake (S12, "the snow that stays"): each petal that comes down on the water (petals_v16:
sim.rings) sets off one small ring that spreads and fades. The lake is a black mirror; a ripple shows only as
the light it catches, so a ring is a thin faint band of the cave's cool light, brightest just after the petal
touches. Drawn only near the camera (a ring 30 m off is under a pixel).

  ob = update_rings(ob, xy, t_land, t, cam_p, cam_f, lens)
"""
import math
import numpy as np
import bpy

LIFE = 2.4          # s a ring is seen
SPEED = 0.16        # m/s it spreads (a petal is light: a small, slow ring)
R0 = 0.025          # m, the ring as the petal touches
NEAR = 32.0         # m from the camera
SEG = 20
EMIT = 0.35         # cool light the ring catches, at its brightest
Z = 0.024           # just over the water (world_v16.build_water at 0.02)


def _material():
    m = bpy.data.materials.get('LakeRing')
    if m is not None:
        return m
    m = bpy.data.materials.new('LakeRing'); m.use_nodes = True
    nt = m.node_tree; N, L = nt.nodes, nt.links; N.clear()
    out = N.new('ShaderNodeOutputMaterial')
    at = N.new('ShaderNodeAttribute'); at.attribute_name = 'ring_a'; at.attribute_type = 'GEOMETRY'
    em = N.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.70, 0.78, 1.0, 1.0)
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = EMIT
    L.new(at.outputs['Fac'], mul.inputs[0]); L.new(mul.outputs[0], em.inputs['Strength'])
    tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeAddShader')
    L.new(em.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1])
    L.new(mx.outputs[0], out.inputs['Surface'])
    try:
        m.surface_render_method = 'BLENDED'
    except (AttributeError, TypeError):
        pass
    return m


def _geometry(xy, age):
    n = len(xy)
    r = R0 + SPEED * age
    w = 0.006 + 0.012 * age / LIFE
    a = np.clip(1.0 - age / LIFE, 0.0, 1.0) ** 1.6 * np.clip(age / 0.08, 0.0, 1.0)
    th = np.linspace(0, 2 * math.pi, SEG, endpoint=False)
    c, s = np.cos(th), np.sin(th)
    ri = (r - w / 2)[:, None]; ro = (r + w / 2)[:, None]
    V = np.zeros((n, 2 * SEG, 3), np.float32)
    V[:, :SEG, 0] = xy[:, 0:1] + ri * c; V[:, :SEG, 1] = xy[:, 1:2] + ri * s
    V[:, SEG:, 0] = xy[:, 0:1] + ro * c; V[:, SEG:, 1] = xy[:, 1:2] + ro * s
    V[:, :, 2] = Z
    k = np.arange(SEG); k1 = (k + 1) % SEG
    q = np.stack([k, k1, SEG + k1, SEG + k], 1)                         # (SEG,4)
    F = (q[None] + (np.arange(n) * 2 * SEG)[:, None, None]).reshape(-1, 4).astype(np.int32)
    A = np.repeat(a, 2 * SEG).astype(np.float32)
    return V.reshape(-1, 3), F, A


def update_rings(ob, xy, t_land, t, cam_p, cam_f, lens):
    age = t - t_land
    keep = (age > 0) & (age < LIFE)
    if keep.any():
        d = np.column_stack([xy[keep], np.full(int(keep.sum()), Z)]) - np.asarray(cam_p)[None]
        fz = d @ np.asarray(cam_f)
        near = (np.linalg.norm(d, axis=1) < NEAR) & (fz > 0.2) & (np.abs(d[:, :2] @ np.array([-cam_f[1], cam_f[0]])) < fz * 18.0 / lens * 1.2 + 1.0)
        idx = np.nonzero(keep)[0][near]
    else:
        idx = np.zeros(0, int)
    if ob is None:
        me = bpy.data.meshes.new('LakeRings'); ob = bpy.data.objects.new('LakeRings', me)
        bpy.context.scene.collection.objects.link(ob); me.materials.append(_material())
    me = ob.data
    me.clear_geometry()
    if len(idx) == 0:
        ob.hide_render = True
        return ob
    V, F, A = _geometry(xy[idx], age[idx])
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel())
    me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32))
    me.update()
    at = me.attributes.new('ring_a', 'FLOAT', 'POINT'); at.data.foreach_set('value', A)
    ob.hide_render = False
    return ob
