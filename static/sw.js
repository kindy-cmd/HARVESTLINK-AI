const cache = "ethiofarm-v8";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(cache)
      .then((c) =>
        c.addAll([
          "/",
          "/?page=crop-doctor",
          ...[
            "app.js?v=8",
            "portal.js?v=8",
            "style.css?v=8",
            "icons.svg",
            "farm.svg",
            "1F331.svg",
            "1F33E.svg",
            "1F345.svg",
            "1F33D.svg",
            "1F954.svg",
          ].map((s) => "/static/" + s),
        ]),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("fetch", (e) => {
  let u = new URL(e.request.url);
  if (
    u.origin === location.origin &&
    e.request.method === "GET" &&
    (u.pathname === "/" || u.pathname.startsWith("/static/"))
  )
    e.respondWith(
      caches
        .open(cache)
        .then((c) => c.match(e.request))
        .then((r) => r || fetch(e.request)),
    );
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
      ),
  ),
);
