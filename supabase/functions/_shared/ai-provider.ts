// Provider AI condiviso per tutti gli assistenti.
//
// Priorità: NVIDIA NIM (gratuito, se NVIDIA_API_KEY è configurata),
// con fallback automatico su Lovable AI Gateway in caso di errore.
// Entrambi gli endpoint sono OpenAI-compatible, quindi la risposta
// (streaming SSE o JSON) ha lo stesso formato.

const NVIDIA_ENDPOINT = "https://integrate.api.nvidia.com/v1/chat/completions";
const LOVABLE_ENDPOINT = "https://ai.gateway.lovable.dev/v1/chat/completions";

export const NVIDIA_MODEL = "nvidia/llama-3.1-nemotron-70b-instruct";
export const FALLBACK_MODEL = "google/gemini-3-flash-preview";

// Se un modello viene dismesso dal fornitore, si passa automaticamente al successivo.
const NVIDIA_MODELS = [NVIDIA_MODEL, "meta/llama-3.3-70b-instruct"];
const LOVABLE_MODELS = [FALLBACK_MODEL, "google/gemini-2.5-flash"];

export interface AiChatOptions {
  messages: Array<{ role: string; content: string }>;
  stream?: boolean;
  temperature?: number;
  maxTokens?: number;
}

export interface AiChatResult {
  response: Response;
  provider: "nvidia" | "lovable";
}

/**
 * Esegue una chat completion usando NVIDIA quando disponibile,
 * altrimenti (o in caso di errore) il gateway Lovable.
 */
export async function aiChat(opts: AiChatOptions): Promise<AiChatResult> {
  const { messages, stream = true, temperature = 0.7, maxTokens } = opts;
  const nvidiaKey = Deno.env.get("NVIDIA_API_KEY");
  const lovableKey = Deno.env.get("LOVABLE_API_KEY");

  if (nvidiaKey) {
    for (const model of NVIDIA_MODELS) {
      try {
        const res = await fetch(NVIDIA_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${nvidiaKey}`,
            "Content-Type": "application/json",
            Accept: stream ? "text/event-stream" : "application/json",
          },
          body: JSON.stringify({
            model,
            messages,
            stream,
            temperature,
            ...(maxTokens ? { max_tokens: maxTokens } : {}),
          }),
        });

        if (res.ok) return { response: res, provider: "nvidia" };

        const detail = await res.text().catch(() => "");
        console.error("NVIDIA error:", model, res.status, detail.slice(0, 300));
      } catch (e) {
        console.error("NVIDIA network error:", model, String(e).slice(0, 200));
      }
    }
  }

  if (!lovableKey) {
    throw new Error("Nessun provider AI configurato");
  }

  let lastResponse: Response | null = null;
  for (const model of LOVABLE_MODELS) {
    const res = await fetch(LOVABLE_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model, messages, stream }),
    });

    if (res.ok) return { response: res, provider: "lovable" };

    // 429/402 sono limiti di utilizzo: inutile provare un altro modello.
    if (res.status === 429 || res.status === 402) return { response: res, provider: "lovable" };

    const detail = await res.clone().text().catch(() => "");
    console.error("Lovable AI error:", model, res.status, detail.slice(0, 300));
    lastResponse = res;
  }

  return { response: lastResponse!, provider: "lovable" };
}
