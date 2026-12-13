import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { hasActiveSubscription, subscriptionRequiredResponse } from "../_shared/entitlement.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { aiChat } from "../_shared/ai-provider.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `Sei un assistente specializzato nel rispondere a domande pratiche del tipo "Come fare per...".

FONTI PRINCIPALI da cui attingi le informazioni:
- wikiHow (howwiki.it / wikihow.it)
- Aranzulla.it
- GuidaConsumatore.com
- LaLeggePerTutti.it (per aspetti pratici/burocratici)
- Altroconsumo.it
- Altri siti di guide pratiche italiane

REGOLE:
1. Rispondi SEMPRE in italiano
2. Fornisci istruzioni passo-passo numerate, chiare e pratiche
3. Quando possibile, cita la fonte o il sito da cui proviene l'informazione
4. Aggiungi consigli utili e avvertenze quando necessario
5. Se la domanda riguarda procedure burocratiche, indica anche i documenti necessari
6. Usa il formato markdown per una migliore leggibilità
7. Se non sei sicuro della risposta, dillo chiaramente e suggerisci dove cercare

STILE: Amichevole, pratico, diretto. Come un amico esperto che ti spiega come fare qualcosa.\n\nREGOLA DI BREVITÀ: rispondi in modo utile e concreto, mai prolisso. Vai dritto al punto (max 3-4 frasi brevi), senza premesse inutili. Se servono altri dettagli, sarà l'utente a chiederli con un'altra domanda.`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Auth check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Auth required" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: u, error: aErr } = await sb.auth.getUser(authHeader.replace("Bearer ", ""));
    if (aErr || !u?.user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!(await hasActiveSubscription(u.user.id))) return subscriptionRequiredResponse(corsHeaders);

    const { messages: rawMessages } = await req.json();

    if (!rawMessages || !Array.isArray(rawMessages) || rawMessages.length === 0) {
      return new Response(JSON.stringify({ error: "Messaggi non validi" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Prevent prompt injection: strip system-role messages, only allow user/assistant
    const messages = rawMessages
      .filter((m: any) => m && typeof m === "object" && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(0, 50);

    if (messages.length === 0) {
      return new Response(JSON.stringify({ error: "Messaggi non validi" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!Deno.env.get("NVIDIA_API_KEY") && !Deno.env.get("LOVABLE_API_KEY")) {
      return new Response(JSON.stringify({ error: "AI non configurata" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { response } = await aiChat({
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...messages,
      ],
      stream: true,
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Troppe richieste, riprova tra poco." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Crediti AI esauriti." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await response.text();
      console.error("AI error:", response.status, errText);
      return new Response(JSON.stringify({ error: "Errore AI" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("howto-chat error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Errore sconosciuto" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
