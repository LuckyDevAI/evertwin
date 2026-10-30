// Forces an app update on the first launch of each local calendar day.
// Compares the entry script of the freshly fetched index.html with the one
// currently running; if different, refreshes SW and reloads once.

const KEY = "last_daily_update_check";
const RELOAD_GUARD = "daily_update_reloaded";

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

export async function runDailyUpdateCheck(): Promise<void> {
  try {
    if (!shouldRunDailyCheck(localStorage.getItem(KEY))) return;
    const today = localDayKey();
    if (sessionStorage.getItem(RELOAD_GUARD) === today) {
      localStorage.setItem(KEY, today);
      return;
    }
    if (!navigator.onLine) return;
    const res = await fetch(`/?_daily=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return;
    const remote = extractEntryScript(await res.text());
    const local = currentEntryScript();
    localStorage.setItem(KEY, today);
    if (!remote || !local) return;
    const remotePath = new URL(remote, location.href).pathname;
    if (remotePath === local) return;
    sessionStorage.setItem(RELOAD_GUARD, today);
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.allSettled(regs.map((r) => r.update()));
    }
    window.location.reload();
  } catch (e) {
    console.warn("[daily update] skipped:", e);
  }
}
