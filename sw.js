const prefix = "kirihodai-assets-",
  version = prefix + "3";
const files =
  "./ index.html core.js art.js game.js giant.js input.js render.js sprites.js sound.js app.js base.css ui.css brush.ttf feel.json app.webmanifest hero.webp gallery.js objects.json public/art/daruma_big_in.webp public/art/daruma_big_out.webp public/art/daruma_in.webp public/art/daruma_out.webp public/art/liberty_big_in.webp public/art/liberty_big_out.webp public/art/liberty_in.webp public/art/liberty_out.webp public/art/tai_big_in.webp public/art/tai_big_out.webp public/art/tai_in.webp public/art/tai_out.webp 180.png 192.png 512.png mask.png launch.png".split(
    " ",
  );
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) =>
        c.addAll(files.map((path) => new Request(path, { cache: "reload" }))),
      ),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== version) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    e.request.url.startsWith(self.registration.scope)
  )
    e.respondWith(
      caches
        .open(version)
        .then(
          async (c) =>
            (await c.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
});
