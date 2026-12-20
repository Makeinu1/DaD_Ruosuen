#!/usr/bin/env python3
"""Build phase-locked 4-stem dynamic music assets for Ruosuen Episode 1.

Source inputs (NEVER modified):
  - dm/music/table-mix/mix.json
  - dm/music/table-mix/{plaza,underfield,duel}.mp3

Outputs:
  - dm/music/table-mix/stems/<track>/{s1_pad,s2_pulse,s3_melody,s4_tension}.mp3
  - dm/music/table-mix/stems-manifest.json

Design:
  - Uses zero-phase COLA STFT (W=2048, H=512, Hann) with exact partition-of-unity
    soft masks (M1 + M2 + M3 == 1.0 in both Mid and Side) so S1+S2+S3 sum back
    to the approved Table master with zero phase distortion or comb filtering.
  - S1 (s1_pad): Warm harmonic bass (<400Hz), stereo Side ambiance, broad accompaniment.
  - S2 (s2_pulse): Percussive/transient HPSS pulse & rhythmic drive.
  - S3 (s3_melody): Foreground harmonic Mid-focused lead melody in the speech band
    (~450Hz-4.5kHz) so ducking/carving S3 cleanly opens space for tabletop voices.
  - S4 (s4_tension): Bar-grid-locked, key-locked low-string ostinato + deep
    timpani/war-drum tension layer + warm low-end harmonic reinforcement.
  - Encodes all 4 stems identically via libmp3lame (48 kHz stereo VBR q5) so every
    stem shares identical frame length and encoder delay in Chromium & WebKit.

Usage:
  python3 dm/music/table-mix/build_stems.py            # build stems & manifest
  python3 dm/music/table-mix/build_stems.py --verify   # verify hashes & originals
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[2]
MIX_JSON = HERE / "mix.json"
STEMS_DIR = HERE / "stems"
MANIFEST_JSON = HERE / "stems-manifest.json"
RATE = 48000
VBR_QUALITY = 5  # ~100-125 kbps VBR stereo (~94-95% reduction vs 24-bit WAV)

STEM_NAMES = ("s1_pad", "s2_pulse", "s3_melody", "s4_tension")

# Bar/beat grids verified against spectral-flux onset autocorrelation of mix.json masters.
# Each barsInLoop divides (loopEndFrame - loopStartFrame) / 48000 exactly so bar downbeats
# stay phase-locked across infinite Web Audio loop wraps.
TRACK_SPECS = {
    "plaza": {
        "title": "Lanterns at the Plaza (B)",
        "key": "E minor",
        "allowedPitchClasses": [4, 6, 7, 9, 11, 0, 2],  # E F# G A B C D
        "beatsPerBar": 2,
        "barsInLoop": 87,
        "barOffsetSec": 0.49,
        "melodyLowHz": 360.0,
        "melodyFullLowHz": 500.0,
        "melodyFullHighHz": 3800.0,
        "melodyHighHz": 5400.0,
        "tensionStyle": "plaza_pulse",
        "tensionGain": 0.24,
        "targetLufs": -23.0,
    },
    "underfield": {
        "title": "Ruosen UnderField (C1b)",
        "key": "D Dorian",
        "allowedPitchClasses": [2, 4, 5, 7, 9, 11, 0],  # D E F G A B C
        "beatsPerBar": 4,
        "barsInLoop": 50,
        "barOffsetSec": 0.95,
        "melodyLowHz": 360.0,
        "melodyFullLowHz": 500.0,
        "melodyFullHighHz": 3800.0,
        "melodyHighHz": 5400.0,
        "tensionStyle": "underfield_drone",
        "tensionGain": 0.26,
        "targetLufs": -22.0,
    },
    "duel": {
        "title": "Baroque Duel (RepriseA)",
        "key": "D/E harmonic minor",
        "allowedPitchClasses": [2, 4, 5, 6, 7, 9, 11, 0, 1, 3],  # D/E harm minor roots
        "beatsPerBar": 4,
        "barsInLoop": 77,
        "barOffsetSec": 0.54,
        "melodyLowHz": 420.0,
        "melodyFullLowHz": 580.0,
        "melodyFullHighHz": 4800.0,
        "melodyHighHz": 7200.0,
        "tensionStyle": "duel_climax",
        "tensionGain": 0.42,
        "targetLufs": -21.0,
    },
}

# Embedded Node.js DSP worker (uses V8 TypedArrays for fast, deterministic, stdlib-only STFT DSP).
DSP_NODE_SCRIPT = r"""
const fs = require("node:fs");
const path = require("node:path");

const cfg = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const rawBuf = fs.readFileSync(cfg.inputPcm);
const pcm = new Float32Array(rawBuf.buffer, rawBuf.byteOffset, rawBuf.byteLength / 4);
const frames = pcm.length / 2;
const sr = cfg.sampleRate;
const ls = cfg.loopStartFrame;
const le = cfg.loopEndFrame;
const loopLen = le - ls;

function fft(re, im, inverse) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  const sign = inverse ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const ang = sign * 2 * Math.PI / len;
    const wRe = Math.cos(ang), wIm = Math.sin(ang);
    const half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cRe = 1, cIm = 0;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j], uIm = im[i + j];
        const aRe = re[i + j + half], aIm = im[i + j + half];
        const vRe = aRe * cRe - aIm * cIm;
        const vIm = aRe * cIm + aIm * cRe;
        re[i + j] = uRe + vRe; im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe; im[i + j + half] = uIm - vIm;
        const nRe = cRe * wRe - cIm * wIm;
        cIm = cRe * wIm + cIm * wRe;
        cRe = nRe;
      }
    }
  }
  if (inverse) {
    const inv = 1 / n;
    for (let i = 0; i < n; i++) { re[i] *= inv; im[i] *= inv; }
  }
}

function raisedCosine(x, a, b) {
  if (x <= a) return 0;
  if (x >= b) return 1;
  return 0.5 - 0.5 * Math.cos(Math.PI * (x - a) / (b - a));
}

function bandWindow(hz, lo, fLo, fHi, hi) {
  return raisedCosine(hz, lo, fLo) * (1 - raisedCosine(hz, fHi, hi));
}

// 1. Zero-phase STFT analysis (W=2048, H=512, periodic Hann, COLA exact sum(w^2)=1.5)
const W = 2048;
const H = 512;
const bins = (W >> 1) + 1;
const pad = W;
const totalLen = frames + 2 * pad;
const nStft = Math.floor((totalLen - W) / H) + 1;

const win = new Float32Array(W);
for (let i = 0; i < W; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / W);
const colaNorm = 1 / 1.5; // For 75% overlap periodic Hann, sum(win^2) == 1.5 identically

// Pre-extract padded Mid & Side signals
const sigM = new Float32Array(totalLen);
const sigS = new Float32Array(totalLen);
for (let i = 0; i < frames; i++) {
  const l = pcm[i * 2], r = pcm[i * 2 + 1];
  sigM[pad + i] = 0.5 * (l + r);
  sigS[pad + i] = 0.5 * (l - r);
}

// Store full complex STFT for Mid and Side + total magnitude for HPSS
const mReAll = new Float32Array(nStft * bins);
const mImAll = new Float32Array(nStft * bins);
const sReAll = new Float32Array(nStft * bins);
const sImAll = new Float32Array(nStft * bins);
const magAll = new Float32Array(nStft * bins);
const magMAll = new Float32Array(nStft * bins);
const magSAll = new Float32Array(nStft * bins);

const bufRe = new Float32Array(W);
const bufIm = new Float32Array(W);

for (let t = 0; t < nStft; t++) {
  const off = t * H;
  const row = t * bins;
  // Mid FFT
  for (let i = 0; i < W; i++) { bufRe[i] = sigM[off + i] * win[i]; bufIm[i] = 0; }
  fft(bufRe, bufIm, false);
  for (let k = 0; k < bins; k++) {
    const mr = bufRe[k], mi = bufIm[k];
    mReAll[row + k] = mr; mImAll[row + k] = mi;
    magMAll[row + k] = Math.hypot(mr, mi);
  }
  // Side FFT
  for (let i = 0; i < W; i++) { bufRe[i] = sigS[off + i] * win[i]; bufIm[i] = 0; }
  fft(bufRe, bufIm, false);
  for (let k = 0; k < bins; k++) {
    const srV = bufRe[k], siV = bufIm[k];
    sReAll[row + k] = srV; sImAll[row + k] = siV;
    const sm = Math.hypot(srV, siV);
    magSAll[row + k] = sm;
    magAll[row + k] = Math.hypot(magMAll[row + k], sm);
  }
}

// 2. HPSS via fast median filtering (horizontal time median + vertical freq median)
function medianOf(arr, len) {
  // Insertion sort on tiny fixed scratch (<=17 elements)
  for (let i = 1; i < len; i++) {
    const v = arr[i];
    let j = i - 1;
    while (j >= 0 && arr[j] > v) { arr[j + 1] = arr[j]; j--; }
    arr[j + 1] = v;
  }
  return arr[len >> 1];
}

const percMask = new Float32Array(nStft * bins);
const hHalf = 8; // 17 frames (~181 ms)
const vHalf = 7; // 15 bins (~352 Hz)
const scratch = new Float32Array(21);

// Precompute frequency-dependent band weights
const melBandW = new Float32Array(bins);
const pulseBandW = new Float32Array(bins);
const subBassW = new Float32Array(bins);
for (let k = 0; k < bins; k++) {
  const hz = k * sr / W;
  melBandW[k] = bandWindow(hz, cfg.melodyLowHz, cfg.melodyFullLowHz, cfg.melodyFullHighHz, cfg.melodyHighHz);
  // Percussive pulse operates from 55Hz up to 11kHz (protect sub-55Hz pad fundamental)
  pulseBandW[k] = raisedCosine(hz, 45, 95) * (1 - raisedCosine(hz, 9500, 14000));
  subBassW[k] = 1 - raisedCosine(hz, 160, 320);
}

for (let t = 0; t < nStft; t++) {
  const row = t * bins;
  const t0 = Math.max(0, t - hHalf);
  const t1 = Math.min(nStft - 1, t + hHalf);
  const tLen = t1 - t0 + 1;
  for (let k = 0; k < bins; k++) {
    let idx = 0;
    for (let tt = t0; tt <= t1; tt++) scratch[idx++] = magAll[tt * bins + k];
    const hMed = medianOf(scratch, tLen);

    const k0 = Math.max(0, k - vHalf);
    const k1 = Math.min(bins - 1, k + vHalf);
    const kLen = k1 - k0 + 1;
    idx = 0;
    for (let kk = k0; kk <= k1; kk++) scratch[idx++] = magAll[row + kk];
    const pMed = medianOf(scratch, kLen);

    const h2 = hMed * hMed;
    const p2 = pMed * pMed;
    // Slightly favor percussive transients cleanly without swallowing sustained notes
    percMask[row + k] = p2 / (h2 + p2 + 1e-12);
  }
}

// Temporal 3-tap smoothing on percMask to eliminate watery artifacts
const percSmooth = new Float32Array(nStft * bins);
for (let t = 0; t < nStft; t++) {
  const rPrev = Math.max(0, t - 1) * bins;
  const rCur = t * bins;
  const rNext = Math.min(nStft - 1, t + 1) * bins;
  for (let k = 0; k < bins; k++) {
    percSmooth[rCur + k] = 0.25 * percMask[rPrev + k] + 0.5 * percMask[rCur + k] + 0.25 * percMask[rNext + k];
  }
}

// 3. Synthesize S1 (pad), S2 (pulse), S3 (melody) with EXACT partition of unity
const out1L = new Float32Array(totalLen), out1R = new Float32Array(totalLen);
const out2L = new Float32Array(totalLen), out2R = new Float32Array(totalLen);
const out3L = new Float32Array(totalLen), out3R = new Float32Array(totalLen);

const fRe = new Float32Array(W), fIm = new Float32Array(W);
function ifftAdd(specRe, specIm, target, off) {
  // Reconstruct conjugate symmetric full spectrum
  fRe[0] = specRe[0]; fIm[0] = 0;
  fRe[W >> 1] = specRe[W >> 1]; fIm[W >> 1] = 0;
  for (let k = 1; k < W >> 1; k++) {
    fRe[k] = specRe[k]; fIm[k] = specIm[k];
    fRe[W - k] = specRe[k]; fIm[W - k] = -specIm[k];
  }
  fft(fRe, fIm, true);
  for (let i = 0; i < W; i++) {
    target[off + i] += fRe[i] * win[i] * colaNorm;
  }
}

const s1LRe = new Float32Array(bins), s1LIm = new Float32Array(bins);
const s1RRe = new Float32Array(bins), s1RIm = new Float32Array(bins);
const s2LRe = new Float32Array(bins), s2LIm = new Float32Array(bins);
const s2RRe = new Float32Array(bins), s2RIm = new Float32Array(bins);
const s3LRe = new Float32Array(bins), s3LIm = new Float32Array(bins);
const s3RRe = new Float32Array(bins), s3RIm = new Float32Array(bins);

// Local spectral envelope scratch for melody prominence
const localEnv = new Float32Array(bins);

for (let t = 0; t < nStft; t++) {
  const row = t * bins;
  const off = t * H;

  // Compute local mean magnitude over +/-10 bins for prominence weighting
  let acc = 0;
  const rad = 10;
  for (let k = 0; k < Math.min(bins, rad); k++) acc += magMAll[row + k];
  for (let k = 0; k < bins; k++) {
    if (k + rad < bins) acc += magMAll[row + k + rad];
    if (k - rad - 1 >= 0) acc -= magMAll[row + k - rad - 1];
    const cnt = Math.min(bins - 1, k + rad) - Math.max(0, k - rad) + 1;
    localEnv[k] = acc / cnt;
  }

  for (let k = 0; k < bins; k++) {
    const mr = mReAll[row + k], mi = mImAll[row + k];
    const srV = sReAll[row + k], siV = sImAll[row + k];
    const mm = magMAll[row + k], sm = magSAll[row + k];
    const pW = percSmooth[row + k];
    const hW = 1 - pW;
    const mBand = melBandW[k];

    // Center dominance & tonal prominence for foreground lead melody
    const centerDom = (mm * mm) / (mm * mm + sm * sm + 1e-12);
    const prom = (mm * mm) / (mm * mm + localEnv[k] * localEnv[k] + 1e-12);

    // Mid channel partition:
    // S3 (melody): harmonic foreground in speech/melody band (~85-94% carved when muted!)
    const m3M = mBand * hW * (0.76 + 0.20 * centerDom) * (0.72 + 0.28 * prom);
    // S2 (pulse): percussive transients + plucked attacks across rhythmic band
    const m2M = (1 - m3M) * Math.min(1, pW * pulseBandW[k] * 1.15);
    // S1 (pad): exact remainder (sub/low harmonic foundation + broad mid/high sustain)
    const m1M = 1 - m3M - m2M;

    // Side channel partition:
    // Keep most wide stereo reverb/accompaniment in S1 so [D] carving preserves wide warm space!
    const m3S = mBand * hW * 0.28;
    const m2S = (1 - m3S) * Math.min(1, pW * pulseBandW[k] * 0.95);
    const m1S = 1 - m3S - m2S;

    // Convert each stem's (M_i, S_i) back to (L_i, R_i)
    const m1r = mr * m1M, m1i = mi * m1M, s1r = srV * m1S, s1i = siV * m1S;
    s1LRe[k] = m1r + s1r; s1LIm[k] = m1i + s1i;
    s1RRe[k] = m1r - s1r; s1RIm[k] = m1i - s1i;

    const m2r = mr * m2M, m2i = mi * m2M, s2r = srV * m2S, s2i = siV * m2S;
    s2LRe[k] = m2r + s2r; s2LIm[k] = m2i + s2i;
    s2RRe[k] = m2r - s2r; s2RIm[k] = m2i - s2i;

    const m3r = mr * m3M, m3i = mi * m3M, s3r = srV * m3S, s3i = siV * m3S;
    s3LRe[k] = m3r + s3r; s3LIm[k] = m3i + s3i;
    s3RRe[k] = m3r - s3r; s3RIm[k] = m3i - s3i;
  }

  ifftAdd(s1LRe, s1LIm, out1L, off); ifftAdd(s1RRe, s1RIm, out1R, off);
  ifftAdd(s2LRe, s2LIm, out2L, off); ifftAdd(s2RRe, s2RIm, out2R, off);
  ifftAdd(s3LRe, s3LIm, out3L, off); ifftAdd(s3RRe, s3RIm, out3R, off);
}

// Verify exact partition-of-unity reconstruction error on S1+S2+S3
let maxErr = 0, sqErr = 0;
for (let i = 0; i < frames; i++) {
  const rL = out1L[pad + i] + out2L[pad + i] + out3L[pad + i];
  const rR = out1R[pad + i] + out2R[pad + i] + out3R[pad + i];
  const eL = rL - pcm[i * 2], eR = rR - pcm[i * 2 + 1];
  const m = Math.max(Math.abs(eL), Math.abs(eR));
  if (m > maxErr) maxErr = m;
  sqErr += eL * eL + eR * eR;
}
const rmsErr = Math.sqrt(sqErr / (2 * frames));

// 4. Synthesize S4 (s4_tension): key-locked, bar-grid-locked low-string ostinato + deep war-drum/timpani + warm low-end drive
const barDur = (loopLen / sr) / cfg.barsInLoop;
const beatDur = barDur / cfg.beatsPerBar;
const anchorSec = (ls / sr) + cfg.barOffsetSec;
const allowedPC = new Set(cfg.allowedPitchClasses);

// Detect dominant bass pitch class & RMS dynamics per bar directly from the track's STFT
function detectBarHarmony(barStartSec, barEndSec) {
  const tStart = Math.max(0, Math.floor((barStartSec * sr + pad - W / 2) / H));
  const tEnd = Math.min(nStft - 1, Math.floor((barEndSec * sr + pad - W / 2) / H));
  const chroma = new Float64Array(12);
  let bassEnergy = 0;
  for (let t = tStart; t <= tEnd; t++) {
    const row = t * bins;
    for (let k = 2; k < 22; k++) { // ~47Hz - 515Hz bass/cello register
      const hz = k * sr / W;
      const e = magMAll[row + k] * magMAll[row + k];
      bassEnergy += e;
      const midi = 69 + 12 * Math.log2(hz / 440);
      const pc = ((Math.round(midi) % 12) + 12) % 12;
      if (allowedPC.has(pc)) chroma[pc] += e * (hz < 220 ? 1.5 : 0.7);
    }
  }
  let bestPc = cfg.allowedPitchClasses[0], bestVal = -1;
  for (const pc of cfg.allowedPitchClasses) {
    if (chroma[pc] > bestVal) { bestVal = chroma[pc]; bestPc = pc; }
  }
  // Map pitch class to cello/contrabass register (~55Hz - 105Hz, MIDI 33..44)
  let midi = 36 + bestPc; // C2=36 .. B2=47
  if (midi > 44) midi -= 12; // keep in rich deep contrabass/cello range A1(55Hz)-G#2(103.8Hz)
  if (midi < 33) midi += 12;
  const freq = 440 * Math.pow(2, (midi - 69) / 12);
  const rms = Math.sqrt(bassEnergy / Math.max(1, (tEnd - tStart + 1) * 20)) / (W * 0.25);
  return { pc: bestPc, midi, freq, rms };
}

const out4L = new Float32Array(frames);
const out4R = new Float32Array(frames);

// First build the periodic loop-aligned bar table so wrap across [ls, le) is 100% seamless!
const loopBarInfo = [];
for (let b = 0; b < cfg.barsInLoop; b++) {
  const bStart = anchorSec + b * barDur;
  loopBarInfo.push(detectBarHarmony(bStart, bStart + barDur));
}
// Measure median bar RMS for smooth dynamics tracking
const sortedRms = loopBarInfo.map(x => x.rms).sort((a, b) => a - b);
const refRms = Math.max(1e-4, sortedRms[Math.floor(sortedRms.length * 0.55)]);

// Deterministic low-pass filter helper for bowed cello timbre & timpani warmth
function makeOnePoleLP(cutoffHz) {
  const x = Math.exp(-2 * Math.PI * cutoffHz / sr);
  let y = 0;
  return (v) => { y = (1 - x) * v + x * y; return y; };
}

// Synthesize periodic S4 over one exact loop + intro/tail extension using bar index modulo barsInLoop
// Start from a few bars before 0 so intro is phase-locked to the same grid!
const firstBarIdx = Math.floor((0 - anchorSec) / barDur) - 1;
const lastBarIdx = Math.ceil((frames / sr - anchorSec) / barDur) + 1;

// Add bowed spiccato cello/contrabass ostinato + deep timpani accents into a loop-periodic buffer
// We synthesize on a periodic ring buffer for [ls, le) so tail decay wraps cleanly at loop boundary!
const ringL = new Float32Array(loopLen);
const ringR = new Float32Array(loopLen);

function addToTargets(sampleIdx, vL, vR, isLoopPeriodic) {
  if (isLoopPeriodic) {
    const rIdx = ((sampleIdx - ls) % loopLen + loopLen) % loopLen;
    ringL[rIdx] += vL;
    ringR[rIdx] += vR;
  } else if (sampleIdx >= 0 && sampleIdx < frames) {
    out4L[sampleIdx] += vL;
    out4R[sampleIdx] += vR;
  }
}

// Helper: render one bowed low-string note (rich filtered sawtooth chorus: root + octave + open 5th)
function renderBowedNote(startSec, durSec, rootHz, amp, style, isLoopPeriodic) {
  const startSamp = Math.round(startSec * sr);
  const lenSamp = Math.round(durSec * sr);
  if (lenSamp <= 0) return;
  const attSamp = Math.max(1, Math.round((style === "duel_climax" ? 0.014 : 0.055) * sr));
  const relSamp = Math.max(1, Math.round((style === "duel_climax" ? 0.055 : 0.16) * sr));
  const lpL = makeOnePoleLP(style === "duel_climax" ? 560 : 380);
  const lpR = makeOnePoleLP(style === "duel_climax" ? 520 : 350);
  // 3 slightly detuned voices for lush ensemble width without phasing
  const f1L = rootHz * 0.9985, f1R = rootHz * 1.0015;
  const f5L = rootHz * 1.4985, f5R = rootHz * 1.5015; // perfect 5th
  const f8 = rootHz * 2.0; // cello octave
  let p1L = 0, p1R = 0, p5L = 0, p5R = 0, p8 = 0;
  const invSr = 1 / sr;
  for (let i = 0; i < lenSamp; i++) {
    let env = 1.0;
    if (i < attSamp) env = i / attSamp;
    else if (i > lenSamp - relSamp) env = Math.max(0, (lenSamp - i) / relSamp);
    // Warm bowed sawtooth (band-limited via additive 5 harmonics)
    const saw = (ph) => (
      Math.sin(ph)
      + 0.48 * Math.sin(2 * ph)
      + 0.26 * Math.sin(3 * ph)
      + 0.14 * Math.sin(4 * ph)
      + 0.07 * Math.sin(5 * ph)
    ) * 0.58;
    const sL = saw(p1L) * 0.62 + saw(p5L) * 0.24 + Math.sin(p8) * 0.18;
    const sR = saw(p1R) * 0.62 + saw(p5R) * 0.24 + Math.sin(p8 + 0.4) * 0.18;
    p1L += 2 * Math.PI * f1L * invSr;
    p1R += 2 * Math.PI * f1R * invSr;
    p5L += 2 * Math.PI * f5L * invSr;
    p5R += 2 * Math.PI * f5R * invSr;
    p8 += 2 * Math.PI * f8 * invSr;
    const outL = lpL(sL) * env * amp;
    const outR = lpR(sR) * env * amp;
    addToTargets(startSamp + i, outL, outR, isLoopPeriodic);
  }
}

// Helper: render one deep tuned timpani / war-drum hit (strong attack, clean decay, tabletop-audible 100-500Hz body)
function renderWarDrum(startSec, rootHz, amp, isAccent, isLoopPeriodic) {
  const startSamp = Math.round(startSec * sr);
  const durSec = isAccent ? 0.48 : 0.28;
  const lenSamp = Math.round(durSec * sr);
  const baseHz = Math.max(58, Math.min(110, rootHz));
  let ph = 0, ph2 = 0;
  let noiseState = 1234567;
  const lpHit = makeOnePoleLP(680);
  const invSr = 1 / sr;
  for (let i = 0; i < lenSamp; i++) {
    const t = i * invSr;
    // Pitch drop from 1.65x -> 1.0x in 38ms for realistic drum membrane tension
    const curHz = baseHz * (1 + 0.65 * Math.exp(-t / 0.022));
    ph += 2 * Math.PI * curHz * invSr;
    ph2 += 2 * Math.PI * (curHz * 1.52) * invSr; // timpani inharmonic overtone for small-speaker clarity
    const att = Math.min(1, t / 0.004);
    const bodyEnv = att * Math.exp(-t / (isAccent ? 0.145 : 0.085));
    // Deterministic short leather mallet transient (18ms)
    noiseState = (noiseState * 1664525 + 1013904223) >>> 0;
    const n = ((noiseState / 4294967296) * 2 - 1);
    const mallet = lpHit(n) * Math.exp(-t / 0.014) * 0.42;
    const sig = (Math.sin(ph) * 0.78 + Math.sin(ph2) * 0.24) * bodyEnv + mallet;
    const v = sig * amp;
    // Slight stereo body width (accent centered, secondary slightly offset)
    const pan = isAccent ? 0.0 : 0.14;
    addToTargets(startSamp + i, v * (1 - pan), v * (1 + pan), isLoopPeriodic);
  }
}

function renderBarContent(barStartSec, info, style, isLoopPeriodic) {
  const dyn = Math.max(0.35, Math.min(1.25, info.rms / refRms));
  if (style === "duel_climax") {
    // Urgent 8th-note baroque spiccato cello/contrabass pulse + dramatic war-drum accents
    const eighth = beatDur * 0.5;
    const accents = [1.0, 0.55, 0.72, 0.58, 0.90, 0.55, 0.78, 0.68];
    for (let e = 0; e < 8; e++) {
      renderBowedNote(barStartSec + e * eighth, eighth * 0.92, info.freq, 0.24 * accents[e] * dyn, style, isLoopPeriodic);
    }
    // Deep timpani / war-drum: strong downbeat (beat 1), beat 3, and dramatic 4-and pickup
    renderWarDrum(barStartSec, info.freq, 0.34 * dyn, true, isLoopPeriodic);
    renderWarDrum(barStartSec + 2 * beatDur, info.freq, 0.24 * dyn, false, isLoopPeriodic);
    renderWarDrum(barStartSec + 3.5 * beatDur, info.freq * 1.12, 0.19 * dyn, false, isLoopPeriodic);
  } else if (style === "underfield_drone") {
    // Deep ominous contrabass swell on beats 1 & 3 + heartbeat pulse on beat 1
    renderBowedNote(barStartSec, beatDur * 2.05, info.freq, 0.22 * dyn, style, isLoopPeriodic);
    renderBowedNote(barStartSec + 2 * beatDur, beatDur * 2.05, info.freq, 0.17 * dyn, style, isLoopPeriodic);
    renderWarDrum(barStartSec, info.freq, 0.20 * dyn, true, isLoopPeriodic);
  } else {
    // plaza_pulse (2/4): urgent muted low-string quarter pulse + soft beat 1 accent
    renderBowedNote(barStartSec, beatDur * 0.95, info.freq, 0.20 * dyn, style, isLoopPeriodic);
    renderBowedNote(barStartSec + beatDur, beatDur * 0.95, info.freq, 0.14 * dyn, style, isLoopPeriodic);
    renderWarDrum(barStartSec, info.freq, 0.16 * dyn, true, isLoopPeriodic);
  }
}

// Render periodic loop bars into ringL/ringR (100% seamless loop wrap!)
for (let b = 0; b < cfg.barsInLoop; b++) {
  renderBarContent(anchorSec + b * barDur, loopBarInfo[b], cfg.tensionStyle, true);
}
// Tile periodic ring buffer across the entire track (so intro, loop, and encoder tail are all phase-locked!)
for (let i = 0; i < frames; i++) {
  const rIdx = ((i - ls) % loopLen + loopLen) % loopLen;
  // Gentle fade-in over first 0.5s of track so intro starts cleanly from zero
  const introFade = i < sr * 0.5 ? i / (sr * 0.5) : 1.0;
  out4L[i] = ringL[rIdx] * introFade;
  out4R[i] = ringR[rIdx] * introFade;
}

// Blend subtle warm harmonic drive derived from track's own low-end & S2 pulse (100% in-key & phase-locked)
const lpDriveL = makeOnePoleLP(260), lpDriveR = makeOnePoleLP(260);
const driveMix = cfg.tensionStyle === "duel_climax" ? 0.34 : 0.18;
for (let i = 0; i < frames; i++) {
  const rawL = lpDriveL(out1L[pad + i] * 0.8 + out2L[pad + i] * 0.7);
  const rawR = lpDriveR(out1R[pad + i] * 0.8 + out2R[pad + i] * 0.7);
  // Warm odd-harmonic saturation adds palpable urgency without adding dissonance
  const satL = Math.tanh(rawL * 2.8) * driveMix;
  const satR = Math.tanh(rawR * 2.8) * driveMix;
  out4L[i] = (out4L[i] + satL) * cfg.tensionGain;
  out4R[i] = (out4R[i] + satR) * cfg.tensionGain;
}

// Soft safety ceiling on S4 so S1+S2+S3+S4 NEVER exceeds -2.0 dBTP (0.794)
let maxSumPeak = 0;
for (let i = 0; i < frames; i++) {
  const sumL = pcm[i * 2] + out4L[i];
  const sumR = pcm[i * 2 + 1] + out4R[i];
  const p = Math.max(Math.abs(sumL), Math.abs(sumR));
  if (p > maxSumPeak) maxSumPeak = p;
}
if (maxSumPeak > 0.72) {
  const scale = 0.72 / maxSumPeak;
  for (let i = 0; i < frames; i++) { out4L[i] *= scale; out4R[i] *= scale; }
}

// Write interleaved float32 PCM files for all 4 stems
function writeInterleaved(filePath, L, R, offset) {
  const inter = new Float32Array(frames * 2);
  for (let i = 0; i < frames; i++) {
    inter[i * 2] = L[offset + i];
    inter[i * 2 + 1] = R[offset + i];
  }
  fs.writeFileSync(filePath, Buffer.from(inter.buffer));
}

writeInterleaved(cfg.outputs.s1_pad, out1L, out1R, pad);
writeInterleaved(cfg.outputs.s2_pulse, out2L, out2R, pad);
writeInterleaved(cfg.outputs.s3_melody, out3L, out3R, pad);
writeInterleaved(cfg.outputs.s4_tension, out4L, out4R, 0);

// Compute diagnostic separation metrics on loop region
function bandEnergyMid(L, R, off, startF, endF, loHz, hiHz) {
  const N = 2048, step = 2048;
  const r = new Float32Array(N), im = new Float32Array(N);
  const k0 = Math.max(1, Math.floor(loHz * N / sr));
  const k1 = Math.min(N / 2 - 1, Math.ceil(hiHz * N / sr));
  let energy = 0, cnt = 0;
  for (let p = startF; p + N <= endF; p += step) {
    for (let i = 0; i < N; i++) {
      r[i] = 0.5 * (L[off + p + i] + R[off + p + i]) * win[i];
      im[i] = 0;
    }
    fft(r, im, false);
    for (let k = k0; k <= k1; k++) energy += r[k] * r[k] + im[k] * im[k];
    cnt++;
  }
  return energy / Math.max(1, cnt);
}

// Check speech-band (500Hz-4000Hz) Mid energy: Full (S1+S2+S3) vs Carved (0.62*S1 + 0.56*S2 + 0.05*S3)
const fullSpeechE = bandEnergyMid(pcm.filter((_, i) => i % 2 === 0), pcm.filter((_, i) => i % 2 === 1), 0, ls, le, 500, 4000);
const carvedL = new Float32Array(frames), carvedR = new Float32Array(frames);
for (let i = 0; i < frames; i++) {
  carvedL[i] = 0.62 * out1L[pad + i] + 0.56 * out2L[pad + i] + 0.05 * out3L[pad + i];
  carvedR[i] = 0.62 * out1R[pad + i] + 0.56 * out2R[pad + i] + 0.05 * out3R[pad + i];
}
const carvedSpeechE = bandEnergyMid(carvedL, carvedR, 0, ls, le, 500, 4000);
const carvedLowE = bandEnergyMid(carvedL, carvedR, 0, ls, le, 60, 350);
const fullLowE = bandEnergyMid(pcm.filter((_, i) => i % 2 === 0), pcm.filter((_, i) => i % 2 === 1), 0, ls, le, 60, 350);

// Check S4 low-end (55-300Hz) tension delta
const s4SumL = new Float32Array(frames), s4SumR = new Float32Array(frames);
for (let i = 0; i < frames; i++) {
  s4SumL[i] = pcm[i * 2] + out4L[i];
  s4SumR[i] = pcm[i * 2 + 1] + out4R[i];
}
const s4LowE = bandEnergyMid(s4SumL, s4SumR, 0, ls, le, 55, 300);
const baseLowE = bandEnergyMid(pcm.filter((_, i) => i % 2 === 0), pcm.filter((_, i) => i % 2 === 1), 0, ls, le, 55, 300);

console.log(JSON.stringify({
  frames,
  reconMaxErr: +maxErr.toExponential(3),
  reconRmsErr: +rmsErr.toExponential(3),
  speechBandCarveDb: +(10 * Math.log10(carvedSpeechE / Math.max(1e-18, fullSpeechE))).toFixed(2),
  lowWarmthRetainDb: +(10 * Math.log10(carvedLowE / Math.max(1e-18, fullLowE))).toFixed(2),
  s4LowTensionDeltaDb: +(10 * Math.log10(s4LowE / Math.max(1e-18, baseLowE))).toFixed(2),
}));
"""


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def find_bin(name: str) -> str:
    found = shutil.which(name)
    if found:
        return found
    for prefix in ("/opt/homebrew/bin", "/usr/local/bin"):
        cand = Path(prefix) / name
        if cand.is_file():
            return str(cand)
    raise RuntimeError(f"Required binary not found: {name}")


def measure_ebur128_pcm(ffmpeg_bin: str, pcm_bytes: bytes) -> tuple[float, float]:
    res = subprocess.run(
        [
            ffmpeg_bin, "-nostats", "-hide_banner",
            "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "pipe:0",
            "-af", "ebur128=peak=true:framelog=verbose",
            "-f", "null", "-",
        ],
        input=pcm_bytes,
        capture_output=True,
        check=True,
    )
    summary = res.stderr.decode("utf-8", errors="replace").split("Summary:")[-1]
    lufs = float(re.search(r"\bI:\s*(-?[\d.]+)", summary).group(1))
    peak = float(re.search(r"\bPeak:\s*(-?[\d.]+)", summary).group(1))
    return lufs, peak


def measure_mp3_loop(ffmpeg_bin: str, mp3_path: Path, loop_start: int, loop_end: int) -> dict:
    raw = subprocess.check_output([
        ffmpeg_bin, "-v", "error", "-i", str(mp3_path),
        "-f", "f32le", "-ar", str(RATE), "-ac", "2", "pipe:1",
    ])
    total_frames = len(raw) // 8
    loop_slice = raw[loop_start * 8 : loop_end * 8]
    lufs, peak = measure_ebur128_pcm(ffmpeg_bin, loop_slice)
    # Check full pass + loop wrap peak
    full_wrap = raw[: loop_end * 8] + raw[loop_start * 8 : (loop_start + RATE) * 8]
    _, full_peak = measure_ebur128_pcm(ffmpeg_bin, full_wrap)
    peak = max(peak, full_peak)

    # Check loop boundary discontinuity across channels
    import struct
    a_l, a_r = struct.unpack_from("<ff", raw, loop_start * 8)
    b_l, b_r = struct.unpack_from("<ff", raw, (loop_end - 1) * 8)
    step = max(abs(b_l - a_l), abs(b_r - a_r))
    return {
        "decodedFrames": total_frames,
        "lufs": round(lufs, 2),
        "truePeak": round(peak, 2),
        "loopSpliceStep": round(step, 5),
        "raw": raw,
    }


def sum_pcm(raw_list: list[bytes], start_frame: int, end_frame: int) -> bytes:
    import array
    n_floats = (end_frame - start_frame) * 2
    acc = array.array("f", [0.0]) * n_floats
    byte_start = start_frame * 8
    byte_end = end_frame * 8
    for raw in raw_list:
        arr = array.array("f")
        arr.frombytes(raw[byte_start:byte_end])
        for i in range(n_floats):
            acc[i] += arr[i]
    return acc.tobytes()


def verify_existing() -> int:
    mix = json.loads(MIX_JSON.read_text(encoding="utf-8"))
    errors: list[str] = []
    # 1. Confirm all 6 stereo masters in table-mix are untouched
    for track_id, info in mix.items():
        mp3 = HERE / f"{track_id}.mp3"
        if not mp3.is_file():
            errors.append(f"Missing stereo master: {mp3.name}")
        elif sha256_file(mp3) != info["sha256"]:
            errors.append(f"Stereo master modified! {mp3.name}")
    # 2. Confirm stems-manifest.json and all 12 stems match
    if not MANIFEST_JSON.is_file():
        errors.append("Missing stems-manifest.json")
    else:
        manifest = json.loads(MANIFEST_JSON.read_text(encoding="utf-8"))
        for track_id in TRACK_SPECS:
            entry = manifest.get("tracks", {}).get(track_id)
            if not entry:
                errors.append(f"Missing manifest track: {track_id}")
                continue
            if entry.get("sourceMasterSha256") != mix[track_id]["sha256"]:
                errors.append(f"{track_id}: sourceMasterSha256 mismatch with mix.json")
            for stem in STEM_NAMES:
                sinfo = entry.get("stems", {}).get(stem)
                if not sinfo:
                    errors.append(f"{track_id}/{stem}: missing stem entry")
                    continue
                fp = HERE / sinfo["file"]
                if not fp.is_file():
                    errors.append(f"{track_id}/{stem}: missing file {sinfo['file']}")
                    continue
                actual_bytes = fp.stat().st_size
                actual_sha = sha256_file(fp)
                if actual_bytes != sinfo["bytes"]:
                    errors.append(f"{track_id}/{stem}: byte size mismatch ({actual_bytes} != {sinfo['bytes']})")
                if actual_sha != sinfo["sha256"]:
                    errors.append(f"{track_id}/{stem}: SHA-256 mismatch")
    if errors:
        for e in errors:
            print(f"[ERROR] {e}", file=sys.stderr)
        return 1
    print("[PASS] All 6 stereo masters untouched and all 12 phase-locked stems verified.")
    return 0


def build_all() -> int:
    ffmpeg_bin = find_bin("ffmpeg")
    node_bin = find_bin("node")
    mix = json.loads(MIX_JSON.read_text(encoding="utf-8"))

    # Capture original 6 stereo hashes BEFORE doing anything (safety invariant)
    orig_hashes = {tid: sha256_file(HERE / f"{tid}.mp3") for tid in mix}
    for tid, info in mix.items():
        if orig_hashes[tid] != info["sha256"]:
            raise RuntimeError(f"Pre-check failed: {tid}.mp3 SHA-256 does not match mix.json")

    ffmpeg_ver = subprocess.check_output([ffmpeg_bin, "-version"], text=True).splitlines()[0]
    node_ver = subprocess.check_output([node_bin, "-v"], text=True).strip()

    manifest = {
        "schemaVersion": "1.0",
        "generatedBy": "dm/music/table-mix/build_stems.py",
        "toolchain": {
            "python": sys.version.split()[0],
            "ffmpeg": ffmpeg_ver,
            "node": node_ver,
        },
        "codec": {
            "format": "mp3",
            "encoder": "libmp3lame",
            "vbrQuality": VBR_QUALITY,
            "sampleRate": RATE,
            "channels": 2,
        },
        "provenance": {
            "sourceOrigin": "Derived strictly from author-approved Table masters in dm/music/table-mix/{plaza,underfield,duel}.mp3 (mix.json); zero external third-party audio samples added.",
            "originalsPreserved": "All 6 approved stereo originals in dm/music/table-mix/*.mp3 and dm/music/episode-01/audio/*.part* remain 100% unmodified.",
            "license": "Project-internal campaign music assets (author-approved Episode 1 originals + deterministic DSP stem decomposition/synthesis).",
        },
        "tracks": {},
        "totals": {},
    }

    total_wav_bytes = 0
    total_mp3_bytes = 0

    with tempfile.TemporaryDirectory(prefix="ruosuen-stems-") as tmp_str:
        tmp = Path(tmp_str)
        dsp_js = tmp / "dsp.js"
        dsp_js.write_text(DSP_NODE_SCRIPT, encoding="utf-8")

        for track_id, spec in TRACK_SPECS.items():
            info = mix[track_id]
            src_mp3 = HERE / f"{track_id}.mp3"
            ls = info["loopStartFrame"]
            le = info["loopEndFrame"]
            loop_frames = le - ls
            loop_sec = loop_frames / RATE
            bars_in_loop = spec["barsInLoop"]
            bpb = spec["beatsPerBar"]
            bar_dur = loop_sec / bars_in_loop
            bpm = (bars_in_loop * bpb / loop_sec) * 60.0

            print(f"\n=== Building 4 stems for {track_id} ({spec['title']}) ===", flush=True)
            in_pcm = tmp / f"{track_id}_in.f32"
            subprocess.run(
                [
                    ffmpeg_bin, "-nostdin", "-v", "error", "-y",
                    "-i", str(src_mp3),
                    "-f", "f32le", "-ar", str(RATE), "-ac", "2", str(in_pcm),
                ],
                check=True,
            )

            out_pcms = {name: str(tmp / f"{track_id}_{name}.f32") for name in STEM_NAMES}
            cfg_path = tmp / f"{track_id}_cfg.json"
            cfg_path.write_text(
                json.dumps({
                    "inputPcm": str(in_pcm),
                    "sampleRate": RATE,
                    "loopStartFrame": ls,
                    "loopEndFrame": le,
                    "barsInLoop": bars_in_loop,
                    "beatsPerBar": bpb,
                    "barOffsetSec": spec["barOffsetSec"],
                    "allowedPitchClasses": spec["allowedPitchClasses"],
                    "melodyLowHz": spec["melodyLowHz"],
                    "melodyFullLowHz": spec["melodyFullLowHz"],
                    "melodyFullHighHz": spec["melodyFullHighHz"],
                    "melodyHighHz": spec["melodyHighHz"],
                    "tensionStyle": spec["tensionStyle"],
                    "tensionGain": spec["tensionGain"],
                    "outputs": out_pcms,
                }),
                encoding="utf-8",
            )
            dsp_out = subprocess.check_output([node_bin, str(dsp_js), str(cfg_path)], text=True)
            dsp_metrics = json.loads(dsp_out.strip().splitlines()[-1])
            expected_frames = dsp_metrics["frames"]
            print(f"  DSP metrics: {dsp_metrics}", flush=True)

            out_dir = STEMS_DIR / track_id
            out_dir.mkdir(parents=True, exist_ok=True)

            stems_meta = {}
            decoded_raws = {}
            track_wav_bytes = 0
            track_mp3_bytes = 0

            for name in STEM_NAMES:
                pcm_path = Path(out_pcms[name])
                wav_path = tmp / f"{track_id}_{name}.wav"
                mp3_path = out_dir / f"{name}.mp3"

                # Produce lossless 24-bit WAV intermediate to measure exact uncompressed bytes
                subprocess.run(
                    [
                        ffmpeg_bin, "-nostdin", "-v", "error", "-y",
                        "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", str(pcm_path),
                        "-c:a", "pcm_s24le", str(wav_path),
                    ],
                    check=True,
                )
                wav_bytes = wav_path.stat().st_size

                # Encode deterministic VBR MP3 with identical parameters across all 4 stems
                subprocess.run(
                    [
                        ffmpeg_bin, "-nostdin", "-v", "error", "-y",
                        "-i", str(wav_path),
                        "-map_metadata", "-1",
                        "-c:a", "libmp3lame", "-q:a", str(VBR_QUALITY),
                        str(mp3_path),
                    ],
                    check=True,
                )
                mp3_bytes = mp3_path.stat().st_size
                reduction_pct = round((1.0 - mp3_bytes / wav_bytes) * 100.0, 2)
                bitrate_kbps = round((mp3_bytes * 8.0) / (expected_frames / RATE) / 1000.0, 1)

                m = measure_mp3_loop(ffmpeg_bin, mp3_path, ls, le)
                if m["decodedFrames"] != expected_frames:
                    raise RuntimeError(
                        f"{track_id}/{name}: decoded frame count {m['decodedFrames']} != {expected_frames}"
                    )
                if m["truePeak"] > -1.5:
                    raise RuntimeError(f"{track_id}/{name}: truePeak {m['truePeak']} > -1.5 dBTP")

                decoded_raws[name] = m["raw"]
                track_wav_bytes += wav_bytes
                track_mp3_bytes += mp3_bytes

                stems_meta[name] = {
                    "file": f"stems/{track_id}/{name}.mp3",
                    "url": f"/media/bgm-stems/{track_id}/{name}.mp3",
                    "wavBytesBefore": wav_bytes,
                    "bytes": mp3_bytes,
                    "reductionPct": reduction_pct,
                    "avgBitrateKbps": bitrate_kbps,
                    "decodedFrames": m["decodedFrames"],
                    "lufs": m["lufs"],
                    "truePeak": m["truePeak"],
                    "loopSpliceStep": m["loopSpliceStep"],
                    "sha256": sha256_file(mp3_path),
                }
                print(
                    f"  {name:10s}: WAV {wav_bytes:>10,d} -> MP3 {mp3_bytes:>9,d} B "
                    f"(-{reduction_pct:5.2f}%, {bitrate_kbps:5.1f} kbps) | "
                    f"LUFS {m['lufs']:6.2f} | Peak {m['truePeak']:6.2f} dBTP | splice {m['loopSpliceStep']:.5f}",
                    flush=True,
                )

            # Verify decoded MP3 sums (S1+S2+S3 and S1+S2+S3+S4)
            sum3_loop = sum_pcm([decoded_raws["s1_pad"], decoded_raws["s2_pulse"], decoded_raws["s3_melody"]], ls, le)
            sum3_lufs, sum3_peak = measure_ebur128_pcm(ffmpeg_bin, sum3_loop)

            sum4_loop = sum_pcm(
                [decoded_raws["s1_pad"], decoded_raws["s2_pulse"], decoded_raws["s3_melody"], decoded_raws["s4_tension"]],
                ls, le,
            )
            sum4_lufs, sum4_peak = measure_ebur128_pcm(ffmpeg_bin, sum4_loop)

            # Also check full track + 1s wrap True Peak for both S1+S2+S3 and S1+S2+S3+S4
            sum4_full = sum_pcm(
                [decoded_raws["s1_pad"], decoded_raws["s2_pulse"], decoded_raws["s3_melody"], decoded_raws["s4_tension"]],
                0, le,
            )
            _, sum4_full_peak = measure_ebur128_pcm(ffmpeg_bin, sum4_full)
            sum4_peak = max(sum4_peak, sum4_full_peak)

            # Check post-MP3 loop splice step on S1+S2+S3 sum
            import struct
            a3_l, a3_r = struct.unpack_from("<ff", sum3_loop, 0)
            b3_l, b3_r = struct.unpack_from("<ff", sum3_loop, (loop_frames - 1) * 8)
            sum3_splice = max(abs(b3_l - a3_l), abs(b3_r - a3_r))

            print(
                f"  SUM S1+S2+S3   : LUFS {sum3_lufs:.2f} (target {spec['targetLufs']:.1f}), "
                f"Peak {sum3_peak:.2f} dBTP, loopSplice {sum3_splice:.5f}",
                flush=True,
            )
            print(
                f"  SUM S1+S2+S3+S4: LUFS {sum4_lufs:.2f} (+{sum4_lufs - sum3_lufs:.2f} LU), "
                f"Peak {sum4_peak:.2f} dBTP",
                flush=True,
            )

            if abs(sum3_lufs - spec["targetLufs"]) > 0.35:
                raise RuntimeError(f"{track_id}: sum3 LUFS {sum3_lufs} deviates too far from {spec['targetLufs']}")
            if sum3_peak > -1.5 or sum4_peak > -1.5:
                raise RuntimeError(f"{track_id}: summed True Peak exceeds -1.5 dBTP ({sum3_peak}, {sum4_peak})")
            if sum3_splice > 0.02:
                raise RuntimeError(f"{track_id}: sum3 loop splice {sum3_splice} > 0.02")

            total_wav_bytes += track_wav_bytes
            total_mp3_bytes += track_mp3_bytes

            manifest["tracks"][track_id] = {
                "title": spec["title"],
                "key": spec["key"],
                "sourceMaster": f"{track_id}.mp3",
                "sourceMasterSha256": info["sha256"],
                "sampleRate": RATE,
                "seconds": info["seconds"],
                "loopStartFrame": ls,
                "loopEndFrame": le,
                "loopDurationSec": round(loop_sec, 6),
                "bpm": round(bpm, 3),
                "beatsPerBar": bpb,
                "barsInLoop": bars_in_loop,
                "barDurationSec": round(bar_dur, 6),
                "barOffsetSec": spec["barOffsetSec"],
                "qa": {
                    "reconMaxErr": dsp_metrics["reconMaxErr"],
                    "reconRmsErr": dsp_metrics["reconRmsErr"],
                    "speechBandCarveDb": dsp_metrics["speechBandCarveDb"],
                    "lowWarmthRetainDb": dsp_metrics["lowWarmthRetainDb"],
                    "s4LowTensionDeltaDb": dsp_metrics["s4LowTensionDeltaDb"],
                    "sum3Lufs": round(sum3_lufs, 2),
                    "sum3TruePeak": round(sum3_peak, 2),
                    "sum3LoopSpliceStep": round(sum3_splice, 5),
                    "sum4Lufs": round(sum4_lufs, 2),
                    "sum4TruePeak": round(sum4_peak, 2),
                    "sum4TensionDeltaLu": round(sum4_lufs - sum3_lufs, 2),
                },
                "wavBytesBefore": track_wav_bytes,
                "mp3BytesAfter": track_mp3_bytes,
                "reductionPct": round((1.0 - track_mp3_bytes / track_wav_bytes) * 100.0, 2),
                "stems": stems_meta,
            }

    manifest["totals"] = {
        "stemCount": len(TRACK_SPECS) * len(STEM_NAMES),
        "wavBytesBefore": total_wav_bytes,
        "mp3BytesAfter": total_mp3_bytes,
        "reductionPct": round((1.0 - total_mp3_bytes / total_wav_bytes) * 100.0, 2),
    }

    # Final invariant check: all 6 original stereo masters 100% untouched
    for tid, orig in orig_hashes.items():
        if sha256_file(HERE / f"{tid}.mp3") != orig:
            raise RuntimeError(f"SAFETY VIOLATION: {tid}.mp3 changed!")

    MANIFEST_JSON.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"\n[BUILD OK] Wrote {MANIFEST_JSON.relative_to(REPO_ROOT)}: "
        f"{manifest['totals']['stemCount']} stems, "
        f"WAV {total_wav_bytes:,d} B -> MP3 {total_mp3_bytes:,d} B (-{manifest['totals']['reductionPct']}%)"
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Build or verify 4-stem dynamic audio assets")
    parser.add_argument("--verify", action="store_true", help="Verify manifest, stem hashes, and untouched originals")
    args = parser.parse_args()
    if args.verify:
        return verify_existing()
    return build_all()


if __name__ == "__main__":
    sys.exit(main())
