import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { verifyAuthenticationResponse } from "npm:@simplewebauthn/server@10.0.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type SupabaseClient = ReturnType<typeof createClient>;

// supabase-js has no getUserByEmail: look up the user id via profiles, with
// a paged listUsers fallback for accounts missing a profile row.
async function findUserByEmail(supabase: SupabaseClient, email: string) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("user_id")
    .ilike("email", email)
    .maybeSingle();
  if (profile?.user_id) {
    const { data: { user }, error } = await supabase.auth.admin.getUserById(profile.user_id);
    if (!error && user) return user;
  }
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users) break;
    const match = data.users.find(u => u.email?.toLowerCase() === email.toLowerCase());
    if (match) return match;
    if (data.users.length < 200) break;
  }
  return null;
}

// Derive RP ID and origin from request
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

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { action, email, credentialId, assertion } = await req.json();

    if (action === "generate-challenge") {
      if (!email) throw new Error("Email is required");

      const targetUser = await findUserByEmail(supabase, email);
      if (!targetUser) throw new Error("User not found");

      const { data: credentials } = await supabase
        .from("webauthn_credentials")
        .select("credential_id")
        .eq("user_id", targetUser.id);

      if (!credentials || credentials.length === 0) {
        throw new Error("No biometric credentials registered");
      }

      const challengeBytes = new Uint8Array(32);
      crypto.getRandomValues(challengeBytes);
      // base64url
      const challenge = btoa(String.fromCharCode(...challengeBytes))
        .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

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
      if (!email || !credentialId || !assertion) throw new Error("Missing fields");

      const targetUser = await findUserByEmail(supabase, email);
      if (!targetUser) throw new Error("User not found");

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
      const challengeRecord = challenges[0];

      const { data: cred } = await supabase
        .from("webauthn_credentials")
        .select("*")
        .eq("user_id", targetUser.id)
        .eq("credential_id", credentialId)
        .single();

      if (!cred || !cred.public_key) throw new Error("Credential not found");

      const { origin, rpID } = getRpInfo(req);

      // Cryptographically verify the WebAuthn assertion
      let verification;
      try {
        verification = await verifyAuthenticationResponse({
          response: assertion,
          expectedChallenge: challengeRecord.challenge,
          expectedOrigin: origin,
          expectedRPID: rpID,
          authenticator: {
            credentialID: cred.credential_id,
            credentialPublicKey: Uint8Array.from(atob(cred.public_key), c => c.charCodeAt(0)),
            counter: cred.counter || 0,
          },
          requireUserVerification: true,
        });
      } catch (e) {
        console.error("WebAuthn verification failed:", e);
        throw new Error("Signature verification failed");
      }

      if (!verification.verified) {
        throw new Error("Signature verification failed");
      }

      await supabase
        .from("webauthn_credentials")
        .update({ counter: verification.authenticationInfo.newCounter })
        .eq("id", cred.id);

      await supabase
        .from("webauthn_challenges")
        .delete()
        .eq("id", challengeRecord.id);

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
      "Signature verification failed": "Verifica firma fallita",
    };
    const msg = error instanceof Error ? (safeMessages[error.message] || "Errore di autenticazione") : "Errore di autenticazione";
    return new Response(JSON.stringify({ error: msg }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
