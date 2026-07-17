import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { registerSW } from "virtual:pwa-register";
import "@fontsource/roboto-condensed/400.css";
import "@fontsource/roboto-condensed/500.css";
import "@fontsource/roboto-condensed/600.css";
import "@fontsource/roboto-condensed/700.css";
import App from "./App.tsx";
import "./index.css";

// EARLY OAUTH URL CLEANUP — runs before React boots.
// Some browsers (and the Lovable preview iframe) refuse to render URLs with
// huge query strings (the OAuth tokens returned by the provider). When we
// detect OAuth tokens, we stash them in sessionStorage and replaceState to a
// clean URL. Login.tsx then reads them and calls supabase.auth.setSession.
// IMPORTANT: never touch the URL if there are no OAuth params — otherwise we
// would strip Lovable's own preview tokens (e.g. __lovable_token) and break
// the live preview.
try {
  const url = new URL(window.location.href);
  const qs = url.searchParams;
  const hashParams = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : "");
  const pick = (k: string) => qs.get(k) ?? hashParams.get(k);
  const accessToken = pick("access_token");
  const refreshToken = pick("refresh_token");
  const hasOAuthTokens = !!(accessToken && refreshToken);
  if (hasOAuthTokens) {
    const payload: Record<string, string> = {};
    ["access_token", "refresh_token", "expires_in", "expires_at", "token_type", "provider_token", "provider_refresh_token", "type"].forEach((k) => {
      const v = pick(k);
      if (v) payload[k] = v;
    });
    sessionStorage.setItem("eterny_oauth_payload", JSON.stringify(payload));
    // Preserve any non-OAuth query params (e.g. __lovable_token, redirect)
    const preserved = new URLSearchParams();
    qs.forEach((v, k) => {
      if (!["access_token", "refresh_token", "expires_in", "expires_at", "token_type", "provider_token", "provider_refresh_token", "type"].includes(k)) {
        preserved.append(k, v);
      }
    });
    const cleanUrl = url.pathname + (preserved.toString() ? `?${preserved.toString()}` : "");
    window.history.replaceState({}, "", cleanUrl);
  }
} catch (e) {
  console.warn("[OAuth cleanup] skipped:", e);
}

// Dedupe runaway query params (e.g. __lovable_load_id) that accumulate in the
// preview iframe URL and eventually make the browser refuse to render the page.
try {
  const url = new URL(window.location.href);
  const seen = new Map<string, string>();
  let dupes = false;
  url.searchParams.forEach((v, k) => {
    if (seen.has(k)) dupes = true;
    seen.set(k, v);
  });
  if (dupes) {
    const clean = new URLSearchParams();
    seen.forEach((v, k) => clean.append(k, v));
    window.history.replaceState({}, "", url.pathname + (clean.toString() ? `?${clean}` : "") + url.hash);
  }
} catch (e) {
  console.warn("[URL dedupe] skipped:", e);
}

// In preview/dev, aggressively remove old service workers and caches from previous builds
if (!import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker.getRegistrations().then(async (registrations) => {
    if (!registrations.length) return;

    await Promise.allSettled(registrations.map((registration) => registration.unregister()));

    if ("caches" in window) {
      const cacheKeys = await caches.keys();
      await Promise.allSettled(cacheKeys.map((key) => caches.delete(key)));
    }

    const reloadKey = "dev-sw-cleaned";
    if (!sessionStorage.getItem(reloadKey)) {
      sessionStorage.setItem(reloadKey, "1");
      window.location.reload();
    }
  });
}

// Register service worker only in production to avoid preview/dev cache issues
if (import.meta.env.PROD) {
  registerSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        // Check for updates immediately on every app open
        registration.update();
        // Then check every 50 minutes
        setInterval(() => registration.update(), 50 * 60 * 1000);
      }
    },
    onNeedRefresh() {
      // Auto-reload when new version available
      window.location.reload();
    },
  });
}

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
