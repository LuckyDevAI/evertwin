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

    const { userName } = await req.json();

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
        <h2 style="color: #333;">Accettazione Termini e Privacy — EternyTwin</h2>
        <p>Ciao ${userName || "Utente"},</p>
        <p>Grazie per aver accettato i seguenti termini durante la registrazione su EternyTwin:</p>
        <ul style="line-height: 2;">
          <li>🛡️ <strong>Termini del Servizio</strong> — <a href="https://eternytwin.lovable.app/privacy-terms" style="color: #6366f1;">Privacy &amp; Termini</a></li>
          <li>🛡️ <strong>Privacy Europea (GDPR)</strong> — <a href="https://eternytwin.lovable.app/privacy-policy" style="color: #6366f1;">Privacy Policy</a></li>
          <li>🍪 <strong>Solo Cookie Necessari</strong> — NON VENDIAMO LE VOSTRE INFORMAZIONI</li>
        </ul>
        <p style="margin-top: 20px; color: #666; font-size: 13px;">
          Questa email è stata inviata automaticamente come conferma della tua accettazione.
          Data: ${new Date().toLocaleDateString("it-IT", { year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>
    `;

    await transporter.sendMail({
      from: smtpFrom,
      to: user.email,
      subject: "EternyTwin — Accettazione Termini e Privacy",
      html: htmlBody,
    });

    transporter.close();

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in send-terms-email:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
