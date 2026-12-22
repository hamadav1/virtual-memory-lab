// Network first, so updates show up at once; the saved copy is used offline.
const CACHE = "vmlab-v1";
const FILES = ["./", "manifest.webmanifest", "favicon.ico", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  // Caches are shared by every site on this origin: remove only our own old ones.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("vmlab-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  const page = new URL("./", self.registration.scope).href;
  const key = url.origin + url.pathname === page + "index.html" ? page : url.origin + url.pathname;
  const known = FILES.some(f => new URL(f, self.registration.scope).href === key);
  if (e.request.method !== "GET" || !known) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy)));
    }
    return res;
  }).catch(() => caches.open(CACHE).then(c => c.match(key)).then(r => r || Response.error())));
});
