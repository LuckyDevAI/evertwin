/**
 * Voice Analyzer — Pure Web Audio API pitch/formant/spectral analysis
 * No external APIs required.
 */

export interface VoiceProfile {
  id: string;
  name: string;
  createdAt: string;
  sampleDurationSec: number;
  pitchMean: number;
  pitchMedian: number;
  pitchStd: number;
  pitchMin: number;
  pitchMax: number;
  pitchRange: number;
  voicedRatio: number;
  formants: { F1: number; F2: number; F3: number };
  spectralCentroid: number;
  spectralRolloff: number;
  zeroCrossingRate: number;
  rmsEnergy: number;
  dynamicRange: number;
  speakingRateSyllPerSec: number;
  transform: VoiceTransform;
}

export interface VoiceTransform {
  pitchShiftSemitones: number;
  rate: number;
  formantShift: number;
  bassBoost: number;
  presenceBoost: number;
  compressionRatio: number;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function stdDev(arr: number[], mean: number): number {
  if (arr.length < 2) return 0;
  const variance = arr.reduce((sum, v) => sum + (v - mean) ** 2, 0) / arr.length;
  return Math.round(Math.sqrt(variance) * 10) / 10;
}

// ── YIN Pitch Detection ─────────────────────────────────────────────────────

function yinPitch(buffer: Float32Array, sampleRate: number): number {
  const threshold = 0.15;
  const halfLen = Math.floor(buffer.length / 2);
  const minPeriod = Math.floor(sampleRate / 500); // max 500 Hz
  const maxPeriod = Math.floor(sampleRate / 50);  // min 50 Hz

  // Step 1: difference function
  const diff = new Float32Array(halfLen);
  for (let tau = 0; tau < halfLen; tau++) {
    let sum = 0;
    for (let i = 0; i < halfLen; i++) {
      const d = buffer[i] - buffer[i + tau];
      sum += d * d;
    }
    diff[tau] = sum;
  }

  // Step 2: cumulative mean normalized difference
  diff[0] = 1;
  let running = 0;
  for (let tau = 1; tau < halfLen; tau++) {
    running += diff[tau];
    diff[tau] = diff[tau] * tau / running;
  }

  // Step 3: absolute threshold
  for (let tau = minPeriod; tau < Math.min(maxPeriod, halfLen); tau++) {
    if (diff[tau] < threshold) {
      // find local minimum
      while (tau + 1 < halfLen && diff[tau + 1] < diff[tau]) tau++;
      return sampleRate / tau;
    }
  }
  return -1; // unvoiced
}

// ── Spectral Features ───────────────────────────────────────────────────────

function spectralCentroid(magnitudes: Float32Array, sampleRate: number, fftSize: number): number {
  let weightedSum = 0, totalMag = 0;
  const binFreq = sampleRate / fftSize;
  for (let i = 0; i < magnitudes.length; i++) {
    const mag = magnitudes[i];
    weightedSum += mag * i * binFreq;
    totalMag += mag;
  }
  return totalMag > 0 ? Math.round(weightedSum / totalMag) : 0;
}

function spectralRolloff(magnitudes: Float32Array, sampleRate: number, fftSize: number, pct = 0.85): number {
  let total = 0;
  for (let i = 0; i < magnitudes.length; i++) total += magnitudes[i];
  const thresh = total * pct;
  let cumulative = 0;
  const binFreq = sampleRate / fftSize;
  for (let i = 0; i < magnitudes.length; i++) {
    cumulative += magnitudes[i];
    if (cumulative >= thresh) return Math.round(i * binFreq);
  }
  return Math.round(magnitudes.length * binFreq);
}

// ── Formant Estimation (LPC-based) ──────────────────────────────────────────

function estimateFormants(buffer: Float32Array, sampleRate: number): { F1: number; F2: number; F3: number } {
  const order = 12;
  const n = Math.min(buffer.length, 4096);
  const frame = buffer.slice(0, n);

  // Apply Hamming window
  for (let i = 0; i < n; i++) {
    frame[i] *= 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (n - 1));
  }

  // Autocorrelation
  const r = new Float64Array(order + 1);
  for (let k = 0; k <= order; k++) {
    let sum = 0;
    for (let i = 0; i < n - k; i++) sum += frame[i] * frame[i + k];
    r[k] = sum;
  }

  if (r[0] === 0) return { F1: 500, F2: 1500, F3: 2500 };

  // Levinson-Durbin
  const a = new Float64Array(order + 1);
  const aTemp = new Float64Array(order + 1);
  let err = r[0];

  for (let m = 1; m <= order; m++) {
    let lambda = 0;
    for (let j = 1; j < m; j++) lambda += a[j] * r[m - j];
    lambda = (r[m] - lambda) / err;

    for (let j = 1; j < m; j++) aTemp[j] = a[j] - lambda * a[m - j];
    aTemp[m] = lambda;

    for (let j = 1; j <= m; j++) a[j] = aTemp[j];
    err *= 1 - lambda * lambda;
    if (err <= 0) break;
  }

  // Find roots of LPC polynomial on unit circle (simplified: peak picking from frequency response)
  const freqResponse = new Float32Array(512);
  for (let k = 0; k < 512; k++) {
    const freq = (k / 512) * (sampleRate / 2);
    const omega = (2 * Math.PI * freq) / sampleRate;
    let re = 1, im = 0;
    for (let j = 1; j <= order; j++) {
      re -= a[j] * Math.cos(j * omega);
      im += a[j] * Math.sin(j * omega);
    }
    const mag = 1 / Math.sqrt(re * re + im * im);
    freqResponse[k] = mag;
  }

  // Find peaks
  const peaks: number[] = [];
  for (let k = 1; k < 511; k++) {
    if (freqResponse[k] > freqResponse[k - 1] && freqResponse[k] > freqResponse[k + 1]) {
      const freq = (k / 512) * (sampleRate / 2);
      if (freq > 90 && freq < 5000) peaks.push(Math.round(freq));
    }
  }
  peaks.sort((a, b) => a - b);

  return {
    F1: peaks[0] || 500,
    F2: peaks[1] || 1500,
    F3: peaks[2] || 2500,
  };
}

// ── Zero Crossing Rate ──────────────────────────────────────────────────────

function zeroCrossingRate(buffer: Float32Array): number {
  let crossings = 0;
  for (let i = 1; i < buffer.length; i++) {
    if ((buffer[i] >= 0 && buffer[i - 1] < 0) || (buffer[i] < 0 && buffer[i - 1] >= 0)) {
      crossings++;
    }
  }
  return Math.round((crossings / buffer.length) * 1000) / 1000;
}

// ── RMS Energy ──────────────────────────────────────────────────────────────

function rmsEnergy(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) sum += buffer[i] * buffer[i];
  return Math.round(Math.sqrt(sum / buffer.length) * 10000) / 10000;
}

// ── Main Analysis ───────────────────────────────────────────────────────────

export async function analyzeVoice(audioBuffer: AudioBuffer): Promise<Omit<VoiceProfile, "id" | "name" | "createdAt" | "transform">> {
  const sampleRate = audioBuffer.sampleRate;
  const channelData = audioBuffer.getChannelData(0);
  const duration = audioBuffer.duration;

  // Pitch analysis: analyze in 30ms frames
  const frameSize = Math.floor(sampleRate * 0.03);
  const hopSize = Math.floor(frameSize / 2);
  const pitchValues: number[] = [];
  let voicedFrames = 0;
  let totalFrames = 0;

  for (let offset = 0; offset + frameSize < channelData.length; offset += hopSize) {
    const frame = channelData.slice(offset, offset + frameSize);
    const pitch = yinPitch(frame, sampleRate);
    totalFrames++;
    if (pitch > 0) {
      pitchValues.push(Math.round(pitch * 10) / 10);
      voicedFrames++;
    }
  }

  const pMean = pitchValues.length > 0 ? Math.round(pitchValues.reduce((a, b) => a + b, 0) / pitchValues.length * 10) / 10 : 0;
  const pMedian = Math.round(median(pitchValues) * 10) / 10;
  const pStd = stdDev(pitchValues, pMean);
  const pMin = pitchValues.length > 0 ? Math.round(Math.min(...pitchValues) * 10) / 10 : 0;
  const pMax = pitchValues.length > 0 ? Math.round(Math.max(...pitchValues) * 10) / 10 : 0;

  // Spectral features via FFT
  const fftSize = 2048;
  const offlineCtx = new OfflineAudioContext(1, channelData.length, sampleRate);
  const source = offlineCtx.createBufferSource();
  const analyserBuf = offlineCtx.createAnalyser();
  analyserBuf.fftSize = fftSize;
  source.buffer = audioBuffer;
  source.connect(analyserBuf);
  analyserBuf.connect(offlineCtx.destination);
  source.start();
  await offlineCtx.startRendering();

  // For spectral features, compute from raw data
  const magnitudes = new Float32Array(fftSize / 2);
  // Simple DFT on a chunk
  const chunk = channelData.slice(0, Math.min(fftSize, channelData.length));
  for (let k = 0; k < fftSize / 2; k++) {
    let re = 0, im = 0;
    for (let n = 0; n < chunk.length; n++) {
      const angle = (2 * Math.PI * k * n) / fftSize;
      re += chunk[n] * Math.cos(angle);
      im -= chunk[n] * Math.sin(angle);
    }
    magnitudes[k] = Math.sqrt(re * re + im * im);
  }

  const formants = estimateFormants(channelData, sampleRate);
  const zcr = zeroCrossingRate(channelData);
  const rms = rmsEnergy(channelData);

  // Dynamic range (dB)
  let maxAmp = 0, minAmp = 1;
  for (let i = 0; i < channelData.length; i++) {
    const abs = Math.abs(channelData[i]);
    if (abs > maxAmp) maxAmp = abs;
    if (abs > 0.001 && abs < minAmp) minAmp = abs;
  }
  const dynRange = maxAmp > 0 && minAmp > 0 ? Math.round(20 * Math.log10(maxAmp / minAmp) * 10) / 10 : 0;

  // Rough syllable rate estimate (energy envelope peaks)
  const envFrameSize = Math.floor(sampleRate * 0.02);
  const envelope: number[] = [];
  for (let i = 0; i + envFrameSize < channelData.length; i += envFrameSize) {
    let e = 0;
    for (let j = 0; j < envFrameSize; j++) e += channelData[i + j] ** 2;
    envelope.push(Math.sqrt(e / envFrameSize));
  }
  // Count peaks above median
  const envMedian = median(envelope);
  let syllables = 0;
  let aboveThresh = false;
  for (const val of envelope) {
    if (val > envMedian * 1.5 && !aboveThresh) {
      syllables++;
      aboveThresh = true;
    } else if (val < envMedian) {
      aboveThresh = false;
    }
  }
  const syllRate = duration > 0 ? Math.round((syllables / duration) * 10) / 10 : 0;

  return {
    sampleDurationSec: Math.round(duration * 10) / 10,
    pitchMean: pMean,
    pitchMedian: pMedian,
    pitchStd: pStd,
    pitchMin: pMin,
    pitchMax: pMax,
    pitchRange: Math.round((pMax - pMin) * 10) / 10,
    voicedRatio: totalFrames > 0 ? Math.round((voicedFrames / totalFrames) * 100) / 100 : 0,
    formants,
    spectralCentroid: spectralCentroid(magnitudes, sampleRate, fftSize),
    spectralRolloff: spectralRolloff(magnitudes, sampleRate, fftSize),
    zeroCrossingRate: zcr,
    rmsEnergy: rms,
    dynamicRange: dynRange,
    speakingRateSyllPerSec: syllRate,
  };
}

// ── Compute Transform Parameters ────────────────────────────────────────────

const REFERENCE_PITCH = 180; // neutral reference pitch Hz

export function computeTransform(pitchMean: number): VoiceTransform {
  if (pitchMean <= 0) {
    return { pitchShiftSemitones: 0, rate: 1.0, formantShift: 1.0, bassBoost: 0, presenceBoost: 0, compressionRatio: 1 };
  }

  const semitones = Math.round(12 * Math.log2(REFERENCE_PITCH / pitchMean) * 10) / 10;
  const isLow = pitchMean < 150;
  const isHigh = pitchMean > 220;

  return {
    pitchShiftSemitones: Math.round(semitones * 10) / 10,
    rate: isLow ? 1.05 : isHigh ? 0.95 : 1.0,
    formantShift: isLow ? 1.08 : isHigh ? 0.92 : 1.0,
    bassBoost: isLow ? 2 : isHigh ? -1 : 0,
    presenceBoost: isHigh ? 2 : 0,
    compressionRatio: pitchMean < 130 ? 3 : 2,
  };
}
