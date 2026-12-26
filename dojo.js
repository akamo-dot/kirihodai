"use strict";
window.matGame = (() => {
  const storage = {
    get(k) {
      try {
        return localStorage.getItem("kirihodai-" + k);
      } catch {}
    },
    set(k, v) {
      try {
        localStorage.setItem("kirihodai-" + k, v);
      } catch {}
    },
  };
  let targets,
    swords,
    scene,
    controller,
    choice = clamp(Math.round(Number(storage.get("voice")) || 0), 0, 2),
    blade,
    ken = false,
    epoch = 0;
  const factories = { assembly: makeDesk, cylinder: makeStraw };
  function settings() {
    $("blade").textContent = blade.name + " ⇄";
    $("blade").setAttribute("aria-label", blade.name + "。剣を持ち替える");
    $("blade").dataset.effect = blade.effect;
    $("ken").textContent = "剣豪 " + (ken ? "入" : "切");
    $("ken").setAttribute("aria-pressed", ken);
    $("voices").hidden = blade.effect !== "beam";
    Array.from($("voices").children).forEach((b, i) =>
      b.setAttribute("aria-pressed", choice === i),
    );
    $("matSound").textContent = mute ? "音 なし" : "音 あり";
  }
  function close() {
    epoch++;
    controller?.abort();
    scene?.cancel();
    scene = null;
    blades.stop();
    $("arena").hidden = true;
  }
  function select() {
    close();
    $("picker").hidden = false;
    $("choiceStatus").textContent = "斬る物を選ぶ";
    let last = storage.get("target");
    $("cards").replaceChildren(
      ...[...targets]
        .sort((a, b) => Number(b.id === last) - Number(a.id === last))
        .map((t) => {
          const b = document.createElement("button"),
            im = new Image(),
            title = document.createElement("span");
          im.src = "./public/" + t.card;
          im.alt = "";
          title.textContent = t.name;
          b.dataset.id = t.id;
          b.append(im, title);
          b.onclick = () => open(t);
          return b;
        }),
    );
  }
  async function open(t) {
    audio();
    blades.loadSnd();
    const id = ++epoch;
    $("choiceStatus").textContent = "準備中…";
    try {
      let images = {};
      if (t.type === "cylinder") {
        await ensurePhoto(t.id);
        images = photos.get(t.id).images;
      } else
        await Promise.all(
          [t.background, ...t.parts.flatMap((o) => [o.in, o.out, o.off])]
            .filter(Boolean)
            .map(async (f) => (images[f] = await readPhoto(f))),
        );
      if (id !== epoch) return;
      controller = new AbortController();
      $("arena").hidden = false;
      $("picker").hidden = true;
      $("new").textContent = "新しい" + t.name;
      $("mat").setAttribute("aria-label", t.name + "をなぞって斬る");
      settings();
      scene = factories[t.type](t, images, {
        signal: controller.signal,
        effect: blade.effect,
        ken,
      });
      scene.render();
      storage.set("target", t.id);
    } catch (e) {
      if (id === epoch) {
        close();
        $("picker").hidden = false;
        $("choiceStatus").textContent = "もう一度お試しください";
      }
      console.error(e);
    }
  }
  $("leave").onclick = select;
  $("titleBack").onclick = () => {
    close();
    $("practice").hidden = true;
    $("menu").hidden = $("bg").hidden = $("snd").hidden = false;
    $("snd").textContent = mute ? "音 なし" : "音 あり";
  };
  $("new").onclick = () => {
    scene.reset();
    scene.render();
  };
  $("ken").onclick = () => {
    if (scene.locked) return;
    ken = !ken;
    scene.ken(ken);
    settings();
  };
  $("blade").onclick = () => {
    if (scene.locked) return;
    audio();
    blades.stop();
    blade = swords[(swords.indexOf(blade) + 1) % swords.length];
    storage.set("sword", blade.id);
    scene.switchBlade(blade.effect);
    settings();
  };
  $("matSound").onclick = () => {
    audio();
    mute = !mute;
    if (master) master.gain.value = mute ? 0 : 0.9;
    if (mute) blades.stop();
    settings();
  };
  Array.from($("voices").children).forEach(
    (b, i) =>
      (b.onclick = () => {
        if (scene.locked) return;
        audio();
        choice = i;
        storage.set("voice", i);
        blades.select(i, true);
        settings();
      }),
  );
  addEventListener("resize", () => scene?.resize());
  addEventListener("blur", () => {
    scene?.interrupt();
    blades.stop();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      scene?.interrupt();
      blades.stop();
    }
  });
  return {
    async enter() {
      blades.loadSnd();
      if (!targets)
        [targets, swords] = await Promise.all(
          ["targets", "swords"].map(async (x) =>
            (await fetch("./" + x + ".json")).json(),
          ),
        );
      blade = swords.find((s) => s.id === storage.get("sword")) || swords[0];
      blades.select(choice, false);
      $("menu").hidden = $("snd").hidden = $("bg").hidden = true;
      $("practice").hidden = false;
      select();
    },
    get active() {
      return !$("practice").hidden;
    },
    frame(dt) {
      if (scene && !this.stop) {
        scene.step(dt);
        scene.render();
      }
    },
    get count() {
      return scene?.state.count || 0;
    },
    get scene() {
      return scene;
    },
  };
})();
