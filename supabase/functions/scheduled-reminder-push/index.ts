import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { safeEqual } from "../_shared/safe-equal.ts";

const ONESIGNAL_APP_ID = "82a5d4c9-72ef-4927-8fcd-9da3918b61d0";
const ONESIGNAL_API_URL = "https://onesignal.com/api/v1";

serve(async (req) => {
  try {
    // Require a shared cron secret to prevent unauthenticated abuse
    const cronSecret = Deno.env.get("CRON_SECRET");
    const provided = req.headers.get("x-cron-secret") || req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!cronSecret || !provided || !safeEqual(provided, cronSecret)) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    const onesignalKey = Deno.env.get("ONESIGNAL_REST_API_KEY");
    if (!onesignalKey) {
      console.error("ONESIGNAL_REST_API_KEY not configured");
      return new Response(JSON.stringify({ error: "Missing API key" }), { status: 500 });
    }

    const payload = {
      app_id: ONESIGNAL_APP_ID,
      headings: { en: "Ciao Gemello! 👋", it: "Ciao Gemello! 👋" },
      contents: {
        en: "Ciao Gemello, vieni a parlare un pò con me stesso",
        it: "Ciao Gemello, vieni a parlare un pò con me stesso",
      },
      // Target all subscribed users (native apps)
      included_segments: ["Subscribed Users"],
      // Open the app on tap
      url: "https://gemellodigitale.io/home",
      // iOS-specific
      ios_badgeType: "Increase",
      ios_badgeCount: 1,
    };

    const res = await fetch(`${ONESIGNAL_API_URL}/notifications`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${onesignalKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    console.log("Scheduled reminder push result:", JSON.stringify(data));

    if (!res.ok) {
      return new Response(JSON.stringify({ error: data.errors?.[0] || "OneSignal error", details: data }), {
        status: res.status,
      });
    }

    return new Response(JSON.stringify({
      success: true,
      id: data.id,
      recipients: data.recipients,
    }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    console.error("scheduled-reminder-push error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), { status: 500 });
  }
});
