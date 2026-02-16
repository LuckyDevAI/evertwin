import { pipeline } from "@huggingface/transformers";

let sttPipeline: any = null;
let loading = false;

export async function loadSTT() {
  if (sttPipeline) return sttPipeline;
  if (loading) {
    // Wait for existing load
    while (loading) await new Promise((r) => setTimeout(r, 100));
    return sttPipeline;
  }

  loading = true;
  try {
    const cfg = (await import("../config/voice-config.json")).default;
    const model = cfg.models.speechToText;

    sttPipeline = await pipeline(
      "automatic-speech-recognition",
      model.modelId,
      {
        dtype: "q8",
        device: "wasm",
      }
    );

    return sttPipeline;
  } finally {
    loading = false;
  }
}

export async function transcribeAudio(audioData: Float32Array): Promise<string> {
  const pipe = await loadSTT();
  const result = await pipe(audioData, {
    language: "italian",
    task: "transcribe",
  });
  return result.text?.trim() ?? "";
}

export function isSTTLoaded(): boolean {
  return sttPipeline !== null;
}
