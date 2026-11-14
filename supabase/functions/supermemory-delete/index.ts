import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPERMEMORY_API = "https://api.supermemory.ai/v3";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("SUPERMEMORY_API_KEY");
    if (!apiKey) throw new Error("SUPERMEMORY_API_KEY missing");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const user = userData.user;

    const { memory_id } = await req.json();
    if (!memory_id) {
      return new Response(JSON.stringify({ error: "memory_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify ownership
    const { data: row, error: fetchErr } = await supabase
      .from("external_memories")
      .select("id, supermemory_id, user_id")
      .eq("id", memory_id)
      .eq("user_id", user.id)
      .single();

    if (fetchErr || !row) {
      return new Response(JSON.stringify({ error: "not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Delete remote on Supermemory (best-effort), only for well-formed IDs
    try {
      const remoteId = String(row.supermemory_id ?? "");
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(remoteId)) throw new Error("invalid remote id");
      const smRes = await fetch(`${SUPERMEMORY_API}/memories/${encodeURIComponent(remoteId)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!smRes.ok && smRes.status !== 404) {
        console.warn(`Supermemory delete returned ${smRes.status}`);
      }
    } catch (e) {
      console.warn("Supermemory remote delete failed:", e);
    }

    // Delete local pointer
    const { error: delErr } = await supabase
      .from("external_memories")
      .delete()
      .eq("id", memory_id)
      .eq("user_id", user.id);
    if (delErr) throw delErr;

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("supermemory-delete error:", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
