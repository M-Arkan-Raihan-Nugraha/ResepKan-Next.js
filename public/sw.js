/* ResepKan service worker - offline untuk PWA.
 *
 * Strategi:
 * - Navigasi halaman aplikasi: network-first, salinan sukses disimpan
 *   agar resep/koleksi yang pernah dibuka tetap bisa dimasak offline.
 *   Halaman akun (profil/login/reset/auth) tidak pernah disimpan, dan
 *   tombol Keluar menghapus seluruh cache.
 * - Aset statis Next (ber-hash): cache-first.
 * - Gambar (termasuk Pexels): stale-while-revalidate, dibatasi jumlahnya.
 * - API publik (resep/bahan): stale-while-revalidate.
 */
const CACHE_VERSION = "resepkan-v6";
const PAGE_CACHE = `${CACHE_VERSION}-pages`;
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;
const API_CACHE = `${CACHE_VERSION}-api`;
const KNOWN_CACHES = [PAGE_CACHE, STATIC_CACHE, IMAGE_CACHE, API_CACHE];
const PRECACHE = ["/offline", "/icons/icon-192.png", "/icons/icon-512.png", "/manifest.webmanifest"];
const NEVER_CACHE_PREFIXES = ["/profile", "/login", "/reset-password", "/auth/"];
const PUBLIC_API_PREFIXES = ["/api/recipes", "/api/ingredients"];
const IS_LOCALHOST =
  self.location.hostname === "localhost" || self.location.hostname === "127.0.0.1";

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  await Promise.all(keys.slice(0, keys.length - maxEntries).map((key) => cache.delete(key)));
}

function staleWhileRevalidate(event, cacheName, maxEntries) {
  event.respondWith(
    caches.open(cacheName).then(async (cache) => {
      const cached = await cache.match(event.request);
      const network = fetch(event.request)
        .then((response) => {
          if (response.ok || response.type === "opaque") {
            cache.put(event.request, response.clone()).catch(() => undefined);
            if (maxEntries) trimCache(cacheName, maxEntries).catch(() => undefined);
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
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
          keys.filter((key) => !KNOWN_CACHES.includes(key)).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (IS_LOCALHOST) return;

  // Gambar lintas origin (foto resep Pexels): SWR dengan batas entri.
  if (url.origin !== self.location.origin) {
    if (request.destination === "image") staleWhileRevalidate(event, IMAGE_CACHE, 80);
    return;
  }

  if (NEVER_CACHE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return;

  if (PUBLIC_API_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    staleWhileRevalidate(event, API_CACHE, 40);
    return;
  }
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches
              .open(PAGE_CACHE)
              .then(async (cache) => {
                await cache.put(request, copy);
                await trimCache(PAGE_CACHE, 60);
              })
              .catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request, { ignoreSearch: true });
          return cached || (await caches.match("/offline")) || Response.error();
        }),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || PRECACHE.includes(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches
                .open(STATIC_CACHE)
                .then((cache) => cache.put(request, copy))
                .catch(() => undefined);
            }
            return response;
          }),
      ),
    );
    return;
  }

  if (request.destination === "image") staleWhileRevalidate(event, IMAGE_CACHE, 80);
});
