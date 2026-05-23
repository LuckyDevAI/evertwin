import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPERMEMORY_API = "https://api.supermemory.ai/v3";

interface IngestBody {
  content?: string;
  url?: string;
  platform?: string;
  title?: string;
  tags?: string[];
  privacy_tier?: "local" | "private" | "training";
  metadata?: Record<string, unknown>;
}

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

    const body = (await req.json()) as IngestBody;
    if (!body.content && !body.url) {
      return new Response(JSON.stringify({ error: "content or url required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // privacy: 'local' MUST NEVER leave the device. Hard reject.
    if (body.privacy_tier === "local") {
      return new Response(JSON.stringify({ error: "local-tier content cannot be sent to Supermemory" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Send to Supermemory
    const smPayload: Record<string, unknown> = {
      content: body.content ?? body.url,
      endUserId: user.id,
      containerTag: `user:${user.id}`,
      metadata: {
        platform: body.platform ?? "unknown",
        source_url: body.url ?? null,
        privacy_tier: body.privacy_tier ?? "training",
        ...(body.metadata ?? {}),
      },
      containerTags: [`user:${user.id}`, body.platform ?? "unknown"],
    };

    const smRes = await fetch(`${SUPERMEMORY_API}/memories`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(smPayload),
    });

    const smData = await smRes.json();
    if (!smRes.ok) {
      throw new Error(`Supermemory ingest failed [${smRes.status}]: ${JSON.stringify(smData)}`);
    }

    const smId = smData.id ?? smData.memoryId ?? smData.memory_id;
    if (!smId) throw new Error(`Supermemory returned no id: ${JSON.stringify(smData)}`);

    const summary = (body.content ?? body.url ?? "").slice(0, 280);
    const sizeBytes = new TextEncoder().encode(body.content ?? "").length;

    // Save lightweight pointer in Supabase
    const { data: row, error: insertErr } = await supabase
      .from("external_memories")
      .insert({
        user_id: user.id,
        supermemory_id: String(smId),
        source_url: body.url ?? null,
        platform: body.platform ?? null,
        title: body.title ?? null,
        summary,
        tags: body.tags ?? [],
        size_bytes: sizeBytes,
        privacy_tier: body.privacy_tier ?? "training",
      })
      .select()
      .single();

    if (insertErr) throw insertErr;

    return new Response(JSON.stringify({ ok: true, memory: row }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("supermemory-ingest error:", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
