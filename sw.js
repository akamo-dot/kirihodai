const prefix = "kirihodai-assets-",
  version = prefix + "10";
const files =
  "./ index.html core.js dojo.css matter.js cylinder.js practice.js modes.css trials.js rank.js art.js game.js giant.js input.js render.js sprites.js sound.js app.js base.css ui.css brush.ttf feel.json app.webmanifest hero.webp gallery.js objects.json 180.png 192.png 512.png mask.png launch.png".split(
    " ",
  );
const gallery = [
  "public/art/maki_skin.webp",
  "public/art/maki_face.webp",
  "public/art/maki_long.webp",
  "public/art/maki_bits.webp",
  "public/art/bamboo_skin.webp",
  "public/art/bamboo_face.webp",
  "public/art/log_skin.webp",
  "public/art/log_face.webp",
  "public/art/alien_big_in.webp",
  "public/art/alien_big_out.webp",
  "public/art/alien_in.webp",
  "public/art/alien_out.webp",
  "public/art/apple_big_in.webp",
  "public/art/apple_big_out.webp",
  "public/art/apple_in.webp",
  "public/art/apple_out.webp",
  "public/art/bamboo_in.webp",
  "public/art/baum_in.webp",
  "public/art/baum_out.webp",
  "public/art/bldg2_in.webp",
  "public/art/bldg2_out.webp",
  "public/art/bldg3_in.webp",
  "public/art/bldg3_out.webp",
  "public/art/bldg4_in.webp",
  "public/art/bldg4_out.webp",
  "public/art/bldg_big_in.webp",
  "public/art/bldg_big_out.webp",
  "public/art/bldg_in.webp",
  "public/art/bldg_out.webp",
  "public/art/bomb_out.webp",
  "public/art/bread_in.webp",
  "public/art/bread_out.webp",
  "public/art/burger_big_in.webp",
  "public/art/burger_big_out.webp",
  "public/art/burger_in.webp",
  "public/art/burger_out.webp",
  "public/art/cabbage_in.webp",
  "public/art/cabbage_out.webp",
  "public/art/cake_big_in.webp",
  "public/art/cake_big_out.webp",
  "public/art/cake_in.webp",
  "public/art/cake_out.webp",
  "public/art/camera_in.webp",
  "public/art/camera_out.webp",
  "public/art/clock_in.webp",
  "public/art/clock_out.webp",
  "public/art/daifuku_in.webp",
  "public/art/daifuku_out.webp",
  "public/art/daikon_in.webp",
  "public/art/daikon_out.webp",
  "public/art/daruma_big_in.webp",
  "public/art/daruma_big_out.webp",
  "public/art/daruma_in.webp",
  "public/art/daruma_out.webp",
  "public/art/doll_in.webp",
  "public/art/doll_out.webp",
  "public/art/dragon_in.webp",
  "public/art/dragon_out.webp",
  "public/art/earth_big_in.webp",
  "public/art/earth_big_out.webp",
  "public/art/earth_in.webp",
  "public/art/earth_out.webp",
  "public/art/egg_in.webp",
  "public/art/egg_out.webp",
  "public/art/fridge_big_in.webp",
  "public/art/fridge_big_out.webp",
  "public/art/fridge_in.webp",
  "public/art/fridge_out.webp",
  "public/art/futomaki_big_in.webp",
  "public/art/futomaki_big_out.webp",
  "public/art/futomaki_in.webp",
  "public/art/futomaki_out.webp",
  "public/art/golf_in.webp",
  "public/art/golf_out.webp",
  "public/art/guitar_in.webp",
  "public/art/guitar_out.webp",
  "public/art/kokeshi_in.webp",
  "public/art/kokeshi_out.webp",
  "public/art/liberty_big_in.webp",
  "public/art/liberty_big_out.webp",
  "public/art/liberty_in.webp",
  "public/art/liberty_out.webp",
  "public/art/log_in.webp",
  "public/art/melon_big_in.webp",
  "public/art/melon_big_out.webp",
  "public/art/melon_in.webp",
  "public/art/melon_out.webp",
  "public/art/neko_big_in.webp",
  "public/art/neko_big_out.webp",
  "public/art/neko_in.webp",
  "public/art/neko_out.webp",
  "public/art/onion_in.webp",
  "public/art/onion_out.webp",
  "public/art/pagoda_big_in.webp",
  "public/art/pagoda_big_out.webp",
  "public/art/pagoda_in.webp",
  "public/art/pagoda_out.webp",
  "public/art/pine_in.webp",
  "public/art/pine_out.webp",
  "public/art/pisa_big_in.webp",
  "public/art/pisa_big_out.webp",
  "public/art/pisa_in.webp",
  "public/art/pisa_out.webp",
  "public/art/pumpkin_big_in.webp",
  "public/art/pumpkin_big_out.webp",
  "public/art/pumpkin_in.webp",
  "public/art/pumpkin_out.webp",
  "public/art/rock_big_in.webp",
  "public/art/rock_big_out.webp",
  "public/art/rock_in.webp",
  "public/art/rock_out.webp",
  "public/art/snowman_in.webp",
  "public/art/snowman_out.webp",
  "public/art/tai_big_in.webp",
  "public/art/tai_big_out.webp",
  "public/art/tai_in.webp",
  "public/art/tai_out.webp",
  "public/art/tank_in.webp",
  "public/art/tank_out.webp",
  "public/art/train_big_in.webp",
  "public/art/train_big_out.webp",
  "public/art/train_in.webp",
  "public/art/train_out.webp",
  "public/art/tv_big_in.webp",
  "public/art/tv_big_out.webp",
  "public/art/tv_in.webp",
  "public/art/tv_out.webp",
];
files.push(...gallery, "public/audio/index.json");
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches.open(version).then(async (c) => {
      for (let i = 0; i < files.length; i += 6)
        await c.addAll(
          files
            .slice(i, i + 6)
            .map((path) => new Request(path, { cache: "reload" })),
        );
      const audio = await (await c.match("public/audio/index.json")).json();
      for (const f of Object.values(audio).flat())
        if (/^[a-zA-Z0-9_-]+[.](wav|mp3|m4a)$/i.test(f))
          await c.add("public/audio/" + f).catch(() => {});
    }),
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
