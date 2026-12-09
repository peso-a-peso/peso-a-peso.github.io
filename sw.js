// Peso a Peso: abre sin conexión. Siempre intenta la red primero, así cada versión nueva llega sola.
const CACHE = "pap-v10";
const FILES = ["./", "index.html", "icon.svg", "icon-192.png", "manifest.webmanifest", "fonts/fraunces.woff2", "fonts/fraunces-italic.woff2", "fonts/geist.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // el dólar y la inflación van directo a la red
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});
