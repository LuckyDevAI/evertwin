// openvoice-tts — connettore verso il servizio GPU serverless open-source
// (F5-TTS su Modal). Se il servizio non è configurato risponde 503 con
// codice "openvoice_not_configured": il client ripiega automaticamente
// secondo la politica condivisa dei fornitori e la voce locale.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { hasElevenLabsAccess, deviceVoiceResponse } from '../_shared/elevenlabs-access.ts';

const MAX_TEXT_LENGTH = 800;
// Bounded wait below Modal's 150s HTTP limit, including the response body.
// No automatic retry: another POST could start a second billable generation.
const UPSTREAM_TIMEOUT_MS = 140_000;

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

  let usage: { userId: string; functionName: string; characters: number } | undefined;
  let upstreamStartedAt: number | undefined;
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

    const accessClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } });
    if (!(await hasElevenLabsAccess(accessClient, userData.user.id))) return deviceVoiceResponse(corsHeaders);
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

    const parsed = z.object({ text: z.string().min(1).max(MAX_TEXT_LENGTH), requireReference: z.boolean().optional() }).safeParse(await req.json().catch(() => null));
    if (!parsed.success) return new Response(JSON.stringify({ error: 'invalid_speech_parameters' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const { text, requireReference } = parsed.data;
    if (!text || typeof text !== "string" || !text.trim() || text.length > MAX_TEXT_LENGTH) {
      return new Response(JSON.stringify({ error: "text must contain 1-800 characters" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const finalText = text;
    usage = { userId: userData.user.id, functionName: "openvoice-tts", characters: finalText.length };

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
    if (sample?.file_path && sample.file_path.startsWith(`${userData.user.id}/`) && !sample.file_path.includes("..")) {
      const { data: urlData } = await admin.storage
        .from("voice-samples")
        .createSignedUrl(sample.file_path, 300);
      referenceUrl = urlData?.signedUrl ?? null;
    }

    if (requireReference === true && !referenceUrl) return new Response(JSON.stringify({ error: 'voice_reference_required' }), { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    upstreamStartedAt = Date.now();
    try {
      const upstream = await fetch(OPENVOICE_API_URL.replace(/\/$/, ""), {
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
      if (!upstream.ok) {
        // Provider bodies may contain signed URLs or internal details. Never
        // return/log them; only record status, duration and character count.
        await upstream.body?.cancel();
        console.error("openvoice-tts provider failed", {
          status: upstream.status, elapsedMs: Date.now() - upstreamStartedAt,
          characters: finalText.length,
        });
        await logOpenVoiceUsage({ ...usage, success: false });
        return new Response(JSON.stringify({ error: "openvoice_provider_failed", status: upstream.status }), {
          status: upstream.status === 504 ? 504 : upstream.status === 503 || upstream.status === 429 ? 503 : 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Keep the deadline alive until the entire audio arrives, not just headers.
      const audioBuffer = await upstream.arrayBuffer();
      if (audioBuffer.byteLength === 0) throw new Error("openvoice_empty_audio");
      const contentType = upstream.headers.get("Content-Type") ?? "audio/wav";
      await logOpenVoiceUsage({ ...usage, success: true });
      return new Response(audioBuffer, {
        headers: { ...corsHeaders, "Content-Type": contentType, 'X-Voice-Cloned': String(Boolean(referenceUrl)), 'Access-Control-Expose-Headers': 'X-Voice-Cloned' },
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch (err) {
    // DOMException can belong to another realm and need not extend Error.
    const errorName = typeof err === "object" && err !== null && "name" in err ? err.name : undefined;
    const timedOut = errorName === "AbortError" || errorName === "TimeoutError";
    const providerError = upstreamStartedAt !== undefined;
    const code = timedOut ? "openvoice_timeout" : providerError ? "openvoice_provider_failed" : "openvoice_internal_error";
    console.error("openvoice-tts request failed", {
      code, elapsedMs: upstreamStartedAt === undefined ? null : Date.now() - upstreamStartedAt,
      characters: usage?.characters ?? 0,
    });
    if (usage) await logOpenVoiceUsage({ ...usage, success: false });
    return new Response(JSON.stringify({ error: code }), {
      status: timedOut ? 504 : providerError ? 502 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
