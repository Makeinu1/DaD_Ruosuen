"""v16 water off the whale (S2-S3): where its body crosses the lake's surface the water parts in spray and runs
off its skin; once the body is out it streams drops from its underside for a while (the drop on the lens in S3,
lens_drop_v16, is one of these). Ballistic drops, falling back to the lake; each that falls on the lake sets off
a small ring (as the petals' in S12).

Drops are tiny glassy beads: they show only by the light they catch (a faint cool sparkle).

  sp = Spray(whale.rig); sp.update(t)      # sequential path times (it steps itself between frames)
"""
import math
import numpy as np
import bpy

WATER_Z = 0.02
T_ON = (5.0, 52.0)       # path times the spray is simulated (S2 starts at 9, S3 ends at 49.5)
DT = 1.0 / 24.0
N_MAX = 60000
EMIT_LINE = 90           # drops per step where the body crosses the surface
EMIT_DRIP = 40           # drops per step from the underside once out of the water
DRIP_FOR = 9.0           # s the body keeps dripping after it left the water
G = 9.81


class Spray:
    def __init__(self, rig, seed=21):
        self.rig = rig; self.g = np.random.default_rng(seed)
        self.p = np.zeros((0, 3)); self.v = np.zeros((0, 3)); self.r = np.zeros(0)
        self.t = None; self.prevW = None; self.wet_t = -1e9
        self.ob = None; self.rings = ([], [])
        self.sub = np.arange(0, len(rig.V0), 5)

    def _emit(self, t):
        W = self.rig.pose(t)[self.sub]
        if self.prevW is None:
            self.prevW = W; return
        V = (W - self.prevW) / DT; self.prevW = W
        g = self.g
        line = np.nonzero(np.abs(W[:, 2] - WATER_Z) < 0.18)[0]
        if len(line):
            self.wet_t = t
            k = g.choice(line, EMIT_LINE)
            up = g.uniform(0.6, 2.4, EMIT_LINE)
            v = V[k] * g.uniform(0.3, 0.8, EMIT_LINE)[:, None] + np.column_stack([g.normal(0, 0.6, EMIT_LINE), g.normal(0, 0.6, EMIT_LINE), up])
            self._add(W[k] + g.normal(0, 0.08, (EMIT_LINE, 3)), v, g.uniform(0.006, 0.02, EMIT_LINE))
        if t - self.wet_t < DRIP_FOR:
            low = W[:, 2] > WATER_Z + 0.3
            if low.any():
                zl = np.percentile(W[low, 2], 12)
                cand = np.nonzero(low & (W[:, 2] < zl))[0]
                if len(cand):
                    n = int(EMIT_DRIP * (1.0 - (t - self.wet_t) / DRIP_FOR))
                    k = g.choice(cand, max(n, 1))
                    self._add(W[k], V[k] * 0.9 + g.normal(0, 0.15, (len(k), 3)), g.uniform(0.008, 0.025, len(k)))

    def _add(self, p, v, r):
        self.p = np.vstack([self.p, p])[-N_MAX:]; self.v = np.vstack([self.v, v])[-N_MAX:]
        self.r = np.concatenate([self.r, r])[-N_MAX:]

    def _step(self, t):
        self._emit(t)
        if len(self.p):
            self.v[:, 2] -= G * DT; self.v *= (1.0 - 0.15 * DT)
            self.p += self.v * DT
            down = self.p[:, 2] < WATER_Z
            if down.any():
                self.rings[0].append(self.p[down, :2].copy()); self.rings[1].append(np.full(int(down.sum()), t))
                keep = ~down
                self.p, self.v, self.r = self.p[keep], self.v[keep], self.r[keep]

    def advance(self, t):
        if self.t is None:
            self.t = T_ON[0]
        while self.t < min(t, T_ON[1]) - 1e-9:
            self.t += DT; self._step(self.t)

    def ring_events(self, keep=1.0):
        if not self.rings[0]:
            return np.zeros((0, 2)), np.zeros(0)
        xy, tt = np.vstack(self.rings[0]), np.concatenate(self.rings[1])
        sel = np.random.default_rng(3).random(len(tt)) < keep        # the same share every frame (seeded per event order)
        return xy[sel], tt[sel]

    def _build(self):
        me = bpy.data.meshes.new('Spray'); ob = bpy.data.objects.new('Spray', me)
        bpy.context.scene.collection.objects.link(ob)
        m = bpy.data.materials.new('SprayDrop'); m.use_nodes = True
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Base Color'].default_value = (0.6, 0.66, 0.75, 1); b.inputs['Roughness'].default_value = 0.08
        # water does not glow (gate D note 1: at 23-25 s the spray was the frame's only points of light): the drops
        # are lit - the beam's light and the sky in a clear drop, a glint where they face it
        ng = bpy.data.node_groups.new('SprayInst', 'GeometryNodeTree')
        ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
        ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
        N, L = ng.nodes, ng.links
        gi = N.new('NodeGroupInput'); go = N.new('NodeGroupOutput')
        ico = N.new('GeometryNodeMeshIcoSphere'); ico.inputs['Radius'].default_value = 1.0; ico.inputs['Subdivisions'].default_value = 1
        iop = N.new('GeometryNodeInstanceOnPoints')
        rad = N.new('GeometryNodeInputNamedAttribute'); rad.data_type = 'FLOAT'; rad.inputs['Name'].default_value = 'drop_r'
        sm = N.new('GeometryNodeSetMaterial'); sm.inputs['Material'].default_value = m
        L.new(gi.outputs[0], iop.inputs['Points']); L.new(ico.outputs['Mesh'], iop.inputs['Instance'])
        L.new(rad.outputs['Attribute'], iop.inputs['Scale'])
        L.new(iop.outputs['Instances'], sm.inputs['Geometry']); L.new(sm.outputs['Geometry'], go.inputs[0])
        md = ob.modifiers.new('SprayInst', 'NODES'); md.node_group = ng
        return ob

    def update(self, t):
        if self.ob is None:
            self.ob = self._build()
        if t is None or t < T_ON[0] or t > T_ON[1] + 3.0:
            self.ob.hide_render = True; return
        self.advance(t)
        me = self.ob.data; me.clear_geometry()
        if len(self.p) == 0:
            self.ob.hide_render = True; return
        me.vertices.add(len(self.p)); me.vertices.foreach_set('co', self.p.astype(np.float32).ravel())
        at = me.attributes.new('drop_r', 'FLOAT', 'POINT'); at.data.foreach_set('value', self.r.astype(np.float32))
        me.update(); self.ob.hide_render = False
