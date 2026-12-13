const CACHE_NAME = "gt-r1-offline-d1073a666e";
const PRECACHE_URLS = [
  "./",
  "./apple-touch-icon.png",
  "./assets/BitmapFont-DrgUA0jP.js",
  "./assets/CanvasRenderer-DlsWQOTU.js",
  "./assets/Filter-DGLgb5dB.js",
  "./assets/RenderTargetSystem-BcJkzSio.js",
  "./assets/WebGLRenderer-DSvp9Axh.js",
  "./assets/WebGPURenderer-aWyUee14.js",
  "./assets/browserAll-DnJ12Uy0.js",
  "./assets/getTexelRangeRects-OhA61MvO.js",
  "./assets/index-B7oIDqX5.css",
  "./assets/index-fUi5c76O.js",
  "./assets/units/bulwark.png",
  "./assets/units/chemist.png",
  "./assets/units/grunt.png",
  "./assets/units/raider.png",
  "./assets/units/shooter.png",
  "./assets/units/skirmisher.png",
  "./assets/units/slinger.png",
  "./assets/units/vanguard.png",
  "./assets/webworkerAll-BKkGGGLi.js",
  "./icon-192-maskable.png",
  "./icon-192.png",
  "./icon-512-maskable.png",
  "./icon-512.png",
  "./icon.svg",
  "./index.html",
  "./manifest.webmanifest"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then(async (keys) => {
        const current = await caches.open(CACHE_NAME);
        for (const request of await current.keys()) {
          const url = new URL(request.url);
          if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) await current.delete(request);
        }
        await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // Runtime API responses include authenticated snapshots and unbounded SSE streams.
  // They must never enter the offline asset cache.
  if (url.pathname.startsWith("/api/")) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request, { cache: "no-cache" }).then(async (resp) => {
        if (resp && resp.status === 200) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put("./index.html", resp.clone());
        }
        return resp;
      }).catch(async () => await caches.match("./index.html", { ignoreSearch: true, ignoreVary: true }) || Response.error())
    );
    return;
  }

  const isManifest = event.request.destination === "manifest" || url.pathname.endsWith("/manifest.webmanifest");
  if (isManifest) {
    event.respondWith(
      fetch(event.request, { cache: "no-cache" }).then(async (resp) => {
        if (resp && resp.status === 200) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(event.request, resp.clone());
        }
        return resp;
      }).catch(async () => await caches.match(event.request, { ignoreSearch: true, ignoreVary: true }) || Response.error())
    );
    return;
  }

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true, ignoreVary: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((resp) => {
        if (resp && resp.status === 200) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
        }
        return resp;
      });
    })
  );
});
