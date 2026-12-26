"use strict";
let X = null,
  Z = null,
  resultValue = 0,
  grace = 0;
let mode = "normal",
  combo = 0,
  maxc = 0,
  comboT = 0,
  state = "play",
  st = 0,
  q0 = [],
  fx = [],
  marks = [],
  later = [],
  cnt = 0,
  best = 0,
  life = 3,
  need = 40,
  got = 0,
  lv = 0,
  t = 0,
  ts = 1,
  nextS = 0.4,
  sent = 0,
  hold = 0,
  holdN = 0,
  moved = 0,
  bump = 0,
  R = null,
  cracks = [],
  first = true,
  lastCut = 0,
  wreck = [],
  felled = [],
  top1 = 0,
  recs = { hard: { n: 0, c: 0, g: 0 }, normal: { n: 0, c: 0, g: 0 } },
  isNew = {};
try {
  const v = JSON.parse(localStorage.getItem("kirihodai-v1-rec"));
  if (v && Number.isFinite(v.n))
    recs.normal = { n: v.n | 0, c: v.c | 0, g: v.g | 0 };
} catch {}
function keepBit(q) {
  q.glow = null;
  if (state === "over" || q.gen < 1) {
    recycle(q);
    return;
  }
  if (wreck.length < F.pile) wreck.push(q);
  else if (Math.random() < 0.2) {
    const i = (Math.random() * F.pile) | 0;
    recycle(wreck[i]);
    wreck[i] = q;
  } else recycle(q);
}
try {
  best = +localStorage.getItem("kirihodai-v1-best") || 0;
  recs.normal.n = Math.max(recs.normal.n, best);
} catch {}
try {
  const hard = JSON.parse(localStorage.getItem("kirihodai-v1-hard"));
  if (Number.isFinite(hard?.n)) recs.hard = hard;
} catch {}
function clean() {
  $("senActions").hidden = true;
  for (const q of [...(X?.bits || []), ...(Z?.bits || [])]) recycle(q);
  X = Z = null;
  grace = 0;
  pend = null;
  resultValue = 0;
  $("send").hidden = false;
  $("entry").hidden = true;
  $("rank").hidden = true;
  spark = flash = shake = ring = blade = dark = moved = 0;
  ts = 1;
  for (const q of [...q0, ...wreck, ...(R?.pieces || [])]) recycle(q);
  st = 0;
  q0 = [];
  fx = [];
  marks = [];
  later = [];
  cnt = 0;
  life = 3;
  need = F.first;
  got = 0;
  lv = 0;
  sent = 0;
  seen.clear();
  nextPhoto = null;
  nextS = 0;
  R = null;
  cracks = [];
  shards = [];
  combo = maxc = 0;
  comboT = 0;
  wreck = [];
  felled = [];
  isNew = {};
  stroke = null;
  trail = [];
  inp.on = false;
  inp.id = null;
  for (const k of ["menu", "end"]) $(k).hidden = true;
  $("bg").hidden = false;
  say("", "");
}
function start(m = "normal") {
  clean();
  mode = m;
  first = false;
  if (m === "setsuna") {
    state = "setsuna";
    ready();
    return;
  }
  if (["sen", "spot", "point"].includes(m)) {
    state = "trial";
    trial();
    return;
  }
  state = "play";
  say(
    m === "hard" ? "ハード" : "斬りまくれ",
    m === "hard" ? "白い光は斬れ。ドクロは斬るな" : "光が消えるまで斬る",
    0.95,
  );
}
function toMenu() {
  clean();
  state = "menu";
  $("menu").hidden = false;
}

function say(a, b, ms) {
  const m = $("msg");
  m.className = "";
  if (!a && !b) return;
  m.style.top = a === "ハード" || a === "斬りまくれ" ? "51%" : "";
  m.textContent = a;
  if (b) {
    const s = document.createElement("small");
    s.textContent = b;
    m.append(s);
  }
  void m.offsetWidth;
  m.className = "on";
  if (ms)
    later.push([
      t + ms,
      () => {
        if (m.firstChild?.textContent === a) m.className = "";
      },
      1,
    ]);
}
function make(o, p, x, y, r, vx, vy, w, gen, inn, planes = null) {
  const c = cen(p);
  let rad = 0;
  for (const q of p) rad = Math.max(rad, hyp(q[0] - c[0], q[1] - c[1]));
  const q = {
    o,
    p,
    c,
    x,
    y,
    r,
    vx,
    vy,
    w,
    gen,
    a: area(p),
    rad,
    planes,
    spr: planes ? o.tube.sprite(planes) : sprite(o, p, inn, gen > 0),
    born: t,
    hold: 0,
  };
  if (!q.spr) q.spr = sprite(o, p, inn, false);
  q0.push(q);
  return q;
}
function toss(k, x, y, vx, vy, z = 1) {
  const [w0, h0, , juice] = KIND[k],
    w = w0 * z,
    h = h0 * z,
    p = k === "bldg" ? (Math.random() * 4) | 0 : 0,
    o = {
      photo: photos.get(k),
      t: k,
      w,
      h,
      juice,
      hull: HULL[k](w, h),
      tex: texOf(k, w, h, p),
    };
  o.a = area(o.hull);
  let angle = rnd(-0.3, 0.3),
    planes = null;
  if (o.photo.shape === "cylinder") {
    if (o.photo.axis === "x") angle += Math.PI / 2;
    o.tube = fallingTube(o);
    planes = o.tube.initial;
  }
  return make(o, o.hull, x, y, angle, vx, vy, rnd(-1, 1), 0, false, planes);
}

/* ---------- 降らせ方：一筆でまとめて斬れる並びを混ぜる ---------- */
function wave() {
  const interval = waveOf();
  sent++;
  if (mode === "hard" && sent > 2 && Math.random() < 0.5) {
    for (let i = 0; i < (lv > 2 && Math.random() < 0.35 ? 2 : 1); i++) {
      const q = toss(
        "bomb",
        rnd(W * 0.16, W * 0.84),
        -110 - i * 90,
        rnd(-26, 26),
        95 + lv * 12,
      );
      q.bomb = true;
      q.rad *= 0.84;
    }
  }
  return mode === "hard" ? interval * 0.88 : interval;
}
function waveOf() {
  const m = W / 2,
    v = 60 + lv * 16,
    top = -90,
    r = Math.random();
  // 常にリンゴ、タンク、ハードでは爆弾の場所を確保する。
  const onScreen = new Set(q0.map((q) => q.o.t));
  onScreen.add("apple");
  onScreen.add("tank");
  if (mode === "hard") onScreen.add("bomb");
  const pool = sequence
    .slice(0, 5 + lv * 3)
    .filter(
      (id) =>
        id !== "tank" &&
        photos.has(id) &&
        (onScreen.size < 6 || onScreen.has(id)),
    );
  const intro = pool.find((id) => !seen.has(id));
  if (intro) {
    seen.add(intro);
    const [w, h] = KIND[intro];
    toss(
      intro,
      m,
      sent === 0 && lv === 0 ? 0 : -Math.max(90, h * 0.54),
      0,
      v * 0.75,
      Math.min(1.12, 315 / w),
    );
    return 1.15;
  }
  const pick = () => {
    const id = any(
      onScreen.size < 6 ? pool : pool.filter((k) => onScreen.has(k)),
    );
    onScreen.add(id);
    return id;
  };
  const scaled = (id, maxW, maxH) =>
    Math.min(maxW / KIND[id][0], maxH / KIND[id][1]);
  if (sent % 6 === 4 || r < 0.2) {
    for (let i = 0; i < 5; i++)
      toss(
        "apple",
        m + (i - 2) * 66,
        top - Math.abs(i - 2) * 14,
        0,
        v + 30,
        0.8,
      );
    return 1.5;
  }
  if (r < 0.34) {
    for (let i = 0; i < 4; i++)
      toss("apple", m + (i - 1.5) * 74, top - i * 56, 0, v + 30, 0.85);
    return 1.5;
  }
  if (r < 0.48) {
    for (const s of [-1, 1]) {
      const id = pick();
      toss(
        id,
        m + s * (W / 2 + 60),
        H * 0.42,
        -s * rnd(170, 230),
        -rnd(330, 390),
        Math.min(1, scaled(id, 170, 180)),
      );
    }
    return 1.4;
  }
  if (r < 0.6 && photos.has("tank")) {
    const pair = lv > 0 && Math.random() < 0.35;
    toss("tank", m + (pair ? -46 : rnd(-45, 45)), top, 0, v).o.explosive = true;
    if (pair) toss("tank", m + 46, top - 46, 0, v).o.explosive = true;
    for (const s of [-1, 1]) toss("apple", m + s * 115, top - 10, 0, v);
    return 1.5;
  }
  const id = pick();
  if (r < 0.72) {
    toss(id, m, top - 40, 0, v, Math.min(1.55, scaled(id, 315, 315)));
    return 1.6;
  }
  const offset = Math.min(110, (W - KIND[id][0]) / 2 - 10);
  toss(id, m + rnd(-offset, offset), top, rnd(-20, 20), v);
  return 0.85;
}
const seen = new Set();
/* ---------- 斬る ---------- */
const loc = (q, x, y) => {
  const c = Math.cos(q.r),
    s = Math.sin(q.r),
    X = x - q.x,
    Y = y - q.y;
  return [X * c + Y * s + q.c[0], -X * s + Y * c + q.c[1]];
};
const inP = (p, x, y) => {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (
      p[i][1] > y !== p[j][1] > y &&
      x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
    )
      r = !r;
  return r;
};
const inside = (q, x, y) => {
  if (q.giant)
    return opaque(q.o, x - q.x, y - q.y) && inP(q.hull, x - q.x, y - q.y);
  if (hyp(x - q.x, y - q.y) > q.rad) return false;
  const [u, v] = q.bomb
    ? loc(q, q.x + (x - q.x) / 0.8, q.y + (y - q.y) / 0.8)
    : loc(q, x, y);
  return opaque(q.o, u, v) && inP(q.p, u, v);
};
function sound(o) {
  const n = performance.now();
  if (n - lastCut < 34) return;
  lastCut = n;
  kind =
    o.photo?.sound === "wet" ||
    o.t === "apple" ||
    o.t === "melon" ||
    o.t === "alien"
      ? 0
      : 1;
  slash(Math.min(12, holdN), o.photo?.sound);
}
function tally(n) {
  cnt += n;
  holdN += n;
  combo += n;
  maxc = Math.max(maxc, combo);
  comboT = F.combo;
  if (Math.floor(combo / F.milestone) > Math.floor((combo - n) / F.milestone)) {
    ring = 0.001;
    rx = W / 2;
    ry = H * 0.42;
    shake = Math.max(shake, 12);
    nz("lowpass", 700, 60, 1, 0.3, 0.8, 0, true, 0.002, true);
  }
  bump = 1;
  if (state === "play" && !R) {
    if (!got) queueGiant();
    got += n;
  }
}
function pop(q, n = 4) {
  const i = q0.indexOf(q);
  if (i < 0) return;
  q0.splice(i, 1);
  keepBit(q);
  for (let j = 0; j < n; j++)
    fx.push({
      x: q.x + rnd(-6, 6),
      y: q.y + rnd(-6, 6),
      vx: q.vx * 0.4 + rnd(-170, 170),
      vy: q.vy * 0.3 + rnd(-230, 40),
      g: 700,
      l: rnd(0.25, 0.7),
      r: rnd(1.5, 4.5),
      c: q.o.juice[j % 2],
    });
}
function cutPiece(q, A, B) {
  if (q.bomb) {
    bombHit(q);
    return true;
  }
  const L = hyp(B[0] - A[0], B[1] - A[1]);
  if (L < 8) return false;
  const dx = (B[0] - A[0]) / L,
    dy = (B[1] - A[1]) / L;
  marks.push({
    x: (A[0] + B[0]) / 2,
    y: (A[1] + B[1]) / 2,
    dx,
    dy,
    l: Math.max(L * 0.5, q.rad) + 26,
    t: 0,
  });
  tally(1);
  sound(q.o);
  shake = Math.min(8, shake + 2.2);
  buzz(7);
  if (q.o.explosive) {
    blast(q);
    return true;
  }
  if (q.a < F.dust || q0.length > F.limit) {
    pop(q, 6);
    return true;
  }
  const a = loc(q, ...A),
    b = loc(q, ...B),
    nx = -(b[1] - a[1]) / L,
    ny = (b[0] - a[0]) / L,
    [P, Q] = split(q.p, a[0], a[1], nx, ny);
  if (P.length < 3 || Q.length < 3 || area(P) < 40 || area(Q) < 40)
    return false;
  q0.splice(q0.indexOf(q), 1);
  recycle(q);
  const cs = Math.cos(q.r),
    sn = Math.sin(q.r);
  const children = q.planes ? q.o.tube.divide(q, a, b) : null;
  for (const [p, s] of [
    [P, 1],
    [Q, -1],
  ]) {
    if (!visiblePart(q.o, p)) continue;
    const c = cen(p),
      lx = c[0] - q.c[0],
      ly = c[1] - q.c[1],
      m = make(
        q.o,
        p,
        q.x + lx * cs - ly * sn,
        q.y + lx * sn + ly * cs,
        q.r,
        0,
        0,
        0,
        q.gen + 1,
        false,
        children?.[s > 0 ? 0 : 1],
      );
    /* 斬るたびに宙へ跳ねる。斬り続ける限り落ちてこない */
    m.vx = q.vx * 0.7 - dy * s * F.side;
    m.vy = Math.min(q.vy * 0.45, 60) - dx * -s * 60 - rnd(F.liftMin, F.liftMax);
    m.w = q.w * 0.4 + s * rnd(F.spinMin, F.spinMax);
    m.hold = hold;
  }
  for (let i = 0; i < 7; i++) {
    const k = rnd(0, L);
    fx.push({
      straw: q.o.t === "maki" ? (cnt + i) % 12 : null,
      x: A[0] + dx * k,
      y: A[1] + dy * k,
      vx: dx * rnd(30, 260) + rnd(-90, 90),
      vy: dy * rnd(30, 260) - rnd(0, 170),
      g: 700,
      l: rnd(0.25, 0.6),
      r: rnd(1.5, 4),
      c: q.o.juice[i % 2],
    });
  }
  return true;
}
function blast(q) {
  pop(q, 16);
  boomSnd(0.6);
  flash = calm ? 0 : 0.55;
  shake = 20;
  ring = 0.001;
  rx = q.x;
  ry = q.y;
  buzz([60, 20, 40]);
  fire(q.x, q.y, 0.9);
  for (const o of [...q0]) {
    if (o.bomb) continue;
    const d = hyp(o.x - q.x, o.y - q.y);
    if (d < 230 && q0.includes(o)) {
      if (o.o.explosive) {
        later.push([t + F.chain, () => q0.includes(o) && (tally(1), blast(o))]);
        continue;
      }
      const n = o.a > 5000 ? 3 : o.a > 1200 ? 2 : 1;
      let l = [o];
      for (let i = 0; i < n; i++) {
        const nx = [];
        for (const p of l) {
          if (!q0.includes(p)) continue;
          const a = rnd(0, TAU),
            b = q0.length;
          if (p.a < F.dust) {
            pop(p);
            tally(1);
            continue;
          }
          cutPiece(
            p,
            [p.x - Math.cos(a) * 9, p.y - Math.sin(a) * 9],
            [p.x + Math.cos(a) * 9, p.y + Math.sin(a) * 9],
          );
          if (!q0.includes(p)) nx.push(...q0.slice(b - 1));
        }
        l = nx;
      }
      for (const p of l) {
        const e = hyp(p.x - q.x, p.y - q.y) || 1;
        p.vx += ((p.x - q.x) / e) * 220;
        p.vy += ((p.y - q.y) / e) * 160 - 120;
      }
    }
  }
}
/* ---------- 効果 ---------- */
function fire(x, y, p) {
  for (let i = 0; i < 20 * p; i++) {
    const a = rnd(0, TAU),
      v = rnd(30, 300) * p,
      l = rnd(0.35, 1.1);
    fx.push({
      puff: 1,
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      r: rnd(12, 30) * (0.5 + p * 0.5),
      gr: rnd(30, 80),
      l,
      m: l,
    });
  }
  for (let i = 0; i < 26 * p; i++) {
    const a = rnd(0, TAU),
      v = rnd(120, 800) * p;
    fx.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 80,
      g: 800,
      l: rnd(0.3, 0.9),
      r: rnd(1.5, 4.5),
      c: ["#ffd84d", "#ff7a1f", "#fff"][i % 3],
    });
  }
}
function thud(p) {
  if (recording("thud")) return;
  nz("lowpass", 900, 45, 1, 0.5, 1.5 * p, 0, true, 0.002, true);
  osc("sine", 95, 28, 0.4, 0.8 * p);
  nz("bandpass", 900, 300, 1, 0.12, 0.7 * p, 0, false, 0.002, true);
}
let shards = [];
/* 落とすたびに、背景のガラスが大きく割れていく。1=片側、2=画面全体、3=砕け散る */
function crack(x, y0) {
  const n = 3 - life,
    y = n < 3 && y0 ? y0 : GY * [0.84, 0.52, 0.42][n - 1],
    R0 = [H * 0.42, H * 0.8, H * 1.2][n - 1],
    N = [9, 13, 17][n - 1],
    ray = [],
    P = new Path2D(),
    off = rnd(0, TAU);
  for (let i = 0; i < N; i++) {
    const a = off + (i / N) * TAU + rnd(-0.13, 0.13),
      l = [[x, y]];
    let d = 0,
      k = a;
    for (let j = 1; j <= 6; j++) {
      d += (R0 / 6) * rnd(0.8, 1.2);
      k += rnd(-0.09, 0.09);
      l.push([x + Math.cos(k) * d, y + Math.sin(k) * d]);
    }
    ray.push(l);
    P.moveTo(x, y);
    for (const p of l.slice(1)) P.lineTo(...p);
    if (n > 1 && i % 2) {
      const p = l[3],
        b = k + rnd(0.4, 0.8) * (i % 4 > 1 ? 1 : -1),
        e = R0 * rnd(0.15, 0.32);
      P.moveTo(...p);
      P.lineTo(p[0] + Math.cos(b) * e * 0.5, p[1] + Math.sin(b) * e * 0.5);
      P.lineTo(p[0] + Math.cos(b + 0.2) * e, p[1] + Math.sin(b + 0.2) * e);
    }
  }
  for (const j of [1, 2, 4].slice(0, n + 1))
    for (let i = 0; i < N; i++)
      if (Math.random() < 0.78) {
        P.moveTo(...ray[i][j]);
        P.lineTo(...ray[(i + 1) % N][j]);
      }
  cracks.push({ P, x, y, R0, n, t: 0, ray });
  if (!recording("glass"))
    nz("highpass", 3200, 1500, 0.7, 0.16, 0.9, 0, true, 0.001, true);
  for (let i = 0; i < 9 * n; i++)
    nz(
      "bandpass",
      rnd(2600, 7200),
      rnd(1800, 4000),
      rnd(4, 12),
      rnd(0.03, 0.09),
      rnd(0.1, 0.3),
      rnd(0.02, 0.4),
      true,
      0.001,
    );
  for (let i = 0; i < 14 * n; i++) {
    const a = rnd(0, TAU),
      v = rnd(80, 520);
    fx.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      g: 900,
      l: rnd(0.3, 0.8),
      r: rnd(1.2, 3.6),
      c: "#e6f4ff",
    });
  }
  if (n === 3) {
    const X = [0, 1, 2, 4, 6];
    for (let i = 0; i < N; i++)
      for (let j = 0; j < 4; j++) {
        const a = ray[i],
          b = ray[(i + 1) % N],
          p = j
            ? [a[X[j]], a[X[j + 1]], b[X[j + 1]], b[X[j]]]
            : [a[0], a[1], b[1]],
          c = [0, 1].map((k) => p.reduce((u, q) => u + q[k], 0) / p.length);
        if (c[0] < -80 || c[0] > W + 80 || c[1] < -120 || c[1] > H + 60)
          continue;
        shards.push({
          p,
          c,
          x: c[0],
          y: c[1],
          r: 0,
          vx: (c[0] - x) * rnd(0.5, 1.4),
          vy: -rnd(20, 260) - j * 10,
          w: rnd(-1.6, 1.6),
        });
      }
  }
}
function drawCracks() {
  if (state !== "over")
    for (const c of cracks) {
      const q = out(clamp(c.t / 0.16, 0, 1));
      g.save();
      if (q < 1) {
        g.beginPath();
        g.arc(c.x, c.y, c.R0 * 1.4 * q, 0, TAU);
        g.clip();
      }
      g.lineJoin = "round";
      g.translate(1.6, 2);
      g.strokeStyle = "#000000b0";
      g.lineWidth = 2.4 + c.n;
      g.stroke(c.P);
      g.translate(-1.6, -2);
      g.strokeStyle =
        "rgba(226,240,255," + (0.62 + 0.35 * Math.max(0, 1 - c.t * 2)) + ")";
      g.lineWidth = 0.9 + c.n * 0.45;
      g.stroke(c.P);
      g.restore();
    }
  for (const q of shards) {
    g.save();
    g.translate(q.x, q.y);
    g.rotate(q.r);
    g.translate(-q.c[0], -q.c[1]);
    g.beginPath();
    q.p.forEach((a, i) => (i ? g.lineTo(...a) : g.moveTo(...a)));
    g.closePath();
    g.save();
    g.clip();
    g.drawImage(bgc, 0, 0, W, H);
    g.fillStyle = "#ffffff14";
    g.fillRect(-W, -H, W * 3, H * 3);
    g.restore();
    g.strokeStyle = "#e2f0ff";
    g.lineWidth = 1.4;
    g.stroke();
    g.restore();
  }
}
function miss(q) {
  if (q.o.hit) return;
  q.o.hit = true;
  life--;
  thud(1.2);
  shake = 24;
  buzz([80, 30, 80]);
  crack(clamp(q.x, W * 0.2, W * 0.8));
  combo = 0;
  for (let i = 0; i < 8; i++) {
    const l = rnd(0.5, 1);
    fx.push({
      puff: 1,
      dust: 1,
      x: q.x + rnd(-40, 40),
      y: GY,
      vx: rnd(-160, 160),
      vy: rnd(-60, 0),
      r: rnd(9, 18),
      gr: 30,
      l,
      m: l,
    });
  }
  if (life <= 0) finish();
  else say("", "光る物を落とすな", 1.1);
}
/* ---------- 終わり：斬った山と記録 ---------- */
function finish() {
  const rec = recs[mode];
  for (const q of q0) keepBit(q);
  q0 = [];
  state = "over";
  st = 0;
  stroke = null;
  inp.on = false;
  inp.id = null;
  trail = [];
  isNew = { n: cnt > rec.n, c: maxc > rec.c, g: felled.length > rec.g };
  recs[mode] = {
    n: Math.max(rec.n, cnt),
    c: Math.max(rec.c, maxc),
    g: Math.max(rec.g, felled.length),
  };
  try {
    localStorage.setItem(
      mode === "hard" ? "kirihodai-v1-hard" : "kirihodai-v1-rec",
      JSON.stringify(recs[mode]),
    );
    if (mode === "normal")
      localStorage.setItem("kirihodai-v1-best", recs.normal.n);
  } catch {}
  say("", "");
  ending(cnt);
  wreck.forEach((q, i) => {
    q.x = rnd(30, W - 30);
    q.y = -20 - i * 15;
    q.vx = rnd(-30, 30);
    q.vy = 0;
    q.w = rnd(-3, 3);
    q.z = 1;
    q.rr = Math.max(7, Math.sqrt(q.a / Math.PI) * 0.86);
  });
}
function poke(x, y) {
  const px = inp.x ?? x,
    py = inp.y ?? y;
  inp.x = x;
  inp.y = y;
  for (const q of wreck) {
    const dx = q.x - x,
      dy = q.y - y,
      d = hyp(dx, dy) || 1;
    if (d < 46) {
      q.vx += (x - px) * 9 + (dx / d) * 60;
      q.vy += (y - py) * 9 + (dy / d) * 60;
      q.w += rnd(-2, 2);
    }
  }
}
function pile(dt) {
  for (let k = 0; k < 2; k++) {
    const h = dt / 2;
    for (const q of wreck) {
      q.vy += 900 * h;
      q.vx *= 1 - 1.2 * h;
      q.x += q.vx * h;
      q.y += q.vy * h;
      q.r += q.w * h;
      if (q.x < q.rr) {
        q.x = q.rr;
        q.vx *= -0.3;
      }
      if (q.x > W - q.rr) {
        q.x = W - q.rr;
        q.vx *= -0.3;
      }
      if (q.y > GY - q.rr) {
        if (q.vy > 260) hit(0.14);
        q.y = GY - q.rr;
        q.vy *= -0.18;
        q.vx *= 0.86;
        q.w *= 0.8;
      }
    }
    for (let i = 0; i < wreck.length; i++)
      for (let j = i + 1; j < wreck.length; j++) {
        const a = wreck[i],
          b = wreck[j],
          dx = b.x - a.x,
          dy = b.y - a.y,
          m = a.rr + b.rr;
        if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
        const d = hyp(dx, dy) || 1;
        if (d < m) {
          const e = (m - d) / 2,
            nx = dx / d,
            ny = dy / d,
            rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          a.x -= nx * e;
          a.y -= ny * e;
          b.x += nx * e;
          b.y += ny * e;
          if (rv < 0) {
            a.vx += nx * rv * 0.55;
            a.vy += ny * rv * 0.55;
            b.vx -= nx * rv * 0.55;
            b.vy -= ny * rv * 0.55;
          }
          a.w *= 0.96;
          b.w *= 0.96;
        }
      }
  }
}
function drawEnd() {
  const rec = recs[mode];
  g.save();
  g.translate(0, 46);
  const F = '"Yuji Boku","Hiragino Mincho ProN",serif',
    N = '"Hiragino Sans","Noto Sans JP",sans-serif',
    v = Math.round(cnt * out(clamp(st / 0.7, 0, 1)));
  g.textAlign = "center";
  g.lineJoin = "round";
  const txt = (a, x, y, f, c = "#16121f", w = 0) => {
    g.font = f;
    if (w) {
      c = c === "#16121f" ? "#fff" : c;
      g.strokeStyle = "#0c0b10";
      g.lineWidth = w;
      g.strokeText(a, x, y);
    }
    g.fillStyle = c;
    g.fillText(a, x, y);
  };
  txt(v + "斬", W / 2, 122, "78px " + F, isNew.n ? "#ffd84d" : "#16121f", 8);
  txt(
    isNew.n ? "新記録" : "最高 " + rec.n + "斬",
    W / 2,
    150,
    "700 16px " + N,
    "#16121f",
    5,
  );
  const c = [
    ["最大コンボ", maxc + "", isNew.c, rec.c + ""],
    ["倒した巨体", felled.length + "体", isNew.g, rec.g + "体"],
  ];
  c.forEach(([a, b, n, m], i) => {
    const x = W / 2 + (i ? 1 : -1) * 82;
    g.fillStyle = "#fff";
    g.beginPath();
    g.roundRect(x - 76, 164, 152, 66, 12);
    g.fill();
    txt(a, x, 183, "700 13px " + N);
    txt(b, x, 209, "26px " + F, n ? "#c80018" : "#16121f");
    txt(
      n ? "新記録" : "最高 " + m,
      x,
      224,
      "700 13px " + N,
      n ? "#c80018" : "#5b5360",
    );
  });
  const f = felled.slice(-4),
    w = 86;
  f.forEach((q, i) => {
    const x = W / 2 + (i - (f.length - 1) / 2) * w;
    g.drawImage(q.c, x - q.w / 2, 244 + (112 - q.h), q.w, q.h);
    txt(q.n + "太刀", x, 374, "700 13px " + N, "#16121f", 4);
  });
  g.restore();
  for (const q of wreck) draw(q);
}

function step(dt) {
  t += dt;
  st += dt;
  spark = Math.max(0, spark - dt * 3.4);
  flash = Math.max(0, flash - dt * 4.5);
  shake *= Math.exp(-7 * dt);
  bump *= Math.exp(-9 * dt);
  if (ring) ring += dt;
  moved = Math.max(0, moved - dt);
  grace = Math.max(0, grace - dt);
  if (state === "setsuna") duelStep(dt);
  if (state === "trial") trialStep(dt);
  if (state === "play" && combo) {
    comboT -= dt;
    if (comboT <= 0) combo = 0;
  }
  blade += ((inp.on ? 1 : 0) - blade) * (1 - Math.exp(-24 * dt));
  const cutting = inp.on && moved > 0;
  ts +=
    ((state === "giant" ? 0 : state === "over" ? 0.25 : cutting ? F.slow : 1) -
      ts) *
    (1 - Math.exp(-14 * dt));
  dark +=
    ((state === "giant"
      ? R.phase === "boom"
        ? 0
        : 0.84
      : cutting
        ? 0.34
        : 0) -
      dark) *
    (1 - Math.exp(-(state === "giant" && R.phase === "boom" ? 20 : 9) * dt));
  for (const p of trail) p.l -= dt;
  trail = trail.filter((p) => p.l > 0);
  for (const m of marks) m.t += dt;
  marks = marks.filter((m) => m.t < 0.26);
  for (const c of cracks) c.t += dt;
  for (const q of shards) {
    q.vy += 1500 * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.r += q.w * dt;
  }
  shards = shards.filter((q) => q.y < H * 1.6);
  for (let i = 0; i < later.length; i++)
    if (later[i][0] <= t) later.splice(i--, 1)[0][1]();
  if (state === "giant") giantStep(dt);
  if (state === "over") pile(dt);
  const k = dt * ts;
  if (state === "play") {
    nextS -= k;
    if (nextS <= 0) {
      nextS = wave() * Math.max(0.62, 1 - lv * 0.07);
      if (first && cnt === 0) nextS = 2.4;
    }
    if (got >= need && !later.some((l) => !l[2])) giant();
  }
  for (const q of [...q0]) {
    q.vy += F.gravity * k;
    q.x += q.vx * k;
    q.y += q.vy * k;
    if (state === "play" && !q.gen && !q.arrived && q.y + q.rad * 0.6 >= 0) {
      q.arrived = true;
      if (!q.bomb) arrivalSound(q.rad / 76);
    }
    q.r += q.w * k;
    if (q.gen > 0) {
      if ((q.x < 14 && q.vx < 0) || (q.x > W - 14 && q.vx > 0)) q.vx *= -0.5;
    }
    if (q.y + q.rad * 0.5 > GY && q.vy > 0) {
      const big = risky(q);
      if (big && state === "play" && !first) miss(q);
      if (state === "over") break;
      pop(q, big ? 14 : 3);
      if (!big) hit(0.12);
    }
  }
  for (const f of fx) {
    f.l -= dt;
    if (f.puff) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.r += f.gr * dt;
      f.vx *= 1 - 2 * dt;
      f.vy *= 1 - 2 * dt;
    } else {
      f.vy += f.g * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
    }
  }
  fx = fx.filter((f) => f.l > 0);
  if (fx.length > 320) fx.splice(0, fx.length - 320);
}
