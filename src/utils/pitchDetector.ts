// src/utils/pitchDetector.ts
// Autocorrelation-based pitch (F0) detection — no external deps

export interface PitchResult {
  frequency: number;   // Hz, 0 if unvoiced
  clarity: number;     // 0–1 confidence
  voiced: boolean;
}

/**
 * Detects the fundamental frequency (F0) from a Float32Array of PCM samples
 * using the YIN-inspired autocorrelation method.
 */
export function detectPitch(buffer: Float32Array, sampleRate: number): PitchResult {
  const SIZE = buffer.length;
  const MIN_FREQ = 60;   // Hz  — lowest human voice
  const MAX_FREQ = 800;  // Hz  — highest head voice
  const MIN_LAG = Math.floor(sampleRate / MAX_FREQ);
  const MAX_LAG = Math.floor(sampleRate / MIN_FREQ);

  // ── 1. Autocorrelation ───────────────────────────────────────────────────
  const rms = Math.sqrt(buffer.reduce((s, v) => s + v * v, 0) / SIZE);
  if (rms < 0.005) return { frequency: 0, clarity: 0, voiced: false };  // silence

  const corr = new Float32Array(MAX_LAG + 1);
  for (let lag = MIN_LAG; lag <= MAX_LAG; lag++) {
    let sum = 0;
    const len = SIZE - lag;
    for (let i = 0; i < len; i++) {
      sum += buffer[i] * buffer[i + lag];
    }
    corr[lag] = sum / len;
  }

  // ── 2. Find best peak ─────────────────────────────────────────────────────
  let bestLag = MIN_LAG;
  let bestVal = -Infinity;
  let inPeak = false;

  for (let lag = MIN_LAG + 1; lag < MAX_LAG; lag++) {
    if (corr[lag] > corr[lag - 1] && !inPeak) inPeak = true;
    if (inPeak && corr[lag] < corr[lag - 1]) {
      if (corr[lag - 1] > bestVal) {
        bestVal = corr[lag - 1];
        bestLag = lag - 1;
      }
      inPeak = false;
    }
  }

  // ── 3. Parabolic interpolation for sub-sample accuracy ───────────────────
  const alpha = corr[bestLag - 1] ?? corr[bestLag];
  const beta  = corr[bestLag];
  const gamma = corr[bestLag + 1] ?? corr[bestLag];
  const offset = (alpha - gamma) / (2 * (2 * beta - alpha - gamma) + 1e-9);
  const refinedLag = bestLag + offset;

  const frequency = sampleRate / refinedLag;

  // ── 4. Clarity = normalised autocorrelation at best lag ──────────────────
  const autocorrZero = buffer.reduce((s, v) => s + v * v, 0) / SIZE;
  const clarity = autocorrZero > 0 ? Math.min(1, Math.abs(bestVal / autocorrZero)) : 0;

  return {
    frequency: Math.round(frequency * 10) / 10,
    clarity,
    voiced: clarity > 0.35 && frequency > MIN_FREQ && frequency < MAX_FREQ,
  };
}

/**
 * Extract pitch contour from an entire audio buffer at fixed hop size.
 * Returns array of PitchResult frames.
 */
export function extractPitchContour(
  audioData: Float32Array,
  sampleRate: number,
  frameSize = 2048,
  hopSize = 512,
): PitchResult[] {
  const results: PitchResult[] = [];
  for (let offset = 0; offset + frameSize <= audioData.length; offset += hopSize) {
    const frame = audioData.slice(offset, offset + frameSize);
    results.push(detectPitch(frame, sampleRate));
  }
  return results;
}

/**
 * Summarise a pitch contour into statistics.
 */
export function summarisePitch(contour: PitchResult[]): {
  mean: number; median: number; std: number; min: number; max: number; voicedRatio: number;
} {
  const voiced = contour.filter(f => f.voiced).map(f => f.frequency);
  if (voiced.length === 0) return { mean: 0, median: 0, std: 0, min: 0, max: 0, voicedRatio: 0 };

  voiced.sort((a, b) => a - b);
  const mean = voiced.reduce((s, v) => s + v, 0) / voiced.length;
  const median = voiced[Math.floor(voiced.length / 2)];
  const std = Math.sqrt(voiced.reduce((s, v) => s + (v - mean) ** 2, 0) / voiced.length);

  return {
    mean: Math.round(mean * 10) / 10,
    median: Math.round(median * 10) / 10,
    std: Math.round(std * 10) / 10,
    min: voiced[0],
    max: voiced[voiced.length - 1],
    voicedRatio: voiced.length / contour.length,
  };
}
