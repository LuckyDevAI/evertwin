// App-shell caching is retired for this release. Messaging workers are separate.
export function isPreviewEnvironment(url: URL, embedded: boolean): boolean {
  const host = url.hostname.toLowerCase();
  const label = host.split('.')[0];
  return embedded || url.searchParams.has('__lovable_token') ||
    host === 'localhost' || host === '127.0.0.1' ||
    host === 'lovableproject.com' || host.endsWith('.lovableproject.com') ||
    host === 'lovableproject-dev.com' || host.endsWith('.lovableproject-dev.com') ||
    host === 'beta.lovable.dev' || host.endsWith('.beta.lovable.dev') ||
    (/\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host) &&
      (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label)));
}

export function isAppWorker(scriptURL: string, origin: string): boolean {
  try {
    const url = new URL(scriptURL);
    return url.origin === origin && url.pathname === '/sw.js';
  } catch { return false; }
}

export function isAppCache(name: string, scope: string): boolean {
  return /(^|-)precache-v\d+-|(^|-)runtime-|(^|-)googleAnalytics-/.test(name) && name.endsWith(scope);
}

export async function retireAppServiceWorkers(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  const registrations = await navigator.serviceWorker.getRegistrations();
  const appRegistrations = registrations.filter((registration) => {
    const worker = registration.active ?? registration.waiting ?? registration.installing;
    return worker && isAppWorker(worker.scriptURL, location.origin);
  });
  if ('caches' in window) {
    const names = await caches.keys();
    const scopes = [new URL('/', location.origin).href, ...appRegistrations.map((r) => r.scope)];
    await Promise.allSettled(names.filter((name) => scopes.some((scope) => isAppCache(name, scope)))
      .map((name) => caches.delete(name)));
  }
  await Promise.allSettled(appRegistrations.map((registration) => registration.unregister()));
}