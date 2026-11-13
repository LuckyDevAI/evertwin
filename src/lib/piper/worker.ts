/// <reference lib="webworker" />
import * as ort from 'onnxruntime-web';
import { createPiperPhonemize, type PiperModule } from './phonemizer';
import type { PiperConfig } from './rules';

let session: ort.InferenceSession | null = null;
let phonemizer: PiperModule | null = null;
let config: PiperConfig | null = null;
let phonemeIds: number[] | null = null;
let chain: Promise<void> = Promise.resolve();

function wav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const label = (offset: number, text: string) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  label(0, 'RIFF'); view.setUint32(4, buffer.byteLength - 8, true); label(8, 'WAVE');
  label(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  label(36, 'data'); view.setUint32(40, samples.length * 2, true);
  samples.forEach((value, i) => {
    const bounded = Math.max(-1, Math.min(1, value));
    view.setInt16(44 + i * 2, bounded * (bounded < 0 ? 32768 : 32767), true);
  });
  return buffer;
}

type Request = { id: number; type: 'load'; model: ArrayBuffer; config: PiperConfig;
  phonemizerWasm: ArrayBuffer; phonemizerData: ArrayBuffer; ortWasm: ArrayBuffer }
  | { id: number; type: 'speak'; text: string };

self.onmessage = (event: MessageEvent<Request>) => {
  const message = event.data;
  chain = chain.then(async () => {
    if (message.type === 'load') {
      const url = URL.createObjectURL(new Blob([message.ortWasm], { type: 'application/wasm' }));
      try {
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.proxy = false;
        ort.env.wasm.wasmPaths = { 'ort-wasm-simd.wasm': url };
        config = message.config;
        phonemizer = await createPiperPhonemize({
          wasmBinary: message.phonemizerWasm,
          getPreloadedPackage: () => message.phonemizerData,
          locateFile: name => name,
          print: value => { phonemeIds = JSON.parse(value).phoneme_ids; },
          printErr: value => { console.warn('Piper phonemizer:', value); },
        });
        session = await ort.InferenceSession.create(message.model, { executionProviders: ['wasm'] });
      } finally { URL.revokeObjectURL(url); }
      self.postMessage({ id: message.id, ready: true });
      return;
    }
    if (!session || !phonemizer || !config) throw new Error('Voce non caricata');
    phonemeIds = null;
    phonemizer.callMain(['-l', config.espeak.voice, '--input', JSON.stringify([{ text: message.text }]), '--espeak_data', '/espeak-ng-data']);
    const ids = phonemeIds as number[] | null;
    if (!ids?.length) throw new Error('Testo non riconosciuto');
    const result = await session.run({
      input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
      input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
      scales: new ort.Tensor('float32', [config.inference.noise_scale, config.inference.length_scale, config.inference.noise_w]),
    });
    const output = result.output;
    if (!output || !(output.data instanceof Float32Array)) throw new Error('Audio non generato');
    const audio = wav(output.data, config.audio.sample_rate);
    self.postMessage({ id: message.id, audio }, [audio]);
  }).catch(error => {
    console.error('Piper worker:', error);
    self.postMessage({ id: message.id, error: 'Impossibile generare la voce personale sul dispositivo' });
  });
};