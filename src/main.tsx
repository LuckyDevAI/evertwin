import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { registerSW } from "virtual:pwa-register";
import "@fontsource/roboto-condensed/400.css";
import "@fontsource/roboto-condensed/500.css";
import "@fontsource/roboto-condensed/600.css";
import "@fontsource/roboto-condensed/700.css";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/bebas-neue/400.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/cinzel/900.css";
import "@fontsource/rye/400.css";
import App from "./App.tsx";
import "./index.css";
import { initCapacitorShell } from "@/lib/capacitorShell";

void initCapacitorShell();

const isLovablePreviewHost = () => {
  try {
    return (
      window.location.hostname.startsWith("id-preview--") ||
      window.location.search.includes("__lovable_token")
    );
  } catch {
    return false;
  }
};

const clearServiceWorkersAndCaches = async (reloadKey: string) => {
  if (!("serviceWorker" in navigator)) return;

  const registrations = await navigator.serviceWorker.getRegistrations();
  const cacheKeys = "caches" in window ? await caches.keys() : [];

  if (registrations.length) {
    await Promise.allSettled(registrations.map((registration) => registration.unregister()));
  }

  if (cacheKeys.length) {
    await Promise.allSettled(cacheKeys.map((key) => caches.delete(key)));
  }

  if ((registrations.length || cacheKeys.length) && !sessionStorage.getItem(reloadKey)) {
    sessionStorage.setItem(reloadKey, "1");
    window.location.reload();
  }
};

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

// In Lovable preview/dev, aggressively remove old service workers and caches.
// Stale production SW caches are the most common cause of the preview iframe
// showing a browser sad-page instead of the app, especially on deep links.
if (!import.meta.env.PROD || isLovablePreviewHost()) {
  void clearServiceWorkersAndCaches(isLovablePreviewHost() ? "preview-sw-cleaned" : "dev-sw-cleaned").catch((e) => {
    console.warn("[SW cleanup] skipped:", e);
  });
}

// Register service worker only on real production domains, never inside the
// Lovable preview iframe where cached navigations can break the editor preview.
if (import.meta.env.PROD && !isLovablePreviewHost()) {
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

// Force update on the first launch of each day (web, desktop, native WebViews).
if (import.meta.env.PROD && !isLovablePreviewHost()) {
  void import("./lib/dailyUpdateCheck").then((m) => m.runDailyUpdateCheck());
}

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found");
}

// Remove the prerendered SEO block (emitted at build time for crawlers)
// as soon as the React app takes over.
document.getElementById("seo-prerender")?.remove();

const renderApp = () =>
  createRoot(rootElement).render(
    <HelmetProvider>
      <App />
    </HelmetProvider>
  );

// On native iOS the WebView storage can be wiped between app launches, which
// would log the user out. Restore the session from the durable backup first
// (max 2s, then render anyway so the app never hangs on a white screen).
void (async () => {
  try {
    const { restoreDurableSession } = await import("./lib/durableSession");
    const inApp = !!((window as any).WTN?.isIosApp || (window as any).WTN?.isAndroidApp) ||
      /webtonative/i.test(navigator.userAgent || "") ||
      !!(window as any).webkit?.messageHandlers?.webToNativeInterface;
    await Promise.race([
      restoreDurableSession(),
      new Promise((resolve) => setTimeout(resolve, inApp ? 6000 : 2000)),
    ]);
  } catch (e) {
    console.warn("[Session restore] skipped:", e);
  }
  renderApp();
})();

