// openvoice-tts — connettore verso il servizio GPU serverless open-source
// (F5-TTS su Modal). Se il servizio non è configurato risponde 503 con
// codice "openvoice_not_configured": il client ripiega automaticamente
// secondo la politica condivisa dei fornitori e la voce locale.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const MAX_TEXT_LENGTH = 800;
const UPSTREAM_TIMEOUT_MS = 120_000;

async function logOpenVoiceUsage(entry: {
  userId?: string | null;
  functionName: string;
  characters?: number;
  success: boolean;
}) {
  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    await admin.from("openvoice_usage").insert({
      user_id: entry.userId ?? null,
      function_name: entry.functionName,
      kind: "tts",
      characters: entry.characters ?? 0,
      success: entry.success,
    });
  } catch (e) {
    console.error("logOpenVoiceUsage failed:", e);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth obbligatoria: il connettore è sperimentale e resta isolato.
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Auth required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: userData, error: authErr } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (authErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const OPENVOICE_API_URL = Deno.env.get("OPENVOICE_API_URL");
    const OPENVOICE_API_KEY = Deno.env.get("OPENVOICE_API_KEY");
    if (!OPENVOICE_API_URL || !OPENVOICE_API_KEY) {
      return new Response(
        JSON.stringify({ error: "openvoice_not_configured" }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const { text } = await req.json();
    if (!text || typeof text !== "string" || !text.trim() || text.length > MAX_TEXT_LENGTH) {
      return new Response(JSON.stringify({ error: "text must contain 1-800 characters" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const finalText = text;

    // Voce di riferimento: ultimo campione pronto dell'utente.
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: sample } = await admin
      .from("voice_samples")
      .select("file_path")
      .eq("user_id", userData.user.id)
      .in("status", ["cloned", "ready"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let referenceUrl: string | null = null;
    if (sample?.file_path) {
      const { data: urlData } = await admin.storage
        .from("voice-samples")
        .createSignedUrl(sample.file_path, 300);
      referenceUrl = urlData?.signedUrl ?? null;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    let upstream: Response;
    try {
      upstream = await fetch(OPENVOICE_API_URL.replace(/\/$/, ""), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENVOICE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: finalText,
          language: "it",
          reference_url: referenceUrl,
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    await logOpenVoiceUsage({
      userId: userData.user.id,
      functionName: "openvoice-tts",
      characters: finalText.length,
      success: upstream.ok,
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      console.error("OpenVoice upstream error:", upstream.status, errText);
      return new Response(JSON.stringify({ error: 'Provider request failed', status: upstream.status, details: errText }), {
        status: upstream.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const audioBuffer = await upstream.arrayBuffer();
    const contentType = upstream.headers.get("Content-Type") ?? "audio/wav";

    return new Response(audioBuffer, {
      headers: { ...corsHeaders, "Content-Type": contentType, 'X-Voice-Cloned': String(Boolean(referenceUrl)), 'Access-Control-Expose-Headers': 'X-Voice-Cloned' },
    });
  } catch (err) {
    console.error("openvoice-tts error:", err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
