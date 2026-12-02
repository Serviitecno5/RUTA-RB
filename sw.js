/* Hoja de ruta RB: guarda la app en el teléfono para que abra sin conexión.
   Cambiá el número de VERSION cuando subas una versión nueva de los archivos. */
const VERSION = "ruta-rb-v1";
const ARCHIVOS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

/* La app abre siempre al instante con lo guardado y, si hay señal, se actualiza para la próxima vez.
   Los datos (la planilla) no pasan por acá: los maneja la app. */
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  const propia = u.origin === self.location.origin;
  const fuente = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!propia && !fuente) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const guardado = await cache.match(req, { ignoreSearch: propia }) || (req.mode === "navigate" ? await cache.match("./index.html") : null);
    const red = fetch(req).then(res => { if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (guardado) { e.waitUntil(red); return guardado; }
    const r = await red;
    return r || new Response("Sin conexión", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }));
});
