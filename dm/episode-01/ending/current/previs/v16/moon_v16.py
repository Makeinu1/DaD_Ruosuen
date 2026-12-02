"""v16 moon (gate D review, root 3): one moon, where its light comes from, far enough to be the sky's.

Gate D's moon was a lit disc 255 m up at the end of the whale's route, 43 deg away from the direction its light (the
beam, world MOON_DIR) comes from - a lamp over the cave's exit. This one:
  * is at infinity: it is placed every frame at the camera + MOON_DIR * DIST, so from every camera it sits exactly
    where the beam comes from and never shifts as the camera moves (the beam's rays are parallel, so is the moon's)
  * is large (author 2026-12-01: a moon like a night-sky illustration's - big, its face legible): ANG deg across,
    about 9x the real moon
  * shows its face: NASA SVS CGI Moon Kit colour map (LRO, public domain; cache/moon/lroc_color_poles_4k.tif on the
    render PC), lit a little from one side so its limb rounds off, and a soft halo
  * casts no shadow and catches no air (it is beyond the opening, like the sky)

  m = Moon(lk); m.place(cam_p)        # each frame, after the camera moves
"""
import math
from pathlib import Path
import numpy as np
import bpy
from mathutils import Vector, Matrix

DIST = 1800.0            # m from the camera: inside the sky dome (2500 m), far past the cave
ANG = 4.5                # deg across (the real moon ~0.52)
TEX_DEFAULT = r'C:\VideoStudio\projects\ruosuen\cache\moon\lroc_color_poles_4k.tif'


def _dir():
    import v16_cuts as vc
    return vc.unit(np.asarray(vc.w.MOON_DIR, float))


class Moon:
    def __init__(self, lk):
        self.lk = lk; self.d = _dir()
        self.R = DIST * math.tan(math.radians(float(lk.get('moon_ang', ANG))) / 2)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=1.0)
        ob = bpy.context.active_object; ob.name = 'MoonV16'
        for p in ob.data.polygons:
            p.use_smooth = True
        ob.data.materials.append(self._material())
        # the familiar face towards the cave: the texture's centre (lon 0) on the sphere's -Y in Blender's UV sphere;
        # turn the sphere so -Y looks back along MOON_DIR (towards us)
        back = -self.d
        z = Vector((0, 0, 1)); yv = Vector(tuple(-back)); xv = yv.cross(z).normalized(); zv = xv.cross(yv).normalized()
        self.rot = Matrix((xv, yv, zv)).transposed().to_4x4()
        ob.scale = (self.R,) * 3
        self.ob = ob
        self.halo = self._halo()
        for o in (self.ob, self.halo):
            for k in ('visible_shadow', 'visible_volume_scatter'):
                try:
                    setattr(o, k, False)
                except Exception:
                    pass

    def _material(self):
        lk = self.lk
        m = bpy.data.materials.new('MoonFaceV16'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
        for n in list(N):
            N.remove(n)
        out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission')
        tx = N.new('ShaderNodeTexImage'); uv = N.new('ShaderNodeTexCoord')
        path = lk.get('moon_tex', TEX_DEFAULT)
        if Path(path).exists():
            tx.image = bpy.data.images.load(path); tx.image.colorspace_settings.name = 'sRGB'
            L.new(uv.outputs['UV'], tx.inputs['Vector']); alb = tx.outputs['Color']
        else:
            print('moon_v16: no texture at', path, '- plain disc', flush=True); alb = None
        # light: mostly full, a little from one side (the terminator just past the limb) so the sphere reads round
        geo = N.new('ShaderNodeNewGeometry'); dp = N.new('ShaderNodeVectorMath'); dp.operation = 'DOT_PRODUCT'
        L.new(geo.outputs['Normal'], dp.inputs[0])
        s = Vector(tuple(-self.d)) + Vector((0.35, 0.0, 0.25)); s.normalize()
        dp.inputs[1].default_value = tuple(s)
        mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -0.15; mr.inputs['From Max'].default_value = 1.0
        mr.inputs['To Min'].default_value = 0.0; mr.inputs['To Max'].default_value = 1.0; mr.interpolation_type = 'SMOOTHSTEP'
        L.new(dp.outputs['Value'], mr.inputs['Value'])
        k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = float(lk.get('moon_face', 3.0))
        L.new(mr.outputs['Result'], k.inputs[0]); L.new(k.outputs[0], em.inputs['Strength'])
        if alb is not None:
            # the maria a little deeper (the map is low contrast), tinted to the moonlight
            gm = N.new('ShaderNodeGamma'); gm.inputs['Gamma'].default_value = float(lk.get('moon_gamma', 1.6))
            L.new(alb, gm.inputs['Color'])
            mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
            L.new(gm.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (1.0, 0.97, 0.92, 1)
            L.new(mx.outputs[2], em.inputs['Color'])
        else:
            em.inputs['Color'].default_value = (1.0, 0.97, 0.92, 1)
        L.new(em.outputs[0], out.inputs['Surface'])
        return m

    def _halo(self):
        lk = self.lk; n = 96; R = self.R * float(lk.get('halo_r', 5.0))
        V = [(0.0, 0.0, 0.0)] + [(R * math.cos(a), R * math.sin(a), 0.0) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]
        F = [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)]
        me = bpy.data.meshes.new('MoonHaloV16'); me.from_pydata(V, [], F); ob = bpy.data.objects.new('MoonHaloV16', me)
        bpy.context.scene.collection.objects.link(ob)
        m = bpy.data.materials.new('MoonHaloV16'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
        for x in list(N):
            N.remove(x)
        out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.62, 0.72, 0.98, 1)
        tc = N.new('ShaderNodeTexCoord'); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(tc.outputs['Object'], ln.inputs[0])
        mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = self.R; mr.inputs['From Max'].default_value = R
        mr.inputs['To Min'].default_value = 1.0; mr.inputs['To Max'].default_value = 0.0; L.new(ln.outputs['Value'], mr.inputs['Value'])
        pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 3.0; L.new(mr.outputs['Result'], pw.inputs[0])
        k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = float(lk.get('moon_halo', 0.8))
        L.new(pw.outputs[0], k.inputs[0]); L.new(k.outputs[0], em.inputs['Strength'])
        tr = N.new('ShaderNodeBsdfTransparent'); ad = N.new('ShaderNodeAddShader')
        L.new(tr.outputs[0], ad.inputs[0]); L.new(em.outputs[0], ad.inputs[1]); L.new(ad.outputs[0], out.inputs['Surface'])
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
        me.materials.append(m)
        return ob

    def place(self, cam_p):
        c = Vector(tuple(np.asarray(cam_p, float) + self.d * DIST))
        self.ob.matrix_world = Matrix.Translation(c) @ self.rot @ Matrix.Diagonal((self.R, self.R, self.R, 1.0))
        # the halo: a disc just behind the moon, facing the camera
        zv = Vector(tuple(-self.d)); xv = zv.cross(Vector((0, 0, 1))).normalized(); yv = zv.cross(xv)
        h = c + Vector(tuple(self.d)) * (self.R * 1.05)
        self.halo.matrix_world = Matrix.Translation(h) @ Matrix((xv, yv, zv)).transposed().to_4x4()
