"use strict";
function apple(c, inside) {
  const body = () => {
    c.beginPath();
    c.moveTo(150, 66);
    c.bezierCurveTo(190, 34, 286, 42, 290, 140);
    c.bezierCurveTo(294, 226, 232, 300, 190, 302);
    c.bezierCurveTo(170, 303, 164, 294, 150, 294);
    c.bezierCurveTo(136, 294, 130, 303, 110, 302);
    c.bezierCurveTo(68, 300, 6, 226, 10, 140);
    c.bezierCurveTo(14, 42, 110, 34, 150, 66);
    c.closePath();
  };
  const stem = () => {
    c.strokeStyle = "#5a3318";
    c.lineWidth = 11;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(150, 78);
    c.quadraticCurveTo(150, 40, 164, 14);
    c.stroke();
    c.strokeStyle = "#8a5a2c";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(148, 72);
    c.quadraticCurveTo(148, 40, 161, 16);
    c.stroke();
  };
  if (!inside) {
    stem();
    c.fillStyle = "#3d9a3a";
    c.beginPath();
    c.moveTo(158, 40);
    c.quadraticCurveTo(190, -4, 250, 18);
    c.quadraticCurveTo(222, 62, 158, 40);
    c.fill();
    c.strokeStyle = "#256b2a";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(160, 40);
    c.quadraticCurveTo(200, 24, 240, 20);
    c.stroke();
    body();
    c.fillStyle = "#e8262a";
    c.fill();
    c.save();
    body();
    c.clip();
    c.fillStyle = "#b3121f";
    c.beginPath();
    c.ellipse(196, 226, 180, 120, -0.5, 0, TAU);
    c.rect(400, 0, -1, 1);
    c.fill();
    c.fillStyle = "#e8262a";
    c.beginPath();
    c.ellipse(128, 148, 150, 136, -0.3, 0, TAU);
    c.fill();
    c.fillStyle = "#ff5a45";
    c.beginPath();
    c.ellipse(94, 138, 64, 82, 0.35, 0, TAU);
    c.fill();
    c.strokeStyle = "#ffb14a66";
    c.lineWidth = 3;
    for (let i = 0; i < 13; i++) {
      const x = 40 + i * 18;
      c.beginPath();
      c.moveTo(150 + (x - 150) * 0.22, 76);
      c.quadraticCurveTo(
        x,
        120 + (i % 3) * 8,
        x + (x - 150) * 0.1,
        150 + (i % 4) * 18,
      );
      c.stroke();
    }
    c.fillStyle = "#8f0d1a";
    c.beginPath();
    c.ellipse(150, 72, 36, 13, 0, 0, TAU);
    c.fill();
    c.fillStyle = "#fff";
    c.beginPath();
    c.ellipse(64, 112, 13, 29, 0.5, 0, TAU);
    c.fill();
    c.beginPath();
    c.arc(54, 158, 6, 0, TAU);
    c.fill();
    c.restore();
    c.strokeStyle = "#5a3318";
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(150, 74);
    c.lineTo(151, 52);
    c.stroke();
  } else {
    stem();
    body();
    c.fillStyle = "#d01c26";
    c.fill();
    c.save();
    body();
    c.clip();
    c.translate(150, 172);
    c.scale(0.945, 0.94);
    c.translate(-150, -172);
    body();
    c.fillStyle = "#fff0b8";
    c.fill();
    c.translate(150, 176);
    c.scale(0.8, 0.8);
    c.translate(-150, -176);
    body();
    c.fillStyle = "#fff8d9";
    c.fill();
    c.restore();
    c.strokeStyle = "#e6cf7d";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(150, 84);
    c.quadraticCurveTo(144, 120, 150, 134);
    c.stroke();
    c.fillStyle = "#f3dc8c";
    c.beginPath();
    c.moveTo(150, 122);
    c.bezierCurveTo(214, 132, 206, 218, 150, 236);
    c.bezierCurveTo(94, 218, 86, 132, 150, 122);
    c.fill();
    c.fillStyle = "#fff3c4";
    for (const q of [-1, 1]) {
      c.beginPath();
      c.ellipse(150 + q * 22, 178, 14, 30, q * 0.22, 0, TAU);
      c.fill();
      c.fillStyle = "#4a2411";
      c.beginPath();
      c.ellipse(150 + q * 22, 180, 8, 16, q * 0.25, 0, TAU);
      c.fill();
      c.fillStyle = "#8c5128";
      c.beginPath();
      c.ellipse(150 + q * 22 - 2, 174, 2.6, 7, q * 0.25, 0, TAU);
      c.fill();
      c.fillStyle = "#fff3c4";
    }
  }
}
const PAL = [
  ["#f4ead8", "#cdbfae", "#3f97c9", "#e8262a"],
  ["#ffb199", "#dd7f6b", "#35618f", "#ffd84d"],
  ["#bfe3d0", "#8dbfa8", "#2f7f9e", "#ff7a1f"],
  ["#d9d2f2", "#a99fd0", "#4a5fb0", "#e8262a"],
];
const ART = {
  bldg(c, w, h, inn, p) {
    const top = 16,
      fh = 30,
      F = Math.floor((h - top - 26) / fh),
      y0 = top;
    c.fillStyle = "#7b4a34";
    c.fillRect(w * 0.56, 2, w * 0.26, 15);
    c.fillStyle = "#4d2c20";
    c.fillRect(w * 0.54, 0, w * 0.3, 4);
    c.fillStyle = "#55606f";
    c.fillRect(w * 0.14, 7, w * 0.24, 10);
    const n = Math.max(2, Math.floor((w - 12) / 20));
    if (!inn) {
      c.fillStyle = p[0];
      c.fillRect(0, y0, w, h - y0);
      c.fillStyle = p[1];
      c.fillRect(w * 0.82, y0, w * 0.18, h - y0);
      c.fillStyle = "#ffffff80";
      c.fillRect(0, y0, 4, h - y0);
      const gx = (w - 8) / n;
      for (let f = 0; f < F; f++)
        for (let i = 0; i < n; i++) {
          const x = 6 + i * gx,
            y = y0 + 8 + f * fh,
            ww = gx - 6;
          c.fillStyle = "#4a4152";
          c.fillRect(x - 1, y - 1, ww + 2, 20);
          c.fillStyle = (f * 5 + i * 3) % 7 === 0 ? "#ffd84d" : p[2];
          c.fillRect(x, y, ww, 18);
          c.fillStyle = "#ffffff60";
          c.beginPath();
          c.moveTo(x + 2, y + 18);
          c.lineTo(x + ww * 0.45, y);
          c.lineTo(x + ww * 0.7, y);
          c.lineTo(x + ww * 0.35, y + 18);
          c.fill();
        }
      c.fillStyle = "#4a4152";
      c.fillRect(0, h - 24, w, 24);
      c.fillStyle = "#9fdcf0";
      c.fillRect(w * 0.36, h - 19, w * 0.28, 19);
      c.fillStyle = p[3];
      c.fillRect(4, h - 27, w * 0.28, 9);
      c.fillStyle = "#ffd84d";
      c.fillRect(w * 0.7, h - 18, w * 0.22, 11);
    } else {
      const R = [
        "#ffb3a0",
        "#8fd3c4",
        "#ffd76a",
        "#a9b8f0",
        "#f7a8cf",
        "#b9dd7b",
      ];
      c.fillStyle = "#5b5360";
      c.fillRect(0, y0, w, h - y0);
      const m = Math.max(2, Math.round(w / 42)),
        gx = (w - 4) / m;
      for (let f = 0; f <= F; f++)
        for (let i = 0; i < m; i++) {
          const x = 4 + i * gx,
            y = y0 + 4 + f * fh,
            W = gx - 4,
            b = y + fh - 5,
            k = (f * 3 + i * 5) % 4;
          c.fillStyle = R[(f + i * 2) % 6];
          c.fillRect(x, y, W, fh - 5);
          c.fillStyle = "#6b3f22";
          if (k === 0) {
            c.fillRect(x + 5, b - 10, W * 0.6, 3);
            c.fillRect(x + 7, b - 8, 2, 8);
            c.fillRect(x + W * 0.6, b - 8, 2, 8);
            c.fillStyle = "#22303f";
            c.fillRect(x + 10, b - 18, 10, 7);
          } else if (k === 1) {
            c.fillRect(x + 5, b - 20, 15, 20);
            c.fillStyle = "#fff";
            c.fillRect(x + 8, b - 17, 4, 6);
            c.fillRect(x + 13, b - 8, 4, 6);
          } else if (k === 2) {
            c.fillStyle = "#3f6fd1";
            c.fillRect(x + 4, b - 8, W * 0.65, 8);
            c.fillRect(x + 4, b - 14, 6, 8);
          } else {
            c.fillStyle = "#fff";
            c.fillRect(x + 6, b - 20, 12, 20);
            c.fillStyle = "#a8b3c0";
            c.fillRect(x + 6, b - 13, 12, 2);
          }
        }
    }
  },
  tank(c, w, h) {
    c.fillStyle = "#4a4152";
    for (const x of [0.2, 0.72]) c.fillRect(w * x, h * 0.6, 6, h * 0.4);
    c.fillStyle = "#c91a22";
    c.beginPath();
    c.arc(w / 2, h * 0.45, w * 0.46, 0, TAU);
    c.fill();
    c.fillStyle = "#f0383a";
    c.beginPath();
    c.arc(w * 0.44, h * 0.4, w * 0.36, 0, TAU);
    c.fill();
    c.fillStyle = "#fff";
    c.fillRect(w * 0.05, h * 0.4, w * 0.9, h * 0.14);
    c.fillStyle = "#ffffffb0";
    c.beginPath();
    c.ellipse(w * 0.3, h * 0.24, w * 0.08, h * 0.06, -0.6, 0, TAU);
    c.fill();
    c.fillStyle = "#ffd84d";
    c.beginPath();
    c.moveTo(w * 0.5, h * 0.2);
    c.bezierCurveTo(w * 0.76, h * 0.44, w * 0.7, h * 0.74, w * 0.5, h * 0.74);
    c.bezierCurveTo(w * 0.3, h * 0.74, w * 0.26, h * 0.5, w * 0.42, h * 0.42);
    c.bezierCurveTo(w * 0.44, h * 0.34, w * 0.44, h * 0.28, w * 0.5, h * 0.2);
    c.fill();
    c.fillStyle = "#ff7a1f";
    c.beginPath();
    c.ellipse(w * 0.51, h * 0.62, w * 0.09, h * 0.1, 0, 0, TAU);
    c.fill();
    c.fillStyle = "#4a4152";
    c.fillRect(w * 0.4, 0, w * 0.2, h * 0.06);
  },
  tower(c, w, h) {
    c.lineCap = "round";
    c.strokeStyle = "#39424f";
    c.lineWidth = 7;
    const X = (y, s) => w / 2 + s * (w * 0.1 + w * 0.36 * (y / h) ** 1.3);
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(X(4, s), 4);
      for (let y = 0; y <= h; y += 12) c.lineTo(X(y, s), Math.max(4, y));
    }
    c.stroke();
    c.strokeStyle = "#8a97a8";
    c.lineWidth = 3.5;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = 8 + (i * (h - 10)) / n,
        b = 8 + ((i + 1) * (h - 10)) / n;
      c.beginPath();
      c.moveTo(X(a, -1), a);
      c.lineTo(X(b, 1), b);
      c.moveTo(X(a, 1), a);
      c.lineTo(X(b, -1), b);
      c.moveTo(X(b, -1), b);
      c.lineTo(X(b, 1), b);
      c.stroke();
    }
    c.fillStyle = "#e8262a";
    c.beginPath();
    c.arc(w / 2, 6, 6, 0, TAU);
    c.fill();
    c.fillRect(w * 0.2, h * 0.3, w * 0.6, 9);
  },
  alien(c, w, h) {
    c.fillStyle = "#3b2a63";
    for (const x of [0.14, 0.42, 0.7])
      c.fillRect(w * x, h * 0.8, w * 0.16, h * 0.2);
    const sh = () => {
      c.beginPath();
      c.moveTo(w * 0.03, h * 0.86);
      c.bezierCurveTo(w * -0.02, h * 0.3, w * 0.22, h * 0.1, w * 0.5, h * 0.1);
      c.bezierCurveTo(w * 0.78, h * 0.1, w * 1.02, h * 0.3, w * 0.97, h * 0.86);
      c.closePath();
    };
    sh();
    c.fillStyle = "#6a4bb8";
    c.fill();
    c.save();
    sh();
    c.clip();
    c.fillStyle = "#4c3490";
    c.fillRect(w * 0.72, 0, w * 0.3, h);
    c.fillStyle = "#8f72dc";
    c.beginPath();
    c.ellipse(w * 0.3, h * 0.3, w * 0.14, h * 0.1, -0.6, 0, TAU);
    c.fill();
    c.fillStyle = "#ffd84d";
    c.fillRect(0, h * 0.7, w, h * 0.16);
    c.fillStyle = "#16121f";
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.moveTo((w * i) / 6 - 6, h * 0.86);
      c.lineTo((w * i) / 6 + 4, h * 0.7);
      c.lineTo((w * i) / 6 + 13, h * 0.7);
      c.lineTo((w * i) / 6 + 3, h * 0.86);
      c.fill();
    }
    c.restore();
    c.strokeStyle = "#6a4bb8";
    c.lineWidth = 5;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(w * (0.5 + s * 0.16), h * 0.14);
      c.lineTo(w * (0.5 + s * 0.26), 4);
      c.stroke();
      c.fillStyle = "#ff5a8a";
      c.beginPath();
      c.arc(w * (0.5 + s * 0.26), 6, 6, 0, TAU);
      c.fill();
    }
    c.fillStyle = "#fff";
    c.beginPath();
    c.ellipse(w * 0.5, h * 0.42, w * 0.25, h * 0.17, 0, 0, TAU);
    c.fill();
    c.fillStyle = "#16121f";
    c.beginPath();
    c.moveTo(w * 0.2, h * 0.24);
    c.lineTo(w * 0.5, h * 0.34);
    c.lineTo(w * 0.8, h * 0.24);
    c.lineTo(w * 0.8, h * 0.19);
    c.lineTo(w * 0.5, h * 0.27);
    c.lineTo(w * 0.2, h * 0.19);
    c.fill();
  },
  house(c, w, h) {
    c.fillStyle = "#fff8e6";
    c.fillRect(w * 0.1, h * 0.42, w * 0.8, h * 0.58);
    c.fillStyle = "#e6d6b4";
    c.fillRect(w * 0.74, h * 0.42, w * 0.16, h * 0.58);
    c.fillStyle = "#7b4a34";
    c.fillRect(w * 0.7, h * 0.04, w * 0.13, h * 0.3);
    c.fillStyle = "#2f9e5b";
    c.beginPath();
    c.moveTo(0, h * 0.48);
    c.lineTo(w * 0.5, 0);
    c.lineTo(w, h * 0.48);
    c.fill();
    c.fillStyle = "#237a46";
    c.beginPath();
    c.moveTo(w * 0.5, 0);
    c.lineTo(w, h * 0.48);
    c.lineTo(w * 0.8, h * 0.48);
    c.fill();
    c.fillStyle = "#7b4a34";
    c.fillRect(w * 0.2, h * 0.62, w * 0.2, h * 0.38);
    c.fillStyle = "#ffd84d";
    c.fillRect(w * 0.5, h * 0.6, w * 0.2, h * 0.2);
    c.fillStyle = "#7b4a34";
    c.fillRect(w * 0.59, h * 0.6, 2, h * 0.2);
    c.fillRect(w * 0.5, h * 0.69, w * 0.2, 2);
  },
};
ART.rock = (c, w, h, inn) => {
  const H = HULL.rock(w, h),
    P = () => {
      c.beginPath();
      H.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
      c.closePath();
    };
  P();
  c.fillStyle = inn ? "#7a3b2a" : "#6d5f73";
  c.fill();
  c.save();
  P();
  c.clip();
  if (inn) {
    for (const [r, k] of [
      [0.46, "#c4452a"],
      [0.34, "#ff7a1f"],
      [0.21, "#ffd84d"],
      [0.1, "#fff6be"],
    ]) {
      c.fillStyle = k;
      c.beginPath();
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU,
          q = r * (i % 2 ? 1 : 0.8);
        c.lineTo(w * (0.5 + Math.cos(a) * q), h * (0.5 + Math.sin(a) * q));
      }
      c.fill();
    }
  } else {
    c.fillStyle = "#4b4054";
    c.beginPath();
    c.moveTo(w, h * 0.2);
    c.lineTo(w, h);
    c.lineTo(w * 0.15, h);
    c.quadraticCurveTo(w * 0.75, h * 0.8, w * 0.82, h * 0.1);
    c.fill();
    c.fillStyle = "#8f8096";
    c.beginPath();
    c.ellipse(w * 0.3, h * 0.25, w * 0.2, h * 0.12, -0.5, 0, TAU);
    c.fill();
    for (const [x, y, q] of [
      [0.38, 0.52, 0.1],
      [0.62, 0.3, 0.07],
      [0.6, 0.72, 0.08],
      [0.2, 0.6, 0.05],
    ]) {
      c.fillStyle = "#3b3244";
      c.beginPath();
      c.ellipse(w * x, h * y, w * q, h * q * 0.85, 0, 0, TAU);
      c.fill();
      c.fillStyle = "#84758c";
      c.beginPath();
      c.ellipse(
        w * x + 2,
        h * y + h * q * 0.35,
        w * q * 0.8,
        h * q * 0.45,
        0,
        0,
        TAU,
      );
      c.fill();
    }
  }
  c.restore();
};
const HULL = {
  rock: (w, h) => [
    [w * 0.3, 0],
    [w * 0.72, h * 0.03],
    [w * 0.96, h * 0.3],
    [w, h * 0.64],
    [w * 0.78, h * 0.95],
    [w * 0.36, h],
    [w * 0.05, h * 0.74],
    [0, h * 0.34],
  ],
  bldg: (w, h) => [
    [w * 0.14, 7],
    [w * 0.54, 0],
    [w * 0.84, 0],
    [w, 16],
    [w, h],
    [0, h],
    [0, 16],
  ],
  tank: (w, h) => [
    [w * 0.36, 0],
    [w * 0.64, 0],
    [w * 0.96, h * 0.36],
    [w * 0.92, h * 0.62],
    [w * 0.82, h],
    [w * 0.18, h],
    [w * 0.08, h * 0.62],
    [w * 0.04, h * 0.36],
  ],
  tower: (w, h) => [
    [w * 0.36, 0],
    [w * 0.64, 0],
    [w, h],
    [0, h],
  ],
  alien: (w, h) => [
    [w * 0.26, h * 0.1],
    [w * 0.74, h * 0.1],
    [w * 0.96, h * 0.45],
    [w * 0.97, h],
    [w * 0.03, h],
    [w * 0.04, h * 0.45],
  ],
  house: (w, h) => [
    [w * 0.5, 0],
    [w, h * 0.48],
    [w * 0.9, h],
    [w * 0.1, h],
    [0, h * 0.48],
  ],
};

ART.apple = (c, w, h, inn) => {
  c.save();
  c.scale(w / 300, h / 312);
  apple(c, inn);
  c.restore();
};
HULL.apple = (w, h) =>
  [
    [158, 6],
    [172, 6],
    [250, 14],
    [284, 92],
    [292, 150],
    [276, 222],
    [236, 284],
    [192, 304],
    [108, 304],
    [64, 284],
    [24, 222],
    [8, 150],
    [14, 96],
    [40, 58],
    [86, 46],
  ].map((p) => [(p[0] * w) / 300, (p[1] * h) / 312]);
ART.melon = (c, w, h, inn) => {
  const e = (k, f) => {
    c.fillStyle = f;
    c.beginPath();
    c.ellipse(w / 2, h / 2, (w / 2) * k, (h / 2) * k, 0, 0, TAU);
    c.fill();
  };
  if (inn) {
    e(1, "#1f7a3a");
    e(0.94, "#e9f7c4");
    e(0.87, "#ff4b55");
    e(0.6, "#ff6a6d");
    c.fillStyle = "#2b1510";
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = 0.3 + (i % 4) * 0.13;
      c.beginPath();
      c.ellipse(
        w * (0.5 + Math.cos(a) * r * 0.5),
        h * (0.5 + Math.sin(a) * r * 0.5),
        w * 0.018,
        h * 0.032,
        a,
        0,
        TAU,
      );
      c.fill();
    }
  } else {
    e(1, "#38a24a");
    c.save();
    c.beginPath();
    c.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, TAU);
    c.clip();
    c.strokeStyle = "#14592c";
    c.lineWidth = w * 0.055;
    for (let i = -3; i < 4; i++) {
      c.beginPath();
      for (let y = 0; y <= 10; y++) {
        const q = y / 10,
          b = Math.sin(q * Math.PI);
        c.lineTo(
          w * (0.5 + i * 0.155 * b) + (y % 2 ? w * 0.022 : -w * 0.022),
          h * q,
        );
      }
      c.stroke();
    }
    c.fillStyle = "#0d3b1c50";
    c.beginPath();
    c.ellipse(w * 0.72, h * 0.72, w * 0.5, h * 0.4, -0.7, 0, TAU);
    c.rect(w * 2, 0, -w * 3, h * 2);
    c.fill("evenodd");
    c.fillStyle = "#ffffff90";
    c.beginPath();
    c.ellipse(w * 0.28, h * 0.24, w * 0.1, h * 0.05, -0.7, 0, TAU);
    c.fill();
    c.restore();
  }
};
const oval = (w, h) =>
  Array.from({ length: 16 }, (_, i) => [
    w / 2 + (Math.cos((i / 16) * TAU) * w) / 2,
    h / 2 + (Math.sin((i / 16) * TAU) * h) / 2,
  ]);
HULL.melon = oval;
ART.tv = (c, w, h, inn) => {
  if (!inn) {
    c.fillStyle = "#e0662f";
    c.beginPath();
    c.roundRect(0, h * 0.06, w, h * 0.88, w * 0.08);
    c.fill();
    c.fillStyle = "#a8431b";
    c.fillRect(w * 0.76, h * 0.06, w * 0.24, h * 0.88);
    c.fillStyle = "#3a2430";
    c.fillRect(w * 0.12, h * 0.94, w * 0.14, h * 0.06);
    c.fillRect(w * 0.74, h * 0.94, w * 0.14, h * 0.06);
    c.fillStyle = "#16121f";
    c.beginPath();
    c.roundRect(w * 0.07, h * 0.15, w * 0.64, h * 0.68, w * 0.07);
    c.fill();
    [
      "#fff",
      "#ffd84d",
      "#4fc7d9",
      "#54c46a",
      "#d957a8",
      "#e8262a",
      "#3f56c4",
    ].forEach((q, i) => {
      c.fillStyle = q;
      c.fillRect(w * (0.1 + i * 0.083), h * 0.2, w * 0.084, h * 0.58);
    });
    c.fillStyle = "#ffffff50";
    c.beginPath();
    c.moveTo(w * 0.14, h * 0.78);
    c.lineTo(w * 0.36, h * 0.2);
    c.lineTo(w * 0.46, h * 0.2);
    c.lineTo(w * 0.24, h * 0.78);
    c.fill();
    c.fillStyle = "#ffe2a8";
    for (const y of [0.28, 0.46]) {
      c.beginPath();
      c.arc(w * 0.85, h * y, w * 0.055, 0, TAU);
      c.fill();
    }
    for (let i = 0; i < 4; i++)
      c.fillRect(w * 0.79, h * (0.62 + i * 0.05), w * 0.13, h * 0.02);
  } else {
    c.fillStyle = "#3a2f45";
    c.fillRect(0, h * 0.06, w, h * 0.9);
    c.fillStyle = "#2f9e5b";
    c.fillRect(w * 0.06, h * 0.62, w * 0.88, h * 0.24);
    c.fillStyle = "#ffd84d";
    for (let i = 0; i < 7; i++)
      c.fillRect(w * (0.1 + i * 0.12), h * 0.66, w * 0.07, h * 0.06);
    c.fillStyle = "#16121f";
    for (let i = 0; i < 4; i++)
      c.fillRect(w * (0.14 + i * 0.2), h * 0.76, w * 0.12, h * 0.07);
    c.fillStyle = "#b9c4d1";
    c.beginPath();
    c.moveTo(w * 0.1, h * 0.14);
    c.lineTo(w * 0.1, h * 0.56);
    c.lineTo(w * 0.5, h * 0.42);
    c.lineTo(w * 0.8, h * 0.4);
    c.lineTo(w * 0.8, h * 0.3);
    c.lineTo(w * 0.5, h * 0.28);
    c.fill();
    c.strokeStyle = "#e8262a";
    c.lineWidth = w * 0.025;
    c.beginPath();
    c.moveTo(w * 0.8, h * 0.35);
    c.quadraticCurveTo(w * 0.98, h * 0.4, w * 0.88, h * 0.64);
    c.stroke();
  }
};
HULL.tv = (w, h) => [
  [w * 0.05, h * 0.06],
  [w * 0.95, h * 0.06],
  [w, h * 0.12],
  [w, h * 0.88],
  [w * 0.88, h],
  [w * 0.12, h],
  [0, h * 0.88],
  [0, h * 0.12],
];
const alienOut = ART.alien;
ART.alien = (c, w, h, inn) => {
  if (!inn) return alienOut(c, w, h);
  c.fillStyle = "#8f72dc";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#7dff9a";
  c.beginPath();
  c.ellipse(w * 0.5, h * 0.54, w * 0.42, h * 0.36, 0, 0, TAU);
  c.fill();
  c.fillStyle = "#36d977";
  for (let i = 0; i < 9; i++) {
    c.beginPath();
    c.arc(
      w * (0.2 + ((i * 0.29) % 0.62)),
      h * (0.3 + ((i * 0.37) % 0.46)),
      w * 0.05,
      0,
      TAU,
    );
    c.fill();
  }
  c.fillStyle = "#ff5a8a";
  c.beginPath();
  c.arc(w * 0.5, h * 0.54, w * 0.13, 0, TAU);
  c.fill();
};
const tankOut = ART.tank;
ART.tank = (c, w, h, inn) => {
  if (!inn) return tankOut(c, w, h);
  c.fillStyle = "#ff7a1f";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#ffd84d";
  c.beginPath();
  c.arc(w / 2, h * 0.45, w * 0.3, 0, TAU);
  c.fill();
};
/* 名前: 幅, 高さ, 色の番号, 飛び散る色 */
const KIND = {
  apple: [84, 87, 0, ["#fff6cf", "#ff5a45"]],
  melon: [122, 122, 0, ["#ff4b55", "#ff8a8c"]],
  tv: [116, 98, 0, ["#ffd84d", "#4fc7d9"]],
  bldg: [92, 176, 0, ["#d9cbb8", "#9fdcf0"]],
  rock: [134, 118, 0, ["#ff7a1f", "#ffd84d"]],
  alien: [96, 102, 0, ["#7dff9a", "#8f72dc"]],
  tank: [74, 84, 0, ["#ffd84d", "#ff7a1f"]],
};
/* 背景：暗い地に、獲物の色だけが浮く。[名前, 描き方] */
const lin = (b, a, z) => {
  const q = b.createLinearGradient(0, 0, 0, GY);
  q.addColorStop(0, a);
  q.addColorStop(1, z);
  return q;
};
const BGS = [
  [
    "漆黒",
    (b) => {
      b.fillStyle = "#0c0b10";
      b.fillRect(0, 0, W, H);
      b.save();
      b.translate(W / 2, H * 0.42);
      b.fillStyle = "#17151d";
      for (let i = 0; i < 14; i++) {
        b.rotate(TAU / 14);
        b.beginPath();
        b.moveTo(0, 0);
        b.lineTo(H * 1.2, -H * 0.13);
        b.lineTo(H * 1.2, H * 0.13);
        b.fill();
      }
      b.restore();
    },
  ],
  [
    "月夜",
    (b) => {
      b.fillStyle = lin(b, "#0a1030", "#2a2f66");
      b.fillRect(0, 0, W, H);
      b.fillStyle = "#343b7a";
      b.beginPath();
      b.arc(W * 0.7, H * 0.3, W * 0.34, 0, TAU);
      b.fill();
      b.fillStyle = "#8c8fb8";
      b.beginPath();
      b.arc(W * 0.7, H * 0.3, W * 0.24, 0, TAU);
      b.fill();
      b.fillStyle = "#7b7ea9";
      for (const [x, y, q] of [
        [0.64, 0.27, 0.05],
        [0.76, 0.33, 0.07],
        [0.7, 0.37, 0.03],
      ]) {
        b.beginPath();
        b.arc(W * x, H * y, W * q, 0, TAU);
        b.fill();
      }
      for (const [c, h, k] of [
        ["#171c46", 150, 44],
        ["#0d1130", 86, 60],
      ]) {
        b.fillStyle = c;
        for (let i = -1; i < W / k + 1; i++) {
          const z = h * (0.6 + ((((i * 37) % 50) + 50) % 50) / 90),
            x = i * k;
          b.beginPath();
          b.moveTo(x - 9, GY - z);
          b.quadraticCurveTo(x + k / 2, GY - z - 7, x + k / 2, GY - z - 22);
          b.quadraticCurveTo(x + k / 2, GY - z - 7, x + k + 9, GY - z);
          b.lineTo(x + k, GY);
          b.lineTo(x, GY);
          b.fill();
        }
      }
    },
  ],
  [
    "墨",
    (b) => {
      b.fillStyle = "#1b1a1c";
      b.fillRect(0, 0, W, H);
      b.lineCap = "round";
      for (let i = 0; i < 26; i++) {
        b.strokeStyle = i % 3 ? "#29282b" : "#333135";
        b.lineWidth = 2 + ((i * 7) % 9);
        const q = W * 0.34 + ((i * 13) % 34) - 14;
        b.beginPath();
        b.arc(
          W / 2 + ((i % 5) - 2) * 1.5,
          H * 0.42,
          q,
          -1.1 + ((i * 17) % 20) / 60,
          4.5 + ((i * 11) % 30) / 60,
        );
        b.stroke();
      }
      b.fillStyle = "#29282b";
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4,
          q = W * (0.4 + ((i * 29) % 30) / 100);
        b.beginPath();
        b.arc(
          W / 2 + Math.cos(a) * q,
          H * 0.42 + Math.sin(a) * q,
          1 + (i % 5),
          0,
          TAU,
        );
        b.fill();
      }
    },
  ],
  [
    "紅蓮",
    (b) => {
      b.fillStyle = lin(b, "#120306", "#4a0b10");
      b.fillRect(0, 0, W, H);
      for (const [c, h, k, o] of [
        ["#5f1013", 250, 86, 0],
        ["#7d1913", 165, 64, 30],
        ["#9c2a14", 90, 46, 12],
      ]) {
        b.fillStyle = c;
        for (let i = -1; i < W / k + 1; i++) {
          const x = i * k + o,
            z = h * (0.7 + ((((i * 43) % 40) + 40) % 40) / 90);
          b.beginPath();
          b.moveTo(x - k * 0.3, GY);
          b.bezierCurveTo(
            x - k * 0.2,
            GY - z * 0.5,
            x + k * 0.7,
            GY - z * 0.55,
            x + k * 0.45,
            GY - z,
          );
          b.bezierCurveTo(
            x + k * 1.2,
            GY - z * 0.6,
            x + k * 1.1,
            GY - z * 0.3,
            x + k * 1.35,
            GY,
          );
          b.fill();
        }
      }
    },
  ],
  [
    "宇宙",
    (b) => {
      b.fillStyle = "#050812";
      b.fillRect(0, 0, W, H);
      for (let i = 0; i < 130; i++) {
        b.fillStyle = i % 9 ? "#5d6a8c" : "#c9d2ea";
        b.beginPath();
        b.arc((i * 97.3) % W, (i * 61.7) % GY, i % 9 ? 0.9 : 1.7, 0, TAU);
        b.fill();
      }
      b.fillStyle = "#143a45";
      b.beginPath();
      b.arc(W * 0.2, H * 0.6, W * 0.3, 0, TAU);
      b.fill();
      b.fillStyle = "#0c2630";
      b.beginPath();
      b.arc(W * 0.26, H * 0.63, W * 0.27, 0, TAU);
      b.fill();
      b.strokeStyle = "#3b6470";
      b.lineWidth = 5;
      b.beginPath();
      b.ellipse(
        W * 0.2,
        H * 0.6,
        W * 0.46,
        W * 0.09,
        -0.35,
        -0.35,
        Math.PI + 0.35,
      );
      b.stroke();
    },
  ],
];
let bgi = 0,
  bgc = null;
try {
  bgi =
    clamp(+localStorage.getItem("kirihodai-v1-bg") || 0, 0, BGS.length - 1) | 0;
} catch {}
function paintBg() {
  bgc = mk(W * S * dpr, H * S * dpr);
  const b = bgc.getContext("2d");
  b.scale(S * dpr, S * dpr);
  BGS[bgi][1](b);
  $("bg").textContent = "背景 " + BGS[bgi][0];
}
