import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type Action =
  | "list_sessions"
  | "new_session"
  | "get_session"
  | "update_session"
  | "delete_session"
  | "save_message"
  | "get_models";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const ok = (d: unknown) => new Response(JSON.stringify(d), { headers: { ...CORS, "Content-Type": "application/json" } });
const err = (msg: string, s = 400) => new Response(JSON.stringify({ error: msg }), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } }
  );

  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) return err("Non autorizzato", 401);

  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  const action = body.action as Action;

  if (action === "get_models") {
    const { data, error } = await supabase.from("gemma3_models").select("*").order("min_ram_gb");
    if (error) return err(error.message, 500);
    return ok({ models: data });
  }

  if (action === "list_sessions") {
    const { data, error } = await supabase
      .from("gemma3_sessions")
      .select("id, title, model, total_tokens, created_at, updated_at")
      .eq("user_id", user.id)
      .eq("archived", false)
      .order("updated_at", { ascending: false })
      .limit(50);
    if (error) return err(error.message, 500);
    return ok({ sessions: data });
  }

  if (action === "new_session") {
    const { model, temperature, system_prompt, max_tokens } = body as Record<string, unknown>;
    const { data, error } = await supabase
      .from("gemma3_sessions")
      .insert({
        user_id: user.id,
        model: model ?? "gemma3:1b",
        temperature: temperature ?? 0.7,
        system_prompt: system_prompt ?? null,
        max_tokens: max_tokens ?? 2048,
      })
      .select()
      .single();
    if (error) return err(error.message, 500);
    return ok({ session: data });
  }

  if (action === "get_session") {
    const { session_id } = body as { session_id: string };
    const [sRes, mRes] = await Promise.all([
      supabase.from("gemma3_sessions").select("*").eq("id", session_id).eq("user_id", user.id).single(),
      supabase.from("gemma3_messages").select("*").eq("session_id", session_id).order("created_at"),
    ]);
    if (sRes.error) return err("Sessione non trovata", 404);
    return ok({ session: sRes.data, messages: mRes.data ?? [] });
  }

  if (action === "update_session") {
    const { session_id, ...rest } = body as Record<string, unknown>;
    const allowed = ["title", "archived", "model", "temperature", "system_prompt", "max_tokens"];
    const patch = Object.fromEntries(Object.entries(rest).filter(([k]) => allowed.includes(k)));
    const { data, error } = await supabase
      .from("gemma3_sessions")
      .update(patch)
      .eq("id", session_id)
      .eq("user_id", user.id)
      .select()
      .single();
    if (error) return err(error.message, 500);
    return ok({ session: data });
  }

  if (action === "delete_session") {
    const { session_id } = body as { session_id: string };
    const { error } = await supabase
      .from("gemma3_sessions")
      .delete()
      .eq("id", session_id)
      .eq("user_id", user.id);
    if (error) return err(error.message, 500);
    return ok({ ok: true });
  }

  if (action === "save_message") {
    const { session_id, role, content, tokens_prompt, tokens_eval, duration_ms, model } =
      body as Record<string, unknown>;

    const { data: sess } = await supabase
      .from("gemma3_sessions")
      .select("id, title, total_tokens")
      .eq("id", session_id)
      .eq("user_id", user.id)
      .single();
    if (!sess) return err("Sessione non trovata", 404);

    const { data: msg, error: msgErr } = await supabase
      .from("gemma3_messages")
      .insert({ session_id, role, content, tokens_prompt, tokens_eval, duration_ms, model })
      .select()
      .single();
    if (msgErr) return err(msgErr.message, 500);

    const newTotal = (sess.total_tokens ?? 0) + ((tokens_prompt as number ?? 0) + (tokens_eval as number ?? 0));
    const updates: Record<string, unknown> = { total_tokens: newTotal };
    if (role === "user" && (sess.title === "Nuova Chat" || !sess.title)) {
      updates.title = String(content).slice(0, 65);
    }
    await supabase.from("gemma3_sessions").update(updates).eq("id", session_id);

    return ok({ message: msg });
  }

  return err(`Azione sconosciuta: ${action}`);
});