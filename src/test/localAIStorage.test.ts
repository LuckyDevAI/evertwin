import { beforeEach, describe, expect, it, vi } from "vitest";
import { AVAILABLE_MODELS, DEFAULT_LOCAL_MODEL, modelAppConfig } from "@/lib/localAIModels";
import { findDownloadedModels, requestLocalAIPersistence } from "@/lib/localAIStorage";

const { hasModelInCache } = vi.hoisted(() => ({ hasModelInCache: vi.fn() }));
vi.mock("@mlc-ai/web-llm", () => ({ modelLibURLPrefix: "https://libs/", modelVersion: "v1", hasModelInCache }));
const entries = new Map<string, unknown>();
const model = AVAILABLE_MODELS[0];
const base = model.custom?.model + "/resolve/main/";
const wasm = modelAppConfig(model.id, "https://libs/", "v1").model_list[0]?.model_lib;
function completeFiles() {
  entries.set(base + "mlc-chat-config.json", { tokenizer_files: ["tokenizer.json"] });
  entries.set(base + "tokenizer.json", {});
  if (wasm) entries.set(wasm, {});
}
beforeEach(() => {
  entries.clear(); vi.clearAllMocks();
  vi.stubGlobal("caches", { open: async () => ({ match: async (url: string) => entries.has(url) ? { json: async () => entries.get(url) } : undefined }) });
  hasModelInCache.mockResolvedValue(true);
});
describe("AI Locale: archivio sul dispositivo", () => {
  it("riconosce un modello solo quando pesi e file per l’avvio offline sono presenti", async () => {
    completeFiles();
    expect([...(await findDownloadedModels())]).toEqual([model.id]);
  });
  it("non segna un download interrotto come scaricato", async () => {
    completeFiles(); hasModelInCache.mockResolvedValue(false);
    expect((await findDownloadedModels()).size).toBe(0);
  });
  it("non usa vecchi indicatori se la cache è stata cancellata", async () => {
    completeFiles(); expect((await findDownloadedModels()).has(model.id)).toBe(true);
    entries.clear(); expect((await findDownloadedModels()).has(model.id)).toBe(false);
  });
  it("non promette avvio offline se manca il tokenizer", async () => {
    completeFiles(); entries.delete(base + "tokenizer.json");
    expect((await findDownloadedModels()).has(model.id)).toBe(false);
  });
  it("richiede la protezione dello spazio senza fallire quando è negata", async () => {
    const persist = vi.fn().mockResolvedValue(false);
    Object.defineProperty(navigator, "storage", { configurable: true, value: { persisted: async () => false, persist } });
    expect(await requestLocalAIPersistence()).toBe(false); expect(persist).toHaveBeenCalledOnce();
  });
  it("non richiede di nuovo una protezione già concessa", async () => {
    const persist = vi.fn();
    Object.defineProperty(navigator, "storage", { configurable: true, value: { persisted: async () => true, persist } });
    expect(await requestLocalAIPersistence()).toBe(true); expect(persist).not.toHaveBeenCalled();
  });
  it("mantiene l’ordine crescente per dimensione e Llama 1B come scelta iniziale", () => {
    expect(AVAILABLE_MODELS.map(m => m.sizeMB)).toEqual([200, 700, 1100, 1400, 1800, 2200]);
    expect(DEFAULT_LOCAL_MODEL).toBe("Llama-3.2-1B-Instruct-q4f16_1-MLC");
  });
});