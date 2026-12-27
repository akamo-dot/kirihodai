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
    scene,
    controller,
    blade,
    ken = false,
    epoch = 0;
  const factories = { suite:makeSuite, board:(...args)=>makeBoard(...args), assembly: makeDesk, cylinder: makeStraw };
  function settings() {
    $("blade").textContent = blade.name + "  ▾";
    $("blade").setAttribute("aria-label", blade.name + "。武器を持ち替える");
    $("blade").dataset.effect = blade.effect;
    $("ken").disabled = !pathA.allowed(5);
    $("ken").title = "";
    $("ken").textContent =
       "剣豪 " + (ken ? "入" : "切");
    $("ken").setAttribute("aria-pressed", ken);
    $("matSound").textContent = mute ? "音 なし" : "音 あり";
  }
  function close() {
    feedback.emit("reset");
    epoch++;
    controller?.abort();
    scene?.cancel();
    scene = null;
    startSwings();
    blades.stop();
    $("arena").hidden = true;
  }
  function select() {
    close();
    ken=ken&&pathA.allowed(5);
    $("tune").open = false;
    $("picker").append($("tune"));
    $("picker").hidden = false;
    pathA.update();
    $("choiceStatus").textContent = "斬る物を選ぶ";
    blade = gear.practiceItem;
    $("stageBlade").textContent = "武器　" + blade.name + "　›";
    $('stageRack').scrollTop=0;
    const last = storage.get("target");
    gear.stages(
      [...targets].sort(
        (a, b) =>
          Number(gear.available(b) && b.id === last) -
          Number(gear.available(a) && a.id === last)||Number(a.type==='suite')-Number(b.type==='suite')||a.level-b.level,
      ),
      open,
    );
  }
  async function open(t) {
    if (!gear.available(t)) return;
    blade = gear.practiceItem;
    audio();
    blades.loadSnd();
    const id = ++epoch;
    $("picker").hidden=false;
    $("choiceStatus").textContent = "準備中…";
    try {
      let images = {};
      if (t.type === "cylinder") {
        await ensurePhoto(t.id);
        images = photos.get(t.id).images;
      } else
        await Promise.all(
          [t.background, ...(t.extra || []), ...t.parts.flatMap((o) => [o.in, o.out, o.off])]
            .filter(Boolean)
            .map(async (f) => (images[f] = await readPhoto(f))),
        );
      if (id !== epoch || !gear.available(t)) return;
      controller = new AbortController();
      $("arena").hidden = false;
      subject = t.id === "desk" ? "本日締切" : t.name;
      $("picker").hidden = true;
      $("new").textContent = t.type==="suite"?"元に戻す":"新しい" + t.name;
      $("mat").setAttribute("aria-label", t.name + "をなぞって斬る");
      settings();
      const host = {
        signal: controller.signal,
        effect: blade.effect,
        noteSwing,
        startSwings,
        beginSwing() {
          direction = null;
        },
        ken,
      };
      const base=factories[t.type](t,images,host);
      scene=t.type==="board"||t.type==="suite"?base:trainScene(base,host,t.id);
      pathA.update();
      scene.render();
      arrivalSound(1.2);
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
  $("suiteFinish").onclick=()=>scene?.finish?.();
  $("suiteRetry").onclick=()=>scene.reset();
  $("suiteList").onclick=select;
  $("suiteNext").onclick=()=>{
    const rooms=targets.filter(o=>o.type==="suite"&&gear.available(o));
    if(!rooms.length)return select();
    const next=rooms[(rooms.findIndex(o=>o.id===scene.state.id)+1)%rooms.length];
    close();open(next);
  };
  $("leave").onclick = select;
  $("practiceHome").onclick = $("titleBack").onclick = () => {
    close();
    $("tune").open = false;
    document.body.append($("tune"));
    $("practice").hidden = true;
    $("unlock").hidden=true;
    toMenu();
    $("snd").hidden = false;
    $("snd").textContent = mute ? "音 なし" : "音 あり";
  };
  $("new").onclick = () => {
    if(scene.finish){scene.reset();scene.render();return}
    scene.reset();
    arrivalSound(1.2);
    scene.render();
  };
  $("ken").onclick = () => {
    if (scene.locked||!pathA.allowed(5)) return;
    ken = !ken;
    scene.ken(ken);
    settings();
  };
  $("stageBlade").onclick = () =>
    gear.choose((b) => {
      blade = b;
      $("stageBlade").textContent = "武器　" + b.name + "　›";
    });
  $("blade").onclick = () => {
    if (scene.locked) return;
    gear.choose((b) => {
      blade = b;
      scene.switchBlade(b.effect);
      settings();
    });
  };

  $("matSound").onclick = () => {
    audio();
    mute = !mute;
    if (master) master.gain.value = mute ? 0 : 0.9;
    if (mute) blades.stop();
    settings();
  };
  addEventListener("resize", () => scene?.resize());
  if (window.ResizeObserver)
    new ResizeObserver(() => scene?.resize()).observe($("mat"));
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
  let subject = "",
    swings = 0,
    direction;
  function startSwings() {
    swings = 0;
    direction = null;
    $("read").removeAttribute("data-result");
  }
  function noteSwing(a, b) {
    const delta = a && [b[0] - a[0], b[1] - a[1]];
    if (
      !delta ||
      !direction ||
      delta[0] * direction[0] + delta[1] * direction[1] <= 0
    ) {
      if (!swings++) $("read").dataset.result = subject + "を、ズバった。";
    }
    direction = delta;
  }
  return {
    get swings() {
      return swings;
    },
    get subject() {
      return subject;
    },
    async direct(id,weapon,useKen=false){
      const item=gear.targets.find(o=>o.id===id);
      if(!item||!gear.available(item))return;
      if(!this.active)await this.enter();else close();
      gear.equip(weapon);ken=useKen&&pathA.allowed(5);
      await open(item)
    },
    async enter() {
      arcadeMusic.play("practice");
      ken=ken&&pathA.allowed(5);
      blades.loadSnd();
      targets = gear.targets;
      blade = gear.practiceItem;
      $("menu").hidden = $("snd").hidden = $("bg").hidden = true;
      $("practice").hidden = false;
      select();
    },
    refresh() {
      if (this.active) select();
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
