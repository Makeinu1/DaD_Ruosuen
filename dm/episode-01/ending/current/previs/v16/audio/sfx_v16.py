"""v16 sound bed for the drafts (gate D): the cave and the few things that happen in it, synthesised so the cut can
be judged with sound. Not the final mix - the music comes after the picture is locked.

Film times (s, assemble_v16's clock; path time t -> film s0 + (t - t0) of its cut):
  0 - 10     the cave: a low room tone, slow drips far off; the water stirs (S1 rings)
  6 - 10     the back breaks the surface (S2): a long wash of water, rising
  22.5       it passes overhead (S3, path 46.5): a deep air-push and water streaming off it; 23.35 the drop on the lens
  30.5       the moonlight touches it (S5): the room tone thins, a high air
  59.66      the tail's stroke (S8, path 103.16): a soft low push, the ring's shimmer
  75.5 - 88.5  the climb (S10-S11): wind rising up the fissure, gone at the moon
  88.5 - 97.5  the snow that stays (S12): near silence, petals touching the water

  python3 sfx_v16.py OUT.wav
"""
import sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import whale_voice_v16 as wv      # noqa: E402  (cave reverb, writer)

SR = wv.SR
FILM = 97.5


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
    L = np.zeros(n); R = np.zeros(n)
    # room tone: brown-ish rumble, thinning when the moonlight touches it and gone to a hush at the end
    for ch, out in ((0, L), (1, R)):
        b = _lp(np.cumsum(g.normal(0, 1, n)), 90.0); b -= _lp(b, 8.0); b /= np.abs(b).max()
        out += 0.10 * b * _env(t, [(0, 0), (2.5, 1), (30.5, 1), (34, 0.55), (75, 0.5), (88.5, 0.3), (97.5, 0.15)])
    # far drips: a few clicks a second ring in the cave
    d = np.zeros(n)
    for tt in np.sort(g.uniform(0.5, FILM - 1, 60)):
        i = int(tt * SR); m = int(0.02 * SR); fr = g.uniform(1800, 3200)
        d[i:i + m] += np.sin(2 * np.pi * fr * np.arange(m) / SR) * np.exp(-np.arange(m) / (0.004 * SR)) * g.uniform(0.2, 0.6)
    d *= _env(t, [(0, 0.6), (56, 0.6), (60, 0.2), (88.5, 0.2), (91, 0.5)])
    # S2: the back breaks the surface - a wash of water, opening as it rises
    w = _bp(g.normal(0, 1, n), 300, 4000); w /= np.abs(w).max()
    w *= _env(t, [(5.5, 0), (7.0, 0.35), (9.5, 0.6), (11, 0.4), (21.5, 0.35), (22.8, 0.75), (25.5, 0.25), (28, 0)])
    # S3: it passes overhead - a deep push of air under it
    p = _lp(g.normal(0, 1, n), 140.0); p /= np.abs(p).max()
    p *= _env(t, [(19.5, 0), (22.0, 0.9), (23.2, 1.0), (25.5, 0)])
    # the drop on the lens: a close, small tap
    i = int(23.35 * SR); m = int(0.06 * SR)
    tap = np.zeros(n); tap[i:i + m] = _bp(g.normal(0, 1, m), 600, 3000) * np.exp(-np.arange(m) / (0.008 * SR)) * 0.5
    # S5: the light touches it - a high air comes in
    h = _bp(g.normal(0, 1, n), 3000, 9000); h /= np.abs(h).max()
    h *= 0.08 * _env(t, [(30.0, 0), (33, 1), (56.5, 0.8), (69.5, 0.5), (75.5, 0.3), (80, 0)])
    # S8: the tail's stroke - a soft low push and the ring's shimmer
    s = np.zeros(n); i = int(59.66 * SR); m = int(2.5 * SR); tm = np.arange(m) / SR
    s[i:i + m] += np.sin(2 * np.pi * (38 + 10 * np.exp(-tm * 2)) * tm) * np.exp(-tm * 1.6) * 0.25
    sh = _bp(g.normal(0, 1, m), 5000, 12000) * np.clip(tm / 0.4, 0, 1) * np.exp(-tm * 1.2) * 0.10
    s[i:i + m] += sh
    # S10-S11: wind up the fissure
    wd = _bp(g.normal(0, 1, n), 200, 1800); wd /= np.abs(wd).max()
    wd *= 0.5 * _env(t, [(74, 0), (77, 0.6), (84, 1.0), (88.0, 0.8), (89.5, 0)])
    # S12: petals touching the water - tiny soft ticks
    k = np.zeros(n)
    for tt in np.sort(g.uniform(89.0, FILM - 0.5, 90)):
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
