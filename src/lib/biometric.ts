/**
 * Native quick unlock (Face ID / fingerprint) for the Capacitor app.
 * The session itself stays in durableSession; this is only a local gate.
 */
import { isCapacitorNative } from "@/lib/nativePlatform";

const ENABLED_KEY = "gd_quick_unlock_enabled";
const ASKED_KEY = "gd_quick_unlock_asked";

type Bio = typeof import("@capgo/capacitor-native-biometric").NativeBiometric;
// Plain wrapper: returning the plugin proxy from an async fn would trigger Promise assimilation.
async function load(): Promise<{ plugin: Bio } | null> {
  if (!isCapacitorNative()) return null;
  try {
    const m = await import("@capgo/capacitor-native-biometric");
    return { plugin: m.NativeBiometric };
  } catch {
    return null;
  }
}

export async function biometricAvailable(): Promise<boolean> {
  const b = await load();
  if (!b) return false;
  try {
    const r = await b.plugin.isAvailable({ useFallback: true });
    return !!r?.isAvailable;
  } catch {
    return false;
  }
}

export const quickUnlockEnabled = () => localStorage.getItem(ENABLED_KEY) === "1";
export const quickUnlockAsked = () => localStorage.getItem(ASKED_KEY) === "1";
export function setQuickUnlock(on: boolean) {
  localStorage.setItem(ASKED_KEY, "1");
  if (on) localStorage.setItem(ENABLED_KEY, "1");
  else localStorage.removeItem(ENABLED_KEY);
}

export async function verifyBiometric(reason = "Sblocca il tuo Gemello"): Promise<boolean> {
  const b = await load();
  if (!b) return false;
  try {
    await b.plugin.verifyIdentity({ reason, title: "Gemello Digitale", useFallback: true });
    return true;
  } catch {
    return false;
  }
}
