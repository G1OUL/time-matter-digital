self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
// Authenticated app pages, session responses and documents must never enter Cache Storage.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.mode === "navigate" && request.method === "GET") {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(
            '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><h1>You are offline</h1><p>Reconnect to open Time Matter Digital Finance.</p><a href="/">Try again</a>',
            {
              status: 503,
              headers: {
                "Content-Type": "text/html;charset=utf-8",
                "Cache-Control": "no-store",
              },
            },
          ),
      ),
    );
  }
});
