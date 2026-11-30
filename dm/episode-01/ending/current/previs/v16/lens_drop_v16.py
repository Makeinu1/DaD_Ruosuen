"""v16 the water drop on the lens (S3, author's addition): the whale surfaced (S2) and passes over the party
streaming water; as it goes over (path ~46.5, 9 m up) a drop falls on the lens and stays to the end of the shot.

A drop on a lens is a tiny lens of its own: inside its outline the scene shows small, upside down and soft, with
a faint bright rim; it creeps down. Compositor only (after the bloom): the image, turned 180 deg and shrunk, is
laid into a soft ellipse at the drop.

  ld = LensDrop(scene)          # after add_glare
  ld.update(t, cut_name, res_x, res_y)
"""
import math

T_HIT = 47.35          # path time the drop lands (the whale overhead ~46.5, the fall from 9 m ~0.9 s)
POS0 = (0.66, 0.62)    # where it lands (0..1, from bottom-left), right of the whale's way, above the middle
CREEP = 0.012          # it creeps down, share of the frame height per s
SIZE = 0.075           # its width, share of the frame width
SHRINK = 0.30          # the scene inside it, scaled


class LensDrop:
    def __init__(self, sc):
        ng = getattr(sc, 'compositing_node_group', None)
        self.ok = ng is not None
        if not self.ok:
            print('[lens drop skipped: no compositor]'); return
        N, L = ng.nodes, ng.links
        out = next(n for n in N if n.type == 'GROUP_OUTPUT')
        src = out.inputs[0].links[0].from_socket
        xf = N.new('CompositorNodeTransform'); xf.inputs['Angle'].default_value = math.pi
        xf.inputs['Scale'].default_value = SHRINK
        bl = N.new('CompositorNodeBlur'); bl.inputs['Size'].default_value = (5.0, 5.0)
        L.new(src, xf.inputs['Image']); L.new(xf.outputs['Image'], bl.inputs['Image'])
        em = N.new('CompositorNodeEllipseMask'); em.inputs['Value'].default_value = 1.0
        fb = N.new('CompositorNodeBlur'); fb.inputs['Size'].default_value = (3.0, 3.0)
        L.new(em.outputs['Mask'], fb.inputs['Image'])
        rim = N.new('CompositorNodeEllipseMask'); rim.inputs['Value'].default_value = 1.0
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        fac = N.new('ShaderNodeMath'); fac.operation = 'MULTIPLY'
        L.new(fb.outputs['Image'], fac.inputs[0])
        L.new(fac.outputs[0], mx.inputs[0]); L.new(src, mx.inputs[6]); L.new(bl.outputs['Image'], mx.inputs[7])
        # the rim: a thin ring of the drop's edge catching light, added
        rb = N.new('CompositorNodeBlur'); rb.inputs['Size'].default_value = (4.0, 4.0)
        L.new(rim.outputs['Mask'], rb.inputs['Image'])
        rd = N.new('ShaderNodeMath'); rd.operation = 'SUBTRACT'
        L.new(rb.outputs['Image'], rd.inputs[0]); L.new(fb.outputs['Image'], rd.inputs[1])
        rk = N.new('ShaderNodeMath'); rk.operation = 'MULTIPLY'; rk.use_clamp = True
        L.new(rd.outputs[0], rk.inputs[0])
        add = N.new('ShaderNodeMix'); add.data_type = 'RGBA'; add.blend_type = 'ADD'
        L.new(rk.outputs[0], add.inputs[0]); L.new(mx.outputs[2], add.inputs[6])
        add.inputs[7].default_value = (0.55, 0.62, 0.75, 1.0)
        L.new(add.outputs[2], out.inputs[0])
        self.n = dict(xf=xf, em=em, rim=rim, fac=fac, rk=rk)
        self.update(None, '', 1920, 1080)

    def update(self, t, cut, rx, ry):
        if not self.ok:
            return
        n = self.n
        a = (t - T_HIT) if (t is not None and cut == 'S3') else -1.0
        k = 0.0 if a < 0 else min(a / 0.06, 1.0)
        px, py = POS0[0], POS0[1] - CREEP * max(a, 0.0)
        w = SIZE * (1.0 + 0.06 * min(max(a, 0.0), 2.0)); h = w * 1.12      # (both sizes are shares of the frame width) a little taller than wide
        n['em'].inputs['Position'].default_value = (px, py); n['em'].inputs['Size'].default_value = (w, h)
        n['rim'].inputs['Position'].default_value = (px, py + 0.002); n['rim'].inputs['Size'].default_value = (w * 1.04, h * 1.04)
        n['xf'].inputs['X'].default_value = (px - 0.5) * rx; n['xf'].inputs['Y'].default_value = (py - 0.5) * ry
        n['fac'].inputs[1].default_value = 0.92 * k
        n['rk'].inputs[1].default_value = 0.10 * k      # render 16-s3drop: at 0.35 a hard grey outline, like a UI ring
