// src/utils/voiceAnalyzer.ts
// Full voice profile extraction from Web Audio API — no external deps

import { extractPitchContour, summarisePitch } from "./pitchDetector";

export interface FormantFrequencies {
  F1: number;   // first formant (jaw openness)
  F2: number;   // second formant (tongue front/back)
  F3: number;   // third formant (timbre/lip rounding)
}

export interface VoiceProfile {
  id: string;
  name: string;
  createdAt: number;
  sampleDurationSec: number;

  // Pitch
  pitchMean: number;
  pitchMedian: number;
  pitchStd: number;
  pitchMin: number;
  pitchMax: number;
  pitchRange: number;
  voicedRatio: number;

  // Formants
  formants: FormantFrequencies;

  // Spectral
  spectralCentroid: number;   // Hz — brightness
  spectralRolloff: number;    // Hz — 85% energy threshold
  zeroCrossingRate: number;   // roughness proxy

  // Dynamics
  rmsEnergy: number;
  dynamicRange: number;       // dB

  // Rate
  speakingRateSyllPerSec: number;

  // Raw audio (for playback reference)
  audioBlob?: Blob;

  // Transformation params (computed from profile)
  transform: VoiceTransformParams;
}

export interface VoiceTransformParams {
  pitchShiftSemitones: number;   // relative to a reference TTS pitch (~180 Hz)
  formantShift: number;          // multiplier 0.8–1.2
  bassBoost: number;             // dB
  presenceBoost: number;         // dB @ 3-5 kHz
  compressionRatio: number;
  rate: number;                  // playback speed multiplier
}

// ─── helpers ─────────────────────────────────────────────────────────────────

function hzToSemitones(hz: number, reference = 180): number {
  if (hz <= 0 || reference <= 0) return 0;
  return 12 * Math.log2(hz / reference);
}

function computeZeroCrossingRate(buffer: Float32Array): number {
  let crossings = 0;
  for (let i = 1; i < buffer.length; i++) {
    if ((buffer[i] >= 0) !== (buffer[i - 1] >= 0)) crossings++;
  }
  return crossings / buffer.length;
}

function computeSpectralCentroid(magnitudes: Float32Array, sampleRate: number): number {
  const binSize = sampleRate / (magnitudes.length * 2);
  let weightedSum = 0, totalMag = 0;
  for (let i = 0; i < magnitudes.length; i++) {
    const mag = Math.pow(10, magnitudes[i] / 20); // dB → linear
    weightedSum += mag * (i * binSize);
    totalMag += mag;
  }
  return totalMag > 0 ? weightedSum / totalMag : 0;
}

function computeSpectralRolloff(magnitudes: Float32Array, sampleRate: number, threshold = 0.85): number {
  const binSize = sampleRate / (magnitudes.length * 2);
  const linMags = Array.from(magnitudes).map(m => Math.pow(10, m / 20));
  const totalEnergy = linMags.reduce((s, v) => s + v, 0);
  const target = totalEnergy * threshold;
  let cumulative = 0;
  for (let i = 0; i < linMags.length; i++) {
    cumulative += linMags[i];
    if (cumulative >= target) return i * binSize;
  }
  return sampleRate / 2;
}

/**
 * Estimate F1/F2/F3 from FFT magnitude spectrum using LPC-style peak picking
 * in the expected formant frequency bands.
 */
function estimateFormants(magnitudes: Float32Array, sampleRate: number): FormantFrequencies {
  const binSize = sampleRate / (magnitudes.length * 2);

  // Search bands (Hz)
  const bands = [
    { min: 300,  max: 1000, label: "F1" },
    { min: 900,  max: 2800, label: "F2" },
    { min: 2400, max: 3800, label: "F3" },
  ] as const;

  const findPeak = (minHz: number, maxHz: number) => {
    const minBin = Math.floor(minHz / binSize);
    const maxBin = Math.min(Math.floor(maxHz / binSize), magnitudes.length - 1);
    let peakBin = minBin;
    let peakVal = -Infinity;
    for (let b = minBin; b <= maxBin; b++) {
      if (magnitudes[b] > peakVal) { peakVal = magnitudes[b]; peakBin = b; }
    }
    return peakBin * binSize;
  };

  return {
    F1: Math.round(findPeak(bands[0].min, bands[0].max)),
    F2: Math.round(findPeak(bands[1].min, bands[1].max)),
    F3: Math.round(findPeak(bands[2].min, bands[2].max)),
  };
}

/**
 * Estimate syllable rate by counting energy envelope peaks.
 */
function estimateSpeakingRate(audioData: Float32Array, sampleRate: number): number {
  const hopSamples = Math.floor(sampleRate * 0.01); // 10 ms hop
  const energyEnvelope: number[] = [];
  for (let i = 0; i + hopSamples <= audioData.length; i += hopSamples) {
    const slice = audioData.slice(i, i + hopSamples);
    const rms = Math.sqrt(slice.reduce((s, v) => s + v * v, 0) / hopSamples);
    energyEnvelope.push(rms);
  }
  // smooth
  const smooth = energyEnvelope.map((v, i) => {
    const w = energyEnvelope.slice(Math.max(0, i - 2), i + 3);
    return w.reduce((s, x) => s + x, 0) / w.length;
  });
  // count peaks (local maxima above threshold)
  const threshold = Math.max(...smooth) * 0.2;
  let peaks = 0;
  for (let i = 1; i < smooth.length - 1; i++) {
    if (smooth[i] > smooth[i - 1] && smooth[i] > smooth[i + 1] && smooth[i] > threshold) peaks++;
  }
  const durationSec = audioData.length / sampleRate;
  return durationSec > 0 ? Math.round((peaks / durationSec) * 10) / 10 : 0;
}

// ─── public API ──────────────────────────────────────────────────────────────

/**
 * Analyse an AudioBuffer and produce a complete VoiceProfile.
 */
export async function analyzeVoice(
  buffer: AudioBuffer,
  name: string,
  audioBlob?: Blob,
): Promise<VoiceProfile> {
  const sampleRate = buffer.sampleRate;
  const audioData = buffer.getChannelData(0);
  const durationSec = buffer.duration;

  // ── 1. Pitch ──────────────────────────────────────────────────────────────
  const contour = extractPitchContour(audioData, sampleRate);
  const pitchStats = summarisePitch(contour);

  // ── 2. FFT for spectral features ──────────────────────────────────────────
  const offlineCtx = new OfflineAudioContext(1, audioData.length, sampleRate);
  const analyserSize = 4096;
  const analyser = offlineCtx.createAnalyser();
  analyser.fftSize = analyserSize;
  const source = offlineCtx.createBufferSource();
  source.buffer = buffer;
  source.connect(analyser);
  analyser.connect(offlineCtx.destination);
  source.start(0);
  await offlineCtx.startRendering();

  const magnitudes = new Float32Array(analyser.frequencyBinCount);
  analyser.getFloatFrequencyData(magnitudes);

  const spectralCentroid = computeSpectralCentroid(magnitudes, sampleRate);
  const spectralRolloff  = computeSpectralRolloff(magnitudes, sampleRate);
  const formants         = estimateFormants(magnitudes, sampleRate);

  // ── 3. Time-domain features ───────────────────────────────────────────────
  const rmsEnergy       = Math.sqrt(audioData.reduce((s, v) => s + v * v, 0) / audioData.length);
  const zeroCrossingRate = computeZeroCrossingRate(audioData);

  const blockSize = Math.floor(sampleRate * 0.02); // 20ms blocks
  const blockRms: number[] = [];
  for (let i = 0; i + blockSize <= audioData.length; i += blockSize) {
    const slice = audioData.slice(i, i + blockSize);
    blockRms.push(Math.sqrt(slice.reduce((s, v) => s + v * v, 0) / blockSize));
  }
  blockRms.sort((a, b) => a - b);
  const p95 = blockRms[Math.floor(blockRms.length * 0.95)] || rmsEnergy;
  const p05 = blockRms[Math.floor(blockRms.length * 0.05)] || rmsEnergy * 0.1;
  const dynamicRange = p95 > 0 && p05 > 0 ? 20 * Math.log10(p95 / Math.max(p05, 1e-6)) : 0;

  // ── 4. Speaking rate ──────────────────────────────────────────────────────
  const speakingRateSyllPerSec = estimateSpeakingRate(audioData, sampleRate);

  // ── 5. Derive transform params ────────────────────────────────────────────
  const refTtsPitch = 180; // Hz — typical neutral TTS voice
  const pitchShiftSemitones = hzToSemitones(pitchStats.mean || refTtsPitch, refTtsPitch);

  // Formant shift: ratio of user F1 vs typical F1 (~500 Hz)
  const formantShift = formants.F1 > 0 ? Math.min(1.4, Math.max(0.7, formants.F1 / 500)) : 1.0;

  // Bass boost: deeper voice → more bass
  const bassBoost = pitchStats.mean < 150 ? 4 : pitchStats.mean < 200 ? 2 : 0;

  // Presence: brighter voices get more 3–5 kHz
  const presenceBoost = spectralCentroid > 2500 ? 3 : spectralCentroid > 1800 ? 1 : 0;

  // Rate: match speaking rate to estimated syllable rate
  const rateMultiplier = Math.min(1.8, Math.max(0.6, speakingRateSyllPerSec / 4.5));

  const transform: VoiceTransformParams = {
    pitchShiftSemitones: Math.round(pitchShiftSemitones * 10) / 10,
    formantShift: Math.round(formantShift * 100) / 100,
    bassBoost,
    presenceBoost,
    compressionRatio: dynamicRange < 10 ? 3 : dynamicRange < 20 ? 2 : 1.5,
    rate: Math.round(rateMultiplier * 100) / 100,
  };

  return {
    id: `vp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    createdAt: Date.now(),
    sampleDurationSec: Math.round(durationSec * 10) / 10,

    pitchMean:   pitchStats.mean,
    pitchMedian: pitchStats.median,
    pitchStd:    pitchStats.std,
    pitchMin:    pitchStats.min,
    pitchMax:    pitchStats.max,
    pitchRange:  pitchStats.max - pitchStats.min,
    voicedRatio: Math.round(pitchStats.voicedRatio * 100) / 100,

    formants,
    spectralCentroid: Math.round(spectralCentroid),
    spectralRolloff:  Math.round(spectralRolloff),
    zeroCrossingRate: Math.round(zeroCrossingRate * 10000) / 10000,

    rmsEnergy:     Math.round(rmsEnergy * 10000) / 10000,
    dynamicRange:  Math.round(dynamicRange * 10) / 10,
    speakingRateSyllPerSec,

    audioBlob,
    transform,
  };
}
