import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runDailyUpdateCheck, localDayKey } from './dailyUpdateCheck';
import { isAppWorker, isAppCache, isPreviewEnvironment, retireAppServiceWorkers } from './appServiceWorker';

const fetchMock = vi.fn();
const navigate = vi.fn();
const native = { native: true, production: true, navigate };
function setRemote(hash: string) {
  fetchMock.mockResolvedValue(new Response(`<script type="module" src="/assets/index-${hash}.js"></script>`, {
    headers: { 'content-type': 'text/html' },
  }));
}
beforeEach(() => {
  vi.clearAllMocks(); localStorage.clear(); sessionStorage.clear();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('location', new URL('https://gemellodigitale.io/home?tab=cibus'));
  vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
  document.head.innerHTML = '<script type="module" src="/assets/index-old.js"></script>';
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('aggiornamento all’avvio nativo', () => {
  it('controlla ad ogni avvio anche se controllato nello stesso giorno', async () => {
    localStorage.setItem('last_daily_update_check', localDayKey()); setRemote('new');
    expect(await runDailyUpdateCheck(native)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].cache).toBe('no-store');
    const target = new URL(navigate.mock.calls[0][0]);
    expect(target.pathname).toBe('/home'); expect(target.searchParams.get('tab')).toBe('cibus');
  });
  it('non ricarica se la versione è già aggiornata', async () => {
    setRemote('old'); expect(await runDailyUpdateCheck(native)).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
  it('non ripete una ricarica fallita, ma permette un’altra versione nello stesso giorno', async () => {
    setRemote('new'); await runDailyUpdateCheck(native);
    setRemote('new'); expect(await runDailyUpdateCheck(native)).toBe(false);
    setRemote('newer'); expect(await runDailyUpdateCheck(native)).toBe(true);
    expect(navigate).toHaveBeenCalledTimes(2);
  });
  it('mantiene il limite giornaliero nel browser', async () => {
    localStorage.setItem('last_daily_update_check', localDayKey()); setRemote('new');
    expect(await runDailyUpdateCheck({ ...native, native: false })).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('salta il ritorno Google con sessione ancora da salvare', async () => {
    setRemote('new'); expect(await runDailyUpdateCheck({ ...native, oauthPending: true })).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it.each(['/~oauth?code=example', '/auth/callback', '/home?code=example', '/home#access_token=example'])('salta il ritorno OAuth %s', async (path) => {
    vi.stubGlobal('location', new URL(path, 'https://gemellodigitale.io'));
    expect(await runDailyUpdateCheck(native)).toBe(false); expect(fetchMock).not.toHaveBeenCalled();
  });
  it('non blocca l’avvio senza internet', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    expect(await runDailyUpdateCheck(native)).toBe(false); expect(fetchMock).not.toHaveBeenCalled();
  });
  it('non cancella sessione e cronologia salvate nell’account', async () => {
    localStorage.setItem('account-session', 'session-fixture');
    localStorage.setItem('scan-history', '["8000500310427"]'); setRemote('new');
    await runDailyUpdateCheck(native);
    expect(localStorage.getItem('account-session')).toBe('session-fixture');
    expect(localStorage.getItem('scan-history')).toBe('["8000500310427"]');
  });
  it('ignora risposte non HTML e non ripete automaticamente una richiesta fallita', async () => {
    fetchMock.mockResolvedValue(new Response('{"error":true}', { headers: { 'content-type': 'application/json' } }));
    expect(await runDailyUpdateCheck(native)).toBe(false);
    expect(navigate).not.toHaveBeenCalled(); expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('non controlla in anteprima anche con build di produzione', async () => {
    vi.stubGlobal('location', new URL('https://id-preview--86dd6ba0-3849-4217-b795-13358285288d.lovable.app/home'));
    expect(await runDailyUpdateCheck(native)).toBe(false); expect(fetchMock).not.toHaveBeenCalled();
  });
  it('termina entro tre secondi se il server non risponde', async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockImplementation((_url, { signal }) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')))));
      const result = runDailyUpdateCheck(native);
      await vi.advanceTimersByTimeAsync(3000);
      expect(await result).toBe(false); expect(navigate).not.toHaveBeenCalled();
    } finally { vi.useRealTimers(); }
  });
});

describe('ritiro sicuro delle vecchie schermate', () => {
  it('rimuove soltanto il worker dell’app, non OneSignal o il worker push', () => {
    expect(isAppWorker('https://gemellodigitale.io/sw.js', 'https://gemellodigitale.io')).toBe(true);
    expect(isAppWorker('https://gemellodigitale.io/OneSignalSDKWorker.js', 'https://gemellodigitale.io')).toBe(false);
    expect(isAppWorker('https://gemellodigitale.io/sw-push.js', 'https://gemellodigitale.io')).toBe(false);
  });
  it('mantiene cache delle notifiche e prodotti offline', async () => {
    const scope = 'https://gemellodigitale.io/';
    const unregisterApp = vi.fn().mockResolvedValue(true);
    const unregisterPush = vi.fn().mockResolvedValue(true);
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: {
      getRegistrations: async () => [
        { scope, active: { scriptURL: `${scope}sw.js` }, unregister: unregisterApp },
        { scope, active: { scriptURL: `${scope}sw-push.js` }, unregister: unregisterPush },
      ],
    } });
    const old = `workbox-precache-v2-${scope}`;
    const deleteCache = vi.fn().mockResolvedValue(true);
    vi.stubGlobal('caches', { keys: async () => [old, 'onesignal-cache', 'cibus-products'], delete: deleteCache });
    await retireAppServiceWorkers();
    expect(unregisterApp).toHaveBeenCalledTimes(1); expect(unregisterPush).not.toHaveBeenCalled();
    expect(deleteCache).toHaveBeenCalledExactlyOnceWith(old);
    delete (navigator as unknown as { serviceWorker?: unknown }).serviceWorker;
  });
  it('non elimina cache di altre applicazioni sullo stesso dominio', () => {
    expect(isAppCache('workbox-precache-v2-https://gemellodigitale.io/other/', 'https://gemellodigitale.io/')).toBe(false);
  });
  it('riconosce anteprime numerate e iFrame senza bloccare i domini pubblici', () => {
    expect(isPreviewEnvironment(new URL('https://preview-2--abc.lovable.app'), false)).toBe(true);
    expect(isPreviewEnvironment(new URL('https://gemellodigitale.io'), true)).toBe(true);
    expect(isPreviewEnvironment(new URL('https://gemellodigitale.io'), false)).toBe(false);
    expect(isPreviewEnvironment(new URL('https://evertwin.ai'), false)).toBe(false);
  });
});