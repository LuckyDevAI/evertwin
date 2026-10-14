import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { syncNativeBiometricSecret } from "@/lib/nativeBiometric";
import { isSessionExpired, recordSessionStart, clearSessionStart } from "@/lib/authSession";

/**
 * Keeps the Supabase auth session alive across app resume events.
 *
 * iOS WKWebView (WebToNative) frequently suspends timers when the app is
 * backgrounded, so Supabase's built-in autoRefreshToken can miss its window
 * and the user finds themselves logged out on the next open. This hook
 * proactively calls refreshSession on visibilitychange / focus / pageshow,
 * and enforces the rolling 30-day window.
 */
export function useSessionKeepAlive() {
  useEffect(() => {
    let refreshing = false;

    const tick = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        // Enforce 30-day rolling window
        if (isSessionExpired()) {
          await supabase.auth.signOut();
          clearSessionStart();
          return;
        }

        // Refresh if token expires in less than 5 minutes
        const expiresAt = (session.expires_at ?? 0) * 1000;
        const msLeft = expiresAt - Date.now();
        if (msLeft < 5 * 60 * 1000) {
          const { error } = await supabase.auth.refreshSession();
          if (error) {
            console.warn("[SessionKeepAlive] refresh failed:", error.message);
          }
        }
        recordSessionStart();
      } catch (e) {
        console.warn("[SessionKeepAlive] tick error:", e);
      } finally {
        refreshing = false;
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === "TOKEN_REFRESHED" || event === "SIGNED_IN") && session) {
        void syncNativeBiometricSecret(session.refresh_token, session.user?.email);
      }
    });

    const onVisibility = () => {
      if (document.visibilityState === "visible") void tick();
    };

    // Initial + periodic every 10 min while app is open
    void tick();
    const interval = setInterval(tick, 10 * 60 * 1000);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", tick);
    window.addEventListener("pageshow", tick);

    return () => {
      clearInterval(interval);
      subscription.unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", tick);
      window.removeEventListener("pageshow", tick);
    };
  }, []);
}
