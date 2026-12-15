self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith('onyx-shell-')).map(k=>caches.delete(k)));
  } finally { await self.registration.unregister(); }
})()));
