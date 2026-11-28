// Loaded by the PWA service worker (see workbox.importScripts in vite.config.ts).
// FCM web push arrives as { notification: {title, body}, data }.
self.addEventListener('push', (event) => {
  const p = event.data ? event.data.json() : {};
  const n = p.notification || {};
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      // The open app already shows an in-app toast, so skip the system banner.
      if (clients.some((c) => c.visibilityState === 'visible')) return;
      return self.registration.showNotification(n.title || 'OurCircle', {
        body: n.body || '',
        icon: self.registration.scope + 'pwa-192x192.png',
        badge: self.registration.scope + 'pwa-192x192.png',
      });
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) =>
      clients.length ? clients[0].focus() : self.clients.openWindow(self.registration.scope)
    )
  );
});
