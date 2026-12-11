import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isAdminUser } from "../_shared/is-admin.ts";
import { verifiedStoreMetadata, existingSubscriptionMetadata } from "./subscription-metadata.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Map store product IDs to plan details
const PRODUCT_MAP: Record<string, { plan: string; storageGb: number; priceYearly: number; isLifetime?: boolean }> = {
  eterny_argent: { plan: "argento", storageGb: 5, priceYearly: 10 },
  eterny_oro: { plan: "oro", storageGb: 15, priceYearly: 20 },
  eterny_platino: { plan: "platino", storageGb: 30, priceYearly: 30 },
  eterny_palladio: { plan: "palladio", storageGb: 70, priceYearly: 50 },
  eterny_uranio: { plan: "uranio", storageGb: 120, priceYearly: 70 },
  eterny_plutonio: { plan: "plutonio", storageGb: 200, priceYearly: 100 },
  eterny_einstenio_lifetime: { plan: "einstenio", storageGb: 300, priceYearly: 991, isLifetime: true },
};

// ── Apple App Store Server API v2 ──────────────────────────────

// Wrap a SEC1 "EC PRIVATE KEY" (P-256) body into a PKCS#8 container so that
// WebCrypto can import it. Apple normally issues PKCS#8, but keys re-exported
// with openssl (or pasted with escaped newlines) often arrive in SEC1 form.
function sec1ToPkcs8(sec1: Uint8Array): Uint8Array {
  // PKCS#8 prefix for id-ecPublicKey + prime256v1, followed by the SEC1 blob
  // wrapped in an OCTET STRING.
  const algId = [
    0x30, 0x13,
    0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01, // id-ecPublicKey
    0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07, // prime256v1
  ];

  const derLen = (len: number): number[] => {
    if (len < 0x80) return [len];
    if (len < 0x100) return [0x81, len];
    return [0x82, (len >> 8) & 0xff, len & 0xff];
  };

  const octet = [0x04, ...derLen(sec1.length), ...sec1];
  const version = [0x02, 0x01, 0x00];
  const body = [...version, ...algId, ...octet];
  return new Uint8Array([0x30, ...derLen(body.length), ...body]);
}

async function importApplePrivateKey(pemContents: string): Promise<CryptoKey> {
  // Normalise: strip surrounding quotes and turn literal "\n" into real newlines
  let pem = (pemContents ?? "").trim();
  if (
    (pem.startsWith('"') && pem.endsWith('"')) ||
    (pem.startsWith("'") && pem.endsWith("'"))
  ) {
    pem = pem.slice(1, -1);
  }
  pem = pem.replace(/\\r/g, "").replace(/\\n/g, "\n");

  const isSec1 = /BEGIN EC PRIVATE KEY/.test(pem);

  // Strip any PEM header/footer and all whitespace
  const stripped = pem
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s/g, "");

  // Accept base64url-encoded secrets too
  const b64 = stripped.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);

  let raw: Uint8Array;
  try {
    raw = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
  } catch {
    throw new Error(
      "APPLE_IAP_PRIVATE_KEY is not valid base64 — re-paste the .p8 file contents",
    );
  }

  const candidates = isSec1 ? [sec1ToPkcs8(raw), raw] : [raw, sec1ToPkcs8(raw)];

  let lastErr: unknown;
  for (const der of candidates) {
    try {
      return await crypto.subtle.importKey(
        "pkcs8",
        der,
        { name: "ECDSA", namedCurve: "P-256" },
        false,
        ["sign"],
      );
    } catch (err) {
      lastErr = err;
    }
  }

  throw new Error(
    `APPLE_IAP_PRIVATE_KEY could not be imported as an ES256 key (${
      (lastErr as Error)?.message ?? lastErr
    }). Paste the whole .p8 file, including the BEGIN/END lines.`,
  );
}

// Admin diagnostics: never returns or logs any part of the key itself.
async function diagnoseAppleKey(): Promise<Record<string, unknown>> {
  const raw = Deno.env.get("APPLE_IAP_PRIVATE_KEY") ?? "";
  const keyId = Deno.env.get("APPLE_IAP_KEY_ID") ?? "";
  const issuerId = Deno.env.get("APPLE_IAP_ISSUER_ID") ?? "";

  const normalised = raw.trim().replace(/\\r/g, "").replace(/\\n/g, "\n");
  const body = normalised
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s/g, "");

  const result: Record<string, unknown> = {
    present: raw.length > 0,
    length: raw.length,
    hasBeginLine: /-----BEGIN [^-]+-----/.test(normalised),
    hasEndLine: /-----END [^-]+-----/.test(normalised),
    detectedFormat: /BEGIN EC PRIVATE KEY/.test(normalised)
      ? "sec1"
      : /BEGIN PRIVATE KEY/.test(normalised)
      ? "pkcs8"
      : "no-pem-header",
    base64BodyLength: body.length,
    looksBase64: /^[A-Za-z0-9+/_\-=]*$/.test(body),
    keyIdLength: keyId.length,
    keyIdLooksValid: /^[A-Z0-9]{10}$/.test(keyId.trim()),
    keyIdMatchesUploaded: keyId.trim() === "PXA6HPXS4H",
    issuerIdLooksValid:
      /^[0-9a-fA-F-]{36}$/.test(issuerId.trim()),
    importOk: false,
    signOk: false,
  };

  try {
    const key = await importApplePrivateKey(raw);
    result.importOk = true;
    await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      new TextEncoder().encode("diagnostic"),
    );
    result.signOk = true;
  } catch (err) {
    result.errorName = (err as Error)?.name ?? "Error";
    result.errorMessage = String((err as Error)?.message ?? err).slice(0, 300);
  }

  return result;
}


function base64url(input: Uint8Array): string {
  return btoa(String.fromCharCode(...input))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// Apple accepts two JWT shapes depending on the key type:
//  - "team": App Store Connect API key → iss = issuer id (+ bid)
//  - "inapp": In-App Purchase key → no iss, bid identifies the app
type AppleJwtVariant = "team" | "inapp";

async function createAppleJWT(variant: AppleJwtVariant = "team"): Promise<string> {
  const keyId = (Deno.env.get("APPLE_IAP_KEY_ID") ?? "").trim();
  const issuerId = (Deno.env.get("APPLE_IAP_ISSUER_ID") ?? "").trim();
  const privateKeyPem = Deno.env.get("APPLE_IAP_PRIVATE_KEY")!;

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "ES256", kid: keyId, typ: "JWT" };
  const payload: Record<string, unknown> = {
    iat: now,
    exp: now + 3600, // 1 hour
    aud: "appstoreconnect-v1",
    bid: "com.lucadev3ai.gemellodigitale", // App bundle ID
  };
  if (variant === "team") payload.iss = issuerId;


  const enc = new TextEncoder();
  const headerB64 = base64url(enc.encode(JSON.stringify(header)));
  const payloadB64 = base64url(enc.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await importApplePrivateKey(privateKeyPem);
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    enc.encode(signingInput)
  );

  const sigB64 = base64url(new Uint8Array(signature));
  return `${signingInput}.${sigB64}`;
}

// ── Google Play Android Publisher API v3 ────────────────────────

function pemToBinary(pem: string): Uint8Array {
  const stripped = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\s/g, "");
  return Uint8Array.from(atob(stripped), (c) => c.charCodeAt(0));
}

async function createGoogleAccessToken(): Promise<string> {
  const saJson = Deno.env.get("GOOGLE_PLAY_SERVICE_ACCOUNT");
  if (!saJson) throw new Error("GOOGLE_PLAY_SERVICE_ACCOUNT not configured");
  let sa: { client_email: string; private_key: string };
  try {
    sa = JSON.parse(saJson);
  } catch {
    throw new Error("GOOGLE_PLAY_SERVICE_ACCOUNT is not valid JSON");
  }

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const payload = {
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  };

  const enc = new TextEncoder();
  const headerB64 = base64url(enc.encode(JSON.stringify(header)));
  const payloadB64 = base64url(enc.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToBinary(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    enc.encode(signingInput)
  );

  const jwt = `${signingInput}.${base64url(new Uint8Array(signature))}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error(`Google OAuth failed: ${tokenRes.status} ${await tokenRes.text()}`);
  }
  const { access_token } = await tokenRes.json();
  return access_token;
}

async function verifyGoogleSubscription(
  productId: string,
  purchaseToken: string
): Promise<{ valid: boolean; expiresDate?: number; reason?: string; metadata?: ReturnType<typeof verifiedStoreMetadata> }> {
  try {
    const packageName = Deno.env.get("GOOGLE_PLAY_PACKAGE_NAME");
    if (!packageName) {
      console.error("GOOGLE_PLAY_PACKAGE_NAME not configured");
      return { valid: false, reason: "config_missing" };
    }

    const accessToken = await createGoogleAccessToken();

    const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const bodyText = await res.text();
    console.log("Google Play API response:", res.status, bodyText);

    if (!res.ok) {
      return { valid: false, reason: `http_${res.status}` };
    }

    const data = JSON.parse(bodyText);

    // paymentState: 0 = pending, 1 = received, 2 = free trial, 3 = pending deferred upgrade/downgrade
    if (data.paymentState !== 1 && data.paymentState !== 2) {
      return { valid: false, reason: `paymentState_${data.paymentState}` };
    }

    // cancelReason: 0 = user cancelled, 1 = system, 2 = replaced, 3 = developer cancelled
    // We accept active even if user cancelled (still valid until expiry)

    const expiresDate = data.expiryTimeMillis ? Number(data.expiryTimeMillis) : undefined;
    if (expiresDate && expiresDate < Date.now()) {
      return { valid: false, reason: "expired" };
    }

    // Acknowledge the purchase if not already acknowledged
    if (data.acknowledgementState === 0) {
      const ackUrl = `${url}:acknowledge`;
      const ackRes = await fetch(ackUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });
      if (!ackRes.ok) {
        console.warn("Acknowledge failed:", ackRes.status, await ackRes.text());
      } else {
        console.log("Purchase acknowledged");
      }
    }

    return { valid: true, expiresDate, metadata: verifiedStoreMetadata("android", data) };
  } catch (err) {
    console.error("Google verification error:", err);
    return { valid: false, reason: "exception" };
  }
}

async function verifyAppleTransaction(transactionId: string): Promise<{ valid: boolean; productId?: string; expiresDate?: number; reason?: string; detail?: string; metadata?: ReturnType<typeof verifiedStoreMetadata> }> {
  // Pre-flight: verify Apple secrets are configured
  const keyId = Deno.env.get("APPLE_IAP_KEY_ID");
  const issuerId = Deno.env.get("APPLE_IAP_ISSUER_ID");
  const privateKey = Deno.env.get("APPLE_IAP_PRIVATE_KEY");
  const secretsPresent = {
    APPLE_IAP_KEY_ID: !!keyId,
    APPLE_IAP_ISSUER_ID: !!issuerId,
    APPLE_IAP_PRIVATE_KEY: !!privateKey,
    APPLE_IAP_PRIVATE_KEY_len: privateKey?.length ?? 0,
  };
  console.log(`[APPLE] Secrets presence: ${JSON.stringify(secretsPresent)}`);
  if (!keyId || !issuerId || !privateKey) {
    console.error(`[APPLE] Missing Apple IAP secrets — cannot validate transaction ${transactionId}`);
    return { valid: false, reason: "missing_secrets", detail: JSON.stringify(secretsPresent) };
  }

  let jwtTeam: string;
  let jwtInapp: string;
  try {
    jwtTeam = await createAppleJWT("team");
    jwtInapp = await createAppleJWT("inapp");
    console.log(`[APPLE] JWT created OK (len=${jwtTeam.length}) for tx=${transactionId}`);
  } catch (err: any) {
    console.error(`[APPLE] JWT creation FAILED: ${err?.message || err}`);
    return { valid: false, reason: "jwt_creation_failed", detail: String(err?.message || err) };
  }

  const baseEnvs: Array<{ name: "production" | "sandbox"; url: string }> = [
    { name: "production", url: `https://api.storekit.itunes.apple.com/inApps/v1/transactions/${transactionId}` },
    { name: "sandbox", url: `https://api.storekit-sandbox.itunes.apple.com/inApps/v1/transactions/${transactionId}` },
  ];

  // Try the App Store Connect key shape first, then the In-App Purchase key shape.
  const environments = [
    ...baseEnvs.map((e) => ({ ...e, name: `${e.name}` as const, jwt: jwtTeam, variant: "team" })),
    ...baseEnvs.map((e) => ({ ...e, name: `${e.name}` as const, jwt: jwtInapp, variant: "inapp" })),
  ];

  const attempts: Array<{ env: string; status: number; bodySnippet?: string }> = [];

  try {
    for (const env of environments) {
      console.log(`[APPLE] → Calling ${env.name} (${env.variant}): ${env.url}`);
      let res: Response;
      try {
        res = await fetch(env.url, { headers: { Authorization: `Bearer ${env.jwt}` } });
      } catch (fetchErr: any) {
        console.error(`[APPLE] Network error on ${env.name}: ${fetchErr?.message || fetchErr}`);
        attempts.push({ env: env.name, status: -1, bodySnippet: String(fetchErr?.message || fetchErr) });
        continue;
      }

      console.log(`[APPLE] ← ${env.name} status=${res.status}`);

      if (res.status === 200) {
        const data = await res.json();
        const signedTx = data.signedTransactionInfo;
        if (!signedTx) {
          console.error(`[APPLE] ${env.name} 200 but missing signedTransactionInfo: ${JSON.stringify(data).slice(0, 300)}`);
          attempts.push({ env: env.name, status: 200, bodySnippet: "missing_signedTransactionInfo" });
          continue;
        }
        const parts = signedTx.split(".");
        const txPayload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
        console.log(`[APPLE] ✓ ${env.name} verified — productId=${txPayload.productId}, env=${txPayload.environment}, bundleId=${txPayload.bundleId}`);
        return { valid: true, productId: txPayload.productId, expiresDate: txPayload.expiresDate, metadata: verifiedStoreMetadata("ios", txPayload) };
      }

      // Read body for diagnostics (Apple returns JSON with errorCode + errorMessage)
      let bodyText = "";
      try { bodyText = await res.text(); } catch { /* ignore */ }
      const snippet = bodyText.slice(0, 500);
      attempts.push({ env: `${env.name}:${env.variant}`, status: res.status, bodySnippet: snippet });
      console.error(`[APPLE] ✗ ${env.name} status=${res.status} body=${snippet}`);

      if (res.status === 404) continue; // try next environment
      if (res.status === 401) {
        console.error(`[APPLE] 401 Unauthorized — JWT rejected by Apple. Check APPLE_IAP_KEY_ID / ISSUER_ID / PRIVATE_KEY / bundle id.`);
        continue;
      }
      // For other non-2xx, still try fallback
    }

    const detail = JSON.stringify(attempts);
    console.error(`[APPLE] All environments failed for tx=${transactionId} — attempts=${detail}`);
    return { valid: false, reason: "all_envs_failed", detail };
  } catch (err: any) {
    console.error(`[APPLE] Unexpected verification error: ${err?.message || err}`);
    return { valid: false, reason: "exception", detail: String(err?.message || err) };
  }
}

// ── Main handler ───────────────────────────────────────────────

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await adminClient.auth.getUser(token);
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = userData.user.id;

    // Parse request body
    const { action, platform, productId, transactionId, receipt, restore } = await req.json();

    // Admin-only self-diagnosis of the Apple signing key (no secret material returned)
    if (action === "diagnose_apple_key") {
      if (!(await isAdminUser(userId))) {
        return new Response(JSON.stringify({ error: "Forbidden" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify(await diagnoseAppleKey()), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }


    if (platform !== "ios" && platform !== "android") {
      return new Response(JSON.stringify({ error: "Unsupported platform" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!platform || !productId) {
      return new Response(JSON.stringify({ error: "Missing platform or productId" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!transactionId) {
      return new Response(
        JSON.stringify({ error: "Transaction ID is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let productInfo = PRODUCT_MAP[productId];
    if (!productInfo) {
      return new Response(JSON.stringify({ error: "Unknown product" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }


    console.log(`Processing purchase: user=${userId}, product=${productId}, platform=${platform}, tx=${transactionId}, restore=${!!restore}`);

    // Calculate dates
    const now = new Date();
    let metadata: ReturnType<typeof verifiedStoreMetadata>;
    const expiresAt = new Date(now);
    if (productInfo.isLifetime) {
      // Lifetime plan: set expiry far in the future (year 9999)
      expiresAt.setFullYear(9999, 11, 31);
    } else {
      expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    }

    // ── Server-side receipt validation ──
    if (platform === "ios") {
      const appleResult = await verifyAppleTransaction(transactionId);
      if (!appleResult.valid) {
        console.error(`[AUDIT] Apple verification FAILED: user=${userId}, tx=${transactionId}, product=${productId}, reason=${appleResult.reason}, detail=${appleResult.detail}`);
        return new Response(
          JSON.stringify({
            error: "Verifica Apple fallita. Contatta il supporto.",
            reason: appleResult.reason,
            detail: appleResult.detail,
          }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      // Apple is authoritative: if the store reports a different product than the
      // client claimed (bridge returning a stale/other transaction), grant the plan
      // Apple actually verified instead of rejecting the purchase.
      if (appleResult.productId && appleResult.productId !== productId) {
        const verifiedInfo = PRODUCT_MAP[appleResult.productId];
        if (!verifiedInfo) {
          console.error(`[AUDIT] Product mismatch, unknown Apple product: claimed=${productId}, actual=${appleResult.productId}`);
          return new Response(
            JSON.stringify({ error: "Product mismatch" }),
            { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        console.warn(`[AUDIT] Product mismatch resolved in favour of Apple: claimed=${productId}, actual=${appleResult.productId}`);
        productInfo = verifiedInfo;
        expiresAt.setTime(now.getTime());
        if (verifiedInfo.isLifetime) {
          expiresAt.setFullYear(9999, 11, 31);
        } else {
          expiresAt.setFullYear(expiresAt.getFullYear() + 1);
        }
      }


      if (appleResult.expiresDate) {
        const verifiedExpiry = new Date(Number(appleResult.expiresDate));
        if (!Number.isNaN(verifiedExpiry.getTime())) {
          expiresAt.setTime(verifiedExpiry.getTime());
        }
      }

      console.log(`Apple verification OK: product=${appleResult.productId}`);
      metadata = appleResult.metadata!;
    } else if (platform === "android") {
      // Android sends purchaseToken as transactionId
      const googleResult = await verifyGoogleSubscription(productId, transactionId);
      if (!googleResult.valid) {
        console.error(`[AUDIT] Google verification FAILED: user=${userId}, tx=${transactionId}, reason=${googleResult.reason}`);
        return new Response(
          JSON.stringify({ error: "Verifica Google Play fallita. Contatta il supporto." }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (googleResult.expiresDate) {
        expiresAt.setTime(googleResult.expiresDate);
      }
      console.log(`Google verification OK: product=${productId}, expires=${expiresAt.toISOString()}`);
      metadata = googleResult.metadata!;
    }

    // Prevent duplicate active subscriptions for same plan
    const { data: existingSub } = await adminClient
      .from("subscriptions")
      .select("id, source, starts_at, expires_at, paid_at")
      .eq("user_id", userId)
      .eq("plan", productInfo.plan)
      .eq("is_active", true)
      .maybeSingle();

    if (existingSub) {
      const { error: updateError } = await adminClient.from("subscriptions")
        .update(existingSubscriptionMetadata(existingSub, metadata!, expiresAt.toISOString()))
        .eq("id", existingSub.id).eq("user_id", userId);
      if (updateError) throw new Error("Failed to update verified subscription metadata");
      // Idempotent: Apple/StoreKit 2 may resend the same transaction. Treat as success.
      console.log(`[IAP] Idempotent re-validation: user=${userId}, product=${productId}, tx=${transactionId} — already active, returning success`);
      return new Response(
        JSON.stringify({
          success: true,
          plan: productInfo.plan,
          storage_limit_gb: productInfo.storageGb,
          alreadyActive: true,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Deactivate any existing active subscription
    await adminClient
      .from("subscriptions")
      .update({ is_active: false })
      .eq("user_id", userId)
      .eq("is_active", true);

    // Create new subscription
    const { error: insertError } = await adminClient.from("subscriptions").insert({
      user_id: userId,
      plan: productInfo.plan,
      storage_limit_gb: productInfo.storageGb,
      price_yearly: productInfo.priceYearly,
      is_active: true,
      starts_at: metadata!.starts_at || now.toISOString(),
      source: metadata!.source,
      paid_at: metadata!.paid_at,
      expires_at: expiresAt.toISOString(),
    });

    if (insertError) {
      console.error("Failed to create subscription:", insertError);
      return new Response(
        JSON.stringify({ error: "Failed to activate subscription" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Subscription activated: ${productInfo.plan} for user ${userId}`);

    return new Response(
      JSON.stringify({
        success: true,
        plan: productInfo.plan,
        storage_limit_gb: productInfo.storageGb,
        expires_at: expiresAt.toISOString(),
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("Validate purchase error:", err);
    return new Response(
      JSON.stringify({ error: "Errore nella validazione dell'acquisto. Riprova." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
