// GiveOwl service worker: makes giveowl.com installable and lets /browse/ open offline (v3: /browse/ is split into app.js, per-language lang/*.js, data.js and detaljer.js; all are cached on first use).
// Pages and data.json: network first (always fresh when online), cache as fallback.
// Static assets (images, logos): cache first, refreshed in the background. CSS/JS: network first, so new HTML never meets old CSS
// (several pages link /assets/site.css without a ?v= version). No tracking, no push.
const V = 'giveowl-v3';
const KJERNE = ['/browse/', '/browse/index.html', '/browse/config.js', '/browse/sprak.js', '/browse/lang/en.js', '/browse/app.js', '/browse/data.js', '/browse/detaljer.js', '/assets/site.css', '/assets/owl.svg', '/assets/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(KJERNE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  const kode = /\.(css|js)$/.test(u.pathname);
  const json = u.pathname.startsWith('/assets/') && u.pathname.endsWith('.json');
  const statisk = !kode && !json && (u.pathname.startsWith('/assets/') || u.pathname.startsWith('/og/'));
  if (statisk) {
    e.respondWith(caches.open(V).then(c => c.match(r).then(t => { const n = fetch(r).then(s => { if (s.ok) c.put(r, s.clone()); return s; }).catch(() => t); return t || n; })));
    return;
  }
  if (json) {
    // G-173 (31.12.2026): counts and data files: network first, cached copy only when offline.
    const nøkkel = u.origin + u.pathname;
    e.respondWith(fetch(r, { cache: 'no-store' }).then(s => {
      if (s.ok) { const k = s.clone(); caches.open(V).then(c => c.put(nøkkel, k)); }
      return s;
    }).catch(() => caches.open(V).then(c => c.match(nøkkel)).then(t => t || Response.error())));
    return;
  }
  e.respondWith(fetch(r).then(s => { if (s.ok && (r.mode === 'navigate' || kode || u.pathname === '/data.json' || u.pathname.startsWith('/browse/'))) { const k = s.clone(); caches.open(V).then(c => c.put(r, k)); } return s; })
    .catch(() => caches.match(r, { ignoreSearch: kode || u.pathname === '/data.json' }).then(t => t || (r.mode === 'navigate' ? caches.match('/browse/') : Response.error()))));
});
