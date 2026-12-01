"""v17 look frames (C5, C8a, C10): one still each, in the real look, from the passed animatic's frame.

The camera, the whale's place / heading / bank and its light come from the animatic (anim_v17.state at the cut's
moment), so the look frame is the frame the director passed, only dressed. What is real here (v16 parts, one
source each):
  world     world_v16.build            terrain, boulders, wall, canopy + slot, lake, sky, air + beam haze
  moon      moon_v16.Moon              at infinity on the beam's axis (4.5 deg)
  whale     the hero glb (v21) with whale_look_v16's material, posed by whale_rig_v16.SpineRig on a straight
            stand-in path through the animatic's place (a stroke in mid-swim, not a frozen rest pose); its glow per
            vertex from the head back (C5: the share the moon's light has reached), its core light lights the world
  petals    petal_mesh_v16: real dispersal units (petal + fruit), white, not glowing; only the fruit's faint glow
            (flower.md). Lit by the whale's core light and the moon, nothing else.

  blender -b --factory-startup --python look_v17.py -- --out <dir> --look C5|C8a-A|C8a-B|C10 [--res 1920]
          [--samples 64] [--set k=v ...]
  -> <out>/<look>.png
"""
import bpy, sys, math, argparse, json
from pathlib import Path
import numpy as np
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
V16 = HERE.parent / 'v16'
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(V16))
import anim_v17 as av                 # noqa: E402  (the animatic's states; imports the board for the map)
from build_v17_board import unit, UP, MOON_DIR, cloud, near   # noqa: E402
import render_v16 as rv               # noqa: E402  (the v16 parts and their look)
import world_v16 as wv                # noqa: E402
import whale_look_v16 as wl           # noqa: E402
from whale_rig_v16 import SpineRig    # noqa: E402
import petal_mesh_v16 as pm           # noqa: E402

# the whale's look for v17 (director, look v1): the light from inside - the back dark, the chest's core the
# brightest, showing through the skin (its strokes hold it back: skin), the dots small, uneven and faint (they read as
# bulbs / stitching), no neon edge on the fins - the thin parts let the light through, pale sakura
WHALE_LOOK = dict(dot_r=0.045, dot_k=0.16, dot_jitter=0.85, edge_emit=0.0, edge_k=0.0, thin_emit=0.5, rim_emit=0.35,
                  skin_tint=(0.30, 0.34, 0.42), core_tex=0.95, core_mottle=0.6, back_dim=0.95, core_grazing=0.02,
                  core_emit=1.3, core_pow=4.0)

# each look frame: its cut, the moment in the cut (s), the lens's stop and its own look (world, whale, petals; one
# look frame a process, the world is built once)
MOMENTS = {
    'C5': dict(cut='C5', u=4.0, fstop=0.0, halo=1.0,      # the light half way from the head to the tail
               look=dict(beam_haze_r=(5.0, 11.0), beam_haze=0.008, vol_density=0.0003, air_streak=0.3)),
               # the moon's curtain as one band, the whale's head in it (v1: thin streaks over the whole frame)
    # C8a (director, look v2: A - the column strong, the dark deep; from the column's foot, now in the animatic):
    # the snow only in the column's light and thickest round the whale; a few big petals near the lens, lit, curled,
    # their edges letting the light through; the dark outside empty; no up-light on the belly (it lit the whale white)
    # (the camera is the look's own until the author picks C8a's movement - director: the animatic's C8a waits; the
    # moon is first seen face on in C10, so here it stays behind the opening's edge, above the frame)
    'C8a': dict(cut='C8a', u=2.5, fstop=2.8, n_far=60000, halo=0.35, n_col=45000, col_s=(0.0, 95.0),
                cam=(-16.0, -91.0, 1.7), lens=40.0, aim_off=(-6.0, 2.0, -14.0),
                near_col=9, mist=1.0,
                look=dict(beam_haze_r=(4.0, 7.5), beam_haze=0.012, vol_density=0.00005, air_streak=0.2, bounce=0.0,
                          shaft_r=7.5, whale_reach=14.0, near_k=0.0, near_fill=0.0)),
    'C10': dict(cut='C10', u=2.8, fstop=0.0, halo=0.12, halo_col=(1.0, 0.93, 0.84), lamp_k=0.3,
                # director, C10 v1 -> v2: against the moon the whale is backlit - no light on its belly (the rock's
                # stand-in excluded, the core's outside lamp off), the body dark, the moon only at its edges and through
                # the thin fins; the core warm white from inside, no pink rim on the body, the dots faint; it goes away
                # from the lens towards the moon, leaning across the disc so the long body, fins and flukes read
                tilt=(55.0, -90.0, 108.0),         # up over the disc, its back to us (bank +90 showed the belly grooves;
                                                   # 125 deg put its head on the rock, director C10 v2)
                look=dict(beam_haze=0.0, vol_density=0.00004, bounce=0.0, core_light=0.0, rim_emit=0.0, dot_k=0.08,
                          core_emit=3.0)),   # a faint core in the chest, on its way into the moon's white
}
LOOK = dict(rv.LOOK)
LOOK.update(WHALE_LOOK)
# the moon (director: like Tsukihime's - larger, white and shining, a soft glow round it, its face faint)
LOOK.update(moon_ang=6.5, moon_face=7.0, moon_gamma=0.75, moon_halo=1.6, halo_r=3.0)
LOOK.update(petal_size=0.040, petal_floor_px=1.6, mblur=0.5, near_fill=20000.0, near_k=1.0, halo_k=0.06)
DT = 1.0 / 24.0


class StraightPath:
    """a stand-in for v14_world.WhalePath: a straight line through p (the rig's anchor) along f, banked; the rig
    only reads s_at / s_dense / p_dense / s_tab / tau_tab / frame / stroke_phase0"""
    def __init__(self, p, f, bank_deg=0.0, speed=5.0, tau0=10.0):
        self.p = np.asarray(p, float); self.f = unit(f); self.v = speed; self.tau0 = tau0
        self.s_dense = np.linspace(-300.0, 300.0, 1201); self.p_dense = self.p[None] + self.s_dense[:, None] * self.f[None]
        self.s_tab = self.s_dense; self.tau_tab = tau0 + self.s_dense / speed; self.stroke_phase0 = 0.0
        left = unit(np.cross(UP, self.f)) if abs(self.f[2]) < 0.999 else np.array([1.0, 0, 0])
        up = unit(np.cross(self.f, left)); b = math.radians(bank_deg)
        self.left = math.cos(b) * left + math.sin(b) * up; self.up = unit(np.cross(self.f, self.left))

    def s_at(self, tau):
        return (tau - self.tau0) * self.v

    def frame(self, tau):
        return self.p + self.f * self.s_at(tau), self.f, self.left, self.up


class Whale(rv.Whale):
    """the v16 whale (glb, material, core light) placed where the animatic has it"""
    def place(self, d, tau=12.4):
        if d is None:
            self.ob.hide_render = True; self.light.data.energy = 0.0; self.path = None; return 0.0
        self.ob.hide_render = False
        self.path = path = StraightPath(d['p'], d['f'], d.get('bank', 0.0)); self.tau = tau
        self.rig = SpineRig(path, self.rest['V'])
        W = self.rig.pose(tau, amp=1.0); self.me.vertices.foreach_set('co', W.ravel()); self.W = W
        x = self.rest['V'][:, 0]
        glow, lit = float(d.get('glow', 0.0)), float(d.get('lit', 1.0))
        # lit: the share of the body (from the head, x +11 .. -12) the moon's light has reached. A long low toe
        # (the glow saturates fast) that runs a little ahead of the edge (director: just ahead of it, faintly lit)
        edge = 11.0 - lit * 23.0; self.edge = edge
        gv = glow * np.clip((x - edge) / 10.0 + 0.6, 0.0, 1.0) ** 2.5
        wl.set_glow(self.me, gv, np.zeros_like(gv), np.ones_like(gv))
        self.me.update()
        p, fw, lf, upv = path.frame(tau)
        g = float(np.mean(np.minimum(gv, 1.0))); self.g = g
        xc = 0.5 * (11.0 + max(edge, -12.0))               # the light sits in the lit part of the body
        self.light.location = Vector(tuple(p + fw * (xc - 1.5) - 3.0 * upv))
        self.light.data.energy = self.lk['core_light'] * g
        self.lit_c = p + fw * (xc - 1.5); self.lit_len = 11.0 - max(edge, -12.0); self.frame_ = (fw, lf, upv)
        return g

    def poses(self):
        """the skin a frame either side (motion blur)"""
        return self.rig.pose(self.tau - DT, amp=1.0), self.rig.pose(self.tau + DT, amp=1.0)


def halo(whale, k, col=(1.0, 0.80, 0.60)):
    """the light inside it glowing out into the air round the lit part (director: lit from inside, not from
    outside). EEVEE's volumes barely scatter a light inside a closed body, so an emitting haze, densest at the body
    and gone ~6 m out, stands in for that scattering; it follows the lit part (C5: only the head's half)"""
    ob = bpy.data.objects.get('WhaleHalo')
    if ob is None:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1.0); ob = bpy.context.active_object
        ob.name = 'WhaleHalo'
        m = bpy.data.materials.new('WhaleHaloV17'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
        for n in list(N):
            N.remove(n)
        out = N.new('ShaderNodeOutputMaterial'); pv = N.new('ShaderNodeVolumePrincipled')
        pv.inputs['Density'].default_value = 0.0; pv.inputs['Emission Color'].default_value = (*col, 1)
        tc = N.new('ShaderNodeTexCoord'); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'
        L.new(tc.outputs['Object'], ln.inputs[0])
        mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'
        mr.inputs['From Min'].default_value = 1.0; mr.inputs['From Max'].default_value = 0.15
        L.new(ln.outputs['Value'], mr.inputs['Value'])
        pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.0
        L.new(mr.outputs['Result'], pw.inputs[0])
        mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.name = 'HaloK'
        L.new(pw.outputs[0], mu.inputs[0]); L.new(mu.outputs[0], pv.inputs['Emission Strength'])
        L.new(pv.outputs[0], out.inputs['Volume']); ob.data.materials.append(m)
        for kk in ('visible_shadow',):
            try:
                setattr(ob, kk, False)
            except Exception:
                pass
    if whale.path is None or k <= 0:
        ob.hide_render = True; return
    ob.hide_render = False
    fw, lf, upv = whale.frame_
    a_ = 0.5 * whale.lit_len + 6.0; b_ = 7.5
    M = Matrix(((fw[0] * a_, lf[0] * b_, upv[0] * b_, whale.lit_c[0]), (fw[1] * a_, lf[1] * b_, upv[1] * b_, whale.lit_c[1]),
                (fw[2] * a_, lf[2] * b_, upv[2] * b_, whale.lit_c[2]), (0, 0, 0, 1)))
    ob.matrix_world = M
    ob.data.materials[0].node_tree.nodes['HaloK'].inputs[1].default_value = k * whale.g


def in_moonlight(P):
    """which points the moon's light reaches: followed up the beam to the canopy's rim, is it inside the opening
    (v14_world's fissure, the one world_v16's canopy is cut from)? The snow shows only there (director: lit in the
    column, gone outside it)"""
    P = np.atleast_2d(np.asarray(P, float)); w = av.bb.w
    k = (w.RIM_Z - P[:, 2]) / MOON_DIR[2]; Q = P + k[:, None] * MOON_DIR[None]
    return w._inside_rim(Q[:, 0], Q[:, 1], 1.0)[0] & (P[:, 2] < w.RIM_Z)


def mist(p, k, r=24.0):
    """the snow round the whale too fine to draw petal by petal (under a pixel from the lens): as what it is at
    that distance - a thicker, lit air round it in the column (gate D2: far snow is the haze's density)"""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r, location=tuple(p))
    ob = bpy.context.active_object; ob.name = 'SnowMist'
    m = bpy.data.materials.new('SnowMistV17'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
    for n in list(N):
        N.remove(n)
    out = N.new('ShaderNodeOutputMaterial'); vs = N.new('ShaderNodeVolumeScatter')
    vs.inputs['Color'].default_value = (0.95, 0.93, 0.9, 1); vs.inputs['Anisotropy'].default_value = 0.35
    tc = N.new('ShaderNodeTexCoord'); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'
    L.new(tc.outputs['Object'], ln.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'
    mr.inputs['From Min'].default_value = r; mr.inputs['From Max'].default_value = 0.3 * r
    mr.inputs['To Max'].default_value = 0.004 * k
    L.new(ln.outputs['Value'], mr.inputs['Value']); L.new(mr.outputs['Result'], vs.inputs['Density'])
    L.new(vs.outputs[0], out.inputs['Volume']); ob.data.materials.append(m)
    return ob


def petals_for(s, c, f, lens, res, lk, n_far, whale_p, whale_W=None):
    """the snow of the animatic's cloud (many more, real size) and a few near petals; each with its own drift and
    flutter so the shutter draws it (prev / next vertex arrays for the motion blur)"""
    pe = s.get('petals')
    if not pe:
        return []
    off = np.asarray(pe.get('off', (0.0, 0.0, 0.0)), float)
    P = cloud(pe['c'], pe['r'] * 1.4, n_far, 11, pe.get('hole'), pe.get('flat', 1.0)) + off
    if lk.get('n_col'):                 # the column's own snow, all along it (A2: down to the lens)
        gc = np.random.default_rng(21); n_ = int(lk['n_col']); s0_, s1_ = lk['col_s']
        A = np.asarray(av.bb.FOOT, float); e1 = unit(np.cross(MOON_DIR, UP)); e2 = np.cross(e1, MOON_DIR)
        rr = lk.get('shaft_r', 9.0) * np.sqrt(gc.random(n_)); th = gc.uniform(0, 2 * np.pi, n_)
        P = np.vstack([P, A + MOON_DIR * gc.uniform(s0_, s1_, n_)[:, None] + (rr * np.cos(th))[:, None] * e1 + (rr * np.sin(th))[:, None] * e2])
    if lk.get('near_col'):              # a few big petals in the column's light close to the lens (C8a): points in
        gc = np.random.default_rng(23); A = np.asarray(av.bb.FOOT, float)   # the frame 3-14 m out, inside the column
        r_ = unit(np.cross(f, UP)); u_ = np.cross(r_, f); n_ = 6000
        d_ = gc.uniform(3.0, 14.0, n_)
        Qc = c + f * d_[:, None] + r_ * (gc.uniform(-0.84, 0.84, n_) * d_ * 18.0 / lens)[:, None] \
            + u_ * (gc.uniform(-0.84, 0.84, n_) * d_ * 10.1 / lens)[:, None]
        Qc = Qc[np.linalg.norm(np.cross(Qc - A, MOON_DIR), axis=1) < lk.get('shaft_r', 6.5)][:1500]
        Qn = list(Qc[in_moonlight(Qc)][:int(lk['near_col'])])
        nearcol = np.array(Qn) if Qn else np.zeros((0, 3))
        print('  near column petals', len(Qn), [(round(float(np.linalg.norm(q - c)), 1), round(float((q - c) @ r_ / ((q - c) @ f)), 2),
              round(float((q - c) @ u_ / ((q - c) @ f)), 2)) for q in Qn], flush=True)
    else:
        nearcol = np.zeros((0, 3))
    nn = int(pe.get('near', 0) * lk.get('near_k', 1.0))
    # near petals 4-14 m out: soft, but still the shape of a petal at f/2.8 (v1: 1.5-9 m, white eggs)
    Pn = near(c, f, nn, 12, 4.0, 14.0) + off * 0.3 if nn > 0 else np.zeros((0, 3))
    obs = []
    for nm, Q, seed in (('PetalsFar', P, 7), ('PetalsNear', Pn, 8), ('PetalsNearCol', nearcol, 9)):
        if not len(Q):
            continue
        g = np.random.default_rng(seed)
        N = g.normal(size=(len(Q), 3)); N /= np.linalg.norm(N, axis=1, keepdims=True)
        T = np.cross(N, g.normal(size=(len(Q), 3))); T /= np.linalg.norm(T, axis=1, keepdims=True)
        D = Q - c; fz = D @ f
        r_ = unit(np.cross(f, UP)); u_ = np.cross(r_, f)
        keep = (fz > 0.3) & (np.abs(D @ r_) < fz * 18.0 / lens * 1.15 + 0.3) & (np.abs(D @ u_) < fz * 10.2 / lens * 1.15 + 0.3)
        # none over the whale's body in front of it (the board's rule: near petals never sit on the whale): its
        # outline as directions from the lens; a petal nearer than it whose blurred disc would touch it is left out
        if whale_W is not None:
            Wd = whale_W[::max(1, len(whale_W) // 1500)] - c; dwn = float(np.median(np.linalg.norm(Wd, axis=1)))
            Wd /= np.linalg.norm(Wd, axis=1, keepdims=True)
            Dn = D / np.maximum(np.linalg.norm(D, axis=1, keepdims=True), 1e-6)
            near_ = np.linalg.norm(D, axis=1) < dwn - 12.0
            if near_.any():
                idx = np.nonzero(near_)[0]
                cosmax = (Dn[idx] @ Wd.T).max(1)
                ap_r = lens / 1000.0 / max(float(lk.get('fstop_now', 2.0)), 0.5) / 2.0
                marg = np.radians(0.5) + (0.03 + ap_r) / np.linalg.norm(D[idx], axis=1)
                keep[idx[np.arccos(np.clip(cosmax, -1, 1)) < marg]] = False
        # the far snow shows where light falls on it - in the moon's column or the whale's light - and nowhere
        # else (director: lit in the column, gone outside it - the heart of the fantasy; unlit it was dirt)
        if nm == 'PetalsFar':
            A = np.asarray(av.bb.FOOT, float); dax = np.linalg.norm(np.cross(Q - A, MOON_DIR), axis=1)
            dwh = np.linalg.norm(Q - np.asarray(whale_p, float), axis=1) if whale_p is not None else np.full(len(Q), 1e9)
            near_axis = dax < lk.get('shaft_r', 14.0)      # the column as drawn (its haze), inside the moonlit slot
            cand = keep & near_axis
            lit = np.zeros(len(Q), bool); idx = np.nonzero(cand)[0]
            lit[idx] = in_moonlight(Q[idx])
            keep &= lit | (dwh < lk.get('whale_reach', 26.0))
        Q, N, T, fz = Q[keep], N[keep], T[keep], fz[keep]
        print('  petals', nm, int(keep.sum()), 'of', len(keep), flush=True)
        size = lk['petal_size'] * g.uniform(0.8, 1.25, len(Q))
        if nm == 'PetalsNearCol':
            size = size * 1.3                # the larger of the real ones (flower 6-8 cm across)
        # gate D2's plan: far snow ends where a petal is under a pixel - past that it is the haze, not points
        px = size * lens / 36.0 * res / np.maximum(fz, 1e-3)
        if nm == 'PetalsFar':
            k_ = px >= lk.get('far_min_px', 1.0); Q, N, T, fz, size = Q[k_], N[k_], T[k_], fz[k_], size[k_]
        size, alpha = pm.pixel_floor(size, fz, lens, res, lk['petal_floor_px'])
        fg = np.full(len(Q), 0.35)          # let go a while ago: the fruit's faint glow, fading (flower.md)
        if bpy.data.materials.get('PetalV16') is None:
            # seen from below against the moon, a petal shows the light through it: thin, paper-like - more of it
            # comes through than v16's 0.40 let (director: lit, its edges letting the light through)
            pm.petal_material('PetalV16', dict(transl=lk.get('petal_transl', 0.75)))
        ob = pm.build_petals(nm, Q, N, T, size, np.zeros(len(Q)), mat=bpy.data.materials['PetalV16'], alpha=alpha, fglow=fg)
        # its motion over the shutter: drifting up and sideways in the air the whale stirs, each its own way, and
        # turning over (flutter about its long axis) - the turn shows its thin edge in the blur
        v = np.array([-0.4, 0.2, 0.35]) + g.normal(0, 0.7, (len(Q), 3))
        w = g.normal(0, 5.0, len(Q))
        def at(dt):
            ang = (w * dt)[:, None]; B = np.cross(N, T)
            Nr = N * np.cos(ang) + B * np.sin(ang)
            return pm._verts(Q + v * dt, Nr, T, size).astype(np.float32)
        ob['_mb'] = 1
        obs.append((ob, at(-DT), pm._verts(Q, N, T, size).astype(np.float32), at(DT)))
    # the near petals between the lens and the lit air: that light reaches them from behind (EEVEE's volumes
    # light nothing), so an area light behind them, facing the lens, stands in for it - linked to them only
    lights = []
    nearob = next((o for o, *_ in obs if o.name.startswith('PetalsNear')), None)
    if nearob is not None and lk.get('near_fill', 0) > 0:
        ld = bpy.data.lights.new('NearFill', 'AREA'); ld.shape = 'DISK'; ld.size = 18.0; ld.energy = lk['near_fill']
        ld.color = tuple(lk.get('near_fill_color', lk.get('moon_color', (0.70, 0.80, 1.0))))
        try:
            ld.volume_factor = 0.0          # it lights the petals, not the air
        except Exception:
            pass
        lo = bpy.data.objects.new('NearFill', ld); bpy.context.scene.collection.objects.link(lo)
        lo.location = tuple(c + f * 20.0); lo.rotation_mode = 'QUATERNION'
        lo.rotation_quaternion = Vector(tuple(-f)).to_track_quat('-Z', 'Z')
        rc_ = bpy.data.collections.new('NearFillRecv'); rc_.objects.link(nearob)
        lo.light_linking.receiver_collection = rc_
        lights.append(lo)
    return obs, lights


def cam_matrix(c, f):
    r = unit(np.cross(f, UP)); u = np.cross(r, f)
    return Matrix(((r[0], u[0], -f[0], c[0]), (r[1], u[1], -f[1], c[1]), (r[2], u[2], -f[2], c[2]), (0, 0, 0, 1)))


def main(argv):
    ap = argparse.ArgumentParser(); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--look', default='C5'); ap.add_argument('--res', type=int, default=1920)
    ap.add_argument('--samples', type=int, default=64); ap.add_argument('--set', nargs='*', default=[])
    a = ap.parse_args(argv); a.out.mkdir(parents=True, exist_ok=True)
    name = a.look; m = MOMENTS[name]; cut = m['cut']
    lk = dict(LOOK); lk.update(m.get('look', {}))
    for k_ in ('n_col', 'col_s', 'near_col'):
        if k_ in m:
            lk[k_] = m[k_]
    for kv in a.set:
        k, v = kv.split('=')
        try:
            lk[k] = json.loads(v)
        except ValueError:
            lk[k] = v
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    wv.setup_eevee(a.samples, a.res); wv.build(lk); rv.add_glare(sc, lk['glare'])
    import mblur_v16
    mb = mblur_v16.MotionBlur(sc, float(lk['mblur'])); sc.frame_set(10)
    whale = Whale(lk)
    import moon_v16
    moon = moon_v16.Moon(lk)
    for nm in ('MoonDisc', 'MoonHalo'):
        if bpy.data.objects.get(nm) is not None:
            bpy.data.objects[nm].hide_render = True
    cd = bpy.data.cameras.new('Cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36.0; cd.clip_start = 0.02; cd.clip_end = 5000
    cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    u0 = float(lk.get('u', m['u']))

    def shot(u):
        s = av.state(cut, u); c = np.asarray(s['cam'], float)
        if m.get('cam'):                 # a look's own camera (A2), aimed with the animatic's pan on the whale
            cx, cy, dz = m['cam']; c = np.array([cx, cy, float(wv.terrain_z(cx, cy)) + dz])
            s['cam'] = tuple(c); s['lens'] = m.get('lens', s['lens'])
            s['f'] = tuple(unit(np.asarray(s['whale']['p'], float) + np.asarray(m.get('aim_off', (0, 0, 0)), float) - c))
            s['focus'] = float(np.linalg.norm(np.asarray(s['whale']['p'], float) - c))
            return s, c, unit(s['f'])
        gz = float(wv.terrain_z(c[0], c[1]))            # the camera on the real ground where the clay's stood in
        if c[2] < gz + 0.4:
            c[2] = gz + (c[2] - float(av.bb.w.ground_z(c[0], c[1])))
        return s, c, unit(s['f'])
    s, c, f = shot(u0)
    cd.lens = s['lens']; moon.place(c)
    mb.camera(cam, cam_matrix(*shot(u0 - DT)[1:]), cam_matrix(c, f), cam_matrix(*shot(u0 + DT)[1:]))
    wd = s.get('whale')
    if wd is not None and m.get('tilt'):
        # (off the axis deg, bank deg[, screen angle deg]): with a screen angle the whale leans that way across the
        # frame (0 = right, 90 = up), going away from the lens - its long body, fins and flukes over the disc (C10 v2)
        t_ = m['tilt']; a_, b_ = t_[0], t_[1]; f0 = unit(np.asarray(wd['f'], float))
        if len(t_) > 2:
            rr = unit(np.cross(f, UP)); uu = np.cross(rr, f); ph = math.radians(t_[2])
            side = unit(rr * math.cos(ph) + uu * math.sin(ph))
        else:
            side = unit(np.cross(f0, UP))
        wd['f'] = tuple(unit(f0 * math.cos(math.radians(a_)) + side * math.sin(math.radians(a_))))
        wd['bank'] = b_
    if wd is not None and m.get('glow_k'):
        wd['glow'] = float(wd.get('glow', 1.0)) * m['glow_k']
    whale.place(wd)
    if wd is not None:
        Wp, Wn = whale.poses(); mb.mesh(whale.ob, Wp, whale.W, Wn)
    lp = s.get('lamp')
    if lp:
        lo_ = bpy.data.objects.new('ShaftLampL', bpy.data.lights.new('ShaftLampL', 'POINT')); sc.collection.objects.link(lo_)
        av.bb.no_shadow(lo_.data); lo_.data.shadow_soft_size = 6.0; lo_.data.color = lk.get('moon_color', (0.70, 0.80, 1.0))
        lo_.location = tuple(lp[0]); lo_.data.energy = float(lp[1]) * m.get('lamp_k', 1.0)
        if wd is not None:                  # the rock's stand-in light does not touch the whale: against the moon
            xc_ = bpy.data.collections.new('ShaftLampExcl'); xc_.objects.link(whale.ob)   # it is backlit (C10 v2)
            lo_.light_linking.receiver_collection = xc_
            xc_.collection_objects[0].light_linking.link_state = 'EXCLUDE'
    lk['fstop_now'] = m.get('fstop', 0.0) or 8.0
    res = petals_for(s, c, f, s['lens'], a.res, lk, m.get('n_far', 30000), wd['p'] if wd else None,
                     whale.W if wd else None)
    for ob, Vp, V, Vn in (res[0] if res else []):
        mb.mesh(ob, Vp, V, Vn)
    halo(whale, lk['halo_k'] * m.get('halo', 1.0), m.get('halo_col', (1.0, 0.80, 0.60)))
    if m.get('mist') and wd is not None:
        mist(np.asarray(wd['p'], float), float(m['mist']))
    fs = m.get('fstop', 0.0)
    cd.dof.use_dof = fs > 0
    if fs > 0:
        cd.dof.aperture_fstop = fs; cd.dof.focus_distance = float(s.get('focus') or np.linalg.norm(np.asarray(wd['p']) - c))
    sc.view_settings.exposure = float(lk.get('exposure', wv.LOOK_W['exposure']))
    sc.render.filepath = str(a.out / f'{name}.png')
    bpy.ops.render.render(write_still=True)
    print('look', name, flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
