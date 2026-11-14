import type { SupabaseClient } from "@supabase/supabase-js";

/** True when the user's latest subscription is active and not expired (trial included). */
export function isSubscriptionEntitled(
  sub: { is_active?: boolean | null; expires_at?: string | null } | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!sub || !sub.is_active) return false;
  if (!sub.expires_at) return true;
  const t = Date.parse(sub.expires_at);
  return Number.isFinite(t) && t > now.getTime();
}

export async function requireEntitlement(sb: SupabaseClient, userId: string) {
  const { data } = await sb
    .from("subscriptions")
    .select("is_active,expires_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (isSubscriptionEntitled(data)) return null;
  return {
    content: [{ type: "text" as const, text: "Subscription or trial expired. Renew your plan in Gemello AGI to use this tool." }],
    isError: true,
  };
}
