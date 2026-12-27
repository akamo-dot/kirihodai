const prefix = "kirihodai-assets-",
  version = prefix + "80";
const files =
  "./ music.js combo.js swipe-guard.js forge.js glass.js flair.js opening.js polish.css night.webp street-home.webp city/r019_mid.webp actions.js weak.js carve-physics.js carving.js public/art/room_paper.webp public/art/room_grain.webp public/art/room_in3.webp room-sections.js public/art/room_in0.webp public/art/room_in1.webp public/art/room_in2.webp rooms.json musou.css musou.js public/art/room_kitchen.webp public/art/room_fridge.webp public/art/room_oven.webp public/art/room_cooker.webp public/art/room_cupboard.webp public/art/room_sink.webp public/art/room_table.webp public/art/room_bag.webp public/art/room_cabbage.webp public/art/room_egg.webp public/art/room_milk.webp public/art/room_pudding.webp public/art/room_plate.webp public/art/room_tomato.webp public/art/room_rice.webp public/art/room_kettle.webp path.css path.js training.js board.js levels.json public/art/kyuri.webp public/art/root.webp public/art/kyuri-face.webp public/art/root-face.webp public/art/board.webp feedback.js index.html brand.js brand.css gear.js gear.css impact.js public/art/plume.webp core.js suite.js dojo.css matter.js cylinder.js practice.js modes.css trials.js rank.js art.js game.js giant.js input.js render.js sprites.js sound.js app.js base.css ui.css brush.ttf feel.json app.webmanifest gallery.js objects.json 180.png 192.png 512.png mask.png launch.png".split(
    " ",
  );
const gallery = [
  ...Array.from({length:8},(_,i)=>"public/art/action"+i+".webp"),
  ...Array.from({ length: 5 }, (_, i) => "public/art/scene" + i + ".webp"),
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
  "public/art/sen_plate.webp",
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
  "public/art/mannequin.webp",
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
  "public/art/koma_in.webp",
  "public/art/koma_out.webp",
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
  "public/art/pine_in.webp",
  "public/art/pine_out.webp",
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
files.push(
  ...[
    "desk.js",
    "straw.js",
    "dojo.js",
    "blades.js",
    "targets.json",
    "swords.json",
    "public/art/card_desk.webp",
    "public/art/card_maki.webp",
    "public/art/desk_board_in.webp",
    "public/art/desk_board_out.webp",
    "public/art/desk_book0_in.webp",
    "public/art/desk_book0_out.webp",
    "public/art/desk_book1_in.webp",
    "public/art/desk_book1_out.webp",
    "public/art/desk_book2_in.webp",
    "public/art/desk_book2_out.webp",
    "public/art/desk_drawer_in.webp",
    "public/art/desk_drawer_out.webp",
    "public/art/desk_keyboard_in.webp",
    "public/art/desk_keyboard_out.webp",
    "public/art/desk_leg_in.webp",
    "public/art/desk_leg_out.webp",
    "public/art/desk_monitor_in.webp",
    "public/art/desk_monitor_off.webp",
    "public/art/desk_monitor_out.webp",
    "public/art/desk_mouse_in.webp",
    "public/art/desk_mouse_out.webp",
    "public/art/desk_mug_in.webp",
    "public/art/desk_mug_out.webp",
    "public/art/desk_papers_in.webp",
    "public/art/desk_papers_out.webp",
    "public/art/desk_pc_in.webp",
    "public/art/desk_pc_off.webp",
    "public/art/desk_pc_out.webp",
    "public/art/desk_stand_in.webp",
    "public/art/desk_stand_out.webp",
    "public/art/maki_face_burnt.webp",
    "public/art/maki_long_burnt.webp",
    "public/art/office.webp",
    "public/audio/beam/1.wav",
    "public/audio/beam/2.wav",
    "public/audio/beam/3.wav",
    "public/audio/beam/4.wav",
    "public/audio/beam/5.wav",
  ],
  ...gallery,
  "public/audio/index.json",
);
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches.open(version).then(async (c) => {
      // Update the shell atomically. A temporary miss on a secondary texture
      // must not strand existing players on the previous release.
      const required=files.filter(path=>!path.startsWith("public/")||path==="public/audio/index.json");
      const optional=files.filter(path=>!required.includes(path));
      for(const batch of [required,optional]){
        for(let i=0;i<batch.length;i+=5)await Promise.all(batch.slice(i,i+5).map(async path=>{
          try{await c.add(new Request(path,{cache:"reload"}))}
          catch(e){if(batch===required)await c.add(new Request(path,{cache:"reload"}))}
        }))
      }
      const audio = await (await c.match("public/audio/index.json")).json();
      for (const f of Object.values(audio).flat())
        if (/^[a-zA-Z0-9_-]+[.](wav|mp3|m4a)$/i.test(f))
          await c.add("public/audio/" + f).catch(() => {});
      await self.skipWaiting();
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
            fetch(e.request).then(response=>{
              if(response.ok && /\/public\/audio\/arc-[a-z]+\.mp3$/.test(e.request.url))c.put(e.request,response.clone()).catch(()=>{});
              return response
            }),
        ),
    );
});
