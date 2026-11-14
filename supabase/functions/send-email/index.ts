import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.10";
import { isAdminUser } from "../_shared/is-admin.ts";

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

    // Verify admin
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

    const isAdmin = await isAdminUser(user.id);

    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Admin role required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { to, subject, body, sendToAll } = await req.json();

    if (!subject || !body) {
      return new Response(JSON.stringify({ error: "Subject and body required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get recipients
    let recipients: string[] = [];
    if (sendToAll) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("email")
        .not("email", "is", null);
      recipients = (profiles || []).map((p: any) => p.email).filter(Boolean);
    } else if (Array.isArray(to) && to.length > 0) {
      const requested = to.filter((e: unknown) => typeof e === "string" && e.includes("@")).map((e: string) => e.trim().toLowerCase()).slice(0, 500);
      const { data: known } = await supabase.from("profiles").select("email").in("email", requested);
      const allowed = new Set((known || []).map((p: any) => String(p.email).toLowerCase()));
      recipients = requested.filter((e: string) => allowed.has(e));
      if (recipients.length === 0) {
        return new Response(JSON.stringify({ error: "Recipients must be registered users" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else {
      return new Response(JSON.stringify({ error: "No recipients specified" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // SMTP config via nodemailer with robust settings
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

    // Sanitize HTML: strip dangerous tags and attributes
    const sanitizedBody = body
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
      .replace(/<object[\s\S]*?<\/object>/gi, '')
      .replace(/<embed[\s\S]*?>/gi, '')
      .replace(/<link[\s\S]*?>/gi, '')
      .replace(/\son\w+\s*=\s*["'][^"']*["']/gi, '')
      .replace(/\son\w+\s*=\s*[^\s>]*/gi, '')
      .replace(/javascript\s*:/gi, 'blocked:')
      .replace(/vbscript\s*:/gi, 'blocked:');

    let sent = 0;
    let failed = 0;
    const errors: string[] = [];

    // Send all emails using a single connection attempt per recipient
    for (const recipient of recipients) {
      try {
        console.log(`Sending email via ${smtpHost}:${smtpPort}...`);
        await transporter.sendMail({
          from: smtpFrom,
          to: recipient,
          subject,
          html: sanitizedBody,
        });
        sent++;
        console.log("Email sent successfully");
      } catch (e: any) {
        failed++;
        errors.push(`${recipient}: ${e.message}`);
        console.error("Failed to send to a recipient:", String(e?.message ?? "").replace(/[^\s@]+@[^\s@]+/g, "[redacted]"));
      }
    }

    transporter.close();

    return new Response(
      JSON.stringify({ success: true, sent, failed, total: recipients.length, errors: errors.slice(0, 5) }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in send-email:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
