"""v15 sound effects (2026-12-01, item 6), synthesized so they sit exactly on the picture's timeline.

Film times (s) from the cut list: C1 0-5, C3 5-20 (C2+C3 one take), C4 20-25, C5 25-33, C6 33-39, C7 39-43.5,
C8 43.5-55.5, C9 55.5-60, C10 60-68, C11 68-75.

  cave    : the room tone of the cave - a low rumble and slow, far drips, under everything; it thins out where the
            music will carry (C5-C8) and comes back for the quiet end
  water   : C2/C3 the head breaking the surface (~5.2 s), the blow, the water sheeting off and collapsing back
            (~6.5-8.5 s), the drops pattering on the players (the lens drops, ~15.7 s)
  whale   : C8, once - a long low moan that rises and falls (the author-approved voice), in the cave's reverb
  wind    : C7 - one beat of silence, then the air the whale pushes arrives and lifts the petals (40.2 s ->)
  shimmer : the petal glints - a soft high wash on each tail stroke's ring wave in C8 (period 5.6 s)

  python sfx_v15.py <out dir>     -> <out>/sfx_<stem>.wav (48 kHz stereo) and <out>/sfx_mix.wav
Needs numpy only."""
import sys, os, wave
import numpy as np

SR = 48000
DUR = 75.0
N = int(SR * DUR)
g = np.random.default_rng(1201)


def t_axis(n):
    return np.arange(n) / SR


def env_ad(n, a, d):
    """attack a s, exponential decay d s"""
    t = t_axis(n)
    return np.clip(t / max(a, 1e-4), 0, 1) * np.exp(-np.maximum(t - a, 0) / d)


def fft_filter(x, lo=None, hi=None, tilt=0.0):
    """band-limit with a smooth FFT mask (lo/hi Hz), optional spectral tilt (dB/oct, relative to 1 kHz)"""
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo:
        m *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 4)
    if hi:
        m *= 1 / (1 + (f / hi) ** 4)
    if tilt:
        m *= (np.maximum(f, 20) / 1000.0) ** (tilt / 6.02)
    return np.fft.irfft(X * (m[:, None] if x.ndim > 1 else m), n=len(x), axis=0)


def noise(n, ch=2):
    return g.standard_normal((n, ch))


def reverb(x, rt=3.5, mix=0.45, pre=0.03):
    """a cave: exponentially decaying stereo noise IR (dark), FFT convolution"""
    n = int(SR * rt * 1.2)
    t = t_axis(n)
    ir = g.standard_normal((n, 2)) * np.exp(-6.9 * t / rt)[:, None]
    ir = fft_filter(ir, lo=60, hi=3500)
    ir[: int(pre * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum(0, keepdims=True))
    out = np.zeros((len(x) + n, 2))
    L = 1 << int(np.ceil(np.log2(len(x) + n)))
    for c in range(2):
        out[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], L) * np.fft.rfft(ir[:, c], L), L)[: len(x) + n]
    out = out[: len(x)]
    return (1 - mix) * x + mix * out * 3.0


def place(buf, clip, t0, gain=1.0):
    i0 = int(t0 * SR); i1 = min(len(buf), i0 + len(clip))
    if i1 > i0:
        buf[i0:i1] += gain * clip[: i1 - i0]


def fade_curve(points):
    """piecewise-linear gain over the film from [(t, gain), ...]"""
    ts, gs = zip(*points)
    return np.interp(t_axis(N), ts, gs)[:, None]


# ---------------------------------------------------------------- stems
def cave():
    rumble = fft_filter(noise(N), lo=25, hi=140) * 0.5
    air = fft_filter(noise(N), lo=300, hi=2500, tilt=-3) * 0.05
    x = rumble + air
    for _ in range(26):                                     # far drips
        tt = g.uniform(0.5, 74.0); f0 = g.uniform(900, 2200); n = int(0.18 * SR)
        tl = t_axis(n); d = np.sin(2 * np.pi * f0 * tl * (1 + 0.6 * np.exp(-tl / 0.02))) * env_ad(n, 0.001, 0.03)
        pan = g.uniform(0.2, 0.8); clip = np.column_stack([d * (1 - pan), d * pan]) * g.uniform(0.04, 0.12)
        place(x, clip, tt)
    x = reverb(x, rt=4.0, mix=0.35)
    return x * fade_curve([(0, 0), (1.5, 1), (24, 1), (27, 0.35), (55.5, 0.35), (60, 0.8), (73, 0.8), (75, 0)])


def water():
    x = np.zeros((N, 2))
    # the head breaks the surface: a rush, then the blow (a breathy roar)
    n = int(1.6 * SR); r = fft_filter(noise(n), lo=150, hi=6000) * env_ad(n, 0.05, 0.4)[:, None] * 0.6
    place(x, r, 5.15)
    n = int(2.2 * SR); tl = t_axis(n)
    blow = fft_filter(noise(n), lo=200, hi=3000) * (np.clip(tl / 0.15, 0, 1) * np.exp(-tl / 0.7))[:, None] * 0.5
    place(x, blow, 5.9)
    # water sheeting off the body and collapsing back: many splashes over 2 s, heavier then lighter
    for i in range(140):
        tt = 6.4 + 2.2 * g.random() ** 1.6; n = int(g.uniform(0.08, 0.35) * SR)
        s = fft_filter(noise(n), lo=g.uniform(200, 600), hi=g.uniform(2500, 7000)) * env_ad(n, 0.004, g.uniform(0.04, 0.15))[:, None]
        place(x, s, tt, g.uniform(0.05, 0.22))
    n = int(1.2 * SR); thump = fft_filter(noise(n), lo=30, hi=220) * env_ad(n, 0.02, 0.35)[:, None]
    place(x, thump, 7.1, 1.2)                                 # the body's weight falling back
    # the rain of drops on the players at the overhead pass (lens drops at ~15.7 s)
    for i in range(90):
        tt = 15.2 + 3.5 * g.random() ** 1.4; n = int(0.06 * SR); tl = t_axis(n)
        f0 = g.uniform(1500, 4000)
        d = np.sin(2 * np.pi * f0 * tl * (1 - 0.3 * tl / 0.06)) * env_ad(n, 0.0008, 0.012)
        pan = g.uniform(0.1, 0.9); place(x, np.column_stack([d * (1 - pan), d * pan]), tt, g.uniform(0.03, 0.12))
    place(x, np.column_stack([np.sin(2 * np.pi * 2600 * t_axis(2400)) * env_ad(2400, 0.0005, 0.006)] * 2), 15.7, 0.35)  # the one on the lens
    return reverb(x, rt=3.0, mix=0.3)


def whale(t0=47.0, dur=4.2):
    n = int(dur * SR); tl = t_axis(n); u = tl / dur
    f = 150 + 140 * np.sin(np.pi * np.clip(u * 1.15, 0, 1)) ** 1.3 - 40 * u      # rises, holds, falls
    f *= 1 + 0.012 * np.sin(2 * np.pi * 5.2 * tl) * np.clip((u - 0.3) / 0.2, 0, 1)   # a slow vibrato in the hold
    ph = 2 * np.pi * np.cumsum(f) / SR
    v = sum(a * np.sin(k * ph + 0.3 * k) for k, a in ((1, 1.0), (2, 0.55), (3, 0.30), (4, 0.18), (5, 0.10), (7, 0.05)))
    breath = fft_filter(noise(n, 1)[:, 0], lo=200, hi=1800) * 0.12
    amp = np.clip(u / 0.12, 0, 1) ** 1.5 * np.clip((1 - u) / 0.25, 0, 1)
    s = (v / 2.2 + breath) * amp
    s = np.column_stack([s, s])
    s = fft_filter(s, lo=60, hi=2600)
    x = np.zeros((N, 2)); place(x, s, t0, 0.55)
    return reverb(x, rt=5.5, mix=0.55, pre=0.06)


def wind():
    x = fft_filter(noise(N), lo=120, hi=2400, tilt=-2)
    lfo = 0.6 + 0.4 * np.sin(2 * np.pi * 0.35 * t_axis(N) + 1.0)
    x *= lfo[:, None]
    # C7: a beat of silence (39.0-40.0, everything else ducked by the mix), then the whale's air arrives
    return x * fade_curve([(0, 0), (39.6, 0), (40.4, 0.18), (41.5, 0.35), (43.5, 0.25), (46, 0.06), (55.5, 0.04), (58, 0)])


def shimmer():
    x = np.zeros((N, 2))
    for tp in np.arange(44.6, 55.5, 5.6):                       # the strokes in C8 (ring wave, petals glint)
        n = int(2.4 * SR); tl = t_axis(n)
        s = np.zeros((n, 2))
        for k in range(14):
            f0 = g.uniform(2400, 6200); dl = g.uniform(0, 0.9); amp = g.uniform(0.3, 1.0)
            e = np.clip((tl - dl) / 0.01, 0, 1) * np.exp(-np.maximum(tl - dl, 0) / g.uniform(0.25, 0.6))
            pan = g.uniform(0.15, 0.85); w_ = np.sin(2 * np.pi * f0 * tl) * e * amp
            s[:, 0] += w_ * (1 - pan); s[:, 1] += w_ * pan
        place(x, s, tp, 0.03)
    return reverb(x, rt=3.0, mix=0.5)


def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())


def main():
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    stems = {'cave': (cave(), 0.25), 'water': (water(), 0.9), 'whale': (whale(), 0.9), 'wind': (wind(), 0.5), 'shimmer': (shimmer(), 0.8)}
    mix = np.zeros((N, 2))
    for k, (x, gain) in stems.items():
        x = x / (np.abs(x).max() + 1e-9) * gain
        write(os.path.join(out, f'sfx_{k}.wav'), x)
        mix += x
    # C7's beat of silence: duck everything but the wind for a moment
    mix *= fade_curve([(0, 1), (38.7, 1), (39.0, 0.12), (40.0, 0.12), (40.6, 1), (75, 1)])
    mix = mix / (np.abs(mix).max() + 1e-9) * 0.7
    write(os.path.join(out, 'sfx_mix.wav'), mix)
    print('sfx stems:', ', '.join(stems), '->', out)


if __name__ == '__main__':
    main()
