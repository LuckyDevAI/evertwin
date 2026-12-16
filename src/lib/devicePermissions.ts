// Explicit, user-initiated permission requests (one per button tap).
// Each function triggers the real system prompt only for that permission.
import { isCapacitorNative } from "@/lib/nativePlatform";
import { getApproximatePosition } from "@/lib/geo";
import { readPermissionSnapshot, type PermState, type PermissionSnapshot } from "@/lib/permissionMonitor";
import { PREF_KEYS, savePreference, getUserId } from "@/lib/userPreferences";

export type PermKind = keyof PermissionSnapshot;
// Increment only when the permission onboarding requirements change.
export const PERMISSIONS_WELCOME_KEY = "gemello-permissions-welcome-v2";

export function shouldShowPermissionsWelcome(completed: boolean, native: boolean, snapshot: PermissionSnapshot): boolean {
  return !completed || (native && Object.values(snapshot).some((state) => state !== "granted"));
}

/** Only supported app-specific settings; never undocumented iOS settings URLs. */
export async function openDevicePermissionSettings(): Promise<boolean> {
  if (!isCapacitorNative()) return false;
  try {
    const { NativeSettings, AndroidSettings, IOSSettings } = await import("capacitor-native-settings");
    const result = await NativeSettings.open({ optionAndroid: AndroidSettings.ApplicationDetails, optionIOS: IOSSettings.App });
    return result.status === true;
  } catch { return false; }
}

async function mediaRequest(constraints: MediaStreamConstraints): Promise<boolean> {
  if (!navigator.mediaDevices?.getUserMedia) return false;
  try {
    const s = await navigator.mediaDevices.getUserMedia(constraints);
    s.getTracks().forEach((t) => t.stop());
    return true;
  } catch { return false; }
}

async function notificationsRequest(): Promise<boolean> {
  if (isCapacitorNative()) {
    try {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      return (await LocalNotifications.requestPermissions()).display === "granted";
    } catch { /* web fallback */ }
  }
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  try { return (await Notification.requestPermission()) === "granted"; } catch { return false; }
}

export async function requestDevicePermission(kind: PermKind): Promise<PermState> {
  let ok = false;
  if (kind === "camera") ok = await mediaRequest({ video: true });
  else if (kind === "microphone") ok = await mediaRequest({ audio: true });
  else if (kind === "location") ok = await getApproximatePosition({ timeout: 15000 }).then(() => true, () => false);
  else ok = await notificationsRequest();
  const snap = await readPermissionSnapshot();
  const state = snap[kind];
  const result = ok ? "granted" : state;
  if (await getUserId()) void savePreference(PREF_KEYS.devicePermissions, { ...snap, [kind]: result, checkedAt: new Date().toISOString() }).catch(() => {});
  return result;
}
