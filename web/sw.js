/* Offline-Speicher: immer zuerst das Netz, bei Ausfall die zuletzt geladene Version */
const CACHE = 'stundenplan-v5';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'lib.js', 'model.js', 'views.js', 'dialogs.js', 'icon.png', 'favicon.png'];
const key = r => { const u = new URL(r.url); u.search = ''; return u.href; };

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r)
    .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key(r), copy)); } return res; })
    .catch(() => caches.match(key(r))));
});
