import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import LocalAIManager from "@/components/LocalAIManager";
import { DEFAULT_LOCAL_MODEL } from "@/lib/localAIModels";

const mocks = vi.hoisted(() => ({ create: vi.fn(), persist: vi.fn(), unload: vi.fn(), record: vi.fn(), select: vi.fn(), cached: false, downloads: [] as unknown[] }));
vi.mock("@/lib/localAIConsent", () => ({ hasLocalAIConsent: () => true, setLocalAIConsent: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/hooks/useLocalAIAccount", () => ({ useLocalAIAccount: () => ({ ready: true, selected: null, downloads: mocks.downloads, recordDownload: mocks.record, select: mocks.select }) }));
vi.mock("@/lib/localAIStorage", () => ({ requestLocalAIPersistence: mocks.persist, findDownloadedModels: async () => new Set(mocks.cached ? [DEFAULT_LOCAL_MODEL] : []) }));
vi.mock("@mlc-ai/web-llm", () => ({ CreateMLCEngine: mocks.create, modelLibURLPrefix: "https://libs/", modelVersion: "v1" }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: {
  getSession: async () => ({ data: { session: { user: { id: "account-a" } } } }),
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
} } }));

beforeEach(() => {
  vi.clearAllMocks(); mocks.cached = false;
  mocks.persist.mockResolvedValue(true);
  Object.defineProperty(navigator, "gpu", { configurable: true, value: { requestAdapter: async () => ({}) } });
  mocks.create.mockImplementation(async () => { mocks.cached = true; return { unload: mocks.unload }; });
  mocks.unload.mockResolvedValue(undefined);
});
afterEach(cleanup);

describe("AI Locale: percorso download e chiusura", () => {
  it("richiede persistenza e registra solo un download verificato dopo l’avvio", async () => {
    render(<LocalAIManager />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Scarica e Avvia Llama 3.2 1B" })).toBeVisible());
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
    fireEvent.click(screen.getByRole("button", { name: "Scarica e Avvia Llama 3.2 1B" }));
    await waitFor(() => expect(mocks.record).toHaveBeenCalledWith(DEFAULT_LOCAL_MODEL));
    expect(mocks.persist).toHaveBeenCalled();
    expect(mocks.create.mock.calls[0][1].appConfig.useIndexedDBCache).toBe(false);
  });
  it("chiudere il modello libera la memoria ma conserva il download", async () => {
    render(<LocalAIManager />);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
    fireEvent.click(screen.getByRole("button", { name: "Scarica e Avvia Llama 3.2 1B" }));
    await waitFor(() => expect(screen.getByTitle("Chiudi modello (conserva il download)")).toBeVisible());
    fireEvent.click(screen.getByTitle("Chiudi modello (conserva il download)"));
    await waitFor(() => expect(mocks.unload).toHaveBeenCalled());
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Avvia Chat con Llama 3.2 1B" }).length).toBeGreaterThan(0));
    expect(mocks.cached).toBe(true);
  });
  it("un download fallito non viene registrato nell’account", async () => {
    mocks.create.mockRejectedValue(new Error("Download interrotto"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<LocalAIManager />);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
    fireEvent.click(screen.getByRole("button", { name: "Scarica e Avvia Llama 3.2 1B" }));
    await waitFor(() => expect(screen.getByText("Download interrotto")).toBeVisible());
    expect(mocks.record).not.toHaveBeenCalled();
    log.mockRestore();
  });
  it("detta nel campo senza aprire un secondo flusso del microfono", async () => {
    let recognition: any;
    class FakeSpeechRecognition {
      continuous = false;
      interimResults = true;
      maxAlternatives = 1;
      lang = "it-IT";
      onresult: any;
      onstart: any;
      onend: any;
      onerror: any;
      onaudiostart: any;
      onaudioend: any;
      start = vi.fn(() => this.onstart?.());
      stop = vi.fn(() => this.onend?.());
      abort = vi.fn();
      constructor() { recognition = this; }
    }
    vi.stubGlobal("SpeechRecognition", FakeSpeechRecognition);
    const getUserMedia = vi.fn();
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });

    render(<LocalAIManager />);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
    fireEvent.click(screen.getByRole("button", { name: "Scarica e Avvia Llama 3.2 1B" }));
    const mic = await screen.findByRole("button", { name: "Detta un messaggio" });
    fireEvent.click(mic);
    expect(recognition.start).toHaveBeenCalledOnce();
    expect(getUserMedia).not.toHaveBeenCalled();

    const result = Object.assign([{ transcript: "Ciao gemello", confidence: 1 }], { isFinal: true });
    act(() => recognition.onresult({ resultIndex: 0, results: [result] }));
    await waitFor(() => expect((screen.getByPlaceholderText("Scrivi o parla...") as HTMLTextAreaElement).value).toBe("Ciao gemello"));
    expect(recognition.stop).toHaveBeenCalled();
    expect(getUserMedia).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});