import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.10";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function generateOTP(): string {
  const array = new Uint8Array(6);
  crypto.getRandomValues(array);
  let otp = "";
  for (let i = 0; i < 6; i++) {
    otp += (array[i] % 10).toString();
  }
  return otp;
}

async function hashOTP(otp: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(otp);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = new Uint8Array(hashBuffer);
  return Array.from(hashArray)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify user auth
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

    const { heirId, anniversaryYear } = await req.json();

    // Ensure the requesting user owns this heir, and use the DB-stored email/name
    // (never trust client-supplied email — prevents email relay abuse)
    const { data: heir, error: heirError } = await supabase
      .from("heirs")
      .select("id, owner_id, heir_email, heir_name, access_granted_at")
      .eq("id", heirId)
      .eq("owner_id", user.id)
      .single();

    if (heirError || !heir || !heir.heir_email || !heir.access_granted_at) {
      return new Response(JSON.stringify({ error: "Heir not found or unauthorized" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const heirEmail = heir.heir_email;
    const escHtml = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
    const heirName = escHtml(heir.heir_name);

    // Rate limiting: max 3 tokens per heir per day
    const { data: recentTokens } = await supabase
      .from("heir_access_tokens")
      .select("id")
      .eq("heir_id", heirId)
      .gt("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    if (recentTokens && recentTokens.length >= 3) {
      return new Response(JSON.stringify({ error: "Too many OTP requests for this heir. Try again later." }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Generate OTP and hash it
    const otpPlain = generateOTP();
    const otpHash = await hashOTP(otpPlain);

    // Store hashed OTP - expires in 7 days
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const { error: insertError } = await supabase
      .from("heir_access_tokens")
      .insert({
        heir_id: heirId,
        owner_id: user.id,
        otp_code: otpHash, // stored as SHA-256 hash
        anniversary_year: anniversaryYear || new Date().getFullYear(),
        expires_at: expiresAt,
      });

    if (insertError) throw insertError;

    // Get owner profile for email context
    const { data: ownerProfile } = await supabase
      .from("profiles")
      .select("display_name, first_name, last_name")
      .eq("user_id", user.id)
      .single();

    const ownerName = escHtml(ownerProfile?.display_name
      || [ownerProfile?.first_name, ownerProfile?.last_name].filter(Boolean).join(" ")
      || user.email);

    // Send OTP via email
    const smtpPort = parseInt(Deno.env.get("SMTP_PORT") || "587");
    const smtpHost = Deno.env.get("SMTP_HOST")!;
    const smtpFrom = Deno.env.get("SMTP_FROM")!;

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: Deno.env.get("SMTP_USER"),
        pass: Deno.env.get("SMTP_PASSWORD"),
      },
      connectionTimeout: 30000,
      greetingTimeout: 15000,
      socketTimeout: 30000,
      pool: false,
    });

    await transporter.sendMail({
      from: smtpFrom,
      to: heirEmail,
      subject: `Accesso al Gemello Digitale di ${ownerName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #1a1a2e;">Accesso al Gemello Digitale</h2>
          <p>Ciao ${heirName || ""},</p>
          <p>Sei stato designato come erede digitale di <strong>${ownerName}</strong>.</p>
          <p>Il tuo codice OTP per accedere al Gemello Digitale è:</p>
          <div style="background: #f0f0f5; border-radius: 8px; padding: 16px; text-align: center; margin: 16px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1a1a2e;">${otpPlain}</span>
          </div>
          <p style="color: #666; font-size: 14px;">Questo codice scade tra 7 giorni. Non condividerlo con nessuno.</p>
        </div>
      `,
    });

    transporter.close();

    console.log(`[AUDIT] Heir OTP sent to heir ${heirId} for owner ${user.id}`);

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in send-heir-otp:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
