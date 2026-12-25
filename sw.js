// Hra na ploche: stranka sa vzdy berie z internetu (najnovsia verzia), bez internetu z pamate.
const V = '11070c752a', CACHE = 'ceruzkova-hra-' + V;
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll([new Request('./', { cache: 'no-cache' }), 'hra.js?v=' + V, 'manifest.webmanifest', 'ikony/ikona-192.png']))); });
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('ceruzkova-hra-') && k !== CACHE) await caches.delete(k); await clients.claim(); })()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('verzia.json')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), nav = e.request.mode === 'navigate', key = nav ? './' : e.request;
    if (u.searchParams.has('v')) { const hit = await c.match(e.request); if (hit) return hit; }
    try {
      const net = fetch(e.request, { cache: 'no-cache' }), old = nav && await c.match(key);
      const r = await (old ? Promise.race([net, new Promise((_, no) => setTimeout(no, 5000))]) : net);
      if (r.ok && !u.searchParams.has('v')) c.put(key, r.clone()); return r;
    } catch (err) { const hit = await c.match(key); if (hit) return hit; throw err || new Error('offline'); }
  })());
});
