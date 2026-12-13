import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type Action =
  | "get_settings"
  | "upsert_settings"
  | "new_session"
  | "list_sessions"
  | "get_session"
  | "update_session"
  | "delete_session"
  | "save_message"
  | "list_messages"
  | "get_models"
  | "tts";

interface RequestBody {
  action: Action;
  [key: string]: unknown;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return json({ error: "Non autorizzato" }, 401);
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const token = authHeader.replace("Bearer ", "");
  const { data: claimsData, error: claimsErr } = await supabase.auth.getClaims(token);
  if (claimsErr || !claimsData?.claims) {
    return json({ error: "Non autorizzato" }, 401);
  }
  const userId = claimsData.claims.sub as string;

  const body: RequestBody = await req.json().catch(() => ({} as RequestBody));

  switch (body.action) {
    case "get_models": {
      const { data, error } = await supabase
        .from("qwen3_models")
        .select("name, display_name, size_gb, context_len, is_default")
        .order("size_gb");
      if (error) return json({ error: error.message }, 500);
      return json({ models: data });
    }

    case "get_settings": {
      const { data } = await supabase
        .from("qwen3_settings")
        .select("*")
        .eq("user_id", userId)
        .single();
      return json({ settings: data ?? null });
    }

    case "upsert_settings": {
      const { settings } = body as { settings: Record<string, unknown> };
      const { data, error } = await supabase
        .from("qwen3_settings")
        .upsert({
          ...Object.fromEntries(
            Object.entries(settings ?? {}).filter(([k]) =>
              ["ollama_url", "default_model", "thinking_enabled", "temperature", "top_p", "top_k", "max_tokens", "system_prompt"].includes(k)
            ),
          ),
          user_id: userId,
        }, { onConflict: "user_id" })
        .select()
        .single();
      if (error) return json({ error: error.message }, 500);
      return json({ settings: data });
    }

    case "new_session": {
      const { model, thinking_mode, temperature, title } = body as Record<string, unknown>;
      const { data, error } = await supabase
        .from("qwen3_sessions")
        .insert({
          user_id: userId,
          title: title ?? "Nuova Chat",
          model: model ?? "qwen3:8b",
          thinking_mode: thinking_mode ?? true,
          temperature: temperature ?? 0.7,
        })
        .select()
        .single();
      if (error) return json({ error: error.message }, 500);
      return json({ session: data });
    }

    case "list_sessions": {
      const { archived = false, limit = 40 } = body as Record<string, unknown>;
      const { data, error } = await supabase
        .from("qwen3_sessions")
        .select("id, title, model, thinking_mode, total_tokens, pinned, created_at, updated_at")
        .eq("user_id", userId)
        .eq("archived", archived)
        .order("pinned", { ascending: false })
        .order("updated_at", { ascending: false })
        .limit(Number(limit));
      if (error) return json({ error: error.message }, 500);
      return json({ sessions: data });
    }

    case "get_session": {
      const { session_id } = body as { session_id: string };
      const [sessRes, msgRes] = await Promise.all([
        supabase.from("qwen3_sessions").select("*").eq("id", session_id).eq("user_id", userId).single(),
        supabase.from("qwen3_messages").select("*").eq("session_id", session_id).order("created_at"),
      ]);
      if (sessRes.error) return json({ error: sessRes.error.message }, 404);
      return json({ session: sessRes.data, messages: msgRes.data ?? [] });
    }

    case "update_session": {
      const { session_id, ...updates } = body as Record<string, unknown>;
      const allowed = ["title", "pinned", "archived", "model", "thinking_mode", "temperature"];
      const patch = Object.fromEntries(
        Object.entries(updates).filter(([k]) => allowed.includes(k))
      );
      const { data, error } = await supabase
        .from("qwen3_sessions")
        .update(patch)
        .eq("id", session_id)
        .eq("user_id", userId)
        .select()
        .single();
      if (error) return json({ error: error.message }, 500);
      return json({ session: data });
    }

    case "delete_session": {
      const { session_id } = body as { session_id: string };
      const { error } = await supabase
        .from("qwen3_sessions")
        .delete()
        .eq("id", session_id)
        .eq("user_id", userId);
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    case "save_message": {
      const { session_id, role, content, thinking, tokens_prompt, tokens_eval, duration_ms, model } =
        body as Record<string, unknown>;

      const { data: sess } = await supabase
        .from("qwen3_sessions")
        .select("id, title, total_tokens")
        .eq("id", session_id)
        .eq("user_id", userId)
        .single();
      if (!sess) return json({ error: "Sessione non trovata" }, 404);

      const { data: msg, error: msgErr } = await supabase
        .from("qwen3_messages")
        .insert({ session_id, role, content, thinking, tokens_prompt, tokens_eval, duration_ms, model })
        .select()
        .single();
      if (msgErr) return json({ error: msgErr.message }, 500);

      const newTokens = (sess.total_tokens ?? 0) + ((tokens_prompt as number ?? 0) + (tokens_eval as number ?? 0));
      const sessionUpdates: Record<string, unknown> = { total_tokens: newTokens };

      if (role === "user" && sess.title === "Nuova Chat") {
        sessionUpdates.title = String(content).slice(0, 70);
      }

      await supabase
        .from("qwen3_sessions")
        .update(sessionUpdates)
        .eq("id", session_id);

      return json({ message: msg });
    }

    case "list_messages": {
      const { session_id } = body as { session_id: string };
      const { data: sess } = await supabase
        .from("qwen3_sessions")
        .select("id")
        .eq("id", session_id)
        .eq("user_id", userId)
        .single();
      if (!sess) return json({ error: "Sessione non trovata" }, 404);

      const { data, error } = await supabase
        .from("qwen3_messages")
        .select("*")
        .eq("session_id", session_id)
        .order("created_at");
      if (error) return json({ error: error.message }, 500);
      return json({ messages: data });
    }

    case "tts": {
      const {
        text,
        voice_id = "JBFqnCBsd6RMkjVDRZzb", // George — voce italiana di default (VoiceSuite)
        model_id = "eleven_multilingual_v2",
        format = "mp3_44100_128",
        stability = 0.5,
        similarity_boost = 0.75,
        style = 0.0,
        use_speaker_boost = true,
      } = body as Record<string, unknown>;

      const ALLOWED_VOICES = new Set(["JBFqnCBsd6RMkjVDRZzb"]);
      if (typeof voice_id !== "string" || !ALLOWED_VOICES.has(voice_id)) return json({ error: "Voce non consentita" }, 400);
      if (typeof format !== "string" || !/^(mp3|pcm|ulaw)_[0-9_]+$/.test(format)) return json({ error: "Formato non valido" }, 400);
      if (typeof text !== "string" || !text.trim()) {
        return json({ error: "Parametro 'text' mancante o vuoto" }, 400);
      }
      if (text.length > 5000) {
        return json({ error: "Testo troppo lungo (max 5000 caratteri)" }, 400);
      }

      const ELEVEN_KEY = Deno.env.get("ELEVENLABS_API_KEY");
      if (!ELEVEN_KEY) return json({ error: "ELEVENLABS_API_KEY non configurata" }, 500);

      const elevenRes = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voice_id}?output_format=${format}`,
        {
          method: "POST",
          headers: {
            "xi-api-key": ELEVEN_KEY,
            "Content-Type": "application/json",
            Accept: "audio/mpeg",
          },
          body: JSON.stringify({
            text,
            model_id,
            voice_settings: { stability, similarity_boost, style, use_speaker_boost },
          }),
        },
      );

      if (!elevenRes.ok) {
        const errText = await elevenRes.text().catch(() => "");
        console.error("[qwen3:tts] ElevenLabs error", elevenRes.status, errText);
        if (elevenRes.status === 401) return json({ error: "Chiave ElevenLabs non valida" }, 502);
        if (elevenRes.status === 429) return json({ error: "Limite ElevenLabs raggiunto" }, 429);
        return json({ error: `TTS fallito: ${elevenRes.status}` }, 502);
      }

      const audioBuf = new Uint8Array(await elevenRes.arrayBuffer());
      // Base64 encoding a chunk per evitare stack overflow su buffer grandi
      let binary = "";
      const chunkSize = 0x8000;
      for (let i = 0; i < audioBuf.length; i += chunkSize) {
        binary += String.fromCharCode(...audioBuf.subarray(i, i + chunkSize));
      }
      const audioBase64 = btoa(binary);

      return json({
        audio: audioBase64,
        mime: "audio/mpeg",
        voice_id,
        model_id,
        bytes: audioBuf.length,
      });
    }

    default:
      return json({ error: `Action sconosciuta: ${body.action}` }, 400);
  }
});
