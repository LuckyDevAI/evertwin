import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.10";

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

    // Verify authenticated user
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

    const { backupKey, backupDate } = await req.json();

    if (!backupKey || typeof backupKey !== "string" || backupKey.length !== 10) {
      return new Response(JSON.stringify({ error: "Invalid backup key" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userEmail = user.email;
    if (!userEmail) {
      return new Response(JSON.stringify({ error: "User email not found" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get user profile name
    const { data: profile } = await supabase
      .from("profiles")
      .select("first_name, last_name")
      .eq("user_id", user.id)
      .single();

    const userName = profile
      ? `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || userEmail
      : userEmail;

    // SMTP config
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

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 30px; border-radius: 12px; text-align: center; color: white;">
          <h1 style="margin: 0 0 10px;">🔐 Chiave di Backup</h1>
          <p style="margin: 0; opacity: 0.9;">Gemello Digitale</p>
        </div>
        <div style="padding: 30px; background: #f8f9fa; border-radius: 0 0 12px 12px;">
          <p>Ciao <strong>${userName}</strong>,</p>
          <p>Hai creato un backup del tuo Gemello Digitale il <strong>${backupDate}</strong>.</p>
          <p>Ecco la tua chiave di accesso a 10 caratteri:</p>
          <div style="background: #1a1a2e; color: #00ff88; font-family: monospace; font-size: 28px; letter-spacing: 6px; text-align: center; padding: 20px; border-radius: 8px; margin: 20px 0;">
            ${backupKey}
          </div>
          <div style="background: #fff3cd; border: 1px solid #ffc107; padding: 12px; border-radius: 8px; margin: 20px 0;">
            <strong>⚠️ Importante:</strong>
            <ul style="margin: 8px 0 0; padding-left: 20px;">
              <li>Conserva questa chiave in un luogo sicuro</li>
              <li>Senza questa chiave non potrai aprire il backup</li>
              <li>Non condividere questa chiave con nessuno</li>
            </ul>
          </div>
          <p style="color: #666; font-size: 12px; margin-top: 30px;">
            Questa email è stata inviata automaticamente da Gemello Digitale.
          </p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: smtpFrom,
      to: userEmail,
      subject: `🔐 Chiave di Backup - Gemello Digitale (${backupDate})`,
      html: htmlBody,
    });

    transporter.close();

    console.log(`[AUDIT] Backup key sent to ${userEmail} for user ${user.id}`);

    return new Response(
      JSON.stringify({ success: true, email: userEmail }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in send-backup-key:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
