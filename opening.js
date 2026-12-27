"use strict";
function setupHome() {
  const read = (k, d) => {
    try {
      return localStorage.getItem(k) || d;
    } catch {
      return d;
    }
  };
  document.body.classList.remove("opening");
  const menu = $("menu"),
    m = $("modes"),
    box = $("readyMode");
  arcadeMusic.home();
  const prime = $("runCity");
  m.prepend(prime);
  m.insertBefore($("maki"), $("m1"));
  $("maki").insertAdjacentHTML("beforeend", "<small>巻藁や机を斬る</small>");
  $("m0").querySelector("span").textContent = "斬り放題";
  $("loadout").hidden = true;
  $("musouStart").hidden = true;
  menu.querySelector("nav").prepend($("mr"));
  $("roomRow").hidden = true;
  $("runBest").textContent =
    "自己最高 " + read("zubaban-dash-city-best", "0") + " m";
  $("hint").textContent = "";
  box.insertBefore($("chooseGear"), $("begin"));
  $("cancelMode").onclick = () => box.close();
  function go(fn) {
    const el = $("wipe");
    if (!el.hidden) return;
    audio();
    el.hidden = false;
    setTimeout(fn, 240);
    setTimeout(() => (el.hidden = true), 510);
  }
  window.modeReady = (id, title, desc) => {
    box.querySelector("h2").textContent = title;
    box.querySelector("p").textContent = desc;
    $("begin").onclick = () => {
      box.close();
      go(() => launch(id));
    };
    box.showModal();
    arcadeMusic.prepare(id);
    if (id === "normal") actions.prepare(id).catch(() => {});
  };
  let enter = $("maki").onclick;
  $("maki").onclick = () => go(enter);
  arcade.setup();
  $("m0").onclick=()=>arcade.choose("normal",i=>window.modeReady(i?"hard":"normal","斬り放題 ・ "+arcade.name,i?"白い光を斬る。ドクロは避ける":"光が消えるまで斬る"));
  prime.onclick = () =>arcade.choose("dash",()=>
    go(() => {
      try {
        sessionStorage.setItem("dashGo", "yes");
        sessionStorage.setItem("dashMuted", mute?"yes":"no");
      } catch {}
      location.href = "./dash.html";
    }));
}
