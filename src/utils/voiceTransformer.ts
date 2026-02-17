/**
 * Voice Transformer — Web Audio API based pitch/formant/EQ processing
 * No external APIs required.
 */

import type { VoiceTransform } from "./voiceAnalyzer";

export function semitonesToLabel(semitones: number): string {
  if (semitones === 0) return "0 st";
  const sign = semitones > 0 ? "+" : "";
  return `${sign}${semitones} st`;
}

/**
 * Apply voice transformation to an AudioBuffer and return a new AudioBuffer.
 */
export async function transformAudio(
  inputBuffer: AudioBuffer,
  transform: VoiceTransform
): Promise<AudioBuffer> {
  const sampleRate = inputBuffer.sampleRate;
  const channelData = inputBuffer.getChannelData(0);

  // Calculate new length based on rate
  const newLength = Math.round(channelData.length / transform.rate);

  const offlineCtx = new OfflineAudioContext(1, newLength, sampleRate);

  // Source
  const source = offlineCtx.createBufferSource();
  source.buffer = inputBuffer;

  // Pitch shift via detune (cents = semitones * 100)
  source.detune.value = transform.pitchShiftSemitones * 100;
  source.playbackRate.value = transform.rate;

  // Bass boost filter
  let lastNode: AudioNode = source;

  if (transform.bassBoost !== 0) {
    const bassFilter = offlineCtx.createBiquadFilter();
    bassFilter.type = "lowshelf";
    bassFilter.frequency.value = 200;
    bassFilter.gain.value = transform.bassBoost;
    lastNode.connect(bassFilter);
    lastNode = bassFilter;
  }

  // Presence boost
  if (transform.presenceBoost !== 0) {
    const presFilter = offlineCtx.createBiquadFilter();
    presFilter.type = "peaking";
    presFilter.frequency.value = 3000;
    presFilter.Q.value = 1.5;
    presFilter.gain.value = transform.presenceBoost;
    lastNode.connect(presFilter);
    lastNode = presFilter;
  }

  // Compressor
  if (transform.compressionRatio > 1) {
    const comp = offlineCtx.createDynamicsCompressor();
    comp.threshold.value = -24;
    comp.knee.value = 12;
    comp.ratio.value = transform.compressionRatio;
    comp.attack.value = 0.003;
    comp.release.value = 0.15;
    lastNode.connect(comp);
    lastNode = comp;
  }

  lastNode.connect(offlineCtx.destination);
  source.start();

  return offlineCtx.startRendering();
}

/**
 * Convert AudioBuffer to WAV Blob for download.
 */
export function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = 1;
  const sampleRate = buffer.sampleRate;
  const data = buffer.getChannelData(0);
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = data.length * (bitsPerSample / 8);
  const headerSize = 44;

  const arrayBuffer = new ArrayBuffer(headerSize + dataSize);
  const view = new DataView(arrayBuffer);

  // RIFF header
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, "WAVE");

  // fmt chunk
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  // data chunk
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < data.length; i++) {
    const sample = Math.max(-1, Math.min(1, data[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Play an AudioBuffer through speakers and return a Promise that resolves when done.
 */
export function playAudioBuffer(buffer: AudioBuffer): Promise<void> {
  return new Promise((resolve) => {
    const ctx = new AudioContext({ sampleRate: buffer.sampleRate });
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => {
      ctx.close();
      resolve();
    };
    source.start();
  });
}
