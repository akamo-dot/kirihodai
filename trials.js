"use strict";
const JOINT = [
  [0.5, 0.1],
  [0.24, 0.27],
  [0.76, 0.27],
  [0.5, 0.34],
  [0.13, 0.42],
  [0.87, 0.42],
  [0.5, 0.5],
  [0.08, 0.57],
  [0.92, 0.57],
  [0.38, 0.6],
  [0.62, 0.6],
  [0.34, 0.77],
  [0.66, 0.77],
  [0.3, 0.94],
  [0.7, 0.94],
];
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
  say("構え", "「斬れ！」が出たら斬る", 1.1);
}
function foul() {
  Z.phase = "foul";
  Z.t = 0;
  nz("lowpass", 500, 80, 1, 0.3, 0.9, 0, false, 0.003, true);
  buzz([60, 40, 60]);
  shake = 8;
  say("早い！", "合図の前に触れた");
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
  const q = Z,
    L = hyp(b[0] - a[0], b[1] - a[1]),
    dx = (b[0] - a[0]) / L,
    dy = (b[1] - a[1]) / L,
    [A, B] = split(q.o.hull, a[0] - q.x, a[1] - q.y, -dy, dx);
  q.phase = "cut";
  q.t = 0;
  stroke = null;
  marks.push({
    x: (a[0] + b[0]) / 2,
    y: (a[1] + b[1]) / 2,
    dx,
    dy,
    l: L * 0.5 + 70,
    t: 0,
  });
  kind = 0;
  slash(9, "straw");
  flash = calm ? 0 : 0.7;
  shake = 14;
  buzz(30);
  say("", "");
  const s = dy >= 0 ? 1 : -1;
  q.bits = [A, B]
    .filter((p) => p.length > 2)
    .map((p) => {
      const c = cen(p);
      return {
        p,
        c,
        x: q.x + c[0],
        y: q.y + c[1],
        r: 0,
        z: 1,
        spr: sprite(q.o, p, false, true),
        vx: 0,
        vy: 0,
      };
    })
    .sort((m, n) => m.y - n.y);
  q.dir = [dx * s, Math.max(0.12, dy * s)];
  for (let i = 0; i < 34; i++) {
    const k = rnd(0, L);
    fx.push({
      x: a[0] + dx * k,
      y: a[1] + dy * k,
      vx: dx * rnd(40, 420) + rnd(-90, 90),
      vy: dy * rnd(40, 420) - rnd(0, 190),
      g: 700,
      l: rnd(0.4, 1),
      r: rnd(1.2, 3.6),
      c: q.o.juice[i % 2],
    });
  }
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
    $("end").hidden = false;
    $("send").hidden = true;
  } else if (q.phase === "cut") {
    const u = q.bits[0];
    if (q.t > 0.34 && !u.fall) {
      if (!q.slid) {
        q.slid = true;
        spark = 1;
        click();
        scrape(0.4);
      }
      const k = (q.t - 0.34) / 0.5;
      const m = 62 * k * k;
      u.x = q.x + u.c[0] + q.dir[0] * m;
      u.y = q.y + u.c[1] + q.dir[1] * m;
      if (k >= 1) {
        u.fall = true;
        u.vx = q.dir[0] * 230;
        u.vy = q.dir[1] * 170;
        u.w = q.dir[0] * 2.6;
      }
    }
    if (u.fall && !u.rest) {
      u.vy += 1300 * dt;
      u.x += u.vx * dt;
      u.y += u.vy * dt;
      u.r += u.w * dt;
      if (u.y > GY - 30) {
        u.y = GY - 30;
        u.rest = true;
        thud(1);
        shake = 14;
        buzz(40);
        for (let i = 0; i < 9; i++) {
          const l = rnd(0.5, 1);
          fx.push({
            puff: 1,
            dust: 1,
            x: u.x + rnd(-50, 50),
            y: GY,
            vx: rnd(-160, 160),
            vy: rnd(-60, 0),
            r: rnd(8, 16),
            gr: 30,
            l,
            m: l,
          });
        }
      }
    }
    if (q.t > 1.5 && !q.done) {
      q.done = true;
      q.best = !ranks.setsuna.length || q.ms < ranks.setsuna[0].v;
      ending(q.ms);
    }
  }
}
function drawDuel() {
  const q = Z,
    F = 'px "Yuji Boku","Hiragino Mincho ProN",serif',
    bx = q.x + q.o.w / 2;
  g.fillStyle = "#3a2a1a";
  g.fillRect(bx - 9, q.y + q.o.h - 4, 18, 40);
  g.fillStyle = "#5a4128";
  g.fillRect(bx - 62, GY - 13, 124, 13);
  g.fillStyle = "#7b5a34";
  g.fillRect(bx - 62, GY - 13, 124, 4);
  if (q.bits) for (const b of [...q.bits].reverse()) draw(b);
  else g.drawImage(q.o.tex[0], q.x, q.y, q.o.w, q.o.h);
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
    g.strokeText("斬れ！", W / 2 + W * 0.05, H * 0.4);
    g.fillStyle = "#fff";
    g.fillText("斬れ！", W / 2 + W * 0.05, H * 0.4);
    if (!q.shown) {
      q.shown = performance.now();
      if (!recording("cue")) {
        nz("bandpass", 2100, 1900, 9, 0.07, 2.4, 0, true, 0.001);
        nz("bandpass", 3900, 3600, 7, 0.04, 1.4, 0, false, 0.001);
        nz("lowpass", 900, 120, 1, 0.09, 1, 0, false, 0.001, true);
      }
      buzz(25);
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
function trial() {
  life = 1;
  if (mode === "sen") {
    const d = Math.min(W * 0.8, H * 0.46),
      o = tobj("cabbage", d, d * 0.94, ["#d8efae", "#8cc95c"]);
    X = {
      o,
      x: (W - d) / 2,
      y: H * 0.5 - d * 0.47,
      lines: [],
      left: 15,
      fouls: 0,
      phase: "cut",
      t: 0,
      go: false,
      bad: null,
    };
    say("千切り", "端から薄く。同じ所を二度切るな", 1.6);
  } else {
    X = { n: 0, phase: "next", t: 0.3, good: 0 };
    say(
      mode === "spot" ? "指定斬り" : "急所斬り",
      mode === "spot" ? "光る帯の中を、ひと太刀で" : "一から順に、ひと筆で貫く",
      1.5,
    );
  }
}
const SPOTS = [
  ["melon", 1, ["#ff4b55", "#ff8a8c"]],
  ["apple", 0.97, ["#fff6cf", "#ff5a45"]],
  ["tv", 1.18, ["#ffd84d", "#4fc7d9"]],
  ["rock", 1.12, ["#ff7a1f", "#ffd84d"]],
  ["bldg", 0.6, ["#d9cbb8", "#9fdcf0"]],
  ["alien", 0.95, ["#7dff9a", "#8f72dc"]],
];
function nextTarget() {
  const q = X;
  for (const b of q.bits || []) recycle(b);
  q.t = 0;
  q.phase = "go";
  q.bits = null;
  q.hit = null;
  stroke = null;
  if (mode === "spot") {
    const [k, a, j] = SPOTS[q.n % 6],
      s = Math.min(W * 0.66, H * 0.38),
      w = a > 1 ? s : s * a,
      h = a > 1 ? s / a : s;
    q.o = tobj(k, w, h, j, q.n % 4);
    q.x = (W - w) / 2;
    q.y = H * 0.5 - h / 2;
    q.hw = Math.max(3.2, 32 * 0.87 ** q.n);
    const m = q.n < 2 ? 0.25 : 1.15,
      b = rnd(-m, m);
    q.dx = Math.cos(b);
    q.dy = Math.sin(b);
    const e = rnd(-0.13, 0.13) * Math.min(w, h);
    q.cx = w / 2 - q.dy * e;
    q.cy = h / 2 + q.dx * e;
    q.lim = Math.max(1.7, 4.2 - q.n * 0.12);
  } else {
    const h = Math.min(H * 0.54, W * 0.8 * 1.75),
      w = h / 1.75;
    q.o = tobj("doll", w, h, ["#dba964", "#7d5226"]);
    q.x = (W - w) / 2;
    q.y = GY - h - 8;
    const k = Math.min(6, 2 + Math.floor(q.n / 3)),
      l = [];
    let g0 = 0;
    while (l.length < k && g0++ < 200) {
      const c = JOINT[(Math.random() * JOINT.length) | 0],
        p = [c[0] * w, c[1] * h];
      if (l.every((a) => hyp(a.p[0] - p[0], a.p[1] - p[1]) > h * 0.17))
        l.push({ p, d: 99, ok: false });
    }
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
  shake = 14;
  buzz([60, 30, 60]);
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
  q.n++;
  q.phase = "cut";
  q.t = 0;
  stroke = null;
  shake = 12;
  flash = calm ? 0 : best ? 0.6 : 0.3;
  buzz(best ? [20, 30, 60] : 20);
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
function senCut(a, b) {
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
      shake = 9;
      buzz([40, 30, 40]);
      say("二度切り", "10点引き", 0.6);
      return;
    }
  }
  q.lines.push(n);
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
  shake = Math.max(shake, 2.5);
  buzz(8);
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
  const q = X,
    l = q.lines,
    n = l.length,
    D = q.o.w;
  q.phase = "beat";
  q.t = 0;
  stroke = null;
  spark = 1;
  click();
  buzz(24);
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
  const c = Math.cos(m),
    d = Math.sin(m);
  q.bits = chop(q.o, q.x, q.y, l, false)
    .map((b) => {
      b.k = (b.x - q.x - D / 2) * nx + (b.y - q.y - q.o.h / 2) * ny;
      return b;
    })
    .sort((a, b) => a.k - b.k);
  q.nx = nx;
  q.ny = ny;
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
      const f = e.map((k) =>
          Math.abs((ax + dx * k - q.cx) * -q.dy + (ay + dy * k - q.cy) * q.dx),
        ),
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
      slash(6);
      if (w <= q.hw) {
        const c = { x: ax, y: ay, dx, dy };
        q.bits = chop(q.o, q.x, q.y, [c], false);
        for (const b of q.bits) {
          const v = (b.c[0] - ax) * -dy + (b.c[1] - ay) * dx > 0 ? 1 : -1;
          b.vx = -dy * v * 170;
          b.vy = dx * v * 170 - 60;
          b.w = v * 0.9;
        }
        spray(a, [x, y]);
        hitTrial(w <= Math.max(2.6, q.hw * 0.24));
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
    slash(4, "wood");
    buzz(10);
    shake = 5;
    for (let i = 0; i < 8; i++)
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
      l: L * 0.5 + 120,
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
  rubble(0.4, 0.8);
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
      if (q.left <= 0) senEnd();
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
function drawTrial() {
  const q = X;
  if (mode === "sen") {
    g.fillStyle = "#8a5c30";
    g.beginPath();
    g.roundRect(14, q.y + q.o.h * 0.16, W - 28, q.o.h * 0.92, 16);
    g.fill();
    g.fillStyle = "#b07c44";
    g.beginPath();
    g.roundRect(14, q.y + q.o.h * 0.13, W - 28, q.o.h * 0.92, 16);
    g.fill();
    if (q.phase === "cut" || q.phase === "beat") {
      g.drawImage(q.o.tex[0], q.x, q.y, q.o.w, q.o.h);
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
      if (q.phase === "cut") {
        bar(q.left / 15);
        lab(q.lines.length + "枚", W / 2, 104, "44" + F1);
      }
    } else {
      const u = out(clamp(q.t / 0.7, 0, 1)),
        z = 1 - 0.3 * u,
        n = q.bits.length,
        G = Math.min(9, (W - 36 - q.o.w * 0.7) / Math.max(1, n - 1)) * u;
      for (let i = 0; i < n; i++) {
        const b = q.bits[i],
          k = (i - (n - 1) / 2) * G;
        g.save();
        g.translate(
          W / 2 + (b.x - W / 2) * z + q.nx * k,
          H * 0.5 + (b.y - H * 0.5) * z + q.ny * k,
        );
        g.scale(z, z);
        const s = b.spr;
        g.drawImage(
          s.c,
          s.sx,
          s.sy,
          s.w,
          s.h,
          s.x0 - b.c[0],
          s.y0 - b.c[1],
          s.w / s.k,
          s.h / s.k,
        );
        g.restore();
      }
      if (q.done) {
        lab(
          q.total + "点",
          W / 2,
          112,
          "70" + F1,
          q.place === 1 ? "#ffd84d" : "#fff",
          10,
        );
        lab(
          "平均 " + q.mm.toFixed(1) + "ミリ・" + (q.lines.length + 1) + "枚",
          W / 2,
          142,
          "700 16px " + F2,
        );
        [
          "薄さ " + q.s[0] + "/40",
          "均一 " + q.s[1] + "/40",
          "まっすぐ " + q.s[2] + "/20",
        ].forEach((a, i) =>
          lab(a, W / 2 + (i - 1) * 112, 170, "700 14px " + F2, "#fff", 5),
        );
        if (q.fouls)
          lab(
            "二度切り " + q.fouls + "回 −" + q.fouls * 10,
            W / 2,
            192,
            "700 14px " + F2,
            "#ff8a8a",
            5,
          );
      }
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
  if (q.phase !== "next") lab(q.n + UNIT[mode], W / 2, 104, "44" + F1);
  if (q.phase === "go" || q.phase === "miss") {
    const a = q.phase === "go" ? out(clamp(q.t / 0.16, 0, 1)) : 1;
    g.save();
    g.translate(W / 2, q.y + q.o.h / 2);
    g.scale(a, a);
    g.translate(-W / 2, -q.y - q.o.h / 2);
    g.drawImage(q.o.tex[0], q.x, q.y, q.o.w, q.o.h);
    if (mode === "spot") {
      const X0 = q.x + q.cx,
        Y0 = q.y + q.cy,
        L = Math.max(q.o.w, q.o.h) * 0.62 + 20;
      g.save();
      g.translate(X0, Y0);
      g.rotate(Math.atan2(q.dy, q.dx));
      g.fillStyle = "rgba(12,11,16,.5)";
      g.fillRect(-L * 1.2, -L * 2 - q.hw, 0, 0);
      g.fillStyle =
        "rgba(255,255,255," + (0.4 + (calm ? 0 : 0.12 * Math.sin(t * 9))) + ")";
      g.fillRect(-L, -q.hw, L * 2, q.hw * 2);
      g.strokeStyle = "#0c0b10";
      g.lineWidth = 4;
      g.strokeRect(-L, -q.hw, L * 2, q.hw * 2);
      g.strokeStyle = "#fff";
      g.lineWidth = 2;
      g.strokeRect(-L, -q.hw, L * 2, q.hw * 2);
      g.fillStyle = "#ffd84d";
      const m = Math.max(1.2, Math.max(2.6, q.hw * 0.24));
      g.globalAlpha = 0.85;
      g.fillRect(-L, -m, 18, m * 2);
      g.fillRect(L - 18, -m, 18, m * 2);
      g.globalAlpha = 1;
      g.fillStyle = "#251905";
      g.fillRect(-L, -2.6, L * 2, 5.2);
      g.fillStyle = "#ffdf56";
      g.fillRect(-L, -1.35, L * 2, 2.7);
      g.globalAlpha = 1;
      g.restore();
    } else {
      g.lineCap = "round";
      g.setLineDash([3, 9]);
      g.strokeStyle = "#ffffffb0";
      g.lineWidth = 3;
      g.beginPath();
      q.pts.forEach((p, i) =>
        i
          ? g.lineTo(q.x + p.p[0], q.y + p.p[1])
          : g.moveTo(q.x + p.p[0], q.y + p.p[1]),
      );
      g.stroke();
      g.setLineDash([]);
      q.pts.forEach((p, i) => {
        const x = q.x + p.p[0],
          y = q.y + p.p[1],
          on = i === q.i,
          k = on && !calm ? 1 + 0.1 * Math.sin(t * 12) : 1;
        g.fillStyle = "#0c0b10";
        g.beginPath();
        g.arc(x, y, q.rad * k + 3, 0, TAU);
        g.fill();
        g.fillStyle = p.ok ? "#5a5466" : on ? "#e8262a" : "#fff";
        g.beginPath();
        g.arc(x, y, q.rad * k, 0, TAU);
        g.fill();
        lab(
          "一二三四五六"[i],
          x,
          y + q.rad * 0.42,
          Math.round(q.rad * 1.15) + F1,
          on || p.ok ? "#fff" : "#16121f",
          0,
        );
      });
    }
    g.restore();
    if (q.phase === "go") bar(1 - q.t / q.lim);
  } else if (q.phase === "cut") for (const b of q.bits) draw(b);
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
  flash = calm ? 0 : 0.8;
  shake = 26;
  ring = 0.001;
  rx = q.x;
  ry = q.y;
  buzz([90, 30, 90]);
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
