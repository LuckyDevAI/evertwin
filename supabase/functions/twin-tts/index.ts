import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { hasActiveSubscription, subscriptionRequiredResponse } from "../_shared/entitlement.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { logElevenLabsUsage } from "../_shared/elevenlabs-usage.ts";
import { ELEVENLABS_TTS_ENABLED } from '../_shared/voice-provider-policy.ts';
import { hasElevenLabsAccess, deviceVoiceResponse } from '../_shared/elevenlabs-access.ts';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';

// Allowlist of valid ElevenLabs voice IDs (20-char alphanumeric)
const VOICE_ID_REGEX = /^[A-Za-z0-9]{20}$/;

// Deep Italian-capable male voice using eleven_flash_v2_5
// George (JBFqnCBsd6RMkjVDRZzb) - baritone male, excellent Italian with ElevenLabs Flash v2.5
const DEFAULT_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth check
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
    if (!(await hasActiveSubscription(userData.user.id))) return subscriptionRequiredResponse(corsHeaders);

    if (!ELEVENLABS_TTS_ENABLED) {
      return new Response(JSON.stringify({ error: 'elevenlabs_paused' }), {
        status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const ELEVENLABS_API_KEY = Deno.env.get("ELEVENLABS_API_KEY");
    if (!ELEVENLABS_API_KEY) {
      throw new Error("ELEVENLABS_API_KEY non configurata");
    }

    const parsed = z.object({ text: z.string().min(1).max(100000), voiceId: z.string().optional() }).safeParse(await req.json().catch(() => null));
    if (!parsed.success) return new Response(JSON.stringify({ error: 'invalid_speech_parameters' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const { text, voiceId } = parsed.data;
    if (!text || typeof text !== "string") {
      return new Response(JSON.stringify({ error: "text is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (voiceId && !VOICE_ID_REGEX.test(voiceId)) {
      return new Response(JSON.stringify({ error: "Invalid voiceId" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Di default usa la voce clonata dell'utente, se ne ha una pronta
    // Caller-supplied voiceId is ignored: only the default or the caller's own clone are used
    let selectedVoice = DEFAULT_VOICE_ID;
    {
      const admin = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );
      const { data: sample } = await admin
        .from("voice_samples")
        .select("elevenlabs_voice_id")
        .eq("user_id", userData.user.id)
        .in("status", ["cloned", "ready"])
        .not("elevenlabs_voice_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (sample?.elevenlabs_voice_id && VOICE_ID_REGEX.test(sample.elevenlabs_voice_id)) {
        selectedVoice = sample.elevenlabs_voice_id;
      }
    }

    // Tetto di spesa condiviso con speak-reminder: oltre soglia la pagina resta senza audio.
    const quotaAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: ttsQuota, error: ttsQuotaError } = await quotaAdmin.rpc('reserve_tts_usage', {
      _user_id: userData.user.id,
      _provider: 'elevenlabs',
      _chars: text.substring(0, 800).length,
      _user_daily_cap: 2500,
      _monthly_cap: 100000,
    });
    if (ttsQuotaError || ttsQuota !== 'ok') {
      console.warn('twin-tts quota block:', ttsQuotaError ? 'check_failed' : ttsQuota);
      return new Response(JSON.stringify({ error: 'tts_quota_exceeded', reason: ttsQuotaError ? 'check_failed' : ttsQuota }), {
        status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Call ElevenLabs with eleven_flash_v2_5 — automatically speaks Italian
    // when the input text is in Italian, no accent issues
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${selectedVoice}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: text.substring(0, 800),
          model_id: "eleven_flash_v2_5",
          voice_settings: {
            stability: 0.55,
            similarity_boost: 0.80,
            style: 0.25,
            use_speaker_boost: true,
            speed: 0.95,
          },
        }),
      }
    );

    await logElevenLabsUsage({ userId: userData.user.id, functionName: "twin-tts", characters: text.substring(0, 800).length, success: response.ok });

    if (!response.ok) {
      const errText = await response.text();
      console.error("ElevenLabs error:", response.status, errText);
      throw new Error(`ElevenLabs TTS error: ${response.status}`);
    }

    const audioBuffer = await response.arrayBuffer();

    return new Response(audioBuffer, {
      headers: {
        ...corsHeaders,
        "Content-Type": "audio/mpeg",
      },
    });
  } catch (err) {
    console.error("twin-tts error:", err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
