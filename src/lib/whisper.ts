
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

    const { pipeline } = await import("@huggingface/transformers");
    sttPipeline = await pipeline(
      "automatic-speech-recognition",
      model.modelId,
      {
        dtype: "q8",
        device: "wasm",
      }
    );

    return sttPipeline;
  } catch (err) {
    console.error("STT model load failed:", err);
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIOS) {
      throw new Error("Il modello di trascrizione vocale non è supportato su questo dispositivo. Usa il microfono di sistema per la dettatura.");
    }
    throw err;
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
