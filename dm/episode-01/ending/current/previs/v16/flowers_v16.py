"""v16 flower field (render 16-r3: the colony read as a few dark weeds standing one by one on bare sand).

The colony is the colony_v16 flowers (the field + the shore) (their bloom times tb and petal release times det drive the petals too),
drawn as a carpet:
  - fill: around each colony flower FILL more flowers of the same patch (same bloom wave, a little later or
    earlier), visual only - the petals still come from the colony flowers (petals_v16)
  - LOD: the FL-01 v0.9 Crowd V3 states (closed / opening / open / partial / spent) at LOD2, LOD1 near the camera
  - the light opens them: when the whale's light reaches a flower (tb) its petals flare as they open and keep a
    soft glow while they are open (instance attribute 'fl_glow' -> petal emission), so the opening runs over the
    colony as the waves of light the whale sends with each stroke (v15_fx.bloom_waves) - beat 4 made visible
  - the ground under them is their carpet (world_v16 ground: pv_colony, petal_floor)

  ff = Field(look); ff.set_camera(cam_pos); ff.update(t)
"""
import sys
from pathlib import Path
import numpy as np
import bpy

HERE = Path(__file__).resolve().parent
PROD = HERE.parent.parent / 'production-v15'
for p_ in (PROD / 'blender', PROD / 'bridge'):
    if str(p_) not in sys.path:
        sys.path.insert(0, str(p_))
import v15_fx as fx          # noqa: E402
import colony_v16             # noqa: E402

STATES = ('closed', 'opening', 'open', 'partial', 'spent')
LOOK_F = dict(fill=5, flower_scale=0.1, flower_lod=2, flower_near_lod=1, flower_near_d=10.0,
              glow_rgb=(1.0, 0.42, 0.55), glow_base=0.10, glow_open=0.55, glow_flash=2.2, glow_flash_t=1.6)


def _smooth(u):
    u = np.clip(u, 0.0, 1.0); return u * u * (3 - 2 * u)


class Field:
    def __init__(self, look=None):
        import render_cut as rc
        lk = dict(LOOK_F); lk.update(look or {}); lk['flower_model'] = 'crowd_v3'; self.lk = lk
        P, tb, det, _ = colony_v16.colony()
        g = np.random.default_rng(1616)
        k = int(lk['fill'])
        n0 = len(P)
        # fill flowers in the same patch: offsets within the colony's 0.24 m cell, bloom with their parent's wave
        par = np.repeat(np.arange(n0), k)
        off = g.uniform(-0.15, 0.15, (n0 * k, 2))
        Pf = P[par].copy(); Pf[:, :2] += off
        import world_v16 as wv
        Pf[:, 2] = wv.terrain_z(Pf[:, 0], Pf[:, 1]) + 0.005
        dtb = g.uniform(-0.15, 0.4, n0 * k)
        self.p = np.vstack([P, Pf]); self.tb = np.concatenate([tb, tb[par] + dtb])
        self.det = np.vstack([det, det[par] + dtb[:, None] + g.uniform(0.0, 1.5, (n0 * k, 1))])
        n = len(self.p); self.n = n
        rot = g.uniform(0, 2 * np.pi, n).astype(np.float32)
        scl = (lk['flower_scale'] * g.uniform(0.75, 1.2, n)).astype(np.float32)
        coll = rc.FlowerField._variants_v09(dict(lk, flower_near_d=1.0), STATES)
        self._glow_materials(coll)
        me = bpy.data.meshes.new('FlowerPoints16'); me.vertices.add(n)
        me.vertices.foreach_set('co', self.p.astype(np.float32).ravel())
        me.attributes.new('variant', 'INT', 'POINT')
        me.attributes.new('rot', 'FLOAT', 'POINT').data.foreach_set('value', rot)
        me.attributes.new('scl', 'FLOAT', 'POINT').data.foreach_set('value', scl)
        me.attributes.new('fl_glow', 'FLOAT', 'POINT')
        self.ob = bpy.data.objects.new('FlowerField16', me); bpy.context.scene.collection.objects.link(self.ob)
        md = self.ob.modifiers.new('FlowerInst', 'NODES'); md.node_group = rc.FlowerField._tree(coll)
        self.off = np.zeros(n, np.int32)
        print(f'  flowers v16: {n0} colony + {n - n0} fill = {n}', flush=True)

    def _glow_materials(self, coll):
        """petal emission = base + fl_glow (instance attribute) in sakura pink"""
        lk = self.lk; done = set()
        for o in coll.objects:
            for m in o.data.materials:
                if m is None or m.name in done or not ('Petal' in m.name or 'Pearl' in m.name):
                    continue
                done.add(m.name)
                nt = m.node_tree; b = next((n_ for n_ in nt.nodes if n_.type == 'BSDF_PRINCIPLED'), None)
                if b is None:
                    continue
                at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_type = 'INSTANCER'; at.attribute_name = 'fl_glow'
                ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'ADD'; ad.inputs[1].default_value = lk['glow_base']
                nt.links.new(at.outputs['Fac'], ad.inputs[0])
                b.inputs['Emission Color'].default_value = (*lk['glow_rgb'], 1)
                nt.links.new(ad.outputs[0], b.inputs['Emission Strength'])

    def set_camera(self, cp):
        d = np.linalg.norm(self.p - np.asarray(cp, float)[None], axis=1)
        self.off = np.where(d < self.lk['flower_near_d'], len(STATES), 0).astype(np.int32)

    def update(self, t):
        lk = self.lk
        if t is None:
            t = -1e9
        gone = (self.det <= t).sum(1)
        st = np.where(t < self.tb, 0, np.where(t < self.tb + 0.8, 1, 2))
        st = np.where(gone >= 5, 4, np.where(gone >= 1, 3, st)).astype(np.int32)
        a = t - self.tb
        glow = _smooth(a / 0.6) * (lk['glow_open'] + lk['glow_flash'] * np.exp(-np.maximum(a - 0.6, 0.0) / lk['glow_flash_t']))
        glow *= 1.0 - 0.7 * (gone / 5.0)
        me = self.ob.data
        me.attributes['variant'].data.foreach_set('value', st + self.off)
        me.attributes['fl_glow'].data.foreach_set('value', glow.astype(np.float32))
        me.update()
        # the petals that fell: the share of the colony's petals released so far
        gm = bpy.data.materials.get('GroundV16')
        if gm is not None:
            nd = gm.node_tree.nodes.get('petal_floor')
            if nd is not None:
                nd.outputs[0].default_value = float(np.clip(gone.mean() / 5.0 * 1.4, 0.0, 1.0))
