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
// huge query strings (the OAuth tokens returned by the provider). We detect
// OAuth params in either the query string or hash, stash them in
// sessionStorage, and immediately replaceState to a clean URL so the page
// can render. Login.tsx will then read them and call supabase.auth.setSession.
try {
  const url = new URL(window.location.href);
  const qs = url.searchParams;
  const hashParams = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : "");
  const pick = (k: string) => qs.get(k) ?? hashParams.get(k);
  const accessToken = pick("access_token");
  const refreshToken = pick("refresh_token");
  const code = pick("code");
  const hasOAuth = !!(accessToken && refreshToken) || (!!code && (qs.has("state") || hashParams.has("state")));
  const tooLong = window.location.href.length > 2000;
  if (hasOAuth || tooLong) {
    const payload: Record<string, string> = {};
    ["access_token", "refresh_token", "expires_in", "expires_at", "token_type", "provider_token", "provider_refresh_token", "type", "code", "state"].forEach((k) => {
      const v = pick(k);
      if (v) payload[k] = v;
    });
    if (Object.keys(payload).length) {
      sessionStorage.setItem("eterny_oauth_payload", JSON.stringify(payload));
    }
    const cleanPath = url.pathname || "/login";
    window.history.replaceState({}, "", cleanPath);
  }
} catch (e) {
  console.warn("[OAuth cleanup] skipped:", e);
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
