// Periodic, read-only check of the four device permissions (approximate location,
// microphone, camera, notifications). Never triggers a system prompt by itself:
// it only reads the current state and saves it to the account when it changes.
import { isCapacitorNative } from "@/lib/nativePlatform";
import { PREF_KEYS, savePreference, getUserId } from "@/lib/userPreferences";

export type PermState = "granted" | "denied" | "prompt" | "unsupported";
export interface PermissionSnapshot {
  location: PermState;
  microphone: PermState;
  camera: PermState;
  notifications: PermState;
}

export const PERMISSION_CHECK_INTERVAL_MS = 60_000;

export function normalizeState(raw: string | undefined | null): PermState {
  if (raw === "granted") return "granted";
  if (raw === "denied") return "denied";
  if (raw === "prompt" || raw === "default" || raw === "prompt-with-rationale") return "prompt";
  return "unsupported";
}

async function queryWeb(name: string): Promise<PermState> {
  try {
    if (typeof navigator === "undefined" || !navigator.permissions?.query) return "unsupported";
    const s = await navigator.permissions.query({ name: name as PermissionName });
    return normalizeState(s.state);
  } catch {
    return "unsupported";
  }
}

async function notificationState(): Promise<PermState> {
  if (isCapacitorNative()) {
    try {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const p = await LocalNotifications.checkPermissions();
      return normalizeState(p.display);
    } catch { /* fall through to web */ }
  }
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return normalizeState(Notification.permission);
}

export async function readPermissionSnapshot(): Promise<PermissionSnapshot> {
  const [location, microphone, camera, notifications] = await Promise.all([
    queryWeb("geolocation"), queryWeb("microphone"), queryWeb("camera"), notificationState(),
  ]);
  return { location, microphone, camera, notifications };
}

export function sameSnapshot(a: PermissionSnapshot | null, b: PermissionSnapshot): boolean {
  return !!a && a.location === b.location && a.microphone === b.microphone
    && a.camera === b.camera && a.notifications === b.notifications;
}

/** Starts monitoring; returns a stop function. Saves to the account only on change. */
export function startPermissionMonitor(onChange?: (s: PermissionSnapshot) => void): () => void {
  let last: PermissionSnapshot | null = null;
  let lastUser: string | null = null;
  let stopped = false;
  const statuses: PermissionStatus[] = [];

  const check = async () => {
    if (stopped) return;
    const snap = await readPermissionSnapshot();
    const user = await getUserId();
    if (stopped || (sameSnapshot(last, snap) && user === lastUser)) return;
    last = snap; lastUser = user;
    onChange?.(snap);
    if (user) {
      void savePreference(PREF_KEYS.devicePermissions, { ...snap, checkedAt: new Date().toISOString() }).catch(() => {});
    }
  };

  const onVisible = () => { if (document.visibilityState === "visible") void check(); };
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", onVisible);
  const timer = window.setInterval(() => { if (document.visibilityState === "visible") void check(); }, PERMISSION_CHECK_INTERVAL_MS);

  if (navigator.permissions?.query) {
    for (const name of ["geolocation", "microphone", "camera", "notifications"]) {
      navigator.permissions.query({ name: name as PermissionName }).then((s) => {
        if (stopped) return;
        s.onchange = () => void check();
        statuses.push(s);
      }, () => {});
    }
  }

  let removeResume: (() => void) | undefined;
  if (isCapacitorNative()) {
    void import("@capacitor/app").then(({ App }) =>
      App.addListener("appStateChange", ({ isActive }) => { if (isActive) void check(); }),
    ).then((h) => { if (stopped) void h.remove(); else removeResume = () => void h.remove(); }).catch(() => {});
  }

  void check();
  return () => {
    stopped = true;
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", onVisible);
    statuses.forEach((s) => { s.onchange = null; });
    removeResume?.();
  };
}
