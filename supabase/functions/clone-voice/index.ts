import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { logElevenLabsUsage } from "../_shared/elevenlabs-usage.ts";
import { hasElevenLabsAccess, deviceVoiceResponse } from '../_shared/elevenlabs-access.ts';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const ELEVENLABS_API_KEY = Deno.env.get("ELEVENLABS_API_KEY");
    if (!ELEVENLABS_API_KEY) {
      throw new Error("ELEVENLABS_API_KEY not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user from auth header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );

    if (authError || !user) {
      throw new Error("Unauthorized");
    }

    if (!(await hasElevenLabsAccess(supabase, user.id))) return deviceVoiceResponse(corsHeaders);
    const parsed = z.object({ sampleIds: z.array(z.string().uuid()).min(1).max(100) }).safeParse(await req.json().catch(() => null));
    if (!parsed.success) return new Response(JSON.stringify({ error: 'invalid_sample_ids' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const { sampleIds } = parsed.data;

    if (!sampleIds || sampleIds.length === 0) {
      throw new Error("No sample IDs provided");
    }

    // Get samples from database
    const { data: samples, error: samplesError } = await supabase
      .from("voice_samples")
      .select("*")
      .eq("user_id", user.id)
      .in("id", sampleIds);

    if (samplesError || !samples || samples.length === 0) {
      throw new Error("No samples found");
    }

    // Update samples to processing status
    await supabase
      .from("voice_samples")
      .update({ status: "processing" })
      .eq("user_id", user.id)
      .in("id", sampleIds);

    // Download audio files and prepare for ElevenLabs
    const formData = new FormData();
    formData.append("name", `Digital Twin Voice - ${user.id.substring(0, 8)}`);
    formData.append("description", "Voice clone for Digital Twin memorial");

    const audioFiles: { blob: Blob; name: string }[] = [];
    for (let i = 0; i < samples.length; i++) {
      const sample = samples[i];
      
      // Get signed URL for the file
      const { data: urlData } = await supabase.storage
        .from("voice-samples")
        .createSignedUrl(sample.file_path, 300);

      if (!urlData?.signedUrl) {
        console.error(`Failed to get URL for sample ${sample.id}`);
        continue;
      }

      // Download the file
      const audioResponse = await fetch(urlData.signedUrl);
      const audioBlob = await audioResponse.blob();

      formData.append("files", audioBlob, sample.file_name);
      audioFiles.push({ blob: audioBlob, name: sample.file_name });
    }

    // Call ElevenLabs voice cloning API
    const cloneResponse = await fetch("https://api.elevenlabs.io/v1/voices/add", {
      method: "POST",
      headers: {
        "xi-api-key": ELEVENLABS_API_KEY,
      },
      body: formData,
    });

    await logElevenLabsUsage({ userId: user.id, functionName: "clone-voice", kind: "clone", success: cloneResponse.ok });

    let voiceId: string | null = null;
    if (cloneResponse.ok) {
      voiceId = (await cloneResponse.json()).voice_id ?? null;
    } else {
      console.error("ElevenLabs clone failed:", cloneResponse.status);
      await cloneResponse.body?.cancel();
    }

    // Fish Audio: private voice from the same recordings (trial reserved to admins).
    let fishVoiceId: string | null = null;
    const FISH_AUDIO_API_KEY = Deno.env.get("FISH_AUDIO_API_KEY");
    if (FISH_AUDIO_API_KEY && audioFiles.length) {
      const { data: adminRow } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
      if (adminRow) {
        try {
          const fish = new FormData();
          fish.append("type", "tts");
          fish.append("title", `Gemello ${user.id.substring(0, 8)}`);
          fish.append("train_mode", "fast");
          fish.append("visibility", "private");
          for (const f of audioFiles) fish.append("voices", f.blob, f.name);
          const fRes = await fetch("https://api.fish.audio/model", { method: "POST", headers: { Authorization: `Bearer ${FISH_AUDIO_API_KEY}` }, body: fish });
          if (fRes.ok) fishVoiceId = (await fRes.json())._id ?? null;
          else { console.error("Fish Audio model failed:", fRes.status); await fRes.body?.cancel(); }
        } catch (e) { console.error("Fish Audio model error:", e instanceof Error ? e.message : "unknown"); }
      }
    }

    // Samples become the reference for Modal even when a cloud clone fails.
    await supabase
      .from("voice_samples")
      .update({ status: "ready", ...(voiceId ? { elevenlabs_voice_id: voiceId } : {}), ...(fishVoiceId ? { fish_voice_id: fishVoiceId } : {}) })
      .eq("user_id", user.id)
      .in("id", sampleIds);

    // Also store voice ID in user's profile for later use
    if (voiceId) await supabase
      .from("profiles")
      .update({ voice_id: voiceId })
      .eq("user_id", user.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        voiceId,
        fishVoiceId,
        engines: { elevenlabs: Boolean(voiceId), modal: true, fish: Boolean(fishVoiceId) },
        message: "Voice training saved" 
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    console.error("Clone voice error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
