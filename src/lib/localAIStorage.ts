import { AVAILABLE_MODELS, modelAppConfig } from "./localAIModels";

/** Read only: never fetch missing artifacts or mistake a partial download for a complete one. */
export async function findDownloadedModels(): Promise<Set<string>> {
  const found = new Set<string>();
  if (typeof caches === "undefined") return found;
  const webllm = await import("@mlc-ai/web-llm");
  const modelCache = await caches.open("webllm/model");
  const configCache = await caches.open("webllm/config");
  const wasmCache = await caches.open("webllm/wasm");
  await Promise.all(AVAILABLE_MODELS.map(async model => {
    try {
      const config = modelAppConfig(model.id, webllm.modelLibURLPrefix, webllm.modelVersion);
      const base = model.custom?.model + "/resolve/main/";
      const configResponse = await configCache.match(base + "mlc-chat-config.json");
      if (!configResponse) return;
      const chatConfig = await configResponse.json();
      const files: unknown = chatConfig.tokenizer_files;
      if (!Array.isArray(files)) return;
      const tokenizer = files.includes("tokenizer.json") ? "tokenizer.json" : files.includes("tokenizer.model") ? "tokenizer.model" : null;
      const wasmUrl = config.model_list[0]?.model_lib;
      if (!tokenizer || !wasmUrl || !await modelCache.match(base + tokenizer) || !await wasmCache.match(wasmUrl)) return;
      // WebLLM checks the manifest AND every weight shard, not merely a cache name.
      if (await webllm.hasModelInCache(model.id, config)) found.add(model.id);
    } catch { /* Missing, corrupt or unavailable cache: do not claim a download. */ }
  }));
  return found;
}

export async function requestLocalAIPersistence(): Promise<boolean> {
  try {
    if (!navigator.storage) return false;
    if (await navigator.storage.persisted?.()) return true;
    return await navigator.storage.persist?.() ?? false;
  } catch { return false; }
}