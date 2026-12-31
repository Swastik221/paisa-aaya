// Keeps the app working with no signal. The network always wins, so a changed rate is never hidden by an old copy.
const CACHE = 'paisa-aaya-1';
const FILES = ['./', 'app.html', 'styles.css', 'home.js', 'app.js', 'billform.js', 'book.js', 'dates.js', 'dom.js', 'interest.js', 'messages.js', 'parse.js', 'words.js', 'manifest.webmanifest', 'icons/mark.svg', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('paisa-aaya-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
      return res;
    }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()),
  );
});
