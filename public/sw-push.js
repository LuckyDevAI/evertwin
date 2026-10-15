// Push notification service worker
// This file handles incoming push events and shows notifications
importScripts('/notification-badges.js');

self.addEventListener("push", (event) => {
  let data = { title: "EternyTwin", body: "", icon: "/pwa-icon-192.png" };

  try {
    if (event.data) {
      data = { ...data, ...event.data.json() };
    }
  } catch (e) {
    // If parsing fails, use the text as body
    if (event.data) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || "/pwa-icon-192.png",
    badge: "/pwa-icon-192.png",
    vibrate: [200, 100, 200],
    tag: "eternytwin-notification",
    renotify: true,
    data: {
      url: "/home",
    },
  };

  options.data.url = data.url || '/home';
  options.data.tab = data.tab || 'chat';
  event.waitUntil(Promise.all([
    self.registration.showNotification(data.title, options),
    self.GemelloBadges.add(data.notificationId || `push:${Date.now()}`, options.data.tab).catch(() => {}),
  ]));
});

// Handle notification click - open the app
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const urlToOpen = event.notification.data?.url || "/home";
  event.waitUntil(self.GemelloBadges.markRead(event.notification.data?.tab || 'chat').catch(() => {}));

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        // If app is already open, focus it
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && "focus" in client) {
            return client.focus();
          }
        }
        // Otherwise open new window
        return self.clients.openWindow(urlToOpen);
      })
  );
});
