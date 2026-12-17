const CACHE_VERSION = "sk-v1";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PORTFOLIO_IMAGE_CACHE = `${CACHE_VERSION}-portfolio-images`;
const ORDER_STATUS_CACHE = `${CACHE_VERSION}-order-status`;

const PRECACHE_URLS = [
  "/",
  "/manifest.json",
  "/icon.svg",
  "/pwa-192x192.png",
  "/pwa-512x512.png",
  "/apple-touch-icon.png",
];

const MAX_IMAGE_ENTRIES = 120;

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
  );
});

self.addEventListener("activate", (event) => {
  const allowedCaches = new Set([STATIC_CACHE, PORTFOLIO_IMAGE_CACHE, ORDER_STATUS_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (!allowedCaches.has(key)) {
              return caches.delete(key);
            }
            return Promise.resolve(true);
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

function isPortfolioImageRequest(request, url) {
  if (request.method !== "GET") return false;
  if (request.destination === "image") return true;
  if (url.pathname.startsWith("/_next/image")) return true;
  if (url.hostname.includes("images.unsplash.com")) return true;
  return /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(url.pathname);
}

function isOrderStatusRequest(request, url) {
  if (request.method !== "GET") return false;
  if (url.origin !== self.location.origin) return false;
  return (
    url.pathname.startsWith("/api/orders") ||
    url.pathname.startsWith("/api/notifications") ||
    url.pathname.startsWith("/api/auth/me")
  );
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxEntries) {
    await cache.delete(keys[0]);
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }
  try {
    const response = await fetch(request);
    if (response && (response.ok || response.type === "opaque")) {
      await cache.put(request, response.clone());
      void trimCache(cacheName, MAX_IMAGE_ENTRIES);
    }
    return response;
  } catch {
    return new Response("", { status: 504, statusText: "Offline" });
  }
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    return new Response(
      JSON.stringify({
        success: false,
        error: "You are offline and no cached order data is available yet.",
      }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // 1. CacheFirst for portfolio & studio images
  if (isPortfolioImageRequest(request, url)) {
    event.respondWith(cacheFirst(request, PORTFOLIO_IMAGE_CACHE));
    return;
  }

  // 2. NetworkFirst for client order statuses & portal endpoints
  if (isOrderStatusRequest(request, url)) {
    event.respondWith(networkFirst(request, ORDER_STATUS_CACHE));
    return;
  }
});
