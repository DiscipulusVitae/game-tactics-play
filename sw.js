const CACHE_NAME = "gt-r1-offline-1193534e86";
const PRECACHE_URLS = [
  "./",
  "./apple-touch-icon.png",
  "./assets/BitmapFont-DGJO7qki.js",
  "./assets/CanvasRenderer-BaneollC.js",
  "./assets/Filter-BAPcCoj7.js",
  "./assets/RenderTargetSystem-B2BLKtJd.js",
  "./assets/WebGLRenderer-Don9LdJk.js",
  "./assets/WebGPURenderer-CD7USDCR.js",
  "./assets/browserAll-CPrQomZK.js",
  "./assets/getTexelRangeRects-Dky4__sy.js",
  "./assets/index-Bv4fjbJP.css",
  "./assets/index-Cz-22cGQ.js",
  "./assets/units/bulwark.png",
  "./assets/units/chemist.png",
  "./assets/units/grunt.png",
  "./assets/units/raider.png",
  "./assets/units/shooter.png",
  "./assets/units/skirmisher.png",
  "./assets/units/slinger.png",
  "./assets/units/vanguard.png",
  "./assets/webworkerAll-DiDB0oAd.js",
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
