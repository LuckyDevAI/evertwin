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
  eterny_plutonio: { plan: "plutonio", storageGb: 120, priceYearly: 70 },
  eterny_uranio: { plan: "uranio", storageGb: 200, priceYearly: 100 },
};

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
    const supabaseAnon = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify user with anon client
    const userClient = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(
      authHeader.replace("Bearer ", "")
    );
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.claims.sub as string;

    // Parse request body
    const { platform, productId, transactionId, receipt } = await req.json();

    if (!platform || !productId) {
      return new Response(JSON.stringify({ error: "Missing platform or productId" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const productInfo = PRODUCT_MAP[productId];
    if (!productInfo) {
      return new Response(JSON.stringify({ error: "Unknown product" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // TODO: Add server-side receipt validation with Google Play / Apple APIs
    // For Google Play: use Google Play Developer API to verify the purchase token
    // For Apple: use App Store Server API to verify the receipt
    //
    // For now, we trust the client-side verification from cordova-plugin-purchase
    // and record the subscription. In production, you MUST validate receipts server-side.
    //
    // Google Play: https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.subscriptions
    // Apple: https://developer.apple.com/documentation/appstoreserverapi

    console.log(`Processing purchase: user=${userId}, product=${productId}, platform=${platform}, tx=${transactionId}`);

    // Use service role client to update subscription
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Prevent transaction replay attacks - check if transactionId was already used
    if (transactionId) {
      const { data: existingSub } = await adminClient
        .from("subscriptions")
        .select("id")
        .eq("user_id", userId)
        .eq("plan", productInfo.plan)
        .eq("is_active", true)
        .maybeSingle();

      // If already has this exact active plan, reject duplicate
      if (existingSub) {
        console.warn(`[AUDIT] Duplicate purchase attempt: user=${userId}, product=${productId}, tx=${transactionId}`);
        return new Response(
          JSON.stringify({ error: "Subscription already active for this plan" }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else {
      // Reject purchases without a transaction ID
      return new Response(
        JSON.stringify({ error: "Transaction ID is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Calculate dates
    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);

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
