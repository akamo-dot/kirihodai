"use strict";
const blades = (() => {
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
  function sizzle(d, v) {
    nz("highpass", 3600, 2400, 0.7, d, v * 0.5, 0, false, 0.03);
    for (let t = 0; t < d; t += rnd(0.02, 0.07))
      nz(
        "bandpass",
        rnd(2200, 5200),
        rnd(1200, 2600),
        1.6,
        rnd(0.008, 0.025),
        v * (1 - t / d) * rnd(0.4, 1),
        t,
        false,
        0.001,
        true,
      );
  }
  const bank = {},
    types = [
      [58, 2.05, 320, [1, 0.87, 0.78, 0.53, 0.42, 0.29, 0.17, 0.12]],
      [68, 2.5, 415, [1, 0.6, 0.92, 0.76, 0.58, 0.42, 0.26, 0.14]],
      [79, 2.9, 465, [1, 0.93, 0.93, 0.82, 0.58, 0.41, 0.25]],
    ];
  let voice,
    preview,
    choice = 0,
    last = -1,
    prev,
    when = -1;
  function loadSnd() {
    if (!ac) return;
    for (const k of ["katana", "beam"]) {
      if (bank[k]) continue;
      bank[k] = [];
      for (let i = 1; i <= 5; i++)
        fetch("./public/audio/" + k + "/" + i + ".wav")
          .then((r) => r.arrayBuffer())
          .then((b) => ac.decodeAudioData(b))
          .then((b) => bank[k].push(b))
          .catch(() => {});
    }
  }
  function hit(k) {
    if (!ac || mute) return;
    const now = ac.currentTime,
      L = bank[k] || [];
    if (now - when < 0.03) return;
    when = now;
    if (!L.length) {
      if (k === "beam") beamOn();
      else slash(5);
      return;
    }
    let i;
    do i = Math.floor(Math.random() * L.length);
    while (i === last && L.length > 1);
    last = i;
    if (prev) {
      prev.gain.cancelScheduledValues(now);
      prev.gain.setTargetAtTime(0.25, now, 0.03);
    }
    const s = ac.createBufferSource(),
      q = ac.createGain();
    s.buffer = L[i];
    s.playbackRate.value = rnd(0.94, 1.07);
    q.gain.value = k === "beam" ? 1.2 : 1.15;
    s.connect(q).connect(master);
    s.start();
    prev = q;
  }
  function start() {
    const [f, rate, cut, amps] = types[choice],
      a = ac.currentTime,
      filter = ac.createBiquadFilter(),
      lfo = ac.createOscillator(),
      sw = ac.createGain(),
      depth = ac.createGain(),
      gate = ac.createGain(),
      gain = ac.createGain();
    filter.frequency.value = cut;
    filter.Q.value = 0.82;
    lfo.frequency.value = rate;
    sw.gain.value = cut * 0.48;
    depth.gain.value = choice === 1 ? 0.49 : 0.36;
    gain.gain.value = 0.57;
    lfo.connect(sw).connect(filter.frequency);
    lfo.connect(depth).connect(gain.gain);
    gate.gain.value = 0;
    filter.connect(gain).connect(gate).connect(master);
    const wave = ac.createPeriodicWave(
      new Float32Array(amps.length + 1),
      Float32Array.from([0, ...amps]),
    );
    const os = [1, 0.989].map((v, i) => {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.setPeriodicWave(wave);
      o.frequency.value = f * v;
      g.gain.value = i ? 0.27 : 1;
      o.connect(g).connect(filter);
      o.start();
      return o;
    });
    lfo.start();
    return {
      update(u) {
        const n = ac.currentTime;
        gate.gain.setTargetAtTime(0.43 + 0.33 * u, n, 0.024);
        lfo.frequency.setTargetAtTime(rate + (5.8 - rate) * u, n, 0.055);
        filter.frequency.setTargetAtTime(cut + 118 * u, n, 0.04);
        os.forEach((o, i) =>
          o.frequency.setTargetAtTime(
            f * (1 - 0.011 * i + 0.075 * u),
            n,
            0.045,
          ),
        );
      },
      end() {
        const n = ac.currentTime;
        gate.gain.setTargetAtTime(0, n, 0.052);
        os.forEach((o) => {
          o.frequency.setTargetAtTime(f * 0.55, n, 0.06);
          o.stop(n + 0.4);
        });
        lfo.stop(n + 0.4);
      },
    };
  }
  function stop() {
    clearTimeout(preview);
    preview = null;
    voice?.end();
    voice = null;
  }
  function move(on, speed) {
    if (!on || !ac || mute) {
      if (!preview || mute) stop();
      return;
    }
    clearTimeout(preview);
    preview = null;
    voice ??= start();
    voice.update(clamp(speed / 1750, 0, 1));
  }
  function beamOn() {
    if (ac && !mute) osc("sine", 147, 62, 0.31, 0.52);
  }
  function beamOff() {
    stop();
  }
  function select(i, play) {
    stop();
    choice = i;
    if (play) {
      move(true, 240);
      preview = setTimeout(() => {
        preview = null;
        stop();
      }, 1450);
    }
  }
  return {
    click,
    ready,
    chin,
    sizzle,
    loadSnd,
    beamOn,
    beamOff,
    hit,
    move,
    select,
    stop,
    get loaded() {
      return [bank.katana?.length, bank.beam?.length];
    },
  };
})();
