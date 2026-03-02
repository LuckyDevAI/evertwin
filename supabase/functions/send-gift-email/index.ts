import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.10";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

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

    const { recipientEmail, planLabel, senderName } = await req.json();

    if (!recipientEmail || !planLabel) {
      return new Response(JSON.stringify({ error: "Email e piano richiesti" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      return new Response(JSON.stringify({ error: "Email non valida" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const fromName = senderName || "Un amico";

    const htmlBody = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:'Roboto Condensed',Arial,sans-serif;background:#0f172a;color:#e2e8f0;padding:40px 20px;text-align:center;">
  <div style="max-width:500px;margin:0 auto;background:#1e293b;border-radius:16px;padding:32px;border:1px solid rgba(0,212,255,0.2);">
    <h1 style="color:#FFD700;font-size:28px;margin-bottom:8px;">🎁 Hai ricevuto un regalo!</h1>
    <p style="font-size:18px;color:#e2e8f0;margin-bottom:4px;">
      <strong>${fromName}</strong> ti ha regalato un abbonamento
    </p>
    <p style="font-size:24px;font-weight:bold;color:#00d4ff;margin:16px 0;">
      Gemello 3AI – Piano ${planLabel}
    </p>
    <p style="color:#94a3b8;font-size:14px;margin-bottom:24px;">
      Scarica l'app Gemello AI e attiva il tuo piano regalo!
    </p>
    <div style="margin:24px 0;">
      <a href="https://apps.apple.com" style="display:inline-block;margin:8px;padding:12px 24px;background:#FFD700;color:#0f172a;font-weight:bold;border-radius:8px;text-decoration:none;">
        📱 App Store
      </a>
      <a href="https://play.google.com" style="display:inline-block;margin:8px;padding:12px 24px;background:#00d4ff;color:#0f172a;font-weight:bold;border-radius:8px;text-decoration:none;">
        📱 Google Play
      </a>
    </div>
    <p style="color:#64748b;font-size:12px;margin-top:24px;">
      Gemello AI – La tua identità digitale per sempre<br>
      <a href="https://gemellodigitale.io" style="color:#00d4ff;">gemellodigitale.io</a>
    </p>
  </div>
</body>
</html>`;

    const smtpPort = parseInt(Deno.env.get("SMTP_PORT") || "587");
    const transporter = nodemailer.createTransport({
      host: Deno.env.get("SMTP_HOST")!,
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
      from: Deno.env.get("SMTP_FROM")!,
      to: recipientEmail,
      subject: `🎁 ${fromName} ti ha regalato un abbonamento Gemello 3AI – Piano ${planLabel}`,
      html: htmlBody,
    });

    transporter.close();

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in send-gift-email:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
