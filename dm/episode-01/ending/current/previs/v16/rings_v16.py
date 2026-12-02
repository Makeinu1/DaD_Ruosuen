"""v16 rings on the lake (S12, "the snow that stays"): each petal that comes down on the water (petals_v16:
sim.rings) sets off one small ring that spreads and fades. The lake is a black mirror; a ripple shows only as
the light it catches, so a ring is a thin faint band of the cave's cool light, brightest just after the petal
touches. Drawn only near the camera (a ring 30 m off is under a pixel).

  ob = update_rings(ob, xy, t_land, t, cam_p, cam_f, lens)

The same rings open the film (S1-S2, WAKE): the whale passing just under the surface leaves a trail of wide slow
rings (whale_ring_events) - "something under the lake" - and S12 closes it with the petals' small ones.
  ob = update_rings(ob, xy, t0, t, cam_p, cam_f, lens, style=WAKE, name='WakeRings')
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
PETAL = dict(life=LIFE, speed=SPEED, r0=R0, near=NEAR, w0=0.006, w1=0.012, emit=EMIT)
WAKE = dict(life=5.0, speed=1.1, r0=0.8, near=140.0, w0=0.10, w1=0.35, emit=0.45)   # render 16-s12wake: at 0.22 a few ticks at 80 m


def whale_ring_events(path_pos, t0=-3.0, t1=46.0, step=0.32, depth=(-3.2, 0.5), seed=5):
    """rings the whale's back leaves near the surface: one every step s along its way, a little to either side"""
    g = np.random.default_rng(seed)
    ts = np.arange(t0, t1, step)
    P = np.array([path_pos(float(t)) for t in ts])
    ok = (P[:, 2] > depth[0]) & (P[:, 2] < depth[1])
    xy = P[ok, :2] + g.normal(0.0, 1.4, (int(ok.sum()), 2))
    return xy, ts[ok]


def _material(emit=EMIT, name='LakeRing'):
    m = bpy.data.materials.get(name)
    if m is not None:
        return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N, L = nt.nodes, nt.links; N.clear()
    out = N.new('ShaderNodeOutputMaterial')
    at = N.new('ShaderNodeAttribute'); at.attribute_name = 'ring_a'; at.attribute_type = 'GEOMETRY'
    # a ripple does not glow (gate D review): it is water at another slope - it shows the sky, the beam and the
    # whale's light as a rougher, tilted mirror (a glint where it faces them). emit (the old light level) is kept as
    # the ring's strength: its coverage over the still water
    bs = N.new('ShaderNodeBsdfPrincipled'); bs.inputs['Base Color'].default_value = (0.0, 0.0, 0.0, 1.0)
    bs.inputs['Roughness'].default_value = 0.22; bs.inputs['IOR'].default_value = 1.33
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = emit / 0.45; mul.use_clamp = True
    L.new(at.outputs['Fac'], mul.inputs[0]); L.new(mul.outputs[0], bs.inputs['Alpha'])
    L.new(bs.outputs[0], out.inputs['Surface'])
    try:
        m.surface_render_method = 'BLENDED'
    except (AttributeError, TypeError):
        pass
    return m


def _geometry(xy, age, st, wmin=None):
    n = len(xy)
    r = st['r0'] + st['speed'] * age
    w = st['w0'] + st['w1'] * age / st['life']
    a = np.clip(1.0 - age / st['life'], 0.0, 1.0) ** 1.6 * np.clip(age / 0.08, 0.0, 1.0)
    if wmin is not None:              # a pixel floor on the band's width: thinner than that, drawn at it, fainter
        k = np.maximum(wmin / np.maximum(w, 1e-6), 1.0); w = w * k; a = a / k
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


def update_rings(ob, xy, t_land, t, cam_p, cam_f, lens, style=None, name='LakeRings', res=1280, floor_px=1.5):
    st = style or PETAL
    age = t - t_land
    keep = (age > 0) & (age < st['life'])
    if keep.any():
        d = np.column_stack([xy[keep], np.full(int(keep.sum()), Z)]) - np.asarray(cam_p)[None]
        fz = d @ np.asarray(cam_f)
        near = (np.linalg.norm(d, axis=1) < st['near']) & (fz > 0.2) & (np.abs(d[:, :2] @ np.array([-cam_f[1], cam_f[0]])) < fz * 18.0 / lens * 1.2 + 1.0)
        idx = np.nonzero(keep)[0][near]
    else:
        idx = np.zeros(0, int)
    if ob is None:
        me = bpy.data.meshes.new(name); ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        me.materials.append(_material(st['emit'], 'LakeRing' if st is PETAL else name + 'Mat'))
    me = ob.data
    me.clear_geometry()
    if len(idx) == 0:
        ob.hide_render = True
        return ob
    dist = np.linalg.norm(np.column_stack([xy[idx], np.full(len(idx), Z)]) - np.asarray(cam_p)[None], axis=1)
    V, F, A = _geometry(xy[idx], age[idx], st, wmin=floor_px * dist * 36.0 / (lens * res))
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel())
    me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32))
    me.update()
    at = me.attributes.new('ring_a', 'FLOAT', 'POINT'); at.data.foreach_set('value', A)
    ob.hide_render = False
    return ob
