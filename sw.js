const CACHE = "nova-shell-v2";
const SHELL = [
  "./", "./index.html", "./css/styles.css",
  "./js/app.js", "./js/api.js", "./js/config.js", "./js/store.js", "./js/ui.js", "./js/voice.js",
  "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"
];
 
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(SHELL.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});
 
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
 
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Never cache API calls or cross-origin requests (fonts, server)
  if (e.request.method !== "GET" || url.origin !== self.location.origin || url.pathname.includes("/api/")) return;
 
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const network = fetch(e.request).then((res) => {
        if (res.ok) caches.open(CACHE).then((c) => c.put(e.request, res.clone()));
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
 
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow("./#remindersSection"));
