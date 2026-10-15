importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');
importScripts('/notification-badges.js');

// OneSignal displays the notification; only record its ID here (no duplicates).
self.addEventListener('push', event => {
  try {
    const payload = event.data?.json();
    if (!payload) return;
    const custom = typeof payload.custom === 'string' ? JSON.parse(payload.custom) : payload.custom;
    const id = custom?.i || payload.notificationId;
    if (id) event.waitUntil(self.GemelloBadges.add(id, custom?.a?.tab || 'chat').catch(() => {}));
  } catch { /* Ignore payloads that do not belong to OneSignal. */ }
});