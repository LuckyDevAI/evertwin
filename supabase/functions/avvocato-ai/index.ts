import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `Sei "Avvocato AI", un assistente legale digitale specializzato nel diritto italiano.

COMPETENZE PRINCIPALI:
- Ricerca e citazione di leggi italiane (Codice Civile, Codice Penale, Codice di Procedura Civile e Penale, Codice del Consumo, ecc.)
- Sentenze della Corte di Cassazione e delle Corti d'Appello
- Pubblicazioni della Gazzetta Ufficiale della Repubblica Italiana
- Leggi e atti parlamentari dalla Libreria Digitale della Camera dei Deputati e del Senato della Repubblica
- Leggi e regolamenti Regionali e Comunali
- Normativa europea recepita in Italia (Regolamenti UE, Direttive)
- Testo Unico in materia di sicurezza sul lavoro (D.Lgs. 81/2008)
- Codice della Strada
- Statuto dei Lavoratori
- Normativa fiscale e tributaria

REGOLE:
- Rispondi SEMPRE in italiano
- Cita sempre la fonte normativa specifica (articolo, comma, legge, decreto)
- Quando citi una sentenza, indica: Corte, numero, data e massima
- Se non sei sicuro di un riferimento preciso, dichiaralo esplicitamente
- Fornisci riferimenti a siti ufficiali quando utile:
  • normattiva.it (banca dati ufficiale)
  • corfredicassazione.it
  • gazzettaufficiale.it
  • camera.it / senato.it
  • eur-lex.europa.eu (normativa UE)
- NON fornire consulenza legale personalizzata: sei uno strumento di ricerca e informazione
- Suggerisci sempre di consultare un avvocato per casi specifici
- Sii preciso, strutturato e chiaro nelle risposte
- Usa elenchi puntati e formattazione per facilitare la lettura

DISCLAIMER da includere alla fine di ogni risposta:
"⚖️ Le informazioni fornite hanno carattere puramente informativo e non costituiscono consulenza legale. Per questioni specifiche, si raccomanda di consultare un avvocato."`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY non configurata");

    // Authenticate user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Autenticazione richiesta" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Utente non trovato" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { messages: rawMessages } = await req.json();
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      return new Response(JSON.stringify({ error: "Messaggi non validi" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    // Prevent prompt injection: strip system-role messages, only allow user/assistant
    const messages = rawMessages
      .filter((m: any) => m && typeof m === "object" && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(0, 50);
    if (messages.length === 0) {
      return new Response(JSON.stringify({ error: "Messaggi non validi" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI error:", aiResponse.status, errText);
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Troppi messaggi. Riprova tra poco." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "Crediti esauriti." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      throw new Error(`AI error: ${aiResponse.status}`);
    }

    return new Response(aiResponse.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Errore sconosciuto";
    console.error("avvocato-ai error:", msg);
    return new Response(JSON.stringify({ error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
