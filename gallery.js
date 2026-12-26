"use strict";
// 絵の輪郭と色は同じ画像から取得する。入力中にCanvasの読み戻しはしない。
const photos = new Map(),
  sequence = ["daruma", "tai", "liberty"];
let nextPhoto = null;
async function readPhoto(path) {
  const img = new Image();
  img.src = "./public/" + path;
  await img.decode();
  return img;
}
async function loadPhotos() {
  const { objects } = await (await fetch("./objects.json")).json();
  await Promise.all(
    objects.map(async (item) => {
      const tex = await Promise.all([item.out, item.in].map(readPhoto));
      const w = item.w,
        h = item.h,
        ctx = mk(w, h).getContext("2d");
      ctx.drawImage(tex[0], 0, 0, w, h);
      const rgba = ctx.getImageData(0, 0, w, h).data;
      const mask = new Uint8Array(w * h),
        rows = new Uint16Array((w + 1) * h),
        points = [];
      for (let y = 0; y < h; y++) {
        let l = w,
          r = -1;
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (rgba[4 * i + 3] > 80) {
            mask[i] = 1;
            l = Math.min(x, l);
            r = x;
          }
          rows[i + y + 1] = rows[i + y] + mask[i];
        }
        if (r >= 0) points.push([l, y], [l, y + 1], [r + 1, y], [r + 1, y + 1]);
      }
      points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      function chain(list) {
        const hull = [];
        for (const p of list) {
          while (hull.length > 1) {
            const a = hull.at(-2),
              b = hull.at(-1);
            if ((b[0] - a[0]) * (p[1] - a[1]) > (b[1] - a[1]) * (p[0] - a[0]))
              break;
            hull.pop();
          }
          hull.push(p);
        }
        hull.pop();
        return hull;
      }
      const hull = chain(points).concat(chain(points.reverse()));
      HULL[item.id] = (W, H) =>
        hull.map(([x, y]) => [(x * W) / w, (y * H) / h]);
      KIND[item.id] = [w, h, 0, item.juice];
      photos.set(item.id, { ...item, tex, mask, rows });
    }),
  );
}
function queueGiant() {
  const id = sequence[lv % 3],
    a = photos.get(id);
  if (!a || nextPhoto?.id === id) return;
  const job = (nextPhoto = { id });
  Promise.all([a.bigOut, a.bigIn].map(readPhoto))
    .then((pair) => (job.tex = pair))
    .catch(() => {
      if (nextPhoto === job) nextPhoto = null;
    });
}
function opaque(o, x, y) {
  const a = o.photo;
  if (!a) return true;
  if (x < 0 || x >= o.w || y < 0 || y >= o.h) return false;
  return !!a.mask[
    Math.floor((y * a.h) / o.h) * a.w + Math.floor((x * a.w) / o.w)
  ];
}
// 凸多角形の左右の境界を走査し、各行の累積値から絵が含まれるか判定する。
function visiblePart(o, p) {
  const a = o.photo;
  if (!a) return true;
  const sx = a.w / o.w,
    sy = a.h / o.h;
  let y0 = a.h,
    y1 = 0;
  for (const v of p) {
    y0 = Math.min(y0, v[1] * sy);
    y1 = Math.max(y1, v[1] * sy);
  }
  for (let row = Math.max(0, Math.floor(y0)); row < Math.min(a.h, y1); row++) {
    const y = (row + 0.5) / sy;
    let lo = a.w,
      hi = 0;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const u = p[i],
        v = p[j];
      if (u[1] > y === v[1] > y) continue;
      const x = (u[0] + ((y - u[1]) * (v[0] - u[0])) / (v[1] - u[1])) * sx;
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
    }
    const off = row * (a.w + 1);
    if (
      hi > lo &&
      a.rows[off + Math.min(a.w, Math.ceil(hi))] >
        a.rows[off + Math.max(0, Math.floor(lo))]
    )
      return true;
  }
  return false;
}
/* 確認用リンクは最初の獲物と巨体の順序だけを変える。 */
const firstId = new URLSearchParams(location.search).get("first");
if (sequence.includes(firstId))
  sequence.push(...sequence.splice(0, sequence.indexOf(firstId)));
