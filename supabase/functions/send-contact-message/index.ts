import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import nodemailer from "npm:nodemailer@6.9.10";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const RECIPIENTS: Record<string, string> = {
  info: "info@mailcripty.com",
  support: "support@mailcripty.com",
};

// Simple in-memory rate limit: max 3 messages / 10 minutes per key
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 3;
const hits = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_WINDOW) {
    hits.set(key, list);
    return true;
  }
  list.push(now);
  hits.set(key, list);
  return false;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return new Response(JSON.stringify({ error: "Richiesta non valida" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const subject = String(body.subject ?? "").trim();
    const message = String(body.message ?? "").trim();
    const target = body.target === "support" ? "support" : "info";
    const context = String(body.context ?? "").trim().slice(0, 4000);

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    if (
      name.length < 2 || name.length > 120 ||
      !emailOk || email.length > 200 ||
      subject.length < 2 || subject.length > 200 ||
      message.length < 10 || message.length > 5000
    ) {
      return new Response(JSON.stringify({ error: "Compila tutti i campi correttamente." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("cf-connecting-ip") ||
      "unknown";
    if (rateLimited(`${ip}|${email.toLowerCase()}`)) {
      return new Response(
        JSON.stringify({ error: "Hai inviato troppi messaggi. Riprova tra qualche minuto." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Save every request in the database first (so nothing is lost if email fails)
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: saved, error: saveErr } = await admin
      .from("contact_messages")
      .insert({ target, name, email, subject, message, context: context || null, ip })
      .select("id")
      .single();
    if (saveErr) console.error("contact_messages insert error:", saveErr.message);

    const smtpHost = Deno.env.get("SMTP_HOST");
    const smtpFrom = Deno.env.get("SMTP_FROM");
    if (!smtpHost || !smtpFrom) {
      if (saved) {
        return new Response(JSON.stringify({ success: true, saved: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "Servizio email non configurato." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const smtpPort = parseInt(Deno.env.get("SMTP_PORT") || "587");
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
    });

    const html = `
      <h2>Nuovo messaggio dal modulo di contatto</h2>
      <p><strong>Nome:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Oggetto:</strong> ${escapeHtml(subject)}</p>
      <p><strong>Messaggio:</strong></p>
      <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
      ${context ? `<hr /><p><strong>Conversazione con il gemello digitale:</strong></p><pre style="white-space:pre-wrap;font-family:inherit">${escapeHtml(context)}</pre>` : ""}
    `;

    try {
      await transporter.sendMail({
        from: smtpFrom,
        to: RECIPIENTS[target],
        replyTo: `${name} <${email}>`,
        subject: `[${target === "support" ? "Assistenza" : "Contatti"}] ${subject}`,
        html,
      });
      if (saved) {
        await admin.from("contact_messages").update({ email_sent: true }).eq("id", saved.id);
      }
    } catch (mailErr) {
      console.error("SMTP error:", mailErr instanceof Error ? mailErr.message : mailErr);
      if (!saved) throw mailErr;
    } finally {
      transporter.close();
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("send-contact-message error:", msg);
    return new Response(JSON.stringify({ error: "Invio non riuscito. Riprova più tardi." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
