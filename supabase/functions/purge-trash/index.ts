import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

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
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
