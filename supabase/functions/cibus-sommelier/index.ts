// Scheda Sommelier per vini e alcolici scansionati in Cibus.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { hasActiveSubscription, subscriptionRequiredResponse } from "../_shared/entitlement.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["tipo", "uvaggio", "denominazione", "regione", "profilo", "abbinamenti", "temperatura", "bicchiere", "nota"],
  properties: {
    tipo: { type: "string" },
    uvaggio: { type: "string" },
    denominazione: { type: "string" },
    regione: { type: "string" },
    profilo: { type: "string" },
    abbinamenti: { type: "array", items: { type: "string" } },
    temperatura: { type: "string" },
    bicchiere: { type: "string" },
    nota: { type: "string" },
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json({ error: "Accesso richiesto" }, 401);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
  const { data: u, error: aErr } = await sb.auth.getUser(auth.slice(7));
  if (aErr || !u?.user) return json({ error: "Accesso richiesto" }, 401);

    if (!(await hasActiveSubscription(u.user.id))) return subscriptionRequiredResponse(corsHeaders);

  const key = Deno.env.get("LOVABLE_API_KEY");
  if (!key) return json({ error: "Servizio non configurato" }, 500);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Richiesta non valida" }, 400); }
  const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
  const name = clip(body.name, 200);
  if (!name) return json({ error: "Nome mancante" }, 400);
  const info = `Nome: ${name}\nCantina/marca: ${clip(body.brand, 120)}\nCategorie: ${clip(body.categories, 400)}\nGradazione: ${clip(body.alcohol, 20)}\nOrigine: ${clip(body.origin, 200)}`;

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-3-flash-preview",
      stream: true,
      response_format: { type: "json_schema", json_schema: { name: "sommelier", strict: true, schema: SCHEMA } },
      messages: [
        {
          role: "system",
          content:
            "Sei il sommelier del gemello digitale. Rispondi in italiano con una scheda sintetica su un vino o bevanda alcolica. Se un dato non è certo scrivi 'Non indicato' invece di inventare. Abbinamenti: 3-5 voci brevi. Temperatura in gradi C. 'nota': una frase che inviti al consumo responsabile. Nessun consiglio medico.",
        },
        { role: "user", content: info },
      ],
    }),
  });

  if (!res.ok || !res.body) {
    const status = res.status === 429 || res.status === 402 || res.status === 403 ? res.status : 502;
    const msg = res.status === 429 ? "Troppe richieste, riprova tra poco." : res.status === 402 ? "Crediti AI esauriti." : "Sommelier non disponibile.";
    return json({ error: msg }, status);
  }

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "", out = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() || "";
    for (const l of lines) {
      const t = l.trim();
      if (!t.startsWith("data:")) continue;
      const d = t.slice(5).trim();
      if (d === "[DONE]") continue;
      try { out += JSON.parse(d).choices?.[0]?.delta?.content || ""; } catch { /* parziale */ }
    }
  }
  try {
    return json({ sheet: JSON.parse(out) });
  } catch {
    return json({ error: "Risposta non valida dal sommelier." }, 502);
  }
});
