"use strict";
// A visual/audio layer with its own clock and random stream. No input or score changes.
window.flair = (() => {
  const key = "zubaban-style",
    read = (k) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    };
  let extra = read(key) === "extra",
    seed = 82,
    pieces = [],
    history = [],
    last = 0,
    count = 0,
    frame = 0,
    mark = 0,
    cracks = [],
    shards = [],
    now = 0,
    hero = null,
    drum = 0,
    prev = 0,
    ending = 0,
    beat = 0,
    quiet = 0;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    sat = (x) => Math.max(0, Math.min(1, x));
  const layer = document.createElement("canvas"),
    g = layer.getContext("2d");
  layer.id = "flair";
  layer.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4";
  document.body.append(layer);
  let w,
    h,
    a,
    bus,
    mix,
    channel,
    source,
    reduce = false;
  function size() {
    let k = Math.min(devicePixelRatio, 1.5);
    w = innerWidth;
    h = innerHeight;
    layer.width = w * k;
    layer.height = h * k;
    g.setTransform(k, 0, 0, k, 0, 0);
  }
  addEventListener("resize", size);
  size();
  function audio(ctx, output, dest) {
    a = ctx;
    bus = output;
    mix = a.createGain();
    mix.gain.value = 0.52;
    mix.connect(bus);
    channel = a.createGain();
    channel.gain.value = 0;
    for (const time of [0.021, 0.068]) {
      const lag = a.createDelay(0.12);
      lag.delayTime.value = time;
      bus.connect(lag);
      lag.connect(channel);
    }
    channel.connect(dest);
    channel.gain.value = extra ? 0.18 : 0;
  }
  function toggle() {
    extra = !extra;
    if (channel) channel.gain.value = extra ? 0.18 : 0;
    try {
      localStorage.setItem(key, extra ? "extra" : "normal");
    } catch {}
    label();
  }
  function label() {
    for (let e of document.querySelectorAll("[data-compare]"))
      e.textContent = "演出を変えてもう一回　" + (extra ? "ふつう" : "過剰");
  }
  function reset(el) {
    if (source) source.style.removeProperty("translate");
    source = el;
    extra = read(key) ? read(key) === "extra" : extra;
    if (channel) channel.gain.value = extra ? 0.18 : 0;
    label();
    reduce =
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      read("kirihodai-feedback-motion") === "off";
    history = [];
    pieces = [];
    hero = null;
    cracks = [];
    shards = [];
    prev = count = mark = last = ending = beat = drum = quiet = 0;
    cancelAnimationFrame(frame);
    frame = 0;
    g.clearRect(0, 0, w, h);
    layer.hidden = !extra;
  }
  function kick(freq, amp, len, delay = 0) {
    if (!a || a.state !== "running" || !mix) return;
    const t = a.currentTime + delay,
      osc = a.createOscillator(),
      v = a.createGain();
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.29, t + len * 0.62);
    v.gain.setValueAtTime(0.001, t);
    v.gain.linearRampToValueAtTime(amp, t + 0.005);
    v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(v).connect(mix);
    osc.start(t);
    osc.stop(t + len + 0.01);
  }
  function burst(x, y, tex, n, power) {
    for (let i = 0; i < n; i++) {
      const r = rand() * 6.28,
        v = (0.15 + rand()) * power;
      pieces.push({
        x,
        y,
        vx: Math.cos(r) * v,
        vy: Math.sin(r) * v - 110,
        r,
        spin: (rand() - 0.5) * 15,
        age: 0,
        life: 0.28 + rand() * 0.5,
        size: 4 + rand() * 17,
        tex: i % 3 ? tex : null,
        u: rand() * 0.55 + 0.1,
        v: rand() * 0.55 + 0.1,
        color: ["#ffe8a1", "#ff5334", "#a0edff", "#fff"][i % 4],
      });
    }
    if (pieces.length > 200) pieces.splice(0, pieces.length - 200);
  }
  function fracture(x, y, split) {
    cracks = [];
    const len = Math.hypot(w, h);
    for (let i = 0; i < 14; i++) {
      let r = ((i + rand() * 0.6) * Math.PI) / 7,
        p = new Path2D();
      p.moveTo(x, y);
      for (let j = 1; j < 10; j++) {
        let u = x + (Math.cos(r) * j * len) / 9,
          v = y + (Math.sin(r) * j * len) / 9;
        p.lineTo(u, v);
        if (j % 2) {
          p.lineTo(u + Math.sin(r) * 45, v - Math.cos(r) * 45);
          p.moveTo(u, v);
        }
        r += rand() * 0.16 - 0.08;
      }
      cracks.push(p);
    }
    if (split && source) {
      let shot = document.createElement("canvas");
      shot.width = w;
      shot.height = h;
      shot.getContext("2d").drawImage(source, 0, 0, w, h);
      shards = Array.from({ length: 16 }, (_, i) => ({
        shot,
        r: (i * Math.PI) / 8,
        v: 0.45 + rand(),
        x,
        y,
      }));
    }
  }
  function hit(n, x = 0.5, y = 0.5, tex = null, big = false) {
    if (!extra || ending) return;
    now = performance.now();
    x = sat(x) * w;
    y = sat(y) * h;
    count = n || (now - last < 1250 ? count + 1 : 1);
    last = now;
    history.push(tex || source);

    if (count < prev) mark = 0;
    prev = count;
    const stage =
      count >= 100
        ? 4
        : count >= 50
          ? 3
          : count >= 30
            ? 2
            : count >= 10
              ? 1
              : 0;
    if (stage > mark) {
      mark = stage;
      beat = now;
      if (!reduce && stage >= 3) fracture(x, y, stage === 4);
    }
    if (
      big &&
      tex &&
      tex.width &&
      tex.height &&
      (!hero || now - hero.at > 680)
    ) {
      hero = { x, y, tex, at: now };
      quiet = now + 125;
      if (a && a.state === "running") {
        let gain = bus.gain,
          t = a.currentTime,
          original = gain.value;
        gain.cancelScheduledValues(t);
        gain.setValueAtTime(original, t);
        gain.linearRampToValueAtTime(0.0001, t + 0.012);
        gain.setValueAtTime(0.0001, t + 0.11);
        gain.linearRampToValueAtTime(original, t + 0.13);
      }
      kick(230, 1.3, 0.62, 0.13);
      kick(109, 0.89, 0.55, 0.15);
    } else burst(x, y, tex, 24, 330);
    if (now > drum && now >= quiet) {
      kick(158, 0.62, 0.29);
      kick(358, 0.23, 0.14, 0.014);
      if (count >= 10) kick(128, 0.44, 0.22, 0.047);
      if (count >= 30) kick(226, 0.3, 0.24, 0.082);
      drum = now + Math.max(78, 232 - count * 2);
    }
    schedule();
  }
  function schedule() {
    if (!frame) {
      layer.last = performance.now();
      frame = requestAnimationFrame(paint);
    }
  }
  function finale() {
    if (!extra || !history.length || ending) return;
    pieces = [];
    ending = performance.now();
    hero = null;
    last = 0;
    mark = 0;
    for (let [i, tex] of history.entries()) {
      if (!tex) continue;
      const width = 22 + rand() * 38;
      pieces.push({
        tex,
        size: width,
        whole: true,
        color: "#fff",
        x: rand() * w,
        y: -width,
        vx: rand() * 120 - 60,
        vy: h * 0.72,
        age: (-i * Math.max(0.9, history.length / 105)) / history.length,
        life: 1.45,
        spin: rand() * 5 - 2,
        r: 0,
      });
    }
    schedule();
  }
  function paint(ms) {
    frame = 0;
    let dt = Math.min(0.05, (ms - (layer.last || ms)) / 1000);
    layer.last = ms;
    const age = (ms - last) / 1000,
      z = (ms - beat) / 1000;
    g.clearRect(0, 0, w, h);
    g.save();
    if (source && !reduce)
      source.style.translate =
        mark && age < 0.17
          ? Math.sin(age * 120) * 3 * (1 - age / 0.17) + "px 0"
          : "";
    if (mark >= 2 && age < 0.48) {
      g.fillStyle = "rgba(255,68,12," + 0.105 * (1 - age / 0.48) + ")";
      g.fillRect(0, 0, w, h);
    }
    if (!reduce && z < 0.72 && beat) {
      for (let { shot, r, v, x, y } of shards) {
        const p = Math.sin((z / 0.72) * Math.PI) * v;
        g.save();
        g.globalAlpha = 0.74 * p;
        g.translate(Math.cos(r) * p * 30, Math.sin(r) * p * 30);
        g.beginPath();
        g.moveTo(x, y);
        g.arc(x, y, w + h, r, r + Math.PI / 8);
        g.closePath();
        g.clip();
        g.drawImage(shot, 0, 0);
        g.restore();
      }
      g.strokeStyle = "rgba(184,232,255," + 0.64 * (1 - z / 0.72) + ")";
      g.lineWidth = 1;
      for (const p of cracks) g.stroke(p);
    } else shards = [];
    if (hero) {
      const { x, y, at, tex } = hero,
        t = (ms - at) / 1000;
      if (t < 0.3) {
        const side = Math.min(
            190,
            w * 0.33,
            (h * 0.22 * tex.width) / tex.height,
          ),
          hh = (side * tex.height) / tex.width;
        for (let dir of [-1, 1]) {
          g.save();
          g.translate(x, y);
          g.beginPath();
          g.moveTo(-side, side * 0.17);
          g.lineTo(side, -side * 0.17);
          g.lineTo(side, dir * h);
          g.lineTo(-side, dir * h);
          g.clip();
          g.globalAlpha = 0.67;
          g.drawImage(
            tex,
            -side / 2 + dir * sat((t - 0.07) / 0.23) * 16,
            -hh / 2,
            side,
            hh,
          );
          g.restore();
        }
      } else {
        burst(x, y, tex, 64, 540);
        kick(165, 1, 0.43);
        hero = null;
      }
    }
    for (const p of pieces) {
      p.age += dt;
      if (p.age < 0) continue;
      p.x += p.vx * dt;
      p.vy += dt * 740;
      p.y += p.vy * dt;
      p.r += p.spin * dt;
      if (p.y > h + 70 || p.x < -60 || p.x > w + 60) continue;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.r);
      g.globalAlpha = 0.82 * sat((p.life - p.age) * 3);
      const s = p.size,
        tex = p.tex;
      if (tex && tex.width && tex.height) {
        if (p.whole) {
          g.globalAlpha *= 0.33;
          g.drawImage(tex, -s / 2, -s / 2, s, (s * tex.height) / tex.width);
        } else {
          g.beginPath();
          g.moveTo(-s, -s * 0.3);
          g.lineTo(s * 0.25, -s * 0.5);
          g.lineTo(s * 0.4, s * 0.45);
          g.lineTo(-s * 0.36, s * 0.21);
          g.closePath();
          g.clip();
          g.drawImage(
            tex,
            tex.width * p.u,
            tex.height * p.v,
            tex.width * 0.2,
            tex.height * 0.2,
            -s,
            -s * 0.5,
            s * 1.5,
            s,
          );
        }
      } else {
        g.fillStyle = p.color;
        g.fillRect(-s * 0.28, -1, s * 0.56, 3);
      }
      g.restore();
    }
    pieces = pieces.filter((p) => p.age < p.life);
    if (!ending && age < 0.43) {
      const s =
        count >= 30 ? "ズバババーン" : count >= 10 ? "ズババッ" : "ズバッ";
      const size =
        Math.min((w * 0.78) / s.length, 30 + Math.min(count, 45) * 0.9) *
        (1 + 0.2 * sat(1 - age * 7));
      g.translate(w * 0.49, h * 0.255 - 22 * age);
      g.rotate(-0.14);
      g.globalAlpha = sat((0.43 - age) * 5);
      g.font = "italic 1000 " + size + "px sans-serif";
      g.textAlign = "center";
      g.lineJoin = "round";
      g.strokeStyle = "#110f18";
      g.lineWidth = 7;
      g.strokeText(s, 0, 0);
      g.fillStyle = count >= 30 ? "#ff5b34" : "#ffe28d";
      g.fillText(s, 0, 0);
    }
    g.restore();
    if (pieces.length || age < 0.45 || hero || z < 0.75) schedule();
  }
  let flashAt = -500;
  function glow(value) {
    const time = performance.now();
    if (reduce || !value) return 0;
    if (time - flashAt > 340) flashAt = time;
    return time - flashAt < 90 ? Math.min(0.12, value) : 0;
  }
  function ceiling(a, out) {
    const limiter = a.createWaveShaper(),
      samples = new Float32Array(2049);
    for (let i = 0; i < samples.length; i++)
      samples[i] = 0.94 * Math.tanh((i - 1024) / 960);
    limiter.curve = samples;
    out.connect(limiter);
    limiter.connect(a.destination);
  }
  return {
    audio,
    hit,
    finale,
    toggle,
    reset,
    label,
    ceil: ceiling,
    glow,
    get reduce() {
      return reduce;
    },
    get extra() {
      return extra;
    },
  };
})();
