// Robust per-account profile writes (theme, language, avatar, ...).
//
// On some native WebViews (Android in particular) local storage can be wiped
// between app launches, so every preference MUST reach the account row in the
// cloud. A plain `.update()` silently affects zero rows when the profile row
// does not exist yet — the setting then looks saved but is lost on reopen.
// This helper always resolves the user, updates, and creates the row when missing.
import { supabase } from "@/integrations/supabase/client";

type ProfileFields = Record<string, unknown>;

export async function updateProfileFields(fields: ProfileFields): Promise<boolean> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    let userId = sessionData.session?.user?.id ?? null;
    let email = sessionData.session?.user?.email ?? null;

    if (!userId) {
      const { data } = await supabase.auth.getUser();
      userId = data.user?.id ?? null;
      email = data.user?.email ?? null;
    }
    if (!userId) return false;

    const { data: updated, error } = await (supabase.from("profiles") as any)
      .update(fields)
      .eq("user_id", userId)
      .select("user_id");

    if (!error && updated && updated.length > 0) return true;

    // No row yet (or update blocked): create it with the same values.
    const { error: insertError } = await (supabase.from("profiles") as any)
      .insert({ user_id: userId, email, ...fields });

    return !insertError;
  } catch {
    return false;
  }
}
