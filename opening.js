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
    drawSnd();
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
    if (id === "normal") actions.prepare(id).catch(() => {});
  };
  let enter = $("maki").onclick;
  $("maki").onclick = () => go(enter);
  prime.onclick = () =>
    go(() => {
      try {
        sessionStorage.setItem("dashGo", "yes");
      } catch {}
      location.href = "./dash.html";
    });
  const style = $("styleToggle");
  function label() {
    const on = read("zubaban-style", "normal") === "extra";
    style.innerHTML =
      "演出 <span class='" +
      (!on ? "chosen" : "") +
      "'>ふつう</span><span class='" +
      (on ? "chosen" : "") +
      "'>過剰</span>";
  }
  style.onclick = () => {
    flair.toggle();
    label();
  };
  label();
  flair.label();
  $("compare").onclick = () => {
    flair.toggle();
    label();
    launch(mode);
  };
  $("matCompare").onclick = () => {
    flair.toggle();
    label();
    $("new").click();
  };

}
