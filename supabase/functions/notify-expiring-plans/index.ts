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

    // Verify admin role (or the scheduled cron job using the service-role key)
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Auth required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "").trim();
    const isCron = token === supabaseServiceKey;

    if (!isCron) {
      const { data: userData, error: userError } = await supabase.auth.getUser(token);
      if (userError || !userData?.user) {
        return new Response(JSON.stringify({ error: "Invalid token" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Use user-context client so auth.uid() is set for has_role check
      const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: isAdmin } = await userClient.rpc("has_role", {
        _user_id: userData.user.id,
        _role: "admin",
      });

      if (!isAdmin) {
        return new Response(JSON.stringify({ error: "Admin access required" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Find active subscriptions expiring in exactly 10 days
    const now = new Date();
    const tenDaysLater = new Date(now);
    tenDaysLater.setDate(tenDaysLater.getDate() + 10);

    const dayStart = new Date(tenDaysLater);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(tenDaysLater);
    dayEnd.setHours(23, 59, 59, 999);

    const { data: expiringSubs, error: queryError } = await supabase
      .from("subscriptions")
      .select("user_id, plan, expires_at")
      .eq("is_active", true)
      .gte("expires_at", dayStart.toISOString())
      .lte("expires_at", dayEnd.toISOString());

    if (queryError) {
      throw new Error(`Query error: ${queryError.message}`);
    }

    if (!expiringSubs || expiringSubs.length === 0) {
      return new Response(
        JSON.stringify({ message: "No expiring plans found", sent: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get user emails from profiles
    const userIds = expiringSubs.map((s) => s.user_id);
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, email, first_name, display_name")
      .in("user_id", userIds);

    if (!profiles || profiles.length === 0) {
      return new Response(
        JSON.stringify({ message: "No profiles found", sent: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Setup SMTP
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

    const smtpFrom = Deno.env.get("SMTP_FROM")!;
    let sent = 0;
    let failed = 0;

    for (const profile of profiles) {
      if (!profile.email) continue;

      const name = profile.first_name || profile.display_name || "Utente";
      const sub = expiringSubs.find((s) => s.user_id === profile.user_id);
      const expiryDate = sub
        ? new Date(sub.expires_at).toLocaleDateString("it-IT", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          })
        : "—";

      const planLabel = sub?.plan === "free" ? "FREE 10 GIORNI" : (sub?.plan?.toUpperCase() ?? "—");

      const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; background: #0f172a; color: #e2e8f0; padding: 32px;">
  <div style="max-width: 520px; margin: 0 auto; background: #1e293b; border-radius: 12px; padding: 32px;">
    <h1 style="color: rgb(255,5,3); font-size: 22px; margin-bottom: 8px;">🔄 Rinnovo automatico in arrivo</h1>
    <p>Ciao <strong>${name}</strong>,</p>
    ${sub?.plan === "free" ? `
    <p>Il tuo piano <strong>${planLabel}</strong> su <strong>Gemello Eterno</strong> scadrà il <strong>${expiryDate}</strong>.</p>
    <p>Dopo la scadenza il tuo account verrà congelato e non potrai più accedere ai tuoi dati fino all'acquisto di un piano.</p>
    <div style="background: #334155; border-radius: 8px; padding: 16px; margin: 20px 0;">
      <p style="margin: 0 0 8px 0; font-weight: bold; color: rgb(255,5,3);">🚀 Passa a un piano premium</p>
      <p style="margin: 0; font-size: 14px;">Sblocca più spazio, funzionalità avanzate e conserva i tuoi ricordi per sempre.</p>
    </div>
    ` : `
    <p>Ci auguriamo che tu abbia apprezzato il tuo <strong>GEMELLO ETERNO</strong> e tutte le funzioni.</p>
    <p>L'abbonamento si rinnoverà automaticamente tra 10 giorni, alla stessa quota annuale. Per evitare addebiti, devi annullarlo almeno un giorno prima di ogni data di rinnovo. Per scoprire di più o per annullare, controlla il tuo abbonamento.</p>
    <p>Non sono necessarie altre azioni per mantenere il tuo abbonamento.</p>
    <div style="background: #334155; border-radius: 8px; padding: 16px; margin: 20px 0;">
      <p style="margin: 0 0 8px 0; font-weight: bold; color: rgb(255,5,3);">📱 Come gestire il rinnovo</p>
      <ul style="font-size: 13px; color: #94a3b8; margin: 8px 0 0 0; padding-left: 20px;">
        <li><strong>iPhone/iPad:</strong> Impostazioni → [tuo nome] → Abbonamenti</li>
        <li><strong>Android:</strong> Google Play → Menu → Abbonamenti</li>
      </ul>
    </div>
    `}
    <p style="margin-top: 24px;">Cordiali saluti,<br/><strong style="color: rgb(255,5,3);">Gemini Forever Team</strong></p>
    <hr style="border: none; border-top: 1px solid #334155; margin: 24px 0;">
    <p style="font-size: 12px; color: #64748b; text-align: center;">Gemello Eterno — I tuoi ricordi, per sempre.</p>
  </div>
</body>
</html>`;

      try {
        await transporter.sendMail({
          from: smtpFrom,
          to: profile.email,
          subject: sub?.plan === "free"
            ? "⏳ Il tuo piano Eterny Twin scade tra 10 giorni"
            : `🔄 Rinnovo automatico del piano ${planLabel} tra 10 giorni`,
          html,
        });
        sent++;
        console.log(`Expiry notification sent to ${profile.email}`);
      } catch (e: any) {
        failed++;
        console.error(`Failed to notify ${profile.email}:`, e.message);
      }
    }

    transporter.close();

    return new Response(
      JSON.stringify({ success: true, sent, failed, total: profiles.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("notify-expiring-plans error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
