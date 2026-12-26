"use strict";
(() => {
  const $ = (i) => document.getElementById(i),
    cv = $("c"),
    g = cv.getContext("2d"),
    TAU = Math.PI * 2,
    calm = motionOff() || matchMedia("(prefers-reduced-motion:reduce)").matches;
  let world = streetScene($("street"));
  const hyp = Math.hypot,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    rnd = (a, b) => a + Math.random() * (b - a),
    pick = (a) => a[(Math.random() * a.length) | 0];
  let wp = { cv: 0, hl: 0, tw: 0, roll: 0 },
    dist = 0;
  let kind = 0,
    mute = false,
    vw,
    vh,
    dpr,
    S,
    W,
    H,
    CX,
    HY,
    F,
    K = null,
    show = 0;
  let ac,
    drive,
    master,
    verb,
    noise,
    lastHit = 0;
  let tone;
  function audio() {
    if (ac) {
      if (ac.state !== "running") ac.resume();
      return;
    }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const c = ac.createDynamicsCompressor();
      c.threshold.value = -14;
      tone = ac.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = 21000;
      c.connect(tone).connect(ac.destination);
      master = ac.createGain();
      master.gain.value = mute ? 0 : 0.9;
      master.connect(c);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ir = ac.createBuffer(2, ac.sampleRate * 1.5, ac.sampleRate);
      for (let k = 0; k < 2; k++) {
        const q = ir.getChannelData(k);
        for (let i = 0; i < q.length; i++)
          q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.5;
      }
      verb = ac.createConvolver();
      verb.buffer = ir;
      const v = ac.createGain();
      v.gain.value = 0.5;
      verb.connect(v).connect(master);
      const w = ac.createWaveShaper(),
        cv2 = new Float32Array(1025);
      for (let i = 0; i < 1025; i++) cv2[i] = Math.tanh((i / 512 - 1) * 5);
      w.curve = cv2;
      const dg = ac.createGain();
      dg.gain.value = 0.55;
      drive = w;
      w.connect(dg).connect(master);
    } catch {
      ac = null;
    }
  }
  function osc(type, f0, f1, d, v, at = 0, wet = false) {
    if (!ac) return;
    const n = ac.currentTime + at,
      o = ac.createOscillator(),
      q = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, n);
    o.frequency.exponentialRampToValueAtTime(f1, n + d);
    q.gain.setValueAtTime(0.0001, n);
    q.gain.linearRampToValueAtTime(v, n + 0.003);
    q.gain.exponentialRampToValueAtTime(0.0001, n + d);
    o.connect(q);
    q.connect(master);
    if (wet) q.connect(verb);
    o.start(n);
    o.stop(n + d + 0.02);
  }
  function nz(
    type,
    f0,
    f1,
    Q,
    d,
    v,
    at = 0,
    wet = false,
    a = 0.004,
    hard = false,
  ) {
    if (!ac) return;
    const n = ac.currentTime + at,
      s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      q = ac.createGain();
    s.buffer = noise;
    s.loop = true;
    f.type = type;
    f.Q.value = Q;
    f.frequency.setValueAtTime(f0, n);
    f.frequency.exponentialRampToValueAtTime(f1, n + d);
    q.gain.setValueAtTime(0.0001, n);
    q.gain.linearRampToValueAtTime(v, n + a);
    q.gain.exponentialRampToValueAtTime(0.0001, n + d);
    s.connect(f).connect(q);
    q.connect(hard ? drive : master);
    if (wet) q.connect(verb);
    s.start(n, Math.random());
    s.stop(n + d + 0.02);
  }
  /* 音程のある音は使わない。ノイズの粒と、こすれと、重い胴鳴りで作る */
  function drawSnd() {
    nz("bandpass", 1800, 5200, 1.1, 0.2, 0.3, 0, false, 0.05);
    nz("highpass", 4200, 7600, 0.8, 0.13, 0.14, 0.05, false, 0.03);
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
  function rubble(d, v) {
    /* ガラガラガラ */
    for (let t = 0; t < d; t += rnd(0.018, 0.06)) {
      const k = Math.sin(Math.PI * clamp(t / d, 0.12, 0.9));
      nz(
        "bandpass",
        rnd(kind ? 220 : 380, kind ? 1300 : 1900),
        rnd(150, 420),
        rnd(0.8, 2.4),
        rnd(0.04, 0.12),
        v * k * rnd(0.35, 1),
        t,
        Math.random() < 0.25,
        0.002,
        true,
      );
    }
    nz("lowpass", 300, 130, 0.8, d, 0.5 * v, 0, false, d * 0.4, true);
  }
  function boomSnd(p) {
    /* ガーン */
    nz("highpass", 2600, 900, 0.6, 0.09, 0.8 * p, 0, false, 0.001, true);
    nz("lowpass", 4200, 70, 0.7, 1.1, 1.5 * p, 0, true, 0.002, true);
    nz("lowpass", 520, 40, 1, kind ? 3.1 : 2, 1.5 * p, 0.02, true, 0.02, true);
    osc("sine", kind ? 92 : 120, 24, kind ? 1.3 : 0.8, 1.1 * p);
    for (let i = 0; i < 34 * p; i++)
      nz(
        "bandpass",
        rnd(500, 3800),
        rnd(250, 900),
        rnd(1, 3),
        rnd(0.03, 0.1),
        rnd(0.08, 0.26),
        0.35 + Math.random() ** 1.6 * 1.5,
        false,
        0.002,
        true,
      );
  }
  function hit(m) {
    if (!ac) return;
    const n = ac.currentTime;
    if (n - lastHit < 0.03) return;
    lastHit = n;
    const v = clamp(m * 1.6, 0.06, 0.55);
    nz(
      "lowpass",
      kind ? rnd(260, 700) : rnd(500, 1200),
      90,
      1,
      rnd(0.05, 0.11),
      v,
      0,
      false,
      0.002,
      true,
    );
  }
  /* チャキッ：鯉口を切って、構える */
  function ready() {
    nz("bandpass", 2300, 1900, 2, 0.03, 0.55, 0, false, 0.001);
    nz("lowpass", 700, 160, 1, 0.05, 0.6, 0, false, 0.001, true);
    for (const [q, v, d] of [
      [3300, 1.3, 0.09],
      [5200, 1.1, 0.13],
      [7600, 0.6, 0.07],
    ])
      nz("bandpass", q * 0.96, q, 18, d, v, 0.07, true, 0.001);
    nz("highpass", 3600, 8200, 0.8, 0.16, 0.2, 0.09, false, 0.05);
  }
  /* チン：鍔が鞘に当たる。少しだけ余韻を残す */
  function chin() {
    click();
    for (const [q, v, d] of [
      [3150, 0.9, 0.34],
      [5050, 0.6, 0.26],
    ])
      nz("bandpass", q, q * 0.996, 60, d, v, 0.056, true, 0.001);
  }
  // The blade stays audible under the impact. Limit roadside layers separately
  // so a flowerbed in the same swipe never silences the central object.
  let lastCurb = -1,
    lastCentre = -1;
  function cutSnd(q) {
    if (!ac || mute) return;
    const n = ac.currentTime;
    const side = q.side;
    if (
      side
        ? n - lastCurb < 0.068 || n - lastCentre < 0.045
        : n - lastCentre < 0.032
    )
      return;
    if (side) lastCurb = n;
    else lastCentre = n;
    const id = q.n,
      m = DEF[id]?.mat,
      j = rnd(0.965, 1.035);
    const body = (f, end, d, gain, at = 0) =>
      osc("sine", f * j, end * j, d, gain, at);
    const grit = (f, end, d, v, at = 0, bw = 1) =>
      nz("bandpass", f * j, end * j, bw, d, v, at, false, 0.0015);
    const hit = (f, d, v) =>
      nz("lowpass", f, 85, 1, d, v, 0, false, 0.001, true);
    // No common sword sample. Give each contact its own rhythm and tail.
    if (id === "soda") {
      nz("highpass", 5200, 2750, 0.9, 0.28, 0.64);
      body(1170, 332, 0.09, 0.3);
    } else if (id === "dispenser" || side?.id === 53) {
      hit(870, 0.24, 1.05);
      for (let i = 0; i < 4; i++)
        body(580 + 310 * i, 493 + 310 * i, 0.15, 0.19, i * 0.046);
    } else if (m === "paper") {
      nz("highpass", 4700, 2200, 0.7, 0.098, 0.82, 0, false, 0.001);
      for (let i = 0; i < 3; i++)
        grit(6200 - i * 990, 1800, 0.045, 0.54, i * 0.019, 1.6);
    } else if (m === "cloth") {
      grit(820, 235, 0.31, 1.35);
      body(212, 84, 0.19, 0.24);
      for (let i = 0; i < 5; i++)
        grit(1600 + i * 390, 670, 0.09, 0.67, 0.032 * i, 1.4);
    } else if (id === "car" || id === "truck" || id === "bike") {
      const f = id === "truck" ? 132 : id === "bike" ? 252 : 177;
      hit(1050, 0.225, 1.16);
      body(f, f * 0.46, 0.38, 0.58);
      grit(2850, 590, 0.22, 0.94, 0.013, 1.65);
      for (let i = 0; i < 3; i++)
        grit(4650 - i * 870, 1750, 0.105, 0.71, 0.045 + i * 0.041, 4);
    } else if (m === "ceramic") {
      body(1645, 1520, 0.094, 0.22);
      for (const [i, f] of [3910, 2630, 5340, 3280].entries())
        grit(f, f * 0.97, 0.146, 0.94, 0.009 + i * 0.024, 12);
      grit(5500, 2100, 0.11, 0.46);
    } else if (m === "soft") {
      body(492, 141, 0.137, 0.45);
      body(275, 160, 0.16, 0.26, 0.044);
      grit(1150, 500, 0.08, 0.52);
    } else if (m === "wood" || m === "bamboo") {
      hit(1300, 0.074, 0.95);
      body(375, 147, 0.115, 0.32);
      for (let i = 0; i < 3; i++)
        grit(2400 - i * 470, 660, 0.042, 0.75, i * 0.015, 2);
    } else if (m === "stone") {
      hit(850, 0.24, 1.15);
      grit(1350, 215, 0.28, 1.05);
      body(148, 62, 0.17, 0.35);
    } else if (id === "wire") {
      body(2200, 460, 0.097, 0.13);
      grit(5900, 3100, 0.07, 0.65);
    } else {
      const f = id === "pot" || id === "lid" ? 886 : id === "soda" ? 1450 : 490;
      grit(4200, 1380, 0.125, 0.82);
      body(f, f * 0.967, 0.37, 0.26, 0.003);
      body(f * 1.53, f * 1.51, 0.24, 0.11, 0.058);
      body(f * 2.76, f * 2.68, 0.166, 0.12, 0.009);
      hit(740, 0.088, 0.75);
    }
  }
  const el = (b, x, y, rx, ry, f) => {
    b.beginPath();
    b.ellipse(x, y, rx, ry, 0, 0, TAU);
    b.fillStyle = f;
    b.fill();
  };
  const box = (w, h, y = 0) => [
    [-w / 2, y - h],
    [w / 2, y - h],
    [w / 2, y],
    [-w / 2, y],
  ];
  function half(P, a, b, c) {
    const O = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        q = P[(i + 1) % P.length],
        u = a * p[0] + b * p[1] + c,
        v = a * q[0] + b * q[1] + c;
      if (u >= 0) O.push(p);
      if (u >= 0 !== v >= 0) {
        const s = u / (u - v);
        O.push([
          p[0] + (q[0] - p[0]) * s,
          p[1] + (q[1] - p[1]) * s,
          u >= 0 ? 1 : p[2],
        ]);
      }
    }
    return O;
  }
  const area = (P) => {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        q = P[(i + 1) % P.length];
      s += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(s) / 2;
  };
  const cen = (P) => {
    let A = 0,
      x = 0,
      y = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        q = P[(i + 1) % P.length],
        k = p[0] * q[1] - q[0] * p[1];
      A += k;
      x += (p[0] + q[0]) * k;
      y += (p[1] + q[1]) * k;
    }
    return [x / 3 / A, y / 3 / A];
  };
  /* 奥行きのある置き方。画面の位置 = 中心 + 横の位置 × (F ÷ 奥行き)。目の高さは1.5m */
  const EYE = 1.5,
    sc = (z) =>
      F /
      z /* 道のうねり。手前は動かさず、奥ほど横と縦に曲がり、ねじれる。roll は世界ごと回る角度 */,
    bend = (a, b) => Math.sin(a + b) - Math.sin(a) - b * Math.cos(a),
    off = (z) =>
      wp.cv || wp.hl
        ? [
            wp.cv * 6 * bend(dist * 0.05, z * 0.05),
            wp.hl * 5 * bend(dist * 0.037 + 1, z * 0.045),
          ]
        : [0, 0],
    rot = (z) => wp.roll + wp.tw * z * 0.035 * Math.sin(dist * 0.018),
    toS = (X, Y, z) => {
      const k = sc(z),
        f = off(z),
        x = (X - cam.x + f[0]) * k,
        y = (Y + EYE + cam.y + f[1]) * k,
        a = rot(z);
      if (!a) return [CX + x, HY + y];
      const c = Math.cos(a),
        s = Math.sin(a);
      return [CX + x * c - y * s, HY + x * s + y * c];
    };
  const toG = (q, p) => {
    const c = Math.cos(q.r),
      s = Math.sin(q.r),
      X = p[0] - q.c[0],
      Y = p[1] - q.c[1];
    return toS(
      q.X + q.c[0] + q.x + X * c - Y * s,
      q.c[1] + q.y + X * s + Y * c,
      q.z,
    );
  };
  const toL = (q, p) => {
    const k = sc(q.z),
      f = off(q.z),
      A = -rot(q.z),
      px = p[0] - CX,
      py = p[1] - HY,
      X =
        (px * Math.cos(A) - py * Math.sin(A)) / k -
        f[0] +
        cam.x -
        q.X -
        q.c[0] -
        q.x,
      Y =
        (px * Math.sin(A) + py * Math.cos(A)) / k -
        f[1] -
        EYE -
        cam.y -
        q.c[1] -
        q.y,
      c = Math.cos(q.r),
      s = Math.sin(q.r);
    return [q.c[0] + X * c + Y * s, q.c[1] - X * s + Y * c];
  };
  let cam = { x: 0, y: 0 },
    items = [],
    fx = [],
    trail = [],
    mark = null,
    shake = 0,
    flash = 0,
    t = 0;
  function make(n, X, z, o = {}) {
    const P = DEF[n].P.map((p) => [p[0], p[1], 0]);
    return {
      n,
      P,
      c: cen(P),
      X,
      z,
      x: 0,
      y: -(DEF[n].fly || 0),
      r: 0,
      vx: 0,
      vy: 0,
      w: 0,
      vz: 0,
      free: false,
      cut: false,
      root: Math.random(),
      tex: pick(TEX[n]),
      id: Math.random(),
      ...o,
    };
  }
  const DEF = {},
    TEX = {},
    chips = [];
  let loaded = 0,
    phase = "load",
    limit = 260,
    shock = false,
    shield = 0,
    skills = [],
    chosen = 0,
    stagePool = [];
  // Keep a small, immediately playable tier. Only decode the largest sprites
  // near their wave. Use current artwork at every distance, even offline mid-run.
  const nearArt = new Map();
  let queue = [],
    running = 0;
  function prefetch(index) {
    // Bound peak decoded memory during the last four dense waves. Always
    // favour large foreground silhouettes; small things never exceed 480px.
    const names = new Set();
    let pixels = 0;
    const active = items
      .filter((q) => !q.cut && !q.side && !q.bullet && q.z > 0)
      .map((q) => q.n);
    for (const wave of [[null, active], ...waves.slice(index, index + 2)]) {
      const order = wave[1].slice().sort((a, b) => DEF[b].h - DEF[a].h);
      for (const name of order) {
        const d = DEF[name];
        if (!d.pixels || names.has(name)) continue;
        const [w, h] = d.pixels;
        if (
          (Math.max(d.w, d.h) * F * S * dpr) / 1.12 < 410 ||
          pixels + w * h > 12000000
        )
          continue;
        names.add(name);
        pixels += w * h;
      }
    }
    for (const [name] of nearArt) if (!names.has(name)) nearArt.delete(name);
    queue = [];
    for (const n of names) {
      if (nearArt.has(n) || !DEF[n].pixels) continue;
      const entry = {};
      nearArt.set(n, entry);
      queue.push({ n, entry });
    }
    // Carry pending requests for a wave that has become current.
    for (const n of names) {
      const entry = nearArt.get(n);
      if (entry && !entry.started && !queue.some((r) => r.n === n))
        queue.push({ n, entry });
    }
    pump();
  }
  function pump() {
    while (queue.length && running < 2) {
      const { n, entry } = queue.shift();
      entry.started = true;
      running++;
      const im = new Image();
      im.decoding = "async";
      im.src = "./city/" + DEF[n].id + "_out.webp?run=2";
      im.decode()
        .then(async () => {
          entry.tex = im;
          if (nearArt.get(n) !== entry) return;
          const cut = new Image();
          cut.decoding = "async";
          cut.src = "./city/" + DEF[n].id + "_in.webp?run=2";
          await cut.decode();
          entry.cut = cut;
        })
        .catch(() => {})
        .finally(() => {
          running--;
          pump();
        });
    }
  }
  function detail(q) {
    const d = DEF[q.n],
      px = Math.max(d.h, d.w) * sc(q.z) * dpr * S;
    if (px < 138) return d.far;
    return (px > 408 && nearArt.get(q.n)?.tex) || q.tex;
  }

  function motionOff() {
    try {
      return localStorage.getItem("kirihodai-feedback-motion") === "off";
    } catch {
      return false;
    }
  }
  async function retryAsset(path, decode) {
    for (let attempt = 0; ; attempt++) {
      const url = new URL(path, location.href);
      if (attempt) url.searchParams.set("retry", String(attempt));
      try {
        return await decode(url.href);
      } catch (error) {
        if (attempt >= 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 350 * 3 ** attempt));
      }
    }
  }
  const jsonAsset = (path) =>
    retryAsset(path, async (url) => {
      const res = await fetch(url);
      if (!res.ok) throw Error(String(res.status));
      return res.json();
    });
  const image = async (name) => {
    const im = await retryAsset(
      "./city/" + name + ".webp?run=2",
      async (url) => {
        const img = new Image();
        img.src = url;
        await img.decode();
        return img;
      },
    );
    if (phase === "load")
      $("go").textContent =
        "準備中　" + Math.floor((++loaded / 170) * 100) + "%";
    return im;
  };
  async function art() {
    const list = await jsonAsset("./city/objects.json?run=4");
    const tasks = [];
    for (const [arr, n, prefix] of [[chips, 9, "chip"]])
      for (let j = 0; j < n; j++)
        tasks.push(async () => (arr[j] = await image(prefix + j)));
    for (const d of list)
      tasks.push(async () => {
        const n = d.key,
          [tex, it, far] = await Promise.all(
            (d.pixels ? ["mid", "section", "far"] : ["out", "in", "far"]).map(
              (f) => image(d.id + "_" + f),
            ),
          );
        const h = d.height_m,
          w =
            h * (d.pixels ? d.pixels[0] / d.pixels[1] : tex.width / tex.height);
        const c = document.createElement("canvas"),
          b = c.getContext("2d");
        c.width = Math.ceil(w * 140);
        c.height = Math.ceil(h * 140);
        b.drawImage(tex, 0, 0, c.width, c.height);
        DEF[n] = {
          ...d,
          w,
          h,
          it,
          far,
          P: box(w, h),
          b: [-w / 2, -h, w / 2, 0],
          al: {
            d: b.getImageData(0, 0, c.width, c.height).data,
            w: c.width,
            h: c.height,
          },
        };

        b.globalCompositeOperation = "source-in";
        b.fillStyle = "#13111e";
        b.fillRect(0, 0, c.width, c.height);
        DEF[n].shadow = c;
        TEX[n] = [tex];
      });
    await Promise.all([
      world.load(image),
      ...Array.from({ length: 2 }, async () => {
        while (tasks.length) await tasks.shift()();
      }),
    ]);
  }

  // Only the hit silhouettes close to the runner enter the blade simulation.
  // Intact props remain in the depth-tested street; fragments use the normal blade.
  let sideCursor = 0,
    focusRow = -1;
  const cleared = new Set();
  async function prepareSides() {
    const inside = await Promise.all(
      [0, 1, 2, 3].map((i) => image("section" + i)),
    );
    const templates = [
      "vase",
      "signal",
      "barrier",
      "vase",
      "vase",
      "wood",
      "barrier",
      "pole",
      "pole",
      "vend",
      "signal",
      "sign",
      "post",
      "mirror",
    ];
    const textures = [0, 2, 3, 0, 0, null, 3, 1];
    for (const p of world.props) {
      const tex = world.pictures[p.id],
        index = p.id - 44,
        key = "curb" + p.id + "_" + p.h;
      p.key = key;
      if (DEF[key]) continue;
      const base = DEF[templates[index]],
        w = p.w,
        h = p.h,
        c = document.createElement("canvas");
      c.width = Math.ceil(w * PM);
      c.height = Math.ceil(h * PM);
      const b = c.getContext("2d");
      b.drawImage(tex, 0, 0, c.width, c.height);
      DEF[key] = {
        ...base,
        w,
        h,
        it: inside[textures[index]] || base.it,
        far: tex,
        al: {
          w: c.width,
          h: c.height,
          d: b.getImageData(0, 0, c.width, c.height).data,
        },
        b: [-w / 2, -h, w / 2, 0],
        P: box(w, h),
      };
      if (index === 7)
        Object.assign(DEF[key], { mat: "metal", out: "spark2", elec: true });
      TEX[key] = [tex];
    }
  }
  function addSides(prev) {
    while (
      sideCursor < world.props.length &&
      world.props[sideCursor].z <= dist + 26
    ) {
      const p = world.props[sideCursor++];
      if (p.z - prev < 1 || cleared.has(p)) continue;
      items.push(make(p.key, p.x, p.z - prev, { side: p, y: -p.y }));
    }
  }
  const PM = 140;

  // Project the three vertical edges onto the same plane used by toL.
  // Keep both the hit polygon and the two torn faces in that plane.
  function projectMachine(q) {
    const p = q.side || {
        y: 0,
        h: DEF.dispenser.h,
        z: 0,
        edges: [
          [-0.7, 0.48],
          [0.44, 0],
          [0.7, 0.63],
        ],
      },
      top = [],
      bottom = [];
    for (const [x, z] of p.edges) {
      const d = q.z + z - p.z,
        k = q.z / d;
      const pull = q.side
        ? rules.attraction[skills[4]] * easeIn((20 - d) / 14)
        : 0;
      const u = (x * (1 - pull) - cam.x) * k + cam.x - q.X;
      top.push([u, (EYE - p.y - p.h) * k - EYE + p.y, 0]);
      bottom.push([u, (EYE - p.y) * k - EYE + p.y, 0]);
    }
    q.P = [...top, ...bottom.reverse()];
    q.c = cen(q.P);
  }
  function machineFace(q, b, inside) {
    const P = q.cabinet,
      flip = q.X < 0;
    for (let j = 0; j < 2; j++) {
      const tex = inside
        ? DEF.dispenser.it
        : j
          ? world.pictures[58]
          : q.side
            ? world.pictures[53]
            : detail(q);
      const [a, y] = P[j],
        [z, v] = P[j + 1],
        lo = P[5 - j][1],
        hi = P[4 - j][1];
      const n = 28;
      for (let i = 0; i < n; i++) {
        const f = i / n,
          k = (i + 0.5) / n;
        b.drawImage(
          tex,
          (flip ? 1 - f - 1 / n : f) * tex.width,
          0,
          tex.width / n,
          tex.height,
          a + (z - a) * (flip ? f + 1 / n : f),
          y + (v - y) * k,
          Math.abs(z - a) / n + 0.004,
          lo - y + (hi - v - lo + y) * k,
        );
      }
    }
  }
  function bake(q) {
    const d = DEF[q.n],
      xs = q.P.map((p) => p[0]),
      ys = q.P.map((p) => p[1]);
    const x = Math.min(...xs),
      y = Math.min(...ys),
      w = Math.max(...xs) - x,
      h = Math.max(...ys) - y;
    const c = document.createElement("canvas"),
      b = c.getContext("2d"),
      px = Math.min(
        2048 / Math.max(w, h),
        clamp(sc(q.z) * dpr * S * 1.35, 110, 710),
      );
    c.width = Math.ceil(w * px);
    c.height = Math.ceil(h * px);
    b.setTransform(
      c.width / w,
      0,
      0,
      c.height / h,
      (-x * c.width) / w,
      (-y * c.height) / h,
    );
    b.beginPath();
    for (const p of q.P) b.lineTo(p[0], p[1]);
    b.closePath();
    b.clip();
    if (q.cabinet) machineFace(q, b, false);
    else b.drawImage(detail(q), d.b[0], d.b[1], d.w, d.h);
    b.globalCompositeOperation = "source-atop";
    for (let i = 0; i < q.P.length; i++) {
      const p = q.P[i],
        e = q.P[(i + 1) % q.P.length];
      if (!p[2]) continue;
      const dx = e[0] - p[0],
        dy = e[1] - p[1],
        len = hyp(dx, dy) || 1;
      const depth = Math.min(
        d.big === 2 ? 0.38 : d.stick ? 0.025 : d.big ? 0.255 : 0.154,
        len * 0.25,
        d.h * 0.27,
      );
      const dir = (q.c[0] - p[0]) * -dy + (q.c[1] - p[1]) * dx > 0 ? 1 : -1,
        nx = (-dy * depth * dir) / len,
        ny = (dx * depth * dir) / len;
      b.save();
      b.beginPath();
      b.moveTo(p[0], p[1]);
      b.lineTo(e[0], e[1]);
      b.lineTo(e[0] + nx - dx * 0.04, e[1] + ny - dy * 0.04);
      b.lineTo(p[0] + nx + dx * 0.04, p[1] + ny + dy * 0.04);
      b.clip();
      if (q.cabinet) machineFace(q, b, true);
      else b.drawImage(nearArt.get(q.n)?.cut || d.it, d.b[0], d.b[1], d.w, d.h);
      const grad = b.createLinearGradient(p[0], p[1], p[0] + nx, p[1] + ny);
      grad.addColorStop(0, "#ffeedec7");
      grad.addColorStop(0.05, "#ffeedc29");
      grad.addColorStop(0.68, "#24130e0d");
      grad.addColorStop(1, "#100804bc");
      b.fillStyle = grad;
      b.fillRect(x, y, w, h);
      b.restore();
    }
    q.sp = { c, x, y, w, h };
  }

  function split(q, A, Z, delay = 0) {
    const a = A,
      b = Z,
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = hyp(dx, dy);
    if (d < 0.03) return false;
    let l = [-dy / d, dx / d, (dy * a[0] - dx * a[1]) / d];
    if (l[1] < 0) l = l.map((v) => -v); /* l の正の側が下 */
    const lo = half(q.P, ...l),
      up = half(q.P, -l[0], -l[1], -l[2]);
    if (
      lo.length < 3 ||
      up.length < 3 ||
      area(lo) < 0.0045 ||
      area(up) < 0.0045
    )
      return false;
    const first = !q.cut,
      i = items.indexOf(q),
      dir = dx >= 0 ? 1 : -1,
      sl = -l[0] / (l[1] || 1e-6),
      down = Math.abs(sl) < 0.12 ? dir : sl > 0 ? 1 : -1;
    if (q.side?.edges) q.cabinet = q.P;
    const mk = (P, isUp) => {
      const c = cen(P),
        cs = Math.cos(q.r),
        sn = Math.sin(q.r),
        X = c[0] - q.c[0],
        Y = c[1] - q.c[1],
        k = {
          ...q,
          P,
          c,
          cut: true,
          in: null,
          id: Math.random(),
          x: q.c[0] + q.x + X * cs - Y * sn - c[0],
          y: q.c[1] + q.y + X * sn + Y * cs - c[1],
        };

      const sign = isUp ? down : -down;
      Object.assign(k, {
        free: true,
        life: DEF[q.n].big ? 1.2 : 0.7,
        age: 0,
        sideFlight: sign,
        vx: sign * ((W * 0.83) / sc(q.z) + Math.abs(q.X) + DEF[q.n].w * 0.45),
        vy: isUp ? -0.34 : 0.21,
        w: sign * rnd(0.45, 1.06),
      });
      bake(k);
      return k;
    };
    if (course.firing && (!q.side || items.length < 36)) {
      const parts = [];
      for (const [poly, sign] of [
        [lo, 1],
        [up, -1],
      ]) {
        const a = l[0] * sign,
          b = l[1] * sign,
          c = l[2] * sign;
        const mid = Math.max(...poly.map(([x, y]) => x * a + y * b + c)) * 0.5;
        const inner = half(poly, -a, -b, mid - c),
          outer = half(poly, a, b, c - mid);
        if (area(inner) < 0.003 || area(outer) < 0.003)
          parts.push(mk(poly, sign < 0));
        else {
          const edge = mk(outer, sign < 0);
          edge.vy += sign * 1.3;
          edge.vx *= 1.35;
          parts.push(mk(inner, sign < 0), edge);
        }
      }
      items.splice(i, 1, ...parts);
    } else items.splice(i, 1, mk(lo, false), mk(up, true));
    if (first && q.side) {
      world.cut(q.side);
      cleared.add(q.side);
    }
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    burst(q, m, first, dir);
    if (q.grp && first)
      for (const o of items)
        if (o.grp === q.grp && !o.cut && o.n === "beam") {
          o.free = true;
          o.w = (q.X > o.X ? 1 : -1) * 0.5;
          o.vy = 0.4;
          o.cut = true;
        }
    if (first) {
      if (q.bonus) pickup(q);
      else onCut(q);
    }
    return true;
  }
  const at3 = (q, m) => {
    const c = Math.cos(q.r),
      s = Math.sin(q.r),
      X = m[0] - q.c[0],
      Y = m[1] - q.c[1];
    return [q.X + q.c[0] + q.x + X * c - Y * s, q.c[1] + q.y + X * s + Y * c];
  };
  function burst(q, m, first, dir) {
    const d = DEF[q.n],
      [X, Y] = at3(q, m),
      z = q.z,
      add = (k, n, o) => {
        const count = Math.ceil(n * (limit <= 32 ? 0.32 : 0.63));
        for (let i = 0; i < count; i++)
          fx.push({
            material: k === "chip" ? q.tex : null,
            u: clamp(m[0] / d.w + 0.5 + rnd(-0.07, 0.07), 0.06, 0.94),
            v: clamp(m[1] / d.h + 1 + rnd(-0.07, 0.07), 0.06, 0.94),
            k,
            X: X + rnd(-0.2, 0.2),
            Y: Y + rnd(-0.2, 0.2),
            z,
            vx: dir * rnd(0, 3) + rnd(-1.6, 1.6),
            vy: -rnd(0.5, 4),
            l: rnd(0.5, 1.2),
            r: rnd(0, 6),
            w: rnd(-9, 9),
            ...o(i),
          });
      };
    const C = {
      bamboo: ["#e6f0bd", "#7db64c"],
      stone: ["#c3c5c4", "#7e8183"],
      metal: ["#dfe7ee", "#8d969c"],
      wood: ["#f0cf98", "#a86c34"],
      paper: ["#fff3d2", "#d8b67c"],
      ceramic: ["#f6efe2", "#a08a6c"],
      soft: ["#ff7a3a", "#ffd9c4"],
      cloth: ["#fff", "#ff9ab8"],
    }[d.mat];
    add("chip", q.n === "take0" ? 4 : 10, () => ({
      c: pick(C),
      s: rnd(0.02, 0.06),
    }));
    if (d.out === "letter" && d.stick) {
      // One printed page tears into scraps. Only the mailbox contains envelopes.
      add("sheet", first ? 10 : 4, (i) => ({
        print: q.tex,
        reverse: d.it,
        u: rnd(0.08, 0.92),
        v: rnd(0.14, 0.86),
        l: rnd(0.26, 0.42),
        s: rnd(0.045, 0.092),
        p: rnd(0, 6),
        X: X + rnd(-0.11, 0.11),
        Y: Y + rnd(-0.065, 0.065),
        vx: (i % 2 ? -1 : 1) * rnd(0.9, 2.7) + dir * 0.38,
        vy: -rnd(0.55, 2.65),
      }));
    } else if (d.out === "letter")
      add("sheet", first ? 18 : 7, () => ({
        l: rnd(1.4, 2.6),
        s: rnd(0.12, 0.2),
        p: rnd(0, 6),
      }));
    if (d.out === "confetti")
      add("conf", first ? 26 : 10, () => ({
        l: rnd(1, 2.2),
        s: rnd(0.05, 0.09),
        c: pick([
          "#ff4a7a",
          "#ffd83d",
          "#4ad0ff",
          "#6affa0",
          "#c98aff",
          "#fff",
        ]),
        p: rnd(0, 6),
        vx: rnd(-3.4, 3.4),
        vy: -rnd(1, 5),
      }));
    if (d.out === "spark2")
      add("spark", 14, () => ({
        l: rnd(0.3, 0.8),
        c: pick(["#ffd24a", "#ff8a3a"]),
      }));
    if (d.out === "tire")
      add("tire", first ? 2 : 1, () => ({
        l: 3,
        s: 0.24,
        vy: -rnd(3, 6),
        vx: rnd(-4, 4),
      }));
    if (d.out === "flower") {
      add("flower", first ? 12 : 5, () => ({
        l: rnd(1.2, 2.4),
        s: rnd(0.06, 0.1),
        c: pick(["#ff7aa2", "#ffd34d", "#fff"]),
      }));
      add("wet", 14, () => ({
        l: rnd(0.4, 0.9),
        s: rnd(0.02, 0.05),
        c: "#bfe4ff",
      }));
    }
    if (d.out === "trash")
      add("trash", first ? 18 : 7, (i) => ({
        l: rnd(1.6, 3),
        s: rnd(0.07, 0.12),
        v: i % 4,
        vx: rnd(-3, 3),
        vy: -rnd(1, 5),
      }));
    if (d.out === "stew") {
      add("wet", 18, () => ({
        l: rnd(0.5, 1.1),
        s: rnd(0.03, 0.07),
        c: "#d98a34",
      }));
      add("chip", 12, () => ({
        l: rnd(1, 2),
        s: rnd(0.05, 0.08),
        c: pick(["#f07a24", "#f4e2a6", "#7ba23f", "#8a4a26"]),
      }));
    }
    if (d.out === "box")
      add("box", first ? 26 : 9, () => ({
        l: 3,
        s: rnd(0.13, 0.24),
        vx: rnd(-3.4, 3.4),
        vy: -rnd(1, 6),
        w: rnd(-5, 5),
      }));
    if (d.out === "foam")
      add("foam", first ? 34 : 12, () => ({
        l: rnd(1.6, 3),
        s: rnd(0.05, 0.09),
        p: rnd(0, 6),
        vy: -rnd(1, 4.4),
        vx: rnd(-2.6, 2.6),
      }));
    if (d.out === "chip2")
      add("chip", 14, () => ({
        l: rnd(0.6, 1.4),
        c: pick(["#8d969c", "#c9d0d5"]),
        s: rnd(0.05, 0.1),
      }));
    if (d.out === "can")
      add("can", first ? 14 : 5, () => ({
        l: 3,
        s: 0.09,
        c: pick(["#e2452f", "#f2b81d", "#3aa15c", "#7a4fc0"]),
      }));
    if (d.elec) add("spark", 7, () => ({ l: rnd(0.2, 0.5), c: "#ffe08a" }));
    if (mode === 2 && first)
      fx.push({
        k: "fire",
        X,
        Y,
        z: z - 0.02,
        vx: rnd(-0.3, 0.3),
        vy: -1.5,
        l: 1.5,
        s: 0.55,
        p: rnd(0, 6),
        r: 0,
        w: 0,
      });

    if (d.out === "glass" || q.n === "car")
      add("glass", first ? 10 : 3, () => ({ s: rnd(0.07, 0.19) }));
    if (d.out === "oil" || q.n === "bike")
      add("wet", 21, () => ({ s: rnd(0.02, 0.076), c: "#21180be9" }));
    if (d.out === "dust" || d.out === "can")
      add("mist", 9, () => ({
        s: rnd(0.12, 0.34),
        c: d.out === "can" ? "#d2faffac" : "#d1c4afbf",
      }));
    if (d.out === "fiber" || d.out === "saw" || q.n === "vase")
      add("fiber", 22, () => ({
        s: rnd(0.025, 0.115),
        c:
          q.n === "vase"
            ? "#683614"
            : d.out === "fiber"
              ? "#c2cee3"
              : "#d3945d",
      }));
    if (q.n === "boxes") add("box", 5, () => ({ s: rnd(0.1, 0.18) }));

    cutSnd(q);
  }
  let mode = -1,
    left = 0,
    num = 0,
    cuts = 0,
    combo = 0,
    comboT = 0,
    speed = 0,
    next = 0,
    rows = 0,
    move0 = 0,
    over = 0,
    hitT = 9,
    big = null,
    strokeN = 0;
  let hp = 3,
    safe = 0,
    mask = null,
    stickT = 0;
  let stopT = 0,
    zone = -1,
    stepN = 0,
    passT = 0,
    near = 0,
    best1 = 0;
  const ZONE = ["住宅街", "商店街", "工事中", "駅前"];
  function onCut(q) {
    if (!over && !course.firing) {
      const bonus = rules.closeXP.find(([z]) => q.z <= z)?.[1] || 0;
      const points = (q.side ? rules.sideBonus : 0) + bonus;
      course.gauge += points;
      if (bonus) course.xp = { points, until: t + 0.62 };
      course.charge = Math.min(rules.frenzyCost, course.charge + 1);
    }
    num++;
    if (mode === 1 && !over) {
      const b = DEF[q.n].big || 0;
      if (b) {
        if (!q.side) stopT = b === 2 ? 0.09 : 0.04;
      }
      if (b === 2) {
        say("大物、一刀両断！");
        shake = 14;
        flash = 0.25;
        rubble(0.9, 0.5);
      }
      best1 = Math.max(best1, combo + 1);
      /* ぶつかる寸前で斬ると、一気に加速する */ if (
        q.z < 2 &&
        Math.abs(q.X) < (DEF[q.n].cw || DEF[q.n].w) / 2 + 0.35 &&
        !q.hit &&
        !q.side
      ) {
        near++;

        say("間一髪！");
      }
    }
    cuts++;
    combo++;
    comboT = rules.comboTime;
    if (skills[5] && combo % rules.streak === 0 && course.rush <= 0) {
      course.rush = rules.frenzy[skills[5]];
      say("疾風");
    }
    strokeN++;
    shake = Math.max(shake, q.side ? 2 : mode ? 6 : 3);
    if (mode > 0) {
      if (q.n !== "cone") flash = Math.max(flash, calm ? 0 : 0.1);
    }
    if (mode === 0 && strokeN >= 6) say("一閃 " + strokeN + "本！");
    else if (mode > 0 && combo % 10 === 0) say(combo + " 連斬！");
    hud();
  }
  const say = (s) => {
    big = { s, l: 1 };
  };
  let cur = { w: 0 };
  function start() {
    newRun();
    $("bar").value = 0;

    strokeN = 0;
    audio();
    phase = "run";
    mode = 1;
    dist =
      combo =
      comboT =
      best1 =
      over =
      cuts =
      num =
      stopT =
      shake =
      flash =
      safe =
      stickT =
        0;
    skills = [0, 0, 0, 0, 0, 0];
    chosen = shield = 0;
    mask = big = null;
    next = 0;
    sideCursor = 0;
    focusRow = -1;
    cleared.clear();
    world.reset();
    prefetch(0);
    $("quit").hidden = false;

    stepN = 0;
    speed = rules.speeds[0];
    hp = rules.lives;
    zone = 0;
    hitT = 9;

    fx = [];
    trail = [];
    items = [];
    stagePool = [];
    cam = { x: 0, y: 0 };
    $("menu").hidden = true;
    $("hud").hidden = false;
    hud();
    ready();
  }
  function hud() {
    updateBurst();
    $("hp").innerHTML =
      [1, 2, 3]
        .map((i) => '<i class="' + (i <= hp ? "on" : "") + '"></i>')
        .join("") + '<i class="iron"></i>'.repeat(shield);
    if (course.lid) $("hp").innerHTML += '<i class="lid"></i>';
    $("hud").classList.toggle("danger", hp === 1);
    if (tone)
      tone.frequency.setTargetAtTime(
        hp === 1 ? 1650 : 21000,
        ac.currentTime,
        0.06,
      );
    $("hp").setAttribute("aria-label", "残り " + hp + " 回");
    $("num").textContent = Math.floor(dist) + " m";
    $("place").textContent = ZONE[zone];
  }
  const zoneAt = (d) => Math.min(3, Math.floor(d / 125));

  // Course balance. Distances in metres, times in seconds. Each schedule
  // entry is [activation, encounter station, targets with x and depth offsets].
  const rules = {
    end: 500,
    speeds: [7, 7, 10, 12, 14],
    ramp: 24,
    airLead: 21,
    airArc: 0.42,
    airDrift: 0.48,
    airTurn: 0.28,
    section: 100,
    lives: 3,
    immunity: 1.6,
    reach: 16,
    meter: 250,
    perMetre: 1,
    sideBonus: 3,
    closeXP: [
      [3, 9],
      [5, 5],
      [9, 2],
    ],
    frenzyCost: 25,
    volleyInterval: 0.12,
    increment: 20,
    rest: 1.5,
    cap: 3,
    echoDelay: 0.12,
    lanes: [1, 2, 3, 5],
    laneGap: 23,
    recharge: [0, 400, 300, 200],
    reflex: [0, 12, 9, 6],
    focusTime: 0.5,
    focusRate: 0.23,
    trigger: 4.7,
    attraction: [0, 0.17, 0.32, 0.46],
    frenzy: [0, 1.5, 2, 3],
    streak: 50,
    comboTime: 1.55,
    change: 400,
    signal: 1.2,
    vendingHealth: 3,
    repeatHit: 0.095,
    canSpeed: 5,
    canCount: 16,
    poleTime: 0.86,
    med: 440,
    lid: 177,
    schedule: [
      [60, 77, "bike"],
      [77, 95, "car"],
      [111, 126, "flyer"],
      [126, 141, "test"],
      [141, 156, "pants"],
      [156, 171, "vase"],
      [171, 186, "bucket"],
      [186, 200, "pot"],
      [200, 229, "car:.94"],
      [200, 215, "kotatsu"],
      [270, 285, "fridge"],
      [271, 299, "truck:-.72"],
      [285, 299, "drum:1.22:1"],
      [300, 315, "bath"],
      [301, 328, "car:-.76 bike:.77:2"],
      [321, 349, "car:-.55"],
      [329, 345, "desk:-.27 chair:1.04:1"],
      [345, 363, "bike:.62 drum:-1.3:1"],
      [349, 366, "cone:-1.68"],
      [360, 380, "piano"],
      [370, 395, "bike:-.68 car:.86:3"],
      [415, 427, "fallpole"],
      [430, 444, "mailbeast"],
      [450, 464, "mailbeast:-1.04 mailbeast:1.04"],
      [470, 498, "dispenser"],
    ],
  };
  const waves = rules.schedule.map(([start, at, names]) => {
    const entries = names.split(" ").map((s) => {
      const [n, x = 0, z = 0] = s.split(":");
      return { n, x: +x, z: +z };
    });
    return [start, entries.map((e) => e.n), entries, at];
  });
  const airborne = new Set(["pants", "test", "flyer", "pot", "vase", "bucket"]);
  const enemies = new Set(["fallpole", "mailbeast", "dispenser"]);
  const course = {};
  function newRun() {
    Object.assign(course, {
      gauge: 0,
      need: rules.meter,
      rest: 0,
      lid: false,
      armorAt: Infinity,
      focus: 0,
      cool: 0,
      rush: 0,
      med: false,
      lidGiven: false,
      streak: 0,
      portal: 0,
      charge: 0,
      volley: 0,
      nextVolley: 0,
      xp: null,
      echoes: [],
      effects: [],
      wires: new Set(),
      pulse: 0,
      lastX: null,
    });
  }
  const easeIn = (x) => {
    const u = clamp(x, 0, 1);
    return u * u * (3 - 2 * u);
  };
  function releaseRow([start, , entries, at], prev) {
    for (const { n, x, z } of entries) {
      const depth = at + z - prev;
      const q = make(n, x, depth, {
        start,
        station: at + z,
        origin: x,
        enemy: enemies.has(n),
        air: airborne.has(n),
        age0: 0,
        health: n === "dispenser" ? rules.vendingHealth : 1,
        lastStrike: -10,
      });
      if (q.air) q.direction = next % 2 ? 1 : -1;
      if (n === "fallpole") {
        const p = world.props.find((p) => p.id === 52 && p.z === at);
        if (p) {
          world.cut(p);
          cleared.add(p);
          items = items.filter((o) => o.side !== p || o.cut);
        }
      }
      items.push(q);
    }
  }
  function spawnLoot(n, at, x, prev) {
    items.push(
      make(n, x, at - prev, {
        bonus: true,
        y: -0.66,
        start: dist,
        station: at,
      }),
    );
  }
  function pickup(q) {
    if (q.n === "aid") {
      hp = Math.min(rules.lives, hp + 1);
      say("応急手当");
    } else {
      course.lid = true;
      say("鍋のふた");
    }
    osc("sine", 460, 820, 0.13, 0.32);
    hud();
  }
  const perks = [
    ["二の太刀", "追撃が出る"],
    ["多重斬り", "斬撃が増える"],
    ["鉄の額", "一度防ぐ"],
    ["見切り", "直前に減速"],
    ["磁石", "左右を引き寄せる"],
    ["疾風", "50連斬で無敵"],
  ];
  const icons = [
    '<path d="M8 56 60 7 34 44ZM32 58 74 20 57 49Z"/>',
    '<path d="M2 51 47 4 14 48ZM16 58 61 11 28 55ZM30 65 75 18 42 62Z"/>',
    '<path d="M40 5 68 15V33Q67 51 40 62 13 51 12 33V15Z" fill="none"/><path d="M40 13 59 20V33Q56 46 40 53Z"/>',
    '<path d="M5 34Q39-5 75 34 39 72 5 34Z" fill="none"/><circle cx="40" cy="34" r="12"/><path d="M40 1V8M40 58V65" fill="none"/>',
    '<path d="M14 12V35a26 26 0 0 0 52 0V12H51V35a11 11 0 0 1-22 0V12Z" fill="none"/><path d="M16 13h12v10H16zM52 13h12v10H52z"/>',
    '<path d="M36 7h29L42 28h23L18 61l14-24H16Z"/><path d="M5 16h20M2 27h12M4 47h13" fill="none"/>',
  ];
  function clearInput() {
    inp.on = false;
    inp.id = null;
    inp.l = null;
    trail = [];
    for (const q of items) q.in = null;
  }
  function panel(state, title, tag, sub, button) {
    clearInput();
    phase = state;
    $("menu").hidden = false;
    $("hud").hidden = true;
    $("ttl").textContent = title;
    $("tag").textContent = tag;
    $("sub").textContent = sub;
    $("go").textContent = button;
    $("choices").replaceChildren();
    $("go").hidden = !button;
    $("quit2").hidden = state !== "pause" && state !== "pick";
  }
  function pickSkill() {
    const end = dist >= rules.end;
    if (!end) {
      course.gauge -= course.need;
      course.need += rules.increment;
      chosen++;
    }
    panel(
      "pick",
      "奥義",
      end ? "500 m　妖怪街への門" : Math.floor(dist) + " m　通過",
      "ひとつ選んでください",
      "",
    );
    for (const [group, index] of [
      [0, 0],
      [1, 2],
      [2, 4],
    ]) {
      let ids = [index, index + 1].filter((id) => skills[id] < rules.cap);
      if (!ids.length) continue;
      let id = group === 1 && hp === 1 && ids.includes(2) ? 2 : pick(ids);
      const b = document.createElement("button");
      b.className = "skill tone" + group;
      b.innerHTML =
        '<svg aria-hidden="true" viewBox="0 0 80 68" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="3">' +
        icons[id] +
        "</svg><strong>" +
        perks[id][0] +
        "</strong><small>" +
        (id === 1
          ? "同時に" + rules.lanes[skills[1] + 1] + "本斬る"
          : perks[id][1]) +
        "</small><span>Lv." +
        skills[id] +
        "</span>";
      b.onclick = () => {
        skills[id]++;
        if (id === 2) {
          shield = 1;
          course.armorAt = Infinity;
        }
        ready();
        if (end) {
          mine = cuts;
          result();
          return;
        }
        course.rest = rules.rest;
        course.echoes = [];
        resume();
      };
      $("choices").append(b);
    }
  }
  function result() {
    skills.fill(0);
    newRun();
    shield = 0;
    if (tone) tone.frequency.setTargetAtTime(21000, ac.currentTime, 0.06);
    let best = 0;
    const m = Math.floor(dist);
    try {
      const key = "zubaban-dash-city-best";
      best = Math.max(m, Number(localStorage.getItem(key)) || 0);
      localStorage.setItem(key, best);
    } catch {}
    panel(
      "result",
      m + " m",
      m === 500 ? "街　走破" : "街　" + ZONE[zone],
      mine + "個を斬った　最大" + best1 + "連斬　最高" + best + "m",
      "もう一回ズバる",
    );
    mode = -1;
  }
  function resume() {
    audio();
    phase = "run";
    $("menu").hidden = true;
    $("hud").hidden = false;
    hud();
    last = performance.now();
  }
  function pause() {
    if (phase === "run" && !over)
      panel("pause", "一時停止", Math.floor(dist) + " m", ZONE[zone], "再開");
  }
  $("pause").onclick = pause;
  $("quit").onclick = $("quit2").onclick = () => {
    mine = cuts;
    result();
  };
  $("go").onclick = () => (phase === "pause" ? resume() : start());
  $("snd").onclick = () => {
    audio();
    mute = !mute;
    $("snd").textContent = mute ? "音 なし" : "音 あり";
    if (master) master.gain.value = mute ? 0 : 0.9;
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pause();
      ac?.suspend();
    }
  });
  addEventListener("blur", pause);

  let mine = 0;
  function finish(ko) {
    mine = cuts;
    clearInput();
    inp.on = false;
    for (const q of items) q.in = null;
    $("quit").hidden = true;
    over = 0.001;
    $("hud").hidden = true;
    chin();
  }
  /* 時間切れ：チン。一拍おいて、残りが全部いっせいに割れる */
  function finale() {
    mask = null;
    flash = calm ? 0 : 0.4;
    shake = calm ? 0 : 14;
    rubble(1.3, 0.8);
    const L = items.filter((q) => !q.cut && q.z < 14);
    for (const q of L) {
      const y = -rnd(0.4, Math.min(2.4, -DEF[q.n].b[1] * 0.8)),
        a = rnd(-0.5, 0.5);
      split(q, [-3, y - 3 * a], [3, y + 3 * a]);
    }
    big = { s: "バババーン！", l: 1.5 };
  }
  function safeHit(q) {
    if (safe > 0 || course.rest > 0 || course.rush > 0) return;
    safe = rules.immunity;
    if (course.lid) {
      course.lid = false;
      say("ふたで防いだ");
      chin();
    } else if (shield) {
      shield = 0;
      course.armorAt = dist + rules.recharge[skills[2]];
      say("鉄の額");
      chin();
    } else {
      hp--;
      combo = 0;
      hitT = 0;
      shake = calm ? 0 : 8;
      nz("lowpass", 420, 50, 1.4, 0.28, 1.15, 0, true, 0.001, true);
      if (DEF[q.n].stick) {
        mask = { tex: q.tex, l: 0.32, r: 0.26 };
        say("ペタッ");
      } else say("ゴンッ！");
      if (!hp) finish(true);
    }
    hud();
  }
  function shot(q, n, dir) {
    const can = n === "soda";
    const round = make(n, q.X, q.z - 0.14, {
      bullet: true,
      owner: q.id,
      source: q.X,
      aim: dir,
      y: can ? -1.23 : -1.16,
      range: q.z,
      flySpeed: can ? rules.canSpeed : 3,
      spin2: dir < 0 ? -4 : 4,
    });
    items.push(round);
    nz("bandpass", can ? 1030 : 590, 132, 0.9, 0.23, 0.56);
  }
  function tickObject(q, dt) {
    const d = DEF[q.n];
    if (q.side) {
      if (q.side.id === 54) return;
      q.X =
        q.side.x *
        (1 - (rules.attraction[skills[4]] || 0) * easeIn((20 - q.z) / 14));
      if (q.side.edges && q.z > 1) projectMachine(q);
      return;
    }
    if (q.bonus) {
      q.y = -0.7 - 0.055 * Math.sin(t * 4);
      return;
    }
    if (q.bullet) {
      q.z -= dt * q.flySpeed;
      const u = clamp(1 - q.z / q.range, 0, 1);
      q.X = q.source * (1 - u) + q.aim * u;
      q.y = -1.14 - 0.32 * Math.sin(Math.PI * u) + 0.085 * u;
      return;
    }
    const u = clamp((dist - q.start) / (q.station - q.start), 0, 1);
    q.age0 += dt;
    if (q.air) {
      q.z = q.station - dist + rules.airLead * (1 - u) ** 5;
      // Ease into the centre before the close approach so perspective
      // magnification does not send the target sideways at the last moment.
      const drift = 1 - easeIn(u / 0.83);
      q.X = q.direction * rules.airDrift * drift;
      q.y = -1.38 + d.h * 0.5 - rules.airArc * Math.sin(Math.PI * u) ** 2;
      q.r =
        q.direction *
        (d.stick
          ? 0.26 * Math.sin(u * TAU)
          : rules.airTurn * TAU * (easeIn(u) - 0.5));
    }
    if (q.n === "fridge") q.X = 1.43 * (1 - u) - 0.12;
    if (q.n === "piano") q.y = -7.8 * (1 - clamp((u - 0.29) / 0.46, 0, 1) ** 2);
    if (q.n === "piano" && !q.landed && q.y === 0) {
      q.landed = true;
      rubble(0.31, 0.36);
    }
    if (q.n === "fallpole") {
      const a = easeIn(q.age0 / rules.poleTime) * 1.25;
      q.r = -a;
      q.X = 2.83 - 4 * Math.sin(a);
      q.y = 4 * (1 - Math.cos(a));
    }
    if (q.n === "mailbeast") {
      q.X = q.origin * (1 - 0.82 * easeIn(u));
      if (!q.fired && q.age0 >= 0.31) {
        q.fired = true;
        shot(q, "letters", q.origin * 0.18);
      }
    }
    if (q.n === "dispenser") {
      q.r = 0;
      q.X = 0;
      q.y = 0;
      projectMachine(q);
      q.cabinet = q.P;
      if (!q.fired && q.age0 >= rules.signal) {
        q.fired = true;
        shot(q, "soda", 0);
      }
    }
  }
  function strike(q, a, b) {
    if (q.health > 1) {
      if (t - q.lastStrike < rules.repeatHit) return false;
      q.lastStrike = t;
      q.health--;
      q.scars ??= [];
      q.scars.push([a, b]);
      cutSnd(q);
      nz("bandpass", 720, 120, 0.6, 0.18, 0.61);
      return false;
    }
    if (q.n === "dispenser" && t - q.lastStrike < rules.repeatHit) return false;
    if (q.n === "dispenser") {
      for (let i = 0; i < rules.canCount; i++)
        fx.push({
          k: "spill",
          X: q.X + rnd(-0.5, 0.5),
          Y: -rnd(0.25, 1.54),
          z: q.z,
          vx: rnd(-4, 4),
          vy: -rnd(0.4, 3.2),
          w: rnd(-11, 11),
          r: rnd(0, 6),
          l: 0.72,
          s: 0.32,
        });
    }
    return split(q, a, b);
  }
  function sweep(q, a, b) {
    if (q.cut || q.life || (q.n === "piano" && q.y < -4)) return;
    strike(q, a, b);
  }
  function wireHit(a, b) {
    if (!a || !b) return;
    const cross = (u, v, w) =>
      (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
    for (const p of world.props) {
      if (
        !p.wire ||
        p.z + 16 < dist + 1 ||
        p.z > dist + reach() ||
        cleared.has(p) ||
        cleared.has(p.nextPole) ||
        course.wires.has(p)
      )
        continue;
      for (const [dx, h] of [
        [-0.83, 7.76],
        [0.83, 7.76],
        [0.27, 7.13],
      ]) {
        let l = null;
        for (let k = 0; k <= 8; k++) {
          const z = p.z + k * 2 - dist;
          if (z < 0.5) continue;
          const r = toS(
            (p.x + dx) *
              (1 - (rules.attraction[skills[4]] || 0) * easeIn((20 - z) / 14)),
            -h + 0.39 * Math.sin((Math.PI * k) / 8),
            z,
          );
          if (
            l &&
            cross(a, b, l) * cross(a, b, r) < 0 &&
            cross(l, r, a) * cross(l, r, b) < 0
          ) {
            world.snip(p);
            course.wires.add(p);
            onCut({ n: "sign", side: p, X: p.x, z });
            cutSnd({ n: "wire", side: p });
            return;
          }
          l = r;
        }
      }
    }
  }

  function updateBurst() {
    const el = $("shred"),
      full = course.charge === rules.frenzyCost;
    el.disabled = !full || over > 0 || course.rest > 0 || course.volley > 0;
    if (el.dataset.count === String(course.charge)) return;
    el.dataset.count = course.charge;
    el.textContent = full
      ? "千切り"
      : "千切り " + course.charge + "/" + rules.frenzyCost;
    el.style.setProperty(
      "--ready",
      (100 * course.charge) / rules.frenzyCost + "%",
    );
  }
  function fireBurst() {
    if (
      phase !== "run" ||
      over ||
      course.rest ||
      course.volley ||
      course.charge < rules.frenzyCost
    )
      return;
    audio();
    course.charge = 0;
    course.volley = 3;
    course.nextVolley = t;
    updateBurst();
    volleyStep();
  }
  $("shred").onclick = fireBurst;
  function volleyStep() {
    if (!course.volley || t < course.nextVolley || over) return;
    const pass = 3 - course.volley--;
    course.nextVolley = t + rules.volleyInterval;
    const slope = [0.22, -0.25, 0.06][pass];
    for (let j = 0; j < 8; j++) {
      const y = (H * (j + 0.35)) / 8;
      course.effects.push({
        a: [0, y - W * slope * 0.5],
        b: [W, y + W * slope * 0.5],
        life: 0.13,
      });
    }
    nz("bandpass", 5200, 650, 0.7, 0.15, 0.56);
    course.firing = true;
    for (const q of items.slice()) {
      if (
        q.cut ||
        q.z < 0.8 ||
        q.z > 26 ||
        (q.n === "dispenser" && q.age0 < 0.5)
      )
        continue;
      const [x, y] = toG(q, q.c);
      if (
        q.side &&
        (x < -sc(q.z) * DEF[q.n].w * 0.5 || x > W + sc(q.z) * DEF[q.n].w * 0.5)
      )
        continue;
      const a = toL(q, [x - W, y - W * slope]),
        b = toL(q, [x + W, y + W * slope]);
      strike(q, a, b);
    }
    course.firing = false;
    updateBurst();
  }
  function updateSkills(dt) {
    volleyStep();
    course.focus = Math.max(0, course.focus - dt);
    course.cool = Math.max(0, course.cool - dt);
    course.rush = Math.max(0, course.rush - dt);
    if (!shield && skills[2] && dist >= course.armorAt) {
      shield = 1;
      course.armorAt = Infinity;
      hud();
    }
    if (
      skills[3] &&
      course.cool <= 0 &&
      safe <= 0 &&
      !course.rest &&
      !course.rush &&
      items.some(
        (q) =>
          !q.cut && !q.side && !q.bonus && q.z > 1.15 && q.z < rules.trigger,
      )
    ) {
      course.focus = rules.focusTime;
      course.cool = rules.reflex[skills[3]];
      say("見切り");
    }
    while (course.echoes.length && course.echoes[0].due <= t) {
      const { a, b, path } = course.echoes.shift();
      extraStroke(a, b, path);
    }
    course.effects = course.effects.filter((e) => (e.life -= dt) > 0);
  }
  function extraStroke(a, b, path) {
    if (course.effects.length < 128) course.effects.push({ a, b, life: 0.105 });
    for (const q of items.slice()) {
      if (q.cut || q.z > reach() || q.z < 0.8 || (q.n === "piano" && q.y < -4))
        continue;
      let first = path.get(q),
        m = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 3));
      for (let j = 0; j <= m; j++) {
        const p = [
          a[0] + ((b[0] - a[0]) * j) / m,
          a[1] + ((b[1] - a[1]) * j) / m,
        ];
        if (inside(q, p)) {
          if (!first) {
            first = toL(q, a);
            path.set(q, first);
          }
        } else if (first) {
          path.delete(q);
          strike(q, first, toL(q, b));
          break;
        }
      }
    }
  }
  function chooseWhenReady() {
    if (over || phase !== "run") return;
    if (dist >= rules.end) {
      dist = rules.end;
      pickSkill();
      return;
    }
    if (
      course.volley ||
      course.gauge + 1e-6 < course.need ||
      course.rest ||
      dist > rules.end - 3
    )
      return;
    if (
      items.some(
        (q) =>
          !q.cut &&
          (q.enemy || q.bullet || (!q.side && !q.bonus && q.z < rules.trigger)),
      )
    )
      return;
    pickSkill();
  }
  function advance(dt) {
    const adv = over ? 0 : Math.min(speed * dt, rules.end - dist);
    const prev = dist;
    dist += adv;
    course.gauge += adv * rules.perMetre;
    $("meter").value = course.gauge;
    $("meter").max = course.need;
    $("total").textContent = combo > 1 ? combo + " 連斬" : "";
    if (!over && !course.lidGiven && dist >= rules.lid - 15) {
      course.lidGiven = true;
      spawnLoot("lid", rules.lid, -1.68, prev);
    }
    if (
      !over &&
      !course.med &&
      hp < rules.lives &&
      dist >= rules.med - 13 &&
      dist < rules.med - 2
    ) {
      course.med = true;
      spawnLoot("aid", rules.med, 1.71, prev);
      items.push(
        make("bike", -0.27, rules.med - prev, {
          start: dist,
          station: rules.med,
          aidGuard: true,
        }),
      );
    }

    if (!over) {
      addSides(prev);
      while (next < waves.length && waves[next][0] <= dist + 1e-7)
        releaseRow(waves[next++], prev);
      if (focusRow < 0 || dist > waves[focusRow][0] + 5) {
        focusRow = Math.min(waves.length - 1, focusRow + 1);
        if (focusRow < waves.length - 1) prefetch(focusRow);
      }
    }
    if (
      Math.floor((prev + 13) / 16) !== Math.floor((dist + 13) / 16) ||
      Math.floor((prev + 6) / 16) !== Math.floor((dist + 6) / 16)
    )
      nz("bandpass", 740, 166, 0.86, 0.26, 0.14, 0, false, 0.075);
    if (zoneAt(dist) !== zone) {
      zone = zoneAt(dist);
      say(ZONE[zone]);
      hud();
    }
    if (dist - stepN >= 2.72) {
      stepN = dist;
      nz("lowpass", 190, 70, 1, 0.05, 0.28, 0, false, 0.002, true);
    }
    cam.y = 0;
    cam.x = calm ? 0 : Math.sin(dist * 0.14) * 0.035;
    $("num").textContent = Math.floor(dist) + " m";
    $("bar").value = dist;
    return adv;
  }

  const inp = { id: null, on: false, l: null, at: 0, len: 0 },
    toW = (e) => [e.clientX / S, e.clientY / S];
  const inside = (q, p) => {
    const [x, y] = toL(q, p),
      P = q.P;
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        k = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      if (k === 0) continue;
      if (s && Math.sign(k) !== s) return false;
      s = Math.sign(k);
    }
    const D = DEF[q.n],
      A = D.al;
    if (!A || q.cabinet || q.side?.edges) return true;
    /* 絵の透明な所は素通りする。支柱の横の空中を斬っても当たらない */ const u =
        Math.round((x - D.b[0]) * PM),
      v = Math.round((y - D.b[1]) * PM),
      R = Math.min(9, Math.round((2.2 / sc(q.z)) * PM));
    for (let i = -R; i <= R; i += Math.max(1, R))
      if (
        u + i >= 0 &&
        u + i < A.w &&
        v >= 0 &&
        v < A.h &&
        A.d[(v * A.w + u + i) * 4 + 3] > 40
      )
        return true;
    return false;
  };
  const reach = () => rules.reach;
  function pt(p) {
    const R = reach();
    for (const q of items.slice()) {
      if (q.cut || (q.n === "piano" && q.y < -4)) continue;
      if (q.z > R || q.z < 0.8) {
        q.in = null;
        continue;
      }
      const h = inside(q, p);
      if (h && !q.in) q.in = toL(q, inp.l || p);
      else if (!h && q.in) {
        const a = q.in;
        q.in = null;
        sweep(q, a, toL(q, p));
      }
    }
    inp.l = p;
  }
  function move(e) {
    const p = toW(e);
    trail.push({ x: p[0], y: p[1], l: 0.075 });
    if (!inp.l) {
      inp.parallel = Array.from(
        { length: rules.lanes[skills[1]] - 1 },
        () => new WeakMap(),
      );
      inp.paths = Array.from({ length: skills[0] }, () => new WeakMap());
      pt(p);
      return;
    }
    const l = inp.l,
      d = hyp(p[0] - l[0], p[1] - l[1]),
      n = Math.max(1, Math.ceil(d / 2.5)),
      sx = Math.sign(p[0] - l[0]);
    if (sx && d > 2 && sx !== inp.sx) {
      trail = trail.slice(-2);
      inp.sx = sx;
      strokeN = 0;
    }

    if (d > 2) {
      wireHit(l, p);
      for (let i = 1; i <= skills[0]; i++) {
        const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 15,
          dx = (-(p[1] - l[1]) / d) * off,
          dy = ((p[0] - l[0]) / d) * off;
        course.echoes.push({
          path: inp.paths[i - 1],
          a: [l[0] + dx, l[1] + dy],
          b: [p[0] + dx, p[1] + dy],
          due: t + rules.echoDelay * i,
        });
      }
      if (skills[0]) course.echoes.sort((a, b) => a.due - b.due);
    }
    inp.len += d;
    inp.at = t;
    for (let i = 1; i <= n; i++)
      pt([l[0] + ((p[0] - l[0]) * i) / n, l[1] + ((p[1] - l[1]) * i) / n]);
    if (skills[1] && d > 0.35) {
      const dx = (p[0] - l[0]) / d,
        dy = (p[1] - l[1]) / d;
      const sign = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy);
      for (const [i, path] of inp.parallel.entries()) {
        const offset = rules.laneGap * (i % 2 ? -1 : 1) * (1 + (i >> 1)) * sign;
        extraStroke(
          [l[0] - dy * offset, l[1] + dx * offset],
          [p[0] - dy * offset, p[1] + dx * offset],
          path,
        );
      }
    }
  }
  cv.addEventListener("pointerdown", (e) => {
    if (course.rest > 0 || phase !== "run" || inp.on || mode < 0 || over)
      return;
    audio();
    inp.on = true;
    inp.id = e.pointerId;
    inp.l = null;
    inp.len = 0;
    strokeN = 0;
    for (const q of items) q.in = null;
    trail = [];
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
    move(e);
  });
  cv.addEventListener("pointermove", (e) => {
    if (!inp.on || e.pointerId !== inp.id || over) return;
    const l = e.getCoalescedEvents?.() || [];
    for (const q of l.length ? l : [e]) move(q);
  });
  const up = (e) => {
    if (e.pointerId === inp.id) {
      inp.on = false;
      /* 指が物の中で止まっても、半分より深く入っていれば斬り抜ける */ if (
        !over &&
        inp.l
      )
        for (const q of items.slice())
          if (q.in) {
            const a = q.in,
              e = toL(q, inp.l);
            q.in = null;
            if (hyp(e[0] - a[0], e[1] - a[1]) > 0.1) sweep(q, a, e);
          }
      for (const q of items) q.in = null;
    }
  };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
  function step(dt0) {
    if (course.rest > 0) {
      course.rest = Math.max(0, course.rest - dt0);
      if (!course.rest) updateBurst();
      return;
    }
    t += dt0;
    updateSkills(dt0);
    shake *= Math.exp(-8 * dt0);
    flash = Math.max(0, flash - dt0 * 3.5);
    for (const p of trail) p.l -= dt0;
    trail = trail.filter((p) => p.l > 0);
    if (big && (big.l -= dt0 * 1.2) <= 0) big = null;
    if (t - inp.at > 0.25) {
      inp.len *= Math.exp(-6 * dt0);
      strokeN = 0;
    }
    let dt = course.focus > 0 ? dt0 * rules.focusRate : dt0;
    if (stopT > 0 && !over) {
      stopT -= dt0;
      dt = 0;
    }
    if (mode < 0) {
      dt = dt0 * 0.5;
    }
    if (over) {
      const o = over;
      over += dt0;
      if (o < 0.5) {
        dt = 0;
        if (over >= 0.5) finale();
      } else {
        dt = dt0 * (over < 1.05 ? 0.22 : 1);
        if (over > 3) return result();
      }
    } else if (mode >= 0) {
      if (mode === 0) {
        left -= dt0;
        const s = Math.ceil(left);
        if ($("time").textContent != s) hud();
        if (left <= 0) return finish();
      }
      safe = Math.max(0, safe - dt0);
      if (mask && (mask.l -= dt0) <= 0) mask = null;
      comboT -= dt0;
      if (comboT <= 0) combo = 0;
    }
    hitT += dt0;
    const section = Math.min(
      rules.speeds.length - 1,
      Math.floor(dist / rules.section),
    );
    const from = rules.speeds[Math.max(0, section - 1)];
    speed =
      from +
      (rules.speeds[section] - from) *
        easeIn((dist - section * rules.section) / rules.ramp);
    const adv = advance(dt);
    for (const q of items) {
      if (q.life) {
        q.age += dt0;
        const u = q.age / q.life;
        const delta = dt0 / q.life;
        q.x += q.vx * delta * (0.22 + 1.56 * u);
        q.y += ((q.vy + 0.55 * u) * delta * H) / sc(q.z);
        q.r += delta * q.w;
        continue;
      }
      q.z -= adv;
      if (!q.cut && !over) tickObject(q, dt);
      if (q.spin2 && !q.cut) q.r += q.spin2 * dt;
      if (
        phase === "run" &&
        mode > 0 &&
        !over &&
        !q.cut &&
        q.z < 1.15 &&
        !q.side &&
        !q.bonus
      ) {
        safeHit(q);
        q.cut = true;
      }
    }
    for (const q of items)
      if (mode === 1 && !q.cut && !q.whoosh && q.z < 1.3) {
        q.whoosh = 1;
        if (t - passT > 0.1) {
          passT = t;
          nz("bandpass", 900, 300, 1.1, 0.16, 0.28, 0, false, 0.05);
        }
      }
    items = items.filter((q) =>
      q.life ? q.age < q.life : !q.cut && q.z > 0.45,
    );
    while (items.length > 150) {
      const i = items.findIndex((q) => q.free);
      if (i < 0) break;
      items.splice(i, 1);
    }
    items.sort((a, b) => b.z - a.z);
    for (const f of fx) {
      f.l -= dt;
      f.z -= Math.min(adv * 0.14, dt * f.z * 0.53);
      f.l = Math.min(f.l, 0.43);
      const G =
        f.k === "leaf"
          ? 0
          : f.k === "sheet"
            ? 1.6
            : f.k === "foam"
              ? 2.4
              : f.k === "conf"
                ? 3
                : f.k === "fire"
                  ? -1
                  : 9;
      f.vy += G * dt;
      if (f.k === "leaf") {
        f.vy = Math.min(1.1, f.vy + dt);
        f.X += Math.sin(t * 2.6 + f.p) * 0.8 * dt;
      }
      if (f.k === "sheet") {
        f.vy = Math.min(1.1, f.vy);
        f.vx *= 1 - 1.4 * dt;
        f.X += Math.sin(t * 3 + f.p) * 0.7 * dt;
      }
      f.X += f.vx * dt;
      f.Y += f.vy * dt;
      f.r += f.w * dt;
      if (f.Y > -0.03 && f.k !== "fire") {
        f.Y = -0.03;
        f.vy *= -0.35;
        f.vx *= 0.6;
        f.w *= 0.5;
      }
    }
    fx = fx.filter((f) => f.l > 0 && f.z > 0.5);
    if (fx.length > limit) fx.splice(0, fx.length - limit);
    chooseWhenReady();
  }
  function debris(f, p, k) {
    g.save();
    g.translate(...p);
    g.rotate(f.r);
    g.globalAlpha = clamp(f.l * 3, 0, 1);
    const size = Math.min(48, f.s * k);
    const id = {
      sheet: 0,
      box: 1,
      can: 2,
      tire: 3,
      glass: 6,
      flower: 7,
      trash: [4, 5, 8, 5][f.v],
    }[f.k];
    if (f.print) {
      const turn = Math.cos(t * 13 + f.p),
        a = turn > 0 ? f.print : f.reverse;
      g.scale(size, size * turn);
      g.beginPath();
      g.moveTo(-0.56, -0.39);
      g.lineTo(0.57, -0.24);
      g.lineTo(0.36, 0.12);
      g.lineTo(0.42, 0.15);
      g.lineTo(0.29, 0.28);
      g.lineTo(-0.32, 0.34);
      g.lineTo(-0.42, 0.22);
      g.lineTo(-0.39, 0.14);
      g.closePath();
      g.clip();
      g.drawImage(
        a,
        (f.u - 0.075) * a.width,
        (f.v - 0.13) * a.height,
        0.15 * a.width,
        0.26 * a.height,
        -0.58,
        -0.4,
        1.16,
        0.8,
      );
      g.fillStyle = turn < 0 ? "#39304633" : "#fffce419";
      g.fillRect(-0.6, -0.4, 1.2, 0.8);
    } else if (id != null) {
      const a = chips[id],
        w = size * (f.k === "sheet" ? 1 : 2);
      if (f.k === "sheet")
        g.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 2.4 + f.p)));
      g.drawImage(a, -w / 2, -w / 2, w, w);
    } else if (f.material || f.k === "conf" || f.k === "fiber") {
      const a = f.material,
        h = size * (f.k === "fiber" ? 0.09 : 0.76) * Math.cos(t * 8 + f.w);
      g.beginPath();
      g.moveTo(-size, -h * 0.54);
      g.lineTo(size * 0.7, -h);
      g.lineTo(size, 0.35 * h);
      g.lineTo(-0.43 * size, h);
      g.closePath();
      g.fillStyle = f.c || "#cbbaa7";
      g.fill();
      if (a) {
        g.clip();
        g.drawImage(
          a,
          (f.u - 0.05) * a.width,
          (f.v - 0.05) * a.height,
          0.1 * a.width,
          0.1 * a.height,
          -size,
          -size,
          2 * size,
          2 * size,
        );
        g.fillStyle = Math.sin(f.r) > 0.2 ? "#fff9eb38" : "#140d0744";
        g.fillRect(-size, -size, size * 2, size * 2);
      }
    } else if (f.k === "mist") {
      const m = g.createRadialGradient(0, 0, 0, 0, 0, size);
      m.addColorStop(0, f.c);
      m.addColorStop(1, "#ffffff00");
      g.fillStyle = m;
      g.fillRect(-size, -size, size * 2, size * 2);
    } else {
      g.fillStyle = f.c || "#fff8eb";
      g.beginPath();
      g.ellipse(0, 0, size, size * (f.k === "fiber" ? 0.04 : 0.52), 0, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  function details(q, d, k) {
    if (q.cut) return;
    const w = d.w,
      h = d.h;
    if (q.bonus) {
      g.save();
      g.lineWidth = 1.5 / k;
      g.shadowColor = "#d5f4ff";
      g.shadowBlur = 9;
      g.strokeStyle = "#fff";
      g.beginPath();
      g.arc(0, -h / 2, Math.max(w, h) * 0.72 + 4 / k, 0, TAU);
      g.stroke();
      g.restore();
    }
    if (q.n === "bath") {
      for (let i = 0; i < 10; i++) {
        const u = (t * 0.68 + i * 0.37) % 1,
          r = 0.17 + 0.34 * u,
          x = w * 0.34 * Math.sin(i * 3.83) + 0.09 * Math.sin(u * 4 + i),
          y = -h * 0.89 - u * 0.91;
        const v = g.createRadialGradient(x, y, 0, x, y, r);
        v.addColorStop(0, "rgba(246,251,255," + 0.24 * (1 - u) + ")");
        v.addColorStop(1, "#e8fcff00");
        g.fillStyle = v;
        g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    }
    if (q.n === "mailbeast") {
      g.save();
      g.globalCompositeOperation = "lighter";
      g.fillStyle = "#e972352d";
      g.fillRect(-0.28 * w, -0.78 * h, 0.56 * w, 0.105 * h);
      g.restore();
    }
    if (q.n === "dispenser") {
      if (!q.fired) {
        g.save();
        g.globalCompositeOperation = "lighter";
        const alpha = 0.5 + 0.22 * Math.sin(q.age0 * 10);
        const v = g.createRadialGradient(
          0,
          -h * 0.48,
          0,
          0,
          -h * 0.48,
          w * 0.71,
        );
        v.addColorStop(0, "rgba(255,110,35," + alpha + ")");
        v.addColorStop(1, "#ff480000");
        g.fillStyle = v;
        g.fillRect(-w, -h, w * 2, h);
        g.strokeStyle = "#ffdf86";
        g.lineWidth = 3 / k;
        g.beginPath();
        g.arc(
          0,
          -h * 0.49,
          w * 0.28,
          -Math.PI / 2,
          (q.age0 / rules.signal) * TAU - Math.PI / 2,
        );
        g.stroke();
        g.restore();
      }
      for (let i = 0; i < rules.vendingHealth; i++) {
        g.fillStyle = i < q.health ? "#ffeeaa" : "#361e34";
        g.fillRect((i - 1.5) * 0.37, -h - 0.2, 0.31, 0.095);
      }
      for (const [a, b] of q.scars || []) {
        g.beginPath();
        g.moveTo(...a);
        g.lineTo(...b);
        g.lineWidth = 0.059;
        g.strokeStyle = "#21171a";
        g.stroke();
        g.lineWidth = 0.014;
        g.strokeStyle = "#fff2ae";
        g.stroke();
      }
    }
  }
  function overlay() {
    g.save();
    for (const e of course.effects) {
      g.strokeStyle = "rgba(134,224,255," + e.life * 10 + ")";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(...e.a);
      g.lineTo(...e.b);
      g.stroke();
    }
    if (hp === 1 || course.rush > 0 || course.focus > 0) {
      g.strokeStyle =
        course.rush > 0 ? "#ffc636" : course.focus > 0 ? "#9aeaff" : "#e43132";
      g.lineWidth = 6;
      g.strokeRect(1, 1, W - 2, H - 2);
    }
    if (hp === 1) {
      g.strokeStyle = "#ef3428";
      g.lineWidth = 2;
      g.strokeRect(1, 1, W - 2, H - 2);
    }
    if (course.xp && course.xp.until > t) {
      g.save();
      g.globalAlpha = clamp((course.xp.until - t) * 4, 0, 1);
      g.fillStyle = "#ffe298";
      g.font = "bold 17px sans-serif";
      g.textAlign = "center";
      g.shadowColor = "#101526";
      g.shadowBlur = 4;
      g.fillText(
        "引きつけ +" + course.xp.points + " XP",
        CX,
        HY - H * 0.13 + (course.xp.until - t) * 24,
      );
      g.restore();
    }
    if (course.rest > 0) {
      g.fillStyle = "#071521bb";
      g.fillRect(CX - 76, HY - 36, 152, 42);
      g.fillStyle = "#fff";
      g.font = "bold 16px sans-serif";
      g.textAlign = "center";
      g.fillText("再開まで " + course.rest.toFixed(1) + " 秒", CX, HY - 10);
    }
    g.restore();
  }
  function gate() {
    if (dist < 489) return;
    const z = Math.max(0.46, rules.end - dist),
      k = sc(z),
      p = toS(0, -1.5, z),
      r = 2.49 * k;
    g.save();
    g.translate(...p);
    g.globalAlpha = easeIn((dist - 489) / 8);
    const color = g.createRadialGradient(0, 0, r * 0.24, 0, 0, r);
    color.addColorStop(0, "#1c113e22");
    color.addColorStop(0.82, "#6730b298");
    color.addColorStop(1, "#e1ceffbb");
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
    g.shadowBlur = 18;
    g.shadowColor = "#b482ff";
    g.strokeStyle = "#f1ebff";
    g.lineWidth = 3;
    g.stroke();
    g.rotate(t * 0.4);
    for (let i = 0; i < 12; i++) {
      g.rotate(TAU / 12);
      g.beginPath();
      g.arc(0, 0, r * 1.06, 0.05, 0.405);
      g.lineWidth = 1.5;
      g.strokeStyle = i % 2 ? "#d7acff" : "#96ecff";
      g.stroke();
    }
    g.restore();
  }
  function drawQ(q) {
    const k = sc(q.z),
      al = q.life
        ? Math.pow(clamp((q.life - q.age) / (q.life - 0.115), 0, 1), 1.5)
        : clamp((q.z - 0.5) / 0.7, 0, 1) * clamp((46 - q.z) / 19, 0, 1);
    if (al <= 0) return;
    const p = toS(q.X + q.c[0] + q.x, q.c[1] + q.y, q.z),
      d = DEF[q.n];
    g.save();
    g.globalAlpha = al;
    g.translate(p[0], p[1]);
    let r = q.r;
    if (q.n === "take0" && !q.cut) r += Math.sin(t * 1.3 + q.sway) * 0.004;
    g.rotate(r + rot(q.z));
    g.scale(k, k);
    if (q.n === "dispenser" && !q.cut) {
      const rise = 0.18 + 0.82 * easeIn(q.age0 / 0.5);
      g.translate(0, d.h * 0.5 * (1 - rise));
      g.scale(1, rise);
    }
    g.translate(-q.c[0], -q.c[1]);
    if (q.sp) g.drawImage(q.sp.c, q.sp.x, q.sp.y, q.sp.w, q.sp.h);
    else {
      if (q.n === "mailbeast" && q.age0 < 0.27) {
        const open = easeIn((q.age0 - 0.06) / 0.21);
        g.globalAlpha = al * (1 - open);
        g.drawImage(TEX.post[0], d.b[0], d.b[1], d.w, d.h);
        g.globalAlpha = al * open;
      }
      if (q.cabinet) machineFace(q, g, false);
      else g.drawImage(detail(q), d.b[0], d.b[1], d.w, d.h);
      details(q, d, k);
    }
    g.restore();
  }
  function render() {
    g.setTransform(dpr * S, 0, 0, dpr * S, 0, 0);

    g.clearRect(0, 0, W, H);
    const sh = calm ? 0 : shake * 0.42,
      sx = rnd(-sh, sh),
      sy = 0;
    const { tint, haze } = world.draw(
      dist,
      W,
      H,
      F,
      CX,
      HY,
      cam,
      sx,
      sy,
      speed,
      calm,
      rules.attraction[skills[4]] || 0,
      dist >= rules.change,
      t,
    );
    g.save();
    g.translate(sx, sy);
    const m = mode < 0 ? lastM : mode;
    lastM = m;
    gate();
    for (const q of items) {
      if (q.side && !q.cut) continue;
      if (!q.cut) {
        const [x, y] = toS(q.X, 0, q.z),
          k = sc(q.z),
          w = DEF[q.n].w;
        g.save();

        if (!q.fl) {
          const d = DEF[q.n];
          g.save();
          g.translate(x, y);
          g.transform(k, 0, -k * 0.51, k * Math.min(0.25, 1.45 / q.z), 0, 0);
          g.globalAlpha =
            0.32 * clamp(q.z - 0.5, 0, 1) * clamp((46 - q.z) / 19, 0, 1);
          g.drawImage(d.shadow, -d.w * 0.5, -d.h, d.w, d.h);
          g.restore();
        }
        g.translate(x + k * 0.03, y);
        g.scale((w * 0.75 + 0.14) * k, Math.min(0.3, w * 0.2) * k);
        g.globalAlpha = clamp((46 - q.z) / 19, 0, 1);
        const v = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        v.addColorStop(0, q.fl ? "#11101857" : "#0e0e18c7");
        v.addColorStop(1, "#15131d00");
        g.fillStyle = v;
        g.fillRect(-1, -1, 2, 2);
        g.restore();
      }
      drawQ(q);
    }
    g.save();
    g.globalCompositeOperation = "source-atop";
    g.fillStyle =
      "rgba(" +
      haze.map((x) => Math.round(255 * x)).join(",") +
      "," +
      (0.024 + Math.abs(tint[0] - 1) * 0.8) +
      ")";
    g.fillRect(-30, -30, W + 60, H + 60);
    g.restore();
    for (const f of fx) {
      const p = toS(f.X, f.Y, f.z),
        k = sc(f.z);
      if (f.k === "spill") {
        g.save();
        g.translate(...p);
        g.rotate(f.r);
        g.globalAlpha = clamp(f.l * 4, 0, 1);
        g.drawImage(DEF.soda.far, -k * 0.1, -k * 0.2, k * 0.2, k * 0.4);
        g.restore();
        continue;
      }
      if (f.k === "fire") {
        g.save();
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = clamp(f.l, 0, 1);
        const z = f.s * k * (1 + 0.12 * Math.sin(t * 14 + f.p));
        g.drawImage(
          puff,
          p[0] - z / 2 + Math.sin(t * 4 + f.p) * 8,
          p[1] - z * 0.6,
          z,
          z * 1.2,
        );
        g.restore();
        continue;
      }
      if (f.k === "spark") {
        g.strokeStyle = f.c;
        g.lineWidth = 2;
        g.globalAlpha = clamp(f.l * 4, 0, 1);
        g.beginPath();
        g.moveTo(p[0], p[1]);
        g.lineTo(p[0] - f.vx * k * 0.03, p[1] - f.vy * k * 0.03);
        g.stroke();
        g.globalAlpha = 1;
        continue;
      }
      debris(f, p, k);
    }
    overlay();
    if (mask) {
      const z = 330,
        q = mask.tex,
        k = z / Math.max(q.width, q.height);
      g.save();
      g.translate(
        CX + Math.sign(mask.r) * (1 - mask.l / 0.32) ** 2 * W,
        H * 0.5 - 110 * (1 - mask.l / 0.32),
      );
      g.rotate(mask.r * (1 + 7 * (1 - mask.l / 0.32)));
      g.globalAlpha = clamp(mask.l * 5, 0, 1) * 0.96;
      g.drawImage(
        q,
        (-q.width * k) / 2,
        (-q.height * k) / 2,
        q.width * k,
        q.height * k,
      );
      g.restore();
    }
    if (safe > 0 && mode > 0 && !over) {
      g.strokeStyle =
        "rgba(255,70,50," + (0.35 + 0.25 * Math.sin(t * 20)) + ")";
      g.lineWidth = 5;
      g.strokeRect(0, 0, W, H);
    }
    if (hitT < 0.35 && mode > 0) {
      g.fillStyle = "rgba(200,30,20," + (0.35 - hitT) + ")";
      g.fillRect(-40, -40, W + 80, H + 80);
    }
    if (trail.length > 1) {
      g.lineCap = "round";
      for (const [w, c, v] of mode === 2
        ? [
            [26, "#7a1cff", 0.3],
            [13, "#c14dff", 0.55],
            [5, "#fff", 0.95],
          ]
        : [
            [15, "#bfe6ff", 0.25],
            [7, "#fff", 0.95],
          ]) {
        g.strokeStyle = c;
        for (let i = 1; i < trail.length; i++) {
          const a = trail[i - 1],
            b = trail[i];
          g.globalAlpha = v * clamp(b.l * 12, 0, 1);
          g.lineWidth = 1 + (((w * b.l) / 0.115) * i) / trail.length;
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    }
    if (big) {
      const u = clamp((1.05 - Math.min(1.05, big.l % 1.5)) * 9, 0, 1),
        z = Math.min(38, (W * 0.78) / Math.max(4, big.s.length));
      g.save();
      g.translate(CX, H * 0.24);
      g.rotate(-0.05);
      g.scale(1.5 - 0.5 * u, 1.5 - 0.5 * u);
      g.globalAlpha = clamp(big.l * 3, 0, 1);
      g.font = "900 " + z + 'px "Hiragino Sans","Noto Sans JP",sans-serif';
      g.textAlign = "center";
      g.lineJoin = "round";
      g.lineWidth = z * 0.2;
      g.strokeStyle = "#1a0805";
      g.strokeText(big.s, 0, 0);
      g.fillStyle = big.s === "バババーン！" ? "#ff4a2e" : "#fff";
      g.fillText(big.s, 0, 0);
      g.restore();
    }
    if (!calm && flash > 0) {
      g.fillStyle = "rgba(255,255,255," + flash + ")";
      g.fillRect(-40, -40, W + 80, H + 80);
    }
    g.restore();
  }
  let lastM = 0;
  function size() {
    vw = innerWidth;
    vh = innerHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = vw * dpr;
    cv.height = vh * dpr;
    S = clamp(Math.min(vw / 390, vh / 700), 0.6, 2);
    W = vw / S;
    H = vh / S;
    CX = W / 2;
    HY = H * 0.44;
    F = Math.min(H * 0.74, Math.max(286, W * 0.58));
    $("street").width = cv.width;
    $("street").height = cv.height;
  }

  let last = performance.now(),
    slow = 0;
  function loop(n) {
    const dt = Math.min(0.04, (n - last) / 1000);
    last = n;
    if (phase === "run") {
      slow = clamp(slow + (dt > 0.026 ? 2 : -0.4), 0, 60);
      limit = slow > 22 ? 32 : 92;
      step(dt);
      render();
    }
    requestAnimationFrame(loop);
  }
  $("street").addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    pause();
  });
  $("street").addEventListener("webglcontextrestored", async () => {
    try {
      const old = world;
      world = streetScene($("street"));
      await world.load(async (name) => {
        const im = new Image();
        im.src = "./city/" + name + ".webp?run=2";
        await im.decode();
        return im;
      });
      await prepareSides();
      const remap = (p) => world.props[old.props.indexOf(p)];
      for (const q of items) if (q.side) q.side = remap(q.side);
      const past = Array.from(cleared, remap);
      cleared.clear();
      for (const p of course.wires) world.snip(remap(p));
      course.wires = new Set(Array.from(course.wires, remap));
      for (const p of past) {
        world.cut(p);
        cleared.add(p);
      }
      render();
    } catch (e) {
      console.error(e);
    }
  });
  size();
  addEventListener("resize", () => {
    size();
    if (phase !== "load") render();
  });
  art()
    .then(prepareSides)
    .then(() => {
      prefetch(0);
      phase = "title";
      $("go").disabled = false;
      $("go").textContent = "ズバる";
      zone = 0;
      newRun();
      DEF.fallpole = DEF.pole;
      TEX.fallpole = TEX.pole;
      render();
      requestAnimationFrame(loop);
    })
    .catch((e) => {
      console.error(e);
      phase = "failed";
      $("sub").textContent =
        "読み込めませんでした。通信状態を確認して再度お試しください。";
      $("go").textContent = "再読み込み";
      $("go").disabled = false;
      $("go").onclick = () => location.reload();
    });
})();
