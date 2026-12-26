"use strict";
const JOINT = [
  [0.5, 0.056],
  [0.315, 0.204],
  [0.685, 0.204],
  [0.5, 0.305],
  [0.18, 0.36],
  [0.82, 0.36],
  [0.5, 0.43],
  [0.125, 0.47],
  [0.875, 0.47],
  [0.377, 0.59],
  [0.623, 0.59],
  [0.33, 0.732],
  [0.67, 0.732],
  [0.28, 0.922],
  [0.72, 0.922],
];
// ハの字の両端と判定に同じ一次式を使う。進入方向は問わない。
function guideWidth(q, along) {
  return q.hw * (1 + (q.flare * along) / q.reach);
}
function inGuide(q, x, y) {
  const ax = x - q.cx,
    ay = y - q.cy;
  const along = ax * q.dx + ay * q.dy;
  return Math.abs(ay * q.dx - ax * q.dy) / guideWidth(q, along);
}
function drawGuide(q) {
  const L = q.reach,
    left = guideWidth(q, -L),
    right = guideWidth(q, L);
  g.save();
  g.translate(q.x + q.cx, q.y + q.cy);
  g.rotate(Math.atan2(q.dy, q.dx));
  g.beginPath();
  g.moveTo(-L, -left);
  g.lineTo(L, -right);
  g.lineTo(L, right);
  g.lineTo(-L, left);
  g.closePath();
  const tint = g.createLinearGradient(-L, 0, L, 0);
  tint.addColorStop(0, "#67edff52");
  tint.addColorStop(0.5, "#d6fbff40");
  tint.addColorStop(1, "#67edff52");
  g.fillStyle = tint;
  g.fill();
  g.beginPath();
  for (const v of [-1, 1]) {
    g.moveTo(-L, v * left);
    g.lineTo(L, v * right);
  }
  g.lineCap = "round";
  g.strokeStyle = "#021721bf";
  g.lineWidth = 4.5;
  g.stroke();
  g.strokeStyle = "#c6fbff";
  g.lineWidth = 2;
  g.stroke();
  g.beginPath();
  g.moveTo(-L, 0);
  g.lineTo(L, 0);
  g.strokeStyle = "#342203c0";
  g.lineWidth = 3.5;
  g.stroke();
  g.strokeStyle = "#ffe177";
  g.lineWidth = 1.7;
  g.stroke();
  for (const side of [-1, 1]) {
    g.fillStyle = "#ffdc5a";
    g.strokeStyle = "#362414";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(side * (L - 13), 0);
    g.lineTo(side * (L + 2), -6);
    g.lineTo(side * (L + 2), 6);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.restore();
}
// ある軸へ射影した順に通れば、経路が交差しない。急な折り返しも避ける。
function planRoute(count, w, h) {
  let best,
    score = -1;
  for (let run = 0; run < 48; run++) {
    const pool = JOINT.map(([x, y]) => [x * w, y * h]),
      pts = [];
    while (pool.length && pts.length < count) {
      const p = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      if (pts.every((a) => hyp(p[0] - a[0], p[1] - a[1]) > h * 0.165))
        pts.push(p);
    }
    if (pts.length !== count) continue;
    const theta = rnd(0, TAU),
      key = (p) => p[0] * Math.cos(theta) + p[1] * Math.sin(theta);
    pts.sort((a, b) => key(a) - key(b));
    let turn = 1,
      span = 0;
    for (let i = 1; i < count; i++) {
      const a = pts[i - 1],
        b = pts[i],
        c = pts[i + 1],
        x = a[0] - b[0],
        y = a[1] - b[1],
        d = hyp(x, y);
      span += d;
      if (c)
        turn = Math.min(
          turn,
          1 -
            (x * (c[0] - b[0]) + y * (c[1] - b[1])) /
              (d * hyp(c[0] - b[0], c[1] - b[1])),
        );
    }
    const rank =
      turn +
      Math.min(1, span / (h * 0.37 * (count - 1))) +
      Math.random() * 0.36;
    if (rank > score) {
      best = pts;
      score = rank;
    }
  }
  return (
    best ||
    [0, 2, 5, 10, 11, 14]
      .slice(0, count)
      .map((i) => [w * JOINT[i][0], h * JOINT[i][1]])
  ).map((p) => ({ p, d: 99, ok: false }));
}
function drawPoints(q) {
  g.save();
  g.translate(q.x, q.y);
  g.lineJoin = g.lineCap = "round";
  const current = q.pts[q.i],
    next = q.pts[q.i + 1];
  if (current && next) {
    const [x, y] = current.p,
      [u, v] = next.p,
      d = hyp(u - x, v - y);
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(v - y, u - x));
    const start = q.rad + 6,
      end = d - q.rad - 6;
    if (end > start + 5) {
      g.beginPath();
      g.moveTo(start, 0);
      g.lineTo(end - 4, 0);
      g.strokeStyle = "#101621dd";
      g.lineWidth = 5;
      g.stroke();
      g.strokeStyle = "#82f6ff";
      g.lineWidth = 2.4;
      g.stroke();
      g.beginPath();
      g.moveTo(end - 10, -5);
      g.lineTo(end, 0);
      g.lineTo(end - 10, 5);
      g.strokeStyle = "#101621";
      g.lineWidth = 6;
      g.stroke();
      g.strokeStyle = "#9cfcff";
      g.lineWidth = 3;
      g.stroke();
    }
    g.restore();
  }
  for (let i = q.pts.length - 1; i >= 0; i--) {
    const p = q.pts[i],
      [x, y] = p.p,
      active = i === q.i,
      soon = i === q.i + 1;
    const r = p.ok
      ? 8
      : active
        ? q.rad
        : Math.max(13, q.rad * (soon ? 0.89 : 0.78));
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fillStyle = active ? "#ffcd41" : p.ok ? "#243e40" : "#131925";
    g.fill();
    g.strokeStyle = active
      ? "#2d1904"
      : soon
        ? "#75f6ff"
        : p.ok
          ? "#77dac6"
          : "#e5eaf6";
    g.lineWidth = active || soon ? 2.6 : 1.6;
    g.stroke();
    if (p.ok) {
      g.beginPath();
      g.moveTo(x - 4, y);
      g.lineTo(x - 1, y + 3);
      g.lineTo(x + 4, y - 3);
      g.strokeStyle = "#a2ffec";
      g.lineWidth = 2;
      g.stroke();
      continue;
    }
    if (active) {
      g.beginPath();
      g.arc(x, y, r + 4 + (calm ? 0 : 1.2 * Math.sin(t * 6)), 0, TAU);
      g.lineWidth = 2;
      g.strokeStyle = "#fff8c0";
      g.stroke();
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = active ? "#201306" : soon ? "#a2fbff" : "#fff";
    g.font = "900 " + Math.round(r * 1.31) + "px Arial,sans-serif";
    g.fillText(String(i + 1), x, y + 0.7);
  }
  g.restore();
}
/* ---------- 刹那：「斬れ！」が出てから、巻藁を斬り抜くまでの時間 ---------- */
function ready() {
  const [w, h] = KIND.maki,
    o = {
      photo: photos.get("maki"),
      t: "maki",
      w,
      h,
      juice: KIND.maki[3],
      hull: HULL.maki(w, h),
      tex: texOf("maki", w, h, 0),
    };
  Z = {
    o,
    x: (W - w) / 2,
    y: GY - h - 34,
    phase: "wait",
    t: 0,
    wait: rnd(1.9, 4.8),
    shown: 0,
    ms: 0,
    in: null,
    bits: null,
    beat: 0.4,
  };
  duelMat.setupDuel(W, H, S, dpr, Z.x, Z.y, w, h);
  say("構え", "「斬れ！」が出たら斬る", 1.1);
}
function foul() {
  Z.phase = "foul";
  Z.t = 0;
  nz("lowpass", 500, 80, 1, 0.3, 0.9, 0, false, 0.003, true);

  say("早い！", "合図の前に触れた");
  brand.show();
  $("end").hidden = false;
  $("send").hidden = true;
}
/* 斬る動き。合図の前に巻藁へ入ったら、お手つき */
function duel(x, y, ts0) {
  const q = Z,
    X = x - q.x,
    Y = y - q.y,
    now = X > 0 && X < q.o.w && Y > 0 && Y < q.o.h;
  if (q.phase === "wait") {
    const l = q.last || [x, y];
    if (now || crossed(l, [x, y])) foul();
    q.last = [x, y];
    return;
  }
  if (q.phase !== "go" || !q.shown) {
    q.last = [x, y];
    return;
  }
  if (gear.id === "knife" && now) {
    q.ms = Math.max(1, Math.round(ts0 - q.shown));
    q.phase = "cut";
    q.t = 0;
    prick(q, x, y, x - (q.last?.[0] ?? x), y - (q.last?.[1] ?? y));
    say("", "");
    return;
  }
  const l = q.last || [x, y];
  if (now && !q.in) q.in = l;
  const c = crossed(q.in || l, [x, y]);
  q.last = [x, y];
  if (!now && c) {
    q.ms = Math.max(1, Math.round(ts0 - q.shown));
    slice(q.in || l, [x, y]);
  }
}
function crossed(a, b) {
  const q = Z,
    L = hyp(b[0] - a[0], b[1] - a[1]);
  if (L < 10) return false;
  const n = Math.ceil(L / 6);
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const X = a[0] + ((b[0] - a[0]) * i) / n - q.x,
      Y = a[1] + ((b[1] - a[1]) * i) / n - q.y;
    if (X > 0 && X < q.o.w && Y > 0 && Y < q.o.h) k++;
  }
  return (k * L) / n > 24;
}
function slice(a, b) {
  if (!duelMat.cutDuel(a, b)) {
    Z.in = null;
    return;
  }
  Z.phase = "cut";
  Z.t = 0;
  stroke = null;
  say("", "");
}
function duelStep(dt) {
  const q = Z;
  q.t += dt;
  if (q.phase === "wait") {
    q.beat -= dt;
    if (q.beat <= 0) {
      q.beat = 0.92;
      osc("sine", 62, 40, 0.16, 0.5);
      osc("sine", 56, 38, 0.15, 0.35, 0.2);
    }
    if (q.t >= q.wait) {
      q.phase = "go";
      q.t = 0;
      say("", "");
    }
  } else if (q.phase === "go" && q.t > 4) {
    q.phase = "foul";
    say("遅い！", "もう一度");
    brand.show();
    $("end").hidden = false;
    $("send").hidden = true;
  } else if (q.phase === "cut") {
    duelMat.duelStep(dt);
    if (q.t > 1.5 && !q.done) {
      q.done = true;
      q.best = !ranks.setsuna.length || q.ms < ranks.setsuna[0].v;
      brand.hit("maki");pathA.record("practice");
      ending(q.ms);
    }
  }
}
function drawDuel() {
  const q = Z,
    F = 'px "Yuji Boku","Hiragino Mincho ProN",serif';
  duelMat.drawDuel(g);
  holes(g, q);
  g.textAlign = "center";
  g.lineJoin = "round";
  if (q.phase === "go") {
    if (!calm && q.t < 0.1) {
      g.fillStyle = "rgba(232,38,42," + (1 - q.t * 10) * 0.75 + ")";
      g.fillRect(-60, -60, W + 120, H + 120);
    }
    g.font = Math.min(150, W * 0.33) + F;
    g.strokeStyle = "#0c0b10";
    g.lineWidth = 20;
    g.strokeText(
      gear.id === "knife" ? "突け！" : "斬れ！",
      W / 2 + W * 0.05,
      H * 0.4,
    );
    g.fillStyle = "#fff";
    g.fillText(
      gear.id === "knife" ? "突け！" : "斬れ！",
      W / 2 + W * 0.05,
      H * 0.4,
    );
    if (!q.shown) {
      q.shown = performance.now();
      if (!recording("cue")) {
        nz("bandpass", 2100, 1900, 9, 0.07, 2.4, 0, true, 0.001);
        nz("bandpass", 3900, 3600, 7, 0.04, 1.4, 0, false, 0.001);
        nz("lowpass", 900, 120, 1, 0.09, 1, 0, false, 0.001, true);
      }

    }
  }
  if (q.phase === "cut" && q.t > 0.05) {
    g.font = "76" + F;
    g.strokeStyle = "#0c0b10";
    g.lineWidth = 14;
    const a = (q.ms / 1000).toFixed(3) + "秒";
    g.strokeText(a, W / 2, 196);
    g.fillStyle = q.done && q.best ? "#ffd84d" : "#fff";
    g.fillText(a, W / 2, 196);
    if (q.done) {
      g.font = '700 16px "Hiragino Sans","Noto Sans JP",sans-serif';
      g.lineWidth = 5;
      const b = ranks.setsuna[0],
        m = q.best ? "最速" : "最速 " + fmt("setsuna", b.v);
      g.strokeText(m, W / 2, 228);
      g.fillText(m, W / 2, 228);
    }
  }
}
/* ---------- 技の三番勝負：千切り・指定斬り・急所斬り ---------- */
const F1 = 'px "Yuji Boku","Hiragino Mincho ProN",serif',
  F2 = '"Hiragino Sans","Noto Sans JP",sans-serif';
const lab = (a, x, y, f, c = "#fff", w = 6) => {
  g.font = f;
  g.textAlign = "center";
  g.lineJoin = "round";
  if (w) {
    g.strokeStyle = "#0c0b10";
    g.lineWidth = w;
    g.strokeText(a, x, y);
  }
  g.fillStyle = c;
  g.fillText(a, x, y);
};
function tobj(k, w, h, juice, p = 0) {
  return {
    photo: photos.get(k),
    t: k,
    w,
    h,
    juice,
    hull: HULL[k](w, h),
    tex: texOf(k, w, h, p),
    a: 1,
  };
}
/* 直線と輪郭の交点 */
function ends(h, x, y, dx, dy) {
  let lo = 1e9,
    hi = -1e9;
  for (let i = 0; i < h.length; i++) {
    const p = h[i],
      q = h[(i + 1) % h.length],
      a = (p[0] - x) * -dy + (p[1] - y) * dx,
      b = (q[0] - x) * -dy + (q[1] - y) * dx;
    if (a * b <= 0 && a !== b) {
      const k = a / (a - b),
        u =
          (p[0] + (q[0] - p[0]) * k - x) * dx +
          (p[1] + (q[1] - p[1]) * k - y) * dy;
      lo = Math.min(lo, u);
      hi = Math.max(hi, u);
    }
  }
  return hi > lo ? [lo, hi] : null;
}
function chop(o, x, y, lines, inn) {
  let l = [o.hull];
  for (const c of lines) {
    const n = [];
    for (const p of l) {
      const [A, B] = split(p, c.x, c.y, -c.dy, c.dx);
      if (A.length > 2 && area(A) > 3) n.push(A);
      if (B.length > 2 && area(B) > 3) n.push(B);
    }
    l = n;
  }
  return l
    .filter((p) => visiblePart(o, p))
    .map((p) => {
      const c = cen(p);
      return {
        o,
        p,
        c,
        x: x + c[0],
        y: y + c[1],
        r: 0,
        z: 1,
        vx: 0,
        vy: 0,
        w: 0,
        spr: sprite(o, p, inn, true),
      };
    });
}
const SEN_SECONDS = 7.5;
function trial() {
  life = 1;
  if (mode === "sen") {
    arrivalSound();
    const d = Math.min(W * 0.8, H * 0.46),
      o = tobj("cabbage", d, (d * KIND.cabbage[1]) / KIND.cabbage[0], [
        "#d8efae",
        "#8cc95c",
      ]);
    X = {
      o,
      x: (W - d) / 2,
      y: H * 0.5 - o.h / 2,
      lines: [],
      left: SEN_SECONDS,
      fouls: 0,
      phase: "cut",
      t: 0,
      go: false,
      bad: null,
    };
    $("senActions").hidden = false;
    say("千切り", "端から薄く。同じ所を二度切るな", 1.6);
  } else {
    X = { n: 0, phase: "next", t: 0.3, good: 0 };
    say(
      mode === "spot" ? "指定斬り" : "急所斬り",
      mode === "spot"
        ? "水色の線の間をひと太刀で"
        : "黄色の番号から順に、指を離さずなぞる",
      1.5,
    );
  }
}
const SPOTS = [
  ["melon", ["#ff4b55", "#ff8a8c"]],
  ["apple", ["#fff6cf", "#ff5a45"]],
  ["tv", ["#ffd84d", "#4fc7d9"]],
  ["rock", ["#ff7a1f", "#ffd84d"]],
  ["bldg", ["#d9cbb8", "#9fdcf0"]],
  ["alien", ["#7dff9a", "#8f72dc"]],
];
function nextTarget() {
  arrivalSound();
  const q = X;
  for (const b of q.bits || []) recycle(b);
  q.t = 0;
  q.phase = "go";
  q.holes = null;
  q.bits = null;
  q.hit = null;
  stroke = null;
  if (mode === "spot") {
    const [k, j] = SPOTS[q.n % SPOTS.length],
      a = KIND[k][0] / KIND[k][1],
      s = Math.min(W * 0.66, H * 0.38),
      w = a > 1 ? s : s * a,
      h = a > 1 ? s / a : s;
    q.o = tobj(k, w, h, j, q.n % 4);
    q.x = (W - w) / 2;
    q.y = H * 0.5 - h / 2;
    q.hw = 5.5 + 51.5 * 0.89 ** q.n;
    q.flare = (q.n % 2 ? -1 : 1) * (0.06 + 0.2 * 0.84 ** q.n);
    const m = Math.min(1.15, 0.37 + q.n * 0.085),
      b = (Math.random() < 0.5 ? -1 : 1) * rnd(0.12, m);
    q.dx = Math.cos(b);
    q.dy = Math.sin(b);
    const e = rnd(-0.13, 0.13) * Math.min(w, h);
    q.cx = w / 2 - q.dy * e;
    q.cy = h / 2 + q.dx * e;
    q.reach =
      14 +
      Math.max(
        ...q.o.hull.map(([x, y]) =>
          Math.abs((x - q.cx) * q.dx + (y - q.cy) * q.dy),
        ),
      );
    q.lim = Math.max(1.7, 4.2 - q.n * 0.12);
  } else {
    const ratio = KIND.training[1] / KIND.training[0],
      h = Math.min(H * 0.66, W * 0.84 * ratio, GY - 162),
      w = h / ratio;
    q.o = tobj("training", w, h, ["#b97a46", "#fbd094"]);
    q.x = (W - w) / 2;
    q.y = GY - h - 8;
    const k = Math.min(6, 2 + Math.floor(q.n / 3)),
      l = planRoute(k, w, h);
    q.pts = l;
    q.i = 0;
    q.rad = Math.max(13, 25 - q.n * 0.7);
    q.lim = Math.max(1.9, 3.6 - q.n * 0.09) + l.length * 0.35;
  }
}
function missTrial(m) {
  const q = X;
  q.phase = "miss";
  q.t = 0;
  life--;
  clangT();

  stroke = null;
  q.over = life <= 0;
  say(m, "", 0.8);
}
function clangT() {
  if (recording("miss")) return;
  nz("lowpass", 620, 70, 1, 0.32, 1, 0, false, 0.002, true);
  nz("bandpass", 2400, 1500, 3, 0.09, 0.6, 0, false, 0.001);
}
function hitTrial(best) {
  const q = X;
  brand.hit(q.o.t);
  q.n++;pathA.record("practice");
  q.phase = "cut";
  q.t = 0;
  stroke = null;
  flash = calm ? 0 : best ? 0.6 : 0.3;

  if (best) {
    q.good++;
    life = Math.min(3, life + 1);
    say("会心", "失敗を1回ゆるす", 0.75);
    ring = 0.001;
    rx = W / 2;
    ry = H * 0.5;
    boomSnd(0.35);
  }
  spark = 1;
  click();
}
/* 千切り：一度でも交わる、または重なる線は「二度切り」 */
function senCut(a,b){if(gear.id==="claw")for(const [x,y] of clawLines(a,b,8))singleSenCut(x,y);else singleSenCut(a,b)}
function singleSenCut(a, b) {
  const q = X,
    L = hyp(b[0] - a[0], b[1] - a[1]);
  if (L < 20 || q.lines.length >= 140) return;
  let dx = (b[0] - a[0]) / L,
    dy = (b[1] - a[1]) / L;
  if (dy < 0) {
    dx = -dx;
    dy = -dy;
  }
  const x = a[0] - q.x,
    y = a[1] - q.y,
    e = ends(q.o.hull, x, y, dx, dy);
  if (!e || L < (e[1] - e[0]) * 0.6) return;
  q.go = true;
  const n = { x, y, dx, dy, lo: e[0], hi: e[1], t: 0 },
    P = [
      [x + dx * e[0], y + dy * e[0]],
      [x + dx * e[1], y + dy * e[1]],
    ];
  for (const o of q.lines) {
    const s = P.map((p) => (p[0] - o.x) * -o.dy + (p[1] - o.y) * o.dx);
    if (s[0] * s[1] <= 0 || Math.min(Math.abs(s[0]), Math.abs(s[1])) < 0.7) {
      q.fouls++;
      q.bad = n;
      clangT();

      say("二度切り", "10点引き", 0.6);
      return;
    }
  }
  brand.hit("cabbage");
  q.lines.push(n);pathA.record("practice");
  edgeSound(gear.id);
  kind = 0;
  if (!recording("chop")) {
    nz(
      "bandpass",
      rnd(2600, 4200),
      1300,
      0.9,
      0.075,
      0.55,
      0,
      false,
      0.003,
      true,
    );
    nz(
      "bandpass",
      rnd(900, 1500),
      500,
      1.2,
      0.05,
      0.5,
      0.02,
      false,
      0.002,
      true,
    );
    nz(
      "lowpass",
      rnd(420, 560),
      110,
      1.4,
      0.075,
      1.1,
      0.045,
      false,
      0.002,
      true,
    );
  }
  feedback.emit("cut", gear.id, b[0]-a[0], b[1]-a[1]);
  for (let i = 0; i < 5; i++) {
    const k = rnd(e[0], e[1]);
    fx.push({
      x: q.x + x + dx * k,
      y: q.y + y + dy * k,
      vx: rnd(-120, 120),
      vy: rnd(-160, 20),
      g: 700,
      l: rnd(0.2, 0.5),
      r: rnd(1, 3),
      c: q.o.juice[i % 2],
    });
  }
}
function senEnd() {
  $("senActions").hidden = true;
  const q = X,
    l = q.lines,
    n = l.length,
    D = q.o.w;
  q.phase = "beat";
  q.t = 0;
  stroke = null;
  spark = 1;
  click();

  const m = n
      ? Math.atan2(
          l.reduce((a, c) => a + c.dy, 0),
          l.reduce((a, c) => a + c.dx, 0),
        )
      : Math.PI / 2,
    nx = Math.sin(m),
    ny = -Math.cos(m),
    R0 = ends(q.o.hull, D / 2, q.o.h / 2, nx, ny) || [-D / 2, D / 2];
  const at = l
      .map((c) => {
        const k =
          ((c.x - D / 2) * -c.dy + (c.y - q.o.h / 2) * c.dx) /
          (nx * -c.dy + ny * c.dx);
        return k;
      })
      .sort((a, b) => a - b),
    e = [R0[0], ...at, R0[1]],
    th = e.slice(1).map((v, i) => v - e[i]),
    avg = (R0[1] - R0[0]) / (n + 1),
    sd = Math.sqrt(th.reduce((a, v) => a + (v - avg) ** 2, 0) / th.length),
    as = n
      ? Math.sqrt(
          l.reduce((a, c) => a + (Math.atan2(c.dy, c.dx) - m) ** 2, 0) / n,
        ) * 57.3
      : 99;
  q.mm = 200 / (n + 1);
  q.s =
    n < 3
      ? [0, 0, 0]
      : ((k) => [
          40 * k,
          40 * clamp(1.15 - sd / avg, 0, 1) * (0.3 + 0.7 * k),
          20 * clamp(1.1 - as / 9, 0, 1) * (0.3 + 0.7 * k),
        ])(clamp((20 - q.mm) / 16.5, 0, 1)).map(Math.round);
  q.total = Math.max(0, q.s[0] + q.s[1] + q.s[2] - q.fouls * 10);
  q.previous = bestCuts;
  q.newBest = n > bestCuts;
  if (q.newBest) {
    bestCuts = n;
    try {
      localStorage.setItem(senRecordKey, n);
    } catch {}
  }
}
function trialMove(x, y) {
  const q = X;
  if (!q) return;
  if (!stroke) {
    stroke = { l: [x, y], in: null };
    if (mode === "point") stroke.path = [];
  }
  const L = stroke.l,
    d = hyp(x - L[0], y - L[1]),
    n = Math.max(1, Math.ceil(d / 4));
  for (let i = 1; i <= n && stroke; i++)
    trialPt(L[0] + ((x - L[0]) * i) / n, L[1] + ((y - L[1]) * i) / n);
  if (stroke) stroke.l = [x, y];
}
function trialPt(x, y) {
  const q = X,
    s = stroke;
  if (mode === "sen") {
    if (q.phase !== "cut") return;
    const now = inP(q.o.hull, x - q.x, y - q.y);
    if (now && !s.in) s.in = [x, y];
    else if (!now && s.in) {
      const a = s.in;
      s.in = null;
      senCut(a, [x, y]);
    }
    return;
  }
  if (q.phase !== "go") return;
  if (mode === "spot") {
    const now = inP(q.o.hull, x - q.x, y - q.y);
    if (now && !s.in) s.in = [x, y];
    else if (!now && s.in) {
      const a = s.in,
        L = hyp(x - a[0], y - a[1]);
      s.in = null;
      if (L < 26) return;
      const dx = (x - a[0]) / L,
        dy = (y - a[1]) / L,
        ax = a[0] - q.x,
        ay = a[1] - q.y,
        e = ends(q.o.hull, ax, ay, dx, dy);
      if (!e) return;
      const f = e.map((k) => inGuide(q, ax + dx * k, ay + dy * k)),
        w = Math.max(...f);
      marks.push({
        x: (a[0] + x) / 2,
        y: (a[1] + y) / 2,
        dx,
        dy,
        l: L * 0.5 + 60,
        t: 0,
      });
      kind = soft(q.o) ? 0 : 1;
      if (w <= 1) {
        slash(6);
        const c = { x: ax, y: ay, dx, dy };
        q.bits = chop(q.o, q.x, q.y, [c], false);
        for (const b of q.bits) {
          const v = (b.c[0] - ax) * -dy + (b.c[1] - ay) * dx > 0 ? 1 : -1;
          b.vx = -dy * v * 170;
          b.vy = dx * v * 170 - 60;
          b.w = v * 0.9;
        }
        feedback.emit("cut", gear.id, dx, dy);
        spray(a, [x, y]);
        hitTrial(w <= 0.24);
      } else missTrial("はずれ");
    }
    return;
  }
  const P = q.pts[q.i];
  if (q.i && q.pts[q.i - 1]) {
    const a = q.pts[q.i - 1];
    a.d = Math.min(a.d, hyp(x - q.x - a.p[0], y - q.y - a.p[1]));
  }
  if (!P) return;
  const d = hyp(x - q.x - P.p[0], y - q.y - P.p[1]);
  if (d < q.rad) {
    P.d = d;
    P.ok = true;
    s.any = true;
    q.i++;
    kind = 1;
    slash(4, "hard");
    nz("bandpass", 1060, 470, 4, 0.072, 0.52);
    osc("sine", 364, 159, 0.102, 0.16);
    feedback.emit("cut", gear.id, x-s.l[0], y-s.l[1]);
    for (let i = 0; i < 4; i++)
      fx.push({
        x,
        y,
        vx: rnd(-220, 220),
        vy: rnd(-240, 60),
        g: 700,
        l: rnd(0.2, 0.5),
        r: rnd(1.5, 3.5),
        c: i % 2 ? "#fff" : "#ffd84d",
      });
    if (q.i === q.pts.length) q.last = 0.05;
  }
}
function pierce() {
  const q = X,
    c = [];
  for (let i = 1; i < q.pts.length; i++) {
    const a = q.pts[i - 1].p,
      b = q.pts[i].p,
      L = hyp(b[0] - a[0], b[1] - a[1]);
    c.push({ x: a[0], y: a[1], dx: (b[0] - a[0]) / L, dy: (b[1] - a[1]) / L });
    marks.push({
      x: q.x + (a[0] + b[0]) / 2,
      y: q.y + (a[1] + b[1]) / 2,
      dx: c[i - 1].dx,
      dy: c[i - 1].dy,
      l: L * 0.5 + 14,
      t: 0,
    });
  }
  q.bits = chop(q.o, q.x, q.y, c, false);
  for (const b of q.bits) {
    const dx = b.x - W / 2,
      dy = b.y - (q.y + q.o.h / 2),
      d = hyp(dx, dy) || 1;
    b.vx = (dx / d) * rnd(90, 260);
    b.vy = (dy / d) * rnd(90, 220) - 150;
    b.w = rnd(-2, 2);
  }
  spray([q.x, q.y + q.o.h * 0.4], [q.x + q.o.w, q.y + q.o.h * 0.5]);
  nz("bandpass", 3600, 680, 1.4, 0.12, 0.72);
  osc("triangle", 267, 84, 0.21, 0.34);
  nz("bandpass", 1240, 342, 4, 0.16, 0.47, 0.055);
  hitTrial(q.pts.every((p) => p.d < 7));
}
function spray(a, b) {
  for (let i = 0; i < 26; i++) {
    const k = Math.random();
    fx.push({
      x: a[0] + (b[0] - a[0]) * k,
      y: a[1] + (b[1] - a[1]) * k,
      vx: rnd(-260, 260),
      vy: rnd(-320, 40),
      g: 800,
      l: rnd(0.3, 0.8),
      r: rnd(1.5, 4.5),
      c: X.o.juice[i % 2],
    });
  }
}
const soft = (o) => ["apple", "melon", "alien"].includes(o.t);
function trialUp() {
  const q = X;
  if (
    mode === "point" &&
    q?.phase === "go" &&
    stroke?.any &&
    q.i < q.pts.length
  )
    missTrial("途切れた");
}
function closeTrial(v) {
  if(["sen","spot"].includes(mode))pathA.record("trials",1,0);
  say("", "");
  X.done = true;
  X.score = v;
  X.place = v > 0 ? placeOf(mode, v) : 0;
  ending(v);
}
function trialStep(dt) {
  const q = X;
  q.t += dt;
  if (mode === "sen") {
    for (const c of q.lines) c.t += dt;
    if (q.phase === "cut") {
      if (q.go || q.t > 5) q.left -= dt;
      if (q.left < 1e-8) senEnd();
    } else if (q.phase === "beat" && q.t > 0.5) {
      q.phase = "spread";
      q.t = 0;
      scrape(0.5);
    } else if (q.phase === "spread" && q.t > 1.1 && !q.done)
      closeTrial(q.total);
    return;
  }
  if (q.phase === "next") {
    q.t -= dt * 2;
    if (q.t <= 0) nextTarget();
  } else if (q.phase === "go") {
    if (q.last) {
      q.last -= dt;
      if (q.last <= 0) {
        q.last = 0;
        pierce();
      }
    } else if (q.t >= q.lim) missTrial("時間切れ");
  } else if (q.phase === "cut") {
    for (const b of q.bits) {
      b.vy += 900 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.r += b.w * dt;
    }
    if (q.t > 0.62) nextTarget();
  } else if (q.phase === "miss" && q.t > 0.7 && !q.done) {
    if (q.over) closeTrial(q.n);
    else nextTarget();
  }
}
function bar(k) {
  const w = W - 56;
  g.fillStyle = "#ffffff40";
  g.fillRect(28, 124, w, 8);
  g.fillStyle = k < 0.25 ? "#ff3b3b" : "#ffd84d";
  g.fillRect(28, 124, w * clamp(k, 0, 1), 8);
}
// 盛りつけの量には、二度切りを除いた有効な線だけを使う。
const senPlate = new Image(),
  senRecordKey = "kirihodai-v1-sen-cuts";
let bestCuts = 0;
try {
  bestCuts = Number(localStorage.getItem(senRecordKey)) || 0;
} catch {}
function preparePlate() {
  if (!senPlate.src) senPlate.src = "./public/art/sen_plate.webp";
}
function serveCabbage(q) {
  const n = q.lines.length,
    u = clamp(q.t / 0.94, 0, 1),
    progress = 1 - (1 - u) ** 2;
  const cx = W / 2,
    top = 205,
    bottom = H - (vh < 510 ? 163 : 230) / S;
  const radius = Math.min(W * 0.46, 204, Math.max(97, (bottom - top) / 1.59));
  const portion = n
    ? 0.14 + (0.86 * Math.log1p(n / 4)) / Math.log1p(140 / 4)
    : 0;
  const width = radius * 2,
    pile = width * 0.89 * portion * Math.sqrt(progress);
  const base = top + Math.max(0, bottom - top) * 0.54 + pile * 0.21;
  const ready = senPlate.naturalWidth > 0;
  const sprite = (start, h, x, y, w) =>
    g.drawImage(
      senPlate,
      0,
      (start / 1254) * senPlate.height,
      senPlate.width,
      (h / 1254) * senPlate.height,
      x,
      y,
      w,
      (w * h) / 1254,
    );
  g.save();
  // 皿の縁と影
  g.translate(cx, base + 16 * (1 - progress));
  g.fillStyle = "#0008";
  g.beginPath();
  g.ellipse(0, width * 0.11, radius * 0.88, width * 0.056, 0, 0, Math.PI * 2);
  g.fill();
  if (ready) sprite(924, 330, -radius, -width * 0.114, width);
  else {
    g.beginPath();
    g.ellipse(0, 0, radius, radius * 0.23, 0, 0, Math.PI * 2);
    g.fillStyle = "#fff";
    g.fill();
  }
  if (pile > 0) {
    const shadow = g.createRadialGradient(0, 0, 0, 0, 0, pile * 0.61);
    shadow.addColorStop(0, "#323500ad");
    shadow.addColorStop(1, "#47401200");
    g.save();
    g.scale(1, 0.21);
    g.fillStyle = shadow;
    g.fillRect(-pile, -pile, 2 * pile, 2 * pile);
    g.restore();
    if (ready) {
      // 小さな山も白い皿の上に広がるよう同じ素材を重ねる。
      const offset = width * 0.105 * Math.sqrt(progress) * (1 - portion);
      for (const sign of [-1, 1]) {
        const w = pile * 0.72;
        g.save();
        g.scale(sign, 1);
        sprite(0, 915, offset - w * 0.35, -w * 0.665, w);
        g.restore();
      }
      sprite(0, 915, -pile / 2, -pile * 0.675, pile);
    }
    if (!calm && u < 1) {
      g.lineCap = "round";
      for (let i = 0; i < Math.min(110, n * 5); i++) {
        const z = (u - ((i * 0.618) % 1) * 0.63) / 0.37;
        if (z < 0 || z >= 1) continue;
        const x = Math.sin(i * 13.73) * pile * 0.42;
        const y = -pile * 0.54 + Math.abs(x) * 0.9 - 132 * (1 - z * z);
        g.save();
        g.translate(x, y);
        g.rotate(i * 1.3 + z * 5);
        g.strokeStyle = ["#ccdf79", "#f9ffd1", "#a4cb57", "#f7f4ad"][i % 4];
        g.lineWidth = 1.3 + (i % 3) * 0.38;
        g.beginPath();
        g.moveTo(-11, 0);
        g.bezierCurveTo(-4, -7, 2, 6, 11, 1);
        g.stroke();
        g.restore();
      }
    }
  }
  g.restore();
  const count = Math.round(n * progress);
  lab(count + "回", cx - 83, 109, "800 45px " + F2, "#fff5df", 6);
  lab(q.total + "点", cx + 83, 109, "800 42px " + F2, "#ffd55d", 6);
  lab(
    (q.newBest ? "自己新記録　" : "自己ベスト ") +
      Math.max(count, q.previous) +
      "回",
    cx,
    143,
    "700 17px " + F2,
    q.newBest ? "#ffe094" : "#fff",
    5,
  );
  lab(
    "薄さ " +
      q.s[0] +
      "/40　均一 " +
      q.s[1] +
      "/40　まっすぐ " +
      q.s[2] +
      "/20",
    cx,
    170,
    "700 13px " + F2,
    "#fff",
    4,
  );
  lab(
    "平均 " +
      q.mm.toFixed(1) +
      "ミリ" +
      (q.fouls ? "　重複 " + q.fouls + "回 −" + q.fouls * 10 + "点" : ""),
    cx,
    192,
    "700 13px " + F2,
    q.fouls ? "#ffb399" : "#f8efce",
    4,
  );
}
function drawTrial() {
  const q = X;
  if (mode === "sen") {
    if (q.phase === "cut" || q.phase === "beat") {
      g.save();
      feedback.view(g, S);
      g.fillStyle = "#8a5c30";
      g.beginPath();
      g.roundRect(14, q.y + q.o.h * 0.16, W - 28, q.o.h * 0.92, 16);
      g.fill();
      g.fillStyle = "#b07c44";
      g.beginPath();
      g.roundRect(14, q.y + q.o.h * 0.13, W - 28, q.o.h * 0.92, 16);
      g.fill();
      g.drawImage(q.o.tex[0], q.x, q.y, q.o.w, q.o.h);
      if (q.holes) {
        g.save();
        g.translate(q.x, q.y);
        holes(g, q, q.o.hull);
        g.restore();
      }
      for (const c of q.lines) {
        const x = q.x + c.x,
          y = q.y + c.y,
          k = 1 - clamp(c.t / 0.25, 0, 1);
        beam(
          x + c.dx * c.lo,
          y + c.dy * c.lo,
          x + c.dx * c.hi,
          y + c.dy * c.hi,
          0.8 + 3 * k,
          "#fff",
        );
      }
      if (q.bad && q.phase === "cut") {
        const c = q.bad;
        q.bad.t += 1 / 60;
        if (c.t < 0.6)
          beam(
            q.x + c.x + c.dx * c.lo,
            q.y + c.y + c.dy * c.lo,
            q.x + c.x + c.dx * c.hi,
            q.y + c.y + c.dy * c.hi,
            3,
            "#ff3b3b",
          );
      }
      g.restore();
      if (q.phase === "cut") {
        bar(q.left / SEN_SECONDS);
        lab(
          (Math.ceil(q.left * 10) / 10).toFixed(1) + "秒",
          66,
          102,
          "20" + F1,
        );
        lab(q.lines.length + "回", W / 2, 104, "44" + F1);
      }
    } else {
      serveCabbage(q);
    }
    return;
  }
  if (q.done) {
    lab(
      q.n + UNIT[mode],
      W / 2,
      H * 0.3,
      "84" + F1,
      q.place === 1 && q.n ? "#ffd84d" : "#fff",
      12,
    );
    lab("会心 " + q.good + "回", W / 2, H * 0.3 + 36, "700 17px " + F2);
    return;
  }
  for (let i = 0; i < 3; i++) {
    g.fillStyle = "#0c0b10";
    g.beginPath();
    g.arc(26 + i * 30, 46, 13, 0, TAU);
    g.fill();
    g.fillStyle = i < life ? "#ffd84d" : "#4a4356";
    g.beginPath();
    g.arc(26 + i * 30, 46, 9, 0, TAU);
    g.fill();
  }
  if (q.phase !== "next") lab(q.n + UNIT[mode], W / 2, 104, "800 37px " + F2);
  if (q.phase === "go" || q.phase === "miss") {
    g.save();
    feedback.view(g, S);
    g.drawImage(q.o.tex[0], q.x, q.y, q.o.w, q.o.h);
    if (q.holes) {
      g.save();
      g.translate(q.x, q.y);
      holes(g, q, q.o.hull);
      g.restore();
    }
    if (mode === "spot") drawGuide(q);
    g.restore();
    if (q.phase === "go") bar(1 - q.t / q.lim);
  } else if (q.phase === "cut") {
    g.save();
    feedback.view(g, S);
    for (const b of q.bits) draw(b);
    g.restore();
  }
}
function bombHit(q) {
  if (grace > 0) return;
  grace = 0.7;
  q0.splice(q0.indexOf(q), 1);
  recycle(q);
  life--;
  crack(clamp(q.x, W * 0.2, W * 0.8), q.y);
  combo = 0;
  boomSnd(0.8);
  flash = calm ? 0 : 0.18;
  feedback.emit("explosion");
  fire(q.x, q.y, 1);
  for (const o of q0)
    if (!o.bomb && !risky(o)) {
      const e = hyp(o.x - q.x, o.y - q.y) || 1;
      o.vx += ((o.x - q.x) / e) * 260;
      o.vy += ((o.y - q.y) / e) * 220;
    }
  stroke = null;
  if (life <= 0) finish();
  else say("", "ドクロは斬るな", 1.1);
}
