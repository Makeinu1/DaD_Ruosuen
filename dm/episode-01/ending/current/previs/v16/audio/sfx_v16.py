"""v16 sound bed for the drafts (gate D): the cave and the few things that happen in it, synthesised so the cut can
be judged with sound. Not the final mix - the music comes after the picture is locked.

Every time is a path time in its cut, turned into film time by the cut table (F) - gate D review: the bed was
keyed to film seconds of an older cut table and drifted off the picture when the cuts moved.
  the cave: a low room tone, slow drips far off; the water stirs (S1-S2)
  S2  the back breaks the surface: a long wash of water, rising
  S3  it passes overhead (path 46.5): a deep air-push and water streaming off it; path 47.35 the drop on the lens
  S5  the moonlight touches it (path 60.5): the room tone thins, a high air
  S8  the tail's stroke (path 103.16): a soft low push, the ring's shimmer
  S11-S12  the pull-up and the climb: wind rising up the column, gone into the moon (path 180-184)
  S13 the snow that stays: near silence, petals touching the water

  python3 sfx_v16.py OUT.wav
"""
import sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent)); sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import whale_voice_v16 as wv      # noqa: E402  (cave reverb, writer)
import v16_cuts as vc             # noqa: E402

SR = wv.SR


def F(cut, t=None):
    """film s of path time t in cut (None: the cut's first frame)"""
    s0, s1, t0, _, _ = vc.CUTS[cut]
    return s0 if t is None else s0 + (t - t0)


def E(cut):
    return vc.CUTS[cut][1]


FILM = max(c[1] for c in vc.CUTS.values())


def _lp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (f / fc) ** 4), len(x))


def _bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X * (1 / (1 + (f / hi) ** 4)) * (1 / (1 + (lo / np.maximum(f, 1)) ** 4)), len(x))


def _env(t, keys):
    kt = np.array([k[0] for k in keys]); kv = np.array([k[1] for k in keys])
    return np.interp(t, kt, kv)


def bed(seed=7):
    g = np.random.default_rng(seed); n = int(FILM * SR); t = np.arange(n) / SR
    OV = F('S3', 46.5)                           # it passes overhead
    L = np.zeros(n); R = np.zeros(n)
    # room tone: brown-ish rumble, thinning when the moonlight touches it and gone to a hush at the end
    for ch, out in ((0, L), (1, R)):
        b = _lp(np.cumsum(g.normal(0, 1, n)), 90.0); b -= _lp(b, 8.0); b /= np.abs(b).max()
        out += 0.10 * b * _env(t, [(0, 0), (2.5, 1), (F('S5', 60.5), 1), (F('S5', 64.0), 0.55), (F('S10') - 0.5, 0.5), (F('S13'), 0.3), (FILM, 0.15)])
    # far drips: a few clicks a second ring in the cave
    d = np.zeros(n)
    for tt in np.sort(g.uniform(0.5, FILM - 1, 60)):
        i = int(tt * SR); m = int(0.02 * SR); fr = g.uniform(1800, 3200)
        d[i:i + m] += np.sin(2 * np.pi * fr * np.arange(m) / SR) * np.exp(-np.arange(m) / (0.004 * SR)) * g.uniform(0.2, 0.6)
    d *= _env(t, [(0, 0.6), (F('S8') - 0.5, 0.6), (F('S8') + 3.5, 0.2), (F('S13'), 0.2), (F('S13') + 2.5, 0.5)])
    # S2: the back breaks the surface - a wash of water, opening as it rises
    w = _bp(g.normal(0, 1, n), 300, 4000); w /= np.abs(w).max()
    w *= _env(t, [(F('S2') - 0.5, 0), (F('S2') + 1.0, 0.35), (F('S2') + 3.5, 0.6), (F('S2') + 5.0, 0.4), (OV - 1.0, 0.35), (OV + 0.3, 0.75), (OV + 3.0, 0.25), (OV + 5.5, 0)])
    # S3: it passes overhead - a deep push of air under it
    p = _lp(g.normal(0, 1, n), 140.0); p /= np.abs(p).max()
    p *= _env(t, [(OV - 3.0, 0), (OV - 0.5, 0.9), (OV + 0.7, 1.0), (OV + 3.0, 0)])
    # the drop on the lens: a close, small tap
    i = int(F('S3', 47.35) * SR); m = int(0.06 * SR)
    tap = np.zeros(n); tap[i:i + m] = _bp(g.normal(0, 1, m), 600, 3000) * np.exp(-np.arange(m) / (0.008 * SR)) * 0.5
    # S5: the light touches it - a high air comes in
    h = _bp(g.normal(0, 1, n), 3000, 9000); h /= np.abs(h).max()
    h *= 0.08 * _env(t, [(F('S5', 60.0), 0), (F('S5', 63.0), 1), (F('S8'), 0.8), (F('S9'), 0.5), (F('S10'), 0.3), (F('S10') + 4.5, 0)])
    # S8: the tail's stroke - a soft low push and the ring's shimmer
    s = np.zeros(n); i = int(F('S8', 103.16) * SR); m = int(2.5 * SR); tm = np.arange(m) / SR
    s[i:i + m] += np.sin(2 * np.pi * (38 + 10 * np.exp(-tm * 2)) * tm) * np.exp(-tm * 1.6) * 0.25
    sh = _bp(g.normal(0, 1, m), 5000, 12000) * np.clip(tm / 0.4, 0, 1) * np.exp(-tm * 1.2) * 0.10
    s[i:i + m] += sh
    # S11-S12: wind up the column, into the moon
    wd = _bp(g.normal(0, 1, n), 200, 1800); wd /= np.abs(wd).max()
    wd *= 0.5 * _env(t, [(F('S11') - 1.0, 0), (F('S11') + 2.0, 0.6), (F('S12') + 4.0, 1.0), (F('S12', 180.0), 0.8), (F('S12', 184.0), 0)])
    # S13: petals touching the water - tiny soft ticks
    k = np.zeros(n)
    for tt in np.sort(g.uniform(F('S13') + 0.5, FILM - 0.5, 90)):
        i = int(tt * SR); m = int(0.03 * SR)
        k[i:i + m] += _bp(g.normal(0, 1, m), 1500, 6000) * np.exp(-np.arange(m) / (0.005 * SR)) * g.uniform(0.05, 0.18)
    dry = 0.9 * (w + p + wd) + d + tap + s + k
    L += dry + h; R += dry + np.roll(h, 37)       # the air a little apart in the two ears
    # the cave around it all
    IR = wv.cave(n_tail=4.0, rt60=4.0, seed=3)
    out = []
    for x, ir in ((L, IR[0]), (R, IR[1])):
        N = 1 << int(np.ceil(np.log2(n + len(ir))))
        wet = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:n]
        out.append(0.7 * x + 0.45 * wet / np.abs(wet).max() * np.abs(x).max())
    st = np.stack(out, 1)
    return 0.5 * st / np.abs(st).max()


if __name__ == '__main__':
    wv.write(sys.argv[1] if len(sys.argv) > 1 else 'sfx_bed.wav', bed())
    print('DONE')
