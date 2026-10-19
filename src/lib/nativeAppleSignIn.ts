import { supabase } from "@/integrations/supabase/client";

/**
 * Native "Sign in with Apple" via WebToNative bridge (iOS system sheet with
 * Face ID). Returns true when a session was created, false when the native
 * bridge is unavailable or did not return a usable token (caller falls back
 * to web OAuth).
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

export function nativeAppleSignIn(timeoutMs = 90_000): Promise<boolean> {
  return new Promise((resolve) => {
    if (!hasNativeAppleSignIn()) return resolve(false);
    let done = false;
    const finish = (v: boolean) => { if (!done) { done = true; resolve(v); } };
    const timer = setTimeout(() => finish(false), timeoutMs);
    try {
      (window as any).WTN.socialLogin.apple.login({
        scope: "name email",
        callback: async (e: any) => {
          clearTimeout(timer);
          const token = pickToken(e);
          if (!token) return finish(false);
          const { error } = await supabase.auth.signInWithIdToken({ provider: "apple", token });
          if (error) console.warn("[AppleNative] signInWithIdToken failed:", error.message);
          finish(!error);
        },
      });
    } catch (err) {
      clearTimeout(timer);
      console.warn("[AppleNative] bridge error", err);
      finish(false);
    }
  });
}
