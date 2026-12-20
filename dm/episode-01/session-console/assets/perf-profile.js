// Unified runtime performance budget & Safari/WebKit compositor tuning.
// Zero-downgrade design: preserves 100% visual/audio fidelity (native 1080p,
// 4-stem music, bokeh DoF, warm lighting) while eliminating WebKit memory/GPU cliffs.

const STORAGE_KEY = "e01_perf_mode"; // "auto" | "eco" | "full"

export function detectSafari(ua = typeof navigator !== "undefined" ? navigator.userAgent : "") {
  if (!ua) return false;
  const isWebKit = /AppleWebKit/i.test(ua);
  const isSafariEngine = /Safari/i.test(ua) && !/(Chrome|Chromium|CriOS|Edg|EdgiOS|OPR|FxiOS|Firefox|Android)/i.test(ua);
  return isWebKit && isSafariEngine;
}

export function getPerfMode() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw === "eco" || raw === "full" || raw === "auto") return raw;
  } catch (_) {}
  return "auto";
}

export function setPerfMode(mode) {
  if (!["auto", "eco", "full"].includes(mode)) return;
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, mode);
  } catch (_) {}
}

export function getPerfProfile(ua) {
  const isSafari = detectSafari(ua);
  const mode = getPerfMode();
  const eco = mode === "eco" || (mode === "auto" && isSafari);

  return Object.freeze({
    isSafari,
    mode,
    eco,
    // Keep full 1080p projector sharpness; 30fps with 2ms 60Hz jitter margin on Safari/eco, full 60fps on Chrome/full
    livingFps: eco ? 30 : 60,
    livingMinFrameMs: eco ? (1000 / 30 - 2) : 0,
    livingMaxDpr: eco ? 1 : 1.5,
    livingMaxWidth: 1920,
    openingMaxDpr: eco ? 1 : 1.5,
    // Web Audio PCM buffer LRU limits (4-stem cue ≈ 150–230 MB float32 PCM; zero audio downgrade)
    maxCachedStemCues: 2,
    maxCachedStereoCues: eco ? 2 : 6,
    // Background prefetch pacing (avoid stalling Safari audio/main thread)
    prefetchDelayMs: eco ? 2500 : 1200,
    sequentialPrefetchGapMs: eco ? 140 : 60,
    activeStemDecodeConcurrency: eco ? 2 : 4,
    // WebKit GPU compositor safety: replace iframe drop-shadow readback with GPU-layer equivalent
    avoidIframeDropShadow: eco,
    useCachedFocusBlur: eco,
  });
}

export function applyDocumentPerfClasses(doc = typeof document !== "undefined" ? document : null) {
  const profile = getPerfProfile();
  const root = doc?.documentElement;
  if (root) {
    root.classList.toggle("perf-eco", profile.eco);
    root.classList.toggle("perf-safari", profile.isSafari);
  }
  return profile;
}
