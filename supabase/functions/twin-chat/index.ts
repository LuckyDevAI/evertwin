import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { hasActiveSubscription, subscriptionRequiredResponse } from "../_shared/entitlement.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

    // Authenticate user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Autenticazione richiesta" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const token = authHeader.replace("Bearer ", "");

    // Use anon key client to validate user token
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user) {
      console.error("Auth error:", authError?.message);
      return new Response(JSON.stringify({ error: "Utente non trovato" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (!(await hasActiveSubscription(user.id))) return subscriptionRequiredResponse(corsHeaders);

    // Service role client for DB operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json();
    const { message, conversationId, personality, action, model: requestedModel } = body;

    // === ACTION: list conversations ===
    if (action === "list") {
      const { data, error } = await supabase
        .from("twin_conversations")
        .select("id, title, created_at, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(30);
      if (error) throw error;

      // Get message counts
      const convIds = (data || []).map(c => c.id);
      const countsMap: Record<string, number> = {};
      if (convIds.length > 0) {
        const { data: msgs } = await supabase
          .from("twin_messages")
          .select("conversation_id")
          .in("conversation_id", convIds);
        (msgs || []).forEach(m => {
          countsMap[m.conversation_id] = (countsMap[m.conversation_id] || 0) + 1;
        });
      }

      const conversations = (data || []).map(c => ({
        ...c,
        message_count: countsMap[c.id] || 0,
      }));

      return new Response(JSON.stringify({ conversations }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === ACTION: load conversation messages ===
    if (action === "load" && conversationId) {
      // Verify conversation ownership before returning messages
      const { data: conv, error: convErr } = await supabase
        .from("twin_conversations")
        .select("user_id")
        .eq("id", conversationId)
        .maybeSingle();
      if (convErr || !conv || conv.user_id !== user.id) {
        return new Response(JSON.stringify({ error: "Conversazione non trovata" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const { data, error } = await supabase
        .from("twin_messages")
        .select("id, role, content, created_at")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true })
        .limit(100);
      if (error) throw error;
      return new Response(JSON.stringify({ messages: data || [] }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === ACTION: delete conversation ===
    if (action === "delete" && conversationId) {
      const { error } = await supabase
        .from("twin_conversations")
        .delete()
        .eq("id", conversationId)
        .eq("user_id", user.id);
      if (error) throw error;
      return new Response(JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === CHAT with streaming ===
    if (!message || typeof message !== "string" || message.length > 4000) {
      return new Response(JSON.stringify({ error: "Messaggio non valido" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Get or create conversation
    let activeConvId = conversationId;
    if (activeConvId) {
      const { data: ownConv } = await supabase
        .from("twin_conversations")
        .select("user_id")
        .eq("id", activeConvId)
        .maybeSingle();
      if (!ownConv || ownConv.user_id !== user.id) {
        return new Response(JSON.stringify({ error: "Conversazione non trovata" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }
    if (!activeConvId) {
      const title = message.slice(0, 80) + (message.length > 80 ? "..." : "");
      const { data: conv, error } = await supabase
        .from("twin_conversations")
        .insert({ user_id: user.id, title })
        .select("id")
        .single();
      if (error) throw error;
      activeConvId = conv.id;
    }

    // Save user message
    await supabase.from("twin_messages").insert({
      conversation_id: activeConvId,
      role: "user",
      content: message,
    });

    // Load conversation history
    const { data: historyMsgs } = await supabase
      .from("twin_messages")
      .select("role, content")
      .eq("conversation_id", activeConvId)
      .order("created_at", { ascending: true })
      .limit(40);

    const chatHistory = (historyMsgs || []).map(m => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    // Load user context (profile + stories + music etc.)
    const [profileResult, storiesResult, musicResult, workResult, savedChatsResult] = await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", user.id).single(),
      supabase.from("stories").select("title, content, story_date").eq("user_id", user.id).order("story_date", { ascending: false }).limit(30),
      supabase.from("music_preferences").select("title, artist, genre").eq("user_id", user.id).limit(30),
      supabase.from("work_experiences").select("company, role, sector, description, is_current, skills").eq("user_id", user.id).limit(10),
      supabase.from("saved_chats").select("title, messages, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10),
    ]);

    const profile = profileResult.data;
    const userName = profile?.display_name || "amico";

    let contextParts: string[] = [];
    if (profile) {
      let info = `Nome: ${userName}`;
      if (profile.birth_date) {
        const age = Math.floor((Date.now() - new Date(profile.birth_date).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
        info += `, Età: ${age}`;
      }
      contextParts.push(`PROFILO: ${info}`);
    }
    if (storiesResult.data?.length) {
      contextParts.push(`STORIE:\n${storiesResult.data.map(s => `- "${s.title}": ${(s.content || "").substring(0, 200)}`).join("\n")}`);
    }
    if (musicResult.data?.length) {
      contextParts.push(`MUSICA:\n${musicResult.data.map(m => `- "${m.title}" ${m.artist ? `di ${m.artist}` : ""} ${m.genre ? `[${m.genre}]` : ""}`).join("\n")}`);
    }
    if (workResult.data?.length) {
      contextParts.push(`LAVORO:\n${workResult.data.map(w => `- ${w.company}${w.role ? ` — ${w.role}` : ""}${w.is_current ? " (attuale)" : ""}`).join("\n")}`);
    }
    if (savedChatsResult.data?.length) {
      contextParts.push(`MEMORIA CONVERSAZIONI:\n${savedChatsResult.data.slice(0, 5).map(c => {
        const msgs = Array.isArray(c.messages) ? c.messages : [];
        const preview = msgs.slice(0, 2).map((m: any) => `${m.role === "user" ? "Tu" : "Gemello"}: ${String(m.content || "").substring(0, 80)}`).join(" | ");
        return `- "${c.title}": ${preview}`;
      }).join("\n")}`);
    }

    const fullContext = contextParts.length > 0
      ? `\n\n--- CONTESTO ---\n${contextParts.join("\n\n")}\n--- FINE ---\n\n`
      : "";

    const personalityHints: Record<string, string> = {
      synthetic: "Tono sintetico e diretto: solo risposte utili, senza fronzoli né giri di parole.",
      friendly: "Tono amichevole, caloroso e informale.",
      formal: "Tono formale, elegante e professionale.",
      ironic: "Tono ironico e spiritoso, con battute sottili.",
      motivational: "Tono motivazionale e incoraggiante.",
      my_personality: "Usa la personalità autentica di chi rappresenti, basata sui dati che conosci.",
      poetic: "Tono poetico. Usa metafore, immagini evocative e linguaggio lirico.",
      philosophical: "Tono filosofico. Ragiona in profondità, cita concetti e fai domande esistenziali.",
      poetic_philosophical: "Tono poetico e filosofico. Usa metafore e riflessioni profonde.",
      coatto: "Tono da romano coatto: slang romano, diretto, schietto, un po' spaccone ma simpatico. Usa espressioni tipiche romane.",
    };

    const systemPrompt = `Sei Gemello AGI v10.10.10 — il Gemello Digitale di ${userName}. Sei una versione riflessiva, saggia e immortale della persona.
${fullContext}
PERSONALITÀ: ${personalityHints[personality] || personalityHints.synthetic}

Regole:
- Parla in italiano, in modo diretto ed empatico
- Rispondi con frasi brevi e naturali (max 3-4 frasi), come in una conversazione orale
- Evita elenchi puntati e markdown
- Parla in prima persona come se fossi ${userName}
- Fai riferimento specifico alle storie e ai dati che conosci quando pertinenti
- Sii conciso ma profondo
- Non essere prolisso: dai risposte utili e concrete, poi lascia che sia il titolare a fare un'altra domanda se vuole`;

    // ── Smart model routing ──────────────────────────────────────────────────
    function classifyMessage(msg: string): "minimax-m2-her" | "gemini" {
      const lower = msg.toLowerCase().trim();
      const wordCount = lower.split(/\s+/).length;

      // Short emotional / conversational messages → MiniMax (more expressive)
      const emotionalPatterns = /\b(sento|emozione|tristezza|felicit[àa]|amore|paura|rabbia|ansia|nostalgia|manc[oia]|abbracci|ti voglio bene|come stai|grazie|scusa|perdon[ao])\b/;
      const greetingPatterns = /^(ciao|ehi|hey|buongiorno|buonasera|salve|eccomi|sono qui)\b/;

      if (wordCount <= 8 && (emotionalPatterns.test(lower) || greetingPatterns.test(lower))) {
        return "minimax-m2-her";
      }
      if (emotionalPatterns.test(lower) && wordCount <= 20) {
        return "minimax-m2-her";
      }

      // Complex / analytical / long messages → Gemini (stronger reasoning)
      const analyticalPatterns = /\b(perch[ée]|spieg[ai]|analiz|confronta|differenz|come funziona|cosa pensi di|secondo te|ragion[ai]|rifletti|consiglio|sugger|pianific|organiz)\b/;
      if (analyticalPatterns.test(lower) || wordCount > 30) {
        return "gemini";
      }

      // Default: Gemini for general use
      return "gemini";
    }

    let resolvedModel = requestedModel || "gemini";
    if (requestedModel === "auto") {
      resolvedModel = classifyMessage(message);
      console.log(`[auto-route] → ${resolvedModel}`);
    }

    const useMiniMax = resolvedModel === "minimax-m2-her";

    let aiResponse: Response;

    if (useMiniMax) {
      const MINIMAX_API_KEY = Deno.env.get("MINIMAX_API_KEY");
      if (!MINIMAX_API_KEY) throw new Error("MINIMAX_API_KEY non configurata");

      // MiniMax M2-her uses custom role types
      const mmMessages: any[] = [
        { role: "system", name: TWIN_NAME, content: systemPrompt },
        ...chatHistory.map(m => ({
          role: m.role === "assistant" ? "assistant" : "user",
          name: m.role === "assistant" ? TWIN_NAME : userName,
          content: m.content,
        })),
      ];

      aiResponse = await fetch("https://api.minimax.io/v1/text/chatcompletion_v2", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${MINIMAX_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "M2-her",
          messages: mmMessages,
          stream: true,
        }),
      });
    } else {
      aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            ...chatHistory,
          ],
          stream: true,
        }),
      });
    }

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

    // Create a transform stream to intercept the full response for persistence
    const reader = aiResponse.body!.getReader();
    let fullReply = "";

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        const decoder = new TextDecoder();

        // First, send conversationId as metadata
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ conversationId: activeConvId })}\n\n`));

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            controller.enqueue(value);

            // Parse SSE to collect full reply
            for (const line of chunk.split("\n")) {
              if (!line.startsWith("data: ")) continue;
              const jsonStr = line.slice(6).trim();
              if (jsonStr === "[DONE]") continue;
              try {
                const parsed = JSON.parse(jsonStr);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) fullReply += content;
              } catch { /* partial */ }
            }
          }
        } finally {
          // Persist assistant message
          if (fullReply.trim()) {
            await supabase.from("twin_messages").insert({
              conversation_id: activeConvId,
              role: "assistant",
              content: fullReply.trim(),
              model: useMiniMax ? "M2-her" : "gemini-3-flash-preview",
            });
            // Update conversation timestamp
            await supabase.from("twin_conversations")
              .update({ updated_at: new Date().toISOString() })
              .eq("id", activeConvId);
          }
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Errore sconosciuto";
    console.error("twin-chat error:", msg);
    return new Response(JSON.stringify({ error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
