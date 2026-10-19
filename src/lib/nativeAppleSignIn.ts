import { supabase } from "@/integrations/supabase/client";

/**
 * Native "Sign in with Apple" via WebToNative bridge (iOS system sheet with
 * Face ID). Returns true when a session was created, false when the native
 * bridge is unavailable or did not answer in time (caller falls back to web
 * OAuth). A late native answer still signs the user in: the auth listener on
 * the login page picks up the new session.
 */
export function hasNativeAppleSignIn(): boolean {
  const w = window as any;
  return Boolean(w.WTN?.isIosApp && w.WTN?.socialLogin?.apple?.login);
}

function pickToken(e: any): string | null {
  if (!e || typeof e !== "object") return null;
  const candidates = [
    e.idToken, e.identityToken, e.id_token, e.token,
    e.data?.idToken, e.data?.identityToken, e.data?.id_token, e.data?.token,
  ];
  const t = candidates.find((v) => typeof v === "string" && v.split(".").length === 3);
  return t ?? null;
}

const DIAG_KEY = "eterny_apple_native_diag";
function diag(status: string, extra?: string) {
  try {
    localStorage.setItem(DIAG_KEY, JSON.stringify({ status, extra, at: new Date().toISOString() }));
  } catch { /* ignore */ }
  console.info("[AppleNative]", status, extra ?? "");
}

export function nativeAppleSignIn(timeoutMs = 10_000): Promise<boolean> {
  return new Promise((resolve) => {
    if (!hasNativeAppleSignIn()) return resolve(false);
    let done = false;
    const finish = (v: boolean) => { if (!done) { done = true; resolve(v); } };
    // If the native sheet never answers (feature not enabled in the app
    // build), don't keep the user waiting: fall back to the web flow quickly.
    const timer = setTimeout(() => { diag("no_native_response"); finish(false); }, timeoutMs);
    try {
      diag("requested");
      (window as any).WTN.socialLogin.apple.login({
        scope: "name email",
        callback: async (e: any) => {
          clearTimeout(timer);
          const token = pickToken(e);
          if (!token) {
            diag("no_token", JSON.stringify(Object.keys(e ?? {})));
            return finish(false);
          }
          const { error } = await supabase.auth.signInWithIdToken({ provider: "apple", token });
          if (error) diag("id_token_rejected", error.message);
          else diag("ok");
          finish(!error);
        },
      });
    } catch (err) {
      clearTimeout(timer);
      diag("bridge_error", String(err));
      finish(false);
    }
  });
}
