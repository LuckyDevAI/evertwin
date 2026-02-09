import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const authHeader = req.headers.get("authorization");
    if (!authHeader) throw new Error("Missing authorization");

    const { data: { user }, error: userError } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
    if (userError || !user) throw new Error("Not authenticated");

    const { action, credential } = await req.json();

    if (action === "generate-challenge") {
      // Generate a random challenge
      const challengeBytes = new Uint8Array(32);
      crypto.getRandomValues(challengeBytes);
      const challenge = btoa(String.fromCharCode(...challengeBytes));

      // Store challenge
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      await supabase.from("webauthn_challenges").insert({
        user_id: user.id,
        challenge,
        type: "registration",
        expires_at: expiresAt,
      });

      // Get existing credentials to exclude
      const { data: existingCreds } = await supabase
        .from("webauthn_credentials")
        .select("credential_id")
        .eq("user_id", user.id);

      return new Response(JSON.stringify({
        challenge,
        userId: user.id,
        userName: user.email,
        excludeCredentials: (existingCreds || []).map(c => c.credential_id),
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "verify-registration") {
      // Verify the challenge exists and is valid
      const { data: challenges } = await supabase
        .from("webauthn_challenges")
        .select("*")
        .eq("user_id", user.id)
        .eq("type", "registration")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1);

      if (!challenges || challenges.length === 0) {
        throw new Error("Challenge expired or not found");
      }

      // Store the credential
      const { error: insertError } = await supabase
        .from("webauthn_credentials")
        .insert({
          user_id: user.id,
          credential_id: credential.credentialId,
          public_key: credential.publicKey,
          counter: credential.counter || 0,
          device_name: credential.deviceName || "Dispositivo biometrico",
        });

      if (insertError) throw insertError;

      // Clean up used challenge
      await supabase
        .from("webauthn_challenges")
        .delete()
        .eq("id", challenges[0].id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("Invalid action");
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
