// Peso a Peso: abre sin conexión. Siempre intenta la red primero, así cada versión nueva llega sola.
// Si la señal es mala y la red tarda más de 3 segundos, abre con lo guardado y deja la versión nueva lista para la próxima.
const CACHE = "pap-v10";
const FILES = ["./", "index.html", "privacidad.html", "terminos.html", "paginas.css", "favicon.ico", "icon.svg", "icon-192.png", "manifest.webmanifest", "fonts/fraunces.woff2", "fonts/fraunces-italic.woff2", "fonts/geist.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // el dólar y la inflación van directo a la red
  const saved = () => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: e.request.mode === "navigate" }));
  const net = fetch(e.request).then(r => {
    // Solo se guardan respuestas buenas: un error o una página 404 no pisa lo que ya andaba
    if (r.ok && r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(r => r || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
