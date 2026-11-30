"""v16 the whale's voice (S8, once): a long, low moan that rises and turns, heard through the cave.
Synthesised (no sample library): a gliding voice of harmonics shaped by a few soft formants (a big body's
resonance), a breath of noise, a sub layer an octave down for size, then the cave - a long dark reverb
(RT60 ~ 5 s, the high end dying first) with a few early echoes off the walls.

  python3 whale_voice_v16.py OUT_DIR       ->  whale_A.wav, whale_B.wav, whale_C.wav (48 kHz stereo)
"""
import sys
import wave
from pathlib import Path
import numpy as np

SR = 48000


def _contour(keys, n):
    t = np.arange(n) / SR
    kt, kf = np.array([k[0] for k in keys]), np.array([k[1] for k in keys])
    i = np.clip(np.searchsorted(kt, t) - 1, 0, len(kt) - 2)
    u = np.clip((t - kt[i]) / (kt[i + 1] - kt[i]), 0, 1); u = u * u * (3 - 2 * u)
    return np.exp(np.log(kf[i]) * (1 - u) + np.log(kf[i + 1]) * u)


def _env(n, att, rel):
    t = np.arange(n) / SR; T = n / SR
    a = np.clip(t / att, 0, 1) ** 2
    r = np.clip((T - t) / rel, 0, 1) ** 1.5
    return a * r


def voice(keys, dur, formants=((260, 1.0, 120), (720, 0.45, 260), (1500, 0.18, 500)), vib=(4.2, 0.012),
          breath=0.025, sub=0.35, seed=0):
    g = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR
    f0 = _contour(keys, n) * (1 + vib[1] * np.sin(2 * np.pi * vib[0] * t + g.uniform(0, 6)) * np.clip(t / 1.0, 0, 1))
    f0 *= 1 + 0.004 * np.cumsum(g.normal(0, 1, n)) / np.sqrt(SR)          # a slow wander, not a synth's line
    ph = 2 * np.pi * np.cumsum(f0) / SR
    y = np.zeros(n)
    for k in range(1, 28):
        fk = f0 * k
        A = sum(a * np.exp(-0.5 * ((fk - fc) / bw) ** 2) for fc, a, bw in formants) + 0.25 / k ** 1.4
        A = A * (fk < 6000)
        y += A * np.sin(k * ph + g.uniform(0, 6))
    y += sub * np.sin(0.5 * ph)                                             # the body under the voice
    nz = np.fft.irfft(np.fft.rfft(g.normal(0, 1, n)) * np.exp(-0.5 * ((np.fft.rfftfreq(n, 1 / SR) - 400) / 300) ** 2), n)
    y += breath * nz / (np.abs(nz).max() + 1e-9) * 6
    y *= _env(n, 0.6, 1.4)
    return y / np.abs(y).max()


def cave(n_tail=7.0, rt60=5.2, seed=1):
    g = np.random.default_rng(seed); n = int(n_tail * SR); t = np.arange(n) / SR
    out = []
    for ch in range(2):
        h = g.normal(0, 1, n) * 10 ** (-3 * t / rt60)
        H = np.fft.rfft(h); f = np.fft.rfftfreq(n, 1 / SR)
        h = np.fft.irfft(H / (1 + (f / 1800.0) ** 2), n)                  # dark rock: highs go first
        h *= np.clip(t / 0.06, 0, 1) * np.clip((n_tail - t) / 0.5, 0, 1)    # a gap before the tail; and fade its end
        # (the dark filter is circular: the loud head of the noise leaks into the last samples - a crisp copy 7 s on)
        for d, a in ((0.031, 0.5), (0.077, 0.35), (0.142, 0.28), (0.233, 0.2), (0.41, 0.12)):
            i = int((d + g.uniform(-0.006, 0.006)) * SR); h[i] += a * 40
        out.append(h / np.sqrt((h ** 2).sum()))
    return out


def render(y, wet=0.62, pre=0.4):
    IR = cave()
    n = len(y) + len(IR[0]); N = 1 << int(np.ceil(np.log2(n)))
    Y = np.fft.rfft(y, N)
    st = []
    for h in IR:
        w = np.fft.irfft(Y * np.fft.rfft(h, N), N)[:n]
        d = np.concatenate([y, np.zeros(n - len(y))])
        st.append((1 - wet) * d / np.abs(d).max() + wet * w / np.abs(w).max())
    s = np.stack(st, 1); s = np.concatenate([np.zeros((int(pre * SR), 2)), s])
    return 0.7 * s / np.abs(s).max()


def write(path, s):
    q = (np.clip(s, -1, 1) * 32767).astype('<i2')
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(q.tobytes())


VARIANTS = {
    # a moan that rises, holds, lifts once more and sinks back - the one voice of the film
    'A': dict(keys=[(0, 92), (1.3, 138), (2.2, 146), (3.0, 205), (3.6, 196), (4.8, 118)], dur=5.2),
    # lower and longer: more body, less song
    'B': dict(keys=[(0, 70), (1.6, 104), (2.8, 112), (3.6, 150), (5.6, 86)], dur=6.0, sub=0.5,
              formants=((210, 1.0, 110), (600, 0.4, 240), (1300, 0.14, 450))),
    # two phrases: a short rise, a breath, then the long call answering it
    'C': dict(keys=[(0, 110), (0.9, 170), (1.3, 150), (1.7, 120), (2.1, 118), (3.2, 175), (4.0, 230), (4.6, 214), (6.2, 132)],
              dur=6.6),
}

if __name__ == '__main__':
    out = Path(sys.argv[1] if len(sys.argv) > 1 else '.'); out.mkdir(parents=True, exist_ok=True)
    for k, v in VARIANTS.items():
        write(out / f'whale_{k}.wav', render(voice(**v)))
        print(k)
