"use strict";
let ac,
  drive,
  master,
  verb,
  noise,
  lastHit = 0;
function audio() {
  if (ac) {
    if (ac.state !== "running") ac.resume();
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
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
  nz("bandpass", 1800, 5200, 1.1, 0.2, 0.3, 0, false, 0.05);
  nz("highpass", 4200, 7600, 0.8, 0.13, 0.14, 0.05, false, 0.03);
}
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
  nz("bandpass", 4800 * j, 1300 * j, 0.8, 0.2, 0.7 * big, 0.045, false, 0.018);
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
const buzz = (p) => {
  try {
    navigator.vibrate?.(p);
  } catch {}
};
