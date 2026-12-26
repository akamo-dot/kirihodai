"use strict";
let ac,
  drive,
  master,
  verb,
  noise,
  lastHit = 0;
function audio() {
  if (ac && ac.state !== "closed") {
    if (ac.state !== "running") ac.resume().catch(() => {});
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const context = ac;
    lastCutAccent = lastArrival = lastHit = -1;
    edgeWhen = -1;
    previousCutGain = null;
    blades.resetAudio();
    ac.onstatechange = () => {
      if (ac === context && !document.hidden && ac.state === "interrupted")
        ac.resume().catch(() => {});
    };
    if (ac.state !== "running") ac.resume().catch(() => {});
    loadRecordings();
    blades.loadSnd();
    const c = ac.createDynamicsCompressor();
    c.threshold.value = -14;
    c.connect(ac.destination);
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
  if (recording("draw")) return;
  nz("bandpass", 1800, 5200, 1.1, 0.2, 0.3, 0, false, 0.05);
  nz("highpass", 4200, 7600, 0.8, 0.13, 0.14, 0.05, false, 0.03);
}
// 登場は一群につき一度。斬った直後は余韻を優先。
let lastArrival = -1,
  lastCutAccent = -1;
function arrivalSound(weight = 1) {
  if (!ac || mute || ac.state !== "running") return;
  const now = ac.currentTime;
  if (now - lastArrival < 0.34 || now - lastCutAccent < 0.17) return;
  lastArrival = now;
  const k = clamp(weight, 0.8, 1.25);
  nz("bandpass", 630, 2100, 0.8, 0.124, 0.18, 0, false, 0.034);
  nz("lowpass", 850, 105, 1.1, 0.17, 0.55 * k, 0.033, false, 0.004);
  nz("bandpass", 440 / k, 190 / k, 3, 0.19, 0.51, 0.038, false, 0.003);
  nz("bandpass", 1780, 830, 2, 0.055, 0.18, 0.039, false, 0.001);
}
// 一巡ごとに3音を使い切る。巡の境目でも直前の音を避ける。
let previousCutGain = null;
function playCutClip(now) {
  const bank = samples.get("bladeCuts");
  if (!bank || bank.clips.length !== 3) return false;
  if (!bank.remaining?.length) bank.remaining = [0, 1, 2];
  const options = bank.remaining.filter((i) => i !== bank.last);
  const index = any(options);
  bank.remaining.splice(bank.remaining.indexOf(index), 1);
  bank.last = index;
  if (previousCutGain) previousCutGain.gain.setTargetAtTime(0, now, 0.028);
  const src = ac.createBufferSource(),
    gain = ac.createGain();
  src.buffer = bank.clips[index];
  src.playbackRate.value = rnd(0.975, 1.025);
  gain.gain.value = [0.84, 0.66, 0.76][index];
  src.connect(gain).connect(master);
  src.start(now);
  previousCutGain = gain;
  return true;
}
function cutAccent() {
  if (!ac || mute || ac.currentTime - lastCutAccent < 0.07) return true;
  lastCutAccent = ac.currentTime;
  if (playCutClip(lastCutAccent)) return true;
  nz("bandpass", 2950, 960, 1.45, 0.035, 0.21, 0, false, 0.001);
  nz("lowpass", 670, 85, 1.4, 0.135, 0.48, 0.005, false, 0.002);
  nz("bandpass", 305, 145, 3.8, 0.165, 0.32, 0.009, false, 0.002);
}
function slash(n, material = kind ? "metal" : "wet") {
  if(material==="bamboo" || material==="paper"){
    nz("highpass",5200,1000,.8,.16,material==="paper"?.44:.25);
    for(let i=0;i<4;i++)nz("bandpass",2300-i*170,570,4,.05,.24,i*.026);
  }
  if (gear.id !== "katana") {
    edgeSound(gear.id);
    return;
  }
  if (cutAccent()) {
    const [grain, body, tail, resonance] = profiles[material] || profiles.hard;
    nz("bandpass", grain, body, resonance, tail, 0.32, 0.008, false, 0.002);
    return;
  }
  if (recording(material)) return;
  const [grain, body, tail, resonance] = profiles[material] || profiles.hard;
  const jitter = rnd(0.935, 1.065);
  nz(
    "bandpass",
    grain * jitter,
    body * 1.4,
    resonance,
    tail,
    0.62,
    0,
    false,
    0.001,
    true,
  );
  nz(
    "lowpass",
    body * 1.6 * jitter,
    85,
    0.85,
    tail * 1.35,
    0.59,
    0.006,
    false,
    0.002,
    true,
  );
  if (material === "wet" || material === "crisp")
    nz("highpass", 2300, 850, 0.65, 0.08, 0.18, 0.026, false, 0.008);
  if (material === "metal" || material === "ceramic")
    nz("bandpass", 4900 * jitter, 2550, 5, 0.12, 0.5, 0.012, true, 0.001);

  const j = rnd(0.88, 1.14),
    big = 1 + Math.min(0.35, n * 0.02);
  /* ザ：細かい粒の連なり */
  const m = kind ? 4 : 5;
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
  nz("bandpass", 4800 * j, 1300 * j, 0.8, 0.2, 0.7 * big, 0.045, false, 0.018);
  nz("bandpass", 6500, 3800, 0.9, 0.09, 0.14, 0.05, false, 0.012);
  /* 手応え */
  nz("lowpass", 620 * j, 110, 0.8, 0.085, 0.85 * big, 0, false, 0.002, true);
}
function click() {
  if (recording("click")) return;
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
  if (recording("scrape")) return;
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
  if (recording("rubble")) return;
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
  if (recording("boom")) return;
  /* ガーン */ nz(
    "lowpass",
    260,
    49,
    1.2,
    0.45,
    p * 0.8,
    0,
    false,
    0.002,
    true,
  );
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
  if (recording("hit")) return;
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
const buzz = (p) => {
  try {
    navigator.vibrate?.(p);
  } catch {}
};

// 粒の中心周波数、低域、長さ、フィルターの鋭さ
const profiles = {
  wet: [1450, 410, 0.105, 1.3],
  crisp: [4400, 800, 0.064, 1.1],
  soft: [850, 230, 0.09, 0.6],
  hard: [1650, 530, 0.108, 2.3],
  hollow: [620, 285, 0.135, 3.5],
  ceramic: [6200, 1400, 0.11, 4.2],
  wood: [2200, 520, 0.075, 3],
  straw: [5500, 1100, 0.14, 0.8],
  metal: [3650, 650, 0.15, 3.3],
  stone: [940, 260, 0.165, 1.1],
  snow: [3100, 660, 0.128, 0.45],
  rubber: [700, 350, 0.078, 4],
};
const samples = new Map();
async function loadRecordings() {
  try {
    const manifest = await (await fetch("./public/audio/index.json")).json();
    for (const [key, files] of Object.entries(manifest)) {
      const bank = { clips: [], last: -1 };
      samples.set(key, bank);
      const decoded = [];
      await Promise.all(
        files.slice(0, 5).map(async (name, index) => {
          if (!/^[a-zA-Z0-9_-]+[.](wav|mp3|m4a)$/i.test(name)) return;
          try {
            const res = await fetch("./public/audio/" + name);
            if (res.ok)
              decoded[index] = await ac.decodeAudioData(
                await res.arrayBuffer(),
              );
          } catch {}
        }),
      );
      bank.clips = decoded.filter(Boolean);
    }
  } catch {}
}
function recording(key) {
  const bank = samples.get(key);
  if (!ac || !bank?.clips.length) return false;
  const n = bank.clips.length;
  const i =
    bank.last < 0
      ? Math.floor(Math.random() * n)
      : (bank.last + 1 + Math.floor(Math.random() * (n - 1))) % n;
  const src = ac.createBufferSource();
  src.buffer = bank.clips[i];
  bank.last = i;
  src.connect(master);
  src.start();
  return true;
}
// iOS ではタッチ終了時にだけ再開が許可される場合がある。
function wakeAudio() {
  if (!document.hidden && ac && !mute && ac.state !== "running") audio();
}
for (const event of [
  "pointerdown",
  "pointerup",
  "touchend",
  "visibilitychange",
])
  document.addEventListener(event, wakeAudio, { capture: true, passive: true });
for (const event of ["focus", "pageshow"]) addEventListener(event, wakeAudio);
