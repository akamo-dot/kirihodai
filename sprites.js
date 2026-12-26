"use strict";
/* 表の絵のまま、斬り口に沿ってだけ中身を見せる */
const hullDist = (h, x, y) => {
  let m = 1e9;
  for (let i = 0; i < h.length; i++) {
    const a = h[i],
      b = h[(i + 1) % h.length],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      u = clamp(
        ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1),
        0,
        1,
      );
    m = Math.min(m, hyp(x - a[0] - dx * u, y - a[1] - dy * u));
  }
  return m;
};
// 破片を共有シートの空き矩形に詰める。両側が空けば親の矩形へ戻す。
const sheets = [];
function reserve(node, w, h) {
  if (node.busy || node.w < w || node.h < h) return null;
  if (node.a) return reserve(node.a, w, h) || reserve(node.b, w, h);
  const dw = node.w - w,
    dh = node.h - h;
  if (dw < 8 && dh < 8) {
    node.busy = true;
    return node;
  }
  const vertical = dw > dh;
  const { x, y, c } = node;
  node.a = {
    x,
    y,
    c,
    parent: node,
    w: vertical ? w : node.w,
    h: vertical ? node.h : h,
  };
  node.b = {
    x: x + (vertical ? w : 0),
    y: y + (vertical ? 0 : h),
    c,
    parent: node,
    w: vertical ? dw : node.w,
    h: vertical ? node.h : dh,
  };
  return reserve(node.a, w, h);
}
function slot(w, h) {
  for (const sheet of sheets) {
    const r = reserve(sheet, w, h);
    if (r) return r;
  }
  const size = Math.max(1024, w, h);
  const sheet = { x: 0, y: 0, w: size, h: size, c: mk(size, size) };
  sheets.push(sheet);
  return reserve(sheet, w, h);
}
function release(s) {
  if (!s?.tile) return;
  let a = s.tile;
  s.tile = null;
  a.busy = false;
  while (a.parent) {
    const p = a.parent;
    if (p.a.busy || p.b.busy || p.a.a || p.b.a) return;
    p.a = p.b = null;
    a = p;
  }
  if (sheets.length > 2) {
    sheets.splice(sheets.indexOf(a), 1);
    a.c.width = 1;
  }
}
function recycle(q) {
  release(q.spr);
  release(q.inn);
  q.glow = null;
}
// 輪郭の透明な隙間で切り口を区切り、樹脂の壁と空洞を描く。
function shellSection(g, o, a, d, nx, ny, L) {
  g.save();
  g.translate(a[0], a[1]);
  g.transform((d[0] - a[0]) / L, (d[1] - a[1]) / L, nx, ny, 0, 0);
  g.globalCompositeOperation = "source-atop";
  let start = -1;
  for (let i = 0; i <= Math.ceil(L); i++) {
    const x = a[0] + ((d[0] - a[0]) * i) / L + nx * 1.4,
      y = a[1] + ((d[1] - a[1]) * i) / L + ny * 1.4;
    if (i < L && opaque(o, x, y)) {
      if (start < 0) start = i;
      continue;
    }
    if (start < 0) continue;
    const length = i - start,
      depth = clamp(length * 0.19, 3, 15);
    if (length > 3) {
      g.beginPath();
      g.moveTo(start, 0);
      g.lineTo(i, 0);
      g.bezierCurveTo(i - 1, depth * 1.26, start + 1, depth * 1.26, start, 0);
      const shade = g.createLinearGradient(0, 0, 0, depth);
      shade.addColorStop(0, "#74869a");
      shade.addColorStop(0.24, "#283647");
      shade.addColorStop(0.68, "#111722");
      shade.addColorStop(1, "#526273");
      g.fillStyle = shade;
      g.fill();
      g.lineWidth = 2.2;
      g.strokeStyle = "#f6fcff";
      g.stroke();
    }
    start = -1;
  }
  g.restore();
}
function sprite(o, p, inn, edge) {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const q of p) {
    x0 = Math.min(x0, q[0]);
    y0 = Math.min(y0, q[1]);
    x1 = Math.max(x1, q[0]);
    y1 = Math.max(y1, q[1]);
  }
  x0 -= 1;
  y0 -= 1;
  const k = S * dpr,
    w = Math.ceil((x1 - x0 + 1) * k),
    h = Math.ceil((y1 - y0 + 1) * k),
    tile = slot(w + 4, h + 4),
    c = tile.c,
    sx = tile.x + 2,
    sy = tile.y + 2,
    b = c.getContext("2d");
  b.save();
  b.clearRect(sx - 2, sy - 2, w + 4, h + 4);
  b.translate(sx, sy);
  b.beginPath();
  b.rect(0, 0, w, h);
  b.clip();
  b.scale(k, k);
  b.translate(-x0, -y0);
  const path = () => {
    b.beginPath();
    p.forEach((q, i) => (i ? b.lineTo(q[0], q[1]) : b.moveTo(q[0], q[1])));
    b.closePath();
  };
  path();
  b.save();
  b.clip();
  b.drawImage(o.tex[inn && o.tex[1] ? 1 : 0], 0, 0, o.w, o.h);
  if ((edge === true || (edge === 2 && o.photo)) && !inn && o.tex[1]) {
    const w = clamp(
        Math.sqrt(area(p)) * (edge === 2 ? 0.18 : 0.1),
        2,
        edge === 2 ? 9 : 6,
      ),
      C = cen(p),
      l = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        d = p[(i + 1) % p.length],
        L = hyp(d[0] - a[0], d[1] - a[1]);
      if (L > 4 && hullDist(o.hull, (a[0] + d[0]) / 2, (a[1] + d[1]) / 2) > 0.8)
        l.push([L, a, d]);
    }
    l.sort((a, b) => b[0] - a[0]);
    for (const [L, a, d] of l.slice(0, 4)) {
      let nx = -(d[1] - a[1]) / L,
        ny = (d[0] - a[0]) / L;
      if ((C[0] - a[0]) * nx + (C[1] - a[1]) * ny < 0) {
        nx = -nx;
        ny = -ny;
      }
      if (o.t === "doll") {
        shellSection(b, o, a, d, nx, ny, L);
        continue;
      }
      b.save();
      b.beginPath();
      b.moveTo(a[0], a[1]);
      b.lineTo(d[0], d[1]);
      b.lineTo(d[0] + nx * w, d[1] + ny * w);
      b.lineTo(a[0] + nx * w, a[1] + ny * w);
      b.clip();
      if (o.photo) b.globalCompositeOperation = "source-atop";
      b.drawImage(o.tex[1], 0, 0, o.w, o.h);
      b.fillStyle = "#ffffff38";
      b.fillRect(x0, y0, x1 - x0 + 2, y1 - y0 + 2);
      b.restore();
      if (o.photo) b.globalCompositeOperation = "source-atop";
      b.strokeStyle = "#16121f40";
      b.lineWidth = 1.2;
      b.beginPath();
      b.moveTo(a[0] + nx * w, a[1] + ny * w);
      b.lineTo(d[0] + nx * w, d[1] + ny * w);
      b.stroke();
    }
  }
  b.restore();
  if (edge) {
    path();
    b.globalCompositeOperation = "source-atop";
    b.strokeStyle = "#ffffffa0";
    b.lineWidth = 1.4;
    b.stroke();
  }
  b.restore();
  return { c, x0, y0, k, tile, sx, sy, w, h };
}

/* 絵は種類ごとに一度だけ描いて使い回す */
function texOf(t, w, h, p = 0) {
  if (t === "bldg" && p) {
    const photo = photos.get(t);
    photo.colors ??= [];
    if (!photo.colors[p]) {
      const [front, back] = photo.tex;
      const surface = mk(front.naturalWidth, front.naturalHeight);
      const ctx = surface.getContext("2d");
      ctx.drawImage(front, 0, 0);
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = ["", "#ff9d473f", "#32bfbf40", "#8956d344"][p];
      ctx.fillRect(0, 0, surface.width, surface.height);
      photo.colors[p] = [surface, back];
    }
    return photo.colors[p];
  }
  return photos.get(t).tex;
}
