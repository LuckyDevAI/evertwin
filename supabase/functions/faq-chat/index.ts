import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Non autorizzato" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Non autenticato" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { action, question, answer, conversationId, wasHelpful, category } = await req.json();

    // Action: ask - Ask a question to the FAQ chatbot
    if (action === "ask") {
      if (!question || typeof question !== "string" || question.trim().length === 0) {
        return new Response(JSON.stringify({ error: "Domanda richiesta" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const sanitizedQuestion = question.trim().slice(0, 1000);

      // Fetch existing FAQ entries for context
      const { data: faqEntries } = await supabase
        .from("faq_entries")
        .select("question, answer, category")
        .eq("is_active", true)
        .order("usage_count", { ascending: false })
        .limit(50);

      // Fetch recent conversations for learning context
      const { data: recentConvos } = await supabase
        .from("faq_conversations")
        .select("question, answer, was_helpful")
        .eq("was_helpful", true)
        .order("created_at", { ascending: false })
        .limit(20);

      const faqContext = faqEntries?.length
        ? `\n\nBase di conoscenza FAQ esistente:\n${faqEntries.map(f => `Q: ${f.question}\nA: ${f.answer}\nCategoria: ${f.category}`).join("\n\n")}`
        : "";

      const learnedContext = recentConvos?.length
        ? `\n\nRisposte precedenti apprezzate dagli utenti:\n${recentConvos.map(c => `Q: ${c.question}\nA: ${c.answer}`).join("\n\n")}`
        : "";

      const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
      if (!LOVABLE_API_KEY) {
        return new Response(JSON.stringify({ error: "AI non configurata" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const systemPrompt = `Sei l'assistente FAQ di Gemello Digitale, un'app per creare e preservare il proprio gemello digitale. 
Rispondi in modo chiaro, conciso e amichevole in italiano.
Se la domanda riguarda funzionalità dell'app, usa la base di conoscenza fornita.
Se non conosci la risposta, suggerisci di contattare il supporto all'indirizzo info@eternytwin.com.
Se la domanda riguarda i contatti, rispondi: "Se non siamo riusciti ad aiutarti finora, puoi contattarci via email a: info@eternytwin.com".
IMPORTANTE: L'unico indirizzo email di contatto è info@eternytwin.com. Non usare MAI altri indirizzi email come supporto@gemellodigitale.com o simili.
Se la domanda riguarda "Chi siamo" o "Cos'è il Gemello Digitale" o "Come funziona il Gemello Digitale", INIZIA SEMPRE la risposta con questo testo esatto:

"Io sono la mia A.I. !
Lui impara da me e io imparo da lui,
e andremo insieme verso la conoscenza totale.

Noi vivremo per sempre!

Portami con te ovunque vai. La tua essenza, i tuoi ricordi, la tua voce, sempre accessibili, e diventeranno nostri per sempre."

Poi puoi continuare con ulteriori dettagli se necessario.
Rispondi SOLO alla domanda posta, senza aggiungere informazioni non richieste.
Formatta le risposte con markdown quando utile.${faqContext}${learnedContext}`;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: sanitizedQuestion },
          ],
          stream: false,
        }),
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

      const aiResult = await response.json();
      const aiAnswer = aiResult.choices?.[0]?.message?.content || "Mi dispiace, non ho una risposta al momento.";

      // Save conversation for learning
      const { data: convo } = await supabase.from("faq_conversations").insert({
        user_id: user.id,
        question: sanitizedQuestion,
        answer: aiAnswer,
      }).select("id").single();

      // Check if question matches an existing FAQ and increment usage
      if (faqEntries?.length) {
        const lowerQ = sanitizedQuestion.toLowerCase();
        const match = faqEntries.find(f => 
          lowerQ.includes(f.question.toLowerCase().slice(0, 20)) ||
          f.question.toLowerCase().includes(lowerQ.slice(0, 20))
        );
        if (match) {
          await supabase.from("faq_entries")
            .update({ usage_count: (match as any).usage_count + 1 })
            .eq("question", match.question);
        }
      }

      return new Response(JSON.stringify({
        answer: aiAnswer,
        conversationId: convo?.id,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: feedback - Mark a conversation as helpful/not helpful
    if (action === "feedback") {
      if (!conversationId) {
        return new Response(JSON.stringify({ error: "ID conversazione richiesto" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase.from("faq_conversations")
        .update({ was_helpful: wasHelpful })
        .eq("id", conversationId)
        .eq("user_id", user.id);

      // If helpful, consider auto-learning: promote to FAQ entry
      if (wasHelpful) {
        const { data: convo } = await supabase
          .from("faq_conversations")
          .select("question, answer")
          .eq("id", conversationId)
          .single();

        if (convo) {
          // Check how many times this question was asked with positive feedback
          const { count } = await supabase
            .from("faq_conversations")
            .select("*", { count: "exact", head: true })
            .ilike("question", `%${convo.question.slice(0, 30)}%`)
            .eq("was_helpful", true);

          // Auto-learn after 3+ positive feedbacks on similar questions
          if (count && count >= 3) {
            const { data: existing } = await supabase
              .from("faq_entries")
              .select("id")
              .ilike("question", `%${convo.question.slice(0, 30)}%`)
              .limit(1);

            if (!existing?.length) {
              // Use service role to insert FAQ entry (bypasses admin-only RLS)
              const serviceClient = createClient(
                supabaseUrl,
                Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
              );
              await serviceClient.from("faq_entries").insert({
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

    // Action: list - Get FAQ entries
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

    return new Response(JSON.stringify({ error: "Azione non valida" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("FAQ error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Errore sconosciuto" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
