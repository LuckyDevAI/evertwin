import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.10";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Generate a 6-digit OTP
function generateOTP(): string {
  const array = new Uint8Array(6);
  crypto.getRandomValues(array);
  let otp = "";
  for (let i = 0; i < 6; i++) {
    otp += (array[i] % 10).toString();
  }
  return otp;
}

// SHA-256 hash (matching DB function hash_otp_code)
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

    const { userId } = await req.json();

    // Ensure the requesting user matches the target userId
    if (user.id !== userId) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Always send to the authenticated user's verified email — never trust client-supplied address
    const email = user.email;
    if (!email) {
      return new Response(JSON.stringify({ error: "No email on account" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Rate limiting: max 5 OTPs per 10 minutes
    const { data: recentTokens } = await supabase
      .from("health_access_tokens")
      .select("id")
      .eq("user_id", userId)
      .gt("created_at", new Date(Date.now() - 10 * 60 * 1000).toISOString());

    if (recentTokens && recentTokens.length >= 5) {
      return new Response(JSON.stringify({ error: "Too many OTP requests. Try again later." }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Generate OTP and hash it
    const otpPlain = generateOTP();
    const otpHash = await hashOTP(otpPlain);

    // Store hashed OTP
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 min
    const { error: insertError } = await supabase
      .from("health_access_tokens")
      .insert({
        user_id: userId,
        otp_code: otpHash, // stored as SHA-256 hash
        expires_at: expiresAt,
      });

    if (insertError) throw insertError;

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
      tls: { rejectUnauthorized: false },
    });

    await transporter.sendMail({
      from: smtpFrom,
      to: email,
      subject: "Codice OTP - Sezione Salute",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #1a1a2e;">Codice di accesso Sezione Salute</h2>
          <p>Il tuo codice OTP è:</p>
          <div style="background: #f0f0f5; border-radius: 8px; padding: 16px; text-align: center; margin: 16px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1a1a2e;">${otpPlain}</span>
          </div>
          <p style="color: #666; font-size: 14px;">Questo codice scade tra 10 minuti. Non condividerlo con nessuno.</p>
        </div>
      `,
    });

    transporter.close();

    console.log(`[AUDIT] Health OTP sent to user ${userId}`);

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in send-health-otp:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
