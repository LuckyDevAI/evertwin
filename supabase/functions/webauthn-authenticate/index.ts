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

    const { action, email, credentialId } = await req.json();

    if (action === "generate-challenge") {
      if (!email) throw new Error("Email is required");

      // Find user by email
      const { data: { user: targetUser }, error: userError } = await supabase.auth.admin.getUserByEmail(email);
      if (userError || !targetUser) throw new Error("User not found");

      // Get user's credentials
      const { data: credentials } = await supabase
        .from("webauthn_credentials")
        .select("credential_id")
        .eq("user_id", targetUser.id);

      if (!credentials || credentials.length === 0) {
        throw new Error("No biometric credentials registered");
      }

      // Generate challenge
      const challengeBytes = new Uint8Array(32);
      crypto.getRandomValues(challengeBytes);
      const challenge = btoa(String.fromCharCode(...challengeBytes));

      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      await supabase.from("webauthn_challenges").insert({
        user_id: targetUser.id,
        email,
        challenge,
        type: "authentication",
        expires_at: expiresAt,
      });

      return new Response(JSON.stringify({
        challenge,
        allowCredentials: credentials.map(c => c.credential_id),
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "verify-authentication") {
      if (!email || !credentialId) throw new Error("Missing fields");

      // Find user
      const { data: { user: targetUser }, error: userError } = await supabase.auth.admin.getUserByEmail(email);
      if (userError || !targetUser) throw new Error("User not found");

      // Verify challenge exists
      const { data: challenges } = await supabase
        .from("webauthn_challenges")
        .select("*")
        .eq("user_id", targetUser.id)
        .eq("type", "authentication")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1);

      if (!challenges || challenges.length === 0) {
        throw new Error("Challenge expired");
      }

      // Verify credential belongs to user
      const { data: cred } = await supabase
        .from("webauthn_credentials")
        .select("*")
        .eq("user_id", targetUser.id)
        .eq("credential_id", credentialId)
        .single();

      if (!cred) throw new Error("Credential not found");

      // Update counter
      await supabase
        .from("webauthn_credentials")
        .update({ counter: (cred.counter || 0) + 1 })
        .eq("id", cred.id);

      // Clean up challenge
      await supabase
        .from("webauthn_challenges")
        .delete()
        .eq("id", challenges[0].id);

      // Generate a magic link / sign in token for the user
      const { data: signInData, error: signInError } = await supabase.auth.admin.generateLink({
        type: "magiclink",
        email: targetUser.email!,
      });

      if (signInError) throw signInError;

      return new Response(JSON.stringify({
        success: true,
        token: signInData.properties?.hashed_token,
        actionLink: signInData.properties?.action_link,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("Invalid action");
  } catch (error) {
    console.error("WebAuthn authenticate error:", error instanceof Error ? error.message : error);
    const safeMessages: Record<string, string> = {
      "Email is required": "Email obbligatoria",
      "User not found": "Utente non trovato",
      "No biometric credentials registered": "Nessuna credenziale biometrica registrata",
      "Challenge expired": "Challenge scaduto",
      "Credential not found": "Credenziale non trovata",
      "Missing fields": "Campi mancanti",
      "Invalid action": "Azione non valida",
    };
    const msg = error instanceof Error ? (safeMessages[error.message] || "Errore di autenticazione") : "Errore di autenticazione";
    return new Response(JSON.stringify({ error: msg }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
