// Service worker minimal TravelAI.
// Objectif : rendre la PWA "installable" (critere navigateur) + cache de secours
// pour le shell de l'app. On n'intercepte PAS les appels API (travelai-api...) ni
// l'authentification : uniquement une strategie network-first douce sur les navigations.

const CACHE = "travelai-shell-v1";
const SHELL = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // On ne touche qu'aux requetes same-origin (jamais l'API backend ni les CDN tiers).
  if (url.origin !== self.location.origin) return;

  // Navigations : network-first, repli sur le cache si hors-ligne.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          const copy = resp.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          return resp;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match("/")))
    );
    return;
  }

  // Autres assets same-origin : cache-first leger.
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
