const cache = "ethiofarm-v12";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(cache)
      .then((c) =>
        c.addAll([
          "/",
          ...[
            "app.js?v=12",
            "pages.css?v=12",
            "farm-tools.js?v=12",
            "account-pages.js?v=12",
            "portal.js?v=12",
            "style.css?v=12",
            "market.js?v=12",
            "icons.svg?v=12",
            "brand.svg",
            "dm-sans.woff2",
            "lora.woff2",
          ].map((s) => "/static/" + s),
        ]),
      )
      .then(() => self.skipWaiting()),
  ),
);

// The HTML selects the current script versions. An old cached page can hide
// new controls even when the API has already switched to the latest release.
async function openPage(request) {
  let response;
  try {
    response = await fetch(request, {
      cache: "no-cache",
      signal: AbortSignal.timeout?.(4500),
    });
    if (response.status < 500) return response;
  } catch {
    // Offline or waiting for the free server to wake up.
  }
  const fallback = await caches.open(cache).then((c) => c.match("/"));
  return fallback || response || Response.error();
}

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== "GET") return;
  if (u.pathname === "/" && e.request.mode === "navigate") {
    e.respondWith(openPage(e.request));
  } else if (u.pathname.startsWith("/static/")) {
    e.respondWith(
      caches
        .open(cache)
        .then((c) => c.match(e.request))
        .then((r) => r || fetch(e.request)),
    );
  }
});
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("ethiofarm-") && k !== cache)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
