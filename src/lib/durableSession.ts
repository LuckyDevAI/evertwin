import { isCapacitorNative } from "@/lib/nativePlatform";
/**
 * Durable session backup for native iOS (WebToNative / WKWebView).
 *
 * iOS can wipe a WebView's localStorage when the app is closed, after an
 * update or under storage pressure. When that happens Supabase finds no
 * session on the next launch and the user is asked to sign in again.
 *
 * We therefore mirror the session tokens into two additional stores that
 * survive an app restart on iOS:
 *   - a long-lived first-party cookie (WKHTTPCookieStorage, persistent)
 *   - IndexedDB (separate quota from localStorage)
 *
 * On boot, if Supabase has no session, we restore from the backup.
 */
import { supabase } from "@/integrations/supabase/client";

type Tokens = { access_token: string; refresh_token: string };

const COOKIE_NAME = "eterny_sess";
const DB_NAME = "eterny_auth";
const STORE_NAME = "session";
const DB_KEY = "tokens";
const MAX_AGE_DAYS = 30;

/* ----------------------------- cookie store ----------------------------- */

function writeCookie(value: string) {
  try {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(value)}; path=/; max-age=${
      MAX_AGE_DAYS * 24 * 60 * 60
    }; SameSite=Lax${secure}`;
  } catch {
    /* ignore */
  }
}

function readCookie(): string | null {
  try {
    const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

function clearCookie() {
  try {
    document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  } catch {
    /* ignore */
  }
}

/* ---------------------------- IndexedDB store --------------------------- */

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(value: Tokens | null) {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    if (value) store.put(value, DB_KEY);
    else store.delete(DB_KEY);
  } catch {
    /* ignore */
  }
}

async function idbGet(): Promise<Tokens | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const req = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(DB_KEY);
      req.onsuccess = () => resolve((req.result as Tokens) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/* ------------------- native app store (WTN.NativeDatastore) ------------- */
// iOS WKWebView can wipe cookies, localStorage and IndexedDB. The native
// datastore lives in the app container (UserDefaults / SharedPreferences)
// and survives app kills, restarts and WebView storage purges.
const NATIVE_KEY = "eterny_session_v1";

function nativeStore(): any | null {
  try {
    const ds = (window as any).WTN?.NativeDatastore;
    const isApp = (window as any).WTN?.isIosApp || (window as any).WTN?.isAndroidApp;
    return ds && isApp && typeof ds.getAppData === "function" ? ds : null;
  } catch {
    return null;
  }
}

function nativeSet(value: Tokens | null): Promise<void> {
  const ds = nativeStore();
  if (!ds) return Promise.resolve();
  return new Promise((resolve) => {
    const t = setTimeout(resolve, 1500);
    try {
      const cb = () => { clearTimeout(t); resolve(); };
      if (value) ds.setAppData({ keyName: NATIVE_KEY, value: JSON.stringify(value), callback: cb });
      else if (typeof ds.deleteAppData === "function") ds.deleteAppData({ keyName: NATIVE_KEY, callback: cb });
      else ds.setAppData({ keyName: NATIVE_KEY, value: "", callback: cb });
    } catch {
      clearTimeout(t);
      resolve();
    }
  });
}

function looksLikeNativeShell(): boolean {
  try {
    const h = (window as any).webkit?.messageHandlers;
    return /webtonative/i.test(navigator.userAgent || "") ||
      !!(h?.webToNativeInterface || h?.webtonative || h?.WebToNative);
  } catch {
    return false;
  }
}

/** The WTN bridge is often injected after our bundle starts; wait briefly. */
async function waitForNativeStore(ms = 2000): Promise<any | null> {
  let ds = nativeStore();
  if (ds || !looksLikeNativeShell()) return ds;
  const end = Date.now() + ms;
  while (!ds && Date.now() < end) {
    await new Promise((r) => setTimeout(r, 100));
    ds = nativeStore();
  }
  return ds;
}

/**
 * The WTN SDK fires and deletes EVERY pending callback on any native event
 * without a reqType (push, safe-area, splash…). At app start such events
 * usually arrive before the getAppData answer, so the SDK's own callback was
 * consumed and the saved session was never read. We therefore listen to the
 * native hooks directly and only accept events of type "getAppData".
 */
type Waiter = (ev: any) => void;
const appDataWaiters: Waiter[] = [];

function parseEvent(raw: any): any {
  if (typeof raw !== "string") return raw;
  try { return JSON.parse(raw); } catch { return raw; }
}

function dispatchAppData(raw: any) {
  const ev = parseEvent(raw);
  if (ev && typeof ev === "object" && ev.type === "getAppData") {
    const w = appDataWaiters.shift();
    if (w) w(ev);
  }
}

function installNativeHooks() {
  const w = window as any;
  const wrap = (holder: any, name: string) => {
    if (!holder) return;
    const current = holder[name];
    if (current?.__eternyAppData) return;
    const wrapped = function (this: any, e: any) {
      try { dispatchAppData(e); } catch { /* ignore */ }
      return typeof current === "function" ? current.call(this, e) : undefined;
    };
    (wrapped as any).__eternyAppData = true;
    holder[name] = wrapped;
  };
  wrap(w, "iosCBHook");
  wrap(w, "androidCBHook");
  wrap(w.WebToNativeInterface, "androidCBHook");
}

let nativeGetChain: Promise<unknown> = Promise.resolve();

function extractTokens(ev: any): Tokens | null {
  try {
    const raw = ev?.value ?? ev?.data ?? ev?.result ?? ev?.response ?? null;
    const v = typeof raw === "string" ? (raw ? JSON.parse(raw) : null) : raw;
    const t = v?.value && typeof v.value === "string" ? JSON.parse(v.value) : v;
    return t?.access_token && t?.refresh_token ? t : null;
  } catch {
    return null;
  }
}

async function nativeGet(): Promise<Tokens | null> {
  const ds = await waitForNativeStore();
  if (!ds) return null;
  const run = () => new Promise<Tokens | null>((resolve) => {
    const w = window as any;
    installNativeHooks();
    let done = false;
    const waiter: Waiter = (ev) => { if (!done) { done = true; clearTimeout(t); resolve(extractTokens(ev)); } };
    const t = setTimeout(() => {
      done = true;
      const i = appDataWaiters.indexOf(waiter);
      if (i >= 0) appDataWaiters.splice(i, 1);
      resolve(null);
    }, 3000);
    appDataWaiters.push(waiter);
    try {
      const ios = w.webkit?.messageHandlers?.webToNativeInterface;
      if (w.WTN?.isIosApp && ios) ios.postMessage({ action: "getAppData", keyName: NATIVE_KEY });
      else if (w.WebToNativeInterface?.getAppData) w.WebToNativeInterface.getAppData(NATIVE_KEY);
      else ds.getAppData({ keyName: NATIVE_KEY, callback: (ev: any) => dispatchAppData({ ...ev, type: "getAppData" }) });
    } catch {
      waiter(null);
    }
  });
  // Serialize reads: answers carry no request id.
  const p = nativeGetChain.then(run, run);
  nativeGetChain = p.catch(() => null);
  return p;
}

/* ------------- Capacitor app store (@capacitor/preferences) ------------- */
// App-private SharedPreferences / UserDefaults: survives WebView storage purges.
async function capSet(value: Tokens | null): Promise<void> {
  if (!isCapacitorNative()) return;
  try {
    const { Preferences } = await import("@capacitor/preferences");
    if (value) await Preferences.set({ key: NATIVE_KEY, value: JSON.stringify(value) });
    else await Preferences.remove({ key: NATIVE_KEY });
  } catch { /* ignore */ }
}

async function capGet(): Promise<Tokens | null> {
  if (!isCapacitorNative()) return null;
  try {
    const { Preferences } = await import("@capacitor/preferences");
    const { value } = await Preferences.get({ key: NATIVE_KEY });
    if (!value) return null;
    const t = JSON.parse(value) as Tokens;
    return t?.access_token && t?.refresh_token ? t : null;
  } catch {
    return null;
  }
}

/** Test hook. */
export const __test = { dispatchAppData, extractTokens, appDataWaiters };

/* ------------------------------- public API ----------------------------- */

/** Mirror the current tokens into the durable stores. */
export async function saveDurableSession(tokens: Tokens | null): Promise<void> {
  if (!tokens?.refresh_token || !tokens?.access_token) {
    clearCookie();
    await Promise.all([idbSet(null), nativeSet(null), capSet(null)]);
    return;
  }
  const payload = JSON.stringify(tokens);
  // Cookies cap around 4KB; skip the cookie when the tokens are too large.
  if (payload.length < 3500) writeCookie(payload);
  await Promise.all([idbSet(tokens), nativeSet(tokens), capSet(tokens)]);
}

export async function clearDurableSession(): Promise<void> {
  clearCookie();
  await Promise.all([idbSet(null), nativeSet(null), capSet(null)]);
}

async function readBackups(): Promise<Tokens[]> {
  const out: Tokens[] = [];
  const raw = readCookie();
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Tokens;
      if (parsed?.access_token && parsed?.refresh_token) out.push(parsed);
    } catch {
      /* ignore */
    }
  }
  const [idb, native, cap] = await Promise.all([idbGet(), isCapacitorNative() ? Promise.resolve(null) : nativeGet(), capGet()]);
  for (const b of [cap, native, idb]) {
    if (b && !out.some((o) => o.refresh_token === b.refresh_token)) out.push(b);
  }
  // Newest token first: replaying an older, already-rotated refresh token
  // can make the server revoke the whole session.
  return out.sort((a, b) => issuedAt(b) - issuedAt(a));
}

function issuedAt(t: Tokens): number {
  try {
    const p = JSON.parse(atob(t.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return Number(p.iat) || 0;
  } catch {
    return 0;
  }
}

/**
 * Restore the session when Supabase's own storage was wiped by the OS.
 * Safe to call on every app start; a no-op when a session already exists.
 */
let restoreInFlight: Promise<boolean> | null = null;

/**
 * Single-flight: main.tsx, Index and Home all call this at startup. Running
 * setSession twice with the same refresh token makes the server see a reused
 * token, revoke the session and sign the user out on every app restart.
 */
export function restoreDurableSession(): Promise<boolean> {
  if (!restoreInFlight) {
    restoreInFlight = doRestore().finally(() => {
      setTimeout(() => { restoreInFlight = null; }, 10_000);
    });
  }
  return restoreInFlight;
}

async function doRestore(): Promise<boolean> {
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user) {
      await saveDurableSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
      return true;
    }

    const backups = await readBackups();
    if (!backups.length) return false;

    // Try each backup (native store first): one may hold a newer token.
    let networkIssue = false;
    for (const backup of backups) {
      try {
        const { data: restored, error } = await supabase.auth.setSession(backup);
        if (!error && restored.session) {
          await saveDurableSession({
            access_token: restored.session.access_token,
            refresh_token: restored.session.refresh_token,
          });
          return true;
        }
        if (error && /fetch|network|retryable/i.test(`${error.name} ${error.message}`)) networkIssue = true;
      } catch {
        networkIssue = true;
      }
    }
    // Clear only when every backup was rejected (revoked/expired tokens).
    // Network errors throw before this point and keep the backups intact.
    if (!networkIssue && navigator.onLine !== false) await clearDurableSession();
    return false;
  } catch {
    return false;
  }
}

/** Keep the durable copy in sync with every auth state change. */
export function watchDurableSession(): () => void {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" || !session) {
      if (event === "SIGNED_OUT") void clearDurableSession();
      return;
    }
    void saveDurableSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    });
  });
  return () => data.subscription.unsubscribe();
}
