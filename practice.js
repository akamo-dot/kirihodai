"use strict";
{
  const $ = (i) => document.getElementById(i),
    cv = $("mat"),
    context = cv.getContext("2d"),
    TAU = Math.PI * 2,
    calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const hyp = Math.hypot,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    rnd = (a, b) => a + Math.random() * (b - a);
  let active = false,
    dx0 = 0,
    dy0 = 0;
  let kind = 0,
    vw,
    vh,
    dpr,
    W,
    H,
    S,
    GY,
    CX,
    R = 46,
    TOP,
    parts = [],
    fx = [],
    mark = null,
    acc = 0,
    trail = [],
    shake = 0,
    flash = 0,
    t = 0,
    scar = null,
    duelMode = false;
  function slash(n) {
    const j = rnd(0.88, 1.14),
      big = 1 + Math.min(0.35, n * 0.02);
    /* ザ：細かい粒の連なり */
    const m = kind ? 5 : 7;
    for (let i = 0; i < m; i++)
      nz(
        "bandpass",
        (kind ? rnd(1300, 3000) : rnd(650, 2000)) * j,
        kind ? 900 : 420,
        0.9,
        rnd(0.022, 0.045),
        rnd(0.55, 0.85) * big,
        i * rnd(0.009, 0.014),
        false,
        0.0015,
        true,
      );
    /* シュ：刃が抜ける */
    nz(
      "bandpass",
      4800 * j,
      1300 * j,
      0.8,
      0.2,
      0.7 * big,
      0.045,
      false,
      0.018,
    );
    nz("bandpass", 6500, 3800, 0.9, 0.09, 0.14, 0.05, false, 0.012);
    /* 手応え */
    nz("lowpass", 620 * j, 110, 0.8, 0.085, 0.85 * big, 0, false, 0.002, true);
  }
  function click() {
    /* チャッ、カチン。響かせず、硬く短く */
    nz("bandpass", 2600, 2100, 2, 0.035, 0.4, 0, false, 0.001);
    nz("lowpass", 900, 180, 1, 0.05, 0.6, 0.0, false, 0.001, true);
    for (const [f, v, d] of [
      [2750, 1.5, 0.075],
      [4350, 1.2, 0.055],
      [6900, 0.8, 0.04],
    ])
      nz("bandpass", f, f * 0.985, 22, d, v, 0.055, true, 0.001);
    nz("highpass", 4000, 7000, 0.8, 0.018, 0.5, 0.055, false, 0.001);
    nz("lowpass", 420, 90, 1, 0.09, 0.9, 0.055, false, 0.001, true);
  }
  function scrape(d) {
    /* ズズズズ、スルスル */
    nz("bandpass", 260, 900, 0.8, d * 1.1, 0.34, 0, false, d * 0.55, true);
    nz("bandpass", 2300, 4600, 1.2, d, 0.16, 0, false, d * 0.6);
    for (let t = 0.03; t < d; t += rnd(0.022, 0.05))
      nz(
        "bandpass",
        rnd(500, 1900),
        rnd(300, 700),
        1.4,
        rnd(0.02, 0.05),
        0.1 + (0.24 * t) / d,
        t,
        false,
        0.002,
        true,
      );
  }

  let tube, stand, plane, shape, solid;
  function art() {
    tube = cylinder({
      R,
      TOP,
      GY,
      H,
      S,
      dpr,
      images: photos.get("maki").images,
      population: () => parts.length,
      withStand: true,
    });
    ({ stand, plane, shape, solid } = tube);
  }
  /* ---------- 斬る ---------- */
  const M = Matter,
    eng = M.Engine.create({ positionIterations: 10, velocityIterations: 8 });
  eng.gravity.y = 1.2;
  let count = 0,
    thud = 0,
    slow = 1;
  M.Events.on(eng, "collisionStart", (e) => {
    for (const p of e.pairs) {
      const v = hyp(
        p.bodyA.velocity.x - p.bodyB.velocity.x,
        p.bodyA.velocity.y - p.bodyB.velocity.y,
      );
      if (v > 3.5 && t - thud > 0.07) {
        thud = t;
        const k = clamp(v / 14, 0.15, 1);
        shake = Math.max(shake, 7 * k);
        nz("lowpass", 700, 60, 1, 0.28, k, 0, true, 0.002, true);
      }
    }
  });
  /* 破片の中の座標と、画面の座標の行き来。(cx,cy)＝形の重心、(x,y)＝その画面での位置 */
  const toL = (q, [x, y]) => {
    const c = Math.cos(q.r),
      s = Math.sin(q.r),
      X = x - q.x,
      Y = y - q.y;
    return [q.cx + X * c + Y * s, q.cy - X * s + Y * c];
  };
  const toG = (q, [x, y]) => {
    const c = Math.cos(q.r),
      s = Math.sin(q.r),
      X = x - q.cx,
      Y = y - q.cy;
    return [q.x + X * c - Y * s, q.y + X * s + Y * c];
  };
  function make(T, B, from, fixed) {
    const P = shape(T, B),
      c = M.Vertices.centre(P.map(([x, y]) => ({ x, y }))),
      q = {
        T,
        B,
        P,
        cx: c.x,
        cy: c.y,
        r: from ? from.r : 0,
        tip: from ? from.tip : 0,
        fixed,
        body: null,
        wait: 0,
        v: null,
        x: CX + c.x,
        y: c.y,
      };
    if (from) [q.x, q.y] = toG(from, [c.x, c.y]);
    return q;
  }
  function embody(q) {
    q.body = M.Bodies.fromVertices(
      q.x,
      q.y,
      [q.P.map(([x, y]) => ({ x, y }))],
      {
        isStatic: q.fixed,
        friction: q.fixed ? 0.5 : 0,
        frictionStatic: 0.4,
        frictionAir: 0.004,
        restitution: 0.12,
        density: 0.001,
      },
    );
    M.Body.setPosition(q.body, { x: q.x, y: q.y });
    M.Body.setAngle(q.body, q.r);
    if (!q.fixed && q.v) {
      M.Body.setVelocity(q.body, { x: q.v[0] / 60, y: q.v[1] / 60 });
      M.Body.setAngularVelocity(q.body, q.v[2] / 60);
    }
    M.Composite.add(eng.world, q.body);
  }
  const drop = (q) => {
    if (q.body) M.Composite.remove(eng.world, q.body);
    q.body = null;
  };
  function fresh() {
    M.Composite.clear(eng.world, false);
    count = 0;
    scar = null;
    const G = GY + 16;
    const w = (x, y, a, b) =>
      M.Composite.add(
        eng.world,
        M.Bodies.rectangle(x, y, a, b, { isStatic: true, friction: 0.5 }),
      );
    w(CX, G + 100, W * 4, 200);
    w(-R * 0.5 - 100, 0, 200, H * 4);
    w(W + R * 0.5 + 100, 0, 200, H * 4);
    const s = make([plane(TOP, 0)], [plane(GY, 0)], null, true);
    embody(s);
    parts = [s];
  }
  function slash2(q, A, Z) {
    const p0 = toL(q, A),
      p1 = toL(q, Z);
    let dx = p1[0] - p0[0],
      dy = p1[1] - p0[1];
    if (hyp(dx, dy) < 10) return false;
    if (Math.abs(dx) < 0.01) dx = 0.01;
    const a = clamp(dy / dx, -14, 14),
      mx = (p0[0] + p1[0]) / 2,
      y = (p0[1] + p1[1]) / 2 - a * mx;
    const p = plane(y, a, Math.max(0, Math.cos(q.r))),
      i = parts.indexOf(q),
      U = make(q.T, [...q.B, p], q, false),
      L = make([...q.T, p], q.B, q, q.fixed);
    if (U.P.length < 3 || L.P.length < 3 || area(U.P) < 70 || area(L.P) < 70)
      return false;
    const go = Z[0] >= A[0] ? 1 : -1,
      b = q.body;
    drop(q);
    if (q.fixed) {
      /* 立っている筒：上だけが、斬り口に沿って滑り出す */ const d =
          Math.abs(a) < 0.13 ? go : a > 0 ? 1 : -1,
        l = hyp(1, a),
        v = 60 + 145 / l;
      U.wait = 0.07;
      U.v = [(d * v) / l, (a * d * v) / l, 0];
      embody(L);
    } else {
      /* 倒れた破片や、落ちている途中の破片：勢いを引き継いで、左右に少し離れる */ const n =
          [a / hyp(1, a), -1 / hyp(1, a)],
        c = Math.cos(q.r),
        s = Math.sin(q.r),
        nx = n[0] * c - n[1] * s,
        ny = n[0] * s + n[1] * c,
        vx = b ? b.velocity.x * 60 : q.v ? q.v[0] : 0,
        vy = b ? b.velocity.y * 60 : q.v ? q.v[1] : 0,
        w = b ? b.angularVelocity * 60 : 0;
      for (const [k, e] of [
        [U, 1],
        [L, -1],
      ]) {
        k.v = [vx + nx * 70 * e, vy + ny * 70 * e - 30, w + e * go * 0.5];
        embody(k);
      }
    }
    parts.splice(i, 1, ...(p.b - q.tip >= 0 ? [L, U] : [U, L]));
    count++;
    scar = null;
    const D = hyp(Z[0] - A[0], Z[1] - A[1]) || 1,
      ux = (Z[0] - A[0]) / D,
      uy = (Z[1] - A[1]) / D;
    mark = {
      x0: A[0] - ux * 45,
      y0: A[1] - uy * 45,
      x1: Z[0] + ux * 45,
      y1: Z[1] + uy * 45,
      t: 0,
    };
    kind = 0;
    slash(5);
    if (U.wait) scrapeAt = 0.1;
    shake = 8;
    flash = calm ? 0 : 0.3;
    buzz(20);
    for (let k = 0; k < 26; k++) {
      const u = Math.random();
      fx.push({
        bit: (k + count) % 12,
        drop: k % 6 === 0,
        x: A[0] + (Z[0] - A[0]) * u,
        y: A[1] + (Z[1] - A[1]) * u,
        vx: ux * rnd(20, 330) + rnd(-60, 60),
        vy: uy * rnd(20, 260) - rnd(0, 170),
        l: rnd(0.4, 1.1),
        r: rnd(2, 7),
        w: rnd(-9, 9),
        a: rnd(0, 3),
        c: ["#f0dca5", "#c9a55c", "#fff3cc"][k % 3],
      });
    }
    if (parts.length > 46) {
      const k = parts
        .filter((z) => !z.fixed)
        .sort((m, n) => area(m.P) - area(n.P))[0];
      drop(k);
      parts.splice(parts.indexOf(k), 1);
    }
    $("read").textContent = count + " 太刀";
    return true;
  }
  let scrapeAt = 0;
  function clang() {
    nz("lowpass", 620, 70, 1, 0.25, 0.9, 0, false, 0.002, true);
    shake = 5;
  }
  const inp = { id: null, on: false, l: null, at: -9 },
    toW = (e) => [(e.clientX - dx0) / S, (e.clientY - dy0) / S];
  const inside = (q, p) => {
    const [x, y] = toL(q, p);
    if (Math.abs(x) > R) return false;
    for (const k of q.T) if (y < k.y + k.a * x) return false;
    for (const k of q.B) if (y > k.y + k.a * x) return false;
    return true;
  };
  function pt(x, y) {
    const n = [x, y];
    for (const q of parts.slice()) {
      const h = inside(q, n);
      if (h && !q.in) q.in = toL(q, inp.l);
      else if (!h && q.in) {
        const a = toG(q, q.in);
        q.in = null;
        slash2(q, a, n);
      }
    }
    inp.l = n;
  }
  function move(e) {
    const [x, y] = toW(e);
    inp.at = t;
    trail.push({ x, y, l: 0.2 });
    if (!inp.l) {
      inp.l = [x, y];
      return;
    }
    const l = inp.l,
      d = hyp(x - l[0], y - l[1]),
      n = Math.max(1, Math.ceil(d / 5));
    for (let i = 1; i <= n; i++)
      pt(l[0] + ((x - l[0]) * i) / n, l[1] + ((y - l[1]) * i) / n);
  }
  cv.addEventListener("pointerdown", (e) => {
    if (inp.on) return;
    audio();
    inp.on = true;
    inp.id = e.pointerId;
    inp.l = null;
    for (const q of parts) q.in = null;
    trail = [];
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
    move(e);
  });
  cv.addEventListener("pointermove", (e) => {
    if (!inp.on || e.pointerId !== inp.id) return;
    const l = e.getCoalescedEvents?.() || [];
    for (const q of l.length ? l : [e]) move(q);
  });
  /* 途中で指を離したら、そこまでの深さで刃が止まる */
  const up = (e) => {
    if (e.pointerId !== inp.id) return;
    inp.on = false;
    const q = parts.find((q) => q.fixed);
    if (q && q.in && inp.l) {
      const a = toG(q, q.in);
      if (hyp(inp.l[0] - a[0], inp.l[1] - a[1]) > 12) {
        scar = [a, inp.l];
        clang();
      }
    }
    for (const q of parts) q.in = null;
  };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);

  function step(dt0) {
    t += dt0;
    const act = inp.on && t - inp.at < 0.12;
    slow += ((act ? 0.45 : 1) - slow) * Math.min(1, dt0 * 16);
    const dt = dt0 * slow;
    shake *= Math.exp(-8 * dt0);
    flash = Math.max(0, flash - dt0 * 4);
    for (const p of trail) p.l -= dt0;
    trail = trail.filter((p) => p.l > 0);
    if (mark && (mark.t += dt0) > 0.28) mark = null;
    if (scrapeAt > 0 && (scrapeAt -= dt0) <= 0) {
      click();
      scrape(0.4);
    }
    for (const q of parts) if (q.wait > 0 && (q.wait -= dt) <= 0) embody(q);
    acc = Math.min(acc + dt, 0.05);
    while (acc >= 1 / 120) {
      M.Engine.update(eng, 1000 / 120);
      acc -= 1 / 120;
    }
    for (const q of parts)
      if (q.body && !q.fixed) {
        /* 斬った直後はすべり、しばらくしたら積もる */ q.age =
          (q.age || 0) + dt;
        q.body.friction = q.age > 1 ? 0.45 : 0;
        q.x = q.body.position.x;
        q.y = q.body.position.y;
        q.r = q.body.angle;
        q.tip += (0.5 * Math.abs(Math.sin(q.r)) - q.tip) * Math.min(1, dt * 9);
      }
    for (const f of fx) {
      if (f.down || f.drop) f.l -= dt;
      if (f.down) continue;
      f.vy += 620 * dt;
      f.vx *= 1 - 1.5 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.a += f.w * dt;
      if (f.y >= GY + 16 && f.vy > 0) {
        f.down = true;
        f.y = GY + 16 + f.bit * 0.64;
        f.a = Math.PI / 2 + Math.sin(f.x) * 0.2;
        f.l = f.drop ? 0.05 : 1.7 + f.bit * 0.08;
      }
    }
    fx = fx.filter((f) => f.l > 0).slice(-420);
  }
  function render(g = context) {
    if (!duelMode) {
      g.setTransform(dpr * S, 0, 0, dpr * S, 0, 0);
      g.save();
      if (!calm && shake > 0.4)
        g.translate(rnd(-shake, shake) * 0.6, rnd(-shake, shake) * 0.6);

      g.drawImage(bgc, -5, -5, W + 10, H + 10);
      g.fillStyle = "#17131b";
      g.fillRect(-40, GY + 10, W + 80, H);
    } else g.save();
    g.drawImage(stand, CX - 105, GY - 43, 210, 100);
    for (const q of parts)
      if (q.cache && !q.fixed) {
        g.save();
        g.translate(q.x + 1.2, q.y + 3.2);
        g.rotate(q.r);
        g.translate(-q.cx, -q.cy);
        g.fillStyle = "#100a0540";
        g.fill(q.cache.side);
        g.restore();
      }
    for (const q of parts) {
      g.save();
      g.translate(q.x, q.y);
      g.rotate(q.r);
      g.translate(-q.cx, -q.cy);
      solid(q, g);
      g.restore();
    }
    if (scar) {
      const [a, b] = scar;
      g.lineCap = "round";
      g.strokeStyle = "#2a1808";
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(clamp(a[0], CX - R, CX + R), a[1]);
      g.lineTo(b[0], b[1]);
      g.stroke();
      g.strokeStyle = "#a28e60";
      g.lineWidth = 0.7;
      g.stroke();
    }
    for (const f of fx) {
      g.save();
      g.translate(f.x, f.y);
      g.rotate(f.a);
      g.globalAlpha = Math.min(1, f.l * 3);
      if (f.drop) {
        g.fillStyle = "#b9cfcdad";
        g.beginPath();
        g.ellipse(0, 0, 0.76, f.r * 0.35, 0, 0, TAU);
        g.fill();
      } else {
        let h = f.r * 2.7;
        g.drawImage(
          photos.get("maki").images.bits,
          (f.bit % 4) * 128,
          Math.floor(f.bit / 4) * 170,
          128,
          170,
          -h * 0.38,
          -h * 0.5,
          h * 0.76,
          h,
        );
      }
      g.restore();
    }
    if (mark) {
      const q = 1 - mark.t / 0.28;
      g.lineCap = "round";
      for (const [w, c] of [
        [9 * q, "#ffffff55"],
        [3 * q, "#fff"],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(mark.x0, mark.y0);
        g.lineTo(mark.x1, mark.y1);
        g.stroke();
      }
    }
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1],
        b = trail[i];
      g.lineCap = "round";
      g.strokeStyle = "rgba(255,255,255," + clamp(b.l * 5, 0, 0.9) + ")";
      g.lineWidth = 1 + ((7 * b.l) / 0.2) * (i / trail.length);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
    if (flash > 0) {
      g.fillStyle = "rgba(255,255,255," + flash * 0.6 + ")";
      g.fillRect(-40, -40, W + 80, H + 80);
    }
    g.restore();
  }
  function size() {
    const box = cv.getBoundingClientRect();
    vw = box.width;
    vh = box.height;
    dx0 = box.left;
    dy0 = box.top;
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = vw * dpr;
    cv.height = vh * dpr;
    S = clamp(Math.min(vw / 390, vh / 700), 0.6, 1.6);
    W = vw / S;
    H = vh / S;
    CX = W / 2;
    GY = H - 112 / S;
    TOP = 104;
    R = clamp((GY - TOP) * 0.1, 34, 50);
    art();
  }

  function resetMat() {
    fresh();
    fx = [];
    trail = [];
    flash = shake = scrapeAt = 0;
    mark = null;
    inp.on = false;
    inp.id = null;
    inp.at = -9;
    slow = 1;
    acc = 0;
    inp.l = null;
    $("read").textContent = "0 太刀";
  }
  $("new").onclick = () => {
    audio();
    resetMat();
  };
  $("matSound").onclick = () => {
    audio();
    setSound(!mute);
  };
  function setSound(v) {
    mute = v;
    $("matSound").textContent = mute ? "音 なし" : "音 あり";
    if (master) master.gain.value = mute ? 0 : 0.9;
  }
  $("leave").onclick = () => {
    active = false;
    $("practice").hidden = true;
    $("menu").hidden = $("bg").hidden = $("snd").hidden = false;
    $("snd").textContent = mute ? "音 なし" : "音 あり";
  };
  const api = (window.matGame = {
    setupDuel(width, height, scale, pixelRatio, x, y, w, h) {
      duelMode = true;
      W = width;
      H = height;
      S = scale;
      dpr = pixelRatio;
      TOP = y;
      GY = y + h;
      CX = x + w / 2;
      R = w / 2;
      art();
      resetMat();
    },
    cutDuel(a, b) {
      return slash2(parts[0], a, b);
    },
    duelStep: step,
    drawDuel: render,
    get count() {
      return count;
    },
    get active() {
      return active;
    },
    enter(v) {
      duelMode = false;
      active = true;
      $("menu").hidden = $("bg").hidden = $("snd").hidden = true;
      $("practice").hidden = false;
      setSound(v);
      audio();
      size();
      resetMat();
      render();
    },
    frame(dt) {
      if (!api.stop) {
        step(dt);
        render();
      }
    },
  });
  if (new URLSearchParams(location.search).has("dev"))
    Object.assign(api, {
      step,
      render,
      snapshot: () => ({
        parts,
        count,
        S,
        CX,
        GY,
        TOP,
        R,
        eyeY: tube.eyeY(),
        W,
        H,
      }),
      slash2,
      toG,
      faceOf: (...v) => tube.faceOf(...v),
      at: (...v) => tube.at(...v),
      zf: (x) => tube.zf(x),
    });
  addEventListener("resize", () => {
    if (active) {
      size();
      resetMat();
    }
  });
}
