import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { logElevenLabsUsage } from "../_shared/elevenlabs-usage.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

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

    const { sampleIds } = await req.json();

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
      .in("id", sampleIds);

    // Download audio files and prepare for ElevenLabs
    const formData = new FormData();
    formData.append("name", `Digital Twin Voice - ${user.id.substring(0, 8)}`);
    formData.append("description", "Voice clone for Digital Twin memorial");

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

    if (!cloneResponse.ok) {
      const errorText = await cloneResponse.text();
      console.error("ElevenLabs error:", errorText);
      
      // Update samples to error status
      await supabase
        .from("voice_samples")
        .update({ status: "error" })
        .in("id", sampleIds);
      
      throw new Error(`Voice cloning failed: ${cloneResponse.status}`);
    }

    const cloneResult = await cloneResponse.json();
    const voiceId = cloneResult.voice_id;

    // Update samples with voice ID and ready status
    await supabase
      .from("voice_samples")
      .update({ 
        status: "ready",
        elevenlabs_voice_id: voiceId 
      })
      .in("id", sampleIds);

    // Also store voice ID in user's profile for later use
    await supabase
      .from("profiles")
      .update({ voice_id: voiceId })
      .eq("user_id", user.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        voiceId,
        message: "Voice cloned successfully" 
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
