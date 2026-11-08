import { supabase } from "@/integrations/supabase/client";
import { PREF_KEYS } from "@/lib/userPreferences";
import { isPlatformAuthenticatorAvailable } from "@/lib/webauthn";

export interface BiometricSetupState {
  supported: boolean;
  enabled: boolean;
  handled: boolean;
}

const handledKey = (userId: string) => `gemello:biometric-setup:${userId}`;
const handledAccounts = new Set<string>();

function wasHandledLocally(userId: string): boolean {
  try {
    return handledAccounts.has(userId) || localStorage.getItem(handledKey(userId)) === "1";
  } catch {
    return handledAccounts.has(userId);
  }
}

export function shouldOfferBiometricSetup(state: BiometricSetupState): boolean {
  return state.supported && !state.enabled && !state.handled;
}

export async function loadBiometricSetup(userId: string): Promise<BiometricSetupState> {
  const [supported, credentials, preference] = await Promise.all([
    isPlatformAuthenticatorAvailable(),
    supabase.from("webauthn_credentials").select("id").eq("user_id", userId).limit(1),
    supabase.from("user_preferences").select("value").eq("user_id", userId)
      .eq("key", PREF_KEYS.biometricSetup).maybeSingle(),
  ]);
  // Unknown status is not proof that biometrics are disabled.
  if (credentials.error) throw credentials.error;
  if (preference.error) throw preference.error;
  return {
    supported,
    enabled: (credentials.data?.length ?? 0) > 0,
    handled: preference.data?.value === true || wasHandledLocally(userId),
  };
}

export async function rememberBiometricSetup(userId: string): Promise<void> {
  handledAccounts.add(userId);
  try { localStorage.setItem(handledKey(userId), "1"); } catch { /* storage unavailable */ }
  const { error } = await supabase.from("user_preferences").upsert(
    { user_id: userId, key: PREF_KEYS.biometricSetup, value: true },
    { onConflict: "user_id,key" },
  );
  if (error) throw error;
}