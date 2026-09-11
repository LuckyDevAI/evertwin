import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { aiChat } from "../_shared/ai-provider.ts";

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
- Fornisci riferimenti a siti ufficiali quando utile: normattiva.it, gazzettaufficiale.it, camera.it, senato.it, eur-lex.europa.eu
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
    // ---- Auth obbligatoria: solo utenti autenticati possono usare l'AI ----
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Autenticazione richiesta" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: authData, error: authErr } = await sb.auth.getUser(authHeader.replace("Bearer ", ""));
    if (authErr || !authData?.user) {
      return new Response(JSON.stringify({ error: "Sessione non valida" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY non configurata");

    const { messages: rawMessages, engine, healthcheck } = await req.json();

    // ---- Health check: verifica configurazione e validità del token ----
    if (healthcheck) {
      const json = (b: Record<string, unknown>, status = 200) =>
        new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

      if (engine !== "ornith") return json({ ok: true, engine: "gemini" });

      const token = Deno.env.get("HF_TOKEN");
      if (!token) return json({ ok: false, code: "missing", error: "HF_TOKEN non configurato nel backend." });

      try {
        const probe = await fetch("https://router.huggingface.co/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "deepreinforce-ai/Ornith-1.0-35B:deepinfra",
            messages: [{ role: "user", content: "ping" }],
            max_tokens: 1,
          }),
        });
        if (probe.ok) {
          await probe.text();
          return json({ ok: true, engine: "ornith" });
        }
        const detail = (await probe.text()).slice(0, 300);
        const map: Record<number, string> = {
          401: "Token HF non valido o scaduto. Rigeneralo su huggingface.co e risalvalo.",
          403: "Token HF senza permessi: serve un token con accesso agli Inference Providers.",
          402: "Credito Hugging Face esaurito per questo modello.",
          404: "Modello Ornith non disponibile su questo provider.",
          429: "Troppe richieste verso Hugging Face. Riprova tra poco.",
        };
        return json({ ok: false, code: String(probe.status), error: map[probe.status] || `Errore Hugging Face ${probe.status}`, detail });
      } catch (e) {
        return json({ ok: false, code: "network", error: "Impossibile contattare Hugging Face.", detail: String(e).slice(0, 200) });
      }
    }

    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      return new Response(JSON.stringify({ error: "Messaggi non validi" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const messages = rawMessages
      .filter((m: any) => m && typeof m === "object" && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-30);
    if (messages.length === 0) {
      return new Response(JSON.stringify({ error: "Messaggi non validi" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }


    const useOrnith = engine === "ornith";
    const HF_TOKEN = Deno.env.get("HF_TOKEN");

    if (useOrnith && !HF_TOKEN) {
      return new Response(JSON.stringify({ error: "Motore Ornith non configurato (HF_TOKEN mancante)" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const chatMessages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...messages,
    ];

    const aiResponse = useOrnith
      ? await fetch("https://router.huggingface.co/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${HF_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "deepreinforce-ai/Ornith-1.0-35B:deepinfra",
            messages: chatMessages,
            stream: true,
          }),
        })
      : (await aiChat({ messages: chatMessages, stream: true })).response;


    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI error:", aiResponse.status, errText);
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Troppi messaggi. Riprova tra poco." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "Crediti AI esauriti. Contatta l'amministratore." }),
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
