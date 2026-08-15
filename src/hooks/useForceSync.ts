import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { forceAccountSync } from "@/lib/forceSync";
import { flushPendingPreferences } from "@/lib/userPreferences";
import { recordSessionStart } from "@/lib/authSession";

/**
 * Forces a full account sync on every access:
 * app start, sign-in / token refresh, and when the app returns to foreground.
 */
export function useForceSync() {
  useEffect(() => {
    // Every access = every app start.
    void forceAccountSync();

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
        void forceAccountSync();
      }
    });

    // Returning to the app (native WebView / tab switch): throttled re-sync.
    const onForeground = () => {
      if (document.visibilityState === "visible") void forceAccountSync(60_000);
    };
    document.addEventListener("visibilitychange", onForeground);
    window.addEventListener("focus", onForeground);
    window.addEventListener("pageshow", onForeground);

    return () => {
      sub.subscription.unsubscribe();
      document.removeEventListener("visibilitychange", onForeground);
      window.removeEventListener("focus", onForeground);
      window.removeEventListener("pageshow", onForeground);
    };
  }, []);
}
