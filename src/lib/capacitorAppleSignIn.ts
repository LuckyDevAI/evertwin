import { supabase } from "@/integrations/supabase/client";
import { getCapacitorPlatform, isCapacitorNative } from "@/lib/nativePlatform";

/** True only inside the Capacitor iPhone/iPad app. */
export function hasCapacitorAppleSignIn(): boolean {
  return isCapacitorNative() && getCapacitorPlatform() === "ios";
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export type CapacitorAppleResult = { ok: true } | { ok: false; cancelled: boolean; message: string };

/**
 * System "Sign in with Apple" sheet (Face ID) that hands the identity token
 * straight to the app, then exchanges it for a session. No web redirect.
 */
export async function capacitorAppleSignIn(): Promise<CapacitorAppleResult> {
  try {
    const { SignInWithApple } = await import("@capacitor-community/apple-sign-in");
    const rawNonce = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
    const res = await SignInWithApple.authorize({
      clientId: "com.lucadev3ai.gemellodigitale",
      redirectURI: `${window.location.origin}/`,
      scopes: "email name",
      nonce: await sha256Hex(rawNonce),
    });
    const token = res?.response?.identityToken;
    if (!token) return { ok: false, cancelled: false, message: "Apple non ha restituito l'accesso." };
    const { error } = await supabase.auth.signInWithIdToken({ provider: "apple", token, nonce: rawNonce });
    if (error) return { ok: false, cancelled: false, message: error.message };
    return { ok: true };
  } catch (err) {
    const msg = String((err as any)?.message ?? err);
    const cancelled = /cancel|1001/i.test(msg);
    return { ok: false, cancelled, message: msg };
  }
}
