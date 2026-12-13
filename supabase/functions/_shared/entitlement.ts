import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/** Server-side plan gate: true when the user has an active plan/trial (admins always). */
export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await admin.rpc("has_active_subscription", { _user_id: userId });
  if (error) { console.error("entitlement check failed"); return false; }
  return data === true;
}

export function subscriptionRequiredResponse(cors: Record<string, string>): Response {
  return new Response(JSON.stringify({ error: "subscription_required", message: "Piano o prova scaduti: rinnova per continuare." }), {
    status: 402, headers: { ...cors, "Content-Type": "application/json" },
  });
}
