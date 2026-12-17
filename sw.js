// Retire the legacy image cache. All other caches on this shared origin
// belong to other applications. HTTP caching now handles site assets.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await caches.delete('hivebuilds-cache-v1');
    await self.registration.unregister();
  })());
});
