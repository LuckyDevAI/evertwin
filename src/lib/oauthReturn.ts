/** Route-independent OAuth completion. Never let a page replay returned tokens. */
import { OAUTH_PENDING_KEY, recordSessionStart } from "@/lib/authSession";

export const OAUTH_PAYLOAD_KEY = "eterny_oauth_payload";
type Tokens = { access_token: string; refresh_token: string };
export type OAuthReturnResult = { status: "none" | "success" | "error" };
const TOKEN_PARAMS = ["access_token", "refresh_token", "expires_in", "expires_at", "token_type", "provider_token", "provider_refresh_token", "type"];
let capturedTokens: Tokens | null = null;
let completion: Promise<OAuthReturnResult> | null = null;

function readTokens(): Tokens | null {
  if (capturedTokens) return capturedTokens;
  try {
    const raw = sessionStorage.getItem(OAUTH_PAYLOAD_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    return typeof value?.access_token === "string" && value.access_token &&
      typeof value?.refresh_token === "string" && value.refresh_token ? value : null;
  } catch { return null; }
}

/** Capture before URL cleanup or React mounting; preserve unrelated URL parameters. */
export function captureOAuthReturn(): void {
  try {
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.slice(1));
    const access_token = url.searchParams.get("access_token") ?? hash.get("access_token");
    const refresh_token = url.searchParams.get("refresh_token") ?? hash.get("refresh_token");
    if (!access_token || !refresh_token) return;
    capturedTokens = { access_token, refresh_token };
    completion = null;
    // In-memory capture still works if WebView sessionStorage is unavailable.
    try { sessionStorage.setItem(OAUTH_PAYLOAD_KEY, JSON.stringify(capturedTokens)); } catch { /* unavailable */ }
    for (const key of TOKEN_PARAMS) {
      url.searchParams.delete(key);
      hash.delete(key);
    }
    const query = url.searchParams.toString();
    const fragment = hash.toString();
    window.history.replaceState({}, "", url.pathname + (query ? `?${query}` : "") + (fragment ? `#${fragment}` : ""));
  } catch { /* Leave URL detection to the auth client if capture is unavailable. */ }
}

export function hasOAuthReturn(): boolean {
  return completion !== null || readTokens() !== null;
}

export function discardOAuthReturn(): void {
  capturedTokens = null;
  try { sessionStorage.removeItem(OAUTH_PAYLOAD_KEY); } catch { /* unavailable */ }
  try { localStorage.removeItem(OAUTH_PENDING_KEY); } catch { /* unavailable */ }
}

/** Single-flight through session establishment AND persistence, before any auth guards. */
export function completeOAuthReturn(): Promise<OAuthReturnResult> {
  if (completion) return completion;
  const tokens = readTokens();
  if (!tokens) return Promise.resolve({ status: "none" });
  completion = (async (): Promise<OAuthReturnResult> => {
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data: current } = await supabase.auth.getSession();
      let session = current.session;
      // The client's own URL detector may already have completed this return.
      if (!session?.user || session.access_token !== tokens.access_token || session.refresh_token !== tokens.refresh_token) {
        const result = await supabase.auth.setSession(tokens);
        if (result.error || !result.data.session?.user) return { status: "error" };
        session = result.data.session;
      }
      recordSessionStart(true);
      const { saveDurableSession } = await import("@/lib/durableSession");
      await saveDurableSession({ access_token: session.access_token, refresh_token: session.refresh_token });
      discardOAuthReturn();
      return { status: "success" };
    } catch {
      // Never expose provider responses or tokens in diagnostics.
      return { status: "error" };
    }
  })();
  return completion;
}