"use strict";
function cylinder({
  R,
  TOP,
  GY,
  H,
  S,
  dpr,
  images,
  population = () => 1,
  withStand = false,
}) {
  const eye = 0.5,
    open = 0.42;
  let face;
  /* ---------- 計算の芯 ----------
 巻藁は半径Rの筒。刃の通った面を y = y0 + a*x + b*z と置く（xは右、yは下、zは手前）。
   a … 指の傾き   b … 面がこちらへどれだけ開いて見えるか
 1つの破片は「筒を、何枚かの面で上下から削った残り」。
   T … この面より下だけが残る（上側を斬られた面）   B … この面より上だけが残る
 斬るたびに面を1枚足すだけなので、斬り口をまたいで何度でも斬れる */
  const eyeY = () => TOP + (GY - TOP) * eye,
    at = (p, x, z) => p.y + p.a * x + p.b * z,
    zf = (x) => Math.sqrt(Math.max(0, R * R - x * x));
  const plane = (y, a, k = 1) => ({
    y,
    a,
    b: clamp(
      ((y - eyeY()) / (H * 0.92)) * k + open * Math.abs(a),
      -0.55,
      Math.max(0.6, open * Math.abs(a)),
    ),
  });
  /* 多角形を ax+by+c>=0 の側だけ残す */
  function half(P, a, b, c) {
    const O = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        q = P[(i + 1) % P.length],
        u = a * p[0] + b * p[1] + c,
        v = a * q[0] + b * q[1] + c;
      if (u >= 0) O.push(p);
      if (u >= 0 !== v >= 0) {
        const t = u / (u - v);
        O.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return O;
  }
  /* 真ん中で割った形。ぶつかりの計算と、指が当たったかの判定に使う */
  function shape(T, B) {
    let P = [
      [-R, -999],
      [R, -999],
      [R, 1999],
      [-R, 1999],
    ];
    for (const p of T) P = half(P, -p.a, 1, -p.y);
    for (const p of B) P = half(P, p.a, -1, p.y);
    return P;
  }
  /* 面pの上で、実際に残っている斬り口の範囲（xとz） */
  let DISC = [];
  function faceOf(p, T, B, top) {
    let P = DISC;
    for (const q of T)
      if (q !== p && P.length) P = half(P, p.a - q.a, p.b - q.b, p.y - q.y);
    for (const q of B)
      if (q !== p && P.length) P = half(P, q.a - p.a, q.b - p.b, q.y - p.y);
    return P;
  }

  const N = withStand ? 128 : 64;
  let unit, baseSkin, stand;
  function bitmap(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.ceil(w * unit);
    c.height = Math.ceil(h * unit);
    const ctx = c.getContext("2d");
    ctx.scale(unit, unit);
    return [c, ctx];
  }
  function art() {
    unit = Math.min(2.5, dpr * S * 1.15);
    const [c, b] = bitmap(2 * R, GY - TOP + 2 * R + 4);
    b.translate(R, R + 2 - TOP);
    wrap(b, 0, TOP - R - 2, GY + R + 2);
    baseSkin = c;
    if (images.preview) face = images.preview;
    else {
      face = images.preview = document.createElement("canvas");
      face.width = face.height = 384;
      const f = face.getContext("2d");
      f.imageSmoothingQuality = "high";
      f.drawImage(images.face, 0, 0, 384, 384);
    }
    if (withStand) stand = desk();
  }
  // 初回に縄と織り目を投影した画像から、倒れた分の高さだけを補正する。
  function tiltSkin(b, tip, lo, hi) {
    const n = population() > 18 ? 24 : 72;
    for (let j = 0; j < n; j++) {
      const x = -R * Math.cos((Math.PI * j) / n),
        x2 = -R * Math.cos((Math.PI * (j + 1)) / n);
      const dz = zf((x + x2) * 0.5) * tip;
      const left = x + R,
        w = Math.min(x2 - x + 0.82 / unit, 2 * R - left);
      const sy = Math.max(0, lo + dz - TOP + R + 2),
        h = Math.min(hi - lo, baseSkin.height / unit - sy);
      if (h > 0)
        b.drawImage(
          baseSkin,
          left * unit,
          sy * unit,
          w * unit,
          h * unit,
          x,
          sy + TOP - R - 2 - dz,
          w,
          h,
        );
    }
  }
  function wrap(ctx, tip, lo, hi) {
    const L = GY - TOP;
    for (let i = 0; i < N; i++) {
      const u = i / N,
        v = (i + 1) / N,
        x = -R * Math.cos(Math.PI * u),
        end = -R * Math.cos(Math.PI * v),
        z = zf(-R * Math.cos((Math.PI * (u + v)) / 2));
      const project = (y) => y + z * ((y - eyeY()) / (H * 0.92) - tip);
      const y0 = project(TOP),
        y1 = project(GY),
        scale = (y1 - y0) / L;
      const from = Math.max(lo, y0) - 1,
        to = Math.min(hi, y1) + 1;
      if (to <= from) continue;
      const a = Math.max(y0, from),
        b = Math.min(y1, to);
      ctx.drawImage(
        images.skin,
        u * 512,
        ((a - y0) / scale / L) * 1536,
        512 / N,
        ((b - a) / scale / L) * 1536,
        x,
        a,
        end - x + 1 / unit,
        b - a,
      );
      if (lo < y0 + 1)
        ctx.drawImage(
          images.skin,
          u * 512,
          0,
          512 / N,
          1,
          x,
          lo,
          end - x + 1 / unit,
          y0 - lo + 1,
        );
      if (hi > y1 - 1)
        ctx.drawImage(
          images.skin,
          u * 512,
          1535,
          512 / N,
          1,
          x,
          y1 - 1,
          end - x + 1 / unit,
          hi - y1 + 1,
        );
    }
  }
  function desk() {
    const [c, b] = bitmap(210, 100);
    let seed = 5551;
    const rng = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
    const grad = (y, h, colors) => {
      let m = b.createLinearGradient(0, y, 0, y + h);
      colors.forEach((v, i) => m.addColorStop(i / (colors.length - 1), v));
      return m;
    };
    b.fillStyle = "#0403039a";
    b.beginPath();
    b.ellipse(106, 74, 101, 17, 0, 0, TAU);
    b.fill();
    b.beginPath();
    b.roundRect(12, 50, 186, 29, 6);
    b.fillStyle = grad(50, 29, [
      "#24170f",
      "#815231",
      "#58351d",
      "#3d2519",
      "#211512",
    ]);
    b.fill();
    b.beginPath();
    b.moveTo(12, 53);
    b.lineTo(31, 28);
    b.lineTo(179, 28);
    b.lineTo(198, 53);
    b.lineTo(195, 61);
    b.lineTo(15, 61);
    b.closePath();
    b.fillStyle = grad(28, 33, ["#694223", "#aa7450", "#875531", "#be8a58"]);
    b.fill();
    function line(x, y, u, v, w, col) {
      b.beginPath();
      b.strokeStyle = col;
      b.lineWidth = w;
      b.moveTo(x, y);
      b.lineTo(u, v);
      b.stroke();
    }
    for (let i = 0; i < 550; i++) {
      const y = 29 + 48 * rng(),
        m = Math.max(14, 51 - y * 0.74),
        x = m + (182 - m) * rng();
      line(
        x,
        y,
        Math.min(210 - m, x + rng() * 69),
        y + rng() - 0.5,
        rng() * 0.9,
        rng() < 0.55 ? "#160b054a" : "#f9c98c33",
      );
    }
    for (let i = 0; i < 23; i++) {
      const x = 32 + 145 * rng(),
        y = 32 + 27 * rng();
      b.beginPath();
      b.fillStyle = "#331c1438";
      b.ellipse(x, y, rng() * 15, rng() * 3, 0, 0, TAU);
      b.fill();
    }
    for (let i = 0; i < 18; i++) {
      let x = 30 + rng() * 137,
        y = 37 + rng() * 21,
        dx = (rng() - 0.5) * 45;
      line(x, y, x + dx, y - 7, 1, "#371d10aa");
      line(x, y + 0.7, x + dx, y - 6.3, 0.44, "#eed393ab");
    }
    b.fillStyle = "#22170fa1";
    b.beginPath();
    b.ellipse(105, 47, R + 10, 13, 0, 0, TAU);
    b.fill();
    b.fillStyle = grad(0, 52, ["#cfab76", "#7b5534", "#462818"]);
    b.fillRect(99, 0, 12, 48);
    return c;
  }
  function outline(points) {
    const path = new Path2D();
    for (const [x, y] of points) path.lineTo(x, y);
    path.closePath();
    return path;
  }
  // 前縁と断面で同じ円周の分割数を使う。
  function bake(q) {
    const sh = (p) => ({ y: p.y, a: p.a, b: p.b - q.tip }),
      T = q.T.map(sh),
      B = q.B.map(sh);
    let upper = [],
      lower = [],
      faces = [],
      lo = GY + 200,
      hi = -100;
    function bound(y) {
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
    for (let i = 0; i <= N; i++) {
      const x = -R * Math.cos((Math.PI * i) / N),
        z = zf(x);
      let t = -Infinity,
        b = Infinity;
      for (const p of T) t = Math.max(t, at(p, x, z));
      for (const p of B) b = Math.min(b, at(p, x, z));
      if (b >= t) {
        upper.push([x, t]);
        lower.push([x, b]);
        bound(t);
        bound(b);
      }
    }
    for (const [planes, sign] of [
      [T, 1],
      [B, -1],
    ])
      for (const p of planes) {
        if (p.b * sign < 0.004) continue;
        const P = faceOf(p, T, B);
        if (P.length < 3) continue;
        const pts = P.map(([x, z]) => [x, at(p, x, z)]);
        for (const [, y] of pts) bound(y);
        faces.push({ p, pts, sign });
      }
    lo = Math.floor(lo) - 4;
    hi = Math.ceil(hi) + 4;
    if (hi <= lo) return null;
    let c = q.cache?.c,
      b;
    // 宙にある破片は通常の獲物と同じ描画シートに収める。
    let tile, sx, sy, w, h;
    if (!withStand) {
      w = Math.ceil((2 * R + 8) * unit);
      h = Math.ceil((hi - lo + 3) * unit);
      tile = slot(w + 4, h + 4);
      sx = tile.x + 2;
      sy = tile.y + 2;
      c = tile.c;
      b = c.getContext("2d");
      b.save();
      b.clearRect(tile.x, tile.y, w + 4, h + 4);
      b.translate(sx, sy);
      b.beginPath();
      b.rect(0, 0, w, h);
      b.clip();
      b.scale(unit, unit);
    } else if (!c || c.height < Math.ceil((hi - lo) * unit)) {
      [c, b] = bitmap(2 * R + 8, hi - lo + 3);
    } else {
      b = c.getContext("2d");
      b.resetTransform();
      b.clearRect(0, 0, c.width, c.height);
      b.scale(unit, unit);
    }
    b.translate(R + 4, -lo);
    const side = outline(upper.concat(lower.reverse()));
    if (upper.length > 1) {
      b.save();
      b.clip(side);
      if (!q.tip)
        b.drawImage(
          baseSkin,
          -R,
          TOP - R - 2,
          baseSkin.width / unit,
          baseSkin.height / unit,
        );
      else tiltSkin(b, q.tip, lo, hi);
      b.strokeStyle = "#24180899";
      b.lineWidth = 2.5;
      b.stroke(side);
      b.restore();
    }
    for (const { p, pts, sign } of faces) {
      const path = outline(pts),
        u = clamp((Math.abs(p.a) - 3) / 2, 0, 1),
        mix = u * u * (3 - 2 * u);
      b.save();
      b.clip(path);
      if (mix < 1) {
        b.save();
        b.transform(1, p.a, 0, p.b, 0, p.y);
        b.drawImage(face, -R, -R, R * 2, R * 2);
        b.restore();
      }
      if (mix > 0) {
        b.save();
        b.globalAlpha = mix;
        // 長い割れ目では横が奥行きz、縦がい草の高さy。
        b.transform(-p.b / p.a, 0, 1 / p.a, 1, -p.y / p.a, 0);
        b.drawImage(images.long, -R, TOP - R, R * 2, GY - TOP + 2 * R);
        b.restore();
      }
      b.fillStyle = sign > 0 ? "#8ba3750c" : "#38250c32";
      b.fillRect(-R, lo, R * 2, hi - lo);
      b.restore();
      // 斬り口の細い影と、向きの異なる短い毛羽
      b.lineJoin = "round";
      b.lineWidth = 0.62;
      b.strokeStyle = "#5b4927b0";
      b.stroke(path);
      b.strokeStyle = "#dac18db3";
      b.lineWidth = 0.47;
      b.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = pts[i],
          [x2, y2] = pts[(i + 1) % pts.length],
          n = Math.ceil(hyp(x - x2, y - y2) / 2.3);
        for (let j = 0; j < n; j++) {
          const k = i * 41 + j * 77;
          if (k % 3 === 0) continue;
          const t = (j + 0.5) / n,
            X = x + (x2 - x) * t,
            Y = y + (y2 - y) * t;
          b.moveTo(X, Y);
          b.lineTo(X + Math.sin(k) * 1.27, Y + Math.cos(3 * k) * 1.32);
        }
      }
      b.stroke();
    }
    if (tile) b.restore();
    return { c, lo, tip: q.tip, side, tile, sx, sy, w, h };
  }
  function solid(q, g) {
    if (
      !q.cache ||
      Math.abs(q.cache.tip - q.tip) * R * unit >
        (population() > 18 ? 1.7 : 0.46)
    )
      q.cache = bake(q);
    const a = q.cache;
    if (!a) return;
    const { lo, c, side } = a,
      w = c.width / unit,
      h = c.height / unit;
    g.drawImage(c, -R - 4, lo, w, h);
    shade(g, q.r, side);
  }
  function shade(g, angle, side) {
    // 左上の光源を筒の横軸へ投影する。回転しても光源は動かさない。
    const x = Math.cos(angle) + Math.sin(angle),
      k = clamp(0.5 - 0.17 * x, 0.23, 0.77);
    const light = g.createLinearGradient(-R, 0, R, 0);
    for (const [v, col] of [
      [0, "#201809a8"],
      [k * 0.45, "#231e112a"],
      [k, "#fff5c544"],
      [k + (1 - k) * 0.44, "#2c220c16"],
      [1, "#140f05b3"],
    ])
      light.addColorStop(v, col);
    g.fillStyle = light;
    g.fill(side);
  }

  for (let i = 0; i < N * 2; i++)
    DISC.push([
      R * Math.cos((i / (N * 2)) * TAU),
      R * Math.sin((i / (N * 2)) * TAU),
    ]);

  art();
  return {
    at,
    zf,
    plane,
    shape,
    faceOf,
    eyeY,
    solid,
    stand,
    bake,
    shade,
    unit,
  };
}

// 通常モードでは断面の形だけを共用し、移動と跳ね返りは通常の破片と同じにする。
function fallingTube(o) {
  const R = o.w / 2,
    ctx = cylinder({ R, TOP: 0, GY: o.h, H, S, dpr, images: o.photo.images });
  const initial = { T: [ctx.plane(0, 0)], B: [ctx.plane(o.h, 0)] };
  function divide(q, a, b) {
    const dx = b[0] - a[0],
      slope = clamp((b[1] - a[1]) / (Math.abs(dx) < 0.01 ? 0.01 : dx), -14, 14);
    const mid = (a[1] + b[1]) / 2 - slope * ((a[0] + b[0]) / 2 - R);
    const p = ctx.plane(mid, slope, Math.max(0, Math.cos(q.r)));
    if (Math.abs(slope) < 3)
      p.b = clamp(
        (q.y - H * 0.5) / (H * 0.92) + 0.42 * Math.abs(slope),
        -0.55,
        Math.max(0.6, 0.42 * Math.abs(slope)),
      );
    const { T, B } = q.planes,
      top = { T, B: [...B, p] },
      bottom = { T: [...T, p], B };
    return dx >= 0 ? [bottom, top] : [top, bottom];
  }
  function sprite(planes) {
    const q = ctx.bake({ ...planes, tip: 0 });
    if (!q) return null;
    const { c, lo, side, tile, sx, sy, w, h } = q;
    return {
      c,
      x0: -4,
      y0: lo,
      k: ctx.unit,
      tile,
      w,
      h,
      sx,
      sy,
      side,
    };
  }
  return { initial, divide, sprite, shade: ctx.shade };
}
