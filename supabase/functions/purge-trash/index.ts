import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isAdminUser } from "../_shared/is-admin.ts";
import { safeEqual } from "../_shared/safe-equal.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const TABLES = [
  "memories", "stories", "music_preferences", "work_experiences",
  "sport_activities", "social_content", "saved_chats", "health_documents",
  "tips", "reminders", "routines", "grocery_items", "videos",
  "voice_samples", "alarms", "todos", "heirs",
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify caller is admin (or the scheduled cron job using the service-role key)
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Non autorizzato" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const bearer = authHeader.replace("Bearer ", "").trim();
    const isCron = !!serviceRoleKey && safeEqual(bearer, serviceRoleKey);

    if (!isCron) {
      const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      });

      const { data: { user } } = await callerClient.auth.getUser();
      if (!user) {
        return new Response(JSON.stringify({ error: "Non autorizzato" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const isAdmin = await isAdminUser(user.id);

      if (!isAdmin) {
        return new Response(JSON.stringify({ error: "Accesso negato: ruolo admin richiesto" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Use service role for deletions
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    let totalDeleted = 0;
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    for (const table of TABLES) {
      const { data, error } = await supabase
        .from(table)
        .delete()
        .eq("is_deleted", true)
        .lt("deleted_at", cutoff)
        .select("id");

      if (!error && data) {
        totalDeleted += data.length;
      }
    }

    console.log(`Purge-trash: permanently deleted ${totalDeleted} items`);

    return new Response(
      JSON.stringify({ success: true, deleted: totalDeleted }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("Purge-trash error:", err);
    return new Response(
      JSON.stringify({ error: "Errore interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
