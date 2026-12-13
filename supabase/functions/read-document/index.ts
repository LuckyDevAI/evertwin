import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { hasActiveSubscription, subscriptionRequiredResponse } from "../_shared/entitlement.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const LABELS: Record<string, string> = {
  patente: "patente di guida italiana",
  carta_identita: "carta d'identità italiana",
  codice_fiscale: "tessera sanitaria / codice fiscale italiano",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Auth required" }, 401);

    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: u, error: aErr } = await sb.auth.getUser(authHeader.replace("Bearer ", ""));
    if (aErr || !u?.user) return json({ error: "Invalid token" }, 401);

    if (!(await hasActiveSubscription(u.user.id))) return subscriptionRequiredResponse(corsHeaders);

    const { imageDataUrl, tipo } = await req.json();
    if (typeof imageDataUrl !== "string" || !imageDataUrl.startsWith("data:image/")) {
      return json({ error: "Immagine non valida" }, 400);
    }
    if (imageDataUrl.length > 8_000_000) return json({ error: "Immagine troppo grande" }, 400);

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) return json({ error: "AI non configurata" }, 500);

    const label = LABELS[tipo as string] ?? "documento di identità";

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
        "X-Lovable-AIG-SDK": "fetch",
      },
      body: JSON.stringify({
        model: "google/gemini-3.8-flash",
        messages: [
          {
            role: "system",
            content:
              "Estrai i dati dai documenti d'identità. Rispondi SOLO con JSON valido, senza testo extra, con le chiavi: nome, dataScadenza (YYYY-MM-DD), numeroDocumento, codiceFiscale. Usa null quando il dato non è leggibile.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: `Estrai i dati da questa ${label}.` },
              { type: "image_url", image_url: { url: imageDataUrl } },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error("AI gateway error", res.status, detail.slice(0, 500));
      if (res.status === 429) return json({ error: "Troppe richieste, riprova tra poco." }, 429);
      if (res.status === 402) return json({ error: "Crediti AI esauriti." }, 402);
      return json({ error: "Lettura documento non riuscita." }, 502);
    }

    const data = await res.json();
    const raw: string = data?.choices?.[0]?.message?.content ?? "";
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return json({ error: "Nessun dato leggibile nel documento." }, 422);

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(match[0]);
    } catch {
      return json({ error: "Nessun dato leggibile nel documento." }, 422);
    }

    const clean = (v: unknown) =>
      typeof v === "string" && v.trim() && v.trim().toLowerCase() !== "null" ? v.trim() : undefined;

    return json({
      dati: {
        nome: clean(parsed.nome),
        dataScadenza: clean(parsed.dataScadenza),
        numeroDocumento: clean(parsed.numeroDocumento),
        codiceFiscale: clean(parsed.codiceFiscale),
      },
    });
  } catch (err) {
    console.error("read-document error", err);
    return json({ error: "Errore interno" }, 500);
  }
});
