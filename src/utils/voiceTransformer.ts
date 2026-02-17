// src/utils/voiceTransformer.ts
// Web Audio API voice transformation pipeline — no external deps

import type { VoiceProfile, VoiceTransformParams } from "./voiceAnalyzer";

export interface TransformPipeline {
  context: AudioContext;
  inputNode: GainNode;
  outputNode: GainNode;
  pitchFactor: number;
  destroy: () => void;
}

/**
 * Build a complete audio transformation pipeline that applies a VoiceProfile
 * to any audio signal (microphone, TTS output, etc.)
 */
export function buildTransformPipeline(
  ctx: AudioContext,
  params: VoiceTransformParams,
): {
  inputGain: GainNode;
  outputGain: GainNode;
  filters: BiquadFilterNode[];
  compressor: DynamicsCompressorNode;
} {
  const inputGain  = ctx.createGain();
  const outputGain = ctx.createGain();
  inputGain.gain.value  = 1.0;
  outputGain.gain.value = 1.0;

  // ── 1. Formant shaping via bandpass filters ───────────────────────────────
  const baseFormants = [600, 1200, 2800];
  const filters: BiquadFilterNode[] = baseFormants.map((baseFreq, i) => {
    const filter = ctx.createBiquadFilter();
    filter.type = "peaking";
    filter.frequency.value = baseFreq * params.formantShift;
    filter.Q.value = 8;
    filter.gain.value = i === 0 ? 3 : i === 1 ? 2 : 1;
    return filter;
  });

  // ── 2. Bass shelf ────────────────────────────────────────────────────────
  const bassFilter = ctx.createBiquadFilter();
  bassFilter.type = "lowshelf";
  bassFilter.frequency.value = 250;
  bassFilter.gain.value = params.bassBoost;

  // ── 3. Presence peak ─────────────────────────────────────────────────────
  const presenceFilter = ctx.createBiquadFilter();
  presenceFilter.type = "peaking";
  presenceFilter.frequency.value = 3500;
  presenceFilter.Q.value = 1.5;
  presenceFilter.gain.value = params.presenceBoost;

  // ── 4. High-pass to remove rumble ─────────────────────────────────────────
  const hpFilter = ctx.createBiquadFilter();
  hpFilter.type = "highpass";
  hpFilter.frequency.value = 80;
  hpFilter.Q.value = 0.7;

  // ── 5. Low-pass ──────────────────────────────────────────────────────────
  const lpFilter = ctx.createBiquadFilter();
  lpFilter.type = "lowpass";
  lpFilter.frequency.value = 8000;
  lpFilter.Q.value = 0.7;

  // ── 6. Dynamics compressor ────────────────────────────────────────────────
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -24;
  compressor.knee.value = 6;
  compressor.ratio.value = params.compressionRatio;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.15;

  // ── Connect chain ─────────────────────────────────────────────────────────
  const allFilters = [hpFilter, bassFilter, ...filters, presenceFilter, lpFilter];
  inputGain.connect(allFilters[0]);
  for (let i = 0; i < allFilters.length - 1; i++) {
    allFilters[i].connect(allFilters[i + 1]);
  }
  allFilters[allFilters.length - 1].connect(compressor);
  compressor.connect(outputGain);

  return { inputGain, outputGain, filters, compressor };
}

/**
 * Apply voice profile to an AudioBuffer and return a transformed AudioBuffer.
 */
export async function applyVoiceProfileToBuffer(
  inputBuffer: AudioBuffer,
  profile: VoiceProfile,
): Promise<AudioBuffer> {
  const { transform } = profile;
  const sampleRate   = inputBuffer.sampleRate;
  const numChannels  = inputBuffer.numberOfChannels;
  const length       = inputBuffer.length;

  // ── Step 1: Offline filter rendering ──────────────────────────────────────
  const offCtx = new OfflineAudioContext(numChannels, length, sampleRate);

  const { inputGain, outputGain } = buildTransformPipeline(
    offCtx as unknown as AudioContext,
    transform,
  );

  const src = offCtx.createBufferSource();
  src.buffer = inputBuffer;
  src.connect(inputGain);
  outputGain.connect(offCtx.destination);
  src.start(0);

  const filteredBuffer = await offCtx.startRendering();

  // ── Step 2: Pitch shift via playback rate resampling ─────────────────────
  const pitchFactor = Math.pow(2, transform.pitchShiftSemitones / 12);
  if (Math.abs(pitchFactor - 1.0) < 0.02) {
    return filteredBuffer;
  }

  const pitchedLength = Math.ceil(length / pitchFactor);
  const pitchedCtx = new OfflineAudioContext(numChannels, pitchedLength, sampleRate);

  const pitchedSrc = pitchedCtx.createBufferSource();
  pitchedSrc.buffer = filteredBuffer;
  pitchedSrc.playbackRate.value = pitchFactor;
  pitchedSrc.connect(pitchedCtx.destination);
  pitchedSrc.start(0);

  return pitchedCtx.startRendering();
}

/**
 * Create a real-time monitoring pipeline for microphone input.
 */
export function createRealtimeMonitor(
  stream: MediaStream,
  profile: VoiceProfile,
  ctx: AudioContext,
): {
  analyserInput:  AnalyserNode;
  analyserOutput: AnalyserNode;
  stop: () => void;
} {
  const micSource = ctx.createMediaStreamSource(stream);

  const analyserInput  = ctx.createAnalyser();
  const analyserOutput = ctx.createAnalyser();
  analyserInput.fftSize  = 2048;
  analyserOutput.fftSize = 2048;

  const { inputGain, outputGain } = buildTransformPipeline(ctx, profile.transform);

  micSource.connect(analyserInput);
  micSource.connect(inputGain);
  outputGain.connect(analyserOutput);

  const stop = () => {
    try {
      micSource.disconnect();
      inputGain.disconnect();
      outputGain.disconnect();
    } catch (_) { /* already disconnected */ }
  };

  return { analyserInput, analyserOutput, stop };
}

/**
 * Convert semitones offset to human-readable pitch label.
 */
export function semitonesToLabel(semitones: number): string {
  const abs = Math.abs(semitones);
  const dir = semitones > 0 ? "↑" : semitones < 0 ? "↓" : "—";
  if (abs < 0.5) return "Neutro";
  return `${dir} ${abs.toFixed(1)} st`;
}

/**
 * Encode an AudioBuffer to WAV Blob (for download/storage).
 */
export function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate  = buffer.sampleRate;
  const length      = buffer.length;
  const dataLength  = length * numChannels * 2;
  const arrayBuffer = new ArrayBuffer(44 + dataLength);
  const view        = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}
