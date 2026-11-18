// One-release replacement for the old Workbox app shell. Never remove push workers.
function isWorkboxCacheForThisRegistration(name) {
  return /(^|-)precache-v\d+-|(^|-)runtime-|(^|-)googleAnalytics-/.test(name) &&
    name.endsWith(self.registration.scope);
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  try {
    const names = await caches.keys();
    await Promise.allSettled(names.filter(isWorkboxCacheForThisRegistration).map((name) => caches.delete(name)));
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: 'window' });
    await Promise.allSettled(clients.map((client) => {
      const url = new URL(client.url);
      const hash = new URLSearchParams(url.hash.slice(1));
      if (url.origin !== self.location.origin || url.pathname.startsWith('/~oauth') ||
          url.pathname.startsWith('/auth/callback') ||
          ['code', 'access_token', 'refresh_token', 'error'].some((key) => url.searchParams.has(key) || hash.has(key))) return;
      return client.navigate(client.url);
    }));
  } finally {
    await self.registration.unregister();
  }
})()));