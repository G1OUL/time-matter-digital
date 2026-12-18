const scope = self.registration.scope;
const prefix = "time-matter:" + scope + ":";
const version = prefix + "app3";
const pages = [
  "index",
  "about",
  "contact",
  "services",
  "faq",
  "eligibility",
  "emi",
].map((name) => name + ".html");
const resources = [
  ...pages,
  "tools.js?v=app3",
  "style.css?v=app3",
  "app.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "logo.jpg",
  ...[
    "photos/business-loan.jpg",
    "photos/car-loan.jpg",
    "photos/corporate-loan.jpg",
    "photos/credit-card.jpg",
    "photos/home-loan.jpg",
    "photos/insurance.jpg",
    "photos/mortgage.jpg",
    "photos/officephoto.jpg",
    "photos/personal-loan.jpg",
    "photos/unsecured-od.jpg",
  ],
];
const paths = new Set(resources.map((path) => new URL(path, scope).pathname));
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(version).then((cache) => cache.addAll(resources)),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== version) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (request.method !== "GET" || !url.href.startsWith(scope)) return;
  const path =
    url.pathname === new URL(scope).pathname
      ? new URL("index.html", scope).pathname
      : url.pathname;
  if (!paths.has(path)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const cached = await cache.match(new URL(path, scope), {
        ignoreSearch: true,
      });
      if (cached && request.destination === "image") return cached;
      try {
        const response = await fetch(request);
        if (response.ok && !response.redirected) return response;
        return cached || response;
      } catch {
        return cached || Response.error();
      }
    })(),
  );
});
