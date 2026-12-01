"""v16 motion blur (a 180 deg shutter, like film). EEVEE blurs by evaluating the scene at the shutter's times, but
our camera and whale are set from Python once per frame (no animation), so it would see nothing move. Each frame
we key the camera and the whale's skin at the frame and one frame either side (linear), from the same curves the
film uses (camera: v16_cuts; whale: the spine rig) - then EEVEE's evaluation at the shutter's ends moves them.

  mb = MotionBlur(scene, shutter=0.5)
  mb.camera(cam, M_prev, M, M_next)      # Matrices at t - 1/fps, t, t + 1/fps
  mb.mesh(ob, V_prev, V, V_next)         # vertex arrays (same count)
"""
import numpy as np
import bpy


class MotionBlur:
    def __init__(self, sc, shutter=0.5, steps=1):
        self.sc = sc; self.on = shutter > 0
        sc.render.use_motion_blur = self.on
        if self.on:
            sc.render.motion_blur_shutter = shutter
            try:
                sc.eevee.motion_blur_steps = steps
            except AttributeError:
                pass

    def set(self, shutter):
        """per cut: 0 turns it off"""
        self.on = shutter > 0; self.sc.render.use_motion_blur = self.on
        if self.on:
            self.sc.render.motion_blur_shutter = shutter

    def _linear(self, idb):
        ad = idb.animation_data
        if ad and ad.action:
            for fc in getattr(ad.action, 'fcurves', []):
                for kp in fc.keyframe_points:
                    kp.interpolation = 'LINEAR'
            for layer in getattr(ad.action, 'layers', []):          # 4.4+ layered actions
                for strip in layer.strips:
                    for cb in getattr(strip, 'channelbags', []):
                        for fc in cb.fcurves:
                            for kp in fc.keyframe_points:
                                kp.interpolation = 'LINEAR'

    def camera(self, cam, Mp, M, Mn):
        if not self.on:           # (a cut may turn it off: drop the keys an earlier cut left)
            cam.animation_data_clear(); cam.matrix_world = M; return
        F = self.sc.frame_current
        cam.animation_data_clear(); cam.rotation_mode = 'QUATERNION'
        q0 = None
        for df, Mx in ((-1, Mp), (1, Mn), (0, M)):          # the frame's own pose last: it is what stays set
            cam.matrix_world = Mx
            q = cam.rotation_quaternion.copy()
            if q0 is not None and q.dot(q0) < 0:
                cam.rotation_quaternion = -q
            q0 = cam.rotation_quaternion.copy()
            cam.keyframe_insert('location', frame=F + df); cam.keyframe_insert('rotation_quaternion', frame=F + df)
        self._linear(cam)

    def mesh(self, ob, Vp, V, Vn):
        me = ob.data
        if not self.on:
            if me.shape_keys is not None:
                ob.shape_key_clear()
            me.vertices.foreach_set('co', V.ravel()); me.update(); return
        F = self.sc.frame_current
        if me.shape_keys is not None:
            ob.shape_key_clear()
        me.vertices.foreach_set('co', V.ravel()); me.update()
        ob.shape_key_add(name='Basis', from_mix=False)
        kp = ob.shape_key_add(name='prev', from_mix=False); kp.data.foreach_set('co', Vp.ravel())
        kn = ob.shape_key_add(name='next', from_mix=False); kn.data.foreach_set('co', Vn.ravel())
        for k, fon in ((kp, F - 1), (kn, F + 1)):
            k.value = 0.0; k.keyframe_insert('value', frame=F)
            k.value = 1.0; k.keyframe_insert('value', frame=fon)
            k.value = 0.0
        self._linear(me.shape_keys)
