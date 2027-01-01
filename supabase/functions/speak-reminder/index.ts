import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { logElevenLabsUsage } from "../_shared/elevenlabs-usage.ts";
import { encode as base64Encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";
import { validReminderSpeech } from '../_shared/telfy-speech-text.ts';
import { ELEVENLABS_TTS_ENABLED } from '../_shared/voice-provider-policy.ts';
import { useTelfyModal, telfyModalAudio } from '../_shared/telfy-modal.ts';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { hasElevenLabsAccess, deviceVoiceResponse } from '../_shared/elevenlabs-access.ts';

function validateUUID(id: unknown): id is string {
  if (typeof id !== 'string') return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Require authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Autenticazione richiesta" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const parsed = z.object({ text: z.string(), userId: z.string().uuid().nullish(), useClonedVoice: z.boolean().optional(), context: z.enum(['telfy', 'self']).optional() }).safeParse(await req.json().catch(() => null));
    if (!parsed.success) return new Response(JSON.stringify({ error: 'Parametri vocali non validi' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const body = parsed.data;
    const { text, userId, useClonedVoice, context } = body;

    // Validate text input
    if (!validReminderSpeech(text, context)) {
      return new Response(
        JSON.stringify({ error: context === 'telfy' ? 'Testo non valido: massimo 190 parole' : 'Testo non valido: deve essere una stringa di 1-1000 caratteri' }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate userId if provided
    if (userId !== undefined && userId !== null && !validateUUID(userId)) {
      return new Response(
        JSON.stringify({ error: "userId non valido: deve essere un UUID" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !supabaseServiceKey) throw new Error('Servizio vocale non configurato');
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify the authenticated user
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Token non valido" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use authenticated user's ID if not provided
    const targetUserId = userId || user.id;

    // Security check: users can only use their own voice
    if (targetUserId !== user.id) {
      return new Response(
        JSON.stringify({ error: "Non autorizzato ad usare la voce di un altro utente" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!(await hasElevenLabsAccess(supabase, user.id))) return deviceVoiceResponse(corsHeaders);

    // Keep previous trials in standby; Telfy now uses the account's ElevenLabs voice.
    const useAlternativeTelfyProvider = false;

    // The caller-scoped role check cannot trust client flags or profile metadata.
    if (context === 'telfy' && useAlternativeTelfyProvider) {
      const caller = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } });
      const { data: admin, error: roleError } = await caller.rpc('has_role', { _user_id: user.id, _role: 'admin' });
      if (roleError) return new Response(JSON.stringify({ error: 'voice_access_check_failed', fallback: 'system' }), { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      if (useTelfyModal(context, admin === true, user.id)) {
        if (!Deno.env.get('OPENVOICE_API_URL') || !Deno.env.get('OPENVOICE_API_KEY')) return new Response(JSON.stringify({ error: 'modal_not_configured', fallback: 'system' }), { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        const { data: quota, error: quotaError } = await supabase.rpc('reserve_tts_usage', { _user_id: user.id, _provider: 'modal', _chars: text.length, _user_daily_cap: 20000, _monthly_cap: 300000 });
        if (quotaError || quota !== 'ok') return new Response(JSON.stringify({ error: 'tts_quota_exceeded', fallback: 'system' }), { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        try {
          const audio = await telfyModalAudio(text, supabaseUrl, authHeader, Deno.env.get('SUPABASE_ANON_KEY')!);
          return new Response(JSON.stringify(audio), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        } catch {
          return new Response(JSON.stringify({ error: 'modal_speech_unavailable', fallback: 'system' }), { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
      }
    }

    // Prova Fish Audio: voce clonata del titolare, solo per account admin e solo per Telfy. Nessun ripiego a pagamento su errore.
    const FISH_AUDIO_API_KEY = Deno.env.get('FISH_AUDIO_API_KEY');
    if (context === 'telfy' && useAlternativeTelfyProvider && FISH_AUDIO_API_KEY) {
      const { data: adminRow } = await supabase.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'admin').maybeSingle();
      if (adminRow) {
        const { data: ownFish } = await supabase.from('voice_samples').select('fish_voice_id').eq('user_id', user.id).not('fish_voice_id', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle();
        const fishVoice = ownFish?.fish_voice_id || Deno.env.get('FISH_AUDIO_VOICE_ID') || '2200b51039864c1eab22bde6abd38f43';
        const fishModel = Deno.env.get('FISH_AUDIO_MODEL') || 's2.1-pro-free';
        const { data: quota, error: quotaError } = await supabase.rpc('reserve_tts_usage', {
          _user_id: user.id, _provider: 'fish', _chars: text.length, _user_daily_cap: 20000, _monthly_cap: 300000,
        });
        if (quotaError || quota !== 'ok') {
          return new Response(JSON.stringify({ error: 'tts_quota_exceeded', fallback: 'system' }), { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        const fRes = await fetch('https://api.fish.audio/v1/tts', {
          method: 'POST',
          headers: { Authorization: `Bearer ${FISH_AUDIO_API_KEY}`, 'Content-Type': 'application/json', model: fishModel },
          body: JSON.stringify({ text, reference_id: fishVoice, format: 'mp3' }),
        });
        if (!fRes.ok) {
          console.error('Fish Audio error status:', fRes.status);
          return new Response(JSON.stringify({ error: 'fish_tts_failed', fallback: 'system' }), { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        const bytes = new Uint8Array(await fRes.arrayBuffer());
        let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        return new Response(JSON.stringify({ success: true, audioContent: btoa(bin), voiceId: fishVoice, isClonedVoice: true, provider: 'fish' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
    }

    // Telfy usa Google Cloud TTS quando la chiave è configurata; scelta per configurazione, mai come ripiego dopo un errore.
    const GOOGLE_TTS_API_KEY = Deno.env.get('GOOGLE_TTS_API_KEY');
    if (context === 'telfy' && useAlternativeTelfyProvider && GOOGLE_TTS_API_KEY) {
      const googleVoice = Deno.env.get('GOOGLE_TTS_VOICE') || 'it-IT-Wavenet-D';
      // Quote: per utente nelle ultime 24 ore e totale mensile; oltre soglia il telefono usa la voce di sistema.
      const userDailyCap = Number(Deno.env.get('GOOGLE_TTS_USER_DAILY_CHARS')) || 20000;
      const monthlyCap = Number(Deno.env.get('GOOGLE_TTS_MONTHLY_CHARS')) || 900000;
      const { data: quota, error: quotaError } = await supabase.rpc('reserve_tts_usage', {
        _user_id: user.id, _provider: 'google', _chars: text.length, _user_daily_cap: userDailyCap, _monthly_cap: monthlyCap,
      });
      if (quotaError || quota !== 'ok') {
        console.warn('Google TTS quota block:', quotaError ? 'check_failed' : quota);
        return new Response(JSON.stringify({ error: 'tts_quota_exceeded', reason: quotaError ? 'check_failed' : quota, fallback: 'system' }), {
          status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const gRes = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(GOOGLE_TTS_API_KEY)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text },
          voice: { languageCode: googleVoice.slice(0, 5), name: googleVoice },
          audioConfig: { audioEncoding: 'MP3', speakingRate: 1.0 },
        }),
      });
      if (!gRes.ok) {
        console.error('Google TTS error status:', gRes.status);
        return new Response(JSON.stringify({ error: 'google_tts_failed', fallback: 'system' }), {
          status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const gJson = await gRes.json();
      return new Response(JSON.stringify({
        success: true, audioContent: gJson.audioContent, voiceId: googleVoice, isClonedVoice: false, provider: 'google',
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (!ELEVENLABS_TTS_ENABLED) {
      return new Response(JSON.stringify({ error: 'elevenlabs_paused', fallback: 'system' }), {
        status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const ELEVENLABS_API_KEY = Deno.env.get('ELEVENLABS_API_KEY');
    if (!ELEVENLABS_API_KEY) throw new Error('ELEVENLABS_API_KEY non configurata');

    // Tetto di spesa: caratteri per utente nelle ultime 24 ore e totale mensile.
    // Oltre soglia il telefono usa la voce di sistema, senza addebiti a ElevenLabs.
    const { data: ttsQuota, error: ttsQuotaError } = await supabase.rpc('reserve_tts_usage', {
      _user_id: user.id,
      _provider: 'elevenlabs',
      _chars: String(text).length,
      _user_daily_cap: 2500,
      _monthly_cap: 100000,
    });
    if (ttsQuotaError || ttsQuota !== 'ok') {
      console.warn('ElevenLabs quota block:', ttsQuotaError ? 'check_failed' : ttsQuota);
      return new Response(
        JSON.stringify({ error: 'tts_quota_exceeded', reason: ttsQuotaError ? 'check_failed' : ttsQuota, fallback: 'system' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Cerca la voce clonata dell'utente (default: usa voce clonata se disponibile)
    let voiceId = "JBFqnCBsd6RMkjVDRZzb"; // George - voce di default
    const shouldUseCloned = useClonedVoice !== false; // default true

    if (shouldUseCloned) {
      const { data: voiceSample } = await supabase
        .from("voice_samples")
        .select("elevenlabs_voice_id")
        .eq("user_id", targetUserId)
        .in("status", ["cloned", "ready"])
        .not("elevenlabs_voice_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (voiceSample?.elevenlabs_voice_id) {
        voiceId = voiceSample.elevenlabs_voice_id;
        console.log("Usando voce clonata:", voiceId);
      } else {
        console.log("Voce clonata non trovata, uso voce di default");
      }
    } else {
      console.log("Usando voce di default per scelta utente");
    }

    // Genera l'audio con ElevenLabs
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_flash_v2_5",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.3,
            use_speaker_boost: true,
          },
        }),
      }
    );

    await logElevenLabsUsage({ userId: targetUserId, functionName: "speak-reminder", characters: String(text).length, success: response.ok });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("ElevenLabs error:", errorText);
      throw new Error(`ElevenLabs API error: ${response.status}`);
    }

    const audioBuffer = await response.arrayBuffer();
    const audioBase64 = base64Encode(audioBuffer);

    return new Response(
      JSON.stringify({ 
        success: true, 
        audioContent: audioBase64,
        voiceId,
        isClonedVoice: voiceId !== "JBFqnCBsd6RMkjVDRZzb",
        provider: "elevenlabs"
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error("Error in speak-reminder:", errorMessage);
    return new Response(
      JSON.stringify({ error: 'speech_unavailable', fallback: 'system' }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});