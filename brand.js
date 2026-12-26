"use strict";
const brand = (() => {
  const name = "ズババババ バババーン！",
    motto = "もう、ズバるしかない。";
  const dak = "M63 7L76 2 83 21 73 23Z M80 1L94 -3 98 16 88 18Z";
  const glyph = {
    ズ:
      "M7 22L58 13 76 30Q63 50 54 57Q77 61 97 88L77 100 49 67Q29 87 -6 96L3 89 -7 92Q32 70 48 36L16 47Z" +
      dak,
    バ:
      "M25 29L49 38Q38 77 -6 96L3 88 -6 92Q19 61 25 29ZM53 36L64 29Q89 48 96 84L75 96 74 87 71 94Q68 66 53 36Z" +
      dak,
    ー: "M0 42L98 34 91 40 100 39 76 59 13 66Z",
    ン: "M4 13Q23 15 44 29L30 52 3 21 14 26ZM2 75Q52 66 99 10L91 30 100 19Q78 72 17 100Z",
    "！": "M9 4L44 -5 21 66 3 68ZM0 77L22 73 20 95 -3 100Z",
  };
  const make = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  };
  const logo = $("logo"),
    ctx = logo.getContext("2d"),
    upper = make(1400, 600),
    lower = make(1400, 600);
  let seed = 723;
  function random() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647;
  }
  function stamp(c, key, x, y, k, rot, red) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.transform(k, 0, red ? -0.13 : -0.21, k, 0, 0);
    const path = new Path2D(glyph[key]);
    const ink = c.createLinearGradient(0, 0, 0, 100);
    ink.addColorStop(0, red ? "#ff5540" : "#fff");
    ink.addColorStop(1, red ? "#ef1410" : "#e8f5ff");
    c.lineJoin = "round";
    c.strokeStyle = "#09080c";
    c.lineWidth = 5;
    c.stroke(path);
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.lineWidth = red ? 3.6 : 0.8;
    c.stroke(path);
    c.fill(path);
    for (let i = 0; i < 46; i++) {
      const a = random() * 96,
        b = random() * 94;
      if (key === "！" && a > 25) continue;
      c.fillRect(a, b, 0.4 + random() * 0.9, random() * 4);
    }
    c.globalCompositeOperation = "destination-out";
    c.clip(path);
    for (let i = 0; i < 135; i++) {
      const a = random() * 100,
        b = random() * 100;
      c.globalAlpha = 0.28 + random() * 0.6;
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(a + random() * 1.65, b + random() * 2);
      c.lineTo(a - 3 - random() * 12, b + 3 + random() * 6);
      c.fill();
    }
    c.restore();
  }
  const lines = [
    [32, 122, 320, 30],
    [239, 148, 525, 32],
    [432, 144, 677, 28],
  ];
  const letters = Array.from("ズババババ", (key, i) => {
    const c = make(352, 352),
      p = c.getContext("2d");
    p.scale(2, 2);
    stamp(
      p,
      key,
      41,
      25,
      i === 0 ? 1.34 : 1.15,
      [-0.09, 0.04, -0.055, 0.035, -0.085][i],
      false,
    );
    return c;
  });
  const low = lower.getContext("2d");
  low.scale(2, 2);
  for (const [i, key] of Array.from("バババーン！").entries())
    stamp(
      low,
      key,
      [37, 161, 283, 401, 494, 628][i],
      [150, 152, 146, 144, 127, 117][i],
      [1.3, 1.3, 1.31, 0.94, 1.41, 1.56][i],
      [-0.1, -0.04, -0.08, -0.1, 0.04, 0.06][i],
      true,
    );
  function draw(ms) {
    const c = upper.getContext("2d");
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, 700, 300);
    letters.forEach((im, i) => {
      const u = (ms - i * 118) / 135;
      if (u < 0) return;
      const k = 1 + 0.68 * Math.max(0, 1 - u) ** 2;
      c.save();
      c.translate(114 + 116 * i, 94 - i * 6);
      c.scale(k, k);
      c.globalAlpha = Math.min(1, u * 3);
      c.drawImage(im, -88, -88, 176, 176);
      c.restore();
    });
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 700, 300);
    const split = Math.min(1, Math.max(0, (ms - 1550) / 120));
    if (!split) ctx.drawImage(upper, 0, 0, 700, 300);
    else {
      // 同じ直線で隣り合う断片を切り分ける
      const edges = [
        [-500, -500],
        ...lines.map(([x, y, x2, y2]) => [
          x + ((y - 0) * (x2 - x)) / (y - y2),
          x + ((y - 300) * (x2 - x)) / (y - y2),
        ]),
        [950, 950],
      ];
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate((i - 1.5) * 4 * split, (1.5 - i) * 4.3 * split);
        ctx.beginPath();
        ctx.moveTo(edges[i][0], 0);
        ctx.lineTo(edges[i + 1][0], 0);
        ctx.lineTo(edges[i + 1][1], 300);
        ctx.lineTo(edges[i][1], 300);
        ctx.clip();
        ctx.drawImage(upper, 0, 0, 700, 300);
        ctx.restore();
      }
      const k = 1 + 0.66 * Math.max(0, 1 - (ms - 1550) / 155) ** 2;
      ctx.save();
      ctx.translate(350, 210);
      ctx.scale(k, k);
      ctx.drawImage(lower, -350, -210, 700, 300);
      ctx.restore();
    }
    lines.forEach(([x, y, X, Y], i) => {
      const u = (ms - 675 - 110 * i) / 145;
      if (u <= 0 || ms > 1710) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1710 - ms) / 260);
      ctx.shadowColor = "#14baff";
      ctx.shadowBlur = 16;
      const v = Math.min(u, 1);
      for (const [w, col] of [
        [5, "#01bfff"],
        [2, "#efffff"],
      ]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (X - x) * v, y + (Y - y) * v);
        ctx.stroke();
      }
      ctx.restore();
    });
  }
  let frame = 0,
    started = 0,
    skipped = false;
  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    draw(1900);
  }
  function play() {
    if (calm) {
      finish();
      return;
    }
    audio();
    started = performance.now();
    let index = 0;
    const times = [0, 118, 236, 354, 472, 675, 785, 895, 1490, 1550];
    function tick(now) {
      const ms = now - started;
      while (index < times.length && times[index] <= ms) {
        const n = index++;
        if (!ac || ac.state !== "running" || mute || ms - times[n] > 95)
          continue;
        if (n < 5) {
          nz("bandpass", 5600, 490 + n * 65, 1.4, 0.105, 0.63);
          osc("triangle", 360, 75, 0.08, 0.2);
        } else if (n < 8) nz("highpass", 7400, 1100, 0.9, 0.135, 0.28);
        else if (n === 8) blades.chin();
        else thud(0.8);
      }
      draw(ms);
      frame = ms < 1770 ? requestAnimationFrame(tick) : 0;
    }
    frame = requestAnimationFrame(tick);
  }
  addEventListener(
    "pointerdown",
    (e) => {
      skipped = !!frame && $("replay").contains(e.target);
      if (frame) finish();
    },
    true,
  );
  $("replay").onclick = (e) => {
    if (!skipped || !e.detail) {
      finish();
      play();
    }
    skipped = false;
  };
  play();
  let item = "",
    n = 0;
  function hit(id, swing) {
    item = catalog.get(id)?.name || item;
    if (swing) {
      if (swing.scored) return;
      swing.scored = true;
    }
    n++;
  }
  function result() {
    if (matGame.active)
      return {
        what: matGame.subject,
        count: matGame.swings,
      };
    return { what: item, count: n };
  }
  function caption(r) {
    return r.count && r.what
      ? r.what + "を、ズバった。"
      : "もう、ズバるしかない。";
  }
  function show() {
    const r = result();
    $("outcome").textContent = caption(r);
    $("resultBrand").hidden = false;
  }
  function card(r) {
    const card = make(1200, 630),
      c = card.getContext("2d");
    c.fillStyle = "#080c17";
    c.fillRect(0, 0, 1200, 630);
    const im = $("mark");
    if (im.naturalWidth) {
      c.drawImage(im, 0, 65, 500, 500);
      const vignette = c.createRadialGradient(250, 315, 210, 250, 315, 250);
      vignette.addColorStop(0, "#080c1700");
      vignette.addColorStop(1, "#080c17");
      c.fillStyle = vignette;
      c.fillRect(0, 65, 500, 500);
    }
    c.drawImage(logo, 458, 87, 730, 313);
    c.textAlign = "center";
    c.fillStyle = "white";
    c.font = "bold 34px sans-serif";
    c.fillText(caption(r), 816, 460, 670);
    if (r.count) {
      c.fillStyle = "#86dcff";
      c.font = "bold 38px sans-serif";
      c.fillText(r.count + "太刀", 816, 532);
    }
    return card;
  }
  return {
    name,
    card,
    finish,
    hit,
    show,
    reset() {
      item = "";
      n = 0;
      $("resultBrand").hidden = true;
    },
    message() {
      const r = result(),
        choices = ["ストレスやわー。もうズバるしかないわ。", motto];
      if (r.what && r.count) choices.push(caption(r) + r.count + "太刀。");
      return { r, text: choices[Math.floor(Math.random() * choices.length)] };
    },
  };
})();
