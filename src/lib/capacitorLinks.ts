/** Capacitor only: open other websites in the phone browser, keep app pages inside the app. */
import { isCapacitorNative } from "@/lib/nativePlatform";

const APP_HOSTS = ["gemellodigitale.io", "www.gemellodigitale.io", "evertwin.ai", "www.evertwin.ai"];

export function isExternalWebUrl(raw: string, currentOrigin: string): boolean {
  let u: URL;
  try { u = new URL(raw, currentOrigin); } catch { return false; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return false; // tel:, mailto: handled by the system
  if (u.origin === currentOrigin) return false;
  return !APP_HOSTS.includes(u.hostname);
}

let installed = false;

export function installCapacitorLinks(): void {
  if (installed || !isCapacitorNative()) return;
  installed = true;
  const open = (url: string) => {
    void import("@capacitor/browser").then(({ Browser }) => Browser.open({ url })).catch(() => {});
  };
  document.addEventListener("click", (e) => {
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a || e.defaultPrevented) return;
    if (!isExternalWebUrl(a.href, window.location.origin)) return;
    e.preventDefault();
    open(a.href);
  }, true);
  const nativeOpen = window.open.bind(window);
  window.open = ((url?: string | URL, target?: string, features?: string) => {
    const href = url ? String(url) : "";
    if (href && isExternalWebUrl(href, window.location.origin)) { open(new URL(href, window.location.origin).href); return null; }
    return nativeOpen(url, target, features);
  }) as typeof window.open;
}
