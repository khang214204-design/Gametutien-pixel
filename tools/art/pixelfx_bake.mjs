#!/usr/bin/env node
// Xuất hiệu ứng của pixelfx (https://github.com/patch-gg/pixelfx, MIT) thành sprite sheet theo bảng màu của game.
//
//   git clone https://github.com/patch-gg/pixelfx <thư mục pixelfx>
//   node tools/art/pixelfx_bake.mjs <thư mục pixelfx>
//
// Kết quả: assets/fx/<tên>.png và assets/fx/fx.json. Đổi màu, đoạn cắt hay thêm hiệu ứng ở JOBS bên dưới.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pixelfx = process.argv[2];
if (!pixelfx) {
  console.error('Cách dùng: node tools/art/pixelfx_bake.mjs <thư mục pixelfx>');
  process.exit(1);
}
const { loadEffect, renderFrames } = await import(pathToFileURL(resolve(pixelfx, 'tools/lib/fxlib.mjs')).href);
const { encodePNG } = await import(pathToFileURL(resolve(pixelfx, 'tools/lib/png.mjs')).href);

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = join(root, 'assets', 'fx');
const colors = JSON.parse(readFileSync(join(root, 'game/src/data/palette.json'), 'utf8'));
const ramp = (...names) => names.map((n) => colors[n]);

const QI = ramp('water_0', 'aura_0', 'aura_1', 'aura_2', 'aura_3', 'linen_3');
const FIRE = ramp('danger_0', 'danger_1', 'danger_2', 'danger_3', 'danger_4');
const SLASH = { palette: QI, sparks: ramp('sun_3', 'sun_2', 'sun_1', 'sun_0') };

/**
 * from/to/step: các khung lấy từ bản gốc (30 hình/giây). fps: tốc độ phát trong game.
 * center: điểm của hiệu ứng (so với gốc của nó) sẽ đặt vào vị trí gọi trong game; mặc định là gốc.
 * below: bỏ phần thấp hơn center chừng này pixel. angle: xoay quanh center. flip: lật trái phải (chỉ dùng khi center nằm trên trục dọc).
 */
const JOBS = [
  ...[['right', 0], ['down', 90], ['left', 0], ['up', -90]].map(([facing, angle]) => ({
    name: `slash_${facing}`, id: 'melee/sword-slash', from: 1, to: 9, fps: 30, center: [0, -36], angle, flip: facing === 'left', options: SLASH,
  })),
  { name: 'hit', id: 'impacts/hit-spark', from: 0, to: 11, fps: 30, center: [0, -20], options: { palette: FIRE } },
  { name: 'qi_circle', id: 'arcane/rune-circle', from: 0, to: 28, step: 2, fps: 24, options: { palette: QI } },
  { name: 'qi_orb', id: 'arcane/arcane-orb', from: 0, to: 71, step: 6, fps: 15, loop: true, center: [0, -56], below: 26, options: { palette: QI } },
  { name: 'qi_burst', id: 'arcane/mana-burst', from: 6, to: 21, fps: 30, center: [0, -46], options: { palette: QI } },
];

mkdirSync(out, { recursive: true });
const manifest = {
  source: 'https://github.com/patch-gg/pixelfx',
  license: 'MIT, xem LICENSE-pixelfx.txt',
  note: 'Sinh bằng tools/art/pixelfx_bake.mjs, đừng sửa tay. pivot là điểm trong khung đặt vào vị trí gọi.',
  effects: {},
};
for (const job of JOBS) {
  const fx = await loadEffect(job.id);
  const [cx, cy] = job.center ?? [0, 0];
  const a = ((job.angle ?? 0) * Math.PI) / 180;
  const margin = 60;
  const r = renderFrames(fx, { margin, actor: false, options: { ...job.options, angle: a, flip: job.flip ?? false } });
  const picked = [];
  for (let i = job.from; i <= Math.min(job.to, r.n - 1); i += job.step ?? 1) picked.push(r.frames[i].clear);

  const pivot = [
    Math.round(fx.meta.origin[0] + margin + cx * Math.cos(a) - cy * Math.sin(a)),
    Math.round(fx.meta.origin[1] + margin + cx * Math.sin(a) + cy * Math.cos(a)),
  ];
  const bottom = job.below === undefined ? r.h : Math.min(r.h, pivot[1] + job.below);
  // Cắt sát phần có hình, chung một khung cho mọi khung hình.
  let [x0, y0, x1, y1] = [r.w, r.h, 0, 0];
  for (const rgba of picked) {
    for (let y = 0; y < bottom; y++) {
      for (let x = 0; x < r.w; x++) {
        if (rgba[(y * r.w + x) * 4 + 3] < 10) continue;
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x + 1);
        y1 = Math.max(y1, y + 1);
      }
    }
  }
  const [w, h] = [x1 - x0, y1 - y0];
  const columns = Math.ceil(Math.sqrt((picked.length * h) / w));
  const sheetW = columns * w;
  const sheetH = Math.ceil(picked.length / columns) * h;
  const sheet = new Uint8ClampedArray(sheetW * sheetH * 4);
  picked.forEach((rgba, i) => {
    const left = (i % columns) * w;
    const top = Math.floor(i / columns) * h;
    for (let y = 0; y < h; y++) {
      const start = ((y + y0) * r.w + x0) * 4;
      sheet.set(rgba.subarray(start, start + w * 4), ((top + y) * sheetW + left) * 4);
    }
  });
  writeFileSync(join(out, `${job.name}.png`), encodePNG(sheetW, sheetH, sheet));
  manifest.effects[job.name] = {
    from: job.id,
    frameWidth: w,
    frameHeight: h,
    frames: picked.length,
    fps: job.fps,
    loop: job.loop ?? false,
    pivot: { x: pivot[0] - x0, y: pivot[1] - y0 },
  };
  console.log(`${job.name}: ${picked.length} khung ${w}x${h}, tấm ${sheetW}x${sheetH}`);
}
writeFileSync(join(out, 'fx.json'), `${JSON.stringify(manifest, null, 2)}\n`);
copyFileSync(resolve(pixelfx, 'LICENSE'), join(out, 'LICENSE-pixelfx.txt'));
