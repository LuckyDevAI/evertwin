import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { forceAccountSync } from "@/lib/forceSync";
import { flushPendingPreferences } from "@/lib/userPreferences";
import { recordSessionStart } from "@/lib/authSession";

/**
 * Forces a full account sync on every access:
 * app start, sign-in / token refresh, and when the app returns to foreground.
 */
/** Ask the service worker for a fresh build so a reinstalled app never shows stale UI. */
async function refreshAppVersion() {
  try {
    if (!("serviceWorker" in navigator)) return;
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map((r) => r.update().catch(() => {})));
  } catch {
    /* best effort */
  }
}

export function useForceSync() {
  useEffect(() => {
    // Every app open: pull the latest build, then the latest account state.
    void refreshAppVersion();

    // Every access = every app start.
    void forceAccountSync();

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
        void forceAccountSync();
      }
    });

    // Closing / backgrounding the app: flush every pending write to the cloud
    // and keep the session timestamp fresh so the 30-day window survives.
    const onClosing = () => {
      recordSessionStart();
      void flushPendingPreferences();
    };

    // Returning to the app (native WebView / tab switch): throttled re-sync.
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshAppVersion();
        void forceAccountSync(10_000);
      }
      else onClosing();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", () => void forceAccountSync(10_000));
    window.addEventListener("pageshow", () => void forceAccountSync(10_000));

    // Periodic sync while the app is open: pull + flush every 30 seconds.
    const PERIODIC_SYNC_MS = 30_000;
    const syncTimer = window.setInterval(() => {
      void flushPendingPreferences();
      if (document.visibilityState === "visible") void forceAccountSync(10_000);
    }, PERIODIC_SYNC_MS);
    window.addEventListener("pagehide", onClosing);
    window.addEventListener("beforeunload", onClosing);

    return () => {
      window.clearInterval(syncTimer);
      sub.subscription.unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onClosing);
      window.removeEventListener("beforeunload", onClosing);
    };
  }, []);
}
