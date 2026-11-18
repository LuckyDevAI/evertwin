import "@/lib/captureOAuthAtStartup";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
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
import { retireAppServiceWorkers } from '@/lib/appServiceWorker';
import { runDailyUpdateCheck } from '@/lib/dailyUpdateCheck';

void initCapacitorShell();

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
    // Retire only app-shell caches, preserving OneSignal, account storage and
    // the offline product archive. Never check/reload in the OAuth return window.
    await Promise.race([
      retireAppServiceWorkers().catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, 1000)),
    ]);
    if (await runDailyUpdateCheck({ native: getNativeShell() !== 'web', oauthPending: hasOAuthReturn() })) return;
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

