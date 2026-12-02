"""v15 driver as run on the VideoStudio PC (paths are that PC's): export (bridge/export_v15.py, step 2) and render
(blender/render_cut.py) each cut with the shared look (COMMON) and the per-cut look (PER).
  python run_v15.py <blender.exe> <python.exe> <export|render|both> <C1,C3,...> [label] [extra render args]
Writes renders/v15_<cut>_<label>/beauty/####.png and appends to renders/v15_run.log.
Extra args come last, so a test can override any --set (e.g. --frames 36,72 --set rock_rim=1.2)."""
import subprocess, sys, time
ROOT = r"C:\VideoStudio\projects\ruosuen"; R = ROOT + r"\repo_v21"; P15 = R + r"\dm\episode-01\ending\current\production-v15"
BL = sys.argv[1]; PY = sys.argv[2]; mode = sys.argv[3]; cuts = sys.argv[4].split(','); extra = sys.argv[5:]


def S(*kv):
    out = []
    for x in kv:
        out += ['--set', x]
    return out


COMMON = S('whale_v=21', 'near_n=0', 'flower_model=crowd_v3', 'flower_scale=0.15', 'petal_shape=1', 'flower_near_d=8',
           'slab_poly=1', 'petal_emit=3.0', 'petal_min_px=1.2', 'whale_form=0.85', 'whale_tex=1.0', 'fin_follow=0.25',
           'body_flex=0.5', 'ground_v15=1', 'rock_fine=1', 'ground_tex=1')
NIGHT = S('petal_near_r=0', 'bg=0.012,0.02,0.045')
PER = {
    'C1': ['--look', 'r13'] + NIGHT,
    'C3': ['--look', 'r13'] + NIGHT,
    'C4': ['--look', 'r13'] + NIGHT + S('whale_skyrim=1.5'),
    'C5': ['--look', 'r13'] + S('petal_near_r=0', 'beam_haze=0.004', 'ignite_span=2.0', 'ignite_ramp=0.6', 'ignite_flash=0.8'),
    'C6': ['--look', 'r13'] + S('whale_light_ground=1', 'petal_near_r=3', 'whale_light_w=30000'),
    'C7': ['--look', 'r13'] + S('whale_light_ground=1', 'petal_near_r=1.5', 'fstop=5.6'),
    'C8': ['--look', 'r13'] + S('petal_near_r=4', 'fstop=4', 'petal_min_px=1.0', 'near_n=900', 'near_world=1', 'near_zmin=2',
                                'near_zmax=40', 'near_ax_k=2.3', 'near_size=0.03', 'near_drift=0.3,0.2,0.5', 'near_fade=25,60'),
    'C9': ['--look', 'r13'] + S('petal_near_r=4', 'petal_min_px=0'),
    'C10': ['--look', 'r18'] + S('petal_near_r=0', 'petal_min_px=0.6', 'sky_match=1', 'rock_facet_lo=0.8', 'rock_rim=0.4'),
    'C11': ['--look', 'r13'] + S('petal_near_r=4', 'petal_min_px=0.6'),
}
log = open(ROOT + r"\renders\v15_run.log", "a")
for c in cuts:
    cache = ROOT + r"\cache\v15_" + c
    if mode in ('export', 'both'):
        t = time.time(); r = subprocess.run([PY, P15 + r"\bridge\export_v15.py", '--cut', c, '--out', cache, '--step', '2'],
                                            capture_output=True, text=True)
        log.write(f"EXPORT {c} {time.time()-t:.0f}s {r.stdout[-400:]} {r.stderr[-800:]}\n"); log.flush()
    if mode in ('render', 'both'):
        lab = extra[0] if extra and not extra[0].startswith('-') else None
        out = ROOT + r"\renders\v15_" + c + ('_' + lab if lab else '')
        ex = extra[1:] if lab else extra
        t = time.time()
        r = subprocess.run([BL, '-b', '--factory-startup', '--python', P15 + r"\blender\render_cut.py", '--', '--cache', cache,
                            '--out', out] + COMMON + PER[c] + ex, capture_output=True, text=True)
        tail = [l for l in r.stdout.splitlines() if l.startswith(('  ', 'built', 'done', 'Traceback', 'Error', '  File'))][-14:]
        log.write(f"RENDER {c} {time.time()-t:.0f}s rc={r.returncode} " + " | ".join(tail) + " ERR " + r.stderr[-1200:] + "\n"); log.flush()
log.write("ALLDONE " + ",".join(cuts) + "\n"); log.close()
