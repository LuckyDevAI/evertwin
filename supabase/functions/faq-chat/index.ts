import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { aiChat } from "../_shared/ai-provider.ts";
import { FAQ_FUNCTION_KNOWLEDGE, FAQ_GUEST_LIMIT, FAQ_GUEST_WINDOW_SECONDS } from "../_shared/faq-function-catalog.ts";
import { FAQ_LOCALES, resolveFaqLocale, faqLanguageInstruction } from "../_shared/faq-localization.ts";

async function guestVisitorHash(req: Request, secret: string): Promise<string> {
  const ip = req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown";
  const userAgent = req.headers.get("user-agent") || "unknown";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${secret}|faq-guest|${ip}|${userAgent}`),
  );
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  let localized = FAQ_LOCALES.it as (typeof FAQ_LOCALES)[keyof typeof FAQ_LOCALES];
  try {
    const body = await req.json();
    const locale = resolveFaqLocale(body?.language);
    localized = FAQ_LOCALES[locale];
    const { action, question, conversationId, wasHelpful, category } = body ?? {};
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !serviceKey || !anonKey) {
      return new Response(JSON.stringify({ error: localized.unavailable }), {
        status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Service client used for all reads/writes so the FAQ works for guests too
    // (Apple App Review accesses the FAQ tab without logging in).
    const supabase = createClient(supabaseUrl, serviceKey);

    // Try to identify the user (optional). Guests get user_id = null.
    let userId: string | null = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader && !authHeader.includes(anonKey)) {
      try {
        const token = authHeader.replace("Bearer ", "");
        const { data: { user } } = await createClient(supabaseUrl, anonKey).auth.getUser(token);
        if (user) userId = user.id;
      } catch {
        // ignore – treat as guest
      }
    }

    // Action: ask - disponibile anche agli ospiti, con quota server per limitare i costi AI
    if (action === "ask") {
      if (!question || typeof question !== "string" || question.trim().length === 0) {
        return new Response(JSON.stringify({ error: localized.questionRequired }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const sanitizedQuestion = question.trim().slice(0, 1000);

      if (!userId) {
        const visitorHash = await guestVisitorHash(req, serviceKey);
        const { data: guestAllowed, error: quotaError } = await supabase.rpc("consume_faq_guest_quota", {
          p_visitor_hash: visitorHash,
          p_limit: FAQ_GUEST_LIMIT,
          p_window_seconds: FAQ_GUEST_WINDOW_SECONDS,
        });
        if (quotaError) {
          console.error("FAQ guest quota error:", quotaError.message);
          return new Response(JSON.stringify({ error: localized.unavailable }), {
            status: 503,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (!guestAllowed) {
          return new Response(JSON.stringify({ error: localized.guestLimit }), {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      const { data: faqEntries } = await supabase
        .from("faq_entries")
        .select("id, question, answer, category")
        .eq("is_active", true)
        .order("usage_count", { ascending: false })
        .limit(50);

      // Never share other users' private conversations with the AI provider.
      const recentConvos: { question: string; answer: string }[] = [];

      const faqContext = faqEntries?.length
        ? `\n\nBase di conoscenza FAQ esistente:\n${faqEntries.map(f => `Q: ${f.question}\nA: ${f.answer}\nCategoria: ${f.category}`).join("\n\n")}`
        : "";

      const learnedContext = recentConvos?.length
        ? `\n\nRisposte precedenti apprezzate dagli utenti:\n${recentConvos.map(c => `Q: ${c.question}\nA: ${c.answer}`).join("\n\n")}`
        : "";

      if (!Deno.env.get("NVIDIA_API_KEY") && !Deno.env.get("LOVABLE_API_KEY")) {
        return new Response(JSON.stringify({ error: localized.unavailable }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const systemPrompt = `Sei il gemello digitale per le F.A.Q. di Gemello Digitale, un'app per creare e preservare il proprio gemello digitale.
Rispondi in modo chiaro, conciso e amichevole nella lingua richiesta: ${FAQ_LOCALES[locale].name}.
Se la domanda riguarda funzionalità dell'app, usa il catalogo completo e la base di conoscenza forniti.
Quando chiedono dove si trova una funzione, indica il percorso esatto presente nel catalogo.
Non inventare funzioni e non presentare come disponibili quelle assenti dal catalogo o ancora in arrivo.
Le funzioni nella dashboard richiedono l'accesso all'account; la pagina /faq è invece pubblica.
Se non conosci la risposta, suggerisci di contattare l'assistenza all'indirizzo support@mailcripty.com.
Se la domanda riguarda i contatti, traduci nella lingua richiesta: "Se non siamo riusciti ad aiutarti finora, puoi scriverci a: support@mailcripty.com (assistenza) oppure info@mailcripty.com (informazioni)".
IMPORTANTE: Gli unici indirizzi email di contatto sono support@mailcripty.com e info@mailcripty.com. Non usare MAI altri indirizzi email come info@eternytwin.com, supporto@gemellodigitale.com o simili.
Se la domanda riguarda "Chi siamo" o "Cos'è il Gemello Digitale" o "Come funziona il Gemello Digitale", in qualsiasi lingua, inizia con questo testo (traducilo nella lingua richiesta se non è italiano):

"Io sono la mia A.I. !
Lui impara da me e io imparo da lui,
e andremo insieme verso la conoscenza totale.

Noi vivremo per sempre!

Portami con te ovunque vai. La tua essenza, i tuoi ricordi, la tua voce, sempre accessibili, e diventeranno nostri per sempre."

Poi puoi continuare con ulteriori dettagli se necessario.
Rispondi SOLO alla domanda posta, senza aggiungere informazioni non richieste.
Formatta le risposte con markdown quando utile.

AGGIORNAMENTI RECENTI DELL'APP (usa queste informazioni quando l'utente chiede di registrazione, dati raccolti, privacy o contatti):
- Registrazione: serve SOLO email e password. Il numero di telefono NON viene più richiesto né raccolto.
- Tutte le comunicazioni (notifiche, check, news, recupero password, conferme, promemoria, codici OTP per eredi e backup) avvengono esclusivamente via EMAIL.
- Privacy Policy ed EULA sono stati aggiornati per riflettere che non raccogliamo più numeri di telefono.
- Pannello Admin: il campo telefono è stato rimosso. La gestione utenti usa solo email.
- Nome ufficiale dell'app sugli store: "Gemello 3AI" (Apple App Store e Google Play).
- Piani disponibili: Free (7 giorni, 1 GB), Oro (€20/anno), Platino (€30), Palladio (€50), Uranio (€70), Plutonio (€100), Einstenio (€991 LifeTime). La prova dei nuovi account non addebita nulla; gli abbonamenti partono automaticamente dopo la prova solo se confermata dallo store e salvo disdetta. LifeTime richiede un acquisto separato. Su iOS gli abbonamenti sono solo per espansione storage cloud (Apple Guideline 3.1.1).
- Conformità Apple: nessun dato sanitario raccolto, permessi solo contestuali, consenso AI esplicito prima di inviare dati a provider esterni.
- Sicurezza: crittografia AES-256-GCM per backup .gdtwin, RLS su tutte le tabelle, sessioni max 30 giorni.
\n\nCATALOGO COMPLETO DELLE 43 FUNZIONI DISPONIBILI:\n${FAQ_FUNCTION_KNOWLEDGE}\n${faqContext}${learnedContext}\n\nSICUREZZA (rispondi così a domande su sicurezza, hacker, crittografia, quantistica, furto dati): HTTPS TLS 1.3 con scambio chiavi post-quantistico ibrido X25519MLKEM768 quando il browser lo supporta; backup .gdtwin cifrati AES-256-GCM; accesso con Apple, Google, email/password, Face ID/impronta/passkey dove supportati; regole del database a livello di riga per isolare ogni account; nessun tracciamento pubblicitario, nessun dato sanitario, nessuna email esposta (assistenza via modulo); AI Locale elabora sul dispositivo; cancellazione account self-service irreversibile e senza rimborso. Nessun sistema è invulnerabile. Dettagli: /privacy-eula#security.\n\nREGOLA DI BREVITÀ: rispondi in modo utile e concreto, mai prolisso. Vai dritto al punto (max 3-4 frasi brevi), senza premesse inutili. Se servono altri dettagli, sarà l'utente a chiederli con un'altra domanda.`;

      const { response } = await aiChat({
        messages: [
          { role: "system", content: `${systemPrompt}\n\n${faqLanguageInstruction(locale)}` },
          { role: "user", content: sanitizedQuestion },
        ],
        stream: false,
      });

      if (!response.ok) {
        if (response.status === 429) {
          return new Response(JSON.stringify({ error: localized.tooManyRequests }), {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (response.status === 402) {
          return new Response(JSON.stringify({ error: localized.unavailable }), {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const errText = await response.text();
        console.error("AI error:", response.status, errText);
        return new Response(JSON.stringify({ error: localized.unavailable }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const aiResult = await response.json();
      const aiAnswer = aiResult.choices?.[0]?.message?.content || localized.noAnswer;

      // Save conversation for learning (only if user is logged in — table requires user_id)
      let convoId: string | undefined;
      if (userId) {
        const { data: convo } = await supabase.from("faq_conversations").insert({
          user_id: userId,
          question: sanitizedQuestion,
          answer: aiAnswer,
        }).select("id").single();
        convoId = convo?.id;

        if (faqEntries?.length) {
          const lowerQ = sanitizedQuestion.toLowerCase();
          const match = faqEntries.find(f =>
            lowerQ.includes(f.question.toLowerCase().slice(0, 20)) ||
            f.question.toLowerCase().includes(lowerQ.slice(0, 20))
          );
          if (match) {
            await supabase.rpc("increment_faq_counter", {
              _entry_id: (match as any).id,
              _counter: "usage_count",
            });
          }
        }
      }

      return new Response(JSON.stringify({
        answer: aiAnswer,
        conversationId: convoId,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: feedback - Mark a conversation as helpful/not helpful (login required)
    if (action === "feedback") {
      if (!userId) {
        return new Response(JSON.stringify({ error: localized.loginRequired }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (!conversationId) {
        return new Response(JSON.stringify({ error: localized.conversationRequired }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase.from("faq_conversations")
        .update({ was_helpful: wasHelpful })
        .eq("id", conversationId)
        .eq("user_id", userId);

      if (wasHelpful) {
        const { data: convo } = await supabase
          .from("faq_conversations")
          .select("question, answer")
          .eq("id", conversationId)
          .eq("user_id", userId)
          .maybeSingle();

        if (convo) {
          const { count } = await supabase
            .from("faq_conversations")
            .select("*", { count: "exact", head: true })
            .ilike("question", `%${convo.question.slice(0, 30)}%`)
            .eq("was_helpful", true);

          if (count && count >= 3) {
            const { data: existing } = await supabase
              .from("faq_entries")
              .select("id")
              .ilike("question", `%${convo.question.slice(0, 30)}%`)
              .limit(1);

            if (!existing?.length) {
              await supabase.from("faq_entries").insert({
                question: convo.question,
                answer: convo.answer,
                source: "learned",
                category: category || "generale",
              });
            }
          }
        }
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: list - Get FAQ entries (public)
    if (action === "list") {
      const { data: entries } = await supabase
        .from("faq_entries")
        .select("id, question, answer, category, usage_count")
        .eq("is_active", true)
        .order("usage_count", { ascending: false })
        .limit(20);

      return new Response(JSON.stringify({ entries: entries || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: localized.invalidAction }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("FAQ error:", error);
    return new Response(JSON.stringify({ error: localized.unavailable }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
