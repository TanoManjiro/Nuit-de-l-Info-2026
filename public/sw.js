/*
 * Service worker d'Écume : garde l'application en cache pour la traversée sous la Manche.
 * - Pages : réseau d'abord, cache si le réseau ne répond pas.
 * - Fichiers du site (JS, CSS, images) et polices : cache d'abord, mis à jour en arrière-plan.
 * - Supabase, Open-Meteo et les fonctions serveur ne passent jamais par ce cache :
 *   leurs données hors connexion sont gérées par l'application elle-même.
 */
const VERSION = "ecume-v1";
const PAGES = `${VERSION}-pages`;
const ASSETS = `${VERSION}-assets`;
const APP_SHELL = "/__app-shell";
// Pages publiques rendues côté serveur : leur HTML ne peut pas servir de coque aux autres pages.
const PUBLIC_PAGES = new Set(["/", "/auth", "/inscription"]);
const FONT_HOSTS = new Set(["fonts.googleapis.com", "fonts.gstatic.com"]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.addAll(["/", "/favicon.svg"]))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isCacheableAsset(url) {
  if (FONT_HOSTS.has(url.hostname)) return true;
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith("/_serverFn") || url.pathname.startsWith("/api/")) return false;
  return true;
}

async function savePage(request, response) {
  const cache = await caches.open(PAGES);
  await cache.put(request, response.clone());
  const path = new URL(request.url).pathname;
  if (!PUBLIC_PAGES.has(path)) await cache.put(APP_SHELL, response.clone());
}

async function handlePage(request) {
  try {
    const response = await fetch(request);
    if (response.ok) await savePage(request, response);
    return response;
  } catch {
    const cache = await caches.open(PAGES);
    const path = new URL(request.url).pathname;
    const cached =
      (await cache.match(request, { ignoreSearch: true })) ||
      (!PUBLIC_PAGES.has(path) && (await cache.match(APP_SHELL))) ||
      (await cache.match("/"));
    return cached || Response.error();
  }
}

async function handleAsset(request) {
  const cache = await caches.open(ASSETS);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok || response.type === "opaque") void cache.put(request, response.clone());
      return response;
    })
    .catch(() => undefined);
  return cached || (await network) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate" && url.origin === self.location.origin) {
    event.respondWith(handlePage(request));
    return;
  }
  if (isCacheableAsset(url)) event.respondWith(handleAsset(request));
});

// L'application envoie les fichiers chargés avant l'arrivée du service worker.
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "cache-urls" || !Array.isArray(data.urls)) return;
  event.waitUntil(
    Promise.all(
      data.urls.map(async (raw) => {
        try {
          const url = new URL(raw, self.location.origin);
          if (url.origin !== self.location.origin) return;
          const response = await fetch(url, { credentials: "same-origin" });
          if (!response.ok) return;
          const isPage = (response.headers.get("content-type") || "").includes("text/html");
          if (isPage) await savePage(new Request(url), response);
          else await (await caches.open(ASSETS)).put(url, response);
        } catch {
          // Un fichier manquant n'empêche pas les autres d'être gardés.
        }
      }),
    ),
  );
});
