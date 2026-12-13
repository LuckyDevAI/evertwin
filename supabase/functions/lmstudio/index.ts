import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isAdminUser } from "../_shared/is-admin.ts";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface ChatRequest {
  action: "chat" | "models" | "save_message" | "get_conversation" | "new_conversation" | "list_conversations";
  conversation_id?: string;
  messages?: ChatMessage[];
  model?: string;
  temperature?: number;
  max_tokens?: number;
  system_prompt?: string;
  stream?: boolean;
  lmstudio_url?: string;
  role?: string;
  content?: string;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

async function getLmStudioUrl(supabase: ReturnType<typeof createClient>, userId: string): Promise<string> {
  const { data } = await supabase
    .from("lm_settings")
    .select("lmstudio_url")
    .eq("user_id", userId)
    .single();
  return data?.lmstudio_url ?? "http://localhost:1234";
}

// SSRF protection: reject private/loopback/link-local hosts
function isSafeUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    // Block hostnames that are obviously local
    if (host === "localhost" || host === "" || host.endsWith(".local") || host.endsWith(".internal")) return false;
    // IPv6 loopback / link-local / ULA
    if (host === "::1" || host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) return false;
    // IPv4 ranges
    const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (m) {
      const [a, b] = [parseInt(m[1]), parseInt(m[2])];
      if (a === 10) return false;
      if (a === 127) return false;
      if (a === 0) return false;
      if (a === 169 && b === 254) return false; // link-local / IMDS
      if (a === 172 && b >= 16 && b <= 31) return false;
      if (a === 192 && b === 168) return false;
      if (a === 100 && b >= 64 && b <= 127) return false; // CGNAT
      if (a >= 224) return false; // multicast/reserved
    }
    return true;
  } catch {
    return false;
  }
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: req.headers.get("Authorization")! } } }
  );

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Developer tool: restricted to administrators
  if (!(await isAdminUser(user.id))) {
    return new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const body: ChatRequest = await req.json();
  // Destination comes only from the caller's saved settings, never from the request body
  const baseUrl = (await getLmStudioUrl(supabase, user.id)).replace(/\/+$/, "");

  // Server-chosen allowlist: only hosts configured in the LMSTUDIO_ALLOWED_HOSTS secret
  const allowedHosts = (Deno.env.get("LMSTUDIO_ALLOWED_HOSTS") ?? "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
  let hostAllowed = false;
  try { hostAllowed = allowedHosts.includes(new URL(baseUrl).hostname.toLowerCase()); } catch { hostAllowed = false; }
  if (!hostAllowed) {
    return new Response(JSON.stringify({ error: "Server LM Studio non autorizzato dall'amministratore." }), {
      status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  if (!isSafeUrl(baseUrl)) {
    return new Response(JSON.stringify({ error: "URL LM Studio non valido. Usa un host pubblico (http/https), non IP privati o loopback." }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // List available models
  if (body.action === "models") {
    try {
      const res = await fetch(`${baseUrl}/v1/models`);
      if (!res.ok) throw new Error("LM Studio not reachable");
      const data = await res.json();
      return new Response(JSON.stringify({ models: data.data ?? [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch {
      return new Response(JSON.stringify({ error: "LM Studio offline. Assicurati che sia avviato su " + baseUrl }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }

  // Save single message (fire-and-forget from browser)
  if (body.action === "save_message") {
    const { conversation_id, role, content: msgContent } = body as any;
    if (!conversation_id || !role || !msgContent) {
      return Response.json({ error: "conversation_id, role, content required" }, { status: 400, headers: corsHeaders });
    }
    const { data: conv } = await supabase
      .from("lm_conversations")
      .select("id")
      .eq("id", conversation_id)
      .eq("user_id", user.id)
      .single();
    if (!conv) return Response.json({ error: "Conversation not found" }, { status: 404, headers: corsHeaders });

    await supabase.from("lm_messages").insert({ conversation_id, role, content: msgContent });

    if (role === "user") {
      const { count } = await supabase
        .from("lm_messages")
        .select("id", { count: "exact", head: true })
        .eq("conversation_id", conversation_id);
      if ((count ?? 0) <= 1) {
        await supabase
          .from("lm_conversations")
          .update({ title: String(msgContent).slice(0, 60) })
          .eq("id", conversation_id);
      }
    }
    return Response.json({ ok: true }, { headers: corsHeaders });
  }

  // New conversation
  if (body.action === "new_conversation") {
    const { data, error } = await supabase
      .from("lm_conversations")
      .insert({
        user_id: user.id,
        model_id: body.model ?? "local-model",
        system_prompt: body.system_prompt,
        temperature: body.temperature ?? 0.7,
        max_tokens: body.max_tokens ?? 2048,
      })
      .select()
      .single();
    if (error) return Response.json({ error: error.message }, { status: 500, headers: corsHeaders });
    return Response.json({ conversation: data }, { headers: corsHeaders });
  }

  // List conversations
  if (body.action === "list_conversations") {
    const { data, error } = await supabase
      .from("lm_conversations")
      .select("id, title, model_id, created_at, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(50);
    if (error) return Response.json({ error: error.message }, { status: 500, headers: corsHeaders });
    return Response.json({ conversations: data }, { headers: corsHeaders });
  }

  // Get conversation + messages
  if (body.action === "get_conversation" && body.conversation_id) {
    const [convRes, msgRes] = await Promise.all([
      supabase.from("lm_conversations").select("*").eq("id", body.conversation_id).single(),
      supabase.from("lm_messages")
        .select("id, role, content, tokens_used, duration_ms, created_at")
        .eq("conversation_id", body.conversation_id)
        .order("created_at"),
    ]);
    return Response.json({ conversation: convRes.data, messages: msgRes.data }, { headers: corsHeaders });
  }

  // Chat (main LLM call) - kept as fallback
  if (body.action === "chat") {
    if (!body.messages?.length) {
      return Response.json({ error: "messages required" }, { status: 400, headers: corsHeaders });
    }

    const conversation_id = body.conversation_id;
    const startTime = Date.now();

    // System instructions are fixed server-side; caller-supplied prompts are ignored
    const systemMsg = [{ role: "system", content: "Sei il gemello digitale dell'utente. Rispondi in modo utile e sicuro." }];
    const safeMessages = body.messages
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-50)
      .map((m) => ({ role: m.role, content: String(m.content).slice(0, 16000) }));
    const allMessages = [...systemMsg.map((m) => ({ ...m, content: String(m.content).slice(0, 4000) })), ...safeMessages];

    const lastUserMsg = [...body.messages].reverse().find(m => m.role === "user");
    if (conversation_id && lastUserMsg) {
      await supabase.from("lm_messages").insert({
        conversation_id,
        role: "user",
        content: lastUserMsg.content,
      });
    }

    // Streaming
    if (body.stream !== false) {
      const lmRes = await fetch(`${baseUrl}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: body.model ?? "local-model",
          messages: allMessages,
          temperature: body.temperature ?? 0.7,
          max_tokens: body.max_tokens ?? 2048,
          stream: true,
        }),
      }).catch(() => null);

      if (!lmRes || !lmRes.ok) {
        return Response.json({ error: "LM Studio non raggiungibile. Avvia LM Studio e carica un modello." }, {
          status: 503, headers: corsHeaders,
        });
      }

      const { readable, writable } = new TransformStream();
      const writer = writable.getWriter();
      const encoder = new TextEncoder();
      let fullContent = "";

      (async () => {
        const reader = lmRes.body!.getReader();
        const decoder = new TextDecoder();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value);
            for (const line of chunk.split("\n")) {
              if (line.startsWith("data: ") && !line.includes("[DONE]")) {
                try {
                  const json = JSON.parse(line.slice(6));
                  fullContent += json.choices?.[0]?.delta?.content ?? "";
                } catch { /* skip */ }
              }
            }
            await writer.write(value);
          }
        } finally {
          if (conversation_id && fullContent) {
            const duration = Date.now() - startTime;
            await supabase.from("lm_messages").insert({
              conversation_id,
              role: "assistant",
              content: fullContent,
              duration_ms: duration,
            });
            const { count } = await supabase
              .from("lm_messages")
              .select("id", { count: "exact", head: true })
              .eq("conversation_id", conversation_id);
            if ((count ?? 0) <= 2 && lastUserMsg) {
              const title = lastUserMsg.content.slice(0, 60);
              await supabase.from("lm_conversations")
                .update({ title })
                .eq("id", conversation_id);
            }
          }
          await writer.write(encoder.encode("data: [DONE]\n\n"));
          await writer.close();
        }
      })();

      return new Response(readable, {
        headers: {
          ...corsHeaders,
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
        },
      });
    }

    // Non-streaming fallback
    const lmRes = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: body.model ?? "local-model",
        messages: allMessages,
        temperature: body.temperature ?? 0.7,
        max_tokens: body.max_tokens ?? 2048,
        stream: false,
      }),
    }).catch(() => null);

    if (!lmRes?.ok) {
      return Response.json({ error: "LM Studio non raggiungibile." }, { status: 503, headers: corsHeaders });
    }

    const result = await lmRes.json();
    const assistantContent = result.choices?.[0]?.message?.content ?? "";
    const duration = Date.now() - startTime;

    if (conversation_id) {
      await supabase.from("lm_messages").insert({
        conversation_id,
        role: "assistant",
        content: assistantContent,
        tokens_used: result.usage?.total_tokens,
        duration_ms: duration,
      });
    }

    return Response.json({
      content: assistantContent,
      usage: result.usage,
      duration_ms: duration,
    }, { headers: corsHeaders });
  }

  return Response.json({ error: "Unknown action" }, { status: 400, headers: corsHeaders });
});
