import type { AppConfig } from "@mlc-ai/web-llm";

export interface ModelInfo {
  id: string;
  name: string;
  sizeMB: number;
  description: string;
}

interface CustomModelConfig {
  model: string;
  model_lib: string;
}

export const AVAILABLE_MODELS: (ModelInfo & { custom?: CustomModelConfig })[] = [
  {
    id: "SmolLM2-360M-Instruct-q4f16_1-MLC",
    name: "SmolLM2 360M",
    sizeMB: 200,
    description: "HuggingFace ultra-compatto, si scarica in pochi secondi: ideale per connessioni lente",
    custom: {
      model: "https://huggingface.co/mlc-ai/SmolLM2-360M-Instruct-q4f16_1-MLC",
      model_lib: "__USE_WEBLLM_PREFIX__/SmolLM2-360M-Instruct-q4f16_1-ctx4k_cs1k-webgpu.wasm",
    },
  },
  {
    id: "Llama-3.2-1B-Instruct-q4f16_1-MLC",
    name: "Llama 3.2 1B",
    sizeMB: 700,
    description: "Modello Meta compatto, ottime capacità di ragionamento",
    custom: {
      model: "https://huggingface.co/mlc-ai/Llama-3.2-1B-Instruct-q4f16_1-MLC",
      model_lib: "__USE_WEBLLM_PREFIX__/Llama-3.2-1B-Instruct-q4f16_1-ctx4k_cs1k-webgpu.wasm",
    },
  },
  {
    id: "DeepSeek-R1-Distill-Qwen-1.5B-q4f16_1-MLC",
    name: "DeepSeek R1 1.5B",
    sizeMB: 1100,
    description: "Ragionamento chain-of-thought, mostra il processo di pensiero",
    custom: {
      model: "https://huggingface.co/mlc-ai/DeepSeek-R1-Distill-Qwen-1.5B-q4f16_1-MLC",
      model_lib: "__USE_WEBLLM_PREFIX__/DeepSeek-R1-Distill-Qwen-1.5B-q4f16_1-ctx4k_cs1k-webgpu.wasm",
    },
  },
  {
    id: "gemma-2-2b-it-q4f16_1-MLC",
    name: "Gemma 2 2B",
    sizeMB: 1400,
    description: "Google Gemma 2, ottimo nella comprensione e scrittura in italiano",
    custom: {
      model: "https://huggingface.co/mlc-ai/gemma-2-2b-it-q4f16_1-MLC",
      model_lib: "__USE_WEBLLM_PREFIX__/gemma-2-2b-it-q4f16_1-ctx4k_cs1k-webgpu.wasm",
    },
  },
  {
    id: "Llama-3.2-3B-Instruct-q4f16_1-MLC",
    name: "Llama 3.2 3B",
    sizeMB: 1800,
    description: "Meta, più preciso e sintetico dell'1B restando sotto i 2 GB",
    custom: {
      model: "https://huggingface.co/mlc-ai/Llama-3.2-3B-Instruct-q4f16_1-MLC",
      model_lib: "__USE_WEBLLM_PREFIX__/Llama-3.2-3B-Instruct-q4f16_1-ctx4k_cs1k-webgpu.wasm",
    },
  },
  {
    id: "Phi-3.5-mini-instruct-q4f16_1-MLC",
    name: "Phi-3.5 Mini",
    sizeMB: 2200,
    description: "Microsoft Phi-3.5 Mini, ottimo bilanciamento qualità/dimensione",
    custom: {
      model: "https://huggingface.co/mlc-ai/Phi-3.5-mini-instruct-q4f16_1-MLC",
      model_lib: "__USE_WEBLLM_PREFIX__/Phi-3.5-mini-instruct-q4f16_1-ctx4k_cs1k-webgpu.wasm",
    },
  },
];

export const DEFAULT_LOCAL_MODEL = "Llama-3.2-1B-Instruct-q4f16_1-MLC";
export function modelSize(model: ModelInfo): string {
  return model.sizeMB < 1000 ? `~${model.sizeMB} MB` : `~${model.sizeMB / 1000} GB`;
}
export function modelAppConfig(id: string, prefix: string, version: string): AppConfig {
  const info = AVAILABLE_MODELS.find(model => model.id === id);
  if (!info?.custom) throw new Error("Modello non disponibile");
  return { useIndexedDBCache: false, model_list: [{
    model_id: id, model: info.custom.model,
    model_lib: info.custom.model_lib.replace("__USE_WEBLLM_PREFIX__/", prefix + version + "/"),
  }] };
}
