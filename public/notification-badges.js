// Shared by the page and messaging workers. No app-shell caching.
(function (root) {
  const DB = 'gemello-notification-badges';
  function open() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('events', { keyPath: 'key' });
        request.result.createObjectStore('meta');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function read(store, key) {
    const db = await open();
    try {
      return await new Promise((resolve, reject) => {
        const request = db.transaction(store).objectStore(store).get(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  }
  async function transact(store, callback) {
    const db = await open();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        callback(tx.objectStore(store));
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  }
  async function list() {
    const user = await read('meta', 'user');
    if (!user) return [];
    const db = await open();
    try {
      return await new Promise((resolve, reject) => {
        const request = db.transaction('events').objectStore('events').getAll();
        request.onsuccess = () => resolve(request.result.filter(e => e.user === user));
        request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  }
  async function syncBadge() {
    const events = await list();
    const count = events.filter(e => !e.read).length;
    try {
      if (count && root.navigator?.setAppBadge) await root.navigator.setAppBadge(count);
      else if (!count && root.navigator?.clearAppBadge) await root.navigator.clearAppBadge();
    } catch { /* OS badging may be unavailable or denied. */ }
    return count;
  }
  async function notifyPages() {
    if (root.clients) {
      const pages = await root.clients.matchAll({ type: 'window', includeUncontrolled: true });
      pages.forEach(page => page.postMessage({ type: 'gemello:badges-changed' }));
    } else {
      root.dispatchEvent(new Event('gemello:badges-changed'));
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('gemello-badges');
        channel.postMessage('changed');
        channel.close();
      }
    }
  }
  root.GemelloBadges = {
    list,
    async setUser(user) {
      await transact('meta', store => store.put(user, 'user'));
      await syncBadge();
      await notifyPages();
    },
    async add(id, tab = 'chat') {
      const user = await read('meta', 'user');
      if (!user || !id) return;
      await transact('events', store => {
        const key = `${user}:${id}`;
        const request = store.get(key);
        request.onsuccess = () => {
          if (!request.result) store.put({ key, user, tab, read: false, createdAt: Date.now() });
        };
      });
      await syncBadge();
      await notifyPages();
    },
    async markRead(tab) {
      const user = await read('meta', 'user');
      if (!user) return;
      await transact('events', store => {
        const request = store.openCursor();
        request.onsuccess = () => {
          const cursor = request.result;
          if (!cursor) return;
          const event = cursor.value;
          if (event.user === user && event.tab === tab && !event.read) cursor.update({ ...event, read: true });
          // Retain IDs for deduplication, but prune old read entries.
          if (event.read && event.createdAt < Date.now() - 30 * 86400000) cursor.delete();
          cursor.continue();
        };
      });
      await syncBadge();
      await notifyPages();
    },
  };
})(typeof window === 'undefined' ? self : window);