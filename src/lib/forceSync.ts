// Forced full account sync on every access.
// Pulls every cloud-stored preference (and loyalty cards) into localStorage so
// the device always starts from the account's latest state.
import { supabase } from "@/integrations/supabase/client";
import { PREF_KEYS, writeLocal, type PrefKey } from "@/lib/userPreferences";
import { pullVoiceProfiles } from "@/lib/voiceProfileSync";

/** Only preferences consumed from localStorage need a mirror; others load directly from the account. */
export const PREF_LOCAL_KEYS: Partial<Record<PrefKey, string>> = {
  [PREF_KEYS.cuckoo]: "cuckoo_settings",
  [PREF_KEYS.weather]: "weather_settings",
  [PREF_KEYS.workouts]: "gemello_ai_saved_workouts",
  [PREF_KEYS.wordHuntRecords]: "wordhunt_records",
  [PREF_KEYS.chessState]: "chessSavedGame",
  [PREF_KEYS.sudokuState]: "sudokuSavedGame",
  [PREF_KEYS.crosswordState]: "crosswordSavedGame",
  [PREF_KEYS.wordHuntState]: "wordhuntSavedGame",
  [PREF_KEYS.dashboard]: "functionsDashboardPrefs",
  [PREF_KEYS.voiceClone]: "voice_clone_onboarding",
  [PREF_KEYS.voiceProfiles]: "voice_clone_profiles",

};

export const SYNC_EVENT = "eterny:account-synced";

let lastRun = 0;
let running = false;

/**
 * Force-pull the account state from the cloud.
 * @param minIntervalMs skip when a sync already ran within this window (0 = always run).
 */
export async function forceAccountSync(minIntervalMs = 0): Promise<boolean> {
  if (running) return false;
  if (minIntervalMs > 0 && Date.now() - lastRun < minIntervalMs) return false;

  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user?.id;
  if (!userId) return false;

  running = true;
  try {
    const { data: prefs } = await supabase
      .from("user_preferences")
      .select("key, value")
      .eq("user_id", userId);

    for (const row of prefs ?? []) {
      const localKey = PREF_LOCAL_KEYS[row.key as PrefKey];
      if (!localKey || row.value === null || row.value === undefined) continue;
      writeLocal(localKey, row.value);
    }

    // Loyalty cards live in their own table but keep a local mirror.
    const { data: cards } = await supabase
      .from("loyalty_cards")
      .select("*")
      .eq("user_id", userId)
      .eq("is_deleted", false)
      .order("updated_at", { ascending: false });

    if (cards) {
      writeLocal(
        "loyalty_cards_v1",
        cards.map((c) => ({
          id: c.id,
          name: c.name,
          cardNumber: c.card_number,
          format: c.format,
          category: c.category,
          gradient: c.gradient,
          textColor: c.text_color,
          points: c.points,
          expiry: c.expiry,
          notes: c.notes ?? "",
          createdAt: c.created_at,
          updatedAt: c.updated_at,
          lastUsedAt: c.last_used_at ?? undefined,
        })),
      );
    }

    // Profile: theme + language follow the account across devices.
    const { data: profile } = await supabase
      .from("profiles")
      .select("theme, language")
      .eq("user_id", userId)
      .maybeSingle();

    if (profile?.theme) {
      localStorage.setItem("gemello-theme", profile.theme as string);
      window.dispatchEvent(
        new CustomEvent("gemello-theme-change", { detail: profile.theme }),
      );
    }
    if (profile?.language) {
      localStorage.setItem("gemello-language", profile.language as string);
      window.dispatchEvent(
        new CustomEvent("gemello-language-change", { detail: profile.language }),
      );
    }

    // Voice: restore the account's cloned-voice profiles into this device.
    await pullVoiceProfiles();

    lastRun = Date.now();
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { userId } }));
    return true;
  } catch {
    return false;
  } finally {
    running = false;
  }
}
