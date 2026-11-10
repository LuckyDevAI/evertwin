import "@/lib/captureOAuthAtStartup";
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
import { completeOAuthReturn, hasOAuthReturn } from "@/lib/oauthReturn";
import { getNativeShell } from "@/lib/nativePlatform";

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

// OAuth tokens take precedence over durable backups on EVERY route. If the
// callback is slow, OAuthSessionGate renders a loading state, never a login form.
void (async () => {
  try {
    const restoring = (async () => {
      const result = await completeOAuthReturn();
      if (result.status !== "none") return;
      const { restoreDurableSession } = await import("./lib/durableSession");
      await restoreDurableSession();
    })();
    await Promise.race([
      restoring,
      new Promise((resolve) => setTimeout(resolve, hasOAuthReturn() || getNativeShell() === "web" ? 2000 : 6000)),
    ]);
  } catch (e) {
    console.warn("[Session restore] skipped:", e);
  }
  renderApp();
})();

