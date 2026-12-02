"""v16 S7 hero flower: one flower of the colony close up - FL-01 v0.9 Hero V5 S1 (the author's close-up model).

  its asset frames 1 -> 45 are the opening (dark husk -> the white-gold flower), held open after that;
  the release is ours (the asset's petals drift ~10 cm and stop): it sways as the whale's air comes, one petal
  lifts and hangs, then lets go and climbs with the rising air towards the whale - the S7 camera follows it up
  (v16_cuts.cam_s7: rise from REL0 over 4 s) - and the other four follow it. Each released petal carries its
  fruit; the fruit glows only once it has let go (flower.md), fading in over half a second.

  hf = Hero(cam_pos); hf.update(t)
"""
import math
import sys
from pathlib import Path
import numpy as np
import bpy
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
SRC = HERE.parent.parent.parent / 'production' / 'flower' / 'v09' / 'hero-v5' / 'FL01_v09_Hero_V5_S1.blend'
sys.path.insert(0, str(HERE))
import v16_cuts as vc         # noqa: E402

OPEN_F = (1, 45)        # asset frames: the opening
OPEN_DUR = 3.2          # s the opening takes in the film
TB = 84.6               # path time the whale's light opens it (its wave reaches (44, -47) at ~84.2-84.8)
REL0, HANG = vc.HERO_REL0, vc.HERO_HANG   # the first petal lets go, s it hangs before it climbs (and the others go)
HERO_KEY = 110.0        # W: the whale's light at the flying petal (_petal_light); gate D2: at 40 W, seen from its far side the climbing petal was a dark dry leaf


def _smooth(u):
    u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)


class Hero:
    def __init__(self, cam_p):
        with bpy.data.libraries.load(str(SRC), link=False) as (src_d, dst_d):
            dst_d.objects = list(src_d.objects)
        sc = bpy.context.scene
        coll = bpy.data.collections.new('HeroFlower'); sc.collection.children.link(coll)
        root = None
        for o in dst_d.objects:
            if o is None or o.type in ('CAMERA', 'LIGHT'):
                continue
            coll.objects.link(o)
            if o.parent is None and o.name.startswith('FL01_ROOT'):
                root = o
        if root is None:
            raise RuntimeError('Hero V5: FL01_ROOT not found')
        self.coll = coll; self.root = root
        p = Vector(tuple(vc.HERO)); cam = Vector(tuple(cam_p))
        a_cam = math.atan2(cam.y - p.y, cam.x - p.x)
        sc.frame_set(OPEN_F[1])
        hinge = next((o for o in coll.objects if o.name.startswith('Flower_Head_Hinge')), None)
        hz = hinge.matrix_world.col[2] if hinge is not None else Vector((0, -1, 0))
        a_face = math.atan2(hz[1], hz[0])
        root.rotation_mode = 'XYZ'
        root.rotation_euler = (0.0, 0.0, root.rotation_euler.z + a_cam - a_face)
        root.location = p
        self.rz = root.rotation_euler.z
        fw = (Vector(tuple(vc.HERO_HEAD)) - cam); fw.z = 0; fw.normalize()
        self.fw = fw; self.side = Vector((-fw.y, fw.x, 0.0))
        # the petals' pivots and their fruits (the asset pairs Petal_0k with Fruit_0k)
        self.piv = sorted([o for o in coll.objects if o.name.startswith('Petal_0') and 'Pivot' in o.name], key=lambda o: o.name)
        self.fruit_mats = []
        for k in range(1, 6):
            m = bpy.data.materials.get(f'FL09V3_Fruit_0{k}')
            b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m and m.node_tree else None
            self.fruit_mats.append(b)
        for m in {m for o in coll.objects for m in getattr(o.data, 'materials', []) if m is not None}:
            b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.node_tree else None
            if b is not None and 'Fruit' not in m.name:
                b.inputs['Emission Strength'].default_value = 0.0        # flower.md: only the fruit glows
        self._petal_light(coll)
        sc.frame_set(OPEN_F[1])
        for o in self.piv:                     # the release is ours: drop the asset's petal actions
            mb = o.matrix_basis.copy(); o.animation_data_clear(); o.matrix_basis = mb
        self.B0 = [o.matrix_basis.copy() for o in self.piv]
        self.rel = [REL0] + [REL0 + HANG + 0.15 * i for i in range(4)]
        print(f'  hero flower: {len(coll.objects)} objects at {tuple(round(v, 2) for v in p)}', flush=True)

    def _petal_light(self, coll):
        """the flying petal against the far whale: a petal is thin, the whale's light comes through it (flower.md:
        white-gold by the light it reflects or lets through). EEVEE's subsurface on the asset's petal materials is
        too weak to show it, so the petal tissue gets a translucent layer, and the whale's light at the petal - the
        whale is 40-60 m off, its own lights too far to carry - is a small light on the whale's side of the petal
        (whale colour, reaching only a few metres)"""
        mats = set()
        for o in coll.objects:
            q = o
            while q is not None and not (q.name.startswith('Petal_0') and 'Pivot' in q.name):
                q = q.parent
            if q is not None and o.type == 'MESH':
                mats |= {m for m in o.data.materials if m is not None and 'Fruit' not in m.name}
        for m in mats:
            nt = m.node_tree
            b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
            if b is None or out is None:
                continue
            tr = nt.nodes.new('ShaderNodeBsdfTranslucent'); mx = nt.nodes.new('ShaderNodeMixShader')
            bc = b.inputs['Base Color']
            if bc.is_linked:
                nt.links.new(bc.links[0].from_socket, tr.inputs['Color'])
            else:
                tr.inputs['Color'].default_value = bc.default_value
            mx.inputs['Fac'].default_value = 0.45
            nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2])
            nt.links.new(mx.outputs[0], out.inputs['Surface'])
        ld = bpy.data.lights.new('HeroWhaleLight', 'POINT')
        ld.color = (1.0, 0.82, 0.74); ld.shadow_soft_size = 0.4; ld.energy = 0.0
        try:
            ld.use_custom_distance = True; ld.cutoff_distance = 3.0
        except AttributeError:
            pass
        self.light = bpy.data.objects.new('HeroWhaleLight', ld); coll.objects.link(self.light)
        print(f'  hero: translucent petal tissue on {len(mats)} materials', flush=True)

    def update(self, t):
        sc = bpy.context.scene
        u = (t - TB) / OPEN_DUR
        f = OPEN_F[0] + (OPEN_F[1] - OPEN_F[0]) * _smooth(u)
        sc.frame_set(int(f), subframe=f - int(f))
        # sway: the whale's air arriving (stronger as it comes), the stem bending about its foot
        g = _smooth((t - (TB + 1.5)) / 2.5)
        amp = math.radians(0.5 + 3.5 * g)
        sw = amp * math.sin(2 * math.pi * 0.85 * t) + 0.5 * amp * math.sin(2 * math.pi * 1.9 * t + 0.7)
        lean = math.radians(2.5) * _smooth((t - REL0 + 0.5) / 1.5)
        ax = self.side
        self.root.rotation_euler = (ax.x * (sw + lean), ax.y * (sw + lean), self.rz)
        pp = vc.hero_petal(t); wd = vc.whale_pt(t) - pp; wd = wd / np.linalg.norm(wd)
        self.light.location = Vector(tuple(pp + wd * 1.8))
        self.light.data.energy = HERO_KEY * _smooth((t - REL0) / 1.0)
        bpy.context.view_layer.update()
        for i, o in enumerate(self.piv):
            o.matrix_basis = self.B0[i]
            bpy.context.view_layer.update()
            a = t - self.rel[i]
            b = self.fruit_mats[i] if i < len(self.fruit_mats) else None
            if b is not None:
                b.inputs['Emission Strength'].default_value = 3.0 * _smooth(a / 0.5) if a > 0 else 0.0
            if a <= 0:
                continue
            M0 = o.matrix_world.copy(); P0 = M0.translation
            if i == 0:     # lifts, hangs turning, then climbs - on v16_cuts.hero_petal, which the camera follows
                a2 = max(0.0, a - HANG)
                rot = 0.35 * math.sin(1.1 * a) + 1.6 * a2
                fly = Vector(tuple(vc.hero_petal(t) - vc.hero_petal(REL0)))
                R = Matrix.Rotation(rot, 4, (self.side + Vector((0, 0, 0.4))).normalized())
                o.matrix_world = Matrix.Translation(P0 + fly) @ R @ Matrix.Translation(-P0) @ M0
                continue
            else:
                up = 0.05 * a * a + 0.04 * a
                sd = (0.03 * a + 0.006 * a * a) * (1 if i % 2 else -1)
                rot = (1.8 + 0.4 * i) * a
            fly = Vector((0, 0, up)) + self.side * sd + self.fw * (0.02 * a)
            R = Matrix.Rotation(rot, 4, (self.side + Vector((0, 0, 0.4))).normalized())
            o.matrix_world = Matrix.Translation(P0 + fly) @ R @ Matrix.Translation(-P0) @ M0
