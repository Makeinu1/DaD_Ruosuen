#!/usr/bin/env python3
"""v15 script (2026-11-30) -> render_cut.py data: one continuous whale route, the 11 cuts' cameras.

The clay previs (../../previs/v15-script/build_v15_clay.py) fixed the cameras and the route; this writes the
same, per frame, in the format bridge/export_cut.py writes for the v14 cuts, so render_cut.py renders it
with the production whale, light, flowers and petals:

  <out>/cut.json        meta (route='v15') + per-frame camera / whale body frame / whale light

Film time runs at the whale's own speed inside a cut (1 s of film = 1 s of path time); time is only
skipped between cuts.

  python export_v15.py --cut C3 --out C:/VideoStudio/projects/ruosuen/cache/v15_C3 [--fps 24]
"""
import argparse, json, math, sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
PREV = HERE.parent.parent / 'previs'
sys.path.insert(0, str(PREV / 'v15-script')); sys.path.insert(0, str(PREV / 'v14-director-rebuild'))
import v14_world as w            # noqa: E402
import v15_route as vr           # noqa: E402

UP = np.array([0.0, 0.0, 1.0]); PC = w.PC_EYE
CONTACT = 60.5                   # path time the head enters the moonbeam (C5); the glow ignites head -> tail from here


def unit(v):
    v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-12)


def pdir(az, pit):
    a, p = math.radians(az), math.radians(pit)
    return np.array([math.cos(a) * math.cos(p), math.sin(a) * math.cos(p), math.sin(p)])


def gcam(x, y, h):
    return np.array([x, y, max(float(w.ground_z(x, y)), 0.0) + h])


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


AZ_E = math.degrees(math.atan2(vr.EXIT[1], vr.EXIT[0]))
C9 = vr.PATH.pos(147.0) + np.array([0, 0, -25.0]) + np.array([math.cos(math.radians(AZ_E)), math.sin(math.radians(AZ_E)), 0]) * 5.0
CUTS = {
    'C1': (0.0, 5.0, 3.5, lambda t: (PC, F1, 24.0)),
    'C3': (5.0, 20.0, 35.5, cam_c3),                       # C2 + C3: one take
    'C4': (20.0, 25.0, 51.5, lambda t: (np.array([-48.0, -86.0, 40.0]), pdir(-70, -32), 24.0)),
    'C5': (25.0, 33.0, 58.0, cam_c5),
    'C6': (33.0, 39.0, 82.0, lambda t: (gcam(30, -56, 1.6), pdir(38, 12), 24.0)),
    'C8': (43.5, 55.5, 99.0, cam_c8),
    'C9': (55.5, 60.0, 145.5, lambda t: (C9, pdir(AZ_E + 180, 72), 24.0)),
    'C10': (60.0, 68.0, 152.5, lambda t: (np.array([-55.5, -85.0, 4.1]), unit([0.0988, 0.7470, 0.6574]), 100.0)),
    'C11': (68.0, 75.0, None, lambda t: (PC, F1, 24.0)),
}
MOON = {'C10': {'p': [-4.8, 212.6, 255.0], 'ang_r': 0.040}}


def cam_dict(pos, f, lens):
    f = unit(f); r = unit(np.cross(f, UP)); u = np.cross(r, f)
    return {'pos': list(map(float, pos)), 'r': r.tolist(), 'u': u.tolist(), 'f': f.tolist(), 'lens_mm': float(lens),
            'sensor_w_mm': 36.0, 'sensor_h_mm': 20.25,
            'yaw_deg': math.degrees(math.atan2(f[1], f[0])), 'pitch_deg': math.degrees(math.asin(f[2]))}


def whale_light(t, p, up):
    return (p - up * 3.0).tolist(), float(smooth((t - CONTACT - 1.0) / 3.0))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cut', required=True); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--fps', type=int, default=24)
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
            p, fw, l, u = vr.frame(t)
            rec_wh = {'p': p.tolist(), 'fwd': fw.tolist(), 'left': l.tolist(), 'up': u.tolist(), 'amp': 1.9,
                      'extra_roll': 0.0, 'glow': float(smooth((t - CONTACT) / 4.0)), 'opal': 0.0, 'melt': 0.0}
            wl = whale_light(t, p, u)
        frames.append({'k': k, 't': round(s0 + ft, 5), 'tau': float(t), 'cam': cam_dict(pos, f, lens), 'whale': rec_wh,
                       'whale_light': {'p': wl[0], 'I': wl[1]}, 'climax': 0.0})
    meta = {'cut': a.cut, 'route': 'v15', 'film_start_s': s0, 'film_end_s': s1, 'fps': a.fps, 'n_frames': n, 'every': 1,
            'moon': MOON.get(a.cut), 'previs_version': 'v15-script', 'coords': 'previs world: X east, Y north, Z up, metres; lake Z=0',
            'moon_dir': w.MOON_DIR.tolist(), 'ev_contact': CONTACT, 'rim_z': w.RIM_Z, 'top_z': w.TOP_Z,
            'top_narrow': w.TOP_NARROW, 'fissure': w.FISSURE, 'party': [], 'pc': w.PC.tolist(),
            'stroke_phase0': float(vr.PATH.stroke_phase0), 'fast_stroke_tau': None, 'frames': frames}
    a.out.mkdir(parents=True, exist_ok=True)
    (a.out / 'cut.json').write_text(json.dumps(meta, indent=1), encoding='utf-8')
    print('done', a.cut, n, 'frames ->', a.out)


if __name__ == '__main__':
    main()
