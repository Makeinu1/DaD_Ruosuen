#!/usr/bin/env python3
"""v15 script (2026-11-30) -> render_cut.py data: one continuous whale route, the 11 cuts' cameras.

The clay previs (../../previs/v15-script/build_v15_clay.py) fixed the cameras and the route; this writes the
same, per frame, in the format bridge/export_cut.py writes for the v14 cuts, so render_cut.py renders it
with the production whale, light, flowers and petals:

  <out>/cut.json        meta (route='v15') + per-frame camera / whale body frame / whale light
  <out>/flowers.npz     the S1 colony the cut sees (v15_fx.field: ground point, bloom time, petal release times)
  <out>/petals/f_####.npz  the petal snow per frame (v15_fx: the field's petals, the colony's snow in the air,
                        the C8 ring wave, the C9/C10 tunnel, the C11 falling snow)

Film time runs at the whale's own speed inside a cut (1 s of film = 1 s of path time); time is only
skipped between cuts.

  python export_v15.py --cut C3 --out C:/VideoStudio/projects/ruosuen/cache/v15_C3 [--fps 24] [--step 2]
"""
import argparse, json, math, sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
PREV = HERE.parent.parent / 'previs'
sys.path.insert(0, str(PREV / 'v15-script')); sys.path.insert(0, str(PREV / 'v14-director-rebuild'))
import v14_world as w            # noqa: E402
import v15_route as vr           # noqa: E402
sys.path.insert(0, str(HERE))
import v15_fx as fx              # noqa: E402

UP = np.array([0.0, 0.0, 1.0]); PC = w.PC_EYE
CONTACT = 60.5                   # path time the head enters the moonbeam (C5); the glow ignites head -> tail from here


def unit(v):
    v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-12)


def pdir(az, pit):
    a, p = math.radians(az), math.radians(pit)
    return np.array([math.cos(a) * math.cos(p), math.sin(a) * math.cos(p), math.sin(p)])


def gcam(x, y, h):
    return np.array([x, y, max(float(fx.mesh_z(x, y)), 0.0) + h])          # on the rendered ground


def smooth(u):
    u = np.clip(u, 0, 1); return u * u * (3 - 2 * u)


def keyed(keys, t):
    """(t, az, pitch) keys, eased between them (az unwrapped as written)"""
    ts = [k[0] for k in keys]
    if t <= ts[0]:
        return keys[0][1:]
    for (t0, a0, p0), (t1, a1, p1) in zip(keys, keys[1:]):
        if t <= t1:
            u = smooth((t - t0) / (t1 - t0)); return a0 + (a1 - a0) * u, p0 + (p1 - p0) * u
    return keys[-1][1:]


def hand(t, amp=0.35):
    """slow handheld drift (deg): a few incommensurate sines"""
    return (amp * (math.sin(1.3 * t) + 0.6 * math.sin(2.9 * t + 1.0)), amp * 0.7 * (math.sin(1.7 * t + 2.0) + 0.5 * math.sin(3.7 * t)))


# film start/end (s), path time at film start, camera(t) -> (pos, forward, lens)
F1 = unit(np.array((-5.0, -30.0, 14.0)) - PC)
C3_KEYS = [(35.5, 95, 1), (38.5, 95, 2), (40.5, 95, 4), (43.5, 93, 12), (45.6, 93, 38), (46.5, 92, 72),
           (47.6, 20, 62), (48.5, -86, 45), (50.5, -80, 24)]   # the turn: right, through the east


def cam_c3(t):
    a, p = keyed(C3_KEYS, t); ha, hp = hand(t, 0.5 if t > 46 else 0.3)
    return PC, pdir(a + ha, p + hp), 18.0


def cam_c5(t):
    return gcam(-24, -104, 1.2), pdir(-80 + 20 * smooth((t - 58.0) / 8.0), 14), 24.0


C8 = gcam(60, -10, 1.2)
_c8_aim = {}


def cam_c8(t):
    """85 mm, follows the whale (a point 3 m behind its centre) with a 0.5 s lag, max 3.4 deg/s"""
    lag = 0.5
    p, f, l, u = vr.frame(t - lag)
    return C8, unit(p - f * 3.0 - C8), 85.0


# C7: one flower of the colony (FL-01 Hero V5 S1, animated), 0.3 m, 50 mm, from the NNE looking SSW (the whale's
# light from the front left): it is open; one petal lets go, then the rest, and they lift past us
HERO = np.array([44.0, -47.0, 0.0]); HERO[2] = float(fx.mesh_z(HERO[0], HERO[1]))
HERO_HEAD = HERO + np.array([0.0, 0.0, 0.075])
C7_CAM = HERO_HEAD + pdir(20, 8) * 0.30     # on the whale's side (it is NE, leaving): its light models the flower
HERO_F = (70.0, 150.0)          # Hero V5 S1 frames over C7 (f45 open, ~f95-150 the five petals and fruit let go)


AZ_E = math.degrees(math.atan2(vr.EXIT[1], vr.EXIT[0]))
C9 = vr.PATH.pos(147.0) + np.array([0, 0, -25.0]) + np.array([math.cos(math.radians(AZ_E)), math.sin(math.radians(AZ_E)), 0]) * 5.0
CUTS = {
    'C1': (0.0, 5.0, 3.5, lambda t: (PC, F1, 24.0)),
    'C3': (5.0, 20.0, 34.8, cam_c3),                       # C2 + C3: one take (from the head breaking the surface)
    'C4': (20.0, 25.0, 51.5, lambda t: (np.array([-48.0, -86.0, 40.0]), pdir(-70, -32), 24.0)),
    'C5': (25.0, 33.0, 58.0, cam_c5),
    'C6': (33.0, 39.0, 82.0, lambda t: (gcam(30, -56, 0.15), pdir(38, 10), 24.0)),   # among the flowers
    'C7': (39.0, 43.5, 90.0, lambda t: (C7_CAM, unit(HERO_HEAD - C7_CAM), 50.0)),
    'C8': (43.5, 55.5, 99.0, cam_c8),
    'C9': (55.5, 60.0, 145.5, lambda t: (C9, pdir(AZ_E + 180, 72), 24.0)),
    'C10': (60.0, 68.0, 152.5, lambda t: (np.array([-55.5, -85.0, 4.1]), unit([0.0988, 0.7470, 0.6574]), 100.0)),
    'C11': (68.0, 75.0, None, lambda t: (PC, F1, 24.0)),
}
MOON = {'C10': {'p': [-4.8, 212.6, 255.0], 'ang_r': 0.040}}
# flowers: max distance; snow: (field petals A, colony snow density /m^3, max distance, falling); None = none
# near: a denser shell of the same snow around the lens (rho, dmax), so the foreground is never empty
FX = {
# base: how bright a petal is on its own (the petals borrow the whale's light: near it bright, far from it dim)
    'C6': dict(flowers=70.0, A=True, base=0.25),
    'C7': dict(flowers=14.0, A=True, base=0.25, near_min=0.5),        # nothing white smeared over the lens
    'C8': dict(A=True, rho=0.10, dmax=170.0, ring=True, base=0.025, near_min=30.0),     # the near layer: NearSnow
    'C9': dict(rho=0.10, dmax=90.0, near=(0.12, 25.0), tunnel=True, tunnel_k=2.5, tunnel_n=28000, base=0.02, near_b=0.2),
    'C10': dict(rho=0.03, dmax=380.0, tunnel=True, tunnel_k=1.8, base=0.05),
    'C11': dict(rho=0.08, dmax=160.0, falling=True, base=0.012, moonlit=1.0),        # near layer: NearSnow; lit only in the beam
}


def write_flowers(out, cut, frames, dmax):
    P, tb, det, idx = fx.field()
    vis = np.zeros(len(P), bool)
    for fr in frames[::6]:
        vis |= fx.in_view(P + [0, 0, fx.FLOWER_H], fr['cam'], margin=1.1, dmax=dmax)
    if cut == 'C7':                                   # nothing between the lens and the flower
        q = P[:, :2]; a = C7_CAM[:2]; b = HERO[:2]; ab = b - a
        s = np.clip(((q - a) @ ab) / (ab @ ab), 0, 1); dline = np.linalg.norm(q - (a + s[:, None] * ab), axis=1)
        vis &= (np.linalg.norm(q - b, axis=1) > 0.15) & (dline > 0.12) & (np.linalg.norm(q - a, axis=1) > 0.35)
    np.savez_compressed(out / 'flowers.npz', p=P[vis].astype(np.float32), tb=tb[vis].astype(np.float32),
                        det=det[vis].astype(np.float32), idx=idx[vis])
    print(f'  flowers: {int(vis.sum())} of {len(P)} in view')


def write_petals(out, cut, frames, step):
    cfg = FX[cut]; pd = out / 'petals'; pd.mkdir(exist_ok=True)
    falling = cfg.get('falling', False)
    snow = None
    if cfg.get('rho'):
        ts = [fr['_st'] for fr in frames[::12]] + [frames[-1]['_st']]
        cells = fx.snow_cells([fr['cam'] for fr in frames[::12]] + [frames[-1]['cam']], cfg['dmax'], ts, falling)
        snow = fx.snow_seed(cells, cfg['rho'])
        print(f'  snow: {len(cells)} cells, {len(snow[0])} seeds')
        if cfg.get('near'):
            cells = fx.snow_cells([fr['cam'] for fr in frames[::12]] + [frames[-1]['cam']], cfg['near'][1], ts, falling)
            near = fx.snow_seed(cells, cfg['near'][0], salt=7)
            snow = (np.vstack([snow[0], near[0]]), np.concatenate([snow[1], near[1] + 5e8]))
            print(f'  near snow: {len(cells)} cells, {len(near[0])} seeds')
    nmax = 0
    for fr in frames[::step]:
        t = fr['tau']; cam = fr['cam']; I = fr['whale_light']['I']
        Ps, Ss, Is, Gs = [], [], [], []
        if cfg.get('A'):
            p, sp, pid = fx.petals_field(t)
            Ps.append(p); Ss.append(sp); Is.append(pid.astype(np.float64)); Gs.append(np.full(len(p), 1.0))
        if snow is not None:
            p, sp = fx.snow_at(snow[0], snow[1], fr['_st'], falling)
            keep = np.ones(len(p), bool) if falling else fx.hsh(snow[1], 11) < fx.smooth((t - fx.SNOW_T0) / 8.0)
            Ps.append(p[keep]); Ss.append(sp[keep]); Is.append(snow[1][keep] + 1e9); Gs.append(np.zeros(keep.sum()))
        spark = None
        if cfg.get('tunnel'):
            spark = fx.tunnel_sparks(t, n=cfg.get('tunnel_n', 7000))
            Ps.append(spark[0]); Ss.append(fx.hsh(spark[2], 37) * 6.28); Is.append(spark[2] + 2e9); Gs.append(np.zeros(len(spark[0])))
        if cfg.get('ring'):
            spark = fx.ring_sparks(t, view=cam['f'])
            Ps.append(spark[0]); Ss.append(fx.hsh(spark[2], 37) * 6.28); Is.append(spark[2] + 2e9); Gs.append(np.zeros(len(spark[0])))
        if not Ps:
            continue
        p = np.vstack(Ps); spin = np.concatenate(Ss); ids = np.concatenate(Is); fruit = np.concatenate(Gs)
        v = fx.in_view(p, cam, margin=1.08, dmax=cfg.get('dmax', 120.0), dmin=cfg.get('near_min', 0.0))
        p, spin, ids, fruit = p[v], spin[v], ids[v], fruit[v]
        glint = np.zeros(len(p))
        if cfg.get('tunnel'):
            p, g = fx.tunnel(p, t); glint += g
            sp_ = ids >= 2e9                            # the wall's own petals: only their glint
            glint[sp_] = 0.0
            if spark is not None and len(spark[0]):
                glint[sp_] = np.interp(ids[sp_] - 2e9, spark[2], spark[1]) * cfg.get('tunnel_k', 1.0)
        if cfg.get('ring'):
            p, g = fx.ring(p, t); glint += g
            sp_ = ids >= 2e9                            # the wave's own sparks: only their glint
            glint[sp_] = 0.0
            if spark is not None and len(spark[0]):
                glint[sp_] = np.interp(ids[sp_] - 2e9, spark[2], spark[1])
        beam = cfg['moonlit'] * w.moonlit(p) if cfg.get('moonlit') else fx.beam_lit(p)   # C11: only the real moonbeam
        bright = cfg['base'] * (0.7 + 0.6 * fx.hsh(ids, 12)) + fx.whale_lit(p, t, I) + 1.6 * glint + beam
        if cfg.get('near_b'):                          # the near petals catch the air's glow (they read as petals, not dust)
            bright += cfg['near_b'] * np.exp(-np.linalg.norm(p - np.array(cam['pos']), axis=1) / 15.0)
        nmax = max(nmax, len(p))
        np.savez_compressed(pd / f"f_{fr['k']:04d}.npz", p=p.astype(np.float32), spin=spin.astype(np.float32),
                            bright=bright.astype(np.float32), fruit=(fruit * (fx.hsh(ids, 13) < 0.25)).astype(np.float32),
                            kind=np.zeros(len(p), np.int8), idx=ids)
    print(f'  petals: up to {nmax} per frame')


def cam_dict(pos, f, lens):
    f = unit(f); r = unit(np.cross(f, UP)); u = np.cross(r, f)
    return {'pos': list(map(float, pos)), 'r': r.tolist(), 'u': u.tolist(), 'f': f.tolist(), 'lens_mm': float(lens),
            'sensor_w_mm': 36.0, 'sensor_h_mm': 20.25,
            'yaw_deg': math.degrees(math.atan2(f[1], f[0])), 'pitch_deg': math.degrees(math.asin(f[2]))}


# C8 (the key shot): one exaggerated move - a big stroke (anticipation), the ring wave from the tail, a slow
# roll that shows the white belly to the camera, then back (the fins follow through in the deform)
C8_ROLL = math.radians(48.0)


def c8_roll(t):
    """extra roll (rad) around the stroke at RING_T: in over 1.6 s, held, out over 2 s; its sign turns the belly
    towards the camera"""
    u = t - fx.RING_T
    k = fx.smooth((u + 0.6) / 1.6) * (1.0 - fx.smooth((u - 2.4) / 2.0))
    if k <= 0:
        return 0.0
    best = 0.0
    for sg in (1.0, -1.0):
        p, f, l, up = vr.PATH.frame(float(fx.RING_T + 1.0), extra_roll=sg * C8_ROLL)
        score = float(np.dot(-up, unit(C8 - p)))
        if score > best or best == 0.0:
            best, sgn = score, sg
    return float(sgn * C8_ROLL * k)


def c8_amp(t):
    """stroke amplitude: one big stroke just before the ring (the push that sends it)"""
    u = t - fx.RING_T
    return 1.9 + 1.6 * math.exp(-((u + 0.5) / 0.9) ** 2)


def c1_lake():
    """C1: the moon's path on the lake - a tall far area light on the line of sight through the whale's crossing
    (screen x ~0.67), so its specular falls on the water from ~40 m to the far shore, behind the whale"""
    cam = cam_dict(PC, F1, 24.0)
    f = np.array(cam['f']); r = np.array(cam['r'])
    ray = f + r * 0.25; ray[2] = 0.0; ray = unit(ray)
    light = PC + ray * 250.0; light[2] = 12.0
    aim = PC + ray * 75.0; aim[2] = 0.0
    return {'light': light.tolist(), 'aim': aim.tolist(), 'size': [6.0, 24.0], 'patch': [-14.0, 34.0, -56.0, -28.0]}


def c3_lake():
    """C3 (C2's half): the moon's path behind the surfacing whale (its head reads against the glitter, not in the
    moonlight - that first touches it in C5), and the rings where it broke the surface"""
    w0 = vr.PATH.pos(36.5); ray = w0 - PC; ray[2] = 0.0; ray = unit(ray)
    light = PC + ray * 250.0; light[2] = 12.0
    aim = PC + ray * 60.0; aim[2] = 0.0
    return {'light': light.tolist(), 'aim': aim.tolist(), 'size': [6.0, 24.0], 'patch': [-82.0, -40.0, -64.0, -24.0],
            'rings': fx.emerge_rings()}


def write_spray(out, frames):
    sd = out / 'spray'; sd.mkdir(exist_ok=True); nmax = 0
    for fr in frames:
        p, v, s, a = fx.spray_at(fr['tau'])
        nmax = max(nmax, len(p))
        np.savez_compressed(sd / f"f_{fr['k']:04d}.npz", p=p.astype(np.float32), v=v.astype(np.float32),
                            s=s.astype(np.float32), a=a.astype(np.float32))
    print(f'  spray: up to {nmax} drops per frame')


def whale_light(t, p, up):
    return (p - up * 3.0).tolist(), float(smooth((t - CONTACT - 1.0) / 3.0))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cut', required=True); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--fps', type=int, default=24)
    ap.add_argument('--step', type=int, default=1, help='petal files only every step frames (render --step)')
    a = ap.parse_args()
    s0, s1, t0, camf = CUTS[a.cut]
    n = int(round((s1 - s0) * a.fps)); frames = []
    for k in range(n):
        ft = k / a.fps; t = (t0 if t0 is not None else 0.0) + ft
        pos, f, lens = camf(t)
        if t0 is None:                                     # C11: no whale
            rec_wh = {'p': [0.0, 0.0, -500.0], 'fwd': [1.0, 0, 0], 'left': [0, 1.0, 0], 'up': [0, 0, 1.0], 'amp': 0.0, 'hide': 1}
            wl = ([0.0, 0.0, -500.0], 0.0)
        else:
            roll = c8_roll(t) if a.cut == 'C8' else 0.0
            p, fw, l, u = vr.PATH.frame(float(t), extra_roll=roll)
            rec_wh = {'p': p.tolist(), 'fwd': fw.tolist(), 'left': l.tolist(), 'up': u.tolist(),
                      'amp': c8_amp(t) if a.cut == 'C8' else 1.9,
                      'extra_roll': 0.0, 'glow': float(smooth((t - CONTACT) / 4.0)), 'opal': 0.0, 'melt': 0.0}
            wl = whale_light(t, p, u)
        frames.append({'k': k, 't': round(s0 + ft, 5), 'tau': float(t) if t0 is not None else 200.0 + ft,
                       'cam': cam_dict(pos, f, lens), 'whale': rec_wh,
                       'whale_light': {'p': wl[0], 'I': wl[1]}, 'climax': 0.0,
                       '_st': float(t) if t0 is not None else 30.0 + ft})
    meta = {'cut': a.cut, 'route': 'v15', 'film_start_s': s0, 'film_end_s': s1, 'fps': a.fps, 'n_frames': n, 'every': 1,
            'moon': MOON.get(a.cut), 'previs_version': 'v15-script', 'coords': 'previs world: X east, Y north, Z up, metres; lake Z=0',
            'moon_dir': w.MOON_DIR.tolist(), 'ev_contact': CONTACT, 'rim_z': w.RIM_Z, 'top_z': w.TOP_Z,
            'top_narrow': w.TOP_NARROW, 'fissure': w.FISSURE, 'party': [], 'pc': w.PC.tolist(),
            'stroke_phase0': float(vr.PATH.stroke_phase0), 'fast_stroke_tau': None, 'frames': frames}
    if a.cut == 'C7':
        meta['hero_flower'] = {'p': HERO.tolist(), 'head': HERO_HEAD.tolist(), 'f0': HERO_F[0], 'f1': HERO_F[1]}
        meta['focus_p'] = HERO_HEAD.tolist()
    if a.cut == 'C1':
        meta['lake'] = c1_lake()
    if a.cut == 'C3':
        meta['lake'] = c3_lake()
    if a.cut == 'C11':                     # the same lake as C1 (the bookend): petals landing on the moon's path
        L = c1_lake(); g = np.random.default_rng(1130)
        x0, x1, y0, y1 = L['patch']
        L['rings'] = [[float(g.uniform(x0 + 4, x1 - 4)), float(g.uniform(y0 + 4, y1 - 4)), 200.0 + float(g.uniform(-1.0, 7.0)),
                       float(g.uniform(0.06, 0.12))] for _ in range(60)]
        meta['lake'] = L
    a.out.mkdir(parents=True, exist_ok=True)
    if a.cut == 'C3':
        write_spray(a.out, frames)
    if a.cut in FX and FX[a.cut].get('flowers'):
        write_flowers(a.out, a.cut, frames, FX[a.cut]['flowers'])
    if a.cut in FX and (FX[a.cut].get('A') or FX[a.cut].get('rho')):
        write_petals(a.out, a.cut, frames, a.step)
    for fr in frames:
        fr.pop('_st', None)
    (a.out / 'cut.json').write_text(json.dumps(meta, indent=1), encoding='utf-8')
    print('done', a.cut, n, 'frames ->', a.out)


if __name__ == '__main__':
    main()
