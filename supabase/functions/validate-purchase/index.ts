import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Map store product IDs to plan details
const PRODUCT_MAP: Record<string, { plan: string; storageGb: number; priceYearly: number }> = {
  eterny_argento: { plan: "argento", storageGb: 5, priceYearly: 10 },
  eterny_oro: { plan: "oro", storageGb: 15, priceYearly: 20 },
  eterny_platino: { plan: "platino", storageGb: 30, priceYearly: 30 },
  eterny_palladio: { plan: "palladio", storageGb: 70, priceYearly: 50 },
  eterny_uranio: { plan: "uranio", storageGb: 120, priceYearly: 70 },
  eterny_plutonio: { plan: "plutonio", storageGb: 200, priceYearly: 100 },
};

// ── Apple App Store Server API v2 ──────────────────────────────

async function importApplePrivateKey(pemContents: string): Promise<CryptoKey> {
  // Strip PEM header/footer and whitespace
  const stripped = pemContents
    .replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\s/g, "");

  const binaryDer = Uint8Array.from(atob(stripped), (c) => c.charCodeAt(0));

  return crypto.subtle.importKey(
    "pkcs8",
    binaryDer,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
}

function base64url(input: Uint8Array): string {
  return btoa(String.fromCharCode(...input))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function createAppleJWT(): Promise<string> {
  const keyId = Deno.env.get("APPLE_IAP_KEY_ID")!;
  const issuerId = Deno.env.get("APPLE_IAP_ISSUER_ID")!;
  const privateKeyPem = Deno.env.get("APPLE_IAP_PRIVATE_KEY")!;

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "ES256", kid: keyId, typ: "JWT" };
  const payload = {
    iss: issuerId,
    iat: now,
    exp: now + 3600, // 1 hour
    aud: "appstoreconnect-v1",
    bid: "com.eterny.app", // Your app bundle ID
  };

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

async function verifyAppleTransaction(transactionId: string): Promise<{ valid: boolean; productId?: string; expiresDate?: number }> {
  try {
    const jwt = await createAppleJWT();

    // Use production URL; fall back to sandbox if 4xx
    const urls = [
      `https://api.storekit.itunes.apple.com/inApps/v1/transactions/${transactionId}`,
      `https://api.storekit-sandbox.itunes.apple.com/inApps/v1/transactions/${transactionId}`,
    ];

    for (const url of urls) {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${jwt}` },
      });

      if (res.status === 404) continue; // try next environment
      if (!res.ok) {
        console.error(`Apple API ${url} returned ${res.status}: ${await res.text()}`);
        continue;
      }

      const data = await res.json();
      // The response contains a JWS-signed transaction; decode the payload
      const signedTx = data.signedTransactionInfo;
      if (!signedTx) return { valid: false };

      // Decode JWS payload (middle part) — Apple signs it, we trust their endpoint
      const parts = signedTx.split(".");
      const txPayload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));

      console.log("Apple transaction payload:", JSON.stringify(txPayload));

      return {
        valid: true,
        productId: txPayload.productId,
        expiresDate: txPayload.expiresDate,
      };
    }

    return { valid: false };
  } catch (err) {
    console.error("Apple verification error:", err);
    return { valid: false };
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
    const { platform, productId, transactionId, receipt, restore } = await req.json();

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

    const productInfo = PRODUCT_MAP[productId];
    if (!productInfo) {
      return new Response(JSON.stringify({ error: "Unknown product" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Processing purchase: user=${userId}, product=${productId}, platform=${platform}, tx=${transactionId}, restore=${!!restore}`);

    // Calculate dates
    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);

    // ── Server-side receipt validation ──
    if (platform === "ios") {
      const appleResult = await verifyAppleTransaction(transactionId);
      if (!appleResult.valid) {
        console.error(`[AUDIT] Apple verification FAILED: user=${userId}, tx=${transactionId}`);
        return new Response(
          JSON.stringify({ error: "Verifica Apple fallita. Contatta il supporto." }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      // Verify the product matches what the client claims
      if (appleResult.productId && appleResult.productId !== productId) {
        console.error(`[AUDIT] Product mismatch: claimed=${productId}, actual=${appleResult.productId}`);
        return new Response(
          JSON.stringify({ error: "Product mismatch" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (appleResult.expiresDate) {
        const verifiedExpiry = new Date(Number(appleResult.expiresDate));
        if (!Number.isNaN(verifiedExpiry.getTime())) {
          expiresAt.setTime(verifiedExpiry.getTime());
        }
      }

      console.log(`Apple verification OK: product=${appleResult.productId}`);
    }
    // TODO: Add Google Play verification when credentials are available

    // Prevent duplicate active subscriptions for same plan
    const { data: existingSub } = await adminClient
      .from("subscriptions")
      .select("id")
      .eq("user_id", userId)
      .eq("plan", productInfo.plan)
      .eq("is_active", true)
      .maybeSingle();

    if (existingSub) {
      console.warn(`[AUDIT] Duplicate purchase attempt: user=${userId}, product=${productId}, tx=${transactionId}`);
      return new Response(
        JSON.stringify({ error: "Subscription already active for this plan" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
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
      starts_at: now.toISOString(),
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
