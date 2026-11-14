import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { isAllowedPushEndpoint } from "../_shared/push-endpoint.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ── VAPID helpers ──

function uint8ArrayToBase64Url(arr: Uint8Array): string {
  let binary = "";
  for (const byte of arr) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function createVapidJwt(
  privateKeyJwk: JsonWebKey,
  audience: string,
  subject: string
): Promise<string> {
  const header = { typ: "JWT", alg: "ES256" };
  const now = Math.floor(Date.now() / 1000);
  const payload = { aud: audience, exp: now + 12 * 60 * 60, sub: subject };

  const headerB64 = uint8ArrayToBase64Url(new TextEncoder().encode(JSON.stringify(header)));
  const payloadB64 = uint8ArrayToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await crypto.subtle.importKey(
    "jwk",
    privateKeyJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(signingInput)
  );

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

// ── Web Push (VAPID) ──

async function sendWebPush(
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: string,
  vapidPublicKey: string,
  vapidPrivateKeyJwk: JsonWebKey
): Promise<{ success: boolean; statusCode?: number; error?: string }> {
  try {
    if (!isAllowedPushEndpoint(subscription.endpoint)) {
      return { success: false, error: "endpoint not allowed" };
    }
    const url = new URL(subscription.endpoint);
    const audience = `${url.protocol}//${url.host}`;
    const jwt = await createVapidJwt(vapidPrivateKeyJwk, audience, "mailto:noreply@eternytwin.lovable.app");

    const response = await fetch(subscription.endpoint, {
      method: "POST",
      headers: {
        Authorization: `vapid t=${jwt}, k=${vapidPublicKey}`,
        "Content-Type": "application/json",
        TTL: "86400",
        Urgency: "high",
      },
      body: payload,
    });

    if (!response.ok) {
      const text = await response.text();
      return { success: false, statusCode: response.status, error: text };
    }
    return { success: true, statusCode: response.status };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return { success: false, error: msg };
  }
}

// ── FCM (Firebase Cloud Messaging HTTP v1) ──

let cachedAccessToken: { token: string; expiresAt: number } | null = null;

async function getGoogleAccessToken(serviceAccount: {
  client_email: string;
  private_key: string;
  token_uri: string;
}): Promise<string> {
  if (cachedAccessToken && Date.now() < cachedAccessToken.expiresAt - 60_000) {
    return cachedAccessToken.token;
  }

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const claimSet = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: serviceAccount.token_uri,
    iat: now,
    exp: now + 3600,
  };

  const enc = (obj: unknown) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  const signingInput = `${enc(header)}.${enc(claimSet)}`;

  // Import RSA private key
  const pemContent = serviceAccount.private_key
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\n/g, "");
  const binaryKey = Uint8Array.from(atob(pemContent), (c) => c.charCodeAt(0));

  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    binaryKey,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const sig = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );

  const jwt = `${signingInput}.${btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")}`;

  const res = await fetch(serviceAccount.token_uri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google OAuth error: ${errText}`);
  }

  const data = await res.json();
  cachedAccessToken = { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

async function sendFcmPush(
  fcmToken: string,
  title: string,
  body: string,
  serviceAccount: { client_email: string; private_key: string; token_uri: string; project_id: string }
): Promise<{ success: boolean; statusCode?: number; error?: string }> {
  try {
    const accessToken = await getGoogleAccessToken(serviceAccount);

    const response = await fetch(
      `https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: {
            token: fcmToken,
            notification: { title, body },
            android: {
              priority: "high",
              notification: { icon: "ic_notification", color: "#6366f1" },
            },
            apns: {
              payload: { aps: { sound: "default", badge: 1 } },
            },
          },
        }),
      }
    );

    if (!response.ok) {
      const text = await response.text();
      return { success: false, statusCode: response.status, error: text };
    }
    return { success: true, statusCode: response.status };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return { success: false, error: msg };
  }
}

// ── Main handler ──

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Auth required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { title, body: notifBody, userId } = await req.json();
    const targetUserId = userId || user.id;
    if (targetUserId !== user.id) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get subscriptions
    const { data: subscriptions } = await supabase
      .from("push_subscriptions")
      .select("subscription_json, endpoint")
      .eq("user_id", targetUserId)
      .not("subscription_json", "is", null);

    if (!subscriptions?.length) {
      return new Response(
        JSON.stringify({ success: false, message: "No subscriptions found" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Separate FCM vs Web Push subscriptions
    const fcmSubs = subscriptions.filter((s) => s.endpoint?.startsWith("fcm://"));
    const webSubs = subscriptions.filter((s) => !s.endpoint?.startsWith("fcm://"));

    const results: { success: boolean; statusCode?: number; error?: string }[] = [];
    const notifTitle = title || "EternyTwin";
    const notifBodyText = notifBody || "";

    // ── Send FCM notifications ──
    if (fcmSubs.length > 0) {
      const firebaseJson = Deno.env.get("FIREBASE_SERVICE_ACCOUNT");
      if (firebaseJson) {
        const sa = JSON.parse(firebaseJson);
        const fcmResults = await Promise.all(
          fcmSubs.map((sub) => {
            const subJson = sub.subscription_json as any;
            const fcmToken = subJson?.token || sub.endpoint?.replace("fcm://", "");
            return sendFcmPush(fcmToken, notifTitle, notifBodyText, sa);
          })
        );
        results.push(...fcmResults);
      } else {
        console.warn("FIREBASE_SERVICE_ACCOUNT not configured, skipping FCM notifications");
        fcmSubs.forEach(() => results.push({ success: false, error: "FCM not configured" }));
      }
    }

    // ── Send Web Push notifications ──
    if (webSubs.length > 0) {
      const { data: vapidData, error: vapidError } = await supabase
        .from("vapid_keys")
        .select("public_key, private_key")
        .limit(1)
        .single();

      if (vapidError || !vapidData) {
        webSubs.forEach(() => results.push({ success: false, error: "VAPID keys not configured" }));
      } else {
        const privateKeyJwk = JSON.parse(vapidData.private_key);
        const payload = JSON.stringify({
          title: notifTitle,
          body: notifBodyText,
          tab: /promemoria/i.test(notifTitle) ? 'reminders' : /timer/i.test(notifTitle) ? 'timer' : /⏰/.test(notifTitle) ? 'alarms' : 'chat',
          icon: "/pwa-icon-192.png",
          badge: "/pwa-icon-192.png",
        });

        const webResults = await Promise.all(
          webSubs.map((sub) => sendWebPush(sub.subscription_json as any, payload, vapidData.public_key, privateKeyJwk))
        );
        results.push(...webResults);
      }
    }

    // Clean up expired subscriptions (410 Gone)
    const allSubs = [...fcmSubs, ...webSubs];
    const expiredIndexes = results
      .map((r, i) => (r.statusCode === 410 ? i : -1))
      .filter((i) => i >= 0);

    if (expiredIndexes.length > 0) {
      for (const idx of expiredIndexes) {
        const sub = allSubs[idx];
        await supabase
          .from("push_subscriptions")
          .delete()
          .eq("user_id", targetUserId)
          .eq("endpoint", sub.endpoint);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        sent: results.filter((r) => r.success).length,
        failed: results.filter((r) => !r.success).length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error in send-push:", error instanceof Error ? error.message : error);
    return new Response(JSON.stringify({ error: "Errore nell'invio della notifica. Riprova." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
