import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ONESIGNAL_APP_ID = "82a5d4c9-72ef-4927-8fcd-9da3918b61d0";
const ONESIGNAL_API_URL = "https://onesignal.com/api/v1";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const onesignalKey = Deno.env.get("ONESIGNAL_REST_API_KEY");

    if (!onesignalKey) {
      return json({ error: "ONESIGNAL_REST_API_KEY not configured" }, 500);
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify admin using user-context client so auth.uid() is set
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Auth required" }, 401);
    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: claimsErr } = await supabase.auth.getUser(token);
    if (claimsErr || !claims.user) return json({ error: "Invalid token" }, 401);

    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: isAdmin } = await userClient.rpc("has_role", { _user_id: claims.user.id, _role: "admin" });
    if (!isAdmin) return json({ error: "Admin access required" }, 403);

    const body = await req.json();
    const { action } = body;

    // ── Send notification ──
    if (action === "send") {
      const { title, message, segment, target_user_id, url, schedule, big_picture, ios_attachments, data: extraData } = body;
      if (!title) return json({ error: "Title is required" }, 400);

      const payload: Record<string, unknown> = {
        app_id: ONESIGNAL_APP_ID,
        headings: { en: title, it: title },
        contents: { en: message || "", it: message || "" },
      };

      if (url) payload.url = url;
      if (schedule) payload.send_after = schedule; // ISO 8601 datetime
      if (big_picture) payload.big_picture = big_picture; // Android large image
      if (ios_attachments) payload.ios_attachments = ios_attachments;
      if (extraData) payload.data = extraData;

      // Targeting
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
        headers: { Authorization: `Basic ${onesignalKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) return json({ error: data.errors?.[0] || "OneSignal API error", details: data }, res.status);
      return json({ success: true, id: data.id, recipients: data.recipients });
    }

    // ── Notification history ──
    if (action === "history") {
      const limit = body.limit || 20;
      const offset = body.offset || 0;
      const res = await fetch(
        `${ONESIGNAL_API_URL}/notifications?app_id=${ONESIGNAL_APP_ID}&limit=${limit}&offset=${offset}`,
        { headers: { Authorization: `Basic ${onesignalKey}` } }
      );
      const data = await res.json();
      if (!res.ok) return json({ error: "Failed to fetch history" }, res.status);
      return json({ notifications: data.notifications || [], total_count: data.total_count || 0 });
    }

    // ── Single notification detail ──
    if (action === "notification_detail") {
      const { notification_id } = body;
      if (!notification_id) return json({ error: "notification_id required" }, 400);
      const res = await fetch(
        `${ONESIGNAL_API_URL}/notifications/${notification_id}?app_id=${ONESIGNAL_APP_ID}`,
        { headers: { Authorization: `Basic ${onesignalKey}` } }
      );
      const data = await res.json();
      if (!res.ok) return json({ error: "Failed to fetch notification" }, res.status);
      return json(data);
    }

    // ── App info ──
    if (action === "info") {
      const res = await fetch(
        `${ONESIGNAL_API_URL}/apps/${ONESIGNAL_APP_ID}`,
        { headers: { Authorization: `Basic ${onesignalKey}` } }
      );
      const data = await res.json();
      if (!res.ok) return json({ error: "Failed to fetch app info" }, res.status);
      return json({
        players: data.players || 0,
        messageable_players: data.messageable_players || 0,
        gcm_key: data.gcm_key ? "configured" : "missing",
        apns_certificates: data.apns_env ? data.apns_env : "missing",
        created_at: data.created_at,
        updated_at: data.updated_at,
      });
    }

    // ── List players/devices ──
    if (action === "players") {
      const limit = body.limit || 50;
      const offset = body.offset || 0;
      const res = await fetch(
        `${ONESIGNAL_API_URL}/players?app_id=${ONESIGNAL_APP_ID}&limit=${limit}&offset=${offset}`,
        { headers: { Authorization: `Basic ${onesignalKey}` } }
      );
      const data = await res.json();
      if (!res.ok) return json({ error: "Failed to fetch players" }, res.status);
      return json({
        players: (data.players || []).map((p: Record<string, unknown>) => ({
          id: p.id,
          device_type: p.device_type, // 0=iOS, 1=Android, 5=Chrome, 6=Safari, 7=Firefox
          external_user_id: p.external_user_id,
          last_active: p.last_active,
          created_at: p.created_at,
          session_count: p.session_count,
          language: p.language,
          device_os: p.device_os,
          device_model: p.device_model,
          invalid_identifier: p.invalid_identifier,
          notification_types: p.notification_types,
        })),
        total_count: data.total_count || 0,
        offset,
      });
    }

    // ── Single player detail ──
    if (action === "player_detail") {
      const { player_id } = body;
      if (!player_id) return json({ error: "player_id required" }, 400);
      const res = await fetch(
        `${ONESIGNAL_API_URL}/players/${player_id}?app_id=${ONESIGNAL_APP_ID}`,
        { headers: { Authorization: `Basic ${onesignalKey}` } }
      );
      const data = await res.json();
      if (!res.ok) return json({ error: "Failed to fetch player" }, res.status);
      return json(data);
    }

    // ── Cancel notification ──
    if (action === "cancel") {
      const { notification_id } = body;
      if (!notification_id) return json({ error: "notification_id required" }, 400);
      const res = await fetch(
        `${ONESIGNAL_API_URL}/notifications/${notification_id}?app_id=${ONESIGNAL_APP_ID}`,
        { method: "DELETE", headers: { Authorization: `Basic ${onesignalKey}` } }
      );
      const data = await res.json();
      return json({ success: data.success ?? false });
    }

    // ── Notification outcomes ──
    if (action === "outcomes") {
      const names = body.outcome_names || "os__session_duration.count,os__click.count";
      const res = await fetch(
        `${ONESIGNAL_API_URL}/apps/${ONESIGNAL_APP_ID}/outcomes?outcome_names=${names}`,
        { headers: { Authorization: `Basic ${onesignalKey}` } }
      );
      const data = await res.json();
      if (!res.ok) return json({ error: "Failed to fetch outcomes" }, res.status);
      return json({ outcomes: data.outcomes || [] });
    }

    return json({ error: "Invalid action" }, 400);
  } catch (error: unknown) {
    console.error("onesignal-push error:", error instanceof Error ? error.message : error);
    return json({ error: "Internal server error" }, 500);
  }
});
