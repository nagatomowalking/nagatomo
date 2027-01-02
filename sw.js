// Nagatomo: tiene l'app pronta anche senza rete e mostra gli avvisi
const V = 'naga-1.11', PEZZI = ['./', 'icona-192.png', 'icona-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(PEZZI)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('naga-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // le altre pagine del sito (videoguide) e i filmati passano dritti: qui si tiene solo l'app
  const radice = new URL('./', self.registration.scope).pathname;
  if (/\.mp4$/.test(u.pathname) || (e.request.mode === 'navigate' && ![radice, radice + 'index.html'].includes(u.pathname))) return;
  if (e.request.mode === 'navigate') {
    // prima la rete, cosi' le novita' arrivano da sole; se tarda o manca, l'ultima copia buona
    e.respondWith((async () => {
      const c = await caches.open(V), stop = new AbortController(), t = setTimeout(() => stop.abort(), 5000);
      try { const r = await fetch(new URL('./', self.registration.scope), { signal: stop.signal, cache: 'no-cache' }); if (r.ok) { c.put('./', r.clone()); return r; } throw 0; } catch { return (await c.match('./')) || Response.error(); } finally { clearTimeout(t); }
    })());
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
self.addEventListener('push', e => {
  let n = {}; try { n = e.data.json().notification || {}; } catch { }
  e.waitUntil((async () => {
    await self.registration.showNotification(n.title || 'Nagatomo', { body: n.body || 'Ci sono novità nel gruppo. Tocca per vederle.', lang: 'it', tag: n.tag || 'novita', renotify: true, icon: 'icona-192.png', badge: 'segno-96.png', data: { u: n.navigate || self.registration.scope } });
    (await self.clients.matchAll({ type: 'window' })).forEach(c => c.postMessage({ nuovo: 1 }));
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = new URL(e.notification.data && e.notification.data.u || self.registration.scope, self.registration.scope), ev = u.searchParams.get('e') || '';
  e.waitUntil((async () => {
    const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), c = l.find(x => x.url.startsWith(self.registration.scope));
    if (c) { await c.focus(); c.postMessage({ apri: ev }); return; }
    await self.clients.openWindow(self.registration.scope + (ev ? '?e=' + encodeURIComponent(ev) : ''));
  })());
});
