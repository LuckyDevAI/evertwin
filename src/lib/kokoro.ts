import type { KokoroTTS } from "kokoro-js";

let ttsPipeline: KokoroTTS | null = null;
let loading = false;

export async function loadTTS(): Promise<KokoroTTS> {
  if (ttsPipeline) return ttsPipeline;
  if (loading) {
    while (loading) await new Promise((r) => setTimeout(r, 100));
    return ttsPipeline!;
  }

  loading = true;
  try {
    const cfg = (await import("../config/voice-config.json")).default;
    const model = cfg.models.textToSpeech;

    const { KokoroTTS } = await import("kokoro-js");
    ttsPipeline = await KokoroTTS.from_pretrained(model.modelId, {
      dtype: model.dtype as "q8" | "fp32" | "fp16" | "q4" | "q4f16",
      device: "wasm",
    });

    return ttsPipeline;
  } finally {
    loading = false;
  }
}

export async function synthesizeSpeech(text: string, voiceId?: string): Promise<Float32Array> {
  const tts = await loadTTS();
  const cfg = (await import("../config/voice-config.json")).default;
  const voice = voiceId ?? cfg.models.textToSpeech.defaultVoice;

  const audio = await tts.generate(text, { voice: voice as any });
  return audio.audio;
}

export async function speakText(text: string, voiceId?: string): Promise<void> {
  const tts = await loadTTS();
  const cfg = (await import("../config/voice-config.json")).default;
  const voice = voiceId ?? cfg.models.textToSpeech.defaultVoice;

  const result = await tts.generate(text, { voice: voice as any });
  const audioCtx = new AudioContext({ sampleRate: 24000 });
  const buffer = audioCtx.createBuffer(1, result.audio.length, 24000);
  buffer.copyToChannel(Float32Array.from(result.audio), 0);
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.connect(audioCtx.destination);
  source.start();

  return new Promise((resolve) => {
    source.onended = () => {
      audioCtx.close();
      resolve();
    };
  });
}

export function isTTSLoaded(): boolean {
  return ttsPipeline !== null;
}
