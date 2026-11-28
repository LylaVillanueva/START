/* Build-time-generated local asset list. This cache never contains user records. */
const BUILD_ID = "__BUILD_ID__";
const PRECACHE = __PRECACHE__;
const CACHE_PREFIX = "start-static-";
const CACHE_NAME = `${CACHE_PREFIX}${BUILD_ID}`;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(PRECACHE);
    // First install can take control immediately. Updates wait for an explicit tap.
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data === "START_SKIP_WAITING") self.skipWaiting();
  if (event.data === "START_CACHE_STATUS") {
    event.ports?.[0]?.postMessage({ cachedFiles: PRECACHE.length, buildId: BUILD_ID });
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cached = await caches.match(request);
        if (cached) return cached;
        const route = new URL(request.url).pathname;
        const variants = [
          route.endsWith("/") ? `${route}index.html` : `${route}.html`,
          route.endsWith("/") ? route : `${route}/index.html`,
        ];
        for (const candidate of variants) {
          const routePage = await caches.match(candidate);
          if (routePage) return routePage;
        }
        const requestedParts = route.replace(/\/$/, "").split("/");
        const dynamicPage = PRECACHE.find((candidate) => {
          if (!candidate.endsWith(".html") || !candidate.includes("[")) return false;
          const templateParts = candidate.replace(/\.html$/, "").replace(/\/$/, "").split("/");
          return templateParts.length === requestedParts.length && templateParts.every((part, index) =>
            (part.startsWith("[") && part.endsWith("]")) || part === requestedParts[index]);
        });
        if (dynamicPage) {
          const routePage = await caches.match(dynamicPage);
          if (routePage) return routePage;
        }
        const shell = await caches.match("/index.html");
        if (shell) return shell;
        return new Response("START is offline. Reconnect once to finish preparing this page.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
