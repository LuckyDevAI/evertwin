/**
 * Google sign-in nativo (Capacitor): foglio di sistema Google invece del rimbalzo
 * in Chrome. L'ID client Android non va nel codice: Google lo abbina da solo tramite
 * package name + impronta SHA-1 registrata su Google Cloud Console.
 * Qui serve solo l'ID client WEB (tipo "Applicazione web").
 */
import { supabase } from "@/integrations/supabase/client";
import { getCapacitorPlatform, isCapacitorNative } from "@/lib/nativePlatform";

/** ID client Web «Gemello Web» da Google Cloud Console (codice pubblico, non segreto). */
export const GOOGLE_WEB_CLIENT_ID = "714329250760-94i6emoutjgro446rmaotcu7ufi8rfr1.apps.googleusercontent.com";

export interface NativeGoogleResult {
  ok: boolean;
  cancelled?: boolean;
  message?: string;
}

/** Il foglio nativo è disponibile solo sull'app Capacitor e solo con l'ID Web configurato. */
export function hasNativeGoogleSignIn(): boolean {
  return isCapacitorNative() && getCapacitorPlatform() === "android" && GOOGLE_WEB_CLIENT_ID.length > 0;
}

let initDone = false;
async function ensureInitialized(): Promise<void> {
  if (initDone) return;
  const { SocialLogin } = await import("@capgo/capacitor-social-login");
  await SocialLogin.initialize({
    google: {
      webClientId: GOOGLE_WEB_CLIENT_ID,
      mode: "online",
    },
  });
  initDone = true;
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomNonce(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function loginOnce(hashedNonce: string): Promise<string> {
  const { SocialLogin } = await import("@capgo/capacitor-social-login");
  const res = await SocialLogin.login({
    provider: "google",
    options: { scopes: ["email", "profile"], nonce: hashedNonce },
  });
  const idToken = (res.result as { idToken?: string | null })?.idToken;
  if (!idToken) throw new Error("Google non ha restituito il token di identità");
  return idToken;
}

/**
 * Apre il foglio Google nativo e scambia l'ID token con Supabase.
 * Pattern ufficiale Capgo: se il token in cache causa errore, logout e un solo retry.
 */
export async function nativeGoogleSignIn(): Promise<NativeGoogleResult> {
  try {
    await ensureInitialized();
    const rawNonce = randomNonce();
    const hashedNonce = await sha256Hex(rawNonce);

    let idToken: string;
    try {
      idToken = await loginOnce(hashedNonce);
    } catch (firstError) {
      // Token in cache: pulisci e riprova una sola volta.
      const { SocialLogin } = await import("@capgo/capacitor-social-login");
      await SocialLogin.logout({ provider: "google" }).catch(() => {});
      try {
        idToken = await loginOnce(hashedNonce);
      } catch {
        throw firstError;
      }
    }

    const { error } = await supabase.auth.signInWithIdToken({
      provider: "google",
      token: idToken,
      nonce: rawNonce,
    });
    if (error) return { ok: false, cancelled: false, message: error.message };
    return { ok: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    const cancelled = /cancel/i.test(message);
    return { ok: false, cancelled, message };
  }
}
