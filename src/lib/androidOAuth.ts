/**
 * Android (Capacitor) Google sign-in: run OAuth in a Chrome Custom Tab and hand the
 * returned tokens back to the app through a verified App Link on ANDROID_RETURN_PATH.
 * Chrome and the app WebView have separate storage, so tokens must cross back.
 */
import { getCapacitorPlatform, isCapacitorNative } from "@/lib/nativePlatform";

export const ANDROID_RETURN_PATH = "/auth/android-return";
export const ANDROID_PACKAGE = "com.wnapp.id1771341379219";

export function isAndroidCapacitor(): boolean {
  return isCapacitorNative() && getCapacitorPlatform() === "android";
}

/** Read tokens from query or hash of a return URL. */
export function readReturnTokens(raw: string): { access_token: string; refresh_token: string } | null {
  try {
    const u = new URL(raw);
    const h = new URLSearchParams(u.hash.slice(1));
    const access_token = u.searchParams.get("access_token") ?? h.get("access_token");
    const refresh_token = u.searchParams.get("refresh_token") ?? h.get("refresh_token");
    return access_token && refresh_token ? { access_token, refresh_token } : null;
  } catch { return null; }
}

/** intent:// link that reopens the app with the tokens in the query (fragment is reserved by intent syntax). */
export function buildAppIntentUrl(host: string, tokens: { access_token: string; refresh_token: string }): string {
  const q = new URLSearchParams(tokens).toString();
  return `intent://${host}${ANDROID_RETURN_PATH}?${q}#Intent;scheme=https;package=${ANDROID_PACKAGE};end`;
}

export async function startAndroidGoogleSignIn(): Promise<void> {
  const origin = window.location.origin;
  const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  const params = new URLSearchParams({ prompt: "select_account", provider: "google", redirect_uri: origin + ANDROID_RETURN_PATH, state });
  const { Browser } = await import("@capacitor/browser");
  await Browser.open({ url: `${origin}/~oauth/initiate?${params}` });
}

let listening = false;
/** In the app: when the App Link arrives, close the tab and reload the WebView on the return URL. */
export async function installAndroidOAuthListener(): Promise<void> {
  if (listening || !isAndroidCapacitor()) return;
  listening = true;
  const { App } = await import("@capacitor/app");
  App.addListener("appUrlOpen", ({ url }) => {
    let u: URL;
    try { u = new URL(url); } catch { return; }
    if (u.pathname !== ANDROID_RETURN_PATH || !readReturnTokens(url)) return;
    void import("@capacitor/browser").then(({ Browser }) => Browser.close()).catch(() => {});
    // Same-origin reload: startup capture stores the session in the app's protected storage.
    window.location.replace(window.location.origin + "/home" + u.search + u.hash);
  });
}

/**
 * In Chrome: if the App Link did not fire, never sign Chrome in; strip tokens and
 * send them to the app. Returns true when the hand-off took over this page.
 */
export function handoffAndroidReturnInBrowser(): boolean {
  if (isCapacitorNative() || window.location.pathname !== ANDROID_RETURN_PATH) return false;
  const tokens = readReturnTokens(window.location.href);
  if (!tokens) return false;
  const intent = buildAppIntentUrl(window.location.host, tokens);
  window.history.replaceState({}, "", "/");
  const box = document.createElement("div");
  box.setAttribute("style", "position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:#0F172A;color:#fff;font-family:sans-serif;padding:24px;text-align:center");
  const p = document.createElement("p");
  p.textContent = "Accesso completato. Torna nell'app Gemello.";
  const a = document.createElement("a");
  a.href = intent;
  a.textContent = "Apri l'app";
  a.setAttribute("style", "background:#0305FF;color:#fff;padding:14px 28px;border-radius:12px;text-decoration:none;font-size:18px");
  box.append(p, a);
  const mount = () => document.body ? document.body.appendChild(box) : document.documentElement.appendChild(box);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
  setTimeout(() => { window.location.href = intent; }, 50);
  return true;
}
