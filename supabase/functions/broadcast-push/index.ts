import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Auth required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: claimsErr } = await supabase.auth.getUser(token);
    if (claimsErr || !claims.user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check admin role using user-context client so auth.uid() is set
    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: isAdmin } = await userClient.rpc("has_role", {
      _user_id: claims.user.id,
      _role: "admin",
    });

    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { title, body: notifBody } = await req.json();
    if (!title) {
      return new Response(JSON.stringify({ error: "Title is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get ALL push subscriptions (all users)
    const { data: subscriptions, error: subErr } = await supabase
      .from("push_subscriptions")
      .select("user_id, endpoint, subscription_json")
      .not("subscription_json", "is", null);

    if (subErr) throw subErr;

    if (!subscriptions?.length) {
      return new Response(
        JSON.stringify({ success: false, message: "No subscriptions found", sent: 0, failed: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const fcmSubs = subscriptions.filter((s) => s.endpoint?.startsWith("fcm://"));
    const webSubs = subscriptions.filter((s) => !s.endpoint?.startsWith("fcm://"));

    let sent = 0;
    let failed = 0;
    const expiredEndpoints: { user_id: string; endpoint: string }[] = [];

    // ── FCM notifications ──
    if (fcmSubs.length > 0) {
      const firebaseJson = Deno.env.get("FIREBASE_SERVICE_ACCOUNT");
      if (firebaseJson) {
        const sa = JSON.parse(firebaseJson);
        const accessToken = await getGoogleAccessToken(sa);

        for (const sub of fcmSubs) {
          const subJson = sub.subscription_json as any;
          const fcmToken = subJson?.token || sub.endpoint?.replace("fcm://", "");
          try {
            const res = await fetch(
              `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  message: {
                    token: fcmToken,
                    notification: { title, body: notifBody || "" },
                    android: { priority: "high" },
                    apns: { payload: { aps: { sound: "default", badge: 1 } } },
                  },
                }),
              }
            );
            if (res.ok) {
              sent++;
            } else {
              failed++;
              if (res.status === 404 || res.status === 410) {
                expiredEndpoints.push({ user_id: sub.user_id, endpoint: sub.endpoint });
              }
              await res.text(); // consume
            }
          } catch {
            failed++;
          }
        }
      } else {
        failed += fcmSubs.length;
      }
    }

    // ── Web Push (VAPID) ──
    if (webSubs.length > 0) {
      const { data: vapidData } = await supabase
        .from("vapid_keys")
        .select("public_key, private_key")
        .limit(1)
        .single();

      if (vapidData) {
        const privateKeyJwk = JSON.parse(vapidData.private_key);
        const payload = JSON.stringify({
          title,
          body: notifBody || "",
          icon: "/pwa-icon-192.png",
          badge: "/pwa-icon-192.png",
        });

        for (const sub of webSubs) {
          try {
            const subJson = sub.subscription_json as any;
            const url = new URL(subJson.endpoint);
            const audience = `${url.protocol}//${url.host}`;
            const jwt = await createVapidJwt(privateKeyJwk, audience, "mailto:noreply@eternytwin.lovable.app");

            const res = await fetch(subJson.endpoint, {
              method: "POST",
              headers: {
                Authorization: `vapid t=${jwt}, k=${vapidData.public_key}`,
                "Content-Type": "application/json",
                TTL: "86400",
                Urgency: "high",
              },
              body: payload,
            });

            if (res.ok) {
              sent++;
            } else {
              failed++;
              if (res.status === 410) {
                expiredEndpoints.push({ user_id: sub.user_id, endpoint: sub.endpoint });
              }
              await res.text();
            }
          } catch {
            failed++;
          }
        }
      } else {
        failed += webSubs.length;
      }
    }

    // Cleanup expired
    for (const exp of expiredEndpoints) {
      await supabase
        .from("push_subscriptions")
        .delete()
        .eq("user_id", exp.user_id)
        .eq("endpoint", exp.endpoint);
    }

    return new Response(
      JSON.stringify({
        success: true,
        sent,
        failed,
        total_subscriptions: subscriptions.length,
        cleaned: expiredEndpoints.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error in broadcast-push:", error instanceof Error ? error.message : error);
    return new Response(JSON.stringify({ error: "Errore nell'invio broadcast. Riprova." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// ── VAPID helpers (same as send-push) ──

function uint8ArrayToBase64Url(arr: Uint8Array): string {
  let binary = "";
  for (const byte of arr) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function createVapidJwt(privateKeyJwk: JsonWebKey, audience: string, subject: string): Promise<string> {
  const header = { typ: "JWT", alg: "ES256" };
  const now = Math.floor(Date.now() / 1000);
  const payload = { aud: audience, exp: now + 12 * 60 * 60, sub: subject };
  const headerB64 = uint8ArrayToBase64Url(new TextEncoder().encode(JSON.stringify(header)));
  const payloadB64 = uint8ArrayToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;
  const key = await crypto.subtle.importKey("jwk", privateKeyJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(signingInput));
  const sigArray = new Uint8Array(signature);
  let rawSig: Uint8Array;
  if (sigArray.length === 64) {
    rawSig = sigArray;
  } else {
    const r = parseDerInt(sigArray, 3);
    const sOffset = 3 + sigArray[3] + 2;
    const s = parseDerInt(sigArray, sOffset);
    rawSig = new Uint8Array(64);
    rawSig.set(padTo32(r), 0);
    rawSig.set(padTo32(s), 32);
  }
  return `${signingInput}.${uint8ArrayToBase64Url(rawSig)}`;
}

function parseDerInt(buf: Uint8Array, offset: number): Uint8Array {
  const len = buf[offset];
  return buf.slice(offset + 1, offset + 1 + len);
}

function padTo32(bytes: Uint8Array): Uint8Array {
  if (bytes.length === 32) return bytes;
  if (bytes.length > 32) return bytes.slice(bytes.length - 32);
  const padded = new Uint8Array(32);
  padded.set(bytes, 32 - bytes.length);
  return padded;
}

// ── Google OAuth for FCM ──

let cachedAccessToken: { token: string; expiresAt: number } | null = null;

async function getGoogleAccessToken(sa: { client_email: string; private_key: string; token_uri: string }): Promise<string> {
  if (cachedAccessToken && Date.now() < cachedAccessToken.expiresAt - 60_000) return cachedAccessToken.token;
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const claimSet = { iss: sa.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: sa.token_uri, iat: now, exp: now + 3600 };
  const enc = (obj: unknown) => btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const signingInput = `${enc(header)}.${enc(claimSet)}`;
  const pemContent = sa.private_key.replace(/-----BEGIN PRIVATE KEY-----/g, "").replace(/-----END PRIVATE KEY-----/g, "").replace(/\n/g, "");
  const binaryKey = Uint8Array.from(atob(pemContent), (c) => c.charCodeAt(0));
  const cryptoKey = await crypto.subtle.importKey("pkcs8", binaryKey, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", cryptoKey, new TextEncoder().encode(signingInput));
  const jwt = `${signingInput}.${btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
  const res = await fetch(sa.token_uri, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}` });
  if (!res.ok) { const t = await res.text(); throw new Error(`Google OAuth error: ${t}`); }
  const data = await res.json();
  cachedAccessToken = { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}
