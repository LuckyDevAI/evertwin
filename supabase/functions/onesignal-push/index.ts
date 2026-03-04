import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ONESIGNAL_APP_ID = "82a5d4c9-72ef-4927-8fcd-9da3918b61d0";
const ONESIGNAL_API_URL = "https://onesignal.com/api/v1";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const onesignalKey = Deno.env.get("ONESIGNAL_REST_API_KEY");

    if (!onesignalKey) {
      return new Response(JSON.stringify({ error: "ONESIGNAL_REST_API_KEY not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Auth required" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: claimsErr } = await supabase.auth.getUser(token);
    if (claimsErr || !claims.user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: claims.user.id, _role: "admin" });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    // ── Send notification ──
    if (action === "send") {
      const { title, message, segment, target_user_id, url } = body;
      if (!title) {
        return new Response(JSON.stringify({ error: "Title is required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const payload: Record<string, unknown> = {
        app_id: ONESIGNAL_APP_ID,
        headings: { en: title },
        contents: { en: message || "" },
      };

      if (url) payload.url = url;

      // Target: specific user, segment, or all
      if (target_user_id) {
        payload.include_aliases = { external_id: [target_user_id] };
        payload.target_channel = "push";
      } else if (segment && segment !== "all") {
        payload.included_segments = [segment];
      } else {
        payload.included_segments = ["Subscribed Users"];
      }

      const res = await fetch(`${ONESIGNAL_API_URL}/notifications`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${onesignalKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        return new Response(JSON.stringify({ error: data.errors?.[0] || "OneSignal API error", details: data }), {
          status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({
        success: true,
        id: data.id,
        recipients: data.recipients,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // ── Get notification history ──
    if (action === "history") {
      const limit = body.limit || 10;
      const offset = body.offset || 0;
      const res = await fetch(
        `${ONESIGNAL_API_URL}/notifications?app_id=${ONESIGNAL_APP_ID}&limit=${limit}&offset=${offset}`,
        { headers: { Authorization: `Basic ${onesignalKey}` } }
      );
      const data = await res.json();
      if (!res.ok) {
        return new Response(JSON.stringify({ error: "Failed to fetch history" }), {
          status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({
        notifications: data.notifications || [],
        total_count: data.total_count || 0,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // ── Get app info (subscribers count) ──
    if (action === "info") {
      const res = await fetch(
        `${ONESIGNAL_API_URL}/apps/${ONESIGNAL_APP_ID}`,
        { headers: { Authorization: `Basic ${onesignalKey}` } }
      );
      const data = await res.json();
      if (!res.ok) {
        return new Response(JSON.stringify({ error: "Failed to fetch app info" }), {
          status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({
        players: data.players || 0,
        messageable_players: data.messageable_players || 0,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // ── Cancel notification ──
    if (action === "cancel") {
      const { notification_id } = body;
      if (!notification_id) {
        return new Response(JSON.stringify({ error: "notification_id required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const res = await fetch(
        `${ONESIGNAL_API_URL}/notifications/${notification_id}?app_id=${ONESIGNAL_APP_ID}`,
        { method: "DELETE", headers: { Authorization: `Basic ${onesignalKey}` } }
      );
      const data = await res.json();
      return new Response(JSON.stringify({ success: data.success ?? false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("onesignal-push error:", error instanceof Error ? error.message : error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
