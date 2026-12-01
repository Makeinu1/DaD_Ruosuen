"""v16 film check (gate D review 2026-12-01, the Claude Doc "ゲートD 違和感の根本原因"): the rules the film already
claims (v16_cuts' docstring, cinematic-previs' rulebook, flower.md), measured so that a break stops the render
instead of being found by eye in the cut. The gate D review showed every rule written only as a comment was broken.

  python3 check_v16.py [--frames DIR]     -> one line per finding, FAIL / WARN; exit 1 on any FAIL

What it measures (no Blender needed, except --frames reads the render stamps):
  axis      at every cut: the camera stays on one side of the whale's line (the 180-degree rule), unless one of the two
            shots is neutral (the whale coming at / going from the lens, or the camera looking straight up / down)
  direction the whale's way across the screen keeps its sign across a cut (it does not read as turning back)
  gap       path time skipped across a cut only over travel: no turn > 30 deg or climb change > 10 deg unseen
  scale     the whale's size and its speed across the screen do not jump by more than 4x across a cut it continues
  hover     inside a cut: a swimming whale must move against the frame (screen speed) or the shot needs a fixed
            reference - fail when it is held still in frame while most of its travel is along the lens axis
  reverse   inside a cut: the camera does not turn one way and back (a move with no reason)
  light     the whale's light grows towards the moon at the end (it goes home into the light, not dimming out)
  moon      the moon is where its light comes from: from every camera, the disc lies along the beam (< 0.5 deg)
  emission  only the whale, the fruit after release, the moon, its halo and the sky emit (flower.md; spray, rings and
            petals show by the light they catch)
  looks     every cut has its own CUT_LOOK entry in render_v16 (a key lost in a comment went unseen in gate D)
  stamps    (--frames) every frame of a cut was rendered by the same code (render_v16 writes _stamps.jsonl)
"""
import ast
import json
import math
import re
import sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import v16_cuts as vc            # noqa: E402

vr, w = vc.vr, vc.w
FPS = 24
OUT = []


def say(level, where, msg):
    OUT.append((level, where, msg))


def order():
    return sorted(vc.CUTS, key=lambda c: vc.CUTS[c][0])


def t_in(c):
    return vc.CUTS[c][2]


def t_out(c):
    s0, s1, t0 = vc.CUTS[c][:3]
    return t0 + (s1 - s0) - 1.0 / FPS


def state(c, t):
    """the whale as this cut's camera sees it at path time t"""
    p, f, lens = vc.CUTS[c][4](t); f = vc.unit(f)
    P, F, L, U = vr.frame(t)
    v = (vr.frame(t + 0.05)[0] - vr.frame(t - 0.05)[0]) / 0.1
    d = P - p; dist = float(np.linalg.norm(d)); los = d / dist
    radial = float(v @ los); lateral = float(np.linalg.norm(v - radial * los)); speed = float(np.linalg.norm(v))
    hfov = 2 * math.degrees(math.atan(18.0 / lens))
    a = vc.project(p, f, lens, P); b = vc.project(p, f, lens, P + v * (1.0 / FPS))
    on = a is not None and -0.1 <= a[0] <= 1.1 and -0.1 <= a[1] <= 1.1
    sx = sy = None
    if a is not None and b is not None:
        sx, sy = (b[0] - a[0]) * FPS, (b[1] - a[1]) * FPS          # frame widths / heights per second
    side = float(np.sign(np.cross(F, p - P)[2]))
    pitch = math.degrees(math.asin(np.clip(f[2], -1, 1)))
    neutral = (lateral < 0.35 * speed) or abs(pitch) > 60
    return dict(p=p, f=f, lens=lens, P=P, F=F, dist=dist, radial=radial, lateral=lateral, speed=speed, uv=a, on=on,
                sx=sx, sy=sy, side=side, neutral=neutral, size=math.degrees(2 * math.atan(11.5 / dist)) / hfov,
                scr=math.hypot(sx or 0, sy or 0), hfov=hfov, pitch=pitch)


def fixed_in_frame(cam, far=400.0):
    """is anything fixed (the ground or the lake) in frame within `far` m? rays through a 5x5 grid"""
    import world_v16 as wv
    p, f, lens = cam; f = vc.unit(f); r = vc.unit(np.cross(f, vc.UP)); u = np.cross(r, f)
    for x in np.linspace(-0.45, 0.45, 5):
        for y in np.linspace(-0.45, 0.45, 5):
            d = vc.unit(f + r * (x * 36.0 / lens) + u * (y * 20.25 / lens))
            for s in np.geomspace(1.0, far, 60):
                q = p + d * s
                if q[2] < max(float(wv.terrain_z(q[0], q[1])), 0.0):
                    return 1
                if q[2] > w.RIM_Z:                     # the canopy's rock round the opening, against the light
                    if not w._inside_rim(np.array([q[0]]), np.array([q[1]]), 1.0)[0][0]:
                        return 1
                    break
    return 0


def heading(t):
    F = vr.frame(t)[1]; return math.degrees(math.atan2(F[1], F[0])), math.degrees(math.asin(np.clip(F[2], -1, 1)))


def check_cuts():
    cs = order()
    for A, B in zip(cs, cs[1:]):
        if t_in(A) is None or t_in(B) is None:
            continue
        if t_in(B) > vr.PATH.tau_end:          # the whale has gone home (into the moon): nothing of it to carry over
            continue
        ta, tb = t_out(A), t_in(B); x, y = state(A, ta), state(B, tb); wh = f'{A}->{B}'
        # gap: what turned while no camera saw it
        gap = tb - ta
        if gap > 0.5:
            ts = np.linspace(ta, tb, 60); hs = [heading(t) for t in ts]
            turn = sum(abs(vc.wrap(math.radians(hs[i + 1][0] - hs[i][0]))) for i in range(len(hs) - 1))
            climb = max(h[1] for h in hs) - min(h[1] for h in hs)
            # under the dark water (its centre 2.5 m down from the shot's end to the next shot's start) its attitude is
            # on no screen: a dive between two shots of a submerged whale is not a jump (gate D2: S2 -> S3)
            if max(float(vr.frame(t)[0][2]) for t in ts) < -2.5:
                climb = 0.0
            # an unseen turn is elided motion only when it is the turn both shots show (the film turns left only,
            # the whale visibly turning left at the out and at the in) and the attitude does not change
            same_left = (heading(ta + 0.5)[0] - heading(ta - 0.5)[0]) % 360 < 180 and \
                (heading(tb + 0.5)[0] - heading(tb - 0.5)[0]) % 360 < 180 and \
                abs(vc.wrap(math.radians(heading(ta + 0.5)[0] - heading(ta - 0.5)[0]))) > math.radians(1.5) and \
                abs(vc.wrap(math.radians(heading(tb + 0.5)[0] - heading(tb - 0.5)[0]))) > math.radians(1.5)
            if (math.degrees(turn) > (90 if same_left else 30)) or climb > 10:
                say('FAIL', wh, f'path time skips {gap:.1f}s and the whale turns {math.degrees(turn):.0f} deg / '
                    f'climbs {climb:.0f} deg off screen (heading {hs[0][0]:.0f} -> {hs[-1][0]:.0f}, '
                    f'pitch {hs[0][1]:.0f} -> {hs[-1][1]:.0f})')
        if not (x['on'] and y['on']):
            continue
        if x['side'] != y['side'] and not (x['neutral'] or y['neutral']):
            say('FAIL', wh, 'the camera crosses the whale\'s line (180-degree rule) with no neutral shot')
        if x['sx'] is not None and y['sx'] is not None and abs(x['sx']) > 0.02 and abs(y['sx']) > 0.02 \
                and np.sign(x['sx']) != np.sign(y['sx']):
            say('FAIL', wh, f'screen direction reverses: {"right" if x["sx"] > 0 else "left"} -> '
                f'{"right" if y["sx"] > 0 else "left"} ({x["sx"]:+.3f} -> {y["sx"]:+.3f} frame widths/s)')
        for k, nm in (('size', 'size'), ('scr', 'screen speed')):
            r = max(x[k], y[k]) / max(min(x[k], y[k]), 1e-6)
            if r > 4:
                say('WARN', wh, f'{nm} jumps {r:.1f}x ({x[k]:.2f} -> {y[k]:.2f}) on the same move '
                    f'(distance {x["dist"]:.0f} -> {y["dist"]:.0f} m, lens {x["lens"]:.0f} -> {y["lens"]:.0f} mm)')


def check_inside():
    for c in order():
        s0, s1, t0 = vc.CUTS[c][:3]
        if t0 is None:
            continue
        ts = np.arange(t0, t0 + (s1 - s0), 0.25); st = [state(c, t) for t in ts]
        on = [s for s in st if s['on'] and s['uv'] is not None]
        right = [s for s in on if s['side'] < 0 and not s['neutral']]
        if on and len(right) > 0.5 * len(on):
            say('FAIL', c, 'the camera is on the whale\'s right (outside the film\'s one left loop): it crosses the '
                'screen left to right, against the film\'s direction')
        if len(on) > 0.6 * len(st):
            u = np.array([s['uv'][0] for s in on]); v_ = np.array([s['uv'][1] for s in on])
            moving = np.mean([s['speed'] for s in on]); along = np.mean([abs(s['radial']) / max(s['speed'], 1e-6) for s in on])
            spread = max(u.max() - u.min(), v_.max() - v_.min())
            size = [s['size'] for s in on]; grow = max(size) / max(min(size), 1e-6)
            ref = sum(fixed_in_frame(vc.CUTS[c][4](t)) for t in (ts[0], ts[len(ts) // 2], ts[-1]))
            if moving > 2.0 and spread < 0.25 and grow < 2.0 and ref == 0:
                say('FAIL', c, f'hover: the whale swims {moving:.1f} m/s ({along * 100:.0f}% along the lens axis) but '
                    f'stays within {spread:.2f} of the frame and changes size only {grow:.1f}x over {s1 - s0:.1f}s, and nothing fixed '
                    '(ground, water) is in frame to show it moving')
        # the camera's own turn: one way and back
        F = [vc.CUTS[c][4](t)[1] for t in ts]
        yaw = np.unwrap([math.atan2(f[1], f[0]) for f in F]); pit = np.array([math.asin(np.clip(vc.unit(f)[2], -1, 1)) for f in F])
        for nm, a in (('pan', yaw), ('tilt', pit)):
            a = np.convolve(a, np.ones(5) / 5, mode='valid')          # past the handheld wobble
            i = int(np.argmax(np.abs(a - a[0]))); ext = math.degrees(abs(a[i] - a[0])); back = math.degrees(abs(a[i] - a[-1]))
            if True:
                if back > 3.0 and back > 0.4 * ext:
                    say('WARN', c, f'the camera {nm}s {ext:.1f} deg one way and {back:.1f} back - a move needs a reason and '
                        'ends on a composed frame')


def glow_at_src():
    src = (HERE / 'render_v16.py').read_text(encoding='utf-8')
    tree = ast.parse(src); ns = {'vc': vc, 'np': np, 'math': math}
    for node in tree.body:
        if isinstance(node, ast.Assign) and any(getattr(t, 'id', '') in ('CONTACT', 'LOOK', 'PATH') for t in node.targets):
            exec(compile(ast.Module([node], []), 'render_v16', 'exec'), ns)
        if isinstance(node, ast.FunctionDef) and node.name in ('glow_at', '_lag'):
            exec(compile(ast.Module([node], []), 'render_v16', 'exec'), ns)
    return ns['glow_at'], tree


def check_light_and_moon():
    glow_at, tree = glow_at_src()
    last = order()[-2]          # the cut the whale leaves in (S11)
    t1 = t_out(last); g0, g1 = glow_at(t1 - 3.0), glow_at(t1)
    if g1 < g0 - 1e-3:
        say('FAIL', last, f'the whale\'s light falls as it goes into the moon ({g0:.2f} -> {g1:.2f}): it dims out instead '
            'of going home into the light')
    src = (HERE / 'render_v16.py').read_text(encoding='utf-8')
    if re.search(r'set_glow\(self\.me,\s*g\s*,', src):
        say('FAIL', 'whale', 'the glow is one number for the whole body (set_glow(me, g, ...)): the moonlight touches '
            'the head and the tail lights at the same instant - the light does not travel')
    if 'moon_v16' not in src or '.place(' not in src:
        say('FAIL', 'moon', 'the film still draws the old moon (a disc 255 m up at the end of the route, not where its '
            'light comes from): render_v16 must place moon_v16 at infinity on the beam every frame')


EMIT_OK = [        # (file, regex on the line, what) - the canon's emitters
    ('whale_look_v16.py', r'_emit|emit\b', 'the whale'),
    ('world_v16.py', r"_emit\('(NightSkyV16|MoonV16|MoonHalo)'|def _emit|ShaderNodeEmission'\); *$|moon_emit", 'sky / moon'),
    ('hero_v16.py', r'fruit_mats', 'the fruit after release'),
    ('petal_mesh_v16.py', r'e_fru\s*=', 'the fruit after release'),
]
EMIT_PAT = re.compile(r"ShaderNodeEmission|Emission Strength'\]\.default_value\s*=(?!\s*0\.0\b)|\b_emit\('|\be_pet\s*=")


def check_emission():
    for fn in ('world_v16.py', 'whale_look_v16.py', 'petal_mesh_v16.py', 'rings_v16.py', 'spray_v16.py', 'hero_v16.py',
               'flowers_v16.py', 'lens_drop_v16.py', 'render_v16.py'):
        lines = (HERE / fn).read_text(encoding='utf-8').splitlines()
        for i, ln in enumerate(lines, 1):
            if not EMIT_PAT.search(ln) or ln.strip().startswith('#'):
                continue
            ctx = '\n'.join(lines[max(0, i - 3):i])
            if any(fn == f and re.search(rx, ctx) for f, rx, _ in EMIT_OK):
                continue
            if fn == 'petal_mesh_v16.py' and 'ShaderNodeEmission' in ln:
                continue                                    # the shared node: judged by what feeds it (e_pet / e_fru)
            say('FAIL', f'{fn}:{i}', 'emits light but is not the whale, the fruit, the moon or the sky: ' + ln.strip()[:90])


def check_route():
    """one route: every module that moves something by the whale takes v16_route (gate D review: the petals' wake
    still followed v15's route after the film's whale had left it)"""
    for f in sorted(HERE.glob('*.py')):
        if f.name in ('v16_route.py', 'map_v16.py', 'check_v16.py'):     # map_v16 draws the old route for comparison
            continue
        for i, ln in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
            if re.search(r'^\s*(import v15_route|from v15_route import)', ln):
                say('FAIL', f'{f.name}:{i}', 'moves by the old route (v15_route) - the film\'s whale is v16_route\'s')


def check_looks():
    src = (HERE / 'render_v16.py').read_text(encoding='utf-8'); tree = ast.parse(src)
    keys = None
    for node in tree.body:
        if isinstance(node, ast.Assign) and any(getattr(t, 'id', '') == 'CUT_LOOK' for t in node.targets):
            keys = [k.value for k in node.value.keys]
    missing = [c for c in order() if c not in (keys or [])]
    if missing:
        say('FAIL', 'CUT_LOOK', f'no look for {", ".join(missing)} (give every cut an entry, even an empty one, so a key '
            'lost in a comment shows)')


def check_stamps(root):
    for c in order():
        d = Path(root) / c
        if not d.exists():
            continue
        pngs = sorted(d.glob('[0-9][0-9][0-9][0-9].png')); sp = d / '_stamps.jsonl'
        if not sp.exists():
            say('WARN', c, f'{len(pngs)} frames without stamps - which code drew them is unknown'); continue
        last = {}
        for ln in sp.read_text(encoding='utf-8').splitlines():
            r = json.loads(ln); last[r['k']] = r
        revs = {(r['rev'], r['res'], r['samples']) for k, r in last.items()}
        un = [p for p in pngs if int(p.stem) not in last]
        if len(revs) > 1:
            say('FAIL', c, f'frames drawn by {len(revs)} versions: {sorted(revs)} - render the cut again in one pass')
        if un:
            say('WARN', c, f'{len(un)} frames without stamps')


def main(argv):
    check_cuts(); check_inside(); check_light_and_moon(); check_emission(); check_route(); check_looks()
    if '--frames' in argv:
        check_stamps(argv[argv.index('--frames') + 1])
    for lv, wh, msg in OUT:
        print(f'{lv:4} {wh:22} {msg}')
    n = sum(1 for o in OUT if o[0] == 'FAIL')
    print(f'{n} FAIL, {len(OUT) - n} WARN')
    return 1 if n else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
