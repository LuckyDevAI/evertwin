import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { verifyRegistrationResponse } from "npm:@simplewebauthn/server@10.0.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function getRpInfo(req: Request) {
  const origin = req.headers.get("origin") || "";
  let rpID = "localhost";
  try {
    rpID = new URL(origin).hostname;
  } catch { /* ignore */ }
  // Capacitor Android passkeys sign with origin "android:apk-key-hash:<hash>".
  const apkOrigins = (Deno.env.get("ANDROID_APK_KEY_HASHES") || "")
    .split(",").map((h) => h.trim()).filter(Boolean).map((h) => `android:apk-key-hash:${h}`);
  const expectedOrigin: string | string[] = apkOrigins.length ? [origin, ...apkOrigins] : origin;
  return { origin: expectedOrigin, rpID };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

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

    const { action, attestation, deviceName } = await req.json();

    if (action === "generate-challenge") {
      const challengeBytes = new Uint8Array(32);
      crypto.getRandomValues(challengeBytes);
      const challenge = btoa(String.fromCharCode(...challengeBytes))
        .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      await supabase.from("webauthn_challenges").insert({
        user_id: user.id,
        challenge,
        type: "registration",
        expires_at: expiresAt,
      });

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
      if (!attestation) throw new Error("Missing attestation");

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
      const challengeRecord = challenges[0];

      const { origin, rpID } = getRpInfo(req);

      let verification;
      try {
        verification = await verifyRegistrationResponse({
          response: attestation,
          expectedChallenge: challengeRecord.challenge,
          expectedOrigin: origin,
          expectedRPID: rpID,
          requireUserVerification: true,
        });
      } catch (e) {
        console.error("WebAuthn registration verification failed:", e);
        throw new Error("Attestation verification failed");
      }

      if (!verification.verified || !verification.registrationInfo) {
        throw new Error("Attestation verification failed");
      }

      const { credentialID, credentialPublicKey, counter } = verification.registrationInfo;

      const { error: insertError } = await supabase
        .from("webauthn_credentials")
        .insert({
          user_id: user.id,
          credential_id: credentialID,
          public_key: bytesToBase64(credentialPublicKey),
          counter: counter || 0,
          device_name: deviceName || "Dispositivo biometrico",
        });

      if (insertError) throw insertError;

      await supabase
        .from("webauthn_challenges")
        .delete()
        .eq("id", challengeRecord.id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("Invalid action");
  } catch (error) {
    console.error("WebAuthn register error:", error instanceof Error ? error.message : error);
    const safeMessages: Record<string, string> = {
      "Missing authorization": "Autorizzazione mancante",
      "Not authenticated": "Non autenticato",
      "Challenge expired or not found": "Challenge scaduto o non trovato",
      "Invalid action": "Azione non valida",
      "Missing attestation": "Attestation mancante",
      "Attestation verification failed": "Verifica attestation fallita",
    };
    const msg = error instanceof Error ? (safeMessages[error.message] || "Errore nella registrazione") : "Errore nella registrazione";
    return new Response(JSON.stringify({ error: msg }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
