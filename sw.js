// Monsterfang Service Worker: Offline nach dem ersten Laden.
// Bei Updates des Spiels die Zahl bei VERSION erhöhen.
const VERSION = 'mf-v1';
const OK_HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => { self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  if (!same && !OK_HOSTS.includes(url.hostname)) return; // Google-Login, PeerJS-Server usw. nie anfassen

  if (same) {
    // Eigene Dateien: erst Netz (damit Updates ankommen), sonst Cache
    e.respondWith(
      fetch(req).then(r => {
        if (r.ok) { const c = r.clone(); caches.open(VERSION).then(ca => ca.put(req, c)); }
        return r;
      }).catch(() => caches.match(req).then(m => m || caches.match('./')))
    );
  } else {
    // Bibliotheken/Schriften: erst Cache, sonst Netz
    e.respondWith(
      caches.match(req).then(m => m || fetch(req).then(r => {
        if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSION).then(ca => ca.put(req, c)); }
        return r;
      }))
    );
  }
});
