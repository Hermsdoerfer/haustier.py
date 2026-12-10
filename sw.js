// Service Worker: Offline-Nutzung und Cross-Origin-Isolation.
// Setzt die Kopfzeilen COOP/COEP, damit SharedArrayBuffer verfügbar ist (direkte input()-Eingabe und sanfter Programmabbruch).
const VERSION = "1475a481aba0";
const CACHE = "haustier-" + VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch("./precache.json", { cache: "no-store" });
      const liste = await r.json();
      // einzeln laden, damit eine fehlende Datei nicht die gesamte Installation verhindert
      await Promise.all(liste.dateien.map(async (u) => { try { const a = await fetch(u, { cache: "no-store" }); if (a.ok) await cache.put(new URL(u, self.registration.scope).href, a); } catch (e) { /* später erneut */ } }));
    } catch (e) { /* offline beim ersten Laden */ }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("haustier-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

function mitIsolation(antwort) {
  if (!antwort || antwort.status === 0 || antwort.type === "opaque") return antwort;
  const h = new Headers(antwort.headers);
  h.set("Cross-Origin-Embedder-Policy", "require-corp");
  h.set("Cross-Origin-Opener-Policy", "same-origin");
  h.set("Cross-Origin-Resource-Policy", "same-origin");
  return new Response(antwort.body, { status: antwort.status, statusText: antwort.statusText, headers: h });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const url = new URL(req.url); url.search = "";
    const ziel = req.mode === "navigate" ? new URL("./index.html", self.registration.scope).href : url.href;
    let treffer = await cache.match(ziel);
    if (!treffer) {
      try {
        treffer = await fetch(req);
        if (treffer.ok && treffer.type === "basic") cache.put(ziel, treffer.clone());
      } catch (e) {
        return new Response("Offline: Diese Datei wurde noch nicht gespeichert.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    }
    return mitIsolation(treffer);
  })());
});
