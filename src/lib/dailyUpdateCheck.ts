// Check at document startup, never when resuming, changing tabs or using a camera.
import { isPreviewEnvironment } from './appServiceWorker';

const KEY = "last_daily_update_check";
const RELOAD_GUARD = 'app_startup_update_target';

export function localDayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function shouldRunDailyCheck(last: string | null, now: Date = new Date()): boolean {
  return last !== localDayKey(now);
}

export function extractEntryScript(html: string): string | null {
  const m = html.match(/<script[^>]+type=["']module["'][^>]+src=["']([^"']*\/assets\/[^"']+\.js)["']/i)
    || html.match(/src=["']([^"']*\/assets\/index-[^"']+\.js)["']/i);
  return m ? m[1] : null;
}

function currentEntryScript(): string | null {
  const el = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/"]');
  if (!el) return null;
  try { return new URL(el.src, location.href).pathname; } catch { return el.getAttribute("src"); }
}

export type StartupUpdateOptions = {
  native: boolean;
  oauthPending?: boolean;
  production?: boolean;
  navigate?: (url: string) => void;
};

export async function runDailyUpdateCheck(options: StartupUpdateOptions = { native: false }): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const url = new URL(location.href);
    if (!(options.production ?? import.meta.env.PROD) ||
        isPreviewEnvironment(url, window.self !== window.top) || url.searchParams.get('sw') === 'off') return false;
    const hash = new URLSearchParams(url.hash.slice(1));
    if (options.oauthPending || url.pathname.startsWith('/~oauth') || url.pathname.startsWith('/auth/callback') ||
        ['code', 'access_token', 'refresh_token', 'error'].some((key) => url.searchParams.has(key) || hash.has(key))) return false;
    if (!options.native && !shouldRunDailyCheck(localStorage.getItem(KEY))) return false;
    if (!navigator.onLine) return false;
    const res = await fetch(`/?_app_startup=${Date.now()}`, { cache: 'no-store', signal: controller.signal });
    if (!res.ok || !res.headers.get('content-type')?.includes('text/html')) return false;
    const remote = extractEntryScript(await res.text());
    const local = currentEntryScript();
    if (!remote || !local) return false;
    const remoteURL = new URL(remote, location.href);
    if (remoteURL.origin !== location.origin || !remoteURL.pathname.startsWith('/assets/')) return false;
    localStorage.setItem(KEY, localDayKey());
    if (remoteURL.pathname === local) {
      sessionStorage.removeItem(RELOAD_GUARD);
      if (url.searchParams.has('_app_updated')) {
        url.searchParams.delete('_app_updated');
        window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      }
      return false;
    }
    // A failed deployment must not cause an infinite reload. A different
    // deployment later the same day still gets a fresh attempt on native.
    if (sessionStorage.getItem(RELOAD_GUARD) === remoteURL.pathname ||
        url.searchParams.get('_app_updated') === remoteURL.pathname) return false;
    sessionStorage.setItem(RELOAD_GUARD, remoteURL.pathname);
    url.searchParams.set('_app_updated', remoteURL.pathname);
    (options.navigate ?? ((target) => window.location.replace(target)))(url.href);
    return true;
  } catch {
    // Offline, unavailable storage or a slow server must never block startup.
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
