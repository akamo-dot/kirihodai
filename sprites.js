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
    c = mk((x1 - x0 + 1) * k, (y1 - y0 + 1) * k),
    b = c.getContext("2d");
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
  if (edge === true && !inn && o.tex[1]) {
    const w = clamp(Math.sqrt(area(p)) * 0.1, 1.6, 6.5),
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
      b.save();
      b.beginPath();
      b.moveTo(a[0], a[1]);
      b.lineTo(d[0], d[1]);
      b.lineTo(d[0] + nx * w, d[1] + ny * w);
      b.lineTo(a[0] + nx * w, a[1] + ny * w);
      b.clip();
      b.drawImage(o.tex[1], 0, 0, o.w, o.h);
      b.fillStyle = "#ffffff38";
      b.fillRect(x0, y0, x1 - x0 + 2, y1 - y0 + 2);
      b.restore();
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
  return { c, x0, y0, k };
}

/* 絵は種類ごとに一度だけ描いて使い回す */
const cache = {};
function texOf(t, w, h, p) {
  const k = [t, w | 0, h | 0, p].join();
  return (cache[k] ||= [0, 1].map((n) => {
    const c = mk(w * S * dpr, h * S * dpr),
      b = c.getContext("2d");
    b.scale(S * dpr, S * dpr);
    ART[t](b, w, h, !!n, PAL[p]);
    return c;
  }));
}
