// Bildirimden açılacak adres yalnızca site içinde olabilir.
// Aksi hâlde sunucudan gelen bir URL kullanıcıyı başka bir siteye yönlendirebilir.
function safeUrl(raw) {
  try {
    const url = new URL(String(raw || '/'), self.location.origin);
    if (url.origin !== self.location.origin) return '/';
    return url.pathname + url.search + url.hash;
  } catch (e) {
    return '/';
  }
}

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const options = {
    body: data.body || 'Yeni bildirim',
    icon: data.icon || '/mc/crpr.png',
    badge: data.badge || '/mc/crpr.png',
    tag: data.tag || 'default',
    data: { url: safeUrl(data.url) },
    vibrate: [200, 100, 200],
    actions: data.actions || []
  };
  event.waitUntil(self.registration.showNotification(data.title || 'TurboluMC', options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = safeUrl(event.notification.data?.url || '/');
  event.waitUntil(clients.openWindow(url));
});
