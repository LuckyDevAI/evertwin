import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const HF_ENDPOINT = "https://router.huggingface.co/v1/chat/completions";
const HF_MODEL = "Qwen/Qwen3-235B-A22B-Instruct-2507:novita";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Metodo non consentito" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Accesso richiesto" }, 401);

  const backendUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!backendUrl || !anonKey) return json({ error: "Backend non configurato" }, 500);

  const backend = createClient(backendUrl, anonKey);
  const { data, error } = await backend.auth.getUser(authHeader.slice(7));
  if (error || !data.user) return json({ error: "Sessione non valida" }, 401);

  const hfToken = Deno.env.get("HF_TOKEN");
  if (!hfToken) return json({ error: "HF_TOKEN non configurato" }, 500);

  const body = await req.json().catch(() => ({}));
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) return json({ error: "Testo della prova mancante" }, 400);
  if (prompt.length > 2000) return json({ error: "Testo troppo lungo (massimo 2000 caratteri)" }, 400);

  let upstream: Response;
  try {
    upstream = await fetch(HF_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hfToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: HF_MODEL,
        messages: [{ role: "user", content: prompt }],
      }),
    });
  } catch {
    return json({ error: "Hugging Face non raggiungibile" }, 502);
  }

  const payload = await upstream.json().catch(() => null);
  if (!upstream.ok) {
    const safeMessage = payload?.error?.message ?? payload?.error ?? "Richiesta Qwen non riuscita";
    const status = [401, 402, 403, 404, 429].includes(upstream.status) ? upstream.status : 502;
    return json({ error: String(safeMessage), providerStatus: upstream.status }, status);
  }

  const answer = payload?.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) {
    return json({ error: "Qwen non ha restituito una risposta" }, 502);
  }

  return json({
    answer,
    model: payload?.model ?? HF_MODEL,
    usage: payload?.usage ?? null,
  });
});