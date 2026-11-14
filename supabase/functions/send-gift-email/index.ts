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

    // The gift email is delivered only to the sender's own confirmed mailbox,
    // so the app can never be used to email arbitrary third parties.
    const senderEmail = user.email_confirmed_at ? (user.email || "").trim() : "";
    if (!senderEmail) {
      return new Response(JSON.stringify({ error: "Conferma prima la tua email per inviare un regalo" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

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

    // Allowlist piani validi (case-insensitive)
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count: sentToday } = await supabase
      .from("gift_email_log")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", since);
    if ((sentToday ?? 0) >= 5) {
      return new Response(JSON.stringify({ error: "Limite giornaliero di regali raggiunto (5). Riprova domani." }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    await supabase.from("gift_email_log").insert({ user_id: user.id });

    const ALLOWED_PLANS = ["argento", "oro", "platino", "palladio", "uranio", "plutonio", "einstenio"];
    const planNormalized = String(planLabel).trim().toLowerCase();
    if (!ALLOWED_PLANS.includes(planNormalized)) {
      return new Response(JSON.stringify({ error: "Piano non valido" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // HTML-escape per prevenire injection nei template email
    const esc = (s: string) =>
      String(s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const rawFromName = (senderName || "Un amico").toString().slice(0, 80);
    const fromName = esc(rawFromName);
    const safePlanLabel = esc(planNormalized.toUpperCase());
    const safeSubjectName = rawFromName.replace(/[\r\n<>]/g, "").slice(0, 80);
    const safeSubjectPlan = planNormalized.toUpperCase().replace(/[\r\n<>]/g, "");

    const logoUrl = "https://eternytwin.lovable.app/pwa-icon-192.png";


    const htmlBody = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:'Roboto Condensed',Arial,sans-serif;background:#0f172a;color:#e2e8f0;padding:40px 20px;text-align:center;margin:0;">
  <div style="max-width:520px;margin:0 auto;background:linear-gradient(180deg,#1e293b 0%,#0f172a 100%);border-radius:20px;padding:40px 32px;border:1px solid rgba(3,5,255,0.25);box-shadow:0 0 40px rgba(3,5,255,0.1),0 0 80px rgba(255,5,3,0.05);">
    
    <div style="margin-bottom:24px;">
      <img src="${logoUrl}" alt="Gemello AGI" width="80" height="80" style="border-radius:16px;box-shadow:0 0 20px rgba(5,255,3,0.3);" />
    </div>

    <p style="font-size:14px;color:#94a3b8;margin:0 0 16px 0;">Ecco il tuo regalo pronto: inoltra questa email a <strong style="color:#FFD700;">${esc(String(recipientEmail).slice(0, 254))}</strong>.</p>
    <h1 style="color:#FFD700;font-size:30px;margin:0 0 8px 0;letter-spacing:0.5px;">🎁 Hai ricevuto un regalo!</h1>
    
    <p style="font-size:18px;color:#e2e8f0;margin:12px 0 4px 0;">
      <strong style="color:#FFD700;">${fromName}</strong> ti ha regalato un abbonamento
    </p>
    
    <div style="background:#0f172a;border-radius:12px;padding:20px;margin:20px 0;border:1px solid rgba(5,255,3,0.2);">
      <p style="font-size:13px;color:#94a3b8;margin:0 0 4px 0;text-transform:uppercase;letter-spacing:1px;">Piano regalo</p>
      <p style="font-size:26px;font-weight:bold;margin:0;background:linear-gradient(90deg,rgb(255,5,3),rgb(5,255,3),rgb(3,5,255));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">
        Gemello AGI – ${safePlanLabel}
      </p>
    </div>


    <p style="color:#94a3b8;font-size:14px;margin-bottom:28px;">
      Scarica l'app Gemello AGI e attiva il tuo piano regalo!
    </p>

    <div style="margin:24px 0;">
      <a href="https://apps.apple.com/it/app/gemello-3ai/id6759787229" style="display:inline-block;margin:8px;padding:14px 28px;background:linear-gradient(135deg,#FFD700,#FFA500);color:#0f172a;font-weight:bold;border-radius:10px;text-decoration:none;font-size:15px;box-shadow:0 4px 15px rgba(255,215,0,0.3);">
        📱 App Store
      </a>
      <a href="https://play.google.com/store/apps/details?id=com.gemellodigitale.app" style="display:inline-block;margin:8px;padding:14px 28px;background:linear-gradient(135deg,rgb(5,255,3),rgb(3,5,255));color:#0f172a;font-weight:bold;border-radius:10px;text-decoration:none;font-size:15px;box-shadow:0 4px 15px rgba(5,255,3,0.3);">
        📱 Google Play
      </a>
    </div>

    <div style="margin-top:32px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.06);">
      <p style="color:#64748b;font-size:12px;margin:0;">
        Gemello AI – La tua identità digitale per sempre<br>
        <a href="https://gemellodigitale.io" style="color:rgb(3,5,255);text-decoration:none;">gemellodigitale.io</a>
      </p>
    </div>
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
    });

    await transporter.sendMail({
      from: Deno.env.get("SMTP_FROM")!,
      to: senderEmail,
      subject: `🎁 ${safeSubjectName} ti ha regalato un abbonamento Gemello AGI – Piano ${safeSubjectPlan}`,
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
