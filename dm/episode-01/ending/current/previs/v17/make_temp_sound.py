"""Provisional sound for the v17 animatic (not the music): the beat (1 beat = 1 s), a low hum under the lake, the
spout, one beat of silence as it passes overhead, a stand-in chord for the theme from the light, the wind as the
petals go, the whale's voice B once at the stroke, the last chord, the fade.

  python3 make_temp_sound.py <voiceB.wav (48 kHz mono)> <out.wav>
Times are the animatic v3 cut table (anim_v17.CUTS)."""
import sys, wave
import numpy as np

T = 72.0; SPOUT = 6.2; OVER = 13.0; LIGHT = 20.8; WIND = (34.0, 36.6); KEY = 36.0; QUIET = 50.0
# animatic v5: the theme climbs through C8a, falls back to a breath in C8b's pause (44.5-45.5), and its peak's
# downbeat and voice B land on the stroke (45.5), held to C9 (the valley and the downbeat as measured in the v4 drafts)
VALLEY = 44.5; STROKE = 45.5
HOME = 54.0; GONE = 60.5; CUT = 62.0
sr = 48000; t = np.arange(int(T * sr)) / sr; y = np.zeros_like(t); g = np.random.default_rng(1)


def env(a, b, fi=1.0, fo=1.0):
    return np.clip((t - a) / fi, 0, 1) * np.clip((b - t) / fo, 0, 1)


def pad(fr, a, b, fi, fo, amp):
    return amp * sum(np.sin(2 * np.pi * f * t + j) * 0.6 ** j for j, f in enumerate(fr)) * env(a, b, fi, fo)


dr = 0.12 * (np.sin(2 * np.pi * 41 * t) + 0.5 * np.sin(2 * np.pi * 61.5 * t)) * env(0, LIGHT - 2, 2, 1.5)
y += dr * (1 - 0.95 * np.clip(1 - np.abs(t - OVER) / 0.8, 0, 1))
nlo = np.convolve(g.normal(0, 1, len(t)), np.ones(40) / 40, 'same') * 4
y += 0.35 * nlo * env(SPOUT, SPOUT + 1.8, 0.05, 1.2) + 0.2 * nlo * env(SPOUT + 2.2, SPOUT + 3.8, 0.3, 1.0)
y += 0.25 * nlo * env(OVER + 1.0, OVER + 2.4, 0.1, 1.0)
y += pad([220, 277.2, 329.6], LIGHT - 0.3, KEY, 2.5, 1.0, 0.07) + 0.18 * nlo * env(*WIND, 0.6, 0.6)
rise = np.clip((t - KEY) / (VALLEY - KEY), 0, 1)                                # the climb (C8a, C8b)
y += (0.05 + 0.07 * rise) * sum(np.sin(2 * np.pi * f * t + j) * 0.6 ** j for j, f in enumerate([246.9, 311.1, 370, 493.9])) \
    * env(KEY, VALLEY + 0.25, 1.5, 0.35)
y += 0.10 * nlo * env(VALLEY + 0.1, STROKE, 0.4, 0.05) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.7 * t))   # only a breath
hit = np.exp(-np.clip(t - STROKE, 0, None) / 0.35) * (t >= STROKE)
y += 0.35 * hit * np.sin(2 * np.pi * 49 * t) + 0.25 * nlo * hit                  # the stroke's downbeat
y += pad([293.7, 370, 440, 587.3, 740], STROKE, QUIET, 0.03, 1.5, 0.14)            # the peak, held
y += pad([220, 277.2, 329.6, 440], QUIET, HOME, 0.5, 1.5, 0.05)
y += pad([196, 246.9, 293.7, 392, 587.3], HOME, CUT + 0.4, 1.0, 1.6, 0.09)
y += pad([392, 493.9, 587.3, 784], GONE - 0.2, CUT + 0.2, 0.6, 1.3, 0.06)       # the moon swells with it, and settles
y += pad([196, 293.7], CUT, T, 2.0, 4.0, 0.035)                                 # what stays
for j in range(int(T)):
    i = int(j * sr); n = int(0.03 * sr)
    y[i:i + n] += 0.08 * np.sin(2 * np.pi * 1800 * np.arange(n) / sr) * np.exp(-np.arange(n) / (0.006 * sr))
w = wave.open(sys.argv[1]); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.0
i = int(STROKE * sr); v = v[:len(y) - i]; y[i:i + len(v)] += 0.8 * v
y *= np.clip((T - t) / 3, 0, 1); y = y / np.abs(y).max() * 0.85
o = wave.open(sys.argv[2], 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr)
o.writeframes((y * 32767).astype(np.int16).tobytes()); o.close()
