// Generic per-account cloud sync for settings & light state.
// Everything stored here follows the account across desktop, web and native devices.
// Backed by the `user_preferences` table (RLS: each user sees only their own rows).
import { supabase } from "@/integrations/supabase/client";

export const PREF_KEYS = {
  cuckoo: "cuckoo_settings",
  weather: "weather_settings",
  workouts: "saved_workouts",
  workoutAge: "workout_age",
  wordHuntRecords: "wordhunt_records",
  chessState: "chess_state",
  sudokuState: "sudoku_state",
  crosswordState: "crossword_state",
  wordHuntState: "wordhunt_state",
  dashboard: "dashboard_prefs",
  voiceClone: "voice_clone_onboarding",
  voiceProfiles: "voice_clone_profiles",
  personalPiperVoice: "personal_piper_voice",
  biometricSetup: "biometric_setup_handled",
  cibusFood: "cibus_food_preferences",
  devicePermissions: "device_permissions_status",


} as const;

export type PrefKey = (typeof PREF_KEYS)[keyof typeof PREF_KEYS];

export async function getUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

/** Read a preference from the cloud. Returns null when absent or signed out. */
export async function loadPreference<T>(key: PrefKey): Promise<T | null> {
  const userId = await getUserId();
  if (!userId) return null;
  const { data, error } = await supabase
    .from("user_preferences")
    .select("value")
    .eq("user_id", userId)
    .eq("key", key)
    .maybeSingle();
  if (error || !data) return null;
  return (data.value ?? null) as T | null;
}

/** Write a preference to the cloud (no-op when signed out). */
export async function savePreference<T>(key: PrefKey, value: T): Promise<void> {
  const userId = await getUserId();
  if (!userId) return;
  await supabase
    .from("user_preferences")
    .upsert(
      { user_id: userId, key, value: value as unknown as never },
      { onConflict: "user_id,key" },
    );
}

export async function deletePreference(key: PrefKey): Promise<void> {
  const userId = await getUserId();
  if (!userId) return;
  await supabase.from("user_preferences").delete().eq("user_id", userId).eq("key", key);
}

/* ------------------------------------------------------------------ */
/* localStorage-backed helpers: instant local read + cloud sync        */
/* ------------------------------------------------------------------ */

export function readLocal<T>(storageKey: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal<T>(storageKey: string, value: T): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    /* quota / private mode */
  }
}

/**
 * Persist locally (immediate) and to the cloud (debounced, best-effort).
 */
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const pending = new Map<string, unknown>();
export function persist<T>(storageKey: string, prefKey: PrefKey, value: T, delay = 600): void {
  writeLocal(storageKey, value);
  pending.set(prefKey, value);
  const existing = timers.get(prefKey);
  if (existing) clearTimeout(existing);
  timers.set(
    prefKey,
    setTimeout(() => {
      timers.delete(prefKey);
      pending.delete(prefKey);
      void savePreference(prefKey, value).catch(() => {});
    }, delay),
  );
}

/**
 * Flush every debounced write immediately.
 * Called when the app is closing / going to background so nothing is lost.
 */
export async function flushPendingPreferences(): Promise<void> {
  const entries = Array.from(pending.entries());
  pending.clear();
  timers.forEach((t) => clearTimeout(t));
  timers.clear();
  await Promise.all(
    entries.map(([key, value]) =>
      savePreference(key as PrefKey, value).catch(() => {}),
    ),
  );
}

/**
 * Hydrate a value on mount: prefers the cloud copy when the user is signed in,
 * otherwise keeps (and uploads) the local copy so nothing is lost on first login.
 */
export async function hydrate<T>(
  storageKey: string,
  prefKey: PrefKey,
  localValue: T,
  isEmpty: (v: T) => boolean,
): Promise<T> {
  const userId = await getUserId();
  if (!userId) return localValue;
  const cloud = await loadPreference<T>(prefKey);
  if (cloud !== null && !(isEmpty(cloud as T))) {
    writeLocal(storageKey, cloud);
    return cloud;
  }
  if (!isEmpty(localValue)) {
    await savePreference(prefKey, localValue).catch(() => {});
  }
  return localValue;
}
