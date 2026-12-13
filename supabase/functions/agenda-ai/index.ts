import { hasActiveSubscription, subscriptionRequiredResponse } from "../_shared/entitlement.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { aiChat } from "../_shared/ai-provider.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY non configurata");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Autenticazione richiesta" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Non autenticato" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!(await hasActiveSubscription(user.id))) return subscriptionRequiredResponse(corsHeaders);

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const body = await req.json();
    const { prompt, action } = body;

    // Load user's todos and categories
    const [todosResult, catsResult, tagsResult] = await Promise.all([
      supabase.from("todos").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100),
      supabase.from("categories").select("*").eq("user_id", user.id).order("name"),
      supabase.from("todo_tags").select("*"),
    ]);

    const todos = todosResult.data || [];
    const categories = catsResult.data || [];
    const tags = tagsResult.data || [];

    // Build context
    const catMap: Record<string, string> = {};
    categories.forEach((c: any) => { catMap[c.id] = c.name; });

    const todosWithCats = todos.map((t: any) => {
      const catNames = tags
        .filter((tag: any) => tag.todo_id === t.id)
        .map((tag: any) => catMap[tag.category_id])
        .filter(Boolean);
      return `- [${t.done ? "✅" : "⬜"}] ${t.title}${catNames.length ? ` (${catNames.join(", ")})` : ""}`;
    });

    const pending = todos.filter((t: any) => !t.done).length;
    const completed = todos.filter((t: any) => t.done).length;

    const agendaContext = `
AGENDA DELL'UTENTE:
Totale task: ${todos.length} (${pending} da fare, ${completed} completati)
Categorie: ${categories.map((c: any) => c.name).join(", ") || "nessuna"}

LISTA TASK:
${todosWithCats.length > 0 ? todosWithCats.join("\n") : "Nessun task presente."}
`;

    const systemPrompt = `Sei l'assistente AI dell'Agenda. Aiuti l'utente a organizzare i suoi impegni, suggerire nuove attività e gestire le priorità.

${agendaContext}

Regole:
- Rispondi SEMPRE in italiano
- Sii conciso e pratico (max 4-5 frasi)
- Quando suggerisci task, proponili come elenco breve
- Se l'utente chiede di aggiungere task, restituisci i suggerimenti in formato chiaro
- Puoi analizzare la lista e dare consigli su priorità e organizzazione
- Se chiede "suggeriscimi qualcosa", proponi 3-5 task utili basati su quelli esistenti\n\nREGOLA DI BREVITÀ: rispondi in modo utile e concreto, mai prolisso. Vai dritto al punto (max 3-4 frasi brevi), senza premesse inutili. Se servono altri dettagli, sarà l'utente a chiederli con un'altra domanda.`;

    const userMessage = prompt || "Analizza la mia agenda e dammi dei suggerimenti.";

    // Call AI (NVIDIA con fallback su Lovable AI)
    const { response: aiResponse } = await aiChat({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      stream: true,
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI error:", aiResponse.status, errText);
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Troppi messaggi. Riprova tra poco." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "Crediti AI esauriti." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI error: ${aiResponse.status}`);
    }

    return new Response(aiResponse.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Errore sconosciuto";
    console.error("agenda-ai error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
